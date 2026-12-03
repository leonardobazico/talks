import { expect, test } from 'vitest'

import { readFileSync } from 'node:fs'

const EXACT_PALETTE = {
  background: '#ffffff',
  foreground: '#403f53',
  bold: '#403f53',
  cursor: '#403f53',
  'cursor-text': '#fbfbfb',
  'cursor-guide': '#b3ecff',
  selection: '#f2f2f2',
  'selected-text': '#403f53',
  link: '#328eee',
  'ansi-0': '#011627',
  'ansi-1': '#d3423e',
  'ansi-2': '#2aa298',
  'ansi-3': '#daaa01',
  'ansi-4': '#4876d6',
  'ansi-5': '#403f53',
  'ansi-6': '#08916a',
  'ansi-7': '#7a8181',
  'ansi-8': '#7a8181',
  'ansi-9': '#f76e6e',
  'ansi-10': '#49d0c5',
  'ansi-11': '#dac26b',
  'ansi-12': '#5ca7e4',
  'ansi-13': '#697098',
  'ansi-14': '#00c990',
  'ansi-15': '#989fb1',
}

const TEXT_VARIANTS = {
  'ansi-2': '#00857c',
  'ansi-3': '#9d6e00',
  'ansi-4': '#4573d3',
  'ansi-6': '#008761',
  'ansi-7': '#717878',
  link: '#1277d5',
}

const readCustomProperties = (): Map<string, string> => {
  const css = readFileSync('src/shared/terminal/palette.css', 'utf8')
  const body = css.slice(css.indexOf('{') + 1)
  const declarations = body.split(';').map((chunk) => chunk.slice(chunk.indexOf('--')))
  const properties = declarations
    .filter((declaration) => declaration.startsWith('--') && declaration.includes(':'))
    .map((declaration) => {
      const separator = declaration.indexOf(':')
      return [declaration.slice(0, separator).trim(), declaration.slice(separator + 1).trim()] as const
    })
  return new Map(properties)
}

const channelLuminance = (channel: number) => {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

const readChannel = (hex: string, start: number) => channelLuminance(Number.parseInt(hex.slice(start, start + 2), 16))

const relativeLuminance = (hex: string) =>
  0.2126 * readChannel(hex, 1) + 0.7152 * readChannel(hex, 3) + 0.0722 * readChannel(hex, 5)

const contrast = (first: string, second: string) => {
  const luminances = [relativeLuminance(first), relativeLuminance(second)]
  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05)
}

const properties = readCustomProperties()

test('palette keeps the exact iTerm2 values', () => {
  for (const [token, hex] of Object.entries(EXACT_PALETTE)) {
    expect(properties.get(`--term-${token}`), token).toBe(hex)
  }
})

test('palette adds the accessible text variants', () => {
  for (const [token, hex] of Object.entries(TEXT_VARIANTS)) {
    expect(properties.get(`--term-text-${token}`), token).toBe(hex)
  }
})

test('every text variant reaches 4.5:1 against the background', () => {
  const background = properties.get('--term-background') ?? ''
  const variants = [...properties].filter(([name]) => name.startsWith('--term-text-'))
  expect(variants).toHaveLength(Object.keys(TEXT_VARIANTS).length)
  for (const [name, hex] of variants) {
    expect(contrast(hex, background), name).toBeGreaterThanOrEqual(4.5)
  }
})

test('palette sets the terminal font stack', () => {
  expect(properties.get('--term-font')).toBe('Monaco, ui-monospace, Menlo, monospace')
})
