import type { Locator, Page } from '@playwright/test'

import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { openPage, PAGES } from './pages.ts'

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const findViolations = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
  return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target.join(' ')) }))
}

const isVisibleInViewport = async (page: Page, locator: Locator) => {
  const box = await locator.boundingBox()
  const viewport = page.viewportSize()
  if (!box || !viewport) return false
  const isLargerThanAPixel = box.width > 1 && box.height > 1
  const isInsideViewport =
    box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height
  return isLargerThanAPixel && isInsideViewport
}

test('axe catches a missing alt', async ({ page }) => {
  await page.setContent('<main><img src="x.png"></main>')

  const violations = await findViolations(page)

  expect(violations.map(({ id }) => id)).toContain('image-alt')
})

test('a heading fading in at the bottom edge has no axe violations', async ({ page }) => {
  const examplePage = PAGES.find(({ name }) => name === 'example')
  if (!examplePage) throw new Error('PAGES has no example page')
  await openPage(page, examplePage)
  await page
    .locator('[data-reveal] > h3')
    .first()
    .evaluate((heading) => {
      const top = heading.getBoundingClientRect().top + window.scrollY
      window.scrollTo(0, top - window.innerHeight + 10)
    })

  expect(await findViolations(page)).toEqual([])
})

for (const talkPage of PAGES) {
  test.describe(talkPage.name, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, talkPage)
    })

    test('has no axe violations', async ({ page }) => {
      expect(await findViolations(page)).toEqual([])
    })

    test('first Tab focuses and shows the skip link', async ({ page }) => {
      await page.keyboard.press('Tab')

      const skipLink = page.locator('.skip-link')
      await expect(skipLink).toBeFocused()
      expect(await isVisibleInViewport(page, skipLink), 'skip link is visible inside the viewport').toBe(true)
    })

    test('Enter on the skip link moves focus into main', async ({ page }) => {
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')

      await expect(page.locator('main#main')).toBeFocused()
    })
  })
}
