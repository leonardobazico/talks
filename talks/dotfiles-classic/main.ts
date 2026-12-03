import { releaseStaticCodeBlocks } from '../../src/shared/terminal/code-blocks'
import { decorateListItems } from '../../src/shared/terminal/lists'
import { renderPrompts } from '../../src/shared/terminal/prompt'
import { wrapTitleRow } from '../../src/shared/terminal/rows'
import { startSectionNavigation } from '../../src/shared/terminal/section-navigation'

wrapTitleRow()
renderPrompts('dotfiles')
decorateListItems()
releaseStaticCodeBlocks()
startSectionNavigation()
