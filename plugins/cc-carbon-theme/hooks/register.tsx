import type { Register, ThemeColor, ThemeSetArgs } from 'claude-code'

import { renderMarkdown } from './markdown'

/** The plugin's fixed theme: bubble colours and corner radius (markdown colours live in markdown.tsx). */
const THEME: { radius: number; prompt: { bg: ThemeColor }; reply: { bg: ThemeColor } } = {
  radius: 16,
  prompt: { bg: '#4a2a1c' },
  reply: { bg: '#2B2B2B' },
}

/** Desktop look: rounded prompt and reply bubbles in the theme colours (reply text is coloured by the ui.render hook). */
const LOOK: ThemeSetArgs = {
  style: {
    UserMessage: { radius: THEME.radius, paddingX: 14, paddingY: 10, backgroundColor: THEME.prompt.bg },
    AssistantMessage: { radius: THEME.radius, paddingX: 14, paddingY: 10, backgroundColor: THEME.reply.bg },
  },
}

export const register: Register = on => {
  // Applied once per session; the engine removes it when the plugin is disabled or unloaded.
  on('session.start', async ($, e, next) => {
    try {
      const res = await $.theme.set(LOOK)
      if (!res.isDrawn) $.ui.log(`cc-carbon-theme: not drawn (${res.reason})`)
    } catch (error) {
      $.ui.log(`cc-carbon-theme: ${String(error)}`)
    }
    return next(e)
  })

  // Replies: markdown in the theme colours inside a box with a rounded border in the bubble colour
  // (a ui.render tree replaces the app's own bubble, so the style rule's radius does not apply here).
  on('ui.render', { component: 'AssistantMessage' }, ($, e) => {
    const t = $.ui.resolve(e)
    const { Box } = t
    return (
      <Box backgroundColor={THEME.reply.bg} borderStyle="round" borderColor={THEME.reply.bg} paddingX={2} paddingY={1} marginTop={1}>
        {renderMarkdown(e.props.text, t)}
      </Box>
    )
  })
}
