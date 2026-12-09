import { expect, test } from '@playwright/test'

import {
  bobOverrun,
  bobStatesIn,
  BLOCKS,
  entranceAnimationCount,
  hiddenScenePartCount,
  recordBuildTimes,
} from './blocks.ts'
import { nextFrames } from './living-shell.ts'
import { openPage } from './pages.ts'
import { titleRow } from './sections.ts'

test.describe('blocks motion', () => {
  test.use({ viewport: { width: 1920, height: 1080 } })

  test('loose cubes bob for at most 5 s after their build and pause off-screen', async ({ page }) => {
    await recordBuildTimes(page)
    await openPage(page, BLOCKS)

    for (const scene of ['palette', 'house']) {
      await expect(titleRow(page).locator(`svg[data-scene="${scene}"]`)).toHaveAttribute('data-built')
    }
    const overruns = await bobOverrun(page)
    expect(overruns.map(({ scene }) => scene)).toEqual(expect.arrayContaining(['palette', 'house']))
    for (const { overrun } of overruns) expect(overrun).toBeLessThanOrEqual(0)

    await page.evaluate(() => window.scrollBy({ top: innerHeight * 2, behavior: 'instant' }))

    await expect.poll(async () => [...new Set(await bobStatesIn(page, 'main > header.title-row'))]).toEqual(['paused'])

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))

    await expect.poll(async () => [...new Set(await bobStatesIn(page, 'main > header.title-row'))]).toEqual(['running'])
    expect(await entranceAnimationCount(page, 'main > header.title-row')).toBe(0)
  })
})

test.describe('blocks switching to reduced motion', () => {
  test.use({ viewport: { width: 1920, height: 1080 } })

  test('finishes every scene mid-build', async ({ page }) => {
    await openPage(page, BLOCKS)
    await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(0)

    await page.emulateMedia({ reducedMotion: 'reduce' })

    await expect(page.locator('main svg[data-scene]:not([data-built])')).toHaveCount(0)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    expect(await hiddenScenePartCount(page)).toBe(0)
  })
})

test.describe('blocks with reduced motion', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' })

  test('scenes are finished at once and nothing animates', async ({ page }) => {
    await openPage(page, BLOCKS)

    for (const row of await page.locator('main > header.title-row, main > section[id]').all()) {
      await row.evaluate((element) => element.scrollIntoView({ behavior: 'instant' }))
    }
    const scenes = page.locator('main svg[data-scene]')
    await expect(scenes).not.toHaveCount(0)
    await expect(page.locator('main svg[data-scene]:not([data-built])')).toHaveCount(0)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    expect(await hiddenScenePartCount(page)).toBe(0)
  })
})

test.describe('blocks opened below 1100px', () => {
  test.use({ viewport: { width: 1024, height: 768 } })

  test('keeps the hidden scenes unbuilt until the gutters show', async ({ page }) => {
    await openPage(page, BLOCKS)
    const palette = titleRow(page).locator('svg[data-scene="palette"]')
    await nextFrames(page)
    expect(await entranceAnimationCount(page, 'main > header.title-row')).toBe(0)
    await expect(palette).not.toHaveAttribute('data-built')

    await page.setViewportSize({ width: 1280, height: 720 })

    await expect.poll(() => entranceAnimationCount(page, 'main > header.title-row')).toBeGreaterThan(0)
    await expect(palette).toHaveAttribute('data-built')
  })
})
