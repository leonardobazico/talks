import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { openPage, TERMINAL_PAGES } from './pages'
import { FOREGROUND, GREEN } from './terminal-style'

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]

const measureBanner = (page: Page) =>
  page.evaluate(() => {
    const box = (selector: string) => {
      const element = document.querySelector<HTMLElement>(selector)
      if (!element) throw new Error(`missing ${selector}`)
      const { left, right, height } = element.getBoundingClientRect()
      return { left, right, height, lineHeight: parseFloat(getComputedStyle(element).lineHeight) }
    }
    const { scrollWidth, clientWidth } = document.documentElement
    return {
      column: box('header.title-row > .prompt-line'),
      title: box('.banner-title'),
      subtitle: box('.banner-subtitle'),
      overflow: scrollWidth - clientWidth,
    }
  })

const expectBannerToFit = async (page: Page) => {
  const { column, title, subtitle, overflow } = await measureBanner(page)

  for (const line of [title, subtitle]) {
    expect(line.height).toBeLessThan(line.lineHeight * 1.5)
    expect(line.left).toBeGreaterThanOrEqual(column.left)
    expect(line.right).toBeLessThanOrEqual(column.right)
  }
  expect(Math.abs(subtitle.right - title.right)).toBeLessThanOrEqual(2)
  expect(overflow).toBeLessThanOrEqual(0)
}

for (const talkPage of TERMINAL_PAGES) {
  test.describe(`${talkPage.name} title banner`, () => {
    test('splits the title into banner and subtitle and keeps the accessible name', async ({ page }) => {
      await openPage(page, talkPage)
      const title = page.locator('header.title-row > h1')

      await expect(title).toHaveAccessibleName('Dotfiles: your setup as code')
      await expect(title.locator('.banner-title')).toHaveText('Dotfiles')
      await expect(title.locator('.banner-subtitle')).toHaveText('your setup as code')
      await expect(title.locator('.banner-separator')).toHaveJSProperty('textContent', ': ')
      expect((await title.locator('.banner-separator').boundingBox())?.width).toBe(0)
    })

    test('uses the Pixel Code font without ligatures', async ({ page }) => {
      await openPage(page, talkPage)

      const fonts = await page
        .locator('.banner-title, .banner-subtitle')
        .evaluateAll((elements) => elements.map((element) => getComputedStyle(element)))
      const loaded = await page.evaluate(async () => {
        await document.fonts.ready
        return document.fonts.check('bold 16px "Pixel Code"')
      })

      expect(fonts).toHaveLength(2)
      for (const { fontFamily, fontVariantLigatures } of fonts) {
        expect(fontFamily).toMatch(/^"Pixel Code"/)
        expect(fontVariantLigatures).toBe('none')
      }
      expect(loaded).toBe(true)
    })

    test('colors the banner green and lowercase, and the subtitle in the foreground', async ({ page }) => {
      await openPage(page, talkPage)

      const colorOf = (selector: string) =>
        page.locator(selector).evaluate((element) => {
          const { color, textTransform } = getComputedStyle(element)
          return { color, textTransform }
        })

      expect(await colorOf('.banner-title')).toEqual({ color: GREEN, textTransform: 'lowercase' })
      expect((await colorOf('.banner-subtitle')).color).toBe(FOREGROUND)
    })

    for (const viewport of VIEWPORTS) {
      test(`both banner lines fit the reading column at ${viewport.width}x${viewport.height}`, async ({ page }) => {
        await page.setViewportSize(viewport)
        await openPage(page, talkPage)
        await page.evaluate(() => document.fonts.ready)

        await expectBannerToFit(page)
      })
    }

    test('both banner lines still fit when the font fails to load', async ({ page }) => {
      await page.route('**/*.woff2', (route) => route.abort())
      await page.setViewportSize({ width: 1280, height: 720 })
      await openPage(page, talkPage)
      await page.evaluate(() => document.fonts.ready)

      await expectBannerToFit(page)
    })

    test('the banner never animates', async ({ page }) => {
      await openPage(page, talkPage)

      const animations = await page
        .locator('header.title-row > h1')
        .evaluate((element) => element.getAnimations({ subtree: true }).length)

      expect(animations).toBe(0)
    })

    test('the intro list is centered and at most 64ch wide', async ({ page }) => {
      await openPage(page, talkPage)

      const { list, row, maxWidth } = await page.evaluate(() => {
        const intro = document.querySelector<HTMLElement>('header.title-row > ul')
        const titleRow = document.querySelector<HTMLElement>('header.title-row')
        if (!intro || !titleRow) throw new Error('missing intro list or title row')
        const probe = document.createElement('span')
        probe.style.inlineSize = '64ch'
        probe.style.display = 'block'
        intro.append(probe)
        const width = probe.getBoundingClientRect().width
        probe.remove()
        return {
          list: intro.getBoundingClientRect(),
          row: titleRow.getBoundingClientRect(),
          maxWidth: width,
        }
      })

      expect(Math.abs(list.left + list.width / 2 - (row.left + row.width / 2))).toBeLessThanOrEqual(2)
      expect(list.width).toBeLessThanOrEqual(maxWidth + 0.5)
    })
  })
}
