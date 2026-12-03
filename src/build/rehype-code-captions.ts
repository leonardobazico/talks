import type { Element, Nodes, Root } from 'hast'

export function rehypeCodeCaptions() {
  return (tree: Root) => {
    wrapTitledCode(tree)
  }
}

function wrapTitledCode(node: Nodes) {
  if (!('children' in node)) return
  node.children.forEach(wrapTitledCode)
  node.children = node.children.map((child) => (isPre(child) ? captionPre(liftCodeData(child)) : child))
}

function isPre(node: Nodes): node is Element {
  return node.type === 'element' && node.tagName === 'pre'
}

function liftCodeData(pre: Element): Element {
  const code = pre.children.find((child) => child.type === 'element' && child.tagName === 'code')
  if (code?.type !== 'element') return pre
  const { dataLanguage, dataTitle, ...codeProperties } = code.properties
  code.properties = codeProperties
  pre.properties = { ...pre.properties, ...definedProperties({ dataLanguage, dataTitle }) }
  return pre
}

function definedProperties(properties: Element['properties']): Element['properties'] {
  return Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined))
}

function captionPre(pre: Element): Element {
  const title = pre.properties.dataTitle
  if (typeof title !== 'string') return pre
  const caption: Element = {
    type: 'element',
    tagName: 'figcaption',
    properties: {},
    children: [{ type: 'text', value: title }],
  }
  return { type: 'element', tagName: 'figure', properties: { className: ['code-block'] }, children: [caption, pre] }
}
