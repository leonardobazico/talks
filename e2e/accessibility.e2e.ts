import type { Page } from '@playwright/test'

import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { PAGES } from './pages'

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const findViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
  return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target.join(' ')) }))
}

test('axe catches a missing alt', async ({ page }) => {
  await page.setContent('<main><img src="x.png"></main>')

  const violations = await findViolations(page)

  expect(violations.map(({ id }) => id)).toContain('image-alt')
})

for (const { name, path } of PAGES) {
  test.describe(name, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path)
    })

    test('has no axe violations', async ({ page }) => {
      expect(await findViolations(page)).toEqual([])
    })

    test('first Tab focuses the skip link', async ({ page }) => {
      await page.keyboard.press('Tab')

      await expect(page.locator('.skip-link')).toBeFocused()
    })

    test('Enter on the skip link moves focus into main', async ({ page }) => {
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')

      await expect(page.locator('main#main')).toBeFocused()
    })
  })
}
