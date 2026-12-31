<div align="center">

# Turn Time

**A date and time stamp for every assistant reply in OpenCode Desktop.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.2.1-blueviolet.svg)](https://github.com/ALEXLZN7/opencode-turn-time-footer)
[![Plugin contract](https://img.shields.io/badge/contract-1.14%2B-informational.svg)](https://github.com/ALEXLZN7/opencode-turn-time-footer)
[![Platform](https://img.shields.io/badge/OpenCode%20Desktop-Rune-f97316.svg)](https://github.com/ALEXLZN7/opencode-turn-time-footer)

English · [简体中文](README.zh-CN.md)

</div>

---

OpenCode Desktop does not show when a reply was written. Turn Time adds a quiet timestamp to the assistant footer — next to the model, duration and tokens-per-second line — without touching prompts or session history.

```
Build · DeepSeek V4.1 Flash · 1 秒 · 15:55 · 112.7 tok/s
```

It stays out of the way: today only the time is shown, yesterday adds a localized label, and older replies show the full date.

| When | What the footer shows |
| --- | --- |
| Today | `15:55` |
| Yesterday | `Yesterday 15:55` · `昨天 15:55` |
| Earlier | `2026/12/25 15:55` |

Click the time to copy a full timestamp — `2026-12-27 15:55:09 +08:00` — or use **Copy message time** from the message's context menu.

## Features

- **Footer timestamp** — rendered through the `session.message.footer` slot under every assistant turn.
- **Smart date** — time only today, “Yesterday” for yesterday, `YYYY/MM/DD HH:mm` for older replies.
- **Follows your clock** — uses the system time zone by default (`System.UtcOffset`), with an optional manual offset.
- **One-click copy** — click the time or pick **Copy message time** from the context menu.
- **Optional extras** — toggle seconds, toggle the date, or keep the full date on every reply.
- **Localized** — English and Simplified Chinese labels follow the interface language.
- **Prompt-safe** — UI only. It never edits prompts, messages or session files, so prompt-cache hits are unaffected.
- **No network, no privileges** — read-only plugin; it needs no special capabilities.

## Requirements

- OpenCode Desktop with the Rune plugin host and plugin contract **1.14** or newer.
- The `session.message.footer` slot only exists under **assistant** turns. User message bubbles cannot be changed by this plugin.

## Install

### From GitHub

```sh
opencode plugin add github:ALEXLZN7/opencode-turn-time-footer
```

### Manually

Copy this folder into your OpenCode plugins directory:

```
~/.config/opencode/plugins/turn-time-footer/
```

On Windows: `C:\Users\<you>\.config\opencode\plugins\turn-time-footer\`.

Then restart OpenCode Desktop and open **Settings → Extensions → Plugins** to approve and enable **Turn Time** (or press **Reload** if it is already listed).

## Settings

**Settings → Extensions → Plugins → Turn Time**

| Setting | Default | Notes |
| --- | --- | --- |
| UTC offset | auto (system) | Leave empty to follow the system time zone. Accepts `+08:00`, `480`, `UTC+9`, `-05:30`. Press Enter to save. |
| Smart date | on | Today shows time only; yesterday shows a localized “Yesterday”; older days show the date. |
| Show seconds | off | Adds `:ss` to the footer time. |
| Show date | on | Shows year/month/day before the time; turn off for time only. |

The same values can seed a fresh install from `opencode.jsonc`:

```jsonc
{
  "plugins": [
    {
      "package": "opencode-turn-time-footer",
      "options": {
        "utcOffset": 480,
        "smartDate": true,
        "showSeconds": false,
        "showDate": true
      }
    }
  ]
}
```

Values changed in the app are stored per app and take precedence afterwards.

## How it works

- `ctx.AddSlot({ at: "session.message.footer" })` renders a small pressable row (`ui.row` + `ui.text`) whose hit area hugs the timestamp text.
- The slot provides `sessionId` and `messageId`; the plugin reads the assistant message through `Server.Resource` and uses `time.completed ?? time.created`, falling back to `Timeline.Turns`.
- The time zone comes from `System.UtcOffset` (or the manual offset). Every field is read with `getUTC*`, because Rune reports UTC for `Date`'s local getters.
- “Today” and “Yesterday” use `I18n.RelativeDay`, so the label follows the interface language.
- `ctx.AddMenuItem({ menu: "session.message" })` adds **Copy message time** for assistant messages; clicking the footer time copies the same full timestamp.

## Development

```sh
node --test
```

`time.js` holds the pure formatting and offset-parsing helpers; the tests cover them.

## License

[MIT](LICENSE)
