import type { Connect, Plugin, ViteDevServer } from 'vite'

import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { discoverTalks, type TalkSource } from './discover-talks'
import { renderIndex } from './index-page'
import { renderPage } from './page-shell'
import { readTalkFrontmatter, renderTalk } from './render-talk'
import { isTalkPageChange } from './talk-reload'

interface TalksPluginOptions {
  talksDir?: string
}

const INDEX_URLS = new Set(['/', '/index.html'])
const TALK_URL = /^\/talks\/([^/]+)\/(?:index\.html)?$/
const TALK_URL_WITHOUT_SLASH = /^\/talks\/([a-z0-9-]+)$/

export function talksPlugin({ talksDir = 'talks' }: TalksPluginOptions = {}): Plugin {
  let root = process.cwd()
  const pageIds = new Map<string, string>()

  const renderUrl = async (urlPath: string): Promise<string | undefined> => {
    const talks = await discoverTalks(talksDir, root)
    if (INDEX_URLS.has(urlPath)) return renderIndexPage(talks, root)
    const slug = TALK_URL.exec(urlPath)?.[1]
    const source = talks.find((talk) => talk.slug === slug)
    return source ? renderTalkPage(source, root) : undefined
  }

  return {
    name: 'talks',
    async config(config, { command }) {
      root = resolve(config.root ?? process.cwd())
      if (command !== 'build') return undefined
      const talks = await discoverTalks(talksDir, root)
      const urls = ['/index.html', ...talks.map((talk) => `/talks/${talk.slug}/index.html`)]
      urls.forEach((url) => pageIds.set(join(root, url), url))
      return { build: { rolldownOptions: { input: [...pageIds.keys()] } } }
    },
    configResolved(config) {
      root = config.root
    },
    resolveId(id) {
      return pageIds.has(id) ? id : undefined
    },
    async load(id) {
      const url = pageIds.get(id)
      return url === undefined ? undefined : renderUrl(url)
    },
    configureServer(server) {
      const talksRoot = join(root, talksDir)
      server.watcher.add(talksRoot)
      server.watcher.on('all', (event, file) => {
        if (event !== 'add' && event !== 'change' && event !== 'unlink') return
        if (isTalkPageChange(event, file, talksRoot)) server.ws.send({ type: 'full-reload' })
      })
      server.middlewares.use(servePages(server, renderUrl))
    },
  }
}

function servePages(
  server: ViteDevServer,
  renderUrl: (urlPath: string) => Promise<string | undefined>,
): Connect.NextHandleFunction {
  return (request, response, next) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return next()
    const urlPath = new URL(request.url ?? '/', 'http://localhost').pathname
    const slugWithoutSlash = TALK_URL_WITHOUT_SLASH.exec(urlPath)?.[1]
    if (slugWithoutSlash) {
      response.writeHead(302, { Location: `/talks/${slugWithoutSlash}/` })
      return response.end()
    }
    if (!INDEX_URLS.has(urlPath) && !TALK_URL.test(urlPath)) return next()
    renderUrl(urlPath)
      .then(async (html) => {
        if (html === undefined) return next()
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(await server.transformIndexHtml(urlPath, html))
      })
      .catch(next)
  }
}

async function renderIndexPage(talks: TalkSource[], root: string): Promise<string> {
  const summaries = await Promise.all(
    talks.map(async (talk) => ({
      slug: talk.slug,
      ...readTalkFrontmatter(await readSource(talk, root), talk.markdownPath),
    })),
  )
  return renderIndex(summaries)
}

async function renderTalkPage(source: TalkSource, root: string): Promise<string> {
  return renderPage(await renderTalk(await readSource(source, root), source.markdownPath), source)
}

function readSource(source: TalkSource, root: string): Promise<string> {
  return readFile(join(root, source.markdownPath), 'utf8')
}
