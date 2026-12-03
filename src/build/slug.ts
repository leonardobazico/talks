const RESERVED_IDS = ['main', 'footnote-label']
const FOOTNOTE_ID_PREFIX = 'user-content-'

export function createSlugger(): (text: string) => string {
  const usedIds = new Set(RESERVED_IDS)
  return (text) => {
    const id = findUnusedId(slugify(text), usedIds)
    usedIds.add(id)
    return id
  }
}

function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '')
  if (slug.startsWith(FOOTNOTE_ID_PREFIX)) return `section-${slug}`
  return slug || 'section'
}

function findUnusedId(base: string, usedIds: Set<string>): string {
  if (!usedIds.has(base)) return base
  let suffix = 2
  while (usedIds.has(`${base}-${suffix}`)) suffix += 1
  return `${base}-${suffix}`
}
