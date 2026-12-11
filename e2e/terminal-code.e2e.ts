import { expect, test } from '@playwright/test'

import { openPage, TERMINAL_PAGES } from './pages.ts'
import { BLUE, FOREGROUND, GRAY, GREEN, styleOf, YELLOW } from './terminal-style.ts'

for (const talkPage of TERMINAL_PAGES) {
  test.describe(`${talkPage.name} bat code blocks`, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, talkPage)
    })

    test('code blocks show a bat header with the title or the language', async ({ page }) => {
      const caption = page.locator('figure.code-block figcaption', { hasText: /^~\/\.gitconfig$/ })
      const consoleBlock = page.locator('pre[data-language="console"]')

      await expect(caption).toHaveCount(1)
      expect((await styleOf(caption, '::before')).content).toMatch(/^"File: "/)
      expect((await styleOf(consoleBlock, '::before')).content).toMatch(/^"console"/)
    })

    test('console lines show prompt, command, and output colors', async ({ page }) => {
      const consoleBlock = page.locator('pre[data-language="console"]')

      expect((await styleOf(consoleBlock.locator('.console-prompt'))).color).toBe(GREEN)
      expect(await styleOf(consoleBlock.locator('.console-command'))).toMatchObject({
        color: FOREGROUND,
        fontWeight: '700',
      })
      expect((await styleOf(consoleBlock.locator('.console-output').first())).color).toBe(GRAY)
    })

    test('ini lines show section, key, equals, and value colors', async ({ page }) => {
      const gitconfig = page.locator('pre[data-title="~/.gitconfig"]')

      expect(await styleOf(gitconfig.locator('.ini-section', { hasText: '[user]' }))).toMatchObject({
        color: YELLOW,
        fontWeight: '700',
      })
      expect((await styleOf(gitconfig.locator('.ini-key', { hasText: 'name' }))).color).toBe(BLUE)
      expect((await styleOf(gitconfig.locator('.ini-equals').first())).color).toBe(GRAY)
      expect((await styleOf(gitconfig.locator('.ini-value', { hasText: 'Your Name' }))).color).toBe(GREEN)
    })

    test('copying a code block yields the source without line numbers', async ({ page }) => {
      const copied = await page.locator('pre[data-language="console"]').evaluate((pre) => {
        const range = document.createRange()
        range.selectNodeContents(pre)
        const selection = getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
        return selection?.toString()
      })

      expect(copied?.trimEnd()).toBe(['$ zsh -l', '.zshenv', '.zprofile', '.zshrc', '.zlogin'].join('\n'))
    })

    test('a long code line wraps with an empty gutter on its continuation rows', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      const layouts = await page.locator('pre .line').evaluateAll((lines) =>
        lines.map((line) => {
          const range = document.createRange()
          range.selectNodeContents(line)
          const rects = [...range.getClientRects()]
          const rowTops = [...new Set(rects.map(({ top }) => Math.round(top)))]
          const rowLefts = rowTops.map((top) =>
            Math.min(...rects.filter((rect) => Math.round(rect.top) === top).map(({ left }) => left)),
          )
          const gutterRight = line.getBoundingClientRect().left + parseFloat(getComputedStyle(line, '::before').width)
          return { rowLefts, gutterRight }
        }),
      )
      const wrappedLayouts = layouts.filter(({ rowLefts }) => rowLefts.length > 1)

      expect(wrappedLayouts).not.toHaveLength(0)
      for (const { rowLefts, gutterRight } of wrappedLayouts) {
        const [firstRowLeft = 0, ...continuationLefts] = rowLefts
        expect(firstRowLeft).toBeGreaterThan(gutterRight)
        for (const left of continuationLefts) expect(left).toBeGreaterThan(firstRowLeft)
      }
    })

    test('code blocks that do not scroll leave the tab order, scrolling ones stay named regions', async ({ page }) => {
      const blocks = await page.locator('pre').evaluateAll((pres) =>
        pres.map((pre) => ({
          language: pre.dataset.language,
          scrolls: pre.scrollWidth > pre.clientWidth || pre.scrollHeight > pre.clientHeight,
          tabindex: pre.getAttribute('tabindex'),
          role: pre.getAttribute('role'),
          label: pre.getAttribute('aria-label'),
        })),
      )

      expect(blocks).not.toHaveLength(0)
      for (const block of blocks) {
        if (block.scrolls) expect(block).toMatchObject({ tabindex: '0', role: 'region', label: expect.any(String) })
        if (!block.scrolls) expect(block.tabindex).toBeNull()
      }
    })

    test('a block without a language or title has line numbers and no header', async ({ page }) => {
      const plain = page.locator('#plain-block')
      await page.locator('[id="5-history"]').evaluate((section) => {
        const pre = document.createElement('pre')
        pre.id = 'plain-block'
        pre.innerHTML = '<code><span class="line">plain</span></code>'
        section.append(pre)
      })

      expect((await styleOf(plain, '::before')).content).toBe('none')
      expect((await styleOf(plain.locator('.line'), '::before')).content).toMatch(/^counter\(line\)/)
    })

    test('a code block that scrolls stays a focusable named region', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.addInitScript(() => {
        const sheet = new CSSStyleSheet()
        sheet.replaceSync(
          'pre[data-title="~/.gitconfig"] { white-space: pre !important; overflow-wrap: normal !important; }',
        )
        document.adoptedStyleSheets = [sheet]
      })
      await openPage(page, talkPage)

      const scrolling = page.locator('pre[data-title="~/.gitconfig"]')
      expect(await scrolling.evaluate((pre) => pre.scrollWidth > pre.clientWidth)).toBe(true)
      await expect(scrolling).toHaveAttribute('tabindex', '0')
      await expect(scrolling).toHaveAttribute('role', 'region')
      await expect(scrolling).toHaveAttribute('aria-label', '~/.gitconfig')
    })
  })
}
