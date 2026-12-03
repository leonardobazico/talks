import type { Locator } from '@playwright/test'

export const GREEN = 'rgb(0, 133, 124)'
export const CYAN = 'rgb(0, 135, 97)'
export const BLUE = 'rgb(69, 115, 211)'
export const RED = 'rgb(211, 66, 62)'
export const YELLOW = 'rgb(157, 110, 0)'
export const GRAY = 'rgb(113, 120, 120)'
export const FOREGROUND = 'rgb(64, 63, 83)'
export const MARKER = 'rgb(152, 159, 177)'

export const styleOf = (locator: Locator, pseudo?: string) =>
  locator.evaluate((element, pseudoElement) => {
    const style = getComputedStyle(element, pseudoElement)
    const { color, fontWeight, fontSize, backgroundColor, boxShadow, width, height, content, listStyleType } = style
    return { color, fontWeight, fontSize, backgroundColor, boxShadow, width, height, content, listStyleType }
  }, pseudo)
