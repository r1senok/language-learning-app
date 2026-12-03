import { units, estonianNumber } from './tereLessonFiveNumbers.ts'

const glossary: [number, string, string, string, string | null][] = [
  [42, 'kell', 'час, часы', 'kell, kella, kella', '06ebe1c5-895f-43f6-a1f7-d7b7c9bd2141'],
  [42, 'täpselt', 'ровно, точно', '', 'd7cc9aac-c692-4faf-9137-e37d9298da2b'],
  [42, 'veerand', 'четверть', 'veerand, veerandi, veerandit', 'a97d5088-1605-4732-8b23-ec725c7b7edb'],
  [42, 'pool', 'половина', 'pool, poole, poolt', '0b7d0806-ef5e-45e8-a60a-932871bf2c4b'],
  [42, 'praegu', 'сейчас', '', 'f0b7c2a8-6540-4f84-9a8d-8accfbeab26b'],
  [42, 'millal', 'когда, во сколько', '', 'c965edf9-95f9-4316-a1b5-910e977f891f'],
  [43, 'kohtuma', 'встречаться', 'kohtuma, kohtuda, kohtun', '07be5636-996f-4387-bb17-b2108c9ce261'],
  [43, 'tulema', 'приходить, прийти', 'tulema, tulla, tulen', '83ccd60b-4955-4a71-8caf-89525dadfaa7'],
  [43, 'kokku saama', 'встречаться', 'kokku saama, kokku saada, saan kokku', '228c8761-ae5a-474e-beac-c5af12e89267'],
  [43, 'teadma', 'знать', 'teadma, teada, tean', '55dccbe8-ff9a-4786-a2a1-25d9175b8c64'],
  [43, 'arvama', 'считать, думать', 'arvama, arvata, arvan', 'ca5e4f42-fc43-4a4e-971f-2cc4470a3d8c'],
  [43, 'veel', 'ещё', '', '0c302228-cc21-4c5b-8fec-f4be86f476bf'],
  [43, 'ainult', 'только', '', '0ad8ba5c-c355-41ff-99f0-3ae5b7fcdf0d'],
  [43, 'juba', 'уже', '', '6a649eff-8d56-4855-b99b-f4c9fc4ea1d6'],
  [43, 'et', 'что', '', '6177953c-16b3-423d-b753-a8e13b593cee'],
  [43, 'umbes', 'приблизительно, примерно', '', '3c22a96c-1485-4c5a-b2ad-a70ed30916e8'],
  [43, 'kuskil', 'где-то', '', 'cb5982ba-35e7-471b-9fe5-79a5808cc371'],
  [43, 'olgu', 'ладно', '', '14271753-8ce4-4d8e-abfe-6f1d9df4fb71'],
  [47, 'aasta', 'год', 'aasta, aasta, aastat', 'f65a6847-5822-497e-b0d6-af83d9b3dd5a'],
  [47, 'Kui vana sa oled?', 'Сколько тебе лет?', '', 'c3d2b0c6-787d-469a-9c6e-3b11553d900f'],
  [47, 'teater', 'театр', 'teater, teatri, teatrit', 'faca8db4-5cbc-4ed9-b2d8-c5ea7087c890'],
  [47, 'mitu', 'сколько', '', 'b505ea7b-80fc-4457-9bcc-305451aae29b'],
  [47, 'miks', 'почему', '', 'cc616b24-7a9f-4e37-b84a-bbf13bfb5020'],
  [47, 'loomulikult', 'естественно', '', 'd77303a6-524b-4a81-8d89-a7ba489e7344'],
  [47, 'armastama', 'любить', 'armastama, armastada, armastan', '9938bfb5-3cda-44f3-abf8-cfcf3d60e5f5'],
]

export const lessonFiveVocabulary = [
  ...[...units, estonianNumber(10)].map((et, value) => ({ id: `number-${value}`, page: 41, et, ru: String(value),
    forms: undefined, catalogId: undefined, numericValue: value })),
  ...glossary.map(([page, et, ru, forms, catalogId], index) => ({ id: `glossary-${index + 1}`, page, et, ru,
    forms: forms || undefined, catalogId: catalogId ?? undefined, numericValue: undefined })),
]
