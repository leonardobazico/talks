import { activeRow, holdActiveRow, isRowHeld, trackActiveRow, yieldToUserScroll } from './active-row.ts'
import { headingOf, rows } from './rows.ts'

const USER_SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '])
const KEY_HANDLING_TARGETS = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  'iframe',
  'audio[controls]',
  'video[controls]',
  ':read-write',
  '[role="slider"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

export function startSectionNavigation(): void {
  makeHeadingsFocusable()
  trackActiveRow()
  document.addEventListener('keydown', jumpOnSectionKey)
}

function makeHeadingsFocusable(): void {
  rows().forEach((row) => headingOf(row)?.setAttribute('tabindex', '-1'))
}

function jumpOnSectionKey(event: KeyboardEvent): void {
  const step = sectionStep(event)
  if (step === 0) return yieldOnScrollKey(event)
  const target = rowAfter(step)
  if (target || isRowHeld()) event.preventDefault()
  if (target) jumpTo(target)
}

function rowAfter(step: number): HTMLElement | undefined {
  const allRows = rows()
  const current = activeRow()
  const currentIndex = current ? allRows.indexOf(current) : 0
  return allRows[currentIndex + step]
}

function sectionStep(event: KeyboardEvent): number {
  if (event.key !== ' ' || event.defaultPrevented) return 0
  if (event.altKey || event.ctrlKey || event.metaKey) return 0
  if (handlesKeysItself(event.composedPath()[0])) return 0
  return event.shiftKey ? -1 : 1
}

function handlesKeysItself(target: EventTarget | undefined): boolean {
  if (!(target instanceof Element)) return false
  return target.matches(KEY_HANDLING_TARGETS) || isInsideVerticalScroller(target)
}

function isInsideVerticalScroller(target: Element): boolean {
  for (let element: Element | null = target; element?.matches('main *'); element = element.parentElement) {
    if (scrollsVertically(element)) return true
  }
  return false
}

function scrollsVertically(element: Element): boolean {
  const canOverflow = /auto|scroll/.test(getComputedStyle(element).overflowY)
  return canOverflow && element.scrollHeight > element.clientHeight
}

function yieldOnScrollKey(event: KeyboardEvent): void {
  if (USER_SCROLL_KEYS.has(event.key)) yieldToUserScroll()
}

function jumpTo(row: HTMLElement): void {
  holdActiveRow(row)
  headingOf(row)?.focus({ preventScroll: true })
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  row.scrollIntoView({ behavior, block: 'start' })
}
