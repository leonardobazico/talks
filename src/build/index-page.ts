import { escapeHtml, renderDocument, SHARED_STYLESHEET, stylesheet } from './page-shell.ts'

export interface TalkSummary {
  slug: string
  title: string
  description: string
}

export function renderIndex(talks: TalkSummary[], base: string): string {
  const items = talks.map(
    (talk) =>
      `<li><a href="${base}${talk.slug}/">${escapeHtml(talk.title)} <code>${escapeHtml(talk.slug)}</code></a><p>${escapeHtml(talk.description)}</p></li>`,
  )
  const body = `<h1>Talks</h1>
      <ul>
        ${items.join('\n        ')}
      </ul>`
  return renderDocument(
    { title: 'Talks', description: 'Talks built from Markdown.' },
    stylesheet(SHARED_STYLESHEET),
    body,
  )
}
