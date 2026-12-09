import { existsSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { TalkError } from './directive.ts'

export interface TalkSource {
  slug: string
  markdownPath: string
  themePath?: string
  scriptPath?: string
}

const SLUG_PATTERN = /^[a-z0-9-]+$/

export async function discoverTalks(talksDir: string, root = process.cwd()): Promise<TalkSource[]> {
  const folder = join(root, talksDir)
  if (!existsSync(folder)) return []
  const entries = await readdir(folder, { withFileTypes: true })
  const folders = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  return folders
    .filter((slug) => existsSync(join(root, talksDir, slug, 'talk.md')))
    .sort((left, right) => left.localeCompare(right))
    .map((slug) => describeTalk(talksDir, slug, root))
}

function describeTalk(talksDir: string, slug: string, root: string): TalkSource {
  const folder = join(talksDir, slug)
  if (!SLUG_PATTERN.test(slug)) {
    throw new TalkError(folder, `talk folder name must match ${SLUG_PATTERN.source}`)
  }
  return {
    slug,
    markdownPath: join(folder, 'talk.md'),
    ...optionalFile('themePath', join(folder, 'theme.css'), root),
    ...optionalFile('scriptPath', join(folder, 'main.ts'), root),
  }
}

function optionalFile(key: 'themePath' | 'scriptPath', path: string, root: string) {
  return existsSync(join(root, path)) ? { [key]: path } : {}
}
