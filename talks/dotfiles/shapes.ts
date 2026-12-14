import type { Voxel } from './voxels.ts'

export const PALETTE = {
  background: '#ffffff',
  selection: '#f2f2f2',
  cursorGuide: '#b3ecff',
  ansi: [
    '#011627',
    '#d3423e',
    '#2aa298',
    '#daaa01',
    '#4876d6',
    '#403f53',
    '#08916a',
    '#7a8181',
    '#7a8181',
    '#f76e6e',
    '#49d0c5',
    '#dac26b',
    '#5ca7e4',
    '#697098',
    '#00c990',
    '#989fb1',
  ],
} as const

export const ANSI = {
  black: PALETTE.ansi[0],
  red: PALETTE.ansi[1],
  yellow: PALETTE.ansi[3],
  gray: PALETTE.ansi[7],
  brightRed: PALETTE.ansi[9],
  brightGreen: PALETTE.ansi[10],
  brightYellow: PALETTE.ansi[11],
  brightBlue: PALETTE.ansi[12],
  brightMagenta: PALETTE.ansi[13],
  brightCyan: PALETTE.ansi[14],
  brightWhite: PALETTE.ansi[15],
} as const

interface Origin {
  x: number
  y: number
  z: number
}

export function box(origin: Origin, size: { width: number; depth: number; height: number }, color: string): Voxel[] {
  const voxels: Voxel[] = []
  for (let dx = 0; dx < size.width; dx++) {
    for (let dy = 0; dy < size.depth; dy++) {
      for (let dz = 0; dz < size.height; dz++)
        voxels.push({ x: origin.x + dx, y: origin.y + dy, z: origin.z + dz, color })
    }
  }
  return voxels
}

export function standingGlyph(rows: readonly string[], origin: Origin, color: string, depth = 1): Voxel[] {
  return cellsOf(rows).flatMap(([column, row]) =>
    box(
      { x: origin.x + column, y: origin.y, z: origin.z + rows.length - 1 - row },
      { width: 1, depth, height: 1 },
      color,
    ),
  )
}

export function lyingGlyph(rows: readonly string[], origin: Origin, color: string, height = 1): Voxel[] {
  return cellsOf(rows).flatMap(([column, row]) =>
    box({ x: origin.x + column, y: origin.y + row, z: origin.z }, { width: 1, depth: 1, height }, color),
  )
}

export function cube(x: number, y: number, z: number, color: string): Voxel {
  return { x, y, z, color }
}

export function merge(...parts: readonly (readonly Voxel[])[]): Voxel[] {
  const byPosition = new Map<string, Voxel>()
  parts.flat().forEach((voxel) => byPosition.set(`${voxel.x},${voxel.y},${voxel.z}`, voxel))
  return [...byPosition.values()]
}

function cellsOf(rows: readonly string[]): [column: number, row: number][] {
  return rows.flatMap((line, row) =>
    [...line].flatMap((cell, column): [number, number][] => (cell === '#' ? [[column, row]] : [])),
  )
}
