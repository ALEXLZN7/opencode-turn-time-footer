<div align="center">

# Turn Time

**给 OpenCode 桌面端每条助手回复加上日期时间。**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.2.1-blueviolet.svg)](https://github.com/ALEXLZN7/opencode-turn-time-footer)
[![Plugin contract](https://img.shields.io/badge/contract-1.14%2B-informational.svg)](https://github.com/ALEXLZN7/opencode-turn-time-footer)
[![Platform](https://img.shields.io/badge/OpenCode%20Desktop-Rune-f97316.svg)](https://github.com/ALEXLZN7/opencode-turn-time-footer)

[English](README.md) · 简体中文

</div>

---

OpenCode 桌面端默认不显示回复时间。Turn Time 在助手回复底部的信息栏里补上一行小字时间——就在模型、耗时、tok/s 那一行旁边——不碰提示词，也不改会话历史。

```
Build · DeepSeek V4.1 Flash · 1 秒 · 15:55 · 112.7 tok/s
```

它尽量不抢眼：今天只显示时间，昨天加上本地化的“昨天”，更早的回复显示完整日期。

| 时间 | 底部显示 |
| --- | --- |
| 今天 | `15:55` |
| 昨天 | `昨天 15:55` · `Yesterday 15:55` |
| 更早 | `2026/12/25 15:55` |

点击时间可以复制完整时间戳——`2026-12-27 15:55:09 +08:00`；消息右键菜单里也有 **复制消息时间**。

## 功能

- **底部时间戳** —— 通过 `session.message.footer` 插槽渲染在每条助手回复下方。
- **智能日期** —— 今天只显示时间，昨天显示“昨天”，更早显示 `YYYY/MM/DD HH:mm`。
- **跟随本机时区** —— 默认取系统时区（`System.UtcOffset`），也可以手动覆盖偏移。
- **一键复制** —— 点击时间，或右键选 **复制消息时间**。
- **可选显示** —— 开关秒、开关日期，也可以让每条都显示完整日期。
- **多语言** —— 英文和简体中文标签跟随界面语言。
- **不影响提示词** —— 只改界面，不动提示词、消息或会话文件，前缀缓存命中不受影响。
- **不联网、不要权限** —— 只读插件，不需要特权能力。

## 要求

- 带 Rune 插件宿主的 OpenCode 桌面端，插件 contract **1.14** 或更高。
- `session.message.footer` 只挂在**助手**回复下面，用户消息气泡这个插件改不了。

## 安装

### 从 GitHub 安装

```sh
opencode plugin add github:ALEXLZN7/opencode-turn-time-footer
```

### 手动安装

把整个文件夹复制到 OpenCode 插件目录：

```
~/.config/opencode/plugins/turn-time-footer/
```

Windows 上是 `C:\Users\<你>\.config\opencode\plugins\turn-time-footer\`。

重启 OpenCode 桌面端，打开 **设置 → 扩展 → 插件**，允许并开启 **Turn Time**（已经列出来就点 **Reload**）。

## 设置

**设置 → 扩展 → 插件 → Turn Time**

| 设置 | 默认 | 说明 |
| --- | --- | --- |
| 时区偏移 | 自动（系统时区） | 留空跟随系统时区；也可填 `+08:00`、`480`、`UTC+9`、`-05:30`，按回车保存。 |
| 智能日期 | 开 | 今天只显示时间，昨天显示“昨天”，更早显示年月日。 |
| 显示秒 | 关 | 在时间后加上 `:ss`。 |
| 显示日期 | 开 | 在时间前显示年月日；关掉只显示时分。 |

也可以在 `opencode.jsonc` 里给首次安装设默认值：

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

在应用里改过的值会被持久保存，之后优先于上面的默认值。

## 实现说明

- 用 `ctx.AddSlot({ at: "session.message.footer" })` 渲染一行可点击的 `ui.row` + `ui.text`，命中区域只包住时间文字。
- 插槽只给 `sessionId` 和 `messageId`；插件通过 `Server.Resource` 取助手消息，用 `time.completed ?? time.created`，失败时退回 `Timeline.Turns`。
- 时区取自 `System.UtcOffset`（或手动偏移），字段一律用 `getUTC*` 读，因为 Rune 的 `Date` 本地 getter 返回的是 UTC。
- “今天/昨天”用 `I18n.RelativeDay`，标签跟随界面语言。
- `ctx.AddMenuItem({ menu: "session.message" })` 给助手消息加了 **复制消息时间**；点击底部时间复制的是同一个完整时间戳。

## 开发

```sh
node --test
```

`time.js` 是纯函数（格式化、偏移解析），测试都在它上面。

## 许可

[MIT](LICENSE)
