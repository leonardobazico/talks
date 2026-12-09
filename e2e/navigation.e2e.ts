import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { openPage, TERMINAL_PAGES } from './pages.ts'
import { expectOnlyActiveRow, sectionHeading, sectionRow } from './sections.ts'

const titleHeading = (page: Page) => page.locator('main > header.title-row > h1')
const focusedTag = (page: Page) => page.evaluate(() => document.activeElement?.tagName)

const expectActiveSection = async (page: Page, id: string) => {
  await expect(sectionHeading(page, id)).toBeFocused()
  await expectOnlyActiveRow(page, id)
}

for (const talkPage of TERMINAL_PAGES) {
  test.describe(`${talkPage.name} section keys`, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, talkPage)
    })

    test('the title row is the only active row on load', async ({ page }) => {
      await expect(page.locator('main > header.title-row')).toHaveAttribute('data-active')
      await expect(page.locator('main > [data-active]')).toHaveCount(1)
    })

    test('Space and Shift+Space move focus between section headings', async ({ page }) => {
      await page.keyboard.press('Space')
      await expectActiveSection(page, '1-the-unix-philosophy')
      await page.keyboard.press('Space')
      await expectActiveSection(page, '2-what-a-dotfile-is')

      await page.keyboard.press('Shift+Space')
      await expectActiveSection(page, '1-the-unix-philosophy')
      await page.keyboard.press('Shift+Space')
      await expect(titleHeading(page)).toBeFocused()
      await expect(page.locator('main > header.title-row')).toHaveAttribute('data-active')
    })

    test('section headings take focus without entering the Tab order', async ({ page }) => {
      await expect(titleHeading(page)).toHaveAttribute('tabindex', '-1')
      const headingTabIndexes = await page
        .locator('main > section[id] > h2')
        .evaluateAll((headings) => [...new Set(headings.map((heading) => heading.getAttribute('tabindex')))])
      expect(headingTabIndexes).toEqual(['-1'])
    })

    test('arrow keys, j, and k are left to the browser', async ({ page }) => {
      for (const key of ['ArrowDown', 'j', 'k', 'ArrowUp']) {
        await page.keyboard.press(key)
        expect(await focusedTag(page)).toBe('BODY')
      }
    })

    test('three presses during a smooth scroll advance three sections', async ({ page }) => {
      await page.keyboard.press('Space')
      await page.keyboard.press('Space')
      await page.keyboard.press('Space')

      await expectActiveSection(page, '3-command-line-tools-zsh-vs-bash-vs-fish')
    })

    test('Tab after a jump reaches the next link in the section', async ({ page }) => {
      await page.keyboard.press('Space')
      await page.keyboard.press('Space')
      await expectActiveSection(page, '2-what-a-dotfile-is')

      await page.keyboard.press('Tab')

      await expect(page.getByRole('link', { name: 'Origin', exact: true })).toBeFocused()
    })

    test('Shift+Space on the h1 keeps focus there without errors', async ({ page }) => {
      const errors: Error[] = []
      page.on('pageerror', (error) => errors.push(error))
      await page.keyboard.press('Space')
      await page.keyboard.press('Shift+Space')
      await expect(titleHeading(page)).toBeFocused()

      await page.keyboard.press('Shift+Space')

      await expect(titleHeading(page)).toBeFocused()
      expect(errors).toEqual([])
    })

    test('Space on a focused link scrolls the page and keeps focus on the link', async ({ page }) => {
      const link = page.getByRole('link', { name: 'Origin', exact: true })
      await link.focus()
      const scrollBefore = await page.evaluate(() => window.scrollY)

      await page.keyboard.press('Space')

      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore)
      await expect(link).toBeFocused()
    })

    test('Space with Alt, Control, or Meta does not move focus', async ({ page }) => {
      for (const key of ['Alt+Space', 'Control+Space', 'Meta+Space']) {
        await page.keyboard.press(key)
        expect(await focusedTag(page)).toBe('BODY')
      }
      await expect(page.locator('main > header.title-row')).toHaveAttribute('data-active')
    })

    test('Space inside a scrollable region scrolls the region, even from a focused child', async ({ page }) => {
      const region = page.getByRole('region', { name: 'scroll test' })
      const child = region.locator('p')
      await sectionRow(page, '2-what-a-dotfile-is').evaluate((section) => {
        const scroller = document.createElement('div')
        scroller.setAttribute('role', 'region')
        scroller.setAttribute('aria-label', 'scroll test')
        scroller.tabIndex = 0
        scroller.style.cssText = 'height: 100px; overflow: auto'
        scroller.innerHTML = '<p tabindex="-1" style="height: 1000px">tall content</p>'
        section.append(scroller)
      })
      await child.focus()

      await page.keyboard.press('Space')

      await expect.poll(() => region.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
      await expect(child).toBeFocused()
    })

    test('Space on a focused button activates it and keeps focus there', async ({ page }) => {
      const button = page.getByRole('button', { name: 'press test' })
      await sectionRow(page, '2-what-a-dotfile-is').evaluate((section) => {
        const pressTest = document.createElement('button')
        pressTest.textContent = 'press test'
        pressTest.addEventListener('click', () => pressTest.setAttribute('data-pressed', ''))
        section.append(pressTest)
      })
      await button.focus()

      await page.keyboard.press('Space')

      await expect(button).toHaveAttribute('data-pressed')
      await expect(button).toBeFocused()
    })
  })
}
