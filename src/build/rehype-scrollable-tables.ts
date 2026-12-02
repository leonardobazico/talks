import type { Element, Nodes, Root } from 'hast'

export function rehypeScrollableTables() {
  return (tree: Root) => {
    wrapTables(tree)
  }
}

function wrapTables(node: Nodes) {
  if (!('children' in node)) return
  node.children.forEach(wrapTables)
  node.children = node.children.map((child) => (isTable(child) ? wrapInScrollRegion(child) : child))
}

function isTable(node: Nodes): node is Element {
  return node.type === 'element' && node.tagName === 'table'
}

function wrapInScrollRegion(table: Element): Element {
  return {
    type: 'element',
    tagName: 'div',
    properties: { className: ['table-scroll'], tabIndex: 0, role: 'region', ariaLabel: 'Scrollable table' },
    children: [table],
  }
}
