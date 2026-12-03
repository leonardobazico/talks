import { build } from 'vite'
import { afterAll, beforeAll, expect, test } from 'vitest'

import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const outDir = mkdtempSync(join(tmpdir(), 'example-talk-'))
let page = ''

beforeAll(async () => {
  await build({ logLevel: 'silent', build: { outDir, emptyOutDir: true } })
  page = readFileSync(join(outDir, 'talks/example/index.html'), 'utf8')
}, 60_000)

afterAll(() => rmSync(outDir, { recursive: true, force: true }))

const stripTags = (html: string) =>
  html
    .split('<')
    .map((part, index) => (index === 0 ? part : part.slice(part.indexOf('>') + 1)))
    .join('')

test('example covers every heading level', () => {
  for (const tag of ['<h1', '<h2', '<h3', '<h4']) expect(page).toContain(tag)
})

test('example highlights sh, ts, css and md', () => {
  for (const language of ['sh', 'ts', 'css', 'md']) {
    expect(page).toMatch(new RegExp(`<pre class="shiki[^"]*"[^>]*><code class="language-${language}"`))
  }
})

test('example has a table, nested list and external link', () => {
  expect(page).toContain('<table>')
  expect(page).toMatch(/<li>[^<]*<ul>|<li>(?:(?!<\/li>)[^])*<ul>/)
  expect(page).toMatch(/<a href="https:\/\//)
})

test('example has reveal, parallax and plain sections', () => {
  expect(page).toMatch(/<section[^>]*data-reveal=/)
  expect(page).toMatch(/<section[^>]*data-parallax=/)
  expect(page).toMatch(/<section id="[^"]+"><h2/)
})

test('example has a code line longer than 120 characters', () => {
  const codeBlocks = page
    .split('<pre class="shiki')
    .slice(1)
    .map((chunk) => chunk.slice(0, chunk.indexOf('</pre>')))
  const codeLines = codeBlocks.flatMap((block) => block.split('<span class="line">').map(stripTags))
  expect(codeLines.some((line) => line.length > 120)).toBe(true)
})
