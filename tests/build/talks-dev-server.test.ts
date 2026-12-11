import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll, expect, test } from 'vitest'

import { talksPlugin } from '../../src/build/talks-plugin.ts'

let server: ViteDevServer
let origin: string

const get = (path: string) => fetch(`${origin}${path}`, { redirect: 'manual' })

beforeAll(async () => {
  server = await createServer({
    configFile: false,
    logLevel: 'silent',
    plugins: [talksPlugin({ talksDir: 'tests/fixtures/broken-talks' })],
    base: '/talks/',
    server: { port: 0, strictPort: false },
  })
  await server.listen()
  origin = new URL(server.resolvedUrls?.local[0] ?? '').origin
  await get('/talks/ok/')
}, 30_000)

afterAll(async () => server.close())

test('serves a talk page as utf-8 html', async () => {
  const response = await get('/talks/ok/')
  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8')
  expect(await response.text()).toContain('<title>Ok</title>')
})

test('redirects a talk url without trailing slash', async () => {
  const response = await get('/talks/ok')
  expect(response.status).toBe(302)
  expect(response.headers.get('location')).toBe('/talks/ok/')
})

test('does not redirect a url without trailing slash that names no talk', async () => {
  const response = await get('/talks/missing')
  expect(response.headers.get('location')).toBeNull()
  expect(response.status).toBe(404)
})

test('leaves the root to vite, which redirects to the base', async () => {
  const response = await get('/')
  expect(response.status).toBe(302)
  expect(response.headers.get('location')).toBe('/talks/')
})

test('does not treat the bare base path as a talk', async () => {
  const response = await get('/talks')
  expect(response.status).toBe(404)
})

test('lists every talk on the index even when one talk body is broken', async () => {
  const response = await get('/talks/')
  expect(response.status).toBe(200)
  expect(await response.text()).toContain('href="/talks/broken/"')
})

test('reports a broken talk with its file and line', async () => {
  const response = await get('/talks/broken/')
  expect(response.status).toBe(500)
  expect(await response.text()).toContain('tests/fixtures/broken-talks/broken/talk.md:6')
})

test('serves assets without rendering talks', async () => {
  const response = await get('/talks/src/shared/index.css')
  expect(response.status).toBe(200)
})

test('starts with an invalid talk folder and reports it on page requests', async () => {
  const invalid = await createServer({
    configFile: false,
    logLevel: 'silent',
    plugins: [talksPlugin({ talksDir: 'tests/fixtures/bad-talks' })],
    base: '/talks/',
    server: { port: 0, strictPort: false },
  })
  await invalid.listen()
  const response = await fetch(`${invalid.resolvedUrls?.local[0] ?? ''}`)
  await invalid.close()
  expect(response.status).toBe(500)
  expect(await response.text()).toContain('Bad_Name')
})

test('reports an invalid talk folder on a url without trailing slash', async () => {
  const invalid = await createServer({
    configFile: false,
    logLevel: 'silent',
    plugins: [talksPlugin({ talksDir: 'tests/fixtures/bad-talks' })],
    base: '/talks/',
    server: { port: 0, strictPort: false },
  })
  await invalid.listen()
  const invalidOrigin = new URL(invalid.resolvedUrls?.local[0] ?? '').origin
  const response = await fetch(`${invalidOrigin}/talks/anything`, { redirect: 'manual' })
  await invalid.close()
  expect(response.status).toBe(500)
  expect(await response.text()).toContain('Bad_Name')
})
