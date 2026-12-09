import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { openPage, TERMINAL_PAGES } from './pages.ts'
import {
  expectOnlyActiveRow,
  expectScrollSettledOn,
  expectTitleRowActive,
  sectionHeading,
  titleRow,
} from './sections.ts'

const IDENTITY_SECTION = '7-one-git-identity-per-client'

const addLinkTo = async (page: Page, id: string) => {
  await expect(titleRow(page)).toBeVisible()
  await titleRow(page).evaluate((row, target) => {
    const link = document.createElement('a')
    link.href = `#${target}`
    link.textContent = 'jump test'
    row.append(link)
  }, id)
  return page.getByRole('link', { name: 'jump test' })
}

for (const talkPage of TERMINAL_PAGES) {
  test.describe(`${talkPage.name} linked row`, () => {
    test('an extra Space during the jump to the last row lets the jump finish', async ({ page }) => {
      const errors: Error[] = []
      page.on('pageerror', (error) => errors.push(error))
      await page.setViewportSize({ width: 1280, height: 720 })
      await openPage(page, talkPage, '#16-agents-write-once-use-in-any-harness')

      await page.keyboard.press('Space')
      await page.keyboard.press('Space')
      await page.keyboard.press('Space')

      await expect(sectionHeading(page, 'references')).toBeFocused()
      await expectOnlyActiveRow(page, 'references')
      await expect(sectionHeading(page, 'references')).toBeInViewport({ ratio: 1 })
      expect(errors).toEqual([])
    })

    test('an extra Shift+Space during the jump to the title row lets the jump finish', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 })
      await openPage(page, talkPage, '#2-what-a-dotfile-is')
      const title = page.locator('main > header.title-row > h1')

      await page.keyboard.press('Shift+Space')
      await page.keyboard.press('Shift+Space')
      await page.keyboard.press('Shift+Space')

      await expect(title).toBeFocused()
      await expectTitleRowActive(page)
      await expect(title).toBeInViewport({ ratio: 1 })
    })

    test('a fragment on load shows its heading and activates its row', async ({ page }) => {
      await openPage(page, talkPage, `#${IDENTITY_SECTION}`)

      await expect(sectionHeading(page, IDENTITY_SECTION)).toBeInViewport({ ratio: 1 })
      await expectOnlyActiveRow(page, IDENTITY_SECTION)
    })

    test('a scroll after loading with a fragment moves the active row', async ({ page }) => {
      await openPage(page, talkPage, `#${IDENTITY_SECTION}`)
      await expectOnlyActiveRow(page, IDENTITY_SECTION)

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))

      await expectTitleRowActive(page)
    })

    test('a malformed fragment is ignored and Space still jumps', async ({ page }) => {
      const errors: Error[] = []
      page.on('pageerror', (error) => errors.push(error))
      await openPage(page, talkPage, '#%E0%A4%A')

      await page.keyboard.press('Space')

      await expect(sectionHeading(page, '1-the-unix-philosophy')).toBeFocused()
      expect(errors).toEqual([])
    })

    test('an in-page link shows its heading and activates its row', async ({ page }) => {
      await openPage(page, talkPage)
      const link = await addLinkTo(page, IDENTITY_SECTION)

      await link.click()

      await expect(sectionHeading(page, IDENTITY_SECTION)).toBeInViewport({ ratio: 1 })
      await expectOnlyActiveRow(page, IDENTITY_SECTION)
    })

    test('a keyboard-activated in-page link moves focus to the section heading', async ({ page }) => {
      await openPage(page, talkPage)
      const link = await addLinkTo(page, IDENTITY_SECTION)
      await link.focus()

      await page.keyboard.press('Enter')

      await expect(sectionHeading(page, IDENTITY_SECTION)).toBeFocused()
      await expect(sectionHeading(page, IDENTITY_SECTION)).toBeInViewport({ ratio: 1 })
      await expectOnlyActiveRow(page, IDENTITY_SECTION)
    })

    test('a link to the section already in place still lets a later scroll move the active row', async ({ page }) => {
      await openPage(page, talkPage)
      const link = await addLinkTo(page, IDENTITY_SECTION)
      await link.click()
      await expectScrollSettledOn(page, IDENTITY_SECTION)

      await link.dispatchEvent('click')
      await expectOnlyActiveRow(page, IDENTITY_SECTION)
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))

      await expectTitleRowActive(page)
    })

    test('a modified click on an in-page link leaves the active row alone', async ({ page }) => {
      await openPage(page, talkPage)
      const link = await addLinkTo(page, IDENTITY_SECTION)

      await link.click({ modifiers: ['ControlOrMeta'] })
      await link.click({ modifiers: ['Shift'] })

      await expectTitleRowActive(page)
    })
  })
}
