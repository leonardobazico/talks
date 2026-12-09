import type { Element } from 'hast'
import type { ShikiTransformer } from 'shiki'

import { lineText, text, textSpan } from './shiki-line.ts'

const COMMAND_PROMPT = '$ '

export function transformerConsoleLines(): ShikiTransformer {
  return {
    line(node) {
      if (this.options.lang !== 'console') return
      const source = lineText(node)
      if (source.startsWith(COMMAND_PROMPT))
        return markCommand(this.addClassToHast(node, 'console-command-line'), source)
      markOutput(this.addClassToHast(node, 'console-output'))
    },
  }
}

function markCommand(node: Element, source: string) {
  node.children = [
    textSpan('console-prompt', '$'),
    text(' '),
    textSpan('console-command', source.slice(COMMAND_PROMPT.length)),
  ]
}

function markOutput(node: Element) {
  node.children.forEach((child) => {
    if (child.type === 'element') delete child.properties.style
  })
}
