import type { Page } from '@playwright/test'

import { expect } from '@playwright/test'

export const sectionHeading = (page: Page, id: string) => page.locator(`main > section[id="${id}"] > h2`)
export const sectionRow = (page: Page, id: string) => page.locator(`main > section[id="${id}"]`)
export const titleRow = (page: Page) => page.locator('main > header.title-row')

export const expectOnlyActiveRow = async (page: Page, id: string) => {
  await expect(sectionRow(page, id)).toHaveAttribute('data-active')
  await expect(page.locator('main > [data-active]')).toHaveCount(1)
}

export const expectTitleRowActive = async (page: Page) => {
  await expect(titleRow(page)).toHaveAttribute('data-active')
  await expect(page.locator('main > [data-active]')).toHaveCount(1)
}

export const distanceToSection = (page: Page, id: string) =>
  sectionRow(page, id).evaluate((section) => section.getBoundingClientRect().top)

export const scrollMarginOf = (page: Page, id: string) =>
  sectionRow(page, id).evaluate((section) => parseFloat(getComputedStyle(section).scrollMarginBlockStart))

export const expectScrollSettledOn = async (page: Page, id: string) => {
  const margin = await scrollMarginOf(page, id)
  await expect.poll(() => distanceToSection(page, id)).toBeLessThan(margin + 1)
}
