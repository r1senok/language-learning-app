import type { FillBlank, FreeTextTranslation } from './engine.ts'
import { sentenceOrder } from './wordBank.ts'

type Translation = [prompt: string, ...answers: string[]]

function translations(page: number, exercise: number, items: Translation[]) {
  return items.map(([prompt, ...answers], index) =>
    sentenceOrder(`l4-ex${exercise}-q${index + 1}`, prompt, answers,
      { page, exercise, subsection: 1, item: index + 1, key: 216 }))
}

function pairedTranslations(page: number, exercise: number, items: (Translation | [Translation, Translation])[]) {
  return items.flatMap((item, index) => {
    const pair = typeof item[0] === 'string' ? [item as Translation] : item as [Translation, Translation]
    return pair.map(([prompt, ...answers], turn) =>
      sentenceOrder(`l4-ex${exercise}-q${index + 1}-${turn + 1}`, prompt, answers,
        { page, exercise, subsection: exercise === 15 ? undefined : 1, item: index + 1, key: 216 },
        pair.length === 2 ? pair[1 - turn][0] : undefined))
  })
}

export const introductions = translations(33, 5, [
  ['Меня зовут …', 'Minu nimi on …'],
  ['Познакомьтесь.', 'Saage tuttavaks.'],
  ['Как тебя зовут?', 'Kuidas on sinu nimi?', 'Mis on sinu nimi?'],
  ['Очень приятно!', 'Väga meeldiv!'],
  ['Ваше имя, пожалуйста.', 'Teie nimi, palun.'],
  ['Мне также.', 'Minul samuti.', 'Minul ka.'],
  ['Как ваша фамилия?', 'Kuidas on teie perekonnanimi?', 'Mis on teie perekonnanimi?'],
  ['Познакомьтесь — это мой коллега Март Каур.', 'Saage tuttavaks - see on minu töökaaslane Mart Kaur.', 'Saage tuttavaks - see on minu kolleeg Mart Kaur.'],
  ['Это твой начальник?', 'Kas see on sinu ülemus?'],
  ['Познакомьтесь — это мой сосед.', 'Saage tuttavaks - see on minu naaber.'],
])

export const ownership = pairedTranslations(35, 6, [
  [['Чья это работа?', 'Kelle töö see on?'], ['Это работа учителя.', 'See on õpetaja töö.']],
  [['Чья это сумка?', 'Kelle kott see on?'], ['Это сумка врача.', 'See on arsti kott.']],
  [['Чей этот банк?', 'Kelle pank see on?'], ['Это банк мамы.', 'See on ema pank.']],
  [['Чья это работа?', 'Kelle töö see on?'], ['Это работа папы.', 'See on isa töö.']],
  [['Чьё это?', 'Kelle oma see on?'], ['Это учителя.', 'See on õpetaja oma.']],
  [['Чьё это?', 'Kelle oma see on?'], ['Это врача.', 'See on arsti oma.']],
  [['Чьё это?', 'Kelle oma see on?'], ['Это мамы.', 'See on ema oma.']],
  [['Чьё это?', 'Kelle oma see on?'], ['Это папы.', 'See on isa oma.']],
])

function gap(page: number, exercise: number, item: number, prompt: string, correct: string, choices: readonly string[], context?: string): FillBlank {
  const [before, after] = prompt.split('…')
  return {
    id: `l4-ex${exercise}-q${item}`, kind: 'fill_blank', prompt, correct, explanation: correct, context,
    sentence: { before, after }, options: [...new Set(choices)].map((text) => ({ id: text, text })),
    source: { page, exercise, item, key: 216 },
  }
}

const plurals = [
  ['pilt', 'pildi', 'pildid', 'картины'], ['päev', 'päeva', 'päevad', 'дни'], ['sõber', 'sõbra', 'sõbrad', 'друзья'],
  ['töökaaslane', 'töökaaslase', 'töökaaslased', 'коллеги'], ['kontor', 'kontori', 'kontorid', 'конторы'], ['keel', 'keele', 'keeled', 'языки'],
  ['arst', 'arsti', 'arstid', 'врачи'], ['sõbranna', 'sõbranna', 'sõbrannad', 'подруги'], ['maja', 'maja', 'majad', 'дома'],
  ['polikliinik', 'polikliiniku', 'polikliinikud', 'поликлиники'], ['pank', 'panga', 'pangad', 'банки'], ['park', 'pargi', 'pargid', 'парки'],
  ['restoran', 'restorani', 'restoranid', 'рестораны'], ['kolleeg', 'kolleegi', 'kolleegid', 'коллеги'], ['tuttav', 'tuttava', 'tuttavad', 'знакомые'],
  ['töö', 'töö', 'tööd', 'работы'], ['kursus', 'kursuse', 'kursused', 'курсы'], ['raamat', 'raamatu', 'raamatud', 'книги'],
]
export const pluralPractice = plurals.map(([lemma, genitive, plural, ru], index) =>
  gap(36, 8, index + 1, '…', plural, [lemma, genitive, plural, plurals[(index + 1) % plurals.length][2]], `${lemma} · ${genitive} · ${ru}`))

const demonstratives = [
  ['Kelle telefon … on?', 'see'], ['… on naabri auto.', 'see'], ['Kelle pildid … on?', 'need'],
  ['… on õpetaja õpikud.', 'need'], ['Saage tuttavaks, … on minu ülemus Piret.', 'see'],
  ['… on õpilased.', 'need'], ['Saage tuttavaks, … on minu sõbrad Mati ja Kalle.', 'need'],
  ['Kas … on arst?', 'see'], ['Kas … on õpilase tööd?', 'need'], ['Kelle raha … on?', 'see'], ['… on ema raha.', 'see'],
]
export const demonstrativePractice = demonstratives.map(([prompt, correct], i) => gap(37, 9, i + 2, prompt, correct, ['see', 'need']))

export const demonstrativeTranslations = pairedTranslations(37, 10, [
  [['Кто это?', 'Kes see on?'], ['Это папин секретарь.', 'See on isa sekretär.']],
  [['Чей это врач?', 'Kelle arst see on?'], ['Это мамин врач.', 'See on ema arst.']],
  [['Что это?', 'Mis see on?'], ['Это компьютер подруги.', 'See on sõbranna arvuti.']],
  [['Что это?', 'Mis need on?'], ['Это конторы банка.', 'Need on pangakontorid.']],
  [['Чьё это?', 'Kelle oma see on?'], ['Секретаря.', 'Sekretäri oma.']],
  [['Что это?', 'Mis see on?'], ['Это ручка коллеги.', 'See on töökaaslase pastakas.', 'See on kolleegi pastakas.']],
  [['Чьи это книги?', 'Kelle raamatud need on?'], ['Это книги ученика.', 'Need on õpilase omad.']],
  [['Что это?', 'Mis need on?'], ['Это сумки учителя.', 'Need on õpetaja kotid.']],
  [['Что это?', 'Mis see on?'], ['Это ресторан.', 'See on restoran.']],
  [['Кто это?', 'Kes see on?'], ['Это знакомый.', 'See on tuttav.']],
  [['Чьё это упражнение?', 'Kelle harjutus see on?'], ['Это упражнение ученика.', 'See on õpilase harjutus.']],
  [['Чьё это место?', 'Kelle koht see on?'], ['Это место друга.', 'See on sõbra koht.']],
  [['Чьи это деньги?', 'Kelle raha see on?'], ['Это деньги папы.', 'See on isa raha.']],
  [['Это твоя ручка?', 'Kas see on sinu pastakas?'], ['Нет, не моя.', 'Ei, see ei ole minu oma.']],
])

export const possessivePairs = [['minu', 'mu'], ['sinu', 'su'], ['tema', 'ta'], ['meie', 'me'], ['teie', 'te'], ['nende', 'nende']] as const

export const shortPossessives = [0, 3, 4, 2, 1, 5].map((pair, i) => {
  const [long, short] = possessivePairs[pair]
  return gap(38, 12, i + 1, `${long} – …`, short, possessivePairs.map(([, shortForm]) => shortForm))
})

const possessiveGaps = [
  ['… (мой) tuttav.', 'minu'], ['… (его) ema.', 'tema'], ['… (твой) sõber.', 'sinu'],
  ['… (их) töökaaslane.', 'nende'], ['… (ваш) kolleeg.', 'teie'], ['… (наш) naaber.', 'meie'],
]
export const possessivePractice = possessiveGaps.map(([prompt, correct], i) =>
  gap(38, 13, i + 1, prompt, correct, possessivePairs.map(([long]) => long)))

export const possessiveTranslations = pairedTranslations(39, 15, [
  ['Это наша контора.', 'See on meie kontor.'],
  ['Это мой дом.', 'See on minu maja.'],
  [['Кто это?', 'Kes need on?'], ['Это ваши врачи.', 'Need on teie arstid.']],
  ['Это моя фамилия.', 'See on minu perekonnanimi.'],
  ['Это его имя.', 'See on tema nimi.'],
  [['Что это?', 'Mis see on?'], ['Это их работа?', 'Kas see on nende töö?']],
  ['Это ваш парк?', 'Kas see on teie park?'],
  ['Это их поликлиника.', 'See on nende polikliinik.'],
  [['Чей это банк?', 'Kelle pank see on?'], ['Это её банк.', 'See on tema pank.']],
  [['Кто это?', 'Kes need on?'], ['Это мои учителя.', 'Need on minu õpetajad.']],
  ['Это твой ученик?', 'Kas see on sinu õpilane?'],
])

const reviewDialogues: Translation[][] = [
  [
    ['Извините!', 'Vabandage!'], ['Да, пожалуйста.', 'Jah, palun.'], ['Вы говорите по-русски?', 'Kas te räägite vene keelt?'],
    ['Нет, не говорю.', 'Ei, ei räägi.'], ['Ой, как жаль. Извините!', 'Oi, kui kahju! Vabandust!'],
  ],
  [
    ['Здравствуй!', 'Tere!'], ['Добрый день!', 'Tere päevast!'], ['Ты говоришь по-эстонски?', 'Kas sa räägid eesti keelt?'],
    ['Читаю и пишу, но не говорю.', 'Loen ja kirjutan, aga ei räägi.'],
  ],
  [
    ['Прошу прощения!', 'Vabandust!'], ['Да, пожалуйста.', 'Jah, palun.'], ['Вы говорите по-эстонски?', 'Kas te räägite eesti keelt?'],
    ['Очень хорошо.', 'Väga hästi.'], ['Как по-эстонски «всего доброго»?', 'Kuidas on eesti keeles „Всего доброго“?', 'Kuidas on eesti keeles «Всего доброго»?', 'Kuidas on eesti keeles "Всего доброго"?'],
    ['Спасибо!', 'Aitäh!'], ['Не за что.', 'Pole tänu väärt.'],
  ],
]

export const reviewTranslations = reviewDialogues.map((dialogue, index) => dialogue.map(([prompt, ...acceptedAnswers], turn): FreeTextTranslation => ({
  id: `review-4-ex1-${index + 1}-${turn + 1}`,
  kind: 'free_text_translation', prompt, acceptedAnswers, explanation: acceptedAnswers[0],
  context: index === 2 && turn === 5 ? 'Диалог 3 · B: Head ööd! — Спокойной ночи! · A' :
    `Диалог ${index + 1} · ${(turn + Number(index === 2 && turn >= 5)) % 2 ? 'B' : 'A'}`,
  source: { page: 40, exercise: 1, item: index + 1, key: 216 },
})))
