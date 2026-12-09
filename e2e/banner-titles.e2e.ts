import { expect, test } from '@playwright/test'

import { expectBannerToFit, measureBanner, openWithTitle } from './banner.ts'
import { TERMINAL_PAGES } from './pages.ts'

const LONG_TITLE = 'Dotfiles across every machine you own: keeping laptops, servers, and containers in sync'

for (const talkPage of TERMINAL_PAGES) {
  test.describe(`${talkPage.name} banner for other titles`, () => {
    test('a title without a separator renders a banner and no subtitle', async ({ page }) => {
      await openWithTitle(page, talkPage.path, 'Dotfiles')
      const title = page.locator('header.title-row > h1')

      await expect(title).toHaveAccessibleName('Dotfiles')
      await expect(title.locator('.banner-title')).toHaveText('Dotfiles')
      await expect(title.locator('.banner-subtitle')).toHaveCount(0)
      await expect(title.locator('.banner-separator')).toHaveCount(0)
    })

    test('a much longer title still fits the reading column at 1280x720', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 })
      await openWithTitle(page, talkPage.path, LONG_TITLE)

      await expect(page.locator('header.title-row > h1')).toHaveAccessibleName(LONG_TITLE)
      await expectBannerToFit(page)
    })

    test('a much longer title wraps at readable sizes inside the column at 320x640', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await openWithTitle(page, talkPage.path, LONG_TITLE)

      const { column, title, subtitle, overflow } = await measureBanner(page)

      expect(title.fontSize).toBeGreaterThanOrEqual(24)
      expect(subtitle.fontSize).toBeGreaterThanOrEqual(16)
      for (const line of [title, subtitle]) {
        expect(line.left).toBeGreaterThanOrEqual(column.left)
        expect(line.right).toBeLessThanOrEqual(column.right)
      }
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
}
