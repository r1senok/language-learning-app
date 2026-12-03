import type { Exercise } from './engine.ts'
import { defineLesson } from './lessonModel.ts'
import type { DialogueTurn, TheoryPanel } from './readerContent.ts'
import { estonianNumber } from './tereLessonFiveNumbers.ts'
import {
  absencePractice, arrivalPractice, compoundChoice, compoundOrder, finalPractice, meetingPractice, numberReview, objectAbsence,
  objectPractice, objectTranslations, onlyPractice, quantityPractice, quantityTranslations, reviewIntroduction, reviewOwnership,
  reviewPossessives, subjectPractice, teenPractice, tensPractice, timePractice, timeTranslations,
} from './tereLessonFivePractice.ts'
import { lessonFiveVocabulary } from './tereLessonFiveVocabulary.ts'

const bookId = 'tere-a1'
const paragraph = (text: string): TheoryPanel => ({ kind: 'paragraph', text })
const table = (headers: string[], rows: string[][], estonianColumns: number[] = [0]): TheoryPanel =>
  ({ kind: 'table', headers, rows, estonianColumns, scrollable: headers.length > 2 })
function theory(partId: string, page: string, title: string, ...panels: TheoryPanel[]) {
  return { partId, page, title, kind: 'theory' as const, templateType: 'theory' as const,
    panels: [{ kind: 'heading' as const, title }, ...panels] }
}
function practice(partId: string, page: string, templateType: 'word_intro' | 'multiple_choice' | 'word_order' | 'fill_blank',
  title: string, exercises: Exercise[], examples?: string[]) {
  return { partId, page, templateType, title, kind: 'practice' as const, exercises, examples }
}
function vocabulary(partId: string, page: number, title: string) {
  return practice(partId, String(page), 'word_intro', title,
    lessonFiveVocabulary.filter((word) => word.page === page).map(({ id, et, ru, forms, numericValue, catalogId }) => ({
      id: `l5-word-${id}`, kind: 'word_intro', prompt: et, explanation: ru, source: { page },
      word: { et, ru, forms, numericValue, catalogId },
    })))
}
const numberTable = (numbers: number[]) =>
  table(['Число', 'По-эстонски'], numbers.map((n) => [String(n), estonianNumber(n)]), [1])
const phrases = (items: [string, string][]): TheoryPanel =>
  ({ kind: 'phrases', items: items.map(([et, ru]) => ({ et, ru })) })

const dialogues: DialogueTurn[][] = [
  ['Vabandage, mis kell on?', 'Kell on täpselt 10.00.', 'Alles kümme! Hurraa! Aitäh!', 'Palun, palun!'],
  ['Tere!', 'Tere!', 'Kas sa tuled kell 11.00?', 'Ei, ma tulen 11.30.', 'Hästi.'],
  ['Mis kell me kokku saame?', '13.45.', 'Alles kolmveerand kaks? Aga kes veel tuleb?', 'Ainult mina.', 'Ainult sina? Hmm...'],
  ['Millal te kohtute?', 'Ma ei tea täpselt.', 'Kuidas sa ei tea?', 'Ma arvan, et kuskil kell 14.00 või kell 16.00.'],
  ['Mis kell sa tuled?', 'Ma ei tea, ma arvan, et umbes kell 15.00 või kell 15.30.', 'Olgu.'],
].map((turns) => turns.map((text, i): DialogueTurn => ({ speaker: i % 2 ? 'B' : 'A', language: 'et', text })))

const nounCases = [
  ['inimene', 'inimese', 'inimest'], ['õpilane', 'õpilase', 'õpilast'], ['arst', 'arsti', 'arsti'],
  ['õpetaja', 'õpetaja', 'õpetajat'], ['töö', 'töö', 'tööd'], ['aasta', 'aasta', 'aastat'], ['naaber', 'naabri', 'naabrit'],
  ['maja', 'maja', 'maja'], ['pastakas', 'pastaka', 'pastakat'], ['aeg', 'aja', 'aega'], ['raha', 'raha', 'raha'],
  ['kontor', 'kontori', 'kontorit'], ['keel', 'keele', 'keelt'],
]

export const fifthLesson = defineLesson({
  id: 'tere-a1-05', number: 5, bookId, premium: true, requiresCompletion: 'tere-a1-review-04',
  enforcePrerequisite: true, phrasePronunciation: 'device',
  autoStudyCatalogIds: lessonFiveVocabulary.flatMap(({ page, catalogId }) => page !== 41 && catalogId ? [catalogId] : []),
  deferredSources: [
    { page: 41, medium: 'audio', resource: 17 }, { page: 42, exercise: '1', medium: 'audio', resource: 18 },
    { page: 42, exercise: '2', medium: 'oral_practice' }, { page: 42, exercise: '3', medium: 'audio', resource: 19 },
    { page: 42, medium: 'audio', resource: 20 },
    { page: 43, exercise: '4', medium: 'image', reason: 'requires_missing_image' },
    { page: 43, exercise: '5', medium: 'audio', resource: 21 },
    { page: 44, exercise: '6', medium: 'image', reason: 'requires_missing_image' },
    { page: 44, exercise: '7.2', medium: 'missing_source', resource: 232 },
    { page: 45, exercise: '8', medium: 'audio', resource: 22 },
    { page: 45, exercise: '10', medium: 'audio', resource: 23 },
    { page: 46, exercise: '11.2', medium: 'audio', resource: 73 }, { page: 46, medium: 'video', resource: 12 },
    { page: 48, exercise: '16.2', medium: 'audio', resource: 74 }, { page: 48, exercise: '17', medium: 'oral_practice' },
    { page: 49, exercise: '18', medium: 'image', reason: 'requires_missing_image' },
    { page: 49, exercise: '20', medium: 'image', reason: 'requires_missing_image' },
    { page: 49, exercise: '21.2', medium: 'audio', resource: 75 },
    { page: 50, medium: 'video', resource: 13 }, { page: 50, exercise: '25', medium: 'external_activity' },
  ],
  parts: [
    vocabulary('numbers-zero-ten', 41, 'Числа от 0 до 10'),
    theory('teen-theory', '41', 'Числа от 11 до 19',
      paragraph('К единице прибавляем -teist и пишем всё слитно. Üks + teist = üksteist (11).'),
      numberTable([11, 12, 13, 14, 15, 16, 17, 18, 19])),
    practice('teen-practice', '41', 'multiple_choice', 'Числа 11–19', teenPractice),
    theory('tens-theory', '41', 'Десятки', paragraph('Для десятков прибавляем -kümmend к числу от двух до девяти. Например, kaks + kümmend = kakskümmend (20). Само число 10 — kümme.'),
      numberTable([20, 30, 40, 50, 60, 70, 80, 90])),
    practice('tens-practice', '41', 'multiple_choice', 'Десятки', tensPractice),
    theory('compound-theory', '41', 'Десяток и единица', paragraph('Сначала десяток, затем через пробел единица: kakskümmend üks — 21.'),
      numberTable([21, 22, 27, 35, 48, 52, 99])),
    practice('compound-order', '41', 'word_order', 'Соберите число', compoundOrder),
    practice('compound-choice', '41', 'multiple_choice', 'Распознайте число', compoundChoice),
    theory('hundreds-theory', '41', 'Сотни и тысячи',
      paragraph('Сто — sada. Для нескольких сотен число и sada пишутся слитно. Остаток пишется отдельно. Tuhat пишется отдельно от количества тысяч.'),
      numberTable([100, 101, 200, 201, 300, 400, 500, 1000, 2000])),
    practice('number-review', '41', 'multiple_choice', 'Повторите числа', numberReview),
    theory('ask-time', '42', 'Который час?', phrases([
      ['Mis kell on?', 'Который час?'], ['Ei tea.', 'Не знаю.'],
      ['Praegu on täpselt üks (13.00).', 'Сейчас ровно час.'],
      ['Kell on praegu umbes (kuskil) kaks.', 'Сейчас приблизительно (где-то) два.'],
      ['Alles üks!', 'Только час!'], ['Kell on juba üks!', 'Уже час!'],
    ])),
    theory('tell-time', '42', 'Четверть и половина часа',
      paragraph('На ровном часу называем текущий час. После veerand, pool и kolmveerand называем следующий час. Например, 12.45 — kolmveerand üks.'),
      table(['Время', 'По-эстонски', 'По-русски'], [
        ['13.00', 'Kell on üks.', 'Час.'], ['12.15', 'Kell on veerand üks.', 'Четверть первого.'],
        ['12.30', 'Kell on pool üks.', 'Половина первого.'], ['12.45', 'Kell on kolmveerand üks.', 'Без четверти час.'],
      ], [1])),
    vocabulary('time-vocabulary', 42, 'Новая лексика'),
    practice('time-practice', '42', 'multiple_choice', 'Выражения времени', timePractice),
    theory('arrange-meetings', '42–43', 'Во сколько мы встретимся?', phrases([
      ['Millal / Mis kell sa tuled?', 'Когда / в какое время ты придёшь?'],
      ['Ma tulen kell kaks (14.00) või kell kolm (15.00).', 'Я приду в два или в три часа.'],
      ['Ma arvan, et umbes kell kaks (14.00).', 'Я думаю, что приблизительно в два часа.'],
      ['Kes veel tuleb?', 'Кто ещё придёт?'], ['Ainult mina.', 'Только я.'],
      ['Millal / Mis kell me kohtume?', 'Когда / во сколько мы встретимся?'],
      ['Kohtume veerand kolm (14.15).', 'Встретимся в четверть третьего.'],
      ['Millal / Mis kell nad saavad kokku?', 'Когда / во сколько они встречаются?'],
      ['Nad saavad kokku kolmveerand neli (15.45).', 'Они встречаются без четверти четыре.'],
      ['Palju kell on?', 'Сколько времени?'],
    ])),
    vocabulary('meeting-vocabulary', 43, 'Новая лексика'),
    theory('ex07-dialogues', '44', 'Прочитайте диалоги', { kind: 'reading-dialogues', dialogues }),
    theory('only-theory', '43–45', 'Alles или ainult?',
      paragraph('Alles указывает на время: что-то произойдёт только к этому часу или ещё рано. Ainult ограничивает, кто или что участвует.'),
      phrases([['Ma tulen alles kell 13.00.', 'Я приду только в 13.00.'], ['Ainult mina tulen.', 'Только я приду.']])),
    practice('ex09-only', '45', 'fill_blank', 'Alles или ainult?', onlyPractice),
    practice('ex11-time-translations', '45–46', 'word_order', 'Переведите', timeTranslations),
    practice('ex12-arrival', '46', 'fill_blank', 'Формы tulema', arrivalPractice, ['Ma tulen veerand neli (15.15).']),
    practice('ex13-subjects', '46', 'fill_blank', 'Местоимения', subjectPractice, ['Ma tulen.']),
    practice('ex14-meetings', '46', 'fill_blank', 'Формы kokku saama', meetingPractice, ['Mina saan kokku.']),
    theory('partitive-theory', '46–47', 'Osastav',
      paragraph('Это третий из основных падежей. Он отвечает на вопросы keda? (кого?), mida? (чего? что?) и mitu? (сколько?). Форма может оканчиваться на -t, -d или гласный. Запоминайте её вместе с nimetav и omastav.'),
      table(['NIMETAV', 'OMASTAV', 'OSASTAV'], nounCases, [0, 1, 2]),
      phrases([['Keda sa näed? Ma näen tuttavat.', 'Кого ты видишь? Я вижу знакомого.'],
        ['Mida sa näed? Ma näen kontorit.', 'Что ты видишь? Я вижу контору.']])),
    vocabulary('partitive-vocabulary', 47, 'Новая лексика'),
    theory('quantity-theory', '47', 'Сколько? Mitu?',
      paragraph('После mitu и чисел больше одного ставим существительное в osastav единственного числа. После üks берём nimetav.'),
      table(['Вопрос или число', 'Перевод'], [
        ['Mitu pastakat? 5 pastakat.', 'Сколько ручек? 5 ручек.'],
        ['Mitu teatrit? 1 teater.', 'Сколько театров? 1 театр.'],
        ['3 teatrit · 10 teatrit · 100 teatrit · 1 000 000 teatrit', '3, 10, 100, 1 000 000 театров.'],
        ['5 inimest · 6 arsti · 2 naabrit', '5 человек, 6 врачей, 2 соседа.'],
      ])),
    practice('ex15-quantity', '48', 'fill_blank', 'Сколько?', quantityPractice, ['Mitu õpilast? — 3 õpilast.']),
    practice('ex16-quantity-translations', '48', 'word_order', 'Переведите', quantityTranslations),
    theory('age-theory', '48', 'Возраст',
      paragraph('Возраст спрашиваем с Kui vana…? Для возраста больше года используем aastat, форму osastav от aasta.'),
      phrases([['Kui vana sa oled?', 'Сколько тебе лет?'], ['Mina olen 25 aastat vana.', 'Мне 25 лет.'],
        ['Kui vana te olete?', 'Сколько вам лет?'], ['Ma olen 45 aastat vana.', 'Мне 45 лет.'],
        ['Ma olen 28 aastat vana.', 'Мне 28 лет.']])),
    theory('absence-theory', '49', 'Отрицание с ei ole',
      paragraph('Когда говорим, что чего-то или кого-то нет, используем форму osastav.'),
      phrases([['Teatrit ei ole.', 'Нет театра.'], ['Ei ole aega.', 'Нет времени.'], ['Ei ole pastakat.', 'Нет ручки.']])),
    practice('ex19-absence', '49', 'fill_blank', 'Кого или чего нет?', absencePractice, ['Õpetajat ei ole.']),
    practice('ex21-translations', '49', 'word_order', 'Переведите', finalPractice),
    theory('object-pronouns', '50', 'Keda? Местоимения в osastav',
      table(['NIMETAV', 'OMASTAV', 'OSASTAV'], [
        ['mina / ma', 'minu / mu', 'mind (меня)'], ['sina / sa', 'sinu / su', 'sind (тебя)'],
        ['tema / ta', 'tema / ta', 'teda (его, её)'], ['meie / me', 'meie / me', 'meid (нас)'],
        ['teie / te', 'teie / te', 'teid (вас)'], ['nemad / nad', 'nende', 'neid (их)'],
      ], [0, 1, 2]),
      phrases([['Keda sa armastad?', 'Кого ты любишь?'],
        ['Loomulikult ma armastan ainult sind.', 'Естественно, я люблю только тебя.']])),
    practice('ex22-object-absence', '50', 'fill_blank', 'Кого нет?', objectAbsence, ['Ma → Mind ei ole.']),
    practice('ex23-object-context', '50', 'fill_blank', 'Местоимения в контексте', objectPractice, ['Kas sa näed teda (tema)?']),
    practice('ex24-object-translations', '50', 'fill_blank', 'Переведите местоимение', objectTranslations, ['Меня → Mind ei ole.']),
  ],
})

export const reviewFive = defineLesson({
  id: 'tere-a1-review-05', number: 5, bookId, premium: true, checkpointTitle: 'Seda te juba oskate',
  checkpointSubtitle: 'Закрепление урока 5', requiresCompletion: fifthLesson.id, requiredBeforeLesson: 6, enforcePrerequisite: true,
  deferredSources: [{ page: 51, exercise: '4', medium: 'missing_answer_key' }],
  parts: [
    practice('review-dialogue-1', '51', 'word_order', 'Диалог 1', reviewIntroduction[0]),
    practice('review-dialogue-2', '51', 'word_order', 'Диалог 2', reviewIntroduction[1]),
    practice('review-possessives', '51', 'multiple_choice', 'Притяжательные местоимения', reviewPossessives),
    practice('review-ownership', '51', 'word_order', 'Принадлежность', reviewOwnership, [
      'ema · kott — Kelle kott see on? See on ema kott. / See on ema oma.',
      'tuttav · telefonid — Kelle telefonid need on? Need on tuttava telefonid. / Need on tuttava omad.',
    ]),
  ],
})
