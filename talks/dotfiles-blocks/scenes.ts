import type { Voxel } from './voxels.ts'

import { computer, crates, folders, house, robot } from './objects.ts'
import { ANSI, box, cube, lyingGlyph, merge, PALETTE, standingGlyph } from './shapes.ts'

export interface Scene {
  name: string
  voxels: Voxel[]
}

export const TITLE_ROW = 'title'

const ARROW = ['...##..', '....##.', '#######', '....##.', '...##..']

const DIGITS: Record<string, readonly string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '###', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '..#', '..#', '..#'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
}

const ONES_COLORS = [ANSI.brightYellow, ANSI.brightRed, ANSI.brightCyan, ANSI.brightMagenta, ANSI.yellow, ANSI.red]

const RIGHT_SCENES: Record<string, Scene> = {
  [TITLE_ROW]: { name: 'house', voxels: house() },
  '4-startup-files-on-macos': { name: 'computer', voxels: computer() },
  '7-one-git-identity-per-client': { name: 'folders', voxels: folders() },
  '11-software-as-dependencies': { name: 'crates', voxels: crates() },
  '14-the-same-idea-for-coding-agents-opencode': { name: 'robot', voxels: robot() },
}

export function leftSceneOf(rowKey: string): Scene {
  if (rowKey === TITLE_ROW) return { name: 'palette', voxels: paletteChart() }
  const number = /^(\d+)-/.exec(rowKey)?.[1]
  if (!number) return { name: 'arrow', voxels: merge(arrow(), [cube(2, 7, 0, ANSI.brightBlue)]) }
  const digits = number.padStart(2, '0')
  return { name: `number-${digits}`, voxels: numberScene(digits) }
}

export function rightSceneOf(rowKey: string): Scene | undefined {
  return RIGHT_SCENES[rowKey]
}

function arrow(): Voxel[] {
  return lyingGlyph(ARROW, { x: 0, y: 0, z: 0 }, ANSI.brightGreen, 2)
}

function numberScene(digits: string): Voxel[] {
  const onesColor = ONES_COLORS[Number(digits) % ONES_COLORS.length] ?? ANSI.brightYellow
  return merge(arrow(), digit(digits[0], 9, ANSI.brightBlue), digit(digits[1], 13, onesColor), [
    cube(-1, 6, 0, ANSI.brightBlue),
    cube(17, 1, 0, PALETTE.cursorGuide),
    cube(15, 6, 0, ANSI.brightYellow),
  ])
}

function digit(character: string | undefined, x: number, color: string): Voxel[] {
  return standingGlyph(DIGITS[character ?? '0'] ?? [], { x, y: 2, z: 0 }, color, 2)
}

function paletteChart(): Voxel[] {
  const bars = PALETTE.ansi.flatMap((color, index) =>
    box({ x: 9 + index, y: 2, z: 0 }, { width: 1, depth: 2, height: 1 + Math.floor(index / 2) }, color),
  )
  return merge(arrow(), bars, [cube(-1, 6, 0, ANSI.brightBlue), cube(20, 6, 0, PALETTE.cursorGuide)])
}
