# Turn Time

An OpenCode Desktop (Rune) plugin that shows the local date and time under each assistant reply, next to the model / duration / tok/s line.

```
Build · DeepSeek V4.1 Flash · 1 秒 · 2026/12/27 15:55 · 112.7 tok/s
```

## Features

- Date and time in the assistant message footer (`session.message.footer` slot).
- Configurable UTC offset (default `+08:00`), so it reads correctly even though Rune's JavaScript runtime reports UTC.
- Optional seconds and optional date.
- UI-only: it never changes prompts or session history, so prompt-cache hits are unaffected.
- Read-only: no privileged capabilities or network access required.

## Requirements

- OpenCode Desktop with the Rune plugin host, plugin contract `1.14` or newer.
- The footer slot (`session.message.footer`) exists only under **assistant** turns; user message bubbles cannot be changed by this plugin.

## Install

### Manual

Copy this folder to your OpenCode plugins directory:

```
~/.config/opencode/plugins/turn-time-footer/
```

On Windows: `C:\Users\<you>\.config\opencode\plugins\turn-time-footer\`.

Restart OpenCode Desktop, then open **Settings → Extensions → Plugins**, approve **Turn Time** and switch it on (use **Reload** if it is already listed).

### From a package (after publishing)

```sh
opencode plugin add github:ALEXLZN7/opencode-turn-time-footer
# or, after `npm publish`
opencode plugin add opencode-turn-time-footer
```

## Settings

**Settings → Extensions → Plugins → Turn Time**:

| Setting | Default | Notes |
| --- | --- | --- |
| UTC offset | `+08:00` | Accepts `+08:00`, `480`, `UTC+9`, `-05:30`. Press Enter to save. |
| Show seconds | off | Adds `:ss`. |
| Show date | on | Year/month/day before the time; turn off for time only. |

The same values can seed a fresh install from `opencode.jsonc`:

```jsonc
{
  "plugins": [
    {
      "package": "opencode-turn-time-footer",
      "options": { "utcOffset": 480, "showSeconds": false, "showDate": true }
    }
  ]
}
```

Values changed in the app are stored per app and take precedence afterwards.

## How it works

- `ctx.AddSlot({ at: "session.message.footer" })` renders a small `ui.text` node.
- The slot receives `sessionId` and `messageId`; the plugin reads the assistant message via `Server.Resource` and uses `time.completed ?? time.created`, falling back to `Timeline.Turns`.
- Timestamps are shifted by the configured offset and read with `getUTC*`, because Rune reports UTC for `Date`'s local getters.

## Development

```sh
node --test
```

`time.js` holds the pure formatting and offset-parsing helpers covered by the tests.

## License

MIT
