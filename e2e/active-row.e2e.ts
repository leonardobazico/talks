import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { openPage, TERMINAL_PAGES } from './pages'

const IDENTITY_SECTION = '7-one-git-identity-per-client'
const SCROLL_MARGIN = 16

const sectionHeading = (page: Page, id: string) => page.locator(`main > section[id="${id}"] > h2`)
const sectionRow = (page: Page, id: string) => page.locator(`main > section[id="${id}"]`)

const expectOnlyActiveRow = async (page: Page, id: string) => {
  await expect(sectionRow(page, id)).toHaveAttribute('data-active')
  await expect(page.locator('main > [data-active]')).toHaveCount(1)
}

const distanceToSection = (page: Page, id: string) =>
  sectionRow(page, id).evaluate((section) => section.getBoundingClientRect().top)

for (const talkPage of TERMINAL_PAGES) {
  test.describe(`${talkPage.name} active row`, () => {
    test('a section scrolled into view is where the next jump starts', async ({ page }) => {
      await openPage(page, talkPage)

      await sectionRow(page, '9-good-practices').evaluate((section) => section.scrollIntoView())
      await expectOnlyActiveRow(page, '9-good-practices')
      await page.keyboard.press('Space')

      await expect(sectionHeading(page, '10-linking-files-into-home-stow')).toBeFocused()
    })

    test('a wheel scroll after a jump moves where the next jump starts', async ({ page }) => {
      await openPage(page, talkPage)
      await page.keyboard.press('Space')
      await expect(sectionHeading(page, '1-the-unix-philosophy')).toBeFocused()
      await expect.poll(() => distanceToSection(page, '1-the-unix-philosophy')).toBeLessThan(SCROLL_MARGIN + 1)

      await page.mouse.move(100, 100)
      await page.mouse.wheel(0, await distanceToSection(page, '9-good-practices'))
      await expectOnlyActiveRow(page, '9-good-practices')
      await page.keyboard.press('Space')

      await expect(sectionHeading(page, '10-linking-files-into-home-stow')).toBeFocused()
    })

    test('the last row is active at the page bottom', async ({ page }) => {
      await openPage(page, talkPage)

      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

      await expectOnlyActiveRow(page, 'references')
    })

    test('from section 17 the next jump reaches the short last row', async ({ page }) => {
      const errors: Error[] = []
      page.on('pageerror', (error) => errors.push(error))
      await openPage(page, talkPage, '#17-our-own-skills')
      await expectOnlyActiveRow(page, '17-our-own-skills')

      await page.keyboard.press('Space')
      await expect(sectionHeading(page, 'references')).toBeFocused()
      await expectOnlyActiveRow(page, 'references')
      await page.keyboard.press('Space')

      await expect(sectionHeading(page, 'references')).toBeFocused()
      expect(errors).toEqual([])
    })

    test('a fragment on load shows its heading and activates its row', async ({ page }) => {
      await openPage(page, talkPage, `#${IDENTITY_SECTION}`)

      await expect(sectionHeading(page, IDENTITY_SECTION)).toBeInViewport({ ratio: 1 })
      await expectOnlyActiveRow(page, IDENTITY_SECTION)
    })

    test('an in-page link shows its heading and activates its row', async ({ page }) => {
      await openPage(page, talkPage)
      await page.locator('main > header.title-row').evaluate((titleRow, id) => {
        const link = document.createElement('a')
        link.href = `#${id}`
        link.textContent = 'jump test'
        titleRow.append(link)
      }, IDENTITY_SECTION)

      await page.getByRole('link', { name: 'jump test' }).click()

      await expect(sectionHeading(page, IDENTITY_SECTION)).toBeInViewport({ ratio: 1 })
      await expectOnlyActiveRow(page, IDENTITY_SECTION)
    })

    test.describe('with reduced motion', () => {
      test.use({ reducedMotion: 'reduce' })

      test('a jump scrolls its heading into view at once', async ({ page }) => {
        await openPage(page, talkPage)
        await page.keyboard.press('Space')
        await page.keyboard.press('Space')

        const headingTop = await distanceToSection(page, '2-what-a-dotfile-is')
        const viewportHeight = await page.evaluate(() => window.innerHeight)

        expect(headingTop).toBeGreaterThanOrEqual(0)
        expect(headingTop).toBeLessThan(viewportHeight / 4)
      })
    })
  })
}
