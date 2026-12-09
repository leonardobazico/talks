import type { Scene } from './scenes.ts'

import { rows } from '../../src/shared/terminal/rows.ts'

import { leftSceneOf, rightSceneOf, TITLE_ROW } from './scenes.ts'
import { renderVoxelSvg } from './voxels.ts'

const RIGHT_SCENE_DELAY_MS = 800
const DROP_START_MS = 250
const DROP_STAGGER_MS = 9
const FLOOR_FADE: KeyframeAnimationOptions = { duration: 500, easing: 'ease-out', fill: 'backwards' }
const DROP: KeyframeAnimationOptions = { duration: 550, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.15)', fill: 'backwards' }
const DROP_KEYFRAMES: Keyframe[] = [
  { transform: 'translateY(-34px)', opacity: 0 },
  { opacity: 1, offset: 0.6 },
  { transform: 'none', opacity: 1 },
]
const BOB_ID = 'voxel-bob'
const BOB: KeyframeAnimationOptions = {
  id: BOB_ID,
  duration: 1200,
  iterations: 4,
  direction: 'alternate',
  easing: 'ease-in-out',
}
const BOB_KEYFRAMES: Keyframe[] = [{ transform: 'none' }, { transform: 'translateY(-7px)' }]

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

export function startVoxelGutters(): void {
  const scenes = rows().flatMap(addGutters)
  if (reducedMotion.matches) return scenes.forEach(markBuilt)
  scenes.forEach(hideScene)
  const guttersInView = new Set<Element>()
  const buildObserver = buildRowsOnFirstView(guttersInView)
  pauseBobsOutOfView(guttersInView)
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return
    buildObserver.disconnect()
    scenes.forEach(finishScene)
  })
}

function addGutters(row: HTMLElement): SVGSVGElement[] {
  const rowKey = row.matches('.title-row') ? TITLE_ROW : row.id
  row.style.setProperty('--content-rows', String(row.children.length))
  const scenes = [addGutter(row, 'left', leftSceneOf(rowKey))]
  const rightScene = rightSceneOf(rowKey)
  if (rightScene) scenes.push(addGutter(row, 'right', rightScene))
  return scenes
}

function addGutter(row: HTMLElement, side: 'left' | 'right', { name, voxels }: Scene): SVGSVGElement {
  const gutter = document.createElement('div')
  gutter.className = `voxel-gutter voxel-gutter-${side}`
  const svg = renderVoxelSvg(voxels, name)
  gutter.append(svg)
  row.append(gutter)
  return svg
}

function buildRowsOnFirstView(guttersInView: ReadonlySet<Element>): IntersectionObserver {
  const observer = new IntersectionObserver((entries) =>
    entries
      .filter(({ isIntersecting }) => isIntersecting)
      .forEach(({ target }) => {
        observer.unobserve(target)
        buildRow(target, guttersInView)
      }),
  )
  document.querySelectorAll('.voxel-gutter-left').forEach((gutter) => observer.observe(gutter))
  return observer
}

function buildRow(leftGutter: Element, guttersInView: ReadonlySet<Element>): void {
  leftGutter.parentElement
    ?.querySelectorAll<SVGSVGElement>(':scope > .voxel-gutter > svg')
    .forEach((svg, index) => buildScene(svg, index * RIGHT_SCENE_DELAY_MS, guttersInView))
}

function buildScene(svg: SVGSVGElement, delay: number, guttersInView: ReadonlySet<Element>): void {
  revealScene(svg)
  const floor = svg.querySelector('.voxel-floor')
  const voxels = [...svg.querySelectorAll('.voxel')]
  const animations = [
    ...(floor ? [floor.animate([{ opacity: 0 }, { opacity: 1 }], { ...FLOOR_FADE, delay })] : []),
    ...voxels.map((voxel, index) =>
      voxel.animate(DROP_KEYFRAMES, { ...DROP, delay: delay + DROP_START_MS + index * DROP_STAGGER_MS }),
    ),
  ]
  Promise.all(animations.map(({ finished }) => finished)).then(
    () => {
      markBuilt(svg)
      startBobs(svg, guttersInView)
    },
    () => undefined,
  )
}

function startBobs(svg: SVGSVGElement, guttersInView: ReadonlySet<Element>): void {
  if (reducedMotion.matches) return
  const gutter = svg.parentElement
  const bobs = [...svg.querySelectorAll('.voxel-loose')].map((cube) => cube.animate(BOB_KEYFRAMES, BOB))
  if (document.hidden || !gutter || !guttersInView.has(gutter)) bobs.forEach((bob) => bob.pause())
}

function pauseBobsOutOfView(guttersInView: Set<Element>): void {
  const observer = new IntersectionObserver((entries) =>
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) guttersInView.add(target)
      if (!isIntersecting) guttersInView.delete(target)
      if (isIntersecting && !document.hidden) bobsIn(target, 'paused').forEach((bob) => bob.play())
      if (!isIntersecting) bobsIn(target, 'running').forEach((bob) => bob.pause())
    }),
  )
  document.querySelectorAll('.voxel-gutter').forEach((gutter) => observer.observe(gutter))
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return bobsIn(document.documentElement, 'running').forEach((bob) => bob.pause())
    guttersInView.forEach((gutter) => bobsIn(gutter, 'paused').forEach((bob) => bob.play()))
  })
}

function bobsIn(root: Element, playState: AnimationPlayState): Animation[] {
  return root.getAnimations({ subtree: true }).filter((bob) => bob.id === BOB_ID && bob.playState === playState)
}

function hideScene(svg: SVGSVGElement): void {
  svg.querySelectorAll<SVGElement>('.voxel-floor, .voxel').forEach((part) => (part.style.opacity = '0'))
}

function revealScene(svg: SVGSVGElement): void {
  svg.querySelectorAll('.voxel-floor, .voxel').forEach((part) => part.removeAttribute('style'))
}

function finishScene(svg: SVGSVGElement): void {
  svg.getAnimations({ subtree: true }).forEach((animation) => {
    if (animation.id === BOB_ID) return animation.cancel()
    animation.finish()
  })
  revealScene(svg)
  markBuilt(svg)
}

function markBuilt(svg: SVGSVGElement): void {
  svg.setAttribute('data-built', '')
}
