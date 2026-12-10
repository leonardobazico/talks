import type { Page } from '@playwright/test'

import { expect } from '@playwright/test'

interface TalkPage {
  name: string
  path: string
  heading: string
  wrapsCode: boolean
}

export const PAGES: readonly TalkPage[] = [
  { name: 'index', path: '/talks/', heading: 'Talks', wrapsCode: false },
  { name: 'example', path: '/talks/example/', heading: 'How this repo builds talks', wrapsCode: false },
  { name: 'classic', path: '/talks/dotfiles-classic/', heading: 'Dotfiles: your setup as code', wrapsCode: true },
  { name: 'shell', path: '/talks/dotfiles-shell/', heading: 'Dotfiles: your setup as code', wrapsCode: true },
  { name: 'blocks', path: '/talks/dotfiles-blocks/', heading: 'Dotfiles: your setup as code', wrapsCode: true },
]

export const TERMINAL_PAGES = PAGES.filter(({ wrapsCode }) => wrapsCode)

export const LIVING_PAGES = PAGES.filter(({ name }) => name === 'shell' || name === 'blocks')

export const openPage = async (page: Page, { path, heading }: TalkPage, fragment = '') => {
  await page.goto(`${path}${fragment}`)
  await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeVisible()
}
