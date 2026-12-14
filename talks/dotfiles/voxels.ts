export interface Voxel {
  x: number
  y: number
  z: number
  color: string
}

type Side = 'top' | 'left' | 'right'

export interface Face {
  voxel: Voxel
  side: Side
  points: string
  fill: string
}

type Point = readonly [x: number, y: number, z: number]

const HALF_TILE_WIDTH = 13
const HALF_TILE_HEIGHT = 7.5
const CUBE_HEIGHT = 15
const FLOOR_MARGIN = 1
const DROP_ROOM = 40
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

const SIDES: readonly { side: Side; neighbor: Point; corners: readonly Point[]; shade: number }[] = [
  {
    side: 'top',
    neighbor: [0, 0, 1],
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    shade: 0.35,
  },
  {
    side: 'left',
    neighbor: [0, 1, 0],
    corners: [
      [0, 1, 0],
      [1, 1, 0],
      [1, 1, 1],
      [0, 1, 1],
    ],
    shade: 0,
  },
  {
    side: 'right',
    neighbor: [1, 0, 0],
    corners: [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
    shade: -0.22,
  },
]

export function projectVoxels(voxels: readonly Voxel[]): Face[] {
  const occupied = new Set(voxels.map(({ x, y, z }) => keyOf([x, y, z])))
  return [...voxels].sort((a, b) => depthOf(a) - depthOf(b)).flatMap((voxel) => visibleFacesOf(voxel, occupied))
}

export function renderVoxelSvg(voxels: readonly Voxel[], scene: string): SVGSVGElement {
  const faces = projectVoxels(voxels)
  const svg = createSvgElement('svg', { 'aria-hidden': 'true', 'data-scene': scene })
  const floor = renderFloor(voxels)
  svg.append(floor, ...renderVoxelGroups(faces, voxels))
  svg.setAttribute('viewBox', viewBoxOf([...faces.map(({ points }) => points), ...floorPoints(voxels)]))
  return svg
}

function visibleFacesOf(voxel: Voxel, occupied: ReadonlySet<string>): Face[] {
  const { x, y, z } = voxel
  return SIDES.filter(({ neighbor: [dx, dy, dz] }) => !occupied.has(keyOf([x + dx, y + dy, z + dz]))).map(
    ({ side, corners, shade }) => ({
      voxel,
      side,
      points: corners.map(([cx, cy, cz]) => project([x + cx, y + cy, z + cz]).join(',')).join(' '),
      fill: shadeColor(voxel.color, shade),
    }),
  )
}

function renderVoxelGroups(faces: readonly Face[], voxels: readonly Voxel[]): SVGGElement[] {
  const groups = new Map<Voxel, SVGGElement>()
  for (const { voxel, points, fill } of faces) {
    const group = groups.get(voxel) ?? createSvgElement('g', { class: classOf(voxel, voxels) })
    group.append(createSvgElement('polygon', { points, fill, stroke: fill }))
    groups.set(voxel, group)
  }
  return [...groups.values()]
}

function classOf(voxel: Voxel, voxels: readonly Voxel[]): string {
  const isLoose = !voxels.some((other) => other !== voxel && isTouching(voxel, other))
  return isLoose ? 'voxel voxel-loose' : 'voxel'
}

function isTouching(a: Voxel, b: Voxel): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) === 1
}

function renderFloor(voxels: readonly Voxel[]): SVGGElement {
  const { minX, maxX, minY, maxY } = floorBoundsOf(voxels)
  const floor = createSvgElement('g', { class: 'voxel-floor' })
  for (let x = minX; x <= maxX; x++) floor.append(floorLine([x, minY, 0], [x, maxY, 0]))
  for (let y = minY; y <= maxY; y++) floor.append(floorLine([minX, y, 0], [maxX, y, 0]))
  return floor
}

function floorLine(from: Point, to: Point): SVGLineElement {
  const [x1, y1] = project(from)
  const [x2, y2] = project(to)
  return createSvgElement('line', { x1, y1, x2, y2 })
}

function floorPoints(voxels: readonly Voxel[]): string[] {
  const { minX, maxX, minY, maxY } = floorBoundsOf(voxels)
  const corners: Point[] = [
    [minX, minY, 0],
    [maxX, minY, 0],
    [maxX, maxY, 0],
    [minX, maxY, 0],
  ]
  return corners.map((corner) => project(corner).join(','))
}

function floorBoundsOf(voxels: readonly Voxel[]) {
  const xs = voxels.map(({ x }) => x)
  const ys = voxels.map(({ y }) => y)
  return {
    minX: Math.min(...xs) - FLOOR_MARGIN,
    maxX: Math.max(...xs) + 1 + FLOOR_MARGIN,
    minY: Math.min(...ys) - FLOOR_MARGIN,
    maxY: Math.max(...ys) + 1 + FLOOR_MARGIN,
  }
}

function viewBoxOf(pointLists: readonly string[]): string {
  const coordinates = pointLists.flatMap((points) => points.split(' ').map((pair) => pair.split(',').map(Number)))
  const xs = coordinates.map(([x]) => x ?? 0)
  const ys = coordinates.map(([, y]) => y ?? 0)
  const left = Math.min(...xs) - 2
  const top = Math.min(...ys) - DROP_ROOM
  return [left, top, Math.max(...xs) + 2 - left, Math.max(...ys) + 2 - top].map(round).join(' ')
}

function project([x, y, z]: Point): [number, number] {
  return [round((x - y) * HALF_TILE_WIDTH), round((x + y) * HALF_TILE_HEIGHT - z * CUBE_HEIGHT)]
}

function shadeColor(hex: string, amount: number): string {
  const target = amount > 0 ? 255 : 0
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
  const mixed = channels.map((channel) => Math.round(channel + (target - channel) * Math.abs(amount)))
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

function depthOf({ x, y, z }: Voxel): number {
  return x + y + z
}

function keyOf([x, y, z]: Point): string {
  return `${x},${y},${z}`
}

function round(value: number): number {
  return Math.round(value * 10) / 10
}

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tagName: K,
  attributes: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NAMESPACE, tagName)
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)))
  return element
}
