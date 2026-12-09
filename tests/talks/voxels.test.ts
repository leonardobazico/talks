import { expect, test } from 'vitest'

import { projectVoxels } from '../../talks/dotfiles-blocks/voxels.ts'

const GREEN = '#49d0c5'

test('a lone cube has three faces with distinct fills', () => {
  const faces = projectVoxels([{ x: 0, y: 0, z: 0, color: GREEN }])

  expect(new Set(faces.map(({ side }) => side))).toEqual(new Set(['top', 'left', 'right']))
  expect(new Set(faces.map(({ fill }) => fill)).size).toBe(3)
})

test('touching cubes hide their shared faces', () => {
  const faces = projectVoxels([
    { x: 0, y: 0, z: 0, color: GREEN },
    { x: 1, y: 0, z: 0, color: GREEN },
  ])

  expect(faces).toHaveLength(5)
})

test('faces are ordered back to front', () => {
  const back = { x: 0, y: 0, z: 0, color: GREEN }
  const front = { x: 1, y: 1, z: 0, color: GREEN }

  const owners = projectVoxels([front, back]).map(({ voxel }) => voxel)

  expect(owners).toEqual([back, back, back, front, front, front])
})

test('stacked and front-to-back neighbours hide their shared faces', () => {
  const stacked = projectVoxels([
    { x: 0, y: 0, z: 0, color: GREEN },
    { x: 0, y: 0, z: 1, color: GREEN },
  ])
  const frontToBack = projectVoxels([
    { x: 0, y: 0, z: 0, color: GREEN },
    { x: 0, y: 1, z: 0, color: GREEN },
  ])

  expect(stacked.filter(({ side }) => side === 'top')).toHaveLength(1)
  expect(frontToBack.filter(({ side }) => side === 'left')).toHaveLength(1)
})

test('the top face is lighter and the right face darker than the left face', () => {
  const faces = projectVoxels([{ x: 0, y: 0, z: 0, color: GREEN }])
  const brightnessOf = (side: string) => {
    const fill = faces.find((face) => face.side === side)?.fill ?? ''
    return [1, 3, 5].reduce((sum, start) => sum + parseInt(fill.slice(start, start + 2), 16), 0)
  }

  expect(brightnessOf('top')).toBeGreaterThan(brightnessOf('left'))
  expect(brightnessOf('right')).toBeLessThan(brightnessOf('left'))
})
