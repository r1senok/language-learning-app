import type { FillBlank, MultipleChoice, WordOrderExercise } from './engine.ts'
import { estonianNumber } from './tereLessonFiveNumbers.ts'
import { sentenceOrder } from './wordBank.ts'

type Translation = [prompt: string, ...answers: string[]]

function translate(prefix: string, page: number, exercise: number, rows: Translation[], key = 216,
  context?: (index: number) => string | undefined, firstItem = 1): WordOrderExercise[] {
  return rows.map(([prompt, ...answers], index) =>
    sentenceOrder(`${prefix}-q${index + firstItem}`, prompt, answers, { page, exercise, item: index + firstItem, key }, context?.(index)))
}

function gap(page: number, exercise: number, item: number, prompt: string, correct: string, choices: string[], context?: string): FillBlank {
  const [before, after] = prompt.split('…')
  return {
    id: `l5-ex${exercise}-q${item}`, kind: 'fill_blank', prompt, correct, explanation: correct, context,
    sentence: { before, after }, options: [...new Set([correct, ...choices])].map((text) => ({ id: text, text })),
    source: { page, exercise, item, key: 216 },
  }
}

function numberChoice(id: string, value: number, alternatives: number[], reverse = false): MultipleChoice {
  const correct = String(value)
  return {
    id, kind: 'multiple_choice', prompt: reverse ? estonianNumber(value) : correct, correct, explanation: estonianNumber(value),
    instruction: reverse ? 'Выберите число' : 'Выберите эстонскую запись',
    promptLanguage: reverse ? 'et' : 'ru', optionLanguage: reverse ? undefined : 'et', presentation: { kind: 'text' },
    options: [value, ...alternatives].map((n) => ({ id: String(n), text: reverse ? String(n) : estonianNumber(n) })),
    source: { page: 41 },
  }
}

export const teenPractice = [
  numberChoice('l5-teen-12', 12, [11, 13, 17]), numberChoice('l5-teen-17', 17, [12, 16, 19]),
  numberChoice('l5-teen-14', 14, [13, 15, 18], true),
]
export const tensPractice = [numberChoice('l5-tens-20', 20, [30, 40, 60]), numberChoice('l5-tens-80', 80, [50, 70, 90], true)]
const buildNumber = (n: number): WordOrderExercise => ({
  ...sentenceOrder(`l5-number-order-${n}`, String(n), [estonianNumber(n)], { page: 41 }),
  instruction: 'Соберите число из слов',
})
export const compoundOrder = [buildNumber(22), buildNumber(48)]
export const compoundChoice = [numberChoice('l5-compound-35', 35, [21, 48, 99]), numberChoice('l5-compound-99', 99, [22, 35, 48], true)]
export const numberReview = [
  numberChoice('l5-number-review-13', 13, [12, 14, 17]), numberChoice('l5-number-review-40', 40, [20, 50, 70]),
  buildNumber(27), numberChoice('l5-number-review-52', 52, [21, 35, 48], true), numberChoice('l5-number-review-300', 300, [200, 400, 500]),
]

export const timePractice = ['13.00', '12.15', '12.30', '12.45'].map((prompt, index): MultipleChoice => {
  const forms = ['Kell on üks.', 'Kell on veerand üks.', 'Kell on pool üks.', 'Kell on kolmveerand üks.']
  const correct = forms[index]
  return { id: `l5-time-${index + 1}`, kind: 'multiple_choice', prompt, correct, explanation: correct,
    instruction: 'Выберите выражение времени', presentation: { kind: 'text' },
    optionLanguage: 'et', options: forms.map((text) => ({ id: text, text })), source: { page: 42 } }
})

const onlyItems = [
  ['Tõnu tuleb … kell 11.15.', 'alles'], ['Me tuleme … 23.00.', 'alles'], ['… mina räägin vene keeles.', 'ainult'],
  ['Kas … sina tuled?', 'ainult'], ['Kas te tulete … kell 24.00?', 'alles'], ['Tuleme … meie.', 'ainult'],
  ['Kohtume … meie.', 'ainult'], ['Nad kohtuvad … kell 22.00.', 'alles'], ['Kas … teie oskate inglise keelt?', 'ainult'],
]
export const onlyPractice = onlyItems.map(([prompt, answer], i) => gap(45, 9, i + 1, prompt, answer, ['alles', 'ainult']))

export const timeTranslations = translate('l5-ex11', 45, 11, [
  ['Который час?', 'Mis kell on?'], ['Когда ты придёшь?', 'Millal sa tuled?'], ['Я приду в пять.', 'Ma tulen kell viis.'],
  ['Во сколько мы встретимся?', 'Mis kell me kohtume?', 'Mis kell me saame kokku?'],
  ['Встретимся в четверть седьмого.', 'Kohtume veerand seitse.', 'Saame kokku veerand seitse.'],
  ['Во сколько они встречаются?', 'Mis kell nad kohtuvad?', 'Mis kell nad saavad kokku?'],
  ['Они встречаются без четверти девять.', 'Nad kohtuvad kolmveerand üheksa.', 'Nad saavad kokku kolmveerand üheksa.'],
  ['Сейчас четверть одиннадцатого.', 'Praegu on kell veerand üksteist.'],
  ['Сейчас ровно полвосьмого.', 'Praegu on kell täpselt pool kaheksa.'],
  ['Только вы придёте?', 'Kas ainult teie tulete?'], ['Я приду приблизительно в час.', 'Ma tulen kell üks.', 'Ma tulen umbes kell üks.'],
  ['Я не знаю, который час.', 'Ma ei tea, mis kell on.'], ['Я считаю, что он придёт.', 'Ma arvan, et ta tuleb.'],
  ['Я знаю, что они встречаются в полпятого.', 'Ma tean, et nad kohtuvad pool viis.', 'Ma tean, et nad saavad kokku pool viis.'],
  ['Мы придём только в десять.', 'Me tuleme alles kell kümme.'],
]).map((question, index) => ({ ...question, source: { ...question.source, page: index < 7 ? 45 : 46 } }))

const arrival = [
  ['Me ei … (15.00).', 'tule kell kolm'], ['Sa … (11.30).', 'tuled pool kaksteist'], ['Ta … (8.00).', 'tuleb kell kaheksa'],
  ['Te ei … (12.45).', 'tule kolmveerand üks'], ['Me … (13.15).', 'tuleme veerand kaks'],
  ['Te … (17.45).', 'tulete kolmveerand kuus'], ['Nad … (16.00).', 'tulevad kell neli'],
]
export const arrivalPractice = arrival.map(([prompt, correct], i) =>
  gap(46, 12, i + 2, prompt, correct, arrival.slice(i + 1).concat(arrival.slice(0, i)).slice(0, 3).map(([, text]) => text)))

const subjects = ['ma', 'sa', 'ta', 'me', 'te', 'nad']
const subjectItems = [
  ['… saame kokku.', 'me'], ['… tuleb.', 'ta'], ['(Он) … ei tea.', 'ta'], ['… kohtute.', 'te'],
  ['… teavad.', 'nad'], ['(Они) … ei saa kokku.', 'nad'], ['… arvavad.', 'nad'],
  ['(Она) … ei tule.', 'ta'], ['… kohtud.', 'sa'], ['… arvab.', 'ta'], ['(Мы) … ei kohtu.', 'me'],
]
export const subjectPractice = subjectItems.map(([prompt, correct], i) => gap(46, 13, i + 2, prompt, correct, subjects))
const meetings = [
  ['Nad … .', 'saavad kokku'], ['Me ei … .', 'saa kokku'], ['Meie … .', 'saame kokku'], ['Sina … .', 'saad kokku'],
  ['Nemad ei … .', 'saa kokku'], ['Tema … .', 'saab kokku'], ['Teie … .', 'saate kokku'], ['Ma … .', 'saan kokku'],
]
export const meetingPractice = meetings.map(([prompt, correct], i) =>
  gap(46, 14, i + 2, prompt.replace(' .', '.'), correct, ['saan kokku', 'saavad kokku', 'saa kokku', 'saame kokku', 'saad kokku', 'saab kokku', 'saate kokku']))

const quantities: [string, string, number][] = [
  ['õpetaja', 'õpetajat', 15], ['arst', 'arsti', 11], ['naaber', 'naabrit', 3], ['inimene', 'inimest', 1000],
  ['töö', 'tööd', 2], ['aasta', 'aastat', 100], ['kontor', 'kontorit', 1], ['kott', 'kotti', 6],
  ['maja', 'maja', 4], ['auto', 'autot', 7], ['arvuti', 'arvutit', 13],
]
export const quantityPractice = quantities.flatMap(([lemma, partitive, number], i) => {
  const alternatives = quantities.slice(i + 1).concat(quantities.slice(0, i)).slice(0, 2).map(([, form]) => form)
  const choices = [lemma, partitive, ...alternatives]
  return [
    gap(48, 15, i + 2, 'Mitu …?', partitive, choices, lemma),
    { ...gap(48, 15, i + 2, `${number} ….`, number === 1 ? lemma : partitive, choices, lemma), id: `l5-ex15-q${i + 2}-answer` },
  ]
})

export const quantityTranslations = translate('l5-ex16', 48, 16, [
  ['Это ученики.', 'Need on õpilased.'], ['Четыре ученика.', 'Neli õpilast.'], ['Сколько соседей?', 'Mitu naabrit?'],
  ['Семь соседей.', 'Seitse naabrit.'], ['Кто это?', 'Kes need on?'], ['Это мои соседи.', 'Need on minu naabrid.'],
  ['Это мои друзья.', 'Need on minu sõbrad.'], ['Сколько друзей?', 'Mitu sõpra?'], ['Сто друзей.', 'Sada sõpra.'],
  ['Трое коллег.', 'Kolm kolleegi.', 'Kolm töökaaslast.'], ['Сколько машин?', 'Mitu autot?'], ['Сто машин.', 'Sada autot.'],
  ['Это машины.', 'Need on autod.'], ['Кто это?', 'Kes need on?'], ['Это наши коллеги.', 'Need on meie kolleegid.', 'Need on meie töökaaslased.'],
], 216, i => i === 4 ? 'Это мои соседи.' : i === 13 ? 'Это наши коллеги.' : undefined)

const absence = [
  ['… praegu ei ole.', 'arst', 'arsti'], ['Sinu … ei ole.', 'kott', 'kotti'], ['… ei ole.', 'töö', 'tööd'],
  ['… veel ei ole.', 'sekretär', 'sekretäri'], ['… veel ei ole.', 'naaber', 'naabrit'],
  ['… ei ole ja ei tule. ☹', 'raha', 'raha'], ['… ei ole.', 'auto', 'autot'],
]
export const absencePractice = absence.map(([prompt, lemma, correct], i) =>
  gap(49, 19, i + 2, prompt, correct, [lemma, ...absence.slice(i + 1).concat(absence.slice(0, i)).slice(0, 2).map(([, , form]) => form)], lemma))

const finalTranslations: Translation[] = [
  ['Сколько тебе лет?', 'Kui vana sa oled?'], ['Мне 20 лет.', 'Ma olen kakskümmend aastat vana.'],
  ['Соседа нет.', 'Naabrit ei ole.'], ['Сколько вам лет?', 'Kui vana te olete?'], ['Мне 30 лет.', 'Ma olen kolmkümmend aastat vana.'],
  ['Пять вечеров.', 'Viis õhtut.'], ['Тридцать четыре ученика.', 'Kolmkümmend neli õpilast.'],
  ['Шесть домов.', 'Kuus maja.'], ['Семь дней.', 'Seitse päeva.'], ['Нет друга.', 'Ei ole sõpra.'],
  ['Два врача.', 'Kaks arsti.'], ['Три учителя.', 'Kolm õpetajat.'], ['Сколько сумок?', 'Mitu kotti?'],
  ['Одна работа.', 'Üks töö.'], ['Ему 1 год.', 'Ta on üks aasta vana.'], ['Кого нет?', 'Keda siin ei ole?'],
  ['Десять машин.', 'Kümme autot.'], ['Кого ты видишь?', 'Keda sa näed?'], ['Начальника ещё нет.', 'Ülemust veel ei ole.'],
  ['Что они видят?', 'Mida nad näevad?'], ['Они видят картину.', 'Nad näevad pilti.'],
  ['Сто знакомых.', 'Sada tuttavat.'], ['Учебника нет.', 'Õpikut ei ole.'],
  ['К сожалению, сейчас нет времени.', 'Kahjuks praegu ei ole aega.'],
]
export const finalPractice = translate('l5-ex21', 49, 21, finalTranslations)
  .map((question, index) => ({ ...question, source: { page: 49, exercise: 21, item: index < 20 ? index + 1 : index, key: 216 } }))

const objects = ['mind', 'sind', 'teda', 'meid', 'teid', 'neid']
export const objectAbsence = subjects.slice(1).map((subject, i) => gap(50, 22, i + 2, '… ei ole.', objects[i + 1], objects, subject))
const objectItems = [
  ['Me ei näe … .', 'nemad', 'neid'], ['Ma armastan … .', 'teie', 'teid'], ['Priit näeb … .', 'teie', 'teid'],
  ['Ljuba ja Ira näevad … .', 'sina', 'sind'], ['Kuidas te ei näe …?', 'mina', 'mind'], ['Kas sa armastad …?', 'tema', 'teda'],
  ['Kas te näete …?', 'meie', 'meid'], ['Miks sa ei näe …?', 'tema', 'teda'],
]
export const objectPractice = objectItems.map(([prompt, lemma, correct], i) =>
  gap(50, 23, i + 2, prompt.replace(' .', '.'), correct, objects, lemma))
export const objectTranslations = [
  ['его', 'teda'], ['вас', 'teid'], ['её, его', 'teda'], ['нас', 'meid'], ['их', 'neid'],
].map(([ru, answer], i) => gap(50, 24, i + 2, '… ei ole.', answer, objects, ru))

const reviewDialogues: Translation[][] = [
  [
    ['Здравствуйте!', 'Tere!'], ['Привет!', 'Tervist!'], ['Меня зовут Петя.', 'Minu nimi on Petja.'], ['Петя?', 'Petja?'],
    ['Да, Петя. А как вас зовут?', 'Jah, Petja. Aga kuidas on Teie nimi?'],
    ['Я Алексей Петрович.', 'Mina olen Aleksei Petrovitš.'], ['Как, простите?', 'Kuidas palun?'],
    ['Алексей Петрович.', 'Aleksei Petrovitš.'], ['Очень приятно.', 'Väga meeldiv.'], ['Мне также.', 'Minul samuti.', 'Minul ka.'],
  ],
  [
    ['Познакомьтесь, это мой коллега Антон, это моя подруга Яна, это мой друг Дима, это моя соседка Женя, это мой хороший знакомый Игорь.',
      ...['kolleeg', 'töökaaslane'].map((word) => `Saage tuttavaks, see on minu ${word} Anton, see on minu sõbranna Jana, see on minu sõber Dima, see on minu naaber Ženja, see on minu hea tuttav Igor.`)],
    ['Очень приятно!', 'Väga meeldiv!'],
  ],
]
export const reviewIntroduction = reviewDialogues.map((rows, i) =>
  translate(`review-5-dialogue-${i + 1}`, 51, 1, rows, 216, turn => `Диалог ${i + 1} · ${turn % 2 ? 'B' : 'A'}`)
    .map((question, turn) => ({ ...question, source: { page: 51, exercise: 1, item: i + 1, key: i === 1 || turn >= 8 ? 217 : 216 } })))

const possessiveReviewItems: [string, string[]][] = [
  ['ваш', ['teie']], ['моё', ['minu', 'mu']], ['твоё', ['sinu', 'su']], ['его', ['tema', 'ta']], ['их', ['nende']], ['наш', ['meie', 'me']],
]
export const reviewPossessives = possessiveReviewItems.map(([prompt, accepted], i): MultipleChoice => {
  const choices = [...accepted, ...possessiveReviewItems.slice(i + 1).concat(possessiveReviewItems.slice(0, i)).slice(0, 2).map(([, [form]]) => form)]
  return { id: `review-5-possessive-${i + 1}`, kind: 'multiple_choice', prompt, correct: accepted[0], accepted,
    explanation: accepted.join(' / '), presentation: { kind: 'text' }, promptLanguage: 'ru', optionLanguage: 'et',
    options: choices.map((text) => ({ id: text, text })), source: { page: 51, exercise: 2, item: i + 1, key: 217 } }
})

const possessivePairs: [string, string, string, boolean?][] = [
  ['naaber', 'majad', 'naabri', true], ['mina', 'sekretär', 'minu'], ['õpilane', 'töö', 'õpilase'],
  ['õpetaja', 'õpikud', 'õpetaja', true], ['nemad', 'kontor', 'nende'], ['isa', 'pank', 'isa'],
  ['kolleeg', 'arvutid', 'kolleegi', true], ['tema', 'restoran', 'tema'], ['arst', 'polikliinik', 'arsti'],
  ['sõber', 'raha', 'sõbra'], ['meie', 'pastakad', 'meie', true], ['sina', 'maja', 'sinu'],
]
export const reviewOwnership = possessivePairs.flatMap(([owner, item, genitive, plural], i) => {
  const subject = plural ? 'need' : 'see'
  const start = plural ? 'Need' : 'See'
  const oma = plural ? 'omad' : 'oma'
  const source = { page: 51, exercise: 3, item: i + 3, key: 217 }
  const context = `${owner} · ${item}`
  return [
    { ...sentenceOrder(`review-5-ownership-${i + 3}-question`, context, [`Kelle ${item} ${subject} on?`], source),
      instruction: 'Составьте вопрос о принадлежности', promptLanguage: 'et' as const },
    { ...sentenceOrder(`review-5-ownership-${i + 3}-answer`, `Kelle ${item} ${subject} on?`,
      [`${start} on ${genitive} ${item}.`, `${start} on ${genitive} ${oma}.`], source, context),
      instruction: 'Ответьте на вопрос', promptLanguage: 'et' as const },
  ]
})
