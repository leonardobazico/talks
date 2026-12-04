import type { Page } from '@playwright/test'

import { expect } from '@playwright/test'

const SOURCE_TITLE = '<h1>Dotfiles: your setup as code</h1>'

export const openWithTitle = async (page: Page, path: string, title: string) => {
  await page.route(`**${path}`, async (route) => {
    const response = await route.fetch()
    const html = await response.text()
    if (!html.includes(SOURCE_TITLE)) throw new Error(`${path} has no ${SOURCE_TITLE}`)
    await route.fulfill({ response, body: html.replace(SOURCE_TITLE, `<h1>${title}</h1>`) })
  })
  await page.goto(path)
  await page.evaluate(() => document.fonts.ready)
}

export const measureBanner = (page: Page) =>
  page.evaluate(() => {
    const textOf = (selector: string) => {
      const element = document.querySelector(selector)
      if (!element) throw new Error(`missing ${selector}`)
      const range = document.createRange()
      range.selectNodeContents(element)
      const { left, right } = range.getBoundingClientRect()
      const fontSize = parseFloat(getComputedStyle(element).fontSize)
      return { left, right, fontSize, lines: range.getClientRects().length }
    }
    const column = document.querySelector('header.title-row > .prompt-line')?.getBoundingClientRect()
    if (!column) throw new Error('missing title prompt line')
    const { scrollWidth, clientWidth } = document.documentElement
    return {
      column: { left: column.left, right: column.right },
      title: textOf('.banner-title'),
      subtitle: textOf('.banner-subtitle'),
      overflow: scrollWidth - clientWidth,
    }
  })

export const expectBannerToFit = async (page: Page) => {
  const { column, title, subtitle, overflow } = await measureBanner(page)

  for (const line of [title, subtitle]) {
    expect(line.lines).toBe(1)
    expect(line.left).toBeGreaterThanOrEqual(column.left)
    expect(line.right).toBeLessThanOrEqual(column.right)
  }
  expect(Math.abs(subtitle.right - title.right)).toBeLessThanOrEqual(2)
  expect(overflow).toBeLessThanOrEqual(0)
}

export const pixelCodeFaces = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts]
      .filter(({ family }) => family.replaceAll('"', '') === 'Pixel Code')
      .map(({ weight, status }) => ({ weight, status }))
  })
