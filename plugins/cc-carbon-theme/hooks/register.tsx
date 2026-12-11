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

  // Prompts: drawn by the plugin in the terminal (no theme style there) and, elsewhere, only when they hold
  // a /command, so the command is drawn in its colour; other prompts keep the app's own rounded bubble.
  on('ui.render', { component: 'UserMessage' }, ($, e, next) => {
    if (e.props.task || e.props.from) return next(e)
    const terminal = e.surface === 'terminal'
    if (!terminal && !COMMAND.test(e.props.text)) return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const rounded = terminal ? {} : { borderStyle: 'round', borderColor: THEME.prompt.bg }
    return (
      <Box backgroundColor={THEME.prompt.bg} {...rounded} paddingX={2} paddingY={1} marginTop={1}>
        <Text>{promptParts(e.props.text, Text)}</Text>
      </Box>
    )
  })
}

/**
 * A /command at the start or after a space, made of letters, digits, `-`, `_` and `:` (e.g. `/log-task`,
 * `/elite-dev:init-open2`), so paths like `/usr/bin` or dates like `12/03` are not matched.
 */
const COMMAND = /(?<=^|\s)\/[A-Za-z][\w:-]*(?=\s|$)/

/** Colour of a /command: the theme's honey, about 7:1 on the prompt bubble. */
const COMMAND_COLOR = '#ebc391'

/** A /command (drawn in the command colour) or an @path mention (drawn as a chip). */
const PART = new RegExp(`(${COMMAND.source})|((?<=^|\\s)@[^\\s]+)`, 'g')

/** Colours of an @path chip: a lighter terracotta behind light text. */
const CHIP_STYLE = { color: '#f5e6d3', backgroundColor: '#7a4330' } as const

/** Splits a prompt into plain text, coloured /commands and @path chips (padded with non-breaking spaces). */
function promptParts(text: string, Text: any): any[] {
  const out: any[] = []
  let last = 0
  let k = 0
  for (const m of text.matchAll(PART)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    out.push(m[1]
      ? <Text key={`p${k++}`} color={COMMAND_COLOR}>{m[0]}</Text>
      : <Text key={`p${k++}`} {...CHIP_STYLE}>{` ${m[0]} `}</Text>)
    last = at + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
