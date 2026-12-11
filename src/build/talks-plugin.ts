import type { Connect, Plugin, ViteDevServer } from 'vite'

import { lstat, readFile, realpath } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

import { TalkError } from './directive.ts'
import { discoverTalks, type TalkSource } from './discover-talks.ts'
import { renderIndex } from './index-page.ts'
import { renderPage } from './page-shell.ts'
import { readTalkFrontmatter, renderTalk } from './render-talk.ts'
import { isTalkPageChange, type WatchEvent } from './talk-reload.ts'

interface TalksPluginOptions {
  talksDir?: string
}

const INDEX_URLS = new Set(['/', '/index.html'])
const TALK_URL = /^\/([^/]+)\/(?:index\.html)?$/
const TALK_URL_WITHOUT_SLASH = /^\/([a-z0-9-]+)$/

export function talksPlugin({ talksDir = 'talks' }: TalksPluginOptions = {}): Plugin {
  let root = process.cwd()
  let base = '/'
  const pageIds = new Map<string, string>()

  const renderUrl = async (urlPath: string): Promise<string | undefined> => {
    const talks = await discoverTalks(talksDir, root)
    if (INDEX_URLS.has(urlPath)) return renderIndexPage(talks, root, base)
    const slug = TALK_URL.exec(urlPath)?.[1]
    const source = talks.find((talk) => talk.slug === slug)
    return source ? renderTalkPage(source, root) : undefined
  }
  const hasTalk = async (slug: string): Promise<boolean> =>
    (await discoverTalks(talksDir, root)).some((talk) => talk.slug === slug)

  return {
    name: 'talks',
    async config(config, { command }) {
      root = resolve(config.root ?? process.cwd())
      if (command !== 'build') return undefined
      const talks = await discoverTalks(talksDir, root)
      rejectReservedSlug(talks, config.build?.assetsDir ?? 'assets')
      const urls = ['/index.html', ...talks.map((talk) => `/${talk.slug}/index.html`)]
      urls.forEach((url) => pageIds.set(join(root, url), url))
      return { build: { rolldownOptions: { input: [...pageIds.keys()] } } }
    },
    configResolved(config) {
      root = config.root
      base = config.base
    },
    resolveId(id) {
      return pageIds.has(id) ? id : undefined
    },
    async load(id) {
      const url = pageIds.get(id)
      return url === undefined ? undefined : renderUrl(url)
    },
    async configureServer(server) {
      const talksRoot = join(root, talksDir)
      let sourceFiles = new Set<string>()
      let refreshing = Promise.resolve()
      const refreshSourceFiles = () => {
        refreshing = refreshing.then(async () => {
          sourceFiles = await resolveSourceFiles(talksDir, root)
          server.watcher.add([...sourceFiles].map((file) => dirname(file)))
        })
        return refreshing
      }
      const isReloadNeeded = async (event: WatchEvent, file: string) => {
        if (event === 'unlink' && (await isDanglingLink(file))) return false
        const paths = [file, await resolveRealPath(file)]
        return paths.some((path) => isTalkPageChange(event, path, talksRoot, sourceFiles))
      }
      await refreshSourceFiles()
      server.watcher.add(talksRoot)
      server.watcher.on('all', async (event, file) => {
        if (event !== 'add' && event !== 'change' && event !== 'unlink') return
        if (event === 'add') await refreshSourceFiles()
        if (await isReloadNeeded(event, file)) server.ws.send({ type: 'full-reload' })
        if (event === 'unlink') await refreshSourceFiles()
      })
      server.middlewares.use(servePages(server, renderUrl, hasTalk))
    },
  }
}

function rejectReservedSlug(talks: TalkSource[], assetsDir: string): void {
  const reserved = talks.find((talk) => talk.slug === assetsDir)
  if (reserved) {
    throw new TalkError(dirname(reserved.markdownPath), 'is reserved for built assets; rename the talk folder')
  }
}

function servePages(
  server: ViteDevServer,
  renderUrl: (urlPath: string) => Promise<string | undefined>,
  hasTalk: (slug: string) => Promise<boolean>,
): Connect.NextHandleFunction {
  return (request, response, next) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return next()
    const urlPath = new URL(request.url ?? '/', 'http://localhost').pathname
    const { base } = server.config
    if (!urlPath.startsWith(base)) return next()
    const pagePath = urlPath.slice(base.length - 1)
    const slugWithoutSlash = TALK_URL_WITHOUT_SLASH.exec(pagePath)?.[1]
    if (slugWithoutSlash) {
      hasTalk(slugWithoutSlash)
        .then((exists) => {
          if (!exists) return next()
          response.writeHead(302, { Location: `${base}${slugWithoutSlash}/` })
          response.end()
        })
        .catch(next)
      return undefined
    }
    if (!INDEX_URLS.has(pagePath) && !TALK_URL.test(pagePath)) return next()
    renderUrl(pagePath)
      .then(async (html) => {
        if (html === undefined) return next()
        response.setHeader('Content-Type', 'text/html; charset=utf-8')
        response.end(await server.transformIndexHtml(urlPath, html))
      })
      .catch(next)
  }
}

async function renderIndexPage(talks: TalkSource[], root: string, base: string): Promise<string> {
  const summaries = await Promise.all(
    talks.map(async (talk) => ({
      slug: talk.slug,
      ...readTalkFrontmatter(await readSource(talk, root), talk.markdownPath),
    })),
  )
  return renderIndex(summaries, base)
}

async function renderTalkPage(source: TalkSource, root: string): Promise<string> {
  return renderPage(await renderTalk(await readSource(source, root), source.markdownPath), source)
}

function readSource(source: TalkSource, root: string): Promise<string> {
  return readFile(join(root, source.markdownPath), 'utf8')
}

async function resolveSourceFiles(talksDir: string, root: string): Promise<Set<string>> {
  const talks = await discoverTalks(talksDir, root).catch(() => [])
  const realPaths = await Promise.all(talks.map((talk) => realpath(join(root, talk.markdownPath)).catch(() => '')))
  return new Set(realPaths.filter((path) => path !== ''))
}

function resolveRealPath(file: string): Promise<string> {
  return realpath(file).catch(() => file)
}

async function isDanglingLink(file: string): Promise<boolean> {
  const link = await lstat(file).catch(() => undefined)
  return link?.isSymbolicLink() ?? false
}
