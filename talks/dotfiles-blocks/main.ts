import { renderTitleBanner } from '../../src/shared/terminal/banner.ts'
import { releaseStaticCodeBlocks } from '../../src/shared/terminal/code-blocks.ts'
import { startConsoleDemos, startCursorGuide } from '../../src/shared/terminal/living-shell.ts'
import { decorateListItems } from '../../src/shared/terminal/lists.ts'
import { renderPrompts } from '../../src/shared/terminal/prompt.ts'
import { wrapTitleRow } from '../../src/shared/terminal/rows.ts'
import { startSectionNavigation } from '../../src/shared/terminal/section-navigation.ts'

import { startVoxelGutters } from './gutters.ts'

wrapTitleRow()
renderPrompts('dotfiles')
renderTitleBanner()
decorateListItems()
releaseStaticCodeBlocks()
startSectionNavigation()
startVoxelGutters()
startCursorGuide()
startConsoleDemos()
