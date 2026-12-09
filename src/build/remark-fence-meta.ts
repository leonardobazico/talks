import type { Code, Nodes, Root } from 'mdast'

import { parseFenceMeta } from './fence-meta.ts'

interface FenceMetaOptions {
  file: string
  lineOffset: number
}

export function remarkFenceMeta({ file, lineOffset }: FenceMetaOptions) {
  const locate = (node: Code) => `${file}:${(node.position?.start.line ?? 0) + lineOffset}`

  return (tree: Root) => {
    collectCodeNodes(tree).forEach((node) => markCodeNode(node, locate(node)))
  }
}

function collectCodeNodes(node: Nodes): Code[] {
  if (node.type === 'code') return [node]
  if (!('children' in node)) return []
  return node.children.flatMap(collectCodeNodes)
}

function markCodeNode(node: Code, location: string) {
  const { title } = parseFenceMeta(node.meta, location)
  const properties = { dataLanguage: node.lang ?? undefined, dataTitle: title }
  node.data = { ...node.data, hProperties: { ...node.data?.hProperties, ...properties } }
}
