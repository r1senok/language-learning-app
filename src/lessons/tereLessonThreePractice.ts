import { sentenceOrder } from './wordBank.ts'
import type { FillBlank, FreeTextTranslation, MultipleChoice } from './engine.ts'
import { exerciseLabels } from './lessonTemplates.ts'

function written(id: string, page: number, exercise: number, item: number, prompt: string,
  acceptedAnswers: string[], settings: Pick<FreeTextTranslation, 'context' | 'gap'> = {}): FreeTextTranslation {
  return { id, kind: 'free_text_translation', prompt, acceptedAnswers, explanation: acceptedAnswers.join(' / '),
    source: { page, exercise, item, key: page === 30 && exercise > 1 ? 216 : 215, subsection: page === 27 || page === 29 ? 1 : undefined },
    ...settings }
}
const translations = (page: number, exercise: number, rows: [string, ...string[]][]) =>
  rows.map(([prompt, ...answers], index) => sentenceOrder(`l3-ex${exercise}-q${index + 1}`, prompt, answers,
    { page, exercise, item: index + 1, key: 215, subsection: 1 }))

export const languageTranslations = translations(27, 4, [
  ['Я немного говорю по-эстонски.', ...['veidi', 'natuke'].flatMap((amount) =>
    ['keeles', 'keelt'].flatMap((form) => [`Ma ${amount} räägin eesti ${form}.`, `Ma räägin ${amount} eesti ${form}.`]))],
  ['Я понимаю, но очень плохо.', 'Ma saan aru, aga väga halvasti.'],
  ['Я читаю и пишу, но не говорю.', 'Ma loen ja kirjutan, aga ei räägi.'],
  ['Я понимаю, но не говорю.', 'Ma saan aru, aga ei räägi.'],
  ['Вы знаете эстонский язык?', 'Kas te oskate eesti keelt?'],
  ['Нет, я (вообще) не знаю эстонский язык.', 'Ei, ma ei oska üldse eesti keelt.', 'Ei, ma ei oska eesti keelt.'],
  ['К сожалению, не знаю.', 'Kahjuks ei oska.'],
  ['Поговорим лучше по-эстонски.', 'Räägime parem eesti keelt.', 'Räägime parem eesti keeles.'],
  ['Я говорю свободно по-русски.', 'Ma räägin vene keeles vabalt.', 'Ma räägin vene keelt vabalt.'],
  ['Как жаль!', 'Kui kahju!'],
  ['Как по-эстонски «секретарь»?', 'Kuidas on eesti keeles „секретарь“?', 'Kuidas on eesti keeles «секретарь»?', 'Kuidas on eesti keeles "секретарь"?'],
  ['К сожалению, она не говорит по-эстонски, она только учит эстонский язык.',
    'Kahjuks ta ei räägi eesti keelt, ta alles õpib eesti keelt.',
    'Kahjuks ta ei räägi eesti keeles, ta alles õpib eesti keelt.'],
])

export const kesMis = [
  ['Mis', 'See on suur maja.'], ['Kes', 'See on õpilane.'], ['Kes', 'See on õpetaja.'],
  ['Mis', 'See on raha.'], ['Kes', 'See on inimene.'], ['Mis', 'See on õpik.'],
  ['Mis', 'See on arvuti.'], ['Mis', 'See on pilt.'], ['Kes', 'See olen mina.'],
  ['Kes', 'See on mees.'], ['Kes', 'See on arst.'], ['Mis', 'See on pastakas.'],
].map(([correct, answer], index): FillBlank => ({
  id: `l3-ex5-q${index + 1}`, kind: 'fill_blank', prompt: `… see on? ${answer}`,
  sentence: { before: '', after: ` see on? ${answer}` }, correct, explanation: correct,
  options: ['Kes', 'Mis'].map((text) => ({ id: text, text })),
  source: { page: 28, exercise: 5, item: index + 1, key: 215 },
}))

export const pictureQuestions = [
  ['Телефон', 'Mis'], ['Человек', 'Kes'], ['Компьютер', 'Mis'], ['Дом', 'Mis'],
  ['Деньги', 'Mis'], ['Человек', 'Kes'], ['Картина', 'Mis'], ['Машина', 'Mis'],
  ['Ручка', 'Mis'], ['Учебник', 'Mis'], ['Лист с упражнением', 'Mis'], ['Человек', 'Kes'],
].map(([description, interrogative], index): MultipleChoice => {
  const correct = `${interrogative} see on?`
  return { id: `l3-ex6-picture-${index + 1}`, kind: 'multiple_choice', prompt: `Рисунок ${index + 1} · ${description}`,
    correct, explanation: correct, instruction: exerciseLabels.questionChoice, promptLanguage: 'ru', optionLanguage: 'et',
    options: ['Kes see on?', 'Mis see on?'].map((text) => ({ id: text, text })),
    source: { page: 29, exercise: 6, item: index + 1 } }
})

export const kasTranslations = translations(29, 8, [
  ['Ты читаешь?', 'Kas sa loed?'], ['Она знает русский язык?', 'Kas ta oskab vene keelt?'],
  ['Мы пишем?', 'Kas me kirjutame?'], ['Ты делаешь?', 'Kas sa teed?'],
  ['Он говорит по-русски?', 'Kas ta räägib vene keelt?', 'Kas ta räägib vene keeles?'],
  ['Они видят?', 'Kas nad näevad?'], ['Вы Март Поол?', 'Kas te olete Mart Pool?'],
  ['Они согласны?', 'Kas nad on nõus?'], ['Да, они согласны.', 'Jah, nad on nõus.'],
  ['Ты не видишь?', 'Kas sa ei näe?'], ['Люба говорит по-эстонски?', 'Kas Ljuba räägib eesti keelt?', 'Kas Ljuba räägib eesti keeles?'],
  ['Это ручка?', 'Kas see on pastakas?'], ['Мы не согласны.', 'Me ei ole üldse nõus.', 'Me pole üldse nõus.'],
  ['Вы только учите финский язык?', 'Kas te alles õpite soome keelt?'], ['Ты умеешь?', 'Kas sa oskad?'], ['Да, умею.', 'Jah, oskan.'],
])

const verbs = [
  ['уметь', 'oskama', 'osata', 'oskan'], ['делать', 'tegema', 'teha', 'teen'],
  ['говорить', 'rääkima', 'rääkida', 'räägin'], ['дать', 'andma', 'anda', 'annan'],
  ['быть', 'olema', 'olla', 'olen'], ['видеть', 'nägema', 'näha', 'näen'],
  ['понимать', 'aru saama', 'aru saada', 'saan aru'], ['брать', 'võtma', 'võtta', 'võtan'],
]
export const reviewPrincipalForms = verbs.flatMap(([prompt, ...answers], i) =>
  answers.map((answer, form) => written(`review-3-ex1-q${i + 1}-${form + 1}`, 30, 1, i + 1, prompt, [answer], {
    context: ['MA-форма', 'DA-форма', '«Я» форма'][form],
  })))

const reviewGap = (exercise: number, rows: [string, ...string[]][]) =>
  rows.map(([prompt, ...answers], i) => written(`review-3-ex${exercise}-q${i + 1}`, 30, exercise, i + 1, prompt, answers, { gap: true }))

export const reviewPronouns = reviewGap(2, [
  ['… oskan.', 'ma'], ['… näete.', 'te'], ['… saan aru.', 'ma'], ['… teeb.', 'ta'],
  ['… annavad.', 'nad'], ['… räägime.', 'me'], ['(Я) … ei räägi.', 'ma'], ['… teed.', 'sa'], ['(Они) … ei anna.', 'nad'],
])

export const reviewConjugation = reviewGap(3, [
  ['Ma … (andma).', 'annan'], ['Nad … (tegema).', 'teevad'], ['Tema … (olema).', 'on'],
  ['Meie ei … (võtma).', 'võta'], ['Me ei … (rääkima).', 'räägi'], ['Sa … (andma).', 'annad'],
  ['Mina … (aru saama).', 'saan aru'], ['Sina … (rääkima).', 'räägid'], ['Ta … (nägema).', 'näeb'],
  ['Teie ei … (nägema).', 'näe'], ['Ta ei … (anda).', 'anna'], ['Nemad … (tegema).', 'teevad'],
])
