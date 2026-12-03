import { activeRow, observeActiveRow } from './active-row'
import { headingOf } from './rows'

const GUIDE_SLIDE: KeyframeAnimationOptions = { duration: 350, easing: 'ease-out' }
const TYPING_MS_PER_CHARACTER = 60
const PAUSE_AFTER_COMMAND_MS = 400
const OUTPUT_LINE_INTERVAL_MS = 150
const OUTPUT_FADE_MS = 120
const TALL_BLOCK_COVERAGE = 0.9
const VIEW_RATIOS = Array.from({ length: 21 }, (_, step) => step / 20)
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
}

export function startConsoleDemos(): void {
  if (reducedMotion.matches) return
  const demos = [...document.querySelectorAll<HTMLPreElement>('pre[data-language="console"]')]
  demos.forEach(hideDemo)
  const observer = new IntersectionObserver(
    (entries) =>
      entries.filter(isInFullView).forEach(({ target }) => {
        observer.unobserve(target)
        playDemo(target)
      }),
    { threshold: VIEW_RATIOS },
  )
  demos.forEach((demo) => observer.observe(demo))
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return
    observer.disconnect()
    demos.forEach(finishDemo)
  })
}

function createDecoration(tagName: 'div' | 'span', className: string): HTMLElement {
  const decoration = document.createElement(tagName)
  decoration.className = className
  decoration.setAttribute('aria-hidden', 'true')
  return decoration
}

function moveCursorTo(row: HTMLElement): void {
  document.querySelector('.prompt-cursor')?.remove()
  headingOf(row)?.append(createDecoration('span', 'prompt-cursor'))
}

function placeGuide(guide: HTMLElement, row: HTMLElement | undefined, shouldSlide: boolean): void {
  const line = row ? promptLineOf(row, guide) : undefined
  if (!line) return
  const from = getComputedStyle(guide).transform
  const to = `translateY(${line.top}px)`
  guide.getAnimations().forEach((animation) => animation.cancel())
  guide.style.blockSize = `${line.height}px`
  guide.style.transform = to
  if (shouldSlide && guide.hasAttribute('data-placed') && !reducedMotion.matches) {
    guide.animate([{ transform: from }, { transform: to }], GUIDE_SLIDE)
  }
  guide.setAttribute('data-placed', '')
}

function promptLineOf(row: HTMLElement, guide: HTMLElement): { top: number; height: number } | undefined {
  const heading = headingOf(row)
  const prompt = heading?.querySelector('.prompt')?.getClientRects()[0]
  const container = guide.offsetParent?.getBoundingClientRect()
  if (!heading || !prompt || !container) return undefined
  const height = parseFloat(getComputedStyle(heading).lineHeight)
  const center = prompt.top + prompt.height / 2
  return { top: center - height / 2 - container.top, height }
}

function isInFullView({
  isIntersecting,
  intersectionRatio,
  intersectionRect,
  boundingClientRect,
  rootBounds,
}: IntersectionObserverEntry): boolean {
  if (!isIntersecting) return false
  if (intersectionRatio >= 1) return true
  const viewportHeight = rootBounds?.height ?? innerHeight
  return boundingClientRect.height > viewportHeight && intersectionRect.height >= viewportHeight * TALL_BLOCK_COVERAGE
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
  const duration = length * TYPING_MS_PER_CHARACTER
  const typed = { ...UNTYPED_COMMAND, width: `${length}ch` }
  command.animate([UNTYPED_COMMAND, typed], { duration, delay, easing: `steps(${length}, end)`, fill: 'backwards' })
  return delay + duration
}
