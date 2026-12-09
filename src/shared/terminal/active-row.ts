import { headingOf, rows } from './rows.ts'

const ACTIVATION_LINE = 0.4

let isScrollHeld = false
let scrollYAtHold = 0
let isTracking = false
const activeRowListeners = new Set<(row: HTMLElement) => void>()

export function trackActiveRow(): void {
  if (isTracking) return
  isTracking = true
  const linkedRow = rowOfFragment(location.hash)
  if (linkedRow) holdActiveRow(linkedRow)
  if (!linkedRow) activate(rowAtActivationLine())
  observeActivationLine()
  document.addEventListener('scrollend', settleScroll)
  document.addEventListener('click', followSectionLink)
  addEventListener('wheel', yieldToUserScroll, { passive: true })
  addEventListener('touchstart', yieldToUserScroll, { passive: true })
}

export function observeActiveRow(onChange: (row: HTMLElement) => void): void {
  trackActiveRow()
  const current = activeRow()
  if (current) onChange(current)
  activeRowListeners.add(onChange)
}

export function activeRow(): HTMLElement | undefined {
  return rows().find((row) => row.hasAttribute('data-active'))
}

export function holdActiveRow(row: HTMLElement): void {
  activate(row)
  isScrollHeld = needsScrollToReach(row)
  scrollYAtHold = scrollY
}

export function isRowHeld(): boolean {
  return isScrollHeld
}

export function yieldToUserScroll(): void {
  if (isScrollHeld) scrollTo({ top: scrollY, behavior: 'instant' })
  isScrollHeld = false
  activate(rowAtActivationLine())
}

function observeActivationLine(): void {
  let isInitialReport = true
  const observer = new IntersectionObserver(
    () => {
      if (!isInitialReport) followScroll()
      isInitialReport = false
    },
    { rootMargin: `0px 0px -${(1 - ACTIVATION_LINE) * 100}% 0px` },
  )
  rows().forEach((row) => observer.observe(row))
}

function followScroll(): void {
  if (isScrollHeld) return
  activate(rowAtActivationLine())
}

function settleScroll(): void {
  if (endsScrollFromBeforeHold()) return
  const wasDiverted = isScrollHeld && needsScrollToReach(activeRow())
  if (!isScrollHeld || wasDiverted) activate(rowAtActivationLine())
  isScrollHeld = false
}

// Chrome can dispatch the load-time fragment scroll's scrollend only after the first jump has started.
function endsScrollFromBeforeHold(): boolean {
  return isScrollHeld && scrollY === scrollYAtHold
}

function needsScrollToReach(row: HTMLElement | undefined): boolean {
  if (!row) return false
  const margin = parseFloat(getComputedStyle(row).scrollMarginBlockStart) || 0
  const maxScroll = document.documentElement.scrollHeight - innerHeight
  const destination = Math.min(Math.max(row.getBoundingClientRect().top + scrollY - margin, 0), maxScroll)
  return Math.abs(destination - scrollY) >= 1
}

function followSectionLink(event: MouseEvent): void {
  if (!isPlainPrimaryClick(event) || !(event.target instanceof Element)) return
  const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]')
  const linkedRow = link ? rowOfFragment(link.hash) : undefined
  if (!linkedRow) return
  holdActiveRow(linkedRow)
  if (linkedRow.id === fragmentId(link?.hash ?? '')) focusAfterFragmentNavigation(linkedRow)
}

function focusAfterFragmentNavigation(row: HTMLElement): void {
  // Fragment navigation runs after click listeners and moves focus itself, so focus waits a task.
  setTimeout(() => headingOf(row)?.focus({ preventScroll: true }))
}

function isPlainPrimaryClick(event: MouseEvent): boolean {
  const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
  return !event.defaultPrevented && event.button === 0 && !hasModifier
}

function rowOfFragment(fragment: string): HTMLElement | undefined {
  const target = document.getElementById(fragmentId(fragment))
  if (!target) return undefined
  return rows().find((row) => row.contains(target))
}

function fragmentId(fragment: string): string {
  try {
    return decodeURIComponent(fragment.slice(1))
  } catch {
    return ''
  }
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

function activate(row: HTMLElement | undefined): void {
  if (!row || row.hasAttribute('data-active')) return
  activeRow()?.removeAttribute('data-active')
  row.setAttribute('data-active', '')
  activeRowListeners.forEach((onChange) => onChange(row))
}
