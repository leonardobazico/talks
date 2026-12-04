import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import {
  DEMO_SECTION,
  DEMO_SOURCE,
  demo,
  expectGuideOnActivePrompt,
  guidePlacement,
  outputOpacities,
} from './living-shell'
import { LIVING_PAGES, openPage } from './pages'
import { expectOnlyActiveRow, expectScrollSettledOn, expectTitleRowActive, sectionHeading, titleRow } from './sections'

const CURSOR_GUIDE = 'rgb(179, 236, 255)'

const cursorCoverage = (page: Page) =>
  page.evaluate(() => {
    const guide = document.querySelector('.cursor-guide')?.getBoundingClientRect()
    const prompt = document.querySelector('main > [data-active] .prompt')
    const cursor = document.querySelector('.prompt-cursor')?.getBoundingClientRect()
    if (!guide || !prompt || !cursor) throw new Error('cursor guide, active prompt, or cursor is missing')
    const lineTops = new Set([...prompt.getClientRects()].map(({ top }) => Math.round(top)))
    const promptBox = prompt.getBoundingClientRect()
    const covers = (box: DOMRect) => guide.top <= box.top && guide.bottom >= box.bottom
    return { coversPrompt: covers(promptBox), coversCursor: covers(cursor), promptLines: lineTops.size }
  })

const titleGuideOffset = (page: Page) =>
  page.evaluate(() => {
    const guide = document.querySelector('.cursor-guide')?.getBoundingClientRect()
    const promptLine = document.querySelector('main > header.title-row > .prompt-line')?.getBoundingClientRect()
    if (!guide || !promptLine) throw new Error('cursor guide or title prompt line is missing')
    return Math.abs((guide.top + guide.bottom) / 2 - (promptLine.top + promptLine.bottom) / 2)
  })

for (const talkPage of LIVING_PAGES) {
  test.describe(`${talkPage.name} living shell`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 })
      await openPage(page, talkPage)
    })

    test('one hidden cursor guide and one hidden cursor mark the active row', async ({ page }) => {
      await expect(page.locator('.cursor-guide')).toHaveCount(1)
      await expect(page.locator('.cursor-guide')).toHaveAttribute('aria-hidden', 'true')
      await expect(page.locator('.prompt-cursor')).toHaveCount(1)
      await expect(page.locator('.prompt-cursor')).toHaveAttribute('aria-hidden', 'true')
      await expect(page.locator('main > [data-active] > :is(.prompt-line, h2) .prompt-cursor')).toHaveCount(1)
      expect(await page.locator('.cursor-guide').evaluate((guide) => getComputedStyle(guide).backgroundColor)).toBe(
        CURSOR_GUIDE,
      )
    })

    test('the cursor guide follows the active prompt line and the viewport size', async ({ page }) => {
      for (let press = 0; press < 4; press++) await page.keyboard.press('Space')
      await expect(sectionHeading(page, DEMO_SECTION)).toBeFocused()
      await expectGuideOnActivePrompt(page)

      await page.setViewportSize({ width: 1600, height: 900 })

      await expectGuideOnActivePrompt(page)
    })

    test('the cursor blinks for at most 5 s after each active-row change, then stays visible', async ({ page }) => {
      const cursor = page.locator('.prompt-cursor')
      const blinkEnd = await cursor.evaluate(
        (element) => element.getAnimations()[0]?.effect?.getComputedTiming().endTime,
      )
      expect(blinkEnd).toBeGreaterThan(0)
      expect(blinkEnd).toBeLessThanOrEqual(5000)

      await cursor.evaluate((element) => element.getAnimations().forEach((animation) => animation.finish()))
      expect(await cursor.evaluate((element) => getComputedStyle(element).opacity)).toBe('1')

      await page.keyboard.press('Space')
      await expect(sectionHeading(page, '1-the-unix-philosophy').locator('.prompt-cursor')).toHaveCount(1)
      expect(await cursor.evaluate((element) => element.getAnimations()[0]?.playState)).toBe('running')
    })

    test('no prompt line animates', async ({ page }) => {
      await page.keyboard.press('Space')

      const animatedTargets = await page.locator('main :is(.prompt-line, h1, h2)').evaluateAll((lines) =>
        lines.flatMap((line) =>
          line
            .getAnimations({ subtree: true })
            .map((animation) => (animation.effect as KeyframeEffect | null)?.target)
            .filter((target) => !target?.matches('.prompt-cursor')),
        ),
      )
      expect(animatedTargets).toEqual([])
    })

    test('no window chrome or fixed header frames the page', async ({ page }) => {
      await expect(page.locator('.window-chrome')).toHaveCount(0)
      const fixedElements = await page
        .locator('body *')
        .evaluateAll((elements) => elements.filter((element) => getComputedStyle(element).position === 'fixed').length)
      expect(fixedElements).toBe(0)
    })

    test('switching to reduced motion mid-slide snaps the guide to its row', async ({ page }) => {
      await page.keyboard.press('Space')
      await page.locator('.cursor-guide').evaluate((guide) => guide.getAnimations().forEach((slide) => slide.pause()))

      await page.emulateMedia({ reducedMotion: 'reduce' })

      await expect.poll(() => page.locator('.cursor-guide').evaluate((guide) => guide.getAnimations().length)).toBe(0)
      expect((await guidePlacement(page)).centerOffset).toBeLessThanOrEqual(4)
    })
  })

  test.describe(`${talkPage.name} living shell back on the title row`, () => {
    test.use({ viewport: { width: 1280, height: 720 } })

    test('Shift+Space back to the title focuses the h1 and puts guide and cursor on its prompt line', async ({
      page,
    }) => {
      await openPage(page, talkPage, '#2-what-a-dotfile-is')
      const title = page.locator('main > header.title-row > h1')
      await expectOnlyActiveRow(page, '2-what-a-dotfile-is')
      await expectScrollSettledOn(page, '2-what-a-dotfile-is')

      await page.keyboard.press('Shift+Space')
      await page.keyboard.press('Shift+Space')

      await expect(title).toBeFocused()
      await expect(title).toBeInViewport()
      await expectTitleRowActive(page)
      await expect(titleRow(page).locator('> .prompt-line .prompt-cursor')).toHaveCount(1)
      await expect.poll(() => titleGuideOffset(page)).toBeLessThanOrEqual(4)
    })
  })

  test.describe(`${talkPage.name} living shell with reduced motion`, () => {
    test.use({ reducedMotion: 'reduce' })

    test('jumps place the guide without animations and demos show their final state', async ({ page }) => {
      await openPage(page, talkPage)

      await page.keyboard.press('Space')

      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
      expect((await guidePlacement(page)).centerOffset).toBeLessThanOrEqual(4)
      expect(await outputOpacities(page)).toEqual(['1', '1', '1', '1'])
    })
  })

  test.describe(`${talkPage.name} living shell at 320x640`, () => {
    test.use({ viewport: { width: 320, height: 640 } })

    test('the guide covers every line of a wrapped prompt and its cursor', async ({ page }) => {
      await openPage(page, talkPage)

      expect(await cursorCoverage(page)).toMatchObject({ coversPrompt: true, coversCursor: true })
      await page.keyboard.press('Space')
      await expect.poll(() => cursorCoverage(page)).toEqual({ coversPrompt: true, coversCursor: true, promptLines: 2 })
    })
  })

  test.describe(`${talkPage.name} living shell without JavaScript`, () => {
    test.use({ javaScriptEnabled: false })

    test('shows no guide or cursor and every console line', async ({ page }) => {
      await openPage(page, talkPage)

      await expect(page.locator('.cursor-guide')).toHaveCount(0)
      await expect(page.locator('.prompt-cursor')).toHaveCount(0)
      expect(await outputOpacities(page)).toEqual(['1', '1', '1', '1'])
      await expect(demo(page)).toHaveText(DEMO_SOURCE)
    })
  })
}
