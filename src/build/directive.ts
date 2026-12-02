const REVEAL_STYLES = ['fade', 'slide'] as const

type RevealStyle = (typeof REVEAL_STYLES)[number]

export interface SectionDirective {
  reveal?: RevealStyle
  parallax?: number
}

export class TalkError extends Error {
  constructor(location: string, message: string) {
    super(`${location} ${message}`)
    this.name = 'TalkError'
  }
}

const DIRECTIVE_PATTERN = /^<!--\s*motion:(.*?)-->$/s

export function parseDirective(comment: string, location: string): SectionDirective | undefined {
  const match = DIRECTIVE_PATTERN.exec(comment.trim())
  if (!match) return undefined

  const pairs = (match[1] ?? '').trim().split(/\s+/).filter(Boolean)
  if (pairs.length === 0) throw new TalkError(location, 'empty motion directive; set reveal or parallax')
  return pairs.reduce<SectionDirective>((directive, pair) => applyPair(directive, pair, location), {})
}

function applyPair(directive: SectionDirective, pair: string, location: string): SectionDirective {
  const [key, value] = splitPair(pair)
  if (key === 'reveal') return { ...directive, reveal: parseReveal(value, location) }
  if (key === 'parallax') return { ...directive, parallax: parseParallax(value, location) }
  throw new TalkError(location, `unknown motion directive key "${key}"; expected reveal or parallax`)
}

function splitPair(pair: string): [string, string] {
  const separator = pair.indexOf('=')
  if (separator === -1) return [pair, '']
  return [pair.slice(0, separator), pair.slice(separator + 1)]
}

function parseReveal(value: string, location: string): RevealStyle {
  const style = REVEAL_STYLES.find((candidate) => candidate === value)
  if (style) return style
  throw new TalkError(location, `unknown reveal style "${value}"; expected ${REVEAL_STYLES.join(' or ')}`)
}

function parseParallax(value: string, location: string): number {
  const speed = Number(value)
  if (value === '' || !Number.isFinite(speed)) {
    throw new TalkError(location, `parallax must be a number, got "${value}"`)
  }
  if (speed < 0 || speed > 1) throw new TalkError(location, `parallax must be between 0 and 1, got ${speed}`)
  return speed
}
