import { TalkError } from './directive.ts'

export interface FenceMeta {
  title?: string
}

const TITLE_META = /^title="([^"]+)"$/

export function parseFenceMeta(meta: string | null | undefined, location: string): FenceMeta {
  const trimmed = meta?.trim() ?? ''
  if (trimmed === '') return {}
  const title = TITLE_META.exec(trimmed)?.[1]
  if (title === undefined || title.trim() === '')
    throw new TalkError(location, 'code fence meta must be title="<path>"')
  return { title }
}
