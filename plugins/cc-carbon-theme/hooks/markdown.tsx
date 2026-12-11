// Adapted from ui-themes by Yugal Burde (MIT License, https://github.com/yugal1107/ui-themes).
// A small markdown renderer with our own colours, for replies.
// Tables fall back to the engine's Markdown element.

// Colours of the plugin's fixed theme, used by the reply renderer.
export const MD: Record<'code' | 'codeBg' | 'command' | 'bold' | 'heading' | 'link' | 'bullet' | 'quote' | 'rule', string> = {
  code: '#e0a458',
  bold: '#d97757',
  heading: '#ebc391',
  link: '#d97757',
  bullet: '#ebc391',
  quote: '#a8998a',
  rule: '#3a3029',
  codeBg: '#3a3029',
  command: '#ebc391',
}

type El = any
type Table = { Box: any; Text: any; Link: any; Code: any; Markdown: any }

// `code`, **bold**, *italic* / _italic_, [text](url), and a bare /command after a space or at the start
const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\[[^\]\n]+\]\([^)\s]+\))|(\*[^*\s][^*\n]*\*)|(\b_[^_\n]+_\b)|((?<=^|\s)\/[A-Za-z][\w:-]*(?=[\s.,;!?)]|$))/g

// Inline code that is a /command (with or without arguments), drawn as a command instead of code
const CODE_COMMAND = /^\/[A-Za-z][\w:-]*(?:\s|$)/

/** Renders the inline tokens of one line (code, bold, italic, links) as Text elements in the theme colours. */
export function inline(s: string, t: Table, keyBase: string): El[] {
  const { Text, Link } = t
  const out: El[] = []
  let last = 0
  let k = 0
  for (const m of s.matchAll(INLINE)) {
    const at = m.index ?? 0
    if (at > last) out.push(s.slice(last, at))
    const tok = m[0]
    const key = `${keyBase}-${k++}`
    // a /command, bare or in backticks: in the command colour, as in the prompts
    if (m[6] || (m[1] && CODE_COMMAND.test(tok.slice(1, -1)))) out.push(<Text key={key} color={MD.command}>{m[6] ? tok : tok.slice(1, -1)}</Text>)
    // inline code: monospaced on a dark chip, padded with non-breaking spaces
    else if (m[1]) out.push(<Text key={key} mono color={MD.code} backgroundColor={MD.codeBg}>{`\u00a0${tok.slice(1, -1)}\u00a0`}</Text>)
    else if (m[2]) out.push(<Text key={key} bold color={MD.bold}>{tok.slice(2, -2)}</Text>)
    else if (m[3]) {
      const [, label, href] = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/) ?? []
      out.push(/^(https?|file):/.test(href ?? '')
        ? <Link key={key} href={href}><Text color={MD.link} underline>{label}</Text></Link>
        : <Text key={key} color={MD.link} underline>{label}</Text>)
    } else out.push(<Text key={key} italic>{tok.slice(1, -1)}</Text>)
    last = at + tok.length
  }
  if (last < s.length) out.push(s.slice(last))
  return out
}

/** Renders a markdown reply as a column of blocks in the theme colours. */
// tone: colour for plain text (paragraphs, list items); quotes pass MD.quote
export function renderMarkdown(src: string, t: Table, tone?: string): El {
  const { Box, Text, Code, Markdown } = t
  const lines = src.replace(/\s+$/, '').split('\n')
  const blocks: El[] = []
  let i = 0
  const push = (el: El) => blocks.push(
    <Box key={`b${blocks.length}`} marginTop={blocks.length ? 1 : 0} flexDirection="column">{el}</Box>,
  )

  while (i < lines.length) {
    const line = lines[i] ?? ''

    if (!line.trim()) { i++; continue }

    // ```lang fenced code
    const fence = line.match(/^\s*```(\S*)/)
    if (fence) {
      const body: string[] = []
      i++
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i] ?? '')) body.push(lines[i++] ?? '')
      i++
      push(<Code source={body.join('\n')} language={fence[1] || undefined} />)
      continue
    }

    // tables: hand to the engine
    if (/^\s*\|/.test(line)) {
      const rows: string[] = []
      while (i < lines.length && /^\s*\|/.test(lines[i] ?? '')) rows.push(lines[i++] ?? '')
      push(<Markdown text={rows.join('\n')} />)
      continue
    }

    // # headings
    const head = line.match(/^ {0,3}(#{1,6})\s+(.*)$/) // up to 3 spaces of indent, as in markdown
    if (head) {
      push(<Text bold color={MD.heading}>{inline(head[2] ?? '', t, `h${i}`)}</Text>)
      i++
      continue
    }

    // --- rule
    if (/^\s*([-*_])\s*(\1\s*){2,}$/.test(line)) {
      push(<Text color={MD.rule}>{'─'.repeat(40)}</Text>)
      i++
      continue
    }

    // > quote: plain prose keeps the │ bar; a quote with structure (list, heading,
    // blank line, code) is markdown again, drawn in a frame in the quote colour
    if (/^\s*>/.test(line)) {
      const q: string[] = []
      while (i < lines.length && /^\s*>/.test(lines[i] ?? '')) q.push((lines[i++] ?? '').replace(/^\s*>\s?/, ''))
      const structured = q.length > 1 && q.some(l => !l.trim() || /^(\s*([-*+]|\d+[.)])\s| {0,3}#{1,6}\s|\s*```)/.test(l))
      push(!structured
        ? (
          <Box flexDirection="row" alignItems="flex-start">
            <Text color={MD.quote}>│ </Text>
            <Text color={MD.quote}>{inline(q.map(l => l.trim()).join(' '), t, `q${i}`)}</Text>
          </Box>
        )
        : (
          <Box borderStyle="round" borderColor={MD.quote} paddingX={1} flexDirection="column">
            {renderMarkdown(q.join('\n'), t, MD.quote)}
          </Box>
        ))
      continue
    }

    // - / * / 1. lists (with nesting by indent)
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const items: El[] = []
      while (i < lines.length) {
        const l = lines[i] ?? ''
        const m = l.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/)
        if (m) {
          const depth = Math.floor((m[1] ?? '').length / 2)
          const marker = /\d/.test(m[2] ?? '') ? (m[2] ?? '') : '•'
          let text = m[3] ?? ''
          i++
          // continuation lines indented under the item
          while (i < lines.length && /^\s{2,}\S/.test(lines[i] ?? '') && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i] ?? '')) {
            text += ' ' + (lines[i++] ?? '').trim()
          }
          items.push(
            <Box key={`li${i}`} flexDirection="row" alignItems="flex-start" paddingLeft={depth * 2}>
              <Box width={marker.length + 1} flexShrink={0}><Text color={MD.bullet}>{marker}</Text></Box>
              <Box flexGrow={1} flexShrink={1}><Text color={tone}>{inline(text, t, `li${i}`)}</Text></Box>
            </Box>,
          )
        } else break
      }
      push(<Box flexDirection="column">{items}</Box>)
      continue
    }

    // paragraph: join until a blank line or another block starts
    // the first line is always taken, so a line no other rule claims can't stall the loop (#1)
    const para: string[] = []
    while (i < lines.length) {
      const l = lines[i] ?? ''
      if (para.length && (!l.trim() || /^(\s*(```|\||>|([-*+]|\d+[.)])\s)| {0,3}#{1,6}\s)/.test(l))) break
      para.push(l.trim())
      i++
    }
    push(<Text color={tone}>{inline(para.join(' '), t, `p${i}`)}</Text>)
  }

  return <Box flexDirection="column">{blocks}</Box>
}
