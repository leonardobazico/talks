import { expect, test } from 'vitest'

import { createSlugger } from '../../src/build/slug.ts'

test('slugs heading text', () => {
  const slug = createSlugger()
  expect(slug('4. Startup files on macOS')).toBe('4-startup-files-on-macos')
  expect(slug('10. Linking files into $HOME: Stow')).toBe('10-linking-files-into-home-stow')
  expect(slug('16. .agents: write once, use in any harness')).toBe('16-agents-write-once-use-in-any-harness')
})

test('repeated text gets a numeric suffix', () => {
  const slug = createSlugger()
  expect([slug('Demo'), slug('Demo'), slug('Demo')]).toEqual(['demo', 'demo-2', 'demo-3'])
})

test('text without letters or digits falls back to section', () => {
  const slug = createSlugger()
  expect([slug('!!!'), slug('')]).toEqual(['section', 'section-2'])
})

test('a suffix never collides with a later literal heading', () => {
  const slug = createSlugger()
  expect([slug('Demo'), slug('Demo'), slug('Demo 2')]).toEqual(['demo', 'demo-2', 'demo-2-2'])
})

test('main is reserved for the skip link target', () => {
  const slug = createSlugger()
  expect(slug('Main')).toBe('main-2')
})

test('a literal suffixed heading before repeats pushes the repeat past it', () => {
  const slug = createSlugger()
  expect([slug('Demo 2'), slug('Demo'), slug('Demo')]).toEqual(['demo-2', 'demo', 'demo-3'])
})

test('footnote ids are reserved', () => {
  const slug = createSlugger()
  expect(slug('Footnote label')).toBe('footnote-label-2')
  expect(slug('User content fn 1')).not.toMatch(/^user-content-/)
})
