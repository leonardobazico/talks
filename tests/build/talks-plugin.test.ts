import { build } from 'vite'
import { afterAll, beforeAll, expect, test } from 'vitest'

import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { TalkError } from '../../src/build/directive.ts'
import { discoverTalks } from '../../src/build/discover-talks.ts'
import { talksPlugin } from '../../src/build/talks-plugin.ts'

const outDir = mkdtempSync(join(tmpdir(), 'talks-plugin-'))
const readOutput = (path: string) => readFileSync(join(outDir, path), 'utf8')

beforeAll(async () => {
  await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [talksPlugin({ talksDir: 'tests/fixtures/talks' })],
    base: '/talks/',
    build: { outDir, emptyOutDir: true },
  })
}, 60_000)

afterAll(() => rmSync(outDir, { recursive: true, force: true }))

test('emits a page per talk', () => {
  expect(existsSync(join(outDir, 'full/index.html'))).toBe(true)
  expect(existsSync(join(outDir, 'bare/index.html'))).toBe(true)
})

test('index lists talks by title with links', () => {
  const index = readOutput('index.html')
  expect(index).toContain('href="/talks/bare/"')
  expect(index).toContain('Full fixture')
})

test('page has title, description, and rendered markdown', () => {
  const page = readOutput('full/index.html')
  expect(page).toContain('<title>Full fixture</title>')
  expect(page).toContain('<meta name="color-scheme" content="light dark">')
  expect(page).toContain('<meta name="description" content="A fixture talk with a theme and a script.">')
  expect(page).toContain('<section id="first" data-reveal="fade">')
})

test('a talk whose talk.md is a symlink builds from the linked source', () => {
  expect(readOutput('linked/index.html')).toContain('Linked fixture heading</h1>')
})

test('bare talk has a stylesheet but no theme or script references', () => {
  const page = readOutput('bare/index.html')
  expect(page).not.toMatch(/theme|<script/)
  expect(page).toMatch(/<link rel="stylesheet"[^>]+\.css">/)
})

test('full talk bundles its theme into the emitted css', () => {
  const page = readOutput('full/index.html')
  const cssHref = /<link rel="stylesheet"[^>]+href="\/talks\/(assets\/[^"]+\.css)"/.exec(page)?.[1] ?? ''
  expect(readOutput(cssHref)).toContain('rebeccapurple')
})

test('built pages and stylesheets never double the base path', () => {
  const page = readOutput('full/index.html')
  const cssHref = /href="\/talks\/(assets\/[^"]+\.css)"/.exec(page)?.[1] ?? ''
  for (const text of [page, readOutput('index.html'), readOutput(cssHref)]) expect(text).not.toContain('/talks/talks/')
})

const SKIP_LINK = '<a class="skip-link" href="#main">Skip to content</a>'

test('talk page and index start with a skip link to one focusable main landmark', () => {
  for (const html of [readOutput('full/index.html'), readOutput('index.html')]) {
    expect(html).toMatch(new RegExp(`<body>\\s*${SKIP_LINK}`))
    const mainTags = html.match(/<main\b[^>]*>/g) ?? []
    expect(mainTags).toHaveLength(1)
    expect(mainTags[0]).toMatch(/\sid="main"[\s>]/)
    expect(mainTags[0]).toMatch(/\stabindex="-1"[\s>]/)
  }
})

test('index link text includes the talk slug', () => {
  const index = readOutput('index.html')
  expect(index).toMatch(/<a href="\/talks\/bare\/">[^<]*<code>bare<\/code><\/a>/)
  expect(index).toMatch(/<a href="\/talks\/full\/">[^<]*<code>full<\/code><\/a>/)
})

test('index escapes talk metadata', () => {
  expect(readOutput('index.html')).toContain('Bare &amp; &quot;quoted&quot; &lt;fixture&gt;')
})

test('pages declare the cascade layer order before any stylesheet', () => {
  const page = readOutput('full/index.html')
  const layerOrder = page.search(/<style>@layer reset, ?tokens, ?base, ?layout, ?motion, ?talk;<\/style>/)
  expect(layerOrder).toBeGreaterThan(-1)
  expect(layerOrder).toBeLessThan(page.indexOf('<link rel="stylesheet"'))
})

test('full talk bundles its script', () => {
  const page = readOutput('full/index.html')
  expect(page).toMatch(/<script type="module"[^>]+src="\/talks\/assets\/[^"]+\.js"/)
})

test('discovers talks sorted by slug', async () => {
  const talks = await discoverTalks('tests/fixtures/talks')
  expect(talks.map((talk) => talk.slug)).toEqual(['bare', 'full', 'linked'])
  expect(talks[0]).toEqual({ slug: 'bare', markdownPath: 'tests/fixtures/talks/bare/talk.md' })
})

test('ignores folders without a talk.md', async () => {
  const talks = await discoverTalks('tests/fixtures')
  expect(talks).toEqual([])
})

test('rejects an invalid talk folder name', async () => {
  await expect(discoverTalks('tests/fixtures/bad-talks')).rejects.toThrow(TalkError)
})

test('finds no talks when the talks folder does not exist yet', async () => {
  await expect(discoverTalks('tests/fixtures/missing')).resolves.toEqual([])
})

test('rejects a talk folder that would overwrite the built assets folder', async () => {
  const building = build({
    configFile: false,
    logLevel: 'silent',
    plugins: [talksPlugin({ talksDir: 'tests/fixtures/reserved-talks' })],
    build: { write: false },
  })
  await expect(building).rejects.toThrow(/tests\/fixtures\/reserved-talks\/assets .*reserved/)
})
