import { hasScore, moveLessonStage, normalizeTranslation } from './engine.ts'
import type { LessonProgress } from './engine.ts'
import { defineLesson } from './lessonModel.ts'
import type { TheoryPanel } from './readerContent.ts'
import { kasTranslations, kesMis, languageTranslations, pictureQuestions, reviewConjugation, reviewPrincipalForms, reviewPronouns } from './tereLessonThreePractice.ts'
import { lessonThreeVocabulary } from './tereLessonThreeVocabulary.ts'

const title = 'Kas te räägite eesti keelt?'
const bookId = 'tere-a1'
const paragraph = (text: string, language?: 'et' | 'ru'): TheoryPanel => ({ kind: 'paragraph', text, language })
const theory = (...panels: TheoryPanel[]): TheoryPanel => ({ kind: 'content-group', tone: 'theory', edgeToEdge: true, panels })
const phrases: [string, string][] = [
  ...(['eesti', 'vene', 'inglise', 'soome', 'saksa'].map((language, i) =>
    [`Kas te räägite ${language} keelt / keeles?`, `Вы говорите по-${['эстонски', 'русски', 'английски', 'фински', 'немецки'][i]}?`] as [string, string])),
  ['Jah, räägin.', 'Да, говорю.'], ['Ei räägi.', 'Не говорю.'],
  ['Jah, natuke / veidi räägin.', 'Да, немного / немного говорю.'], ['Ma räägin vabalt.', 'Я говорю свободно.'],
  ['Ei, ma alles õpin.', 'Нет, я только учу.'], ['Ma saan aru, aga (väga) halvasti.', 'Я понимаю, но (очень) плохо.'],
  ['Ma saan aru, aga ei räägi.', 'Я понимаю, но не говорю.'],
  ['Jah, muidugi. Ma ise õpetan vene keelt.', 'Да, конечно. Я сам(а) преподаю русский язык.'],
  ['Ma loen ja kirjutan, aga ei räägi.', 'Я читаю и пишу, но не говорю.'],
  ['Kas te oskate vene keelt?', 'Вы знаете русский язык?'], ['Jah, ma oskan vene keelt.', 'Да, я знаю русский язык.'],
  ['Ei, ma ei oska (üldse) vene keelt.', 'Нет, я (вообще) не знаю русский язык.'],
  ['Kahjuks ei oska.', 'К сожалению, не знаю.'], ['Ei oska, räägime parem eesti keeles.', 'Не знаю, поговорим лучше по-эстонски.'],
  ['Oi, kui kahju!', 'Ой, как жаль!'], ['On küll.', 'Да.'],
  ['Kuidas on eesti keeles „человек“?', 'Как по-эстонски «человек»?'],
  ['„Человек“ on eesti keeles „inimene“.', '«Человек» по-эстонски «inimene».'],
  ['Eesti keel on nii raske.', 'Эстонский язык такой сложный.'], ['Vene keel on nii kerge.', 'Русский язык такой легкий.'],
  ['Kui hästi?', 'Насколько хорошо?'],
]

const sampleDialogues: [string, string, string[]][] = [
  ['Tiina', 'Liisa', ['Vabandage!', 'Jah, palun.', 'Kas te räägite eesti keelt?', 'Väga hästi.',
    'Kuidas on eesti keeles „спокойной ночи“?', 'Head ööd!', 'Aitäh!', 'Pole tänu väärt.']],
  ['Karin', 'Laura', ['Kas sa oskad vene keelt?', 'Natuke räägin.', 'Aga eesti keelt?', 'Ma räägin eesti keelt vabalt.',
    'Aga soome keelt?', 'Saan aru, aga väga halvasti. Soome keel on raske.', 'Aga inglise keelt?', 'Oskan vabalt. Inglise keel on väga kerge.']],
  ['Ingrid', 'Salme', ['Kas sa räägid vene keelt?', 'Ei, ma ei räägi üldse vene keelt.', 'Oi, kui kahju.', 'On küll.']],
  ['Kristina', 'Heidi', ['Извините!', 'Vabandage, aga ma ei saa aru.']],
  ['Triinu', 'Belinda', ['Kas sa oskad inglise keelt?', 'Ma loen ja kirjutan, aga ei räägi.']],
  ['Anu', 'Peet', ['Kas ta oskab saksa keelt?', 'Kahjuks ei oska.']],
  ['Joosep', 'Juhan', ['Kas te oskate eesti keelt?', 'Natuke oskan, aga räägime parem vene keeles.']],
  ['Lisanna', 'Aron', ['Kas te räägite inglise keelt?', 'Ei, ma alles õpin.', 'Aga vene keelt?', 'Jah, muidugi. Ma ise õpetan vene keelt.']],
]

const cases = theory(
  paragraph('В эстонском языке 14 падежей. Но не пугайтесь! Они очень логичные.'),
  paragraph('Самыми важными являются 3 первых падежа: I – NIMETAV, II – OMASTAV, III – OSASTAV.'),
  paragraph('Вскоре узнаете почему. Мы будем давать существительное (прилагательное и числительное) сразу в этих трех формах. Увы, но вам придется их все выучить!'),
  { kind: 'table', headers: ['NIMETAV', 'OMASTAV', 'OSASTAV'], estonianColumns: [0, 1, 2], rows: [
    ['õpilane', 'õpilase', 'õpilast'], ['õpetaja', 'õpetaja', 'õpetajat'], ['päev', 'päeva', [{ text: 'päeva', emphasis: 'form', lang: 'et' }, { text: ' (произносим удлиненно)' }]],
  ] },
  paragraph('Падеж nimetav самый легкий. Он соответствует русскому именительному падежу и отвечает на вопросы: KES? кто? MIS? что?'),
  { kind: 'table', estonianColumns: [0], rows: [['Kes see on?', 'Кто это?'], ['See on arst.', 'Это врач.'], ['Mis see on?', 'Что это?'], ['See on maja.', 'Это дом.']] },
)

const kasTheory = theory(
  paragraph('В русском языке нет вопросительного слова. Мы задаем вопрос при помощи интонации.'),
  paragraph('Например, сравните два предложения. Они отличаются только интонацией.'),
  paragraph('Ты говоришь по-русски.'),
  paragraph('Ты говоришь по-русски?'),
  paragraph('Сравните эти две фразы на эстонском языке:'),
  paragraph('Sa räägid vene keelt.', 'et'),
  paragraph('Kas sa räägid vene keelt?', 'et'),
  paragraph('В эстонском языке, как и во многих европейских языках, есть вопросительное слово. Если вы хотите задать вопрос, то надо его употребить.'),
  { kind: 'table', estonianColumns: [0], rows: [
    ['Kas te oskate?', 'Вы умеете?'], ['Jah, oskan.', 'Да, умею.'], ['Oskan küll.', 'Да, умею.'],
    ['Kas sa oled nõus?', 'Ты согласен?'], ['Jah, olen nõus.', 'Да, согласен.'], ['Olen küll.', 'Да, согласен.'],
  ] },
)

const translationQuestions = new Map([...languageTranslations, ...kasTranslations].map((question) => [question.id, question]))

function restoreLessonThree(progress: LessonProgress): LessonProgress {
  function restoreDraft(draft: LessonProgress['choiceDraft']) {
    const question = draft && translationQuestions.get(draft.exerciseId)
    if (!draft || !question || draft.order || !draft.optionId) return draft

    const answers = [question.order, ...question.alternativeOrders ?? []]
    const labels = new Map(question.options.map(({ id, text }) => [id, text]))
    const savedAnswer = normalizeTranslation(draft.optionId)
    const matchingOrder = answers.find((order) =>
      normalizeTranslation(order.map((id) => labels.get(id)).join(' ')) === savedAnswer)
    const checked = draft.retry ? draft.reviewScore !== undefined : hasScore(progress.attempt, draft.exerciseId)
    return { ...draft, optionId: '', order: matchingOrder ?? (checked ? [] : undefined) }
  }

  const stageDrafts = progress.stageDrafts && Object.fromEntries(Object.entries(progress.stageDrafts)
    .map(([step, draft]) => [step, restoreDraft(draft) ?? draft]))
  const restored = { ...progress, choiceDraft: restoreDraft(progress.choiceDraft), stageDrafts }
  return restored.stepId === 'ex02-complete-dialogues' ? moveLessonStage(restored, 'dialogue-vocabulary') : restored
}

export const thirdLesson = defineLesson({
  id: 'tere-a1-03', number: 3, bookId, autoStudyCatalogIds: lessonThreeVocabulary.map(({ catalogId }) => catalogId),
  restoreProgress: restoreLessonThree,
  deferredSources: [
    { page: 26, exercise: '2', medium: 'ungraded-writing' },
    { page: 25, medium: 'audio', resource: 12 }, { page: 27, exercise: '3', medium: 'audio', resource: 13 },
    { page: 27, exercise: '4.2', medium: 'audio', resource: 67 }, { page: 28, medium: 'video', resource: 7 },
    { page: 29, exercise: '7', medium: 'audio', resource: 14 }, { page: 29, medium: 'video', resource: 8 },
    { page: 29, exercise: '8.2', medium: 'audio', resource: 68 },
    { page: 30, exercise: '9', medium: 'oral' }, { page: 30, exercise: '10', medium: 'external-qr' },
  ],
  parts: [
    { partId: 'language-phrases', page: '25', title, kind: 'theory', templateType: 'phrases', panels: [
      { kind: 'phrases', items: phrases.map(([et, ru]) => ({ et, ru })) },
      { kind: 'note', text: 'По-эстонски говорится: Вы умеете по-русски? Да, я умею по-русски.' },
    ] },
    vocabularyPart('language-vocabulary', 25),
    { partId: 'ex01-dialogues', page: '26', title: 'Прочитайте диалоги', kind: 'theory', templateType: 'theory', panels: [
      { kind: 'heading', title: 'Читайте и составляйте подобные диалоги' },
      { kind: 'reading-dialogues', dialogues: sampleDialogues.map(([a, b, lines]) =>
        lines.map((text, index) => ({ speaker: index % 2 ? b : a, text, language: text === 'Извините!' ? 'ru' : 'et' }))) },
      { kind: 'note', text: 'В учебнике также указан «Зеркальный перевод» («Peegelpildis»), тема 3, стр. 231.' },
    ] },
    vocabularyPart('dialogue-vocabulary', 26),
    { partId: 'ex04-1-language-translations', page: '27', title: 'Переведите', kind: 'practice', templateType: 'word_order', exercises: languageTranslations },
    vocabularyPart('question-vocabulary', 27),
    { partId: 'kes-mis-theory', page: '28', title: 'Кто? Что?', kind: 'theory', templateType: 'theory', panels: [
      { kind: 'heading', title: 'KES? MIS?', subtitle: 'Кто? Что?' }, cases,
    ] },
    vocabularyPart('noun-vocabulary', 28),
    { partId: 'ex05-kes-mis', page: '28', title: 'Кто? Что?', kind: 'practice', templateType: 'fill_blank', exercises: kesMis },
    { partId: 'ex06-picture-questions', page: '29', title: 'Кто? Что?', kind: 'practice', templateType: 'multiple_choice', exercises: pictureQuestions,
      examples: ['Mis see on? — See on telefon. Kes see on? — See on …'] },
    { partId: 'kas-theory', page: '29', title: 'Вопросительное слово KAS?', kind: 'theory', templateType: 'theory', panels: [
      { kind: 'heading', title: 'KÜSISÕNA KAS?', subtitle: 'Вопросительное слово KAS?' }, kasTheory,
    ] },
    { partId: 'ex08-1-kas-translations', page: '29', title: 'Переведите', kind: 'practice', templateType: 'word_order', exercises: kasTranslations },
  ],
})

function vocabularyPart(partId: string, page: number) {
  return { partId, page: String(page), title: 'Новая лексика', kind: 'practice' as const, templateType: 'word_intro' as const,
    exercises: lessonThreeVocabulary.filter((word) => word.page === page).map(({ id, et, ru, forms, catalogId }) => ({
      id: `l3-word-${id}`, kind: 'word_intro' as const, prompt: et, explanation: ru, source: { page },
      word: { et, ru, forms, catalogId },
    })) }
}

export const reviewThree = defineLesson({
  id: 'tere-a1-review-03', number: 3, bookId, checkpointTitle: 'Seda te juba oskate',
  checkpointSubtitle: 'Закрепление урока 3', requiresCompletion: thirdLesson.id, requiredBeforeLesson: 4,
  deferredSources: [{ page: 30, exercise: '5', medium: 'missing-TL-4' }],
  parts: [
    { partId: 'review-forms', page: '30', title: 'Три формы глагола', kind: 'practice', templateType: 'free_text_translation', exercises: reviewPrincipalForms },
    { partId: 'review-pronouns', page: '30', title: 'Местоимения', kind: 'practice', templateType: 'free_text_translation', exercises: reviewPronouns },
    { partId: 'review-conjugation', page: '30', title: 'Формы глаголов', kind: 'practice', templateType: 'free_text_translation', exercises: reviewConjugation },
    { partId: 'review-reading', page: '30', title: 'Прочитайте и перескажите', kind: 'theory', templateType: 'theory', panels: [
      { kind: 'heading', title: 'Прочитайте и перескажите', subtitle: 'Пересказ по желанию' },
      paragraph('Tere päevast! Mina olen Inge Tamm. Mina olen sekretär. Ma olen ka naine ja ema (мама). ☺ Eesti keelt ma räägin vabalt, sest (потому что) see on minu emakeel (родной язык). Vene keelt ma ei oska hästi. Ma saan aru, aga ei räägi. Vene keel on nii raske. Inglise keelt ma oskan. Inglise keeles ma kirjutan, loen ja räägin vabalt. Kõike head! ;)', 'et'),
      paragraph('Tere õhtust! Mina olen Mauno. Mina oskan väga hästi soome keelt. Soome keelt ma oskan sellepärast, et (потому что) ma ise õpetan soome keelt. Vene keelt ma oskan natuke, sest ma alles õpin. Ma tean, kuidas on vene keeles „ema“ ja „isa“ – «мама», «папа». Inglise keeles ma räägin vabalt ja loen väga hästi. Ma saan inglise keelest aru, kuid kirjutan halvasti ☺. Saksa keelt ma ei oska kahjuks üldse. Saksa keel on raske keel.', 'et'),
    ] },
  ],
})
