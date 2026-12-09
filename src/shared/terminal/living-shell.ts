import { activeRow, observeActiveRow } from './active-row.ts'
import { promptLineOf } from './rows.ts'

const GUIDE_SLIDE: KeyframeAnimationOptions = { duration: 350, easing: 'ease-out' }
const TYPING_MS_PER_CHARACTER = 60
const PAUSE_AFTER_COMMAND_MS = 400
const OUTPUT_LINE_INTERVAL_MS = 150
const OUTPUT_FADE_MS = 120
const TALL_BLOCK_COVERAGE = 0.9
const UNTYPED_COMMAND = { width: '0ch', overflow: 'clip', whiteSpace: 'pre' }

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

export function startCursorGuide(): void {
  const main = document.querySelector('main')
  if (!main) return
  const guide = createDecoration('div', 'cursor-guide')
  main.append(guide)
  observeActiveRow((row) => {
    moveCursorTo(row)
    placeGuide(guide, row, true)
  })
  new ResizeObserver(() => placeGuide(guide, activeRow(), false)).observe(main)
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) guide.getAnimations().forEach((slide) => slide.finish())
  })
}

export function startConsoleDemos(): void {
  if (reducedMotion.matches) return
  const demos = [...document.querySelectorAll<HTMLPreElement>('pre[data-language="console"]')]
  demos.forEach(hideDemo)
  const visibleDemos = new Set<Element>()
  const playDemosInFullView = () =>
    [...visibleDemos].filter(isInFullView).forEach((demo) => {
      observer.unobserve(demo)
      visibleDemos.delete(demo)
      playDemo(demo)
    })
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => toggleMember(visibleDemos, target, isIntersecting))
      playDemosInFullView()
    },
    { threshold: [0, 1] },
  )
  demos.forEach((demo) => observer.observe(demo))
  addEventListener('scroll', playDemosInFullView, { passive: true })
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return
    observer.disconnect()
    visibleDemos.clear()
    demos.forEach(finishDemo)
  })
}

function toggleMember<T>(members: Set<T>, member: T, isMember: boolean): void {
  if (isMember) members.add(member)
  if (!isMember) members.delete(member)
}

function createDecoration(tagName: 'div' | 'span', className: string): HTMLElement {
  const decoration = document.createElement(tagName)
  decoration.className = className
  decoration.setAttribute('aria-hidden', 'true')
  return decoration
}

function moveCursorTo(row: HTMLElement): void {
  document.querySelector('.prompt-cursor')?.remove()
  promptLineOf(row)?.append(createDecoration('span', 'prompt-cursor'))
}

function placeGuide(guide: HTMLElement, row: HTMLElement | undefined, shouldSlide: boolean): void {
  const box = row ? promptLineBoxOf(row, guide) : undefined
  if (!box) return
  const from = getComputedStyle(guide).transform
  const to = `translateY(${box.top}px)`
  guide.getAnimations().forEach((animation) => animation.cancel())
  guide.style.blockSize = `${box.height}px`
  guide.style.transform = to
  if (shouldSlide && guide.hasAttribute('data-placed') && !reducedMotion.matches) {
    guide.animate([{ transform: from }, { transform: to }], GUIDE_SLIDE)
  }
  guide.setAttribute('data-placed', '')
}

function promptLineBoxOf(row: HTMLElement, guide: HTMLElement): { top: number; height: number } | undefined {
  const promptLine = promptLineOf(row)?.getBoundingClientRect()
  const container = guide.offsetParent?.getBoundingClientRect()
  if (!promptLine || !container) return undefined
  return { top: promptLine.top - container.top, height: promptLine.height }
}

function isInFullView(demo: Element): boolean {
  const { top, bottom, height } = demo.getBoundingClientRect()
  if (height <= innerHeight) return top >= 0 && bottom <= innerHeight
  return Math.min(bottom, innerHeight) - Math.max(top, 0) >= innerHeight * TALL_BLOCK_COVERAGE
}

function hideDemo(demo: HTMLElement): void {
  demo
    .querySelectorAll<HTMLElement>('.console-command')
    .forEach((command) => Object.assign(command.style, UNTYPED_COMMAND))
  demo.querySelectorAll<HTMLElement>('.console-output').forEach((line) => (line.style.opacity = '0'))
}

function revealDemo(demo: Element): void {
  demo.querySelectorAll('.console-command, .console-output').forEach((element) => element.removeAttribute('style'))
}

function finishDemo(demo: HTMLElement): void {
  demo.getAnimations({ subtree: true }).forEach((animation) => animation.finish())
  revealDemo(demo)
}

function playDemo(demo: Element): void {
  revealDemo(demo)
  let delay = 0
  for (const line of demo.querySelectorAll<HTMLElement>('.line')) delay = playLine(line, delay)
}

function playLine(line: HTMLElement, delay: number): number {
  const command = line.querySelector<HTMLElement>('.console-command')
  if (command) return typeCommand(command, delay) + PAUSE_AFTER_COMMAND_MS
  if (!line.matches('.console-output')) return delay
  line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OUTPUT_FADE_MS, delay, fill: 'backwards' })
  return delay + OUTPUT_LINE_INTERVAL_MS
}

function typeCommand(command: HTMLElement, delay: number): number {
  const length = command.textContent.length
  if (length === 0) return delay
  const duration = length * TYPING_MS_PER_CHARACTER
  const typed = { ...UNTYPED_COMMAND, width: `${length}ch` }
  command.animate([UNTYPED_COMMAND, typed], { duration, delay, easing: `steps(${length}, end)`, fill: 'backwards' })
  return delay + duration
}
