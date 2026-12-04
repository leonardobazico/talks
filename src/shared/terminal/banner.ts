const SEPARATOR = ': '

interface SplitTitle {
  banner: string
  subtitle?: string
}

export function splitTitle(text: string): SplitTitle {
  const separatorAt = text.indexOf(SEPARATOR)
  if (separatorAt < 0) return { banner: text.trim() }
  const banner = text.slice(0, separatorAt).trim()
  const subtitle = text.slice(separatorAt + SEPARATOR.length).trim()
  return subtitle ? { banner, subtitle } : { banner }
}

export function renderTitleBanner(): void {
  const title = document.querySelector('h1')
  if (!title) return
  const { banner, subtitle } = splitTitle(title.textContent)
  title.replaceChildren(createBannerLine('banner-title', banner))
  if (subtitle === undefined) return
  title.append(createSpan('banner-separator', SEPARATOR), createBannerLine('banner-subtitle', subtitle))
}

function createBannerLine(className: string, text: string): HTMLElement {
  const line = createSpan(className, text)
  line.style.setProperty('--banner-chars', String([...text].length))
  return line
}

function createSpan(className: string, text: string): HTMLElement {
  const element = document.createElement('span')
  element.className = className
  element.textContent = text
  return element
}
