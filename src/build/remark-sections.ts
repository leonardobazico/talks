import type { Html, Nodes, Parent, Root, RootContent } from 'mdast'

import { parseDirective, TalkError, type SectionDirective } from './directive'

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
    if (node.type === 'html') throw rawHtmlError(node, locate)
    if ('children' in node) node.children.forEach(visit)
  }
  tree.children.filter((child) => child.type !== 'html').forEach(visit)
}

function groupIntoSections(children: RootContent[], locate: (node: Nodes) => string): RootContent[] {
  const grouped: RootContent[] = []
  let pending: SectionDirective | undefined
  let current: Section | undefined

  children.forEach((node, index) => {
    if (node.type === 'html') {
      pending = directiveBeforeHeading(node, children[index + 1], locate)
      return
    }
    if (node.type === 'heading' && node.depth === 2) {
      current = createSection(pending)
      pending = undefined
      grouped.push(current)
    }
    ;(current?.children ?? grouped).push(node)
  })
  return grouped
}

function directiveBeforeHeading(
  node: Html,
  next: RootContent | undefined,
  locate: (node: Nodes) => string,
): SectionDirective {
  const directive = parseDirective(node.value, locate(node))
  if (!directive) throw rawHtmlError(node, locate)
  if (next?.type === 'heading' && next.depth === 2) return directive
  throw new TalkError(locate(node), 'motion directive must be directly followed by a ## heading')
}

function createSection(directive: SectionDirective | undefined): Section {
  return { type: 'section', data: { hName: 'section', hProperties: sectionAttributes(directive) }, children: [] }
}

function sectionAttributes(directive: SectionDirective | undefined): Record<string, string> {
  const attributes: Record<string, string> = {}
  if (directive?.reveal) attributes['data-reveal'] = directive.reveal
  if (directive?.parallax === undefined) return attributes
  attributes['data-parallax'] = String(directive.parallax)
  attributes.style = `--parallax-speed: ${directive.parallax}`
  return attributes
}

function rawHtmlError(node: Nodes, locate: (node: Nodes) => string) {
  return new TalkError(locate(node), 'raw HTML is not allowed in talk text; use Markdown or a motion directive')
}
