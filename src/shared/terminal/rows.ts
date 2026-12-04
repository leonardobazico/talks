export function wrapTitleRow(): HTMLElement {
  const main = document.querySelector('main')
  const titleRow = document.createElement('header')
  titleRow.className = 'title-row'
  if (!main) return titleRow
  const firstSection = main.querySelector(':scope > section[id]')
  const introNodes = [...main.childNodes].filter((node) => !firstSection || precedes(node, firstSection))
  titleRow.append(...introNodes)
  main.prepend(titleRow)
  return titleRow
}

function precedes(node: Node, other: Node): boolean {
  return Boolean(node.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)
}

export function rows(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('main > header.title-row, main > section[id]')]
}

export function headingOf(row: HTMLElement): HTMLElement | null {
  return row.querySelector<HTMLElement>(':scope > :is(h1, h2)')
}

export function promptLineOf(row: HTMLElement): HTMLElement | null {
  if (row.matches('.title-row')) return row.querySelector<HTMLElement>(':scope > .prompt-line')
  return row.querySelector<HTMLElement>(':scope > h2')
}
