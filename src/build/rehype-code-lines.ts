import type { Element, ElementContent, Nodes, Root } from 'hast'

import { text } from './shiki-line.ts'

export function rehypeCodeLines() {
  return (tree: Root) => {
    splitPlainCode(tree)
  }
}

function splitPlainCode(node: Nodes) {
  if (!('children' in node)) return
  node.children.forEach(splitPlainCode)
  if (node.type === 'element' && node.tagName === 'pre') node.children.forEach(splitIntoLines)
}

function splitIntoLines(code: ElementContent) {
  if (code.type !== 'element' || code.tagName !== 'code') return
  const [only] = code.children
  if (code.children.length !== 1 || only?.type !== 'text') return
  code.children = only.value.replace(/\n$/, '').split('\n').flatMap(lineWithBreak).slice(0, -1)
}

function lineWithBreak(value: string): ElementContent[] {
  const line: Element = {
    type: 'element',
    tagName: 'span',
    properties: { className: ['line'] },
    children: [text(value)],
  }
  return [line, text('\n')]
}
