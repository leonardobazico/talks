const TITLE_BRANCH = 'main'

export function renderPrompts(directory: string): void {
  document.querySelector('h1')?.before(createPromptLine(directory))
  document.querySelectorAll<HTMLElement>('section[id] > h2').forEach((heading) => {
    const branch = heading.parentElement?.id ?? ''
    heading.replaceChildren(createPrompt(directory, branch), hideVisually(heading.childNodes))
  })
}

function createPromptLine(directory: string): HTMLElement {
  const line = document.createElement('div')
  line.className = 'prompt-line'
  line.setAttribute('aria-hidden', 'true')
  line.append(createPrompt(directory, TITLE_BRANCH))
  return line
}

function createPrompt(directory: string, branch: string): HTMLElement {
  const prompt = span('prompt')
  prompt.setAttribute('aria-hidden', 'true')
  prompt.append(
    span('prompt-arrow', '➜'),
    '  ',
    span('prompt-dir', directory),
    ' ',
    span('prompt-git', 'git:('),
    span('prompt-branch', branch),
    span('prompt-git', ')'),
  )
  return prompt
}

function hideVisually(nodes: NodeListOf<ChildNode>): HTMLElement {
  const hidden = span('visually-hidden')
  hidden.append(...nodes)
  return hidden
}

function span(className: string, text = ''): HTMLElement {
  const element = document.createElement('span')
  element.className = className
  element.textContent = text
  return element
}
