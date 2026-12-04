const SEPARATOR = ': '

interface SplitTitle {
  banner: string
  subtitle?: string
}

export function splitTitle(text: string): SplitTitle {
  const separatorAt = text.indexOf(SEPARATOR)
  if (separatorAt < 0) return { banner: text.trim() }
  return {
    banner: text.slice(0, separatorAt).trim(),
    subtitle: text.slice(separatorAt + SEPARATOR.length).trim(),
  }
}

export function renderTitleBanner(): void {
  const title = document.querySelector('h1')
  if (!title) return
  const { banner, subtitle } = splitTitle(title.textContent)
  title.replaceChildren(span('banner-title', banner))
  if (subtitle === undefined) return
  title.append(span('banner-separator', SEPARATOR), span('banner-subtitle', subtitle))
}

function span(className: string, text: string): HTMLElement {
  const element = document.createElement('span')
  element.className = className
  element.textContent = text
  return element
}
