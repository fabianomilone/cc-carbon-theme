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

  // Replies: markdown in the theme colours inside a box in the bubble colour. On desktop a rounded border
  // in the same colour rounds it (a ui.render tree replaces the app's own bubble, so the style rule's radius
  // does not apply); the terminal gets a plain padded box, since a border would draw as line characters.
  on('ui.render', { component: 'AssistantMessage' }, ($, e) => {
    const t = $.ui.resolve(e)
    const { Box } = t
    const rounded = e.surface === 'terminal' ? {} : { borderStyle: 'round', borderColor: THEME.reply.bg }
    return (
      <Box backgroundColor={THEME.reply.bg} {...rounded} paddingX={2} paddingY={1} marginTop={1}>
        {renderMarkdown(e.props.text, t)}
      </Box>
    )
  })

  // Prompts in the terminal: a padded box in the prompt colour (the terminal draws no theme style).
  // Elsewhere the style rule set at session.start draws the rounded bubble, so the app's own row is kept.
  on('ui.render', { component: 'UserMessage' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.task || e.props.from) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box backgroundColor={THEME.prompt.bg} paddingX={2} paddingY={1} marginTop={1}>
        <Text>{e.props.text}</Text>
      </Box>
    )
  })
}
