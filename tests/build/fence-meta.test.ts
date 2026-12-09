import { expect, test } from 'vitest'

import { TalkError } from '../../src/build/directive.ts'
import { parseFenceMeta } from '../../src/build/fence-meta.ts'

test('no meta means no title', () => expect(parseFenceMeta(null, 'a.md:3')).toEqual({}))

test('reads a quoted title', () =>
  expect(parseFenceMeta('title="~/code/<CLIENT FAKE NAME>/.gitconfig"', 'a.md:3')).toEqual({
    title: '~/code/<CLIENT FAKE NAME>/.gitconfig',
  }))

test('rejects an unquoted title', () =>
  expect(() => parseFenceMeta('title=~/.gitconfig', 'a.md:3')).toThrow(/^a\.md:3 code fence meta must be title="/))

test('rejects unknown keys', () => expect(() => parseFenceMeta('lines="1-3"', 'a.md:3')).toThrow(TalkError))

test.each(['title=""', 'title="   "', 'title="notes.txt" lines="1-3"'])('rejects %s', (meta) =>
  expect(() => parseFenceMeta(meta, 'a.md:3')).toThrow(/^a\.md:3 code fence meta must be title="/),
)
