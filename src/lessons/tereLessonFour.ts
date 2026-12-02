import { defineLesson } from './lessonModel.ts'
import type { DialogueTurn, TheoryPanel } from './readerContent.ts'
import {
  demonstrativePractice, demonstrativeTranslations, introductions, ownership, pluralPractice, possessivePairs,
  possessivePractice, possessiveTranslations, reviewTranslations, shortPossessives,
} from './tereLessonFourPractice.ts'
import { lessonFourVocabulary } from './tereLessonFourVocabulary.ts'

const bookId = 'tere-a1'
const paragraph = (text: string): TheoryPanel => ({ kind: 'paragraph', text })
const heading = (title: string, subtitle: string): TheoryPanel => ({ kind: 'heading', title, subtitle })
const theory = (...panels: TheoryPanel[]): TheoryPanel => ({ kind: 'content-group', tone: 'theory', edgeToEdge: true, panels })

const phrases: [string, string][] = [
  ['Mis / Kuidas on sinu nimi?', 'Как тебя зовут?'],
  ['Mis / Kuidas on teie nimi?', 'Как вас зовут?'],
  ['Aga sinu / teie perekonnanimi?', 'А твоя / ваша фамилия?'],
  ['Teie nimi, palun.', 'Ваше имя, пожалуйста.'],
  ['Minu nimi on…', 'Меня зовут…'],
  ['Mina olen…', 'Я — …'],
  ['Kuidas palun?', 'Простите, как? (Если вы переспрашиваете)'],
  ['Saage tuttavaks, see on…', 'Познакомьтесь, это — …'],
  ['See on minu töökaaslane / kolleeg / sõber / sõbranna / tuttav / naaber / ülemus.', 'Это мой (моя) коллега / коллега / друг / подруга / знакомый / сосед / начальник.'],
  ['Väga meeldiv!', 'Очень приятно!'],
  ['Minul samuti / ka!', 'Мне также! / также!'],
]

const dialogue = (turns: [string, string][]): DialogueTurn[] =>
  turns.map(([speaker, text]) => ({ speaker, text, language: 'et' }))
const dialogues = [
  dialogue([
    ['Õie', 'Tervist!'], ['Ülar', 'Tere!'], ['Õie', 'Minu nimi on Õie.'], ['Ülar', 'Õie?'],
    ['Õie', 'Jah, Õie. Aga mis sinu nimi on?'], ['Ülar', 'Mina olen Ülar.'], ['Õie', 'Kuidas palun?'],
    ['Ülar', 'Ü – l – a – r. Ülar.'], ['Õie', 'Väga meeldiv.'], ['Ülar', 'Minul samuti.'],
  ]),
  dialogue([
    ['Mari', 'Saage tuttavaks, see on minu kolleeg Tiina ja see on minu hea tuttav Joosep.'],
    ['Tiina', 'Väga meeldiv.'], ['Joosep', 'Väga meeldiv.'],
  ]),
  dialogue([
    ['Sigrid', 'Kuidas on teie eesnimi?'], ['Margus', 'Margus.'], ['Sigrid', 'Ja teie perekonnanimi?'],
    ['Margus', 'Pärn.'], ['Sigrid', 'Kuidas palun?'], ['Margus', 'Pärn.'], ['Sigrid', 'Aitäh!'],
  ]),
  dialogue([
    ['Inge', 'Teie nimi, palun!'], ['Dan', 'Dan Ojasoo.'], ['Inge', 'Kas Dan või Tan?'], ['Dan', 'Dan.'],
  ]),
  dialogue([
    ['Peeter', 'Mis on sinu nimi?'], ['Pjotr', 'Pjotr. Aga sinu?'], ['Peeter', 'Peeter. Kas sa räägid eesti keelt?'],
    ['Pjotr', 'Jah, natuke, aga räägime parem vene keeles.'], ['Peeter', 'Kahjuks ma ei oska üldse vene keelt.'],
  ]),
  dialogue([
    ['Markus', 'Saage tuttavaks, see on minu naaber Ene, see on minu töökaaslane Marina, see on minu sõber Ženja, see on minu hea tuttav Merle, see on minu ülemus Toivo ja see on Julia.'],
    ['Roosi', 'Kas ta on ka sinu kolleeg?'], ['Markus', 'Ei ole, Julia on minu sõbranna.'],
  ]),
]

const genitive = theory(
  paragraph('Это очень важный падеж, т.к. от него образуются все остальные падежи, кроме osastav. Падеж omastav отвечает на вопросы KELLE? кого? чей? чья? чьё? MILLE? чего?'),
  paragraph('Слова в этом падеже всегда заканчиваются на какой-то гласный звук: -A (kella), -I (kooli), -E (nime), -U (turu), -O (loo), -Ü (süü), -Õ (nõo), -Ö (öö), -Ä (hää).'),
  paragraph('Помимо других значений (об этом позже) падеж обозначает, что что-то принадлежит кому-то или чему-то.'),
  { kind: 'table', headers: ['NIMETAV · Kes? Mis?', 'OMASTAV · Kelle? Mille?'], estonianColumns: [0, 1], rows: [
    ['tuttav', 'tuttava'], ['töökaaslane', 'töökaaslase'], ['ema', 'ema'], ['isa', 'isa'], ['number', 'numbri'],
    ['naaber', 'naabri'], ['sõber', 'sõbra'], ['sõbranna', 'sõbranna'], ['auto', 'auto'],
  ] },
  { kind: 'note', text: 'Иногда слово в omastav совпадает со словом в nimetav (именительном падеже). ema, ema — мама, мамы. isa, isa — папа, папы.' },
  { kind: 'table', estonianColumns: [0], rows: [
    ['Auto number on 765 MGE.', 'Номер машины 765 MGE.'],
    ['Kelle töö see on?', 'Чья это работа?'], ['See on õpilase töö.', 'Это работа ученика.'],
    ['Kelle oma see on?', 'Чьё это?'], ['See on õpilase oma.', 'Это ученика.'],
  ] },
  { kind: 'table', estonianColumns: [0, 2], rows: [
    ['õpilase töö', 'работа ученика', 'õpilase oma', 'ученика'],
    ['ema kott', 'сумка мамы', 'ema oma', 'мамы'],
    ['isa pastakas', 'ручка папы', 'isa oma', 'папы'],
    ['arsti töö', 'работа врача', 'arsti oma', 'врача'],
    ['sõbranna telefon', 'телефон подруги', 'sõbranna oma', 'подруги'],
    ['töökaaslase maja', 'дом коллеги', 'töökaaslase oma', 'коллеги'],
    ['ülemuse arvuti', 'компьютер начальника', 'ülemuse oma', 'начальника'],
  ], scrollable: true },
  { kind: 'table', estonianColumns: [0], rows: [
    ['Kelle kott see on?', 'Чья это сумка?'], ['Kelle oma see on?', 'Чьё это?'],
    ['See on arsti kott.', 'Это сумка врача.'], ['See on arsti oma.', 'Это врача.'],
  ] },
  { kind: 'note', text: 'Обратите внимание, слово oma заменяет существительное!' },
)

const plural = theory(
  paragraph('Падеж omastav помогает образовать множественное число. Слово надо поставить в падеж omastav и прибавить окончание -d.'),
  { kind: 'table', headers: ['NIMETAV', 'OMASTAV', 'MITMUS'], estonianColumns: [0, 1, 2], rows: [
    ['keel', 'keele', 'keeled (языки)'], ['arst', 'arsti', 'arstid (врачи)'], ['restoran', 'restorani', 'restoranid (рестораны)'],
    ['park', 'pargi', 'pargid (парки)'], ['naaber', 'naabri', 'naabrid (соседи)'], ['sõber', 'sõbra', 'sõbrad (друзья)'],
  ] },
)

const demonstratives = theory({ kind: 'table', headers: ['SEE', 'Перевод', 'NEED', 'Перевод'], estonianColumns: [0, 2], scrollable: true, rows: [
  ['Kes see on?', 'Кто это?', 'Kes need on?', 'Кто это?'],
  ['See on inimene.', 'Это человек.', 'Need on inimesed.', 'Это люди.'],
  ['Mis see on?', 'Что это?', 'Mis need on?', 'Что это?'],
  ['See on kott.', 'Это сумка.', 'Need on kotid.', 'Это сумки.'],
  ['Kelle oma see on?', 'Чьё это?', 'Kelle omad need on?', 'Чьи это?'],
  ['See on arsti oma.', 'Это врача.', 'Need on arsti omad.', 'Это врача.'],
] })

const possessives = theory(
  paragraph('Как сказать моё имя или твоё имя? Нам опять пригодится II падеж omastav.'),
  { kind: 'table', headers: ['NIMETAV', 'OMASTAV', 'Краткая форма', 'Перевод'], estonianColumns: [0, 1, 2], scrollable: true,
    rows: possessivePairs.map(([long, short], index) => [
      ['mina', 'sina', 'tema', 'meie', 'teie', 'nemad'][index], long, short,
      ['мой', 'твой', 'его, её', 'наш', 'ваш', 'их'][index],
    ]) },
  { kind: 'note', text: 'Местоимения в падеже omastav также имеют краткую форму. Для nende используется та же форма.' },
)

function vocabularyPart(partId: string, page: number) {
  return { partId, page: String(page), title: 'Новая лексика', kind: 'practice' as const, templateType: 'word_intro' as const,
    exercises: lessonFourVocabulary.filter((word) => word.page === page).map(({ id, et, ru, forms, catalogId }) => ({
      id: `l4-word-${id}`, kind: 'word_intro' as const, prompt: et, explanation: ru, source: { page },
      word: { et, ru, forms, catalogId },
    })) }
}

export const fourthLesson = defineLesson({
  id: 'tere-a1-04', number: 4, bookId, premium: true, phrasePronunciation: 'device',
  autoStudyCatalogIds: lessonFourVocabulary.flatMap(({ catalogId }) => catalogId ? [catalogId] : []),
  deferredSources: [
    { page: 31, medium: 'audio', resource: 15 }, { page: 31, exercise: '1', medium: 'audio', resource: 16 },
    { page: 31, exercise: '2.2', medium: 'missing_source', resource: 231 }, { page: 31, exercise: '2.3', medium: 'oral_practice' },
    { page: 32, exercise: '3', medium: 'user_excluded' }, { page: 33, exercise: '4', medium: 'image', reason: 'requires_missing_image' },
    { page: 33, exercise: '5.2', medium: 'audio', resource: 69 }, { page: 33, medium: 'video', resource: 9 },
    { page: 35, exercise: '6.2', medium: 'audio', resource: 70 }, { page: 35, exercise: '7', medium: 'image', reason: 'requires_missing_image' },
    { page: 36, medium: 'video', resource: 10 }, { page: 37, exercise: '10.2', medium: 'audio', resource: 71 },
    { page: 38, medium: 'video', resource: 11 }, { page: 39, exercise: '14', medium: 'image', reason: 'requires_missing_image' },
    { page: 39, exercise: '15.2', medium: 'audio', resource: 72 }, { page: 39, exercise: '16', medium: 'external_activity' },
  ],
  parts: [
    { partId: 'name-phrases', page: '31', title: 'Minu nimi on…', kind: 'theory', templateType: 'phrases', panels: [
      { kind: 'phrases', items: phrases.map(([et, ru]) => ({ et, ru })) },
      { kind: 'note', text: 'По-эстонски говорится: «Как твоё имя?» / «Как ваше имя?». Sinu — «твоё», teie — «ваше».' },
    ] },
    vocabularyPart('name-vocabulary', 31),
    { partId: 'ex02-dialogues', page: '31–32', title: 'Прочитайте диалоги', kind: 'theory', templateType: 'theory', panels: [
      heading('Прочитайте диалоги', 'Знакомство'), { kind: 'reading-dialogues', dialogues },
    ] },
    vocabularyPart('people-vocabulary', 32),
    { partId: 'ex05-introductions', page: '33', title: 'Знакомство', kind: 'practice', templateType: 'word_order', exercises: introductions },
    { partId: 'genitive-theory', page: '33–35', title: 'Omastav', kind: 'theory', templateType: 'theory', panels: [
      heading('KELLE? MILLE? OMASTAV KÄÄNE', 'Кого? Чей? Чего? Падеж omastav'), genitive,
    ] },
    vocabularyPart('genitive-vocabulary', 34),
    { partId: 'ex06-ownership', page: '35', title: 'Принадлежность', kind: 'practice', templateType: 'word_order', exercises: ownership },
    { partId: 'plural-theory', page: '36', title: 'Mitmus', kind: 'theory', templateType: 'theory', panels: [heading('MITMUS', 'Множественное число'), plural] },
    { partId: 'ex08-plurals', page: '36', title: 'Множественное число', kind: 'practice', templateType: 'fill_blank', exercises: pluralPractice },
    { partId: 'demonstratives-theory', page: '37', title: 'See / need', kind: 'theory', templateType: 'theory', panels: [heading('SEE / NEED', 'Это'), demonstratives] },
    { partId: 'ex09-demonstratives', page: '37', title: 'See / need', kind: 'practice', templateType: 'fill_blank', examples: ['Need on inimesed.'], exercises: demonstrativePractice },
    { partId: 'ex10-demonstrative-translations', page: '37', title: 'Переведите', kind: 'practice', templateType: 'word_order', exercises: demonstrativeTranslations },
    { partId: 'possessives-theory', page: '38', title: 'Minu, sinu, tema…', kind: 'theory', templateType: 'theory', panels: [
      heading('KELLE? Minu, sinu, tema…', 'Кого? Чей? Мой, твой, его, её…'), possessives,
    ] },
    { partId: 'ex11-possessive-pairs', page: '38', title: 'Соедините формы', kind: 'practice', templateType: 'matching_pairs', exercises: [
      { id: 'l4-ex11-pairs', kind: 'matching_pairs', prompt: 'Соедините формы', explanation: '', source: { page: 38, exercise: 11, key: 216 },
        columnLabels: { left: 'Полные формы', right: 'Краткие формы' },
        pairs: possessivePairs.map(([left, right]) => ({ id: left, left, right })) },
    ] },
    { partId: 'ex12-short-possessives', page: '38', title: 'Краткие формы', kind: 'practice', templateType: 'fill_blank', exercises: shortPossessives },
    { partId: 'ex13-possessives', page: '38', title: 'Местоимения', kind: 'practice', templateType: 'fill_blank', exercises: possessivePractice },
    { partId: 'ex15-possessive-translations', page: '39', title: 'Переведите', kind: 'practice', templateType: 'word_order', exercises: possessiveTranslations },
  ],
})

export const reviewFour = defineLesson({
  id: 'tere-a1-review-04', number: 4, bookId, premium: true, checkpointTitle: 'Seda te juba oskate',
  checkpointSubtitle: 'Закрепление урока 4', requiresCompletion: fourthLesson.id, requiredBeforeLesson: 5,
  deferredSources: [{ page: 40, exercise: '2', medium: 'oral_practice' }, { page: 40, exercise: '3', medium: 'user_excluded' }],
  parts: reviewTranslations.map((exercises, index) => ({
    partId: `review-dialogue-${index + 1}`, page: '40', title: `Диалог ${index + 1}`,
    kind: 'practice', templateType: 'free_text_translation', exercises,
  })),
})
