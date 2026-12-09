import type { ElementContent } from 'hast'
import type { ShikiTransformer } from 'shiki'

import { lineText, text, textSpan } from './shiki-line.ts'

const SECTION = /^\[.*\]$/
const COMMENT_START = /^[;#]/

export function transformerIniTokens(): ShikiTransformer {
  return {
    line(node) {
      if (this.options.lang !== 'ini') return
      const children = splitIniLine(lineText(node))
      if (children) node.children = children
    },
  }
}

function splitIniLine(source: string): ElementContent[] | undefined {
  const body = source.trim()
  if (body === '' || COMMENT_START.test(body)) return undefined
  const indent = source.slice(0, source.length - source.trimStart().length)
  const trailing = source.slice(source.trimEnd().length)
  const parts = SECTION.test(body) ? [textSpan('ini-section', body)] : splitKeyValue(body)
  if (!parts) return undefined
  return [indent && text(indent), ...parts, trailing && text(trailing)].filter((part) => part !== '')
}

function splitKeyValue(body: string): ElementContent[] | undefined {
  const equalsAt = body.indexOf('=')
  if (equalsAt <= 0) return undefined
  const key = body.slice(0, equalsAt).trimEnd()
  const afterEquals = body.slice(equalsAt + 1)
  const value = afterEquals.trimStart()
  const equals = body.slice(key.length, equalsAt + 1) + afterEquals.slice(0, afterEquals.length - value.length)
  return [textSpan('ini-key', key), textSpan('ini-equals', equals), textSpan('ini-value', value)]
}
