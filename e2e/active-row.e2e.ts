import { expect, test } from '@playwright/test'

import { openPage, TERMINAL_PAGES } from './pages.ts'
import {
  distanceToSection,
  expectOnlyActiveRow,
  expectScrollSettledOn,
  expectTitleRowActive,
  sectionHeading,
  sectionRow,
} from './sections.ts'

for (const talkPage of TERMINAL_PAGES) {
  test.describe(`${talkPage.name} active row`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 })
      await openPage(page, talkPage)
    })

    test('the active row follows a scroll before the scroll ends', async ({ page }) => {
      const rowsBeforeScrollEnd = await page.evaluate(
        (id) =>
          new Promise<string[]>((resolve) => {
            const activeRows: string[] = []
            new MutationObserver(() => {
              activeRows.push(document.querySelector('main > [data-active]')?.id ?? 'title')
            }).observe(document.body, { subtree: true, attributeFilter: ['data-active'] })
            const recordUntilScrollEnd = () => resolve([...activeRows])
            addEventListener('scrollend', recordUntilScrollEnd, { capture: true, once: true })
            const top = (document.getElementById(id)?.getBoundingClientRect().top ?? 0) + scrollY
            scrollTo({ top, behavior: 'smooth' })
          }),
        '5-history',
      )

      expect(rowsBeforeScrollEnd).not.toEqual([])
    })

    test('a section scrolled into view is where the next jump starts', async ({ page }) => {
      await sectionRow(page, '9-good-practices').evaluate((section) => section.scrollIntoView())
      await expectOnlyActiveRow(page, '9-good-practices')
      await page.keyboard.press('Space')

      await expect(sectionHeading(page, '10-linking-files-into-home-stow')).toBeFocused()
    })

    test('a wheel scroll after a jump moves where the next jump starts', async ({ page }) => {
      await page.keyboard.press('Space')
      await expect(sectionHeading(page, '1-the-unix-philosophy')).toBeFocused()
      await expectScrollSettledOn(page, '1-the-unix-philosophy')

      await page.mouse.move(100, 100)
      await page.mouse.wheel(0, await distanceToSection(page, '9-good-practices'))
      await expectOnlyActiveRow(page, '9-good-practices')
      await page.keyboard.press('Space')

      await expect(sectionHeading(page, '10-linking-files-into-home-stow')).toBeFocused()
    })

    test('a scroll that interrupts a jump decides the active row and the next jump', async ({ page }) => {
      await page.keyboard.press('Space')
      await expect(sectionHeading(page, '1-the-unix-philosophy')).toBeFocused()

      await sectionRow(page, '9-good-practices').evaluate((section) => section.scrollIntoView({ behavior: 'smooth' }))

      await expectOnlyActiveRow(page, '9-good-practices')
      await page.keyboard.press('Space')
      await expect(sectionHeading(page, '10-linking-files-into-home-stow')).toBeFocused()
    })

    test('a scroll end left over from before a jump does not cancel the jump', async ({ page }) => {
      const activeAfterScrollEnd = await page.evaluate(() => {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
        document.dispatchEvent(new Event('scrollend'))
        return document.querySelector('main > [data-active]')?.id
      })

      expect(activeAfterScrollEnd).toBe('1-the-unix-philosophy')
      await page.keyboard.press('Space')
      await expect(sectionHeading(page, '2-what-a-dotfile-is')).toBeFocused()
    })

    test('a wheel scroll during a jump hands the active row back to the scroll position', async ({ page }) => {
      await page.mouse.move(100, 100)

      await page.keyboard.press('Space')
      await page.mouse.wheel(0, -2000)

      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
      await expectTitleRowActive(page)
    })

    test('the last row is active at the page bottom', async ({ page }) => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

      await expectOnlyActiveRow(page, 'references')
    })

    test('a jump that needs no scroll still lets a later scroll move the active row', async ({ page }) => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await expectOnlyActiveRow(page, 'references')
      await page.keyboard.press('Shift+Space')
      await expectOnlyActiveRow(page, '17-our-own-skills')
      await page.keyboard.press('Space')
      await expectOnlyActiveRow(page, 'references')

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))

      await expectTitleRowActive(page)
    })
  })

  test.describe(`${talkPage.name} active row with reduced motion`, () => {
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
}
