import rehypeShiki from '@shikijs/rehype'
import matter from 'gray-matter'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { createCssVariablesTheme } from 'shiki'
import { unified } from 'unified'

import { TalkError } from './directive'
import { rehypeScrollableTables } from './rehype-scrollable-tables'
import { remarkSections } from './remark-sections'

interface TalkFrontmatter {
  title: string
  description: string
}

export interface RenderedTalk {
  frontmatter: TalkFrontmatter
  html: string
}

const codeTheme = createCssVariablesTheme({ name: 'css-variables', variablePrefix: '--shiki-' })

export function readTalkFrontmatter(markdown: string, file: string): TalkFrontmatter {
  return validateFrontmatter(parseFrontmatter(markdown, file).data, file)
}

export async function renderTalk(markdown: string, file: string): Promise<RenderedTalk> {
  const { data, content } = parseFrontmatter(markdown, file)
  const frontmatter = validateFrontmatter(data, file)
  const lineOffset = countLines(markdown.slice(0, markdown.length - content.length))

  const html = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSections, { file, lineOffset })
    .use(remarkRehype)
    .use(rehypeScrollableTables)
    .use(rehypeShiki, { theme: codeTheme, addLanguageClass: true })
    .use(rehypeStringify)
    .process(content)

  return { frontmatter, html: String(html) }
}

const NON_YAML_FRONTMATTER = /^---[^\S\n]*\S/

function parseFrontmatter(markdown: string, file: string) {
  if (NON_YAML_FRONTMATTER.test(markdown)) throw new TalkError(file, 'frontmatter must be YAML')
  try {
    return matter(markdown)
  } catch (error) {
    throw new TalkError(file, `invalid frontmatter: ${(error as Error).message}`)
  }
}

function validateFrontmatter(data: Record<string, unknown>, file: string): TalkFrontmatter {
  return { title: requireText(data, 'title', file), description: requireText(data, 'description', file) }
}

function requireText(data: Record<string, unknown>, key: keyof TalkFrontmatter, file: string): string {
  const value = data[key]
  if (typeof value === 'string' && value.trim() !== '') return value
  throw new TalkError(file, `frontmatter needs a non-empty "${key}"`)
}

function countLines(text: string): number {
  return text.split('\n').length - 1
}
