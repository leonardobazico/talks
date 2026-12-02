import { expect, test } from 'vitest'

import { isTalkPageChange } from '../../src/build/talk-reload'

const talksRoot = '/repo/talks'

test('a talk.md edit reloads', () => {
  expect(isTalkPageChange('change', '/repo/talks/example/talk.md', talksRoot)).toBe(true)
})

test('a theme.css edit is left to css hot reload', () => {
  expect(isTalkPageChange('change', '/repo/talks/example/theme.css', talksRoot)).toBe(false)
})

test('adding or removing a file in a talk folder reloads', () => {
  expect(isTalkPageChange('add', '/repo/talks/example/main.ts', talksRoot)).toBe(true)
  expect(isTalkPageChange('unlink', '/repo/talks/example/theme.css', talksRoot)).toBe(true)
})

test('markdown outside the talks folder does not reload', () => {
  expect(isTalkPageChange('change', '/repo/dotfiles/dotfiles-talk.md', talksRoot)).toBe(false)
  expect(isTalkPageChange('change', '/repo/talks-old/example/talk.md', talksRoot)).toBe(false)
})
