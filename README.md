# cc-carbon-theme

A single, fixed theme for the **Claude desktop app**: warm terracotta and charcoal. Your prompts sit in a
rounded terracotta bubble, the replies in a rounded charcoal one, and the replies' markdown (inline code,
bold text, headings, links, bullets, quotes and rules) is coloured in matching amber, terracotta and honey
tones. There is nothing to configure: enable the plugin and the theme is on.

> This plugin only changes the desktop app. The terminal UI (and editor integrations) draw no themes, so
> nothing changes there.

<!-- Screenshots: add an image of the theme here. -->

## Colours

| Part | Colour |
| --- | --- |
| Prompt bubble | `#4a2a1c` |
| Reply bubble | `#2B2B2B` |
| Inline code | `#e0a458` |
| Bold text | `#d97757` |
| Headings | `#ebc391` |
| Links | `#d97757` |
| List bullets | `#ebc391` |
| Quotes | `#a8998a` |
| Horizontal rules | `#3a3029` |

Both bubbles have a 16 px corner radius.

## Install

In a terminal session of Claude Code:

```
/plugin marketplace add fabianomilone/cc-carbon-theme
/plugin install cc-carbon-theme@cc-carbon-theme
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**,
**Add marketplace** with `fabianomilone/cc-carbon-theme`, then **Add plugin** and pick `cc-carbon-theme`.

## Turning it on and off

- **Enabled**: the theme is applied at the start of every session.
- **Disabled or uninstalled**: the app's default look comes back on its own. A plugin's theme is removed
  together with the plugin when it unloads, so there is nothing to reset.

## Known limits

- The reply text is drawn by the plugin's own small markdown renderer, so it can be coloured. Constructs
  it does not handle, such as tables, are handed back to the engine's markdown renderer and keep the
  app's default colours.
- The prompt bubble is styled through the app's theme style rules; its text keeps the app's colour.
- Only one theme can stand at a time: another plugin that sets a theme replaces this one for the session.
- Desktop app only, as noted above.

## License

MIT, see [LICENSE](LICENSE).
