import type { TalkSource } from './discover-talks.ts'
import type { RenderedTalk } from './render-talk.ts'

export const SHARED_STYLESHEET = '/src/shared/index.css'

const LAYER_ORDER = '<style>@layer reset, tokens, base, layout, motion, talk;</style>'

export function renderPage(talk: RenderedTalk, source: TalkSource): string {
  const head = [
    stylesheet(SHARED_STYLESHEET),
    source.themePath ? stylesheet(`/${source.themePath}`) : '',
    source.scriptPath ? `<script type="module" src="/${source.scriptPath}"></script>` : '',
  ]
  return renderDocument(talk.frontmatter, head.filter(Boolean).join('\n    '), talk.html)
}

export function renderDocument(meta: { title: string; description: string }, head: string, body: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeHtml(meta.description)}">
    ${LAYER_ORDER}
    ${head}
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <main id="main" tabindex="-1">${body}</main>
  </body>
</html>
`
}

export function stylesheet(href: string): string {
  return `<link rel="stylesheet" href="${href}">`
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
