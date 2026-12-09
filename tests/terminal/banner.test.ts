import { expect, test } from 'vitest'

import { splitTitle } from '../../src/shared/terminal/banner.ts'

test('splits at the first colon and space', () =>
  expect(splitTitle('Dotfiles: your setup as code')).toEqual({ banner: 'Dotfiles', subtitle: 'your setup as code' }))

test('keeps later separators in the subtitle', () =>
  expect(splitTitle('A: b: c')).toEqual({ banner: 'A', subtitle: 'b: c' }))

test('a title without a separator has no subtitle', () =>
  expect(splitTitle('Dotfiles')).toEqual({ banner: 'Dotfiles' }))

test('trims around the separator', () => expect(splitTitle('  A :  b ')).toEqual({ banner: 'A', subtitle: 'b' }))

test('an empty subtitle is omitted', () => expect(splitTitle('Dotfiles: ')).toEqual({ banner: 'Dotfiles' }))
