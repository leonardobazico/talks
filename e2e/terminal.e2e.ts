import type { Locator } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { openPage, TERMINAL_PAGES } from './pages.ts'
import { BLUE, CYAN, GREEN, MARKER, RED, styleOf } from './terminal-style.ts'

const WIDE_VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]
const ALL_VIEWPORTS = [{ width: 320, height: 640 }, ...WIDE_VIEWPORTS]

const LONGEST_SLUG = '14-the-same-idea-for-coding-agents-opencode'

const isOneLineHigh = (locator: Locator) =>
  locator.evaluate((element) => {
    const lineHeight = parseFloat(getComputedStyle(element).lineHeight)
    return element.getBoundingClientRect().height < lineHeight * 1.5
  })

for (const talkPage of TERMINAL_PAGES) {
  test.describe(`${talkPage.name} terminal`, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, talkPage)
    })

    test('the title row holds a hidden prompt line above the h1, and the intro', async ({ page }) => {
      const title = page.getByRole('heading', { level: 1 })
      const promptLine = page.locator('header.title-row > .prompt-line')
      const afterPromptLine = page.locator('header.title-row > .prompt-line + *')

      await expect(promptLine).toHaveText('➜  dotfiles git:(main)')
      await expect(promptLine).toHaveAttribute('aria-hidden', 'true')
      expect(await isOneLineHigh(promptLine)).toBe(true)
      await expect(title).toHaveCount(1)
      await expect(afterPromptLine).toHaveRole('heading')
      await expect(afterPromptLine).toHaveAccessibleName('Dotfiles: your setup as code')
      await expect(title.locator('.prompt')).toHaveCount(0)
      await expect(page.locator('header.title-row')).toContainText('If your laptop died today')
    })

    test('a section heading shows only its prompt and keeps its title for assistive technology', async ({ page }) => {
      const heading = page.locator('[id="4-startup-files-on-macos"] > h2')

      await expect(
        page.getByRole('heading', { level: 2, name: '4. Startup files on macOS', exact: true }),
      ).toBeVisible()
      await expect(heading.locator('.prompt')).toHaveText('➜  dotfiles git:(4-startup-files-on-macos)')
      const hiddenTitle = heading.locator('.visually-hidden')
      await expect(hiddenTitle).toHaveText('4. Startup files on macOS')
      expect(await hiddenTitle.boundingBox()).toMatchObject({ width: 1, height: 1 })
      expect(await hiddenTitle.evaluate((element) => getComputedStyle(element).clipPath)).toBe('inset(50%)')
      expect(await page.locator('body').textContent()).not.toContain('✗')
    })

    test('prompt segments use the robbyrussell colors', async ({ page }) => {
      const prompt = page.locator('[id="4-startup-files-on-macos"] > h2 .prompt')

      expect(await styleOf(prompt.locator('.prompt-arrow'))).toMatchObject({ color: GREEN, fontWeight: '700' })
      expect((await styleOf(prompt.locator('.prompt-dir'))).color).toBe(CYAN)
      expect((await styleOf(prompt.locator('.prompt-git').first())).color).toBe(BLUE)
      expect((await styleOf(prompt.locator('.prompt-branch'))).color).toBe(RED)
    })

    for (const viewport of ALL_VIEWPORTS) {
      test(`every prompt is large bold text at ${viewport.width}x${viewport.height}`, async ({ page }) => {
        await page.setViewportSize(viewport)

        const prompts = await page.locator('.prompt').evaluateAll((elements) =>
          elements.map((element) => {
            const { fontWeight, fontSize } = getComputedStyle(element)
            return { fontWeight, fontSize }
          }),
        )

        expect(prompts).not.toHaveLength(0)
        for (const { fontWeight, fontSize } of prompts) {
          expect(fontWeight).toBe('700')
          expect(parseFloat(fontSize)).toBeGreaterThanOrEqual(18.66)
        }
      })
    }

    for (const viewport of WIDE_VIEWPORTS) {
      test(`every prompt line is one line high at ${viewport.width}x${viewport.height}`, async ({ page }) => {
        await page.setViewportSize(viewport)

        await expect(page.locator(`[id="${LONGEST_SLUG}"] > h2 .prompt-branch`)).toHaveText(LONGEST_SLUG)
        const wrappedPromptLines = await page
          .locator('section[id] > h2, header.title-row > .prompt-line')
          .evaluateAll((lines) =>
            lines
              .filter(
                (line) => line.getBoundingClientRect().height >= parseFloat(getComputedStyle(line).lineHeight) * 1.5,
              )
              .map((line) => line.textContent),
          )
        expect(wrappedPromptLines).toEqual([])
      })
    }

    test('list labels are bold and a gotcha is a red arrow callout', async ({ page }) => {
      const section = page.locator('[id="7-one-git-identity-per-client"]')
      const gotcha = section.locator('li', { hasText: 'Gotcha:' })

      expect((await styleOf(section.locator('.label', { hasText: 'Problem:' }))).fontWeight).toBe('700')
      await expect(gotcha).toHaveClass(/\bcallout-error\b/)
      const marker = await styleOf(gotcha, '::before')
      expect(marker.content).toContain('➜')
      expect(marker.color).toBe(RED)
      expect((await styleOf(gotcha.locator('.label'))).color).toBe(RED)
    })

    test('unordered items get square markers and ordered items keep numbers', async ({ page }) => {
      const section = page.locator('[id="7-one-git-identity-per-client"]')

      const square = await styleOf(section.locator('ul > li', { hasText: 'Onboarding a client' }), '::before')
      expect(square.backgroundColor).toBe(MARKER)
      expect(square.width).toBe(square.height)
      const numbered = section.locator('ol > li').first()
      expect((await styleOf(numbered)).listStyleType).toBe('decimal')
      expect((await styleOf(numbered, '::before')).content).toBe('none')
    })

    test('nested unordered items get outlined square markers', async ({ page }) => {
      const nested = page.locator('[id="4-startup-files-on-macos"] ul ul > li').first()

      const marker = await styleOf(nested, '::before')
      expect(marker.backgroundColor).toBe('rgba(0, 0, 0, 0)')
      expect(marker.boxShadow).toContain(MARKER)
      expect(marker.boxShadow).toContain('inset')
      expect(marker.width).toBe(marker.height)
    })

    test('styled lists keep their list role', async ({ page }) => {
      const section = page.locator('[id="7-one-git-identity-per-client"]')

      await expect(section.locator('ul').first()).toHaveAttribute('role', 'list')
      await expect(section.locator('ol')).toHaveAttribute('role', 'list')
    })

    test('a callout in an ordered list drops its number and clears its arrow', async ({ page }) => {
      const callout = page.locator('[id="7-one-git-identity-per-client"] ol > li').first()
      await callout.evaluate((item) => {
        item.classList.add('callout-error')
        const label = document.createElement('span')
        label.className = 'label'
        label.textContent = 'Gotcha:'
        item.prepend(label, ' ')
      })

      const layout = await callout.evaluate((item) => {
        const arrow = getComputedStyle(item, '::before')
        const labelLeft = item.querySelector('.label')?.getBoundingClientRect().left ?? 0
        const arrowRight = item.getBoundingClientRect().left + parseFloat(arrow.left) + parseFloat(arrow.width)
        return { listStyleType: getComputedStyle(item).listStyleType, arrowRight, labelLeft }
      })
      expect(layout.listStyleType).toBe('none')
      expect(layout.arrowRight).toBeLessThanOrEqual(layout.labelLeft)
    })

    test('a label with a parenthesized abbreviation is bold', async ({ page }) => {
      const label = page.locator('[id="3-command-line-tools-zsh-vs-bash-vs-fish"] span.label', {
        hasText: 'Portable Operating System Interface (POSIX):',
      })

      expect((await styleOf(label)).fontWeight).toBe('700')
    })

    test('inline code and the divider use the terminal palette', async ({ page }) => {
      const inlineCode = page.locator('header.title-row code').first()
      const divider = page.locator('header.title-row hr')

      expect(await styleOf(inlineCode)).toMatchObject({
        color: 'rgb(1, 22, 39)',
        backgroundColor: 'rgb(242, 242, 242)',
      })
      const rule = await divider.evaluate((element) => {
        const { borderTopStyle } = getComputedStyle(element)
        const box = element.getBoundingClientRect()
        const column = element.parentElement?.getBoundingClientRect()
        return { borderTopStyle, box, column }
      })
      expect(rule.borderTopStyle).toBe('dashed')
      expect(rule.box.width).toBeLessThan(rule.column?.width ?? 0)
      const ruleCenter = rule.box.x + rule.box.width / 2
      const columnCenter = (rule.column?.x ?? 0) + (rule.column?.width ?? 0) / 2
      expect(Math.abs(ruleCenter - columnCenter)).toBeLessThanOrEqual(1)
    })
  })
}
