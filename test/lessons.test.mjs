import assert from 'node:assert/strict'
import test from 'node:test'
import { blocks, exercises, lessons } from '../src/lessons/course.ts'
import { answerIsCorrect, completion, emptyProgress, finishWordIntro, hasScore, markWordDecision, loadLesson, markAnswer, moveLessonStage, nextExercise, resumeFromCloud } from '../src/lessons/engine.ts'

const correct = (exercise) => exercise.kind === 'matching_pairs' ? exercise.pairs.map(({ id }) => id)
  : exercise.kind === 'word_order' ? exercise.order : [exercise.correct]

test('lesson covers four blocks and grades all four text types by identity', () => {
  assert.equal(lessons.length, 20)
  assert.equal(blocks.length, 4)
  assert.equal(new Set(exercises.map(({ id }) => id)).size, exercises.length)
  assert.equal(new Set(exercises.map(({ kind }) => kind)).size, 4)
  for (const exercise of exercises) {
    const reversed = exercise.options ? { ...exercise, options: [...exercise.options].reverse() } : exercise
    assert.equal(answerIsCorrect(reversed, correct(exercise)), true, exercise.id)
    assert.equal(answerIsCorrect(exercise, []), false, exercise.id)
    if (correct(exercise).length > 1) assert.equal(answerIsCorrect(exercise, [...correct(exercise)].reverse()), false)
  }
})

test('restores attempts by stable ID and keeps completion score when redoing or adding work', () => {
  const first = markAnswer(emptyProgress(), exercises[0], correct(exercises[0]), exercises, true)
  const all = exercises.slice(1).reduce((progress, exercise) =>
    markAnswer(progress, exercise, correct(exercise), exercises, true), first)
  const ids = exercises.map(({ id }) => id)
  const recovered = loadLesson('test', ids, { getItem: () => JSON.stringify(first) })
  assert.deepEqual(recovered, first)
  assert.equal(nextExercise(exercises, recovered.attempt)?.id, exercises[1].id)
  assert.equal(all.best[completion], 100)
  assert.equal(all.pending[completion], 100)
  const retry = markAnswer({ ...all, attempt: {} }, exercises[0], [], exercises, true)
  assert.equal(retry.best[exercises[0].id], 1)
  assert.equal(retry.best[completion], 100)
  assert.equal(resumeFromCloud(retry, all.best).attempt[exercises[0].id], 0)
  assert.equal(nextExercise([...exercises, { ...exercises[0], id: 'new-question' }], all.attempt)?.id, 'new-question')
})

test('recovers storage exceptions and restores a cloud checkpoint', () => {
  assert.deepEqual(loadLesson('test', [], { getItem() { throw Error() } }), emptyProgress())
  const remote = { [exercises[0].id]: 0 }
  const progress = resumeFromCloud(emptyProgress(), remote)
  assert.equal(nextExercise(exercises, progress.attempt)?.id, exercises[1].id)
})

test('reader preserves later exercise IDs and a theory checkpoint on reload', async () => {
  const { firstLesson } = await import('../src/lessons/readerContent.ts')
  const lessonSteps = firstLesson.parts
  const { firstIncompletePart } = await import('../src/lessons/lessonModel.ts')
  assert.equal(new Set(lessonSteps.map(({ partId }) => partId)).size, lessonSteps.length)
  const practice = lessonSteps.filter(({ kind }) => kind === 'practice').flatMap((step) => step.exercises)
  assert.equal(practice.length, 76)
  const state = { ...emptyProgress(), stepId: 'olema-theory' }
  assert.deepEqual(loadLesson('test', [], { getItem: () => JSON.stringify(state) }), state)
  const answered = markAnswer(state, exercises[0], correct(exercises[0]), exercises, false)
  assert.equal(answered.stepId, 'olema-theory')
  assert.equal(firstIncompletePart(lessonSteps, answered.attempt).partId, 'greetings-practice')
})

test('the text greeting exercise retains the original ID and saved answers', () => {
  const replaced = exercises.find(({ id }) => id === 'greeting-listen')
  assert.equal(replaced.kind, 'multiple_choice')
  assert.equal(replaced.options.find(({ id }) => id === replaced.correct).text, 'Tere õhtust!')
  const saved = { ...emptyProgress(), attempt: { 'greeting-listen': 1 } }
  const restored = loadLesson('test', exercises.map(({ id }) => id), { getItem: () => JSON.stringify(saved) })
  assert.equal(restored.attempt['greeting-listen'], 1)
  assert.equal(markAnswer(restored, replaced, [], exercises, false), restored)
})

test('page 13 contains thirteen phrases and eight words, and prior users keep their checkpoint', async () => {
  const { keyPhrases, newWordExercises, legacyGreetingIds } = await import('../src/lessons/greetingsContent.ts')
  const { firstLesson } = await import('../src/lessons/readerContent.ts')
  const lessonSteps = firstLesson.parts
  const { firstIncompletePart, partExercises } = await import('../src/lessons/lessonModel.ts')
  assert.equal(keyPhrases.length, 13)
  assert.deepEqual(newWordExercises.map(({ word }) => word.et), ['hommik', 'päev', 'õhtu', 'aeg', 'öö', 'hea', 'kõik', 'kuulama'])
  for (const exercise of newWordExercises) {
    assert.equal(exercise.kind, 'word_intro')
    assert.equal(answerIsCorrect(exercise, [exercise.word.et]), false)
  }
  const legacy = Object.fromEntries(legacyGreetingIds.map((id) => [id, 1]))
  assert.equal(firstIncompletePart(lessonSteps, legacy).partId, 'phrase-translation')
  assert.equal(partExercises(lessonSteps[1], legacy).length, 4)
  assert.equal(partExercises(lessonSteps[1], { ...legacy, [newWordExercises[0].id]: 0 }).length, 8)
})

test('book questions use all items in order, and selection and checked score survive reload', async () => {
  const { pronounBookExercises: questions } = await import('../src/lessons/pronounExercises.ts')
  const { firstLesson } = await import('../src/lessons/readerContent.ts')
  const lessonSteps = firstLesson.parts
  const { firstIncompletePart } = await import('../src/lessons/lessonModel.ts')
  const expected = [
    [['Я', 'mina'], ['Он', 'tema'], ['Ты', 'sina'], ['Они', 'nemad'], ['Вы', 'teie'], ['Мы', 'meie']],
    [['sina', 'sa'], ['tema', 'ta'], ['meie', 'me'], ['teie', 'te'], ['mina', 'ma'], ['nemad', 'nad']],
  ]
  for (const [index, number] of [8, 9].entries()) {
    const set = questions.filter(({ book }) => book.number === number)
    assert.deepEqual(set.map(({ prompt, correct }) => [prompt, correct]), expected[index])
    for (const question of set) {
      const variants = question.options.map(({ id }) => id)
      assert.equal(variants.length, number === 8 ? 4 : 6)
      assert.equal(new Set(variants).size, variants.length)
      assert.equal(variants.filter((id) => id === question.correct).length, 1)
    }
  }
  const first = questions[0]
  const optionId = first.options.find(({ id }) => id !== first.correct).id
  const draft = { ...emptyProgress(), stepId: 'pronouns-practice', choiceDraft: { exerciseId: first.id, optionId } }
  const restore = (state) => loadLesson('test', questions.map(({ id }) => id), { getItem: () => JSON.stringify(state) })
  assert.deepEqual(restore(draft), draft)
  const saved = markAnswer(draft, first, [optionId], questions, true)
  assert.deepEqual(restore(saved), saved)
  assert.equal(saved.attempt[first.id], 0)
  assert.equal(markAnswer(saved, first, [first.correct], questions, true), saved)
  const throughStepFour = Object.fromEntries(lessonSteps.slice(0, 6).flatMap((step) => (step.exercises ?? []).map(({ id }) => [id, 1])))
  assert.equal(firstIncompletePart(lessonSteps, throughStepFour).partId, 'olema-practice')
  assert.equal(lessonSteps[6].partId, 'olema-theory')
})

test('book exercise counts, keys, aliases, and full lesson completion', async () => {
  const { firstLesson } = await import('../src/lessons/readerContent.ts')
  const lessonSteps = firstLesson.parts
  const { deferredExercises } = await import('../src/lessons/tereLessonContent.ts')
  const entries = lessonSteps.flatMap((step) => step.exercises ?? [])
  assert.equal(new Set(entries.map(({ id }) => id)).size, 76)
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(entries.filter((x) => x.book), (x) => x.book.number))
    .map(([number, items]) => [number, items.length])), { 5: 12, 7: 1, 8: 6, 9: 6, 11: 6, 12: 6, 13: 6, 14: 15, 16: 10 })
  assert.equal(deferredExercises.length, 9)
  assert.deepEqual(entries.filter((x) => x.book?.number === 14).map((x) => x.correct),
    ['olen', 'on', 'ole', 'on', 'ole', 'oleme', 'oled', 'ole', 'olete', 'on', 'ole', 'on', 'ole', 'olete', 'oled'])
  const alternate = entries.find(({ id }) => id === 'exercise-5-9')
  assert.equal(answerIsCorrect(alternate, ['Nägemiseni!']), true)
  assert.equal(answerIsCorrect(alternate, ['Kohtumiseni!']), true)
  const goodbye = entries.find(({ id }) => id === 'exercise-5-10')
  assert.equal(answerIsCorrect(goodbye, ['Nägemist!']), true)
  assert.equal(answerIsCorrect(goodbye, ['Nägemiseni!']), false)
  const printed = {
    5: ['Tere õhtust!', 'Head aega!', 'Head ööd!', 'Kõike head!', 'Tere!', 'Tere hommikust!', 'Tervist!', 'Tere päevast!', 'Kohtumiseni!', 'Nägemist!', 'Head päeva!', 'Head õhtut!'],
    7: ['mina', 'sina', 'tema', 'meie', 'teie', 'nemad'],
    11: ['olen', 'oled', 'on', 'oleme', 'olete', 'on'],
    12: ['me', 'ma', 'nad', 'sa', 'ta', 'te'],
    13: ['ole', 'ole', 'ole', 'ole', 'ole', 'ole'],
    16: ['Ta on õpilane.', 'Kes te olete?', 'Ta ei ole Indrek.', 'Ta on õpilane.', 'Ma ei ole sekretär.',
      'Kes sa oled?', 'Ma olen inimene.', 'Ma ei ole Katrin.', 'Ta on naine.', 'Sa ei ole mees!'],
  }
  for (const [number, answers] of Object.entries(printed)) {
    const questions = entries.filter((x) => x.book?.number === Number(number))
    assert.deepEqual(questions.flatMap((x) => x.kind === 'matching_pairs' ? x.pairs.map(({ right }) => right) : [x.kind === 'word_order' ? x.explanation : x.correct]), answers)
  }
  assert.ok(entries.filter((x) => x.book).every((x) => x.book.answerSource === 'vastused-215'))
  let progress = emptyProgress()
  for (const exercise of entries) {
    if (exercise.kind === 'word_intro') {
      progress = markWordDecision(progress, exercise, 'known', entries, true)
      continue
    }
    const input = correct(exercise)
    assert.equal(answerIsCorrect(exercise, input), true, exercise.id)
    if (exercise.kind === 'word_order') {
      assert.equal(exercise.order.map((id) => exercise.options.find((option) => option.id === id).text).join(' '), exercise.explanation)
      progress.choiceDraft = { exerciseId: exercise.id, optionId: '', order: input }
    }
    progress = markAnswer(progress, exercise, input, entries, true)
    const restored = loadLesson('test', entries.map(({ id }) => id), { getItem: () => JSON.stringify(progress) })
    assert.deepEqual(restored, progress)
  }
  assert.equal(progress.best[completion], 100)
})

test('reader progress counts checked questions within one stage, including incorrect answers', async () => {
  const { stageQuestionProgress, firstLesson } = await import('../src/lessons/readerContent.ts')
  const lessonSteps = firstLesson.parts
  const words = lessonSteps[1].exercises
  const translations = lessonSteps[2].exercises
  const attempt = { [words[0].id]: 0 }

  assert.equal(stageQuestionProgress([], attempt), undefined)
  assert.deepEqual(stageQuestionProgress(words, {}, words[0].id), { question: 1, completed: 0, total: 8 })
  assert.deepEqual(stageQuestionProgress(words, attempt, words[0].id), { question: 1, completed: 1, total: 8 })
  assert.deepEqual(stageQuestionProgress(words, attempt, words[1].id), { question: 2, completed: 1, total: 8 })
  assert.deepEqual(stageQuestionProgress(translations, attempt, translations[0].id), { question: 1, completed: 0, total: 12 })

  const pairs = lessonSteps[5].exercises
  assert.deepEqual(stageQuestionProgress(pairs, {}, pairs[4].id), { question: 1, completed: 0, total: 12 })
  assert.deepEqual(stageQuestionProgress(pairs, { [pairs[4].id]: 1 }, pairs[4].id), { question: 1, completed: 1, total: 12 })
  assert.deepEqual(stageQuestionProgress(pairs, { [pairs[4].id]: 1 }, pairs[0].id), { question: 2, completed: 1, total: 12 })
})

test('pronoun matching restores partial pairs and awards one result exactly once', async () => {
  const { pronounMatching, legacyPronounExercises } = await import('../src/lessons/tereLessonContent.ts')
  const { foundMatchingPairs, recordMatchingPair } = await import('../src/lessons/matchingProgress.ts')
  const { restoreFirstLessonProgress } = await import('../src/lessons/tereLessonCompatibility.ts')
  const foundPronounPairs = (progress) => foundMatchingPairs(pronounMatching, progress)
  const recordPronounPair = (...args) => recordMatchingPair(pronounMatching, ...args)
  const exercises = [pronounMatching]
  const pairs = pronounMatching.pairs.map(({ id }) => id)
  const restore = (progress) => restoreFirstLessonProgress(loadLesson('test',
    [pronounMatching.id, ...legacyPronounExercises.map(({ id }) => id)],
    { getItem: () => JSON.stringify(progress) }))
  assert.equal(legacyPronounExercises.filter(({ book }) => book.number === 6).length, 6)
  assert.deepEqual(pronounMatching.pairs.map(({ left }) => left), ['ma', 'sa', 'ta', 'me', 'te', 'nad'])

  let progress = restore({ ...emptyProgress(), stepId: 'pronouns-practice', attempt: { 'exercise-6-1': 1, [pairs[0]]: 1,
    [pairs[1]]: 0 }, choiceDraft: { exerciseId: pairs[0], optionId: 'mina' } })
  assert.deepEqual(foundPronounPairs(progress), [pairs[0]])
  assert.equal(recordPronounPair(progress, pairs[1], pairs[2], exercises, true), progress)
  for (const id of pairs.slice(1, -1)) progress = recordPronounPair(progress, id, id, exercises, true)
  progress = restore(progress)
  assert.deepEqual(foundPronounPairs(progress), pairs.slice(0, -1))
  assert.deepEqual(progress.pending, {})
  assert.equal(hasScore(progress.attempt, pronounMatching.id), false)
  const last = pairs.at(-1)
  const finished = restore(recordPronounPair(progress, last, last, exercises, true))
  assert.deepEqual(foundPronounPairs(finished), pairs)
  assert.deepEqual(finished.pending, { [pronounMatching.id]: 1, [completion]: 100 })
  assert.equal(recordPronounPair(finished, last, last, exercises, true), finished)

  const legacy = restore({ ...emptyProgress(), attempt: Object.fromEntries(pairs.map((id) => [id, 1])) })
  assert.equal(legacy.attempt[pronounMatching.id], 1)
  assert.deepEqual(legacy.pending, {})
})

test('olema theory keeps its grouped content and the reference is scoped to each applicable question', async () => {
  const { firstLesson, lessonReferences, referencesForExercise } = await import('../src/lessons/readerContent.ts')
  const lessonSteps = firstLesson.parts
  const { panels } = lessonSteps.find(({ partId }) => partId === 'olema-theory')
  assert.deepEqual(panels.map(({ kind }) => kind), ['heading', 'content-group', 'dialogue-group'])
  assert.deepEqual(panels[1].panels.map(({ kind }) => kind), ['paragraph', 'paragraph', 'example-group'])
  assert.equal(panels[1].tone, 'theory')
  assert.equal(panels[1].panels[2].items.length, 6)
  assert.deepEqual(panels[1].panels[2].tableHeaders, ['Местоимение', 'Перевод'])
  assert.deepEqual(panels[2].dialogues.map((lines) => lines.map(({ side }) => side)), [['left', 'right'], ['left', 'right']])
  assert.deepEqual(panels[2].dialogues.map(({ length }) => length), [2, 2])
  const questions = lessonSteps.flatMap((step) => step.exercises ?? [])
  for (const { id, book } of questions) {
    const result = referencesForExercise(lessonReferences, id)
    assert.deepEqual(result, [11, 12].includes(book?.number) ? lessonReferences : [], id)
  }
  assert.equal(lessonReferences[0].exerciseIds.length, 12)
  const table = lessonReferences[0].panels[0].panels[0]
  assert.equal(table.headers, undefined)
  assert.deepEqual(table.rows.map(([forms, translation]) => [forms.map(({ text }) => text).join(''), translation]), [
    ['Ma olen', 'Я (есть)'], ['Sa oled', 'Ты (есть)'], ['Ta on', 'Он (есть)'],
    ['Me oleme', 'Мы (есть)'], ['Te olete', 'Вы (есть)'], ['Nad on', 'Они (есть)'],
  ])
  assert.deepEqual(table.rows.map(([forms]) => forms[1].text), panels[1].panels[2].items.map(({ accent }) => accent))
})

test('all ten sentence banks are stable, non-linear permutations of the original words', async () => {
  const { sentenceTranslation } = await import('../src/lessons/tereLessonContent.ts')
  const { shuffledWordBank } = await import('../src/lessons/wordBank.ts')
  assert.equal(sentenceTranslation.length, 10)
  for (const exercise of sentenceTranslation) {
    const { id, options, order } = exercise
    const bank = shuffledWordBank(id, options, order)
    assert.deepEqual(bank, shuffledWordBank(id, options, order))
    assert.deepEqual(bank.map(({ id }) => id).sort(), [...order].sort())
    assert.notDeepEqual(bank.map(({ id }) => id), order)
    assert.notDeepEqual(bank.map(({ id }) => id), [...order].reverse())
    assert.equal(answerIsCorrect(exercise, order), true)
  }
  const repeated = { ...sentenceTranslation[0], options: [
    { id: '0', text: 'Ei' }, { id: '1', text: 'Ei' }, { id: '2', text: 'ole!' },
  ], order: ['0', '1', '2'] }
  assert.equal(answerIsCorrect(repeated, ['1', '0', '2']), true)
  assert.equal(answerIsCorrect(repeated, ['0', '0', '2']), false)
  assert.equal(answerIsCorrect(repeated, ['1', '2', '0']), false)
  const withDistractor = { ...repeated, options: [...repeated.options, { id: 'extra', text: 'on' }] }
  assert.equal(answerIsCorrect(withDistractor, ['1', '0', '2']), true)
  assert.equal(answerIsCorrect(withDistractor, ['1', 'extra', '2']), false)
  assert.equal(answerIsCorrect(withDistractor, ['1', '0', '2', 'extra']), false)
})

test('randomized choices use a stored attempt seed and keep source data and saved tokens intact', async () => {
  const { shuffledOptions } = await import('../src/lessons/wordBank.ts')
  const items = ['ma', 'sa', 'ta', 'me', 'te', 'nad']
  const saved = { best: {}, pending: {}, attempt: {}, attemptSeed: 'sample-session',
    choiceDraft: { exerciseId: 'question', optionId: '', order: ['1'] } }
  const restored = loadLesson('test', ['question'], { getItem: () => JSON.stringify(saved) })
  assert.deepEqual(restored, saved)
  const order = (seed, side) => shuffledOptions(items, `${seed}:question:${side}`)
  const first = order(saved.attemptSeed, 'left')
  assert.deepEqual(order(restored.attemptSeed, 'left'), first)
  assert.notDeepEqual(order(saved.attemptSeed, 'right'), first)
  assert.ok(['new-1', 'new-2', 'new-3'].some((seed) => first.join(',') !== order(seed, 'left').join(',')))
  assert.deepEqual([...first].sort(), [...items].sort())
  assert.deepEqual(items, ['ma', 'sa', 'ta', 'me', 'te', 'nad'])
  assert.equal(moveLessonStage(restored, 'next').attemptSeed, saved.attemptSeed)
  assert.equal(moveLessonStage(restored, 'replay', true).attemptSeed, undefined)
})

test('moving between stages parks persistent drafts and replay keeps the best result', async () => {
  const { moveLessonStage } = await import('../src/lessons/engine.ts')
  const draft = { exerciseId: 'exercise-16-1', optionId: '', order: ['0'] }
  const progress = { ...emptyProgress(), best: { [completion]: 86 }, attempt: { 'exercise-16-2': 1 },
    stepId: 'sentence-translation', choiceDraft: draft }
  const back = moveLessonStage(progress, 'negation-practice')
  const restored = loadLesson('test', ['exercise-16-1', 'exercise-16-2'], { getItem: () => JSON.stringify(back) })
  const forward = moveLessonStage(restored, 'sentence-translation')
  assert.deepEqual(forward.choiceDraft, draft)
  assert.deepEqual(forward.attempt, progress.attempt)
  const replay = moveLessonStage(forward, 'greetings-theory', true)
  assert.deepEqual(replay.attempt, {})
  assert.equal(replay.choiceDraft, undefined)
  assert.equal(replay.stageDrafts, undefined)
  assert.equal(replay.best[completion], 86)
})

test('result counts unique answered active exercises and handles all right, all wrong and empty', async () => {
  const { lessonResult } = await import('../src/lessons/engine.ts')
  const [a, b] = exercises
  const result = (attempt) => lessonResult([a, a, b], { ...emptyProgress(), attempt, best: { [completion]: 86 } })
  assert.deepEqual(result({ [a.id]: 1, ignored: 1 }), { correct: 1, total: 1, errors: 0, percent: 100, best: 86 })
  assert.deepEqual(result({ [a.id]: 0, [b.id]: 0 }), { correct: 0, total: 2, errors: 2, percent: 0, best: 86 })
  assert.deepEqual(result({}), { correct: 0, total: 0, errors: 0, percent: 0, best: 86 })
})

test('word introductions preserve the reveal across reload and count completion separately from accuracy', async () => {
  const { lessonResult, moveLessonStage } = await import('../src/lessons/engine.ts')
  const { newWordExercises } = await import('../src/lessons/greetingsContent.ts')
  const catalog = (await import('node:fs')).readFileSync(new URL('../supabase/grammar/review/working-647.json', import.meta.url), 'utf8')
  const byId = new Map(JSON.parse(catalog).map((entry) => [entry.id, entry]))
  for (const { word } of newWordExercises) {
    assert.equal(byId.get(word.catalogId).lemma, word.et)
    assert.ok(byId.get(word.catalogId).russian_glosses.includes(word.ru))
  }
  const [learn, known] = newWordExercises
  const [quiz] = exercises
  const entries = [learn, known, quiz]
  const restore = (state) => loadLesson('test', entries.map(({ id }) => id), { getItem: () => JSON.stringify(state) })
  const first = markWordDecision(emptyProgress(), learn, 'learn', entries, true)
  assert.deepEqual(first.attempt, {})
  assert.deepEqual(first.pending, {})
  assert.deepEqual(restore(first).wordDecisions, { [learn.id]: 'learn' })
  const parked = moveLessonStage(moveLessonStage({ ...first, stepId: 'words' }, 'theory'), 'words')
  assert.equal(parked.wordDecisions[learn.id], 'learn')
  const viewed = finishWordIntro(restore(parked), learn, entries, true)
  assert.equal(finishWordIntro(viewed, learn, entries, true), viewed)
  assert.equal(markWordDecision(viewed, learn, 'known', entries, true), viewed)
  const introDone = markWordDecision(viewed, known, 'known', entries, true)
  assert.equal(introDone.attempt[known.id], 1)
  assert.equal(introDone.wordDecisions[known.id], 'known')
  assert.equal(hasScore(introDone.best, completion), false)
  const finished = markAnswer(introDone, quiz, [], entries, true)
  assert.deepEqual(lessonResult(entries, finished), { correct: 0, total: 1, errors: 1, percent: 0, best: 0 })
  assert.equal(finished.pending[completion], 0)
  assert.equal(moveLessonStage(finished, 'words', true).wordDecisions, undefined)
})

test('theory keeps highlight boundaries and the six pronoun forms and translations', async () => {
  const { firstLesson } = await import('../src/lessons/readerContent.ts')
  const lessonSteps = firstLesson.parts
  const pronouns = lessonSteps.find(({ partId }) => partId === 'pronouns-theory').panels
  assert.deepEqual(pronouns.map(({ kind }) => kind), ['heading', 'content-group'])
  const [intro, table, note] = pronouns[1].panels
  assert.equal(intro.kind, 'paragraph')
  assert.deepEqual(table.headers, ['Местоимение', 'Перевод'])
  assert.deepEqual(table.rows.map(([forms, translation]) => [forms.map(({ text }) => text).join(''), translation]), [
    ['Mina / Ma', 'Я'], ['Sina / Sa', 'Ты'], ['Tema / Ta', 'Он / она'],
    ['Meie / Me', 'Мы'], ['Teie / Te', 'Вы'], ['Nemad / Nad', 'Они'],
  ])
  assert.equal(note.kind, 'note')
  assert.equal(note.text.map(({ text }) => text).join(''),
    'Местоимения ОН и ОНА переводятся на эстонский язык одним словом tema (ta).')
  const [heading, negation] = lessonSteps.find(({ partId }) => partId === 'negation-theory').panels
  assert.equal(heading.label, 'Отрицание')
  assert.equal(negation.kind, 'content-group')
  assert.deepEqual(negation.panels.map(({ kind }) => kind), ['paragraph', 'table'])
})

test('lesson templates route choices, gaps, matching and unsupported content explicitly', async () => {
  const { exerciseTemplate, multipleChoiceView, multipleChoiceState } = await import('../src/lessons/lessonTemplates.ts')
  const { firstLesson } = await import('../src/lessons/readerContent.ts')
  const lessonSteps = firstLesson.parts
  const { phraseTranslation } = await import('../src/lessons/tereLessonContent.ts')
  const { pronounBookExercises } = await import('../src/lessons/pronounExercises.ts')
  const phrase = phraseTranslation[8]
  const word = pronounBookExercises[0]
  assert.equal(exerciseTemplate(phrase), 'multiple_choice')
  assert.equal(exerciseTemplate(word), 'multiple_choice')
  assert.equal(exerciseTemplate(lessonSteps[7].exercises[0]), 'fill_blank')
  assert.equal(exerciseTemplate(lessonSteps[4].exercises[0]), 'matching_pairs')
  assert.equal(exerciseTemplate({ kind: 'future-audio-task' }), 'unsupported')
  assert.equal(exerciseTemplate({ kind: 'multiple_choice', book: { mode: 'match' } }), 'unsupported')
  assert.equal(lessonSteps[2].order, 3)
  assert.equal(lessonSteps[4].order, 5)
  assert.equal(lessonSteps[5].order, 6)
  assert.equal(lessonSteps[6].order, 7)
  assert.equal(multipleChoiceView(phrase).optionSize, 'large')
  assert.equal(multipleChoiceView(pronounBookExercises[6]).optionSize, 'compact')
  assert.equal(multipleChoiceView({ ...word, options: word.options.slice(0, 3) }).optionSize, 'large')
  assert.equal(multipleChoiceView({ ...word, options: pronounBookExercises[6].options.slice(0, 5) }).optionSize, 'compact')
  assert.equal(multipleChoiceView(phrase).presentation.kind, 'speech')
  assert.equal(multipleChoiceView(phrase).answerText, undefined)
  assert.deepEqual(multipleChoiceView(word).presentation, multipleChoiceView(phrase).presentation)
  assert.equal(multipleChoiceView({ ...word, presentation: { kind: 'text' } }).presentation.kind, 'text')
  assert.equal(multipleChoiceView(pronounBookExercises[6]).presentation.kind, 'text')
  assert.equal(multipleChoiceView(word).answerText, 'mina')
  for (const exercise of [phrase, word]) {
    const wrong = exercise.options.find(({ id }) => !(exercise.accepted ?? [exercise.correct]).includes(id)).id
    assert.equal(multipleChoiceState(exercise, wrong), undefined)
    assert.equal(multipleChoiceState(exercise, wrong, wrong), 'selected')
    assert.equal(multipleChoiceState(exercise, wrong, wrong, 0), 'incorrect')
    assert.equal(multipleChoiceState(exercise, exercise.correct, wrong, 0), 'correct')
    assert.equal(multipleChoiceState(exercise, exercise.correct, exercise.correct, 1), 'correct')
    assert.equal(multipleChoiceState(exercise, wrong, exercise.correct, 1), undefined)
  }
})

test('learning path renders progress separately from publication and access', async () => {
  const { learningPath } = await import('../src/lessons/learningPath.ts')
  const lessons = [1, 2, 3, 4, 5, 6].map((number) => ({
    number, title: `Урок ${number}`, access: number === 5 ? 'unpublished' : 'available', completed: number < 4,
    progress: number === 4 ? 25 : 0, started: number === 4,
  }))
  const path = learningPath(lessons)
  assert.deepEqual(path.map(({ status }) => status), ['completed', 'completed', 'completed', 'in_progress', 'not_started', 'not_started'])
  assert.equal(path[3].progress, 25)
  assert.equal(path[3].started, true)
  assert.equal(learningPath([{ ...lessons[0], completed: false }])[0].status, 'not_started')
  assert.deepEqual(learningPath([]), [])
  const next = learningPath(lessons.map((lesson) => ({ ...lesson, completed: lesson.number <= 4 })))
  assert.deepEqual(next.map(({ status }) => status), ['completed', 'completed', 'completed', 'completed', 'not_started', 'not_started'])
})
