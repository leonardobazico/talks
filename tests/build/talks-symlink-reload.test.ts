import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll, expect, test } from 'vitest'

import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { talksPlugin } from '../../src/build/talks-plugin'

const TALK_SLUGS = ['first', 'second']

let folder: string
let server: ViteDevServer
let origin: string

const sourcePath = () => join(folder, 'source.md')
const writeSource = (heading: string) =>
  writeFile(sourcePath(), `---\ntitle: Shared\ndescription: Shared source.\n---\n\n# ${heading}\n\n## Only\n\nText.\n`)

const openHmrSocket = async () => {
  const socket = new WebSocket(origin.replace(/^http/, 'ws'), 'vite-hmr')
  await waitForMessage(socket, 'connected')
  return socket
}

const waitForMessage = (socket: WebSocket, type: string) =>
  new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`no ${type} message within 5 s`)), 5000)
    socket.addEventListener('message', ({ data }) => {
      if (JSON.parse(String(data)).type !== type) return
      clearTimeout(timeout)
      resolve()
    })
  })

const expectFullReloadAfter = async (change: () => Promise<void>) => {
  const socket = await openHmrSocket()
  const reload = waitForMessage(socket, 'full-reload')
  await change()
  await reload.finally(() => socket.close())
}

const expectEveryTalkToShow = async (heading: string) => {
  for (const slug of TALK_SLUGS) {
    const html = await (await fetch(`${origin}/talks/${slug}/`)).text()
    expect(html).toContain(`${heading}</h1>`)
  }
}

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'talks-symlink-'))
  await writeSource('Original heading')
  for (const slug of TALK_SLUGS) {
    await mkdir(join(folder, 'talks', slug), { recursive: true })
    await symlink('../../source.md', join(folder, 'talks', slug, 'talk.md'))
  }
  server = await createServer({
    configFile: false,
    root: folder,
    logLevel: 'silent',
    plugins: [talksPlugin({ talksDir: 'talks' })],
    server: { port: 0, strictPort: false },
  })
  await server.listen()
  origin = server.resolvedUrls?.local[0]?.replace(/\/$/, '') ?? ''
}, 30_000)

afterAll(async () => {
  await server.close()
  await rm(folder, { recursive: true, force: true })
})

test('editing a shared source reloads and serves fresh content', async () => {
  await expectFullReloadAfter(() => writeSource('Edited heading'))
  await expectEveryTalkToShow('Edited heading')
}, 10_000)

test('replacing a shared source (unlink then add) reloads', async () => {
  await expectFullReloadAfter(async () => {
    await rm(sourcePath())
    await writeSource('Replaced heading')
  })
  await expectEveryTalkToShow('Replaced heading')
}, 10_000)
