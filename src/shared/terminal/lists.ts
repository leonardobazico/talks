const LEADING_LABEL = /^[A-Z][A-Za-z ]*(?:\([A-Za-z0-9 ]+\))?:/
const ERROR_LABELS = new Set(['Gotcha:', 'Caveat:'])

export function decorateListItems(): void {
  document.querySelectorAll('main ul, main ol').forEach(keepListRole)
  document.querySelectorAll<HTMLElement>('main li, main p').forEach(decorateLabel)
}

function keepListRole(list: Element) {
  list.setAttribute('role', 'list')
}

function decorateLabel(item: HTMLElement) {
  if (item.matches('li p')) return
  const target = item.matches('li') ? (item.querySelector<HTMLElement>(':scope > p:first-child') ?? item) : item
  const label = wrapLeadingLabel(target)
  if (label && ERROR_LABELS.has(label)) item.classList.add('callout-error')
}

function wrapLeadingLabel(target: HTMLElement): string | undefined {
  const first = target.firstChild
  if (first?.nodeType !== Node.TEXT_NODE) return undefined
  const label = LEADING_LABEL.exec(first.textContent ?? '')?.[0]
  if (!label) return undefined
  const labelNode = first as Text
  labelNode.splitText(label.length)
  const labelSpan = document.createElement('span')
  labelSpan.className = 'label'
  labelNode.replaceWith(labelSpan)
  labelSpan.append(labelNode)
  return label
}
