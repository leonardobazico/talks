import { createServer, type ViteDevServer } from 'vite'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'

import { talksPlugin } from '../../src/build/talks-plugin.ts'

const TALK_SLUGS = ['first', 'second']

const WATCHERS = [
  { name: 'only the plugin watching the source', followSymlinks: false },
  { name: 'the default watcher following symlinks', followSymlinks: true },
]

let talksFolder: string | undefined
let sourceFolder: string | undefined
let server: ViteDevServer | undefined
let origin: string

interface HmrClient {
  reloads: number
}

const sourcePath = () => join(sourceFolder ?? '', 'source.md')
const writeSource = (heading: string) =>
  writeFile(sourcePath(), `---\ntitle: Shared\ndescription: Shared source.\n---\n\n# ${heading}\n\n## Only\n\nText.\n`)

const withHmrClient = async (steps: (client: HmrClient) => Promise<void>) => {
  const client = { reloads: 0 }
  const socket = new WebSocket(`${origin.replace(/^http/, 'ws')}/talks/`, 'vite-hmr')
  const connected = new Promise<void>((resolve) => {
    socket.addEventListener('message', ({ data }) => {
      const { type } = JSON.parse(String(data))
      if (type === 'connected') resolve()
      if (type === 'full-reload') client.reloads += 1
    })
  })
  try {
    await connected
    await steps(client)
  } finally {
    socket.close()
  }
}

const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

const waitForReloads = async (client: HmrClient, count: number) => {
  const deadline = Date.now() + 5000
  while (client.reloads < count) {
    if (Date.now() > deadline)
      throw new Error(`expected ${count} full-reload messages within 5 s, got ${client.reloads}`)
    await pause(50)
  }
}

const waitForQuiet = async (client: HmrClient) => {
  let seen = -1
  while (seen !== client.reloads) {
    seen = client.reloads
    await pause(500)
  }
  client.reloads = 0
}

const expectEveryTalkToShow = async (heading: string) => {
  for (const slug of TALK_SLUGS) {
    const html = await (await fetch(`${origin}/talks/${slug}/`)).text()
    expect(html).toContain(`${heading}</h1>`)
  }
}

describe.each(WATCHERS)('with $name', ({ followSymlinks }) => {
  beforeAll(async () => {
    talksFolder = await mkdtemp(join(tmpdir(), 'talks-symlink-root-'))
    sourceFolder = await mkdtemp(join(tmpdir(), 'talks-symlink-source-'))
    await writeSource('Original heading')
    for (const slug of TALK_SLUGS) {
      await mkdir(join(talksFolder, 'talks', slug), { recursive: true })
      await symlink(sourcePath(), join(talksFolder, 'talks', slug, 'talk.md'))
    }
    server = await createServer({
      configFile: false,
      root: talksFolder,
      logLevel: 'silent',
      plugins: [talksPlugin({ talksDir: 'talks' })],
      base: '/talks/',
      server: { port: 0, strictPort: false, watch: { followSymlinks } },
    })
    await server.listen()
    origin = new URL(server.resolvedUrls?.local[0] ?? '').origin
  }, 30_000)

  afterAll(async () => {
    await server?.close()
    for (const folder of [talksFolder, sourceFolder]) {
      if (folder) await rm(folder, { recursive: true, force: true })
    }
  })

  test('watches the folder of a shared source, since Linux stops watching a file once it is deleted', async () => {
    const realSourceFolder = await realpath(sourceFolder ?? '')
    const watched = server?.watcher.getWatched() ?? {}
    expect(watched[dirname(realSourceFolder)]).toContain(basename(realSourceFolder))
  })

  test('editing a shared source reloads and serves fresh content', async () => {
    await withHmrClient(async (client) => {
      await writeSource('Edited heading')
      await waitForReloads(client, 1)
    })
    await expectEveryTalkToShow('Edited heading')
  }, 10_000)

  test('replacing a shared source reloads only once it exists again, and keeps watching it', async () => {
    await withHmrClient(async (client) => {
      await waitForQuiet(client)
      await rm(sourcePath())
      await pause(1000)
      expect(client.reloads).toBe(0)

      await writeSource('Replaced heading')
      await waitForReloads(client, 1)
      await expectEveryTalkToShow('Replaced heading')

      await writeSource('Edited after replace')
      await waitForReloads(client, 2)
      await expectEveryTalkToShow('Edited after replace')
    })
  }, 20_000)
})
