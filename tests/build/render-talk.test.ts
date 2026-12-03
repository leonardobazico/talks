import { expect, test } from 'vitest'

import { readTalkFrontmatter, renderTalk } from '../../src/build/render-talk'

const talk = (body: string) => `---\ntitle: T\ndescription: D\n---\n\n${body}`

test('returns frontmatter', async () => {
  expect((await renderTalk(talk('# T'), 'a.md')).frontmatter).toEqual({ title: 'T', description: 'D' })
})

test('wraps each h2 and its content in a section, deeper headings inside', async () => {
  const { html } = await renderTalk(talk('## One\n\ntext\n\n### Sub\n\n## Two\n'), 'a.md')
  expect(html).toMatch(
    /<section id="one"><h2[^>]*>One<\/h2>\s*<p>text<\/p>\s*<h3[^>]*>Sub<\/h3>\s*<\/section>\s*<section id="two"><h2[^>]*>Two/,
  )
})

test('section id uses inline code text', async () => {
  const { html } = await renderTalk(talk('## Linking into `$HOME`\n'), 'a.md')
  expect(html).toContain('<section id="linking-into-home"><h2')
})

test('section ids are unique slugs of the heading text', async () => {
  const { html } = await renderTalk(talk('## Demo\n\n## Demo\n\n## Main\n\n## **Bold** and *italic*\n'), 'a.md')
  expect(html.match(/<section id="[^"]+"/g)).toEqual([
    '<section id="demo"',
    '<section id="demo-2"',
    '<section id="main-2"',
    '<section id="bold-and-italic"',
  ])
})

test('section ids never collide with footnote ids', async () => {
  const { html } = await renderTalk(talk('## User content fn 1\n\nText.[^1]\n\n[^1]: Note.\n'), 'a.md')
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])
  expect(ids).toContain('user-content-fn-1')
  expect(ids).toHaveLength(new Set(ids).size)
})

test('keeps content before the first h2 outside sections', async () => {
  const { html } = await renderTalk(talk('# T\n\nintro\n\n## One\n'), 'a.md')
  expect(html).toMatch(/^<h1[^>]*>T<\/h1>\s*<p>intro<\/p>\s*<section id="one">/)
})

test('applies a directive separated by a blank line to the next section', async () => {
  const { html } = await renderTalk(talk('<!-- motion: reveal=fade parallax=0.2 -->\n\n## One\n'), 'a.md')
  expect(html).toContain('<section id="one" data-reveal="fade" data-parallax="0.2" style="--parallax-speed: 0.2">')
  expect(html).not.toContain('<!--')
})

test('fails when a directive is not followed by an h2', async () => {
  await expect(renderTalk(talk('<!-- motion: reveal=fade -->\n\ntext\n'), 'a.md')).rejects.toThrow(/^a\.md:6 /)
})

test('fails on raw html in talk text', async () => {
  await expect(renderTalk(talk('<div>x</div>\n'), 'a.md')).rejects.toThrow(/^a\.md:6 .*HTML/)
})

test('fails on inline html in talk text', async () => {
  await expect(renderTalk(talk('some <b>bold</b> text\n'), 'a.md')).rejects.toThrow(/^a\.md:6 .*HTML/)
})

test('fails when frontmatter lacks description', async () => {
  await expect(renderTalk('---\ntitle: T\n---\n\n# T', 'a.md')).rejects.toThrow(/^a\.md .*description/)
})

test('highlights code at build time without scripts', async () => {
  const { html } = await renderTalk(talk('```ts\nconst a = 1\n```\n'), 'a.md')
  expect(html).toContain('class="shiki')
  expect(html).toMatch(/style="[^"]*--shiki/)
  expect(html).not.toContain('<script')
})

test('renders gfm tables', async () => {
  const { html } = await renderTalk(talk('| a | b |\n| - | - |\n| 1 | 2 |\n'), 'a.md')
  expect(html).toContain('<table>')
})

test('applies a directive only to the section that follows it', async () => {
  const { html } = await renderTalk(talk('## One\n\n<!-- motion: reveal=slide -->\n\n## Two\n\n## Three\n'), 'a.md')
  expect(html).toMatch(
    /<section id="one"><h2[^>]*>One[^]*<section id="two" data-reveal="slide"><h2[^>]*>Two[^]*<section id="three"><h2[^>]*>Three/,
  )
})

test('fails when a directive is followed by an h3', async () => {
  await expect(renderTalk(talk('<!-- motion: reveal=fade -->\n\n### Sub\n'), 'a.md')).rejects.toThrow(
    /^a\.md:6 .*## heading/,
  )
})

test('fails on a plain html comment', async () => {
  await expect(renderTalk(talk('<!-- note -->\n\n## One\n'), 'a.md')).rejects.toThrow(/^a\.md:6 .*HTML/)
})

test('reports the line of a bad directive deep in the file', async () => {
  const markdown =
    '---\ntitle: T\ndescription: D\nauthor: A\n---\n\n## One\n\ntext\n\n<!-- motion: spin=1 -->\n\n## Two\n'
  await expect(renderTalk(markdown, 'a.md')).rejects.toThrow(/^a\.md:11 .*spin/)
})

test('fails when frontmatter title is blank', async () => {
  await expect(renderTalk('---\ntitle: "  "\ndescription: D\n---\n', 'a.md')).rejects.toThrow(/^a\.md .*title/)
})

test('rejects non-yaml frontmatter instead of evaluating it', async () => {
  await expect(renderTalk('---js\n{ title: "T", description: "D" }\n---\n', 'a.md')).rejects.toThrow(/^a\.md .*YAML/)
})

test('reports malformed yaml frontmatter with the file', async () => {
  await expect(renderTalk('---\ntitle: [unclosed\n---\n', 'a.md')).rejects.toThrow(/^a\.md .*frontmatter/)
})

test('reads frontmatter without rendering the body', () => {
  expect(readTalkFrontmatter(talk('<!-- motion: spin=1 -->\n\n## One\n'), 'a.md')).toEqual({
    title: 'T',
    description: 'D',
  })
})

test('wraps tables in a keyboard-scrollable region', async () => {
  const { html } = await renderTalk(talk('| a | b |\n| - | - |\n| 1 | 2 |\n'), 'a.md')
  expect(html).toContain('<div class="table-scroll" tabindex="0" role="region" aria-label="Scrollable table"><table>')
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
