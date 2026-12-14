import type { Voxel } from './voxels.ts'

import { ANSI, box, cube, lyingGlyph, merge, PALETTE, standingGlyph } from './shapes.ts'

const KEY = ['###....', '#.#####', '###.#.#']

export function house(): Voxel[] {
  return merge(
    box({ x: 0, y: 0, z: 0 }, { width: 6, depth: 5, height: 4 }, PALETTE.selection),
    box({ x: 0, y: 0, z: 4 }, { width: 6, depth: 5, height: 1 }, ANSI.brightRed),
    box({ x: 0, y: 1, z: 5 }, { width: 6, depth: 3, height: 1 }, ANSI.brightRed),
    box({ x: 0, y: 2, z: 6 }, { width: 6, depth: 1, height: 1 }, ANSI.brightRed),
    box({ x: 4, y: 1, z: 5 }, { width: 1, depth: 1, height: 3 }, ANSI.brightWhite),
    box({ x: 1, y: 4, z: 0 }, { width: 1, depth: 1, height: 2 }, ANSI.brightBlue),
    box({ x: 3, y: 4, z: 2 }, { width: 2, depth: 1, height: 1 }, PALETTE.cursorGuide),
    [cube(-2, 3, 0, ANSI.brightBlue), cube(8, 0, 0, PALETTE.cursorGuide), cube(3, 7, 0, ANSI.brightCyan)],
  )
}

export function computer(): Voxel[] {
  return merge(
    box({ x: 1, y: 1, z: 0 }, { width: 4, depth: 2, height: 1 }, ANSI.brightWhite),
    box({ x: 0, y: 0, z: 1 }, { width: 6, depth: 4, height: 5 }, PALETTE.selection),
    standingGlyph(['####', '####', '####'], { x: 1, y: 3, z: 2 }, ANSI.black),
    [cube(1, 3, 4, ANSI.brightGreen), cube(2, 3, 4, ANSI.brightWhite), cube(1, 3, 3, ANSI.brightWhite)],
    box({ x: 0, y: 5, z: 0 }, { width: 6, depth: 2, height: 1 }, PALETTE.selection),
    box({ x: 1, y: 6, z: 0 }, { width: 4, depth: 1, height: 1 }, ANSI.brightBlue),
    [cube(8, 2, 0, ANSI.brightBlue), cube(-2, 4, 0, PALETTE.cursorGuide), cube(8, 7, 0, ANSI.brightCyan)],
  )
}

export function folders(): Voxel[] {
  return merge(
    folder(0, ANSI.brightGreen),
    folder(2, ANSI.brightRed),
    folder(4, ANSI.brightBlue),
    lyingGlyph(KEY, { x: 0, y: 6, z: 0 }, ANSI.brightYellow),
    [cube(7, -1, 0, ANSI.brightBlue), cube(-2, 3, 0, PALETTE.cursorGuide), cube(9, 4, 0, ANSI.brightCyan)],
  )
}

export function crates(): Voxel[] {
  return merge(
    crate(0, 0, 0, ANSI.brightYellow),
    crate(2, 0, 0, ANSI.yellow),
    crate(0, 2, 0, ANSI.yellow),
    crate(2, 2, 0, ANSI.brightYellow),
    crate(1, 1, 2, ANSI.brightYellow),
    crate(5, 2, 0, ANSI.brightBlue),
    [cube(-2, 2, 0, PALETTE.cursorGuide), cube(8, 6, 0, ANSI.brightCyan), cube(3, 6, 0, ANSI.brightRed)],
  )
}

export function robot(): Voxel[] {
  return merge(
    box({ x: 1, y: 1, z: 0 }, { width: 1, depth: 1, height: 1 }, ANSI.gray),
    box({ x: 3, y: 1, z: 0 }, { width: 1, depth: 1, height: 1 }, ANSI.gray),
    box({ x: 0, y: 0, z: 1 }, { width: 5, depth: 3, height: 3 }, ANSI.brightWhite),
    box({ x: 1, y: 0, z: 4 }, { width: 3, depth: 3, height: 2 }, PALETTE.selection),
    [cube(2, 2, 2, ANSI.brightBlue), cube(1, 2, 5, ANSI.brightCyan), cube(3, 2, 5, ANSI.brightCyan)],
    [cube(2, 1, 6, ANSI.brightRed)],
    skillPage(),
    [cube(-2, 3, 0, ANSI.brightBlue), cube(13, 0, 0, PALETTE.cursorGuide), cube(10, 5, 0, ANSI.brightCyan)],
  )
}

function skillPage(): Voxel[] {
  return merge(
    box({ x: 7, y: 2, z: 0 }, { width: 4, depth: 1, height: 6 }, PALETTE.background),
    standingGlyph(['##.'], { x: 8, y: 2, z: 4 }, ANSI.brightBlue),
    standingGlyph(['###'], { x: 8, y: 2, z: 3 }, ANSI.brightGreen),
    standingGlyph(['#..'], { x: 8, y: 2, z: 2 }, ANSI.brightRed),
    standingGlyph(['##.'], { x: 8, y: 2, z: 1 }, ANSI.brightYellow),
  )
}

function folder(x: number, color: string): Voxel[] {
  return merge(
    box({ x, y: 0, z: 0 }, { width: 1, depth: 4, height: 5 }, color),
    box({ x, y: 0, z: 5 }, { width: 1, depth: 2, height: 1 }, color),
  )
}

function crate(x: number, y: number, z: number, color: string): Voxel[] {
  return box({ x, y, z }, { width: 2, depth: 2, height: 2 }, color)
}
