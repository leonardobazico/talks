import { expect, test } from '@playwright/test'

import {
  bobOverrun,
  bobStatesIn,
  gutterOverlaps,
  gutterWidths,
  hiddenScenePartCount,
  recordBuildTimes,
  SCENE_SECTION,
  stickyPlacement,
} from './blocks'
import { expectGuideOnActivePrompt } from './living-shell'
import { openPage, PAGES } from './pages'
import { sectionRow, titleRow } from './sections'

const BLOCKS = PAGES.find(({ name }) => name === 'blocks') ?? PAGES[0]!
const WIDE_VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
]
const RIGHT_SCENES = {
  '4-startup-files-on-macos': 'computer',
  '7-one-git-identity-per-client': 'folders',
  '11-software-as-dependencies': 'crates',
  '14-the-same-idea-for-coding-agents-opencode': 'robot',
}

for (const viewport of WIDE_VIEWPORTS) {
  test.describe(`blocks gutters at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test.beforeEach(async ({ page }) => {
      await openPage(page, BLOCKS)
    })

    test('gutters are decorative and stay out of the reading column', async ({ page }) => {
      await expect(page.locator('main .voxel-gutter svg')).not.toHaveCount(0)
      expect(
        await page
          .locator('main .voxel-gutter svg')
          .evaluateAll((svgs) => svgs.filter((svg) => svg.getAttribute('aria-hidden') !== 'true').length),
      ).toBe(0)
      expect(await gutterOverlaps(page)).toEqual([])
      if (viewport.width === 1280) expect(Math.min(...(await gutterWidths(page)))).toBeGreaterThanOrEqual(200)
      await expectGuideOnActivePrompt(page)
    })

    test('gutters stick beside a long section, level with its prompt line', async ({ page }) => {
      const placements = await stickyPlacement(page, SCENE_SECTION)

      expect(placements).toHaveLength(2)
      for (const { isInViewport, offset } of placements) {
        expect(isInViewport).toBe(true)
        expect(offset).toBeLessThanOrEqual(8)
      }
    })
  })
}

test.describe('blocks below 1100px', () => {
  test.use({ viewport: { width: 1024, height: 768 } })

  test('hides the gutters and gives the column the full width', async ({ page }) => {
    await openPage(page, BLOCKS)

    await expect(page.locator('main .voxel-gutter:visible')).toHaveCount(0)
    const widths = await page.evaluate(() => ({
      main: document.querySelector('main')?.getBoundingClientRect().width,
      heading: document.querySelector('main h1')?.getBoundingClientRect().width,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }))
    expect(widths.heading).toBeCloseTo(widths.main ?? 0, 0)
    expect(widths.overflow).toBeLessThanOrEqual(0)
  })

  test('the cursor guide stays on the active prompt across the breakpoint', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await openPage(page, BLOCKS)
    await page.keyboard.press('Space')

    for (const viewport of [
      { width: 1024, height: 768 },
      { width: 1280, height: 720 },
    ]) {
      await page.setViewportSize(viewport)
      await expectGuideOnActivePrompt(page)
    }
  })
})

test.describe('blocks scenes', () => {
  test.use({ viewport: { width: 1920, height: 1080 } })

  test.beforeEach(async ({ page }) => {
    await openPage(page, BLOCKS)
  })

  test('each row shows its scenes', async ({ page }) => {
    await expect(titleRow(page).locator('.voxel-gutter-left svg[data-scene="palette"]')).toHaveCount(1)
    await expect(titleRow(page).locator('.voxel-gutter-right svg[data-scene="house"]')).toHaveCount(1)
    for (const [id, scene] of Object.entries(RIGHT_SCENES)) {
      await expect(sectionRow(page, id).locator(`.voxel-gutter-right svg[data-scene="${scene}"]`)).toHaveCount(1)
    }
    await expect(sectionRow(page, SCENE_SECTION).locator('.voxel-gutter-left svg')).toHaveAttribute(
      'data-scene',
      'number-07',
    )
    await expect(sectionRow(page, '5-history').locator('.voxel-gutter-left svg')).toHaveCount(1)
    await expect(sectionRow(page, '5-history').locator('.voxel-gutter-right svg')).toHaveCount(0)
    await expect(sectionRow(page, 'references').locator('.voxel-gutter-left svg[data-scene="arrow"]')).toHaveCount(1)
    const emptyScenes = await page
      .locator('main svg[data-scene]')
      .evaluateAll((svgs) => svgs.filter((svg) => !svg.querySelector('polygon')).map((svg) => svg.dataset.scene))
    expect(emptyScenes).toEqual([])
  })
})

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

test.describe('blocks without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('renders the plain text page without illustrations', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    await openPage(page, BLOCKS)

    await expect(page.locator('main svg')).toHaveCount(0)
    await expect(page.locator('main h2')).not.toHaveCount(0)
    await expect(page.locator('main pre').first()).toBeVisible()
    expect(errors).toEqual([])
  })
})
