import { expect, test } from '@playwright/test'

import {
  DEMO_SECTION,
  DEMO_SOURCE,
  demo,
  demoAnimationCount,
  expectGuideOnActivePrompt,
  guidePlacement,
  outputOpacities,
  recordDemoPlayback,
  scrollDemoIntoView,
} from './living-shell'
import { LIVING_PAGES, openPage } from './pages'
import { sectionHeading } from './sections'

const CURSOR_GUIDE = 'rgb(179, 236, 255)'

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
      await expect(page.locator('main > [data-active] > :is(h1, h2) .prompt-cursor')).toHaveCount(1)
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

      const animatedTargets = await page.locator('main :is(h1, h2)').evaluateAll((headings) =>
        headings.flatMap((heading) =>
          heading
            .getAnimations({ subtree: true })
            .map((animation) => (animation.effect as KeyframeEffect | null)?.target)
            .filter((target) => !target?.matches('.prompt-cursor')),
        ),
      )
      expect(animatedTargets).toEqual([])
    })

    test('the console demo plays once when fully in view without moving the page', async ({ page }) => {
      expect(await outputOpacities(page)).toEqual(['0', '0', '0', '0'])
      const height = await demo(page).evaluate((pre) => pre.getBoundingClientRect().height)

      const playback = await recordDemoPlayback(page)

      expect(playback.elapsed).toBeLessThan(3000)
      expect(playback.heights).toEqual([height])
      expect(playback.texts).toEqual([DEMO_SOURCE])
      expect(playback.commandWidths.length).toBeGreaterThan(2)
      expect(await outputOpacities(page)).toEqual(['1', '1', '1', '1'])

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await scrollDemoIntoView(page)
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      expect(await demoAnimationCount(page)).toBe(0)
    })

    test('the typed command sits after its prompt', async ({ page }) => {
      await recordDemoPlayback(page)

      const gap = await demo(page).evaluate((pre) => {
        const prompt = pre.querySelector('.console-prompt')?.getBoundingClientRect()
        const command = document.createRange()
        command.selectNodeContents(pre.querySelector('.console-command') ?? pre)
        return (command.getClientRects()[0]?.left ?? 0) - (prompt?.right ?? 0)
      })
      expect(gap).toBeGreaterThan(0)
    })

    test('switching to reduced motion finishes a running demo at once', async ({ page }) => {
      await scrollDemoIntoView(page)
      await expect.poll(() => demoAnimationCount(page)).toBeGreaterThan(0)

      await page.emulateMedia({ reducedMotion: 'reduce' })

      await expect.poll(() => demoAnimationCount(page), { timeout: 500 }).toBe(0)
      expect(await outputOpacities(page)).toEqual(['1', '1', '1', '1'])
    })

    test('no window chrome or fixed header frames the page', async ({ page }) => {
      await expect(page.locator('.window-chrome')).toHaveCount(0)
      const pinnedElements = await page
        .locator('body *')
        .evaluateAll(
          (elements) => elements.filter((element) => /fixed|sticky/.test(getComputedStyle(element).position)).length,
        )
      expect(pinnedElements).toBe(0)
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
