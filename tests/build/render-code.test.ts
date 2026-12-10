import { beforeAll, expect, test } from 'vitest'

import { renderTalk } from '../../src/build/render-talk.ts'

const talk = (body: string) => `---\ntitle: T\ndescription: D\n---\n\n${body}`

const HIGHLIGHTER_LOAD_TIMEOUT = 30_000

beforeAll(() => renderTalk(talk('```ts\nconst a = 1\n```\n'), 'a.md'), HIGHLIGHTER_LOAD_TIMEOUT)

test('highlights code at build time without scripts', async () => {
  const { html } = await renderTalk(talk('```ts\nconst a = 1\n```\n'), 'a.md')
  expect(html).toContain('class="shiki')
  expect(html).toMatch(/style="[^"]*--shiki/)
  expect(html).not.toContain('<script')
})

const preOpeningTag = (html: string) => /<pre(?:[^>"]|"[^"]*")*>/.exec(html)?.[0]

test('titled fence renders a caption and data attributes', async () => {
  const { html } = await renderTalk(talk('```ini title="~/code/<CLIENT FAKE NAME>/.gitconfig"\n[user]\n```\n'), 'a.md')
  expect(html).toContain(
    '<figure class="code-block"><figcaption>~/code/&#x3C;CLIENT FAKE NAME>/.gitconfig</figcaption><pre',
  )
  const pre = preOpeningTag(html)
  expect(pre).toContain('data-language="ini"')
  expect(pre).toContain('data-title="~/code/<CLIENT FAKE NAME>/.gitconfig"')
})

test('untitled fence has a language but no caption', async () => {
  const { html } = await renderTalk(talk('```sh\nls\n```\n'), 'a.md')
  expect(html).toMatch(/<pre[^>]*data-language="sh"/)
  expect(html).not.toContain('<figure')
  expect(html).not.toContain('data-title')
})

test('titled fence in an unsupported language keeps its caption', async () => {
  const { html } = await renderTalk(talk('```nosuchlang title="notes.txt"\nhello\n```\n'), 'a.md')
  expect(html).toContain('<figure class="code-block"><figcaption>notes.txt</figcaption><pre')
  const pre = preOpeningTag(html)
  expect(pre).toContain('data-language="nosuchlang"')
  expect(pre).toContain('data-title="notes.txt"')
})

test('malformed fence meta fails with file and line', async () => {
  await expect(renderTalk(talk('```ini title=~/.gitconfig\n[user]\n```\n'), 'a.md')).rejects.toThrow(
    /^a\.md:6 code fence meta/,
  )
})

const lineContaining = (html: string, text: string) => html.split('\n').find((line) => line.includes(`>${text}<`))

test('console command lines and output lines get classes', async () => {
  const { html } = await renderTalk(talk('```console\n$ zsh -l\n.zshenv\n```\n'), 'a.md')
  expect(html).toContain(
    '<span class="line console-command-line"><span class="console-prompt">$</span> <span class="console-command">zsh -l</span></span>',
  )
  const outputLine = lineContaining(html, '.zshenv')
  expect(outputLine).toContain('class="line console-output"')
  expect(outputLine).not.toContain('style=')
})

test('ini lines get section, key, equals, and value spans', async () => {
  const { html } = await renderTalk(talk('```ini\n[user]\n  name = Your Name\n```\n'), 'a.md')
  expect(html).toContain('<span class="ini-section">[user]</span>')
  expect(html).toContain(
    '<span class="ini-key">name</span><span class="ini-equals"> = </span><span class="ini-value">Your Name</span>',
  )
})

test('other languages get no console or ini classes', async () => {
  const { html } = await renderTalk(talk('```ts\nconst a = 1\n```\n'), 'a.md')
  expect(html).not.toContain('console-')
  expect(html).not.toContain('ini-')
})

test('ini comment lines keep shiki tokens', async () => {
  const { html } = await renderTalk(talk('```ini\n; a = b\n```\n'), 'a.md')
  expect(html).toContain('<span class="line"><span style="color:var(--shiki-token-comment)">; a = b</span></span>')
  expect(html).not.toContain('ini-')
})

test('ini keeps leading indentation before the key', async () => {
  const { html } = await renderTalk(talk('```ini\n  name = Your Name\n```\n'), 'a.md')
  expect(html).toContain('<span class="line">  <span class="ini-key">name</span>')
})

test('fences shiki skips still get one span per line', async () => {
  const { html } = await renderTalk(talk('```nosuchlang\nfirst\nsecond\n```\n\n```\nplain\n```\n'), 'a.md')
  expect(html).toContain(
    '<code class="language-nosuchlang"><span class="line">first</span>\n<span class="line">second</span></code>',
  )
  expect(html).toContain('<code><span class="line">plain</span></code>')
})
