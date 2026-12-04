import { renderTitleBanner } from '../../src/shared/terminal/banner'
import { releaseStaticCodeBlocks } from '../../src/shared/terminal/code-blocks'
import { startConsoleDemos, startCursorGuide } from '../../src/shared/terminal/living-shell'
import { decorateListItems } from '../../src/shared/terminal/lists'
import { renderPrompts } from '../../src/shared/terminal/prompt'
import { wrapTitleRow } from '../../src/shared/terminal/rows'
import { startSectionNavigation } from '../../src/shared/terminal/section-navigation'

import { startVoxelGutters } from './gutters'

wrapTitleRow()
renderPrompts('dotfiles')
renderTitleBanner()
decorateListItems()
releaseStaticCodeBlocks()
startSectionNavigation()
startVoxelGutters()
startCursorGuide()
startConsoleDemos()
