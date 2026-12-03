export function releaseStaticCodeBlocks(): void {
  document.querySelectorAll<HTMLPreElement>('pre[tabindex]').forEach((pre) => {
    if (isScrollable(pre)) return nameScrollRegion(pre)
    pre.removeAttribute('tabindex')
  })
}

function isScrollable(element: HTMLElement): boolean {
  return element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight
}

function nameScrollRegion(pre: HTMLPreElement) {
  pre.setAttribute('role', 'region')
  pre.setAttribute('aria-label', pre.dataset.title ?? pre.dataset.language ?? 'Code')
}
