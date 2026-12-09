import { expect, test } from '@playwright/test'

import { openPage, PAGES } from './pages.ts'

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]

for (const talkPage of PAGES) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${talkPage.name} at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport })

      test('loads without console errors', async ({ page }) => {
        const errors: string[] = []
        page.on('console', (message) => {
          if (message.type() === 'error') errors.push(message.text())
        })
        page.on('pageerror', (error) => errors.push(error.message))

        await openPage(page, talkPage)

        expect(errors).toEqual([])
      })

      test('does not overflow horizontally', async ({ page }) => {
        await openPage(page, talkPage)

        const overflow = await page.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement
          return scrollWidth - clientWidth
        })

        expect(overflow).toBeLessThanOrEqual(0)
      })

      if (!talkPage.wrapsCode) return

      test('code blocks wrap instead of scrolling', async ({ page }) => {
        await openPage(page, talkPage)

        const codeBlocks = page.locator('pre')
        await expect(codeBlocks).not.toHaveCount(0)

        const overflowingBlocks = await codeBlocks.evaluateAll((blocks) =>
          blocks
            .filter((block) => block.scrollWidth > block.clientWidth)
            .map((block) => ({
              title: block.dataset.title,
              language: block.dataset.language,
              overflow: block.scrollWidth - block.clientWidth,
            })),
        )

        expect(overflowingBlocks).toEqual([])
      })
    })
  }
}
