import { expect, test } from 'vitest'

test('runs on the node version pinned in mise.toml', () => {
  expect(process.version).toMatch(/^v26\./)
})
