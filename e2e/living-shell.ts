import type { Page } from '@playwright/test'

import { expect } from '@playwright/test'

import { sectionRow } from './sections.ts'

export const DEMO_SECTION = '4-startup-files-on-macos'
export const DEMO_SOURCE = '$ zsh -l\n.zshenv\n.zprofile\n.zshrc\n.zlogin'

export const demo = (page: Page) => sectionRow(page, DEMO_SECTION).locator('pre[data-language="console"]')

export const outputOpacities = (page: Page) =>
  demo(page)
    .locator('.console-output')
    .evaluateAll((lines) => lines.map((line) => getComputedStyle(line).opacity))

export const demoAnimationCount = (page: Page) =>
  demo(page).evaluate((pre) => pre.getAnimations({ subtree: true }).length)

export const scrollDemoIntoView = (page: Page) =>
  demo(page).evaluate((pre) => pre.scrollIntoView({ block: 'center', behavior: 'instant' }))

export const scrollDemoTopTo = (page: Page, top: number) =>
  demo(page).evaluate(
    (pre, top) => window.scrollBy({ top: pre.getBoundingClientRect().top - top, behavior: 'instant' }),
    top,
  )

export const nextFrames = (page: Page) =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))

export const recordDemoPlayback = (page: Page) =>
  demo(page).evaluate(
    (pre) =>
      new Promise<{ elapsed: number; heights: number[]; texts: string[]; commandWidths: number[] }>((resolve) => {
        const heights = new Set<number>()
        const texts = new Set<string>()
        const commandWidths = new Set<number>()
        const start = performance.now()
        const sample = () => {
          const elapsed = performance.now() - start
          heights.add(pre.getBoundingClientRect().height)
          texts.add(pre.textContent)
          commandWidths.add(pre.querySelector('.console-command')?.getBoundingClientRect().width ?? 0)
          const hasFinished = elapsed > 300 && pre.getAnimations({ subtree: true }).length === 0
          if (!hasFinished && elapsed < 3000) return requestAnimationFrame(sample)
          resolve({ elapsed, heights: [...heights], texts: [...texts], commandWidths: [...commandWidths] })
        }
        pre.scrollIntoView({ block: 'center', behavior: 'instant' })
        requestAnimationFrame(sample)
      }),
  )

export const guidePlacement = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector('main')
    const guide = document.querySelector('.cursor-guide')?.getBoundingClientRect()
    const promptLine = document.querySelector('main > [data-active] > :is(.prompt-line, h2)')
    const prompt = promptLine?.querySelector('.prompt')?.getBoundingClientRect()
    if (!main || !guide || !promptLine || !prompt) throw new Error('cursor guide, active prompt, or main is missing')
    const probe = document.createElement('span')
    probe.style.cssText = 'position: absolute; inline-size: 2ch'
    main.append(probe)
    const twoCh = probe.getBoundingClientRect().width
    probe.remove()
    const column = promptLine.getBoundingClientRect()
    return {
      centerOffset: Math.abs((guide.top + guide.bottom) / 2 - (prompt.top + prompt.bottom) / 2),
      bleeds: [column.left - guide.left, guide.right - column.right],
      twoCh,
    }
  })

export const expectGuideOnActivePrompt = async (page: Page) => {
  await expect.poll(async () => (await guidePlacement(page)).centerOffset).toBeLessThanOrEqual(4)
  const { bleeds, twoCh } = await guidePlacement(page)
  for (const bleed of bleeds) {
    expect(bleed).toBeGreaterThanOrEqual(0)
    expect(bleed).toBeLessThanOrEqual(twoCh)
  }
}
