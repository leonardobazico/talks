import { expect, test } from '@playwright/test'

import { PAGES } from './pages'

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]

for (const { name, path, wrapsCode } of PAGES) {
  for (const viewport of VIEWPORTS) {
    test.describe(`${name} at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport })

      test('loads without console errors', async ({ page }) => {
        const errors: string[] = []
        page.on('console', (message) => {
          if (message.type() === 'error') errors.push(message.text())
        })
        page.on('pageerror', (error) => errors.push(error.message))

        await page.goto(path, { waitUntil: 'load' })

        expect(errors).toEqual([])
      })

      test('does not overflow horizontally', async ({ page }) => {
        await page.goto(path)

        const overflow = await page.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement
          return scrollWidth - clientWidth
        })

        expect(overflow).toBeLessThanOrEqual(0)
      })

      if (!wrapsCode) return

      test('code blocks wrap instead of scrolling', async ({ page }) => {
        await page.goto(path)

        const overflowingBlocks = await page
          .locator('pre')
          .evaluateAll((blocks) => blocks.filter((block) => block.scrollWidth > block.clientWidth).length)

        expect(overflowingBlocks).toBe(0)
      })
    })
  }
}
