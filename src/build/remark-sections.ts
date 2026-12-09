import type { Html, Nodes, Parent, Root, RootContent } from 'mdast'

import { parseDirective, TalkError, type SectionDirective } from './directive.ts'
import { createSlugger } from './slug.ts'

interface Section extends Parent {
  type: 'section'
  data: { hName: 'section'; hProperties: Record<string, string> }
}

declare module 'mdast' {
  interface RootContentMap {
    section: Section
  }
}

interface SectionsOptions {
  file: string
  lineOffset: number
}

export function remarkSections({ file, lineOffset }: SectionsOptions) {
  const locate = (node: Nodes) => `${file}:${(node.position?.start.line ?? 0) + lineOffset}`

  return (tree: Root) => {
    rejectNestedHtml(tree, locate)
    tree.children = groupIntoSections(tree.children, locate)
  }
}

function rejectNestedHtml(tree: Root, locate: (node: Nodes) => string) {
  const visit = (node: Nodes) => {
    if (node.type === 'html') throw createRawHtmlError(node, locate)
    if ('children' in node) node.children.forEach(visit)
  }
  tree.children.filter((child) => child.type !== 'html').forEach(visit)
}

function groupIntoSections(children: RootContent[], locate: (node: Nodes) => string): RootContent[] {
  const grouped: RootContent[] = []
  const slug = createSlugger()
  let pending: SectionDirective | undefined
  let current: Section | undefined

  children.forEach((node, index) => {
    if (node.type === 'html') {
      pending = parseSectionDirective(node, children[index + 1], locate)
      return
    }
    if (node.type === 'heading' && node.depth === 2) {
      current = createSection(slug(extractText(node)), pending)
      pending = undefined
      grouped.push(current)
    }
    const target = current?.children ?? grouped
    target.push(node)
  })
  return grouped
}

function parseSectionDirective(
  node: Html,
  next: RootContent | undefined,
  locate: (node: Nodes) => string,
): SectionDirective {
  const directive = parseDirective(node.value, locate(node))
  if (!directive) throw createRawHtmlError(node, locate)
  if (next?.type === 'heading' && next.depth === 2) return directive
  throw new TalkError(locate(node), 'motion directive must be directly followed by a ## heading')
}

function extractText(node: Nodes): string {
  if ('value' in node) return node.value
  if ('children' in node) return node.children.map(extractText).join('')
  return ''
}

function createSection(id: string, directive: SectionDirective | undefined): Section {
  return {
    type: 'section',
    data: { hName: 'section', hProperties: buildSectionAttributes(id, directive) },
    children: [],
  }
}

function buildSectionAttributes(id: string, directive: SectionDirective | undefined): Record<string, string> {
  const attributes: Record<string, string> = { id }
  if (directive?.reveal) attributes['data-reveal'] = directive.reveal
  if (directive?.parallax === undefined) return attributes
  attributes['data-parallax'] = String(directive.parallax)
  attributes.style = `--parallax-speed: ${directive.parallax}`
  return attributes
}

function createRawHtmlError(node: Nodes, locate: (node: Nodes) => string) {
  return new TalkError(locate(node), 'raw HTML is not allowed in talk text; use Markdown or a motion directive')
}
