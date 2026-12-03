import { rows } from './rows'

const ACTIVATION_LINE = 0.4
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

let isScrollHeld = false

export function startSectionNavigation(): void {
  makeHeadingsFocusable()
  startTracking()
  document.addEventListener('keydown', jumpOnSectionKey)
}

function startTracking(): void {
  const linkedRow = rowOfFragment(location.hash)
  if (linkedRow) holdActiveRow(linkedRow)
  if (!linkedRow) activate(rowAtActivationLine())
  const observer = new IntersectionObserver(followScroll, {
    rootMargin: `0px 0px -${(1 - ACTIVATION_LINE) * 100}% 0px`,
  })
  rows().forEach((row) => observer.observe(row))
  document.addEventListener('scrollend', settleScroll)
  document.addEventListener('click', holdLinkedRow)
  addEventListener('wheel', releaseHold, { passive: true })
  addEventListener('touchstart', releaseHold, { passive: true })
}

function followScroll(): void {
  if (isScrollHeld) return
  activate(rowAtActivationLine())
}

function settleScroll(): void {
  if (isScrollHeld) return releaseHold()
  activate(rowAtActivationLine())
}

function releaseHold(): void {
  isScrollHeld = false
}

function holdActiveRow(row: HTMLElement): void {
  activate(row)
  isScrollHeld = true
}

function holdLinkedRow(event: MouseEvent): void {
  if (event.defaultPrevented || !(event.target instanceof Element)) return
  const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]')
  const linkedRow = link && rowOfFragment(link.hash)
  if (linkedRow) holdActiveRow(linkedRow)
}

function rowOfFragment(fragment: string): HTMLElement | undefined {
  const target = fragment && document.getElementById(decodeURIComponent(fragment.slice(1)))
  if (!target) return undefined
  return rows().find((row) => row.contains(target))
}

function rowAtActivationLine(): HTMLElement | undefined {
  const allRows = rows()
  if (isAtPageBottom()) return allRows.at(-1)
  const line = innerHeight * ACTIVATION_LINE
  return allRows.findLast((row) => row.getBoundingClientRect().top <= line) ?? allRows[0]
}

function isAtPageBottom(): boolean {
  return Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight
}

function activeRow(): HTMLElement | undefined {
  return rows().find((row) => row.hasAttribute('data-active'))
}

function activate(row: HTMLElement | undefined): void {
  if (!row || row.hasAttribute('data-active')) return
  activeRow()?.removeAttribute('data-active')
  row.setAttribute('data-active', '')
}

function makeHeadingsFocusable(): void {
  rows().forEach((row) => headingOf(row)?.setAttribute('tabindex', '-1'))
}

function headingOf(row: HTMLElement): HTMLElement | null {
  return row.querySelector<HTMLElement>(':scope > :is(h1, h2)')
}

function jumpOnSectionKey(event: KeyboardEvent): void {
  const step = sectionStep(event)
  const target = step === 0 ? undefined : rowAfter(step)
  if (!target) return releaseHoldOnScrollKey(event)
  event.preventDefault()
  jumpTo(target)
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
  return ancestorsInsideMain(target).some(scrollsVertically)
}

function ancestorsInsideMain(element: Element): Element[] {
  if (element.matches('main') || !element.closest('main')) return []
  const parent = element.parentElement
  return [element, ...(parent ? ancestorsInsideMain(parent) : [])]
}

function scrollsVertically(element: Element): boolean {
  const canOverflow = /auto|scroll/.test(getComputedStyle(element).overflowY)
  return canOverflow && element.scrollHeight > element.clientHeight
}

function releaseHoldOnScrollKey(event: KeyboardEvent): void {
  if (USER_SCROLL_KEYS.has(event.key)) releaseHold()
}

function jumpTo(row: HTMLElement): void {
  holdActiveRow(row)
  headingOf(row)?.focus({ preventScroll: true })
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  row.scrollIntoView({ behavior, block: 'start' })
}
