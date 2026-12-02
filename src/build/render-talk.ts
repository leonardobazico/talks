import rehypeShiki from '@shikijs/rehype'
import matter from 'gray-matter'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { createCssVariablesTheme } from 'shiki'
import { unified } from 'unified'

import { TalkError } from './directive'
import { remarkSections } from './remark-sections'

export interface TalkFrontmatter {
  title: string
  description: string
}

export interface RenderedTalk {
  frontmatter: TalkFrontmatter
  html: string
}

const codeTheme = createCssVariablesTheme({ name: 'css-variables', variablePrefix: '--shiki-' })

export async function renderTalk(markdown: string, file: string): Promise<RenderedTalk> {
  const { data, content } = matter(markdown)
  const frontmatter = validateFrontmatter(data, file)
  const lineOffset = countLines(markdown.slice(0, markdown.length - content.length))

  const html = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkSections, { file, lineOffset })
    .use(remarkRehype)
    .use(rehypeShiki, { theme: codeTheme })
    .use(rehypeStringify)
    .process(content)

  return { frontmatter, html: String(html) }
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
