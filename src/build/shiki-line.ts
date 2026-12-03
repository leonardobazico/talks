import type { Element, ElementContent } from 'hast'

export function lineText(node: ElementContent): string {
  if (node.type === 'text') return node.value
  if (node.type !== 'element') return ''
  return node.children.map(lineText).join('')
}

export function textSpan(className: string, value: string): Element {
  return { type: 'element', tagName: 'span', properties: { className: [className] }, children: [text(value)] }
}

export function text(value: string): ElementContent {
  return { type: 'text', value }
}
