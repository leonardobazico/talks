import { expect, test } from '@playwright/test'

import {
  DEMO_SOURCE,
  demo,
  demoAnimationCount,
  nextFrames,
  outputOpacities,
  recordDemoPlayback,
  scrollDemoIntoView,
  scrollDemoTopTo,
} from './living-shell.ts'
import { LIVING_PAGES, openPage } from './pages.ts'

const EMPTY_COMMAND_LINE =
  '<span class="line console-command-line"><span class="console-prompt">$</span> <span class="console-command"></span></span>\n'

for (const talkPage of LIVING_PAGES) {
  test.describe(`${talkPage.name} console demo`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 })
      await openPage(page, talkPage)
    })

    test('the console demo plays once when fully in view without moving the page', async ({ page }) => {
      const height = await demo(page).evaluate((pre) => pre.getBoundingClientRect().height)
      await scrollDemoTopTo(page, 720 - height / 2)
      await nextFrames(page)
      expect(await demoAnimationCount(page)).toBe(0)
      expect(await outputOpacities(page)).toEqual(['0', '0', '0', '0'])

      const playback = await recordDemoPlayback(page)

      expect(playback.elapsed).toBeLessThan(3000)
      expect(playback.heights).toEqual([height])
      expect(playback.texts).toEqual([DEMO_SOURCE])
      expect(playback.commandWidths.length).toBeGreaterThan(2)
      expect(await outputOpacities(page)).toEqual(['1', '1', '1', '1'])

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await expect.poll(() => demo(page).evaluate((pre) => pre.getBoundingClientRect().top > innerHeight)).toBe(true)
      await nextFrames(page)
      await scrollDemoIntoView(page)
      await nextFrames(page)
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

    test('a command line with no command still plays the rest of the demo', async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await demo(page).evaluate(
        (pre, line) => pre.querySelector('code')?.insertAdjacentHTML('afterbegin', line),
        EMPTY_COMMAND_LINE,
      )

      await scrollDemoIntoView(page)

      await expect.poll(() => outputOpacities(page), { timeout: 3000 }).toEqual(['1', '1', '1', '1'])
      expect(errors).toEqual([])
    })

    test('a demo taller than the viewport starts once it covers 90% of the viewport', async ({ page }) => {
      const height = await demo(page).evaluate((pre) => pre.getBoundingClientRect().height)
      const viewportHeight = Math.floor(height * 0.399)
      await page.setViewportSize({ width: 1280, height: viewportHeight })
      await scrollDemoTopTo(page, viewportHeight / 2)
      await nextFrames(page)
      expect(await demoAnimationCount(page)).toBe(0)

      for (let top = viewportHeight / 2; top > 0; top--) {
        await page.evaluate(() => window.scrollBy({ top: 1, behavior: 'instant' }))
        await nextFrames(page)
      }

      await expect.poll(() => outputOpacities(page), { timeout: 3000 }).toEqual(['1', '1', '1', '1'])
    })
  })
}
