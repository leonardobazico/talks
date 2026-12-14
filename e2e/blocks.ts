import type { Page } from '@playwright/test'

import { PAGES } from './pages.ts'

const blocksPage = PAGES.find(({ name }) => name === 'dotfiles')
if (!blocksPage) throw new Error('PAGES has no dotfiles page')
export const BLOCKS = blocksPage

export const SCENE_SECTION = '7-one-git-identity-per-client'

export const gutterOverlaps = (page: Page) =>
  page.evaluate(() => {
    const rows = [...document.querySelectorAll<HTMLElement>('main > header.title-row, main > section[id]')]
    const intersects = (a: DOMRect, b: DOMRect) =>
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    return rows.flatMap((row) => {
      const content = [...row.children].filter((child) => !child.matches('.voxel-gutter'))
      const boxes = content.map((child) => child.getBoundingClientRect())
      const column = new DOMRect(
        Math.min(...boxes.map(({ left }) => left)),
        Math.min(...boxes.map(({ top }) => top)),
        Math.max(...boxes.map(({ right }) => right)) - Math.min(...boxes.map(({ left }) => left)),
        Math.max(...boxes.map(({ bottom }) => bottom)) - Math.min(...boxes.map(({ top }) => top)),
      )
      const gutters = [...row.querySelectorAll(':scope > .voxel-gutter')]
      return gutters.filter((gutter) => intersects(gutter.getBoundingClientRect(), column)).map(() => row.id || 'title')
    })
  })

export const gutterWidths = (page: Page) =>
  page.locator('main .voxel-gutter').evaluateAll((gutters) => gutters.map((gutter) => gutter.clientWidth))

export const stickyPlacement = (page: Page, id: string) =>
  page.locator(`main > section[id="${id}"]`).evaluate((section) => {
    window.scrollBy({ top: section.getBoundingClientRect().top + 600, behavior: 'instant' })
    const inset = parseFloat(getComputedStyle(section).scrollMarginBlockStart)
    return [...section.querySelectorAll(':scope > .voxel-gutter > svg')].map((scene) => {
      const { top, bottom } = scene.getBoundingClientRect()
      return { isInViewport: top >= 0 && bottom <= innerHeight, offset: Math.abs(top - inset) }
    })
  })

export const recordBuildTimes = (page: Page) =>
  page.addInitScript(() => {
    const builtAt: Record<string, number> = {}
    Object.assign(window, { builtAt })
    addEventListener('DOMContentLoaded', () =>
      new MutationObserver((records) =>
        records.forEach(({ target }) => {
          if (target instanceof SVGSVGElement && target.dataset.scene) {
            builtAt[target.dataset.scene] = Number(document.timeline.currentTime)
          }
        }),
      ).observe(document.body, { subtree: true, attributeFilter: ['data-built'] }),
    )
  })

export const bobOverrun = (page: Page) =>
  page.evaluate(async () => {
    const { builtAt } = window as unknown as { builtAt: Record<string, number> }
    const bobs = document.getAnimations().filter(({ id }) => id === 'voxel-bob')
    await Promise.all(bobs.map(({ ready }) => ready))
    return bobs.map((bob) => {
      const target = (bob.effect as KeyframeEffect).target
      const scene = target?.closest('svg')?.dataset.scene ?? ''
      const end = Number(bob.startTime) + Number(bob.effect?.getComputedTiming().endTime)
      return { scene, overrun: end - (builtAt[scene] ?? Number.NaN) - 5000 }
    })
  })

export const bobStatesIn = (page: Page, selector: string) =>
  page.locator(selector).evaluate((row) =>
    row
      .getAnimations({ subtree: true })
      .filter(({ id }) => id === 'voxel-bob')
      .map(({ playState }) => playState),
  )

export const hiddenScenePartCount = (page: Page) =>
  page
    .locator('main svg[data-scene]')
    .evaluateAll(
      (svgs) =>
        svgs.flatMap((svg) => [...svg.querySelectorAll('*')].filter((part) => getComputedStyle(part).opacity !== '1'))
          .length,
    )

export const entranceAnimationCount = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluate(
      (row) =>
        [...row.querySelectorAll(':scope > .voxel-gutter')]
          .flatMap((gutter) => gutter.getAnimations({ subtree: true }))
          .filter(({ id }) => id !== 'voxel-bob').length,
    )
