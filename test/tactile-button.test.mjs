import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]

test('the shared tactile button retains centered flex layout and typography', () => {
  const common = rules.filter(([, selector]) => selector.split(',').some((part) => part.trim() === '.tactile-button'))
  const declarations = common.map(([, , body]) => body).join('\n')
  assert.deepEqual([...declarations.matchAll(/\bdisplay:\s*([^;]+)/g)].map(([, value]) => value), ['flex'])
  for (const declaration of ['align-items: center', 'justify-content: center', 'text-align: center',
    'text-transform: uppercase', 'font-weight: 900', 'overflow-wrap: anywhere']) {
    assert.ok(declarations.includes(declaration), declaration)
  }
})

test('reader, card and feedback button variants can grow for multiline labels', () => {
  for (const selector of ['.lesson-reader .tactile-button--primary', '.word-intro__actions .tactile-button',
    '.exercise-action-panel .tactile-button']) {
    const rule = rules.find(([, candidate]) => candidate.trim() === selector)
    assert.ok(rule, selector)
    assert.match(rule[2], /min-height:\s*var\(--primary-button-height\)/)
    assert.doesNotMatch(rule[2], /(?:^|;)\s*height\s*:/)
  }
})
