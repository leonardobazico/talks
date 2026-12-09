import { expect, test } from '@playwright/test'

import { expectBannerToFit, pixelCodeFaces } from './banner.ts'
import { openPage, TERMINAL_PAGES } from './pages.ts'
import { FOREGROUND, GREEN } from './terminal-style.ts'

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]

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

    test('uses the loaded Pixel Code bold face without ligatures', async ({ page }) => {
      await openPage(page, talkPage)

      const fonts = await page.locator('.banner-title, .banner-subtitle').evaluateAll((elements) =>
        elements.map((element) => {
          const { fontFamily, fontVariantLigatures } = getComputedStyle(element)
          return { fontFamily, fontVariantLigatures }
        }),
      )

      expect(fonts).toHaveLength(2)
      for (const { fontFamily, fontVariantLigatures } of fonts) {
        expect(fontFamily).toMatch(/^"Pixel Code"/)
        expect(fontVariantLigatures).toBe('none')
      }
      expect(await pixelCodeFaces(page)).toContainEqual({ weight: '700', status: 'loaded' })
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

    for (const viewport of VIEWPORTS.slice(0, 2)) {
      test(`both banner lines still fit when the font fails to load at ${viewport.width}x${viewport.height}`, async ({
        page,
      }) => {
        const blockedFonts: string[] = []
        await page.route('**/*.woff2', (route) => {
          blockedFonts.push(route.request().url())
          return route.abort()
        })
        await page.setViewportSize(viewport)
        await openPage(page, talkPage)

        const faces = await pixelCodeFaces(page)

        expect(blockedFonts).toContainEqual(expect.stringMatching(/PixelCode-Bold-[\w-]+\.woff2$/))
        expect(faces).not.toContainEqual(expect.objectContaining({ status: 'loaded' }))
        await expectBannerToFit(page)
      })
    }

    test('the subtitle doubles in device pixels at 200% zoom', async ({ browser, baseURL }) => {
      const subtitleDevicePixels = async (width: number, height: number, deviceScaleFactor: number) => {
        const context = await browser.newContext({ baseURL, viewport: { width, height }, deviceScaleFactor })
        const page = await context.newPage()
        await openPage(page, talkPage)
        const size = await page
          .locator('.banner-subtitle')
          .evaluate((element) => parseFloat(getComputedStyle(element).fontSize) * devicePixelRatio)
        await context.close()
        return size
      }

      const normal = await subtitleDevicePixels(1920, 1080, 1)
      const zoomed = await subtitleDevicePixels(960, 540, 2)

      expect(zoomed).toBeGreaterThanOrEqual(normal * 2)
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
