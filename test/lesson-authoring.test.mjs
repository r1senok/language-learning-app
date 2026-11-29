import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerIsCorrect, emptyProgress, markAnswer } from '../src/lessons/engine.ts'
import { exerciseTemplate, multipleChoiceOptions, multipleChoiceView } from '../src/lessons/lessonTemplates.ts'
import { firstLesson, publishedLessons } from '../src/lessons/readerContent.ts'
import { secondLesson } from '../src/lessons/tereLessonTwo.ts'
import { checkpointDialogues, negativeTegema, negativeTranslations, phraseChoices } from '../src/lessons/tereLessonTwoPractice.ts'
import { continueRetry, checkRetry, reviewQuestions } from '../src/lessons/reviewQueue.ts'
import { wordTokenLabel } from '../src/lessons/wordBank.ts'

test('published template IDs, reference targets, glossary entries and instruction labels stay valid', () => {
  for (const lesson of publishedLessons) {
    const unique = (values) => assert.equal(new Set(values).size, values.length, lesson.id)
    unique(lesson.parts.map(({ partId }) => partId))
    unique((lesson.references ?? []).map(({ id }) => id))
    const exercises = lesson.parts.flatMap((part) => part.exercises ?? [])
    unique(exercises.map(({ id }) => id))
    unique(exercises.filter(({ kind }) => kind === 'word_intro').map(({ word }) => word.catalogId))
    for (const { exerciseIds } of lesson.references ?? []) assert.ok(exerciseIds.every((id) => exercises.some((item) => item.id === id)))
    for (const exercise of exercises) {
      assert.notEqual(exerciseTemplate(exercise), 'unsupported', exercise.id)
      if (exercise.instruction) assert.doesNotMatch(exercise.instruction, /\p{Script=Latin}/u)
      if (exerciseTemplate(exercise) === 'multiple_choice') {
        assert.doesNotMatch(multipleChoiceView(exercise).instruction, /\p{Script=Latin}/u)
      }
      if (exercise.kind === 'free_text_translation') assert.ok(exercise.acceptedAnswers.every((answer) => answer.trim()))
    }
  }
  for (const [theory, names] of [
    ['ma-da-infinitives', ['oskama', 'tegema', 'nägema', 'rääkima']],
    ['present-affirmative', ['aru saama', 'hästi']],
  ]) {
    const following = secondLesson.parts[secondLesson.parts.findIndex(({ partId }) => partId === theory) + 1]
    assert.deepEqual(following.exercises.map(({ word }) => word.et), names)
  }
})

test('translation choices keep all correct answers and negative options do not reveal the answer', () => {
  for (const item of phraseChoices) {
    const options = multipleChoiceOptions(item, 'fixture')
    assert.equal(options.length, 4)
    assert.deepEqual(options, multipleChoiceOptions(item, 'fixture'))
    assert.ok(item.accepted.every((id) => options.some((option) => option.id === id)))
  }
  for (const item of [...negativeTegema, ...negativeTranslations]) {
    assert.ok(item.options.every(({ text }) => text.startsWith('ei ')))
    assert.equal(item.options.filter(({ id }) => answerIsCorrect(item, [id])).length, 1)
  }
})

test('written answers accept approved spelling with normalized case, spacing and trailing punctuation only', () => {
  const farewell = checkpointDialogues.find(({ prompt }) => prompt === 'Пока!')
  for (const answer of ['Nägemist!', 'nägemist', 'NÄGEMIST', ' Nägemist. ', 'Na\u0308gemist']) {
    assert.ok(answerIsCorrect(farewell, [answer]), answer)
  }
  for (const answer of ['Nagemist', 'Nägemis', 'Nägemist veel', '!!!']) assert.equal(answerIsCorrect(farewell, [answer]), false)
  const alternative = checkpointDialogues.find(({ acceptedAnswers }) => acceptedAnswers.length === 2)
  for (const answer of alternative.acceptedAnswers) assert.ok(answerIsCorrect(alternative, [answer]))
  const morning = checkpointDialogues.find(({ prompt }) => prompt === 'Доброе утро!')
  assert.ok(answerIsCorrect(morning, [' TERE    HOMMIKUST? ']))
  assert.equal(answerIsCorrect(morning, ['hommikust tere']), false)
  assert.equal(wordTokenLabel('aru.', true), 'aru')
  assert.equal(wordTokenLabel('3.', false), '3.')
  assert.equal(wordTokenLabel('Tere-tere!', true), 'Tere-tere')
})

test('a first lesson error and a written checkpoint error keep their first scores after a correct retry', () => {
  const choice = firstLesson.parts.flatMap((part) => part.exercises ?? []).find(({ kind }) => kind === 'multiple_choice')
  for (const [question, input, repeat] of [[choice, choice.correct, firstLesson.repeatErrors], [checkpointDialogues[0], checkpointDialogues[0].acceptedAnswers[0], true]]) {
    assert.equal(repeat, true)
    let progress = markAnswer(emptyProgress(), question, ['fixture-miss'], [question], false, repeat)
    const queue = reviewQuestions('example', [question], progress)
    assert.deepEqual(queue, [question.id])
    progress = checkRetry({ ...progress, choiceDraft: { exerciseId: question.id, optionId: input, retry: true } }, question, [input])
    progress = continueRetry(progress, 'example', queue)
    assert.equal(progress.attempt[question.id], 0)
    assert.equal(progress.mastered[question.id], 1)
  }
})
