import type { Plugin, ViteDevServer } from 'vite'

import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { discoverTalks, type TalkSource } from './discover-talks'
import { renderIndex } from './index-page'
import { renderPage } from './page-shell'
import { renderTalk } from './render-talk'

interface TalksPluginOptions {
  talksDir?: string
}

const TALK_URL = /^\/talks\/([^/]+)\/(?:index\.html)?$/

export function talksPlugin({ talksDir = 'talks' }: TalksPluginOptions = {}): Plugin {
  let root = process.cwd()
  const pageId = (urlPath: string) => join(root, urlPath)

  const renderUrl = async (urlPath: string): Promise<string | undefined> => {
    const talks = await discoverTalks(talksDir, root)
    if (urlPath === '/' || urlPath === '/index.html') return renderIndexPage(talks, root)
    const slug = TALK_URL.exec(urlPath)?.[1]
    const source = talks.find((talk) => talk.slug === slug)
    return source ? renderTalkPage(source, root) : undefined
  }

  return {
    name: 'talks',
    async config(config) {
      root = resolve(config.root ?? process.cwd())
      const talks = await discoverTalks(talksDir, root)
      const pages = ['/index.html', ...talks.map((talk) => `/talks/${talk.slug}/index.html`)]
      return { build: { rolldownOptions: { input: pages.map(pageId) } } }
    },
    resolveId(id) {
      return id.startsWith(root) && id.endsWith('.html') ? id : undefined
    },
    async load(id) {
      if (!id.startsWith(root) || !id.endsWith('.html')) return undefined
      return renderUrl(id.slice(root.length))
    },
    configureServer(server) {
      server.watcher.add(join(root, talksDir))
      server.watcher.on('change', (file) => reloadOnTalkChange(server, file))
      server.middlewares.use((request, response, next) => {
        const urlPath = new URL(request.url ?? '/', 'http://localhost').pathname
        renderUrl(urlPath)
          .then(async (html) => {
            if (html === undefined) return next()
            response.setHeader('Content-Type', 'text/html')
            response.end(await server.transformIndexHtml(urlPath, html))
          })
          .catch(next)
      })
    },
  }
}

async function renderIndexPage(talks: TalkSource[], root: string): Promise<string> {
  const summaries = await Promise.all(
    talks.map(async (talk) => ({ slug: talk.slug, ...(await renderSource(talk, root)).frontmatter })),
  )
  return renderIndex(summaries)
}

async function renderTalkPage(source: TalkSource, root: string): Promise<string> {
  return renderPage(await renderSource(source, root), source)
}

async function renderSource(source: TalkSource, root: string) {
  return renderTalk(await readFile(join(root, source.markdownPath), 'utf8'), source.markdownPath)
}

function reloadOnTalkChange(server: ViteDevServer, file: string) {
  if (file.endsWith('talk.md')) server.ws.send({ type: 'full-reload' })
}
