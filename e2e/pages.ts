import type { Page } from '@playwright/test'

import { expect } from '@playwright/test'

interface TalkPage {
  name: string
  path: string
  heading: string
  wrapsCode: boolean
}

export const PAGES: readonly TalkPage[] = [
  { name: 'index', path: '/', heading: 'Talks', wrapsCode: false },
  { name: 'example', path: '/talks/example/', heading: 'How this repo builds talks', wrapsCode: false },
  { name: 'classic', path: '/talks/dotfiles-classic/', heading: 'Dotfiles: your setup as code', wrapsCode: true },
]

export const openPage = async (page: Page, { path, heading }: TalkPage) => {
  await page.goto(path)
  await expect(page.locator('h1')).toHaveText(heading)
}
