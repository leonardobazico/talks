import { basename, relative, sep } from 'node:path'

type WatchEvent = 'add' | 'change' | 'unlink'

export function isTalkPageChange(event: WatchEvent, file: string, talksRoot: string): boolean {
  const path = relative(talksRoot, file)
  const insideTalks = path !== '' && !path.startsWith('..') && path.includes(sep)
  if (!insideTalks) return false
  return event !== 'change' || basename(file) === 'talk.md'
}
