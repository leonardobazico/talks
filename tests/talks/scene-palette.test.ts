import { expect, test } from 'vitest'

import { readFileSync } from 'node:fs'

import { PALETTE } from '../../talks/dotfiles-blocks/shapes.ts'

const tokenValue = (css: string, token: string) => new RegExp(`--term-${token}:\\s*(#[0-9a-f]{6});`).exec(css)?.[1]

test('scene colors match the terminal palette tokens', () => {
  const css = readFileSync('src/shared/terminal/palette.css', 'utf8')

  expect(PALETTE.background).toBe(tokenValue(css, 'background'))
  expect(PALETTE.selection).toBe(tokenValue(css, 'selection'))
  expect(PALETTE.cursorGuide).toBe(tokenValue(css, 'cursor-guide'))
  PALETTE.ansi.forEach((color, index) => expect(color, `ansi-${index}`).toBe(tokenValue(css, `ansi-${index}`)))
})
