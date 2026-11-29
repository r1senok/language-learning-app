import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { publishedLessons } from '../src/lessons/readerContent.ts'

let vite
let TheoryCard
let QuestionPrompt

before(async () => {
  vite = await createServer({ configFile: false, esbuild: { jsx: 'automatic' }, server: { middlewareMode: true, ws: false } })
  ;({ TheoryCard } = await vite.ssrLoadModule('/src/lessons/TheoryCard.tsx'))
  ;({ QuestionPrompt } = await vite.ssrLoadModule('/src/lessons/QuestionPrompt.tsx'))
})
after(() => vite?.close())

function* bubblePanels(panels) {
  for (const panel of panels) {
    if (panel.kind === 'content-group') yield* bubblePanels(panel.panels)
    else if (panel.kind === 'phrases' || panel.kind === 'dialogue-group') yield panel
  }
}

test('published phrase panels and bilingual dialogue bubbles share the study markup', () => {
  const count = (html, pattern) => [...html.matchAll(pattern)].length
  let panels = 0
  for (const lesson of publishedLessons) {
    for (const part of lesson.parts) {
      for (const panel of bubblePanels(part.panels ?? [])) {
        panels++
        const expected = panel.kind === 'phrases' ? panel.items.length : panel.dialogues.flat().length
        const html = renderToStaticMarkup(createElement(TheoryCard, { panel, onPlayPhrase() {} }))
        assert.equal(count(html, /<h3 lang="et"><button class="reader-phrase__audio" type="button" aria-label="Прослушать: /g), expected)
        assert.equal(count(html, /<svg[^>]+aria-hidden="true"/g), expected)
        assert.equal(count(html, /<\/h3><p lang="ru">/g), expected)
      }
    }
  }
  assert.ok(panels >= 4)
  const styles = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  assert.match(styles, /\.reader-phrase__audio svg\s*\{[^}]*color: var\(--color-secondary\)/)
  assert.match(styles, /\.reader-phrase__audio > span\s*\{[^}]*text-decoration: underline dotted/)
})

test('plain prompts use the same bubble and omit pronunciation and translation', () => {
  const html = renderToStaticMarkup(createElement(QuestionPrompt, { text: 'Переведите', language: 'ru', plain: true, onPlayAudio() {} }))
  assert.match(html, /class="reader-phrase" lang="ru"/)
  assert.match(html, /<span class="question-prompt__text">Переведите<\/span>/)
  assert.doesNotMatch(html, /<button|<p lang="ru"/)
})


test('the eight reading dialogues keep the original turns in chat bubbles with pronunciation', () => {
  const panel = publishedLessons.find(({ number }) => number === 3).parts[2].panels[1]
  const html = renderToStaticMarkup(createElement(TheoryCard, { panel, onPlayPhrase() {} }))
  assert.equal([...html.matchAll(/Диалог [1-8]<\/h3>/g)].length, 8)
  assert.equal([...html.matchAll(/class="reader-phrase__audio"/g)].length, panel.dialogues.flat().length)
  assert.match(html, /<li data-side="left"><p class="reader-dialogue__speaker">Tiina<\/p>/)
  assert.match(html, /<li data-side="right"><p class="reader-dialogue__speaker">Liisa<\/p>/)
  assert.doesNotMatch(html, /<input/)
})
