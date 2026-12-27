# Turn Time

OpenCode 桌面端（Rune）插件：在每条助手回复底部的信息栏里显示本地日期和时间。

```
Build · DeepSeek V4.1 Flash · 1 秒 · 2026/12/27 15:55 · 112.7 tok/s
```

## 功能

- 在助手消息底部的 `session.message.footer` 插槽显示日期和时间。
- 智能日期：今天只显示时间，昨天显示“昨天 HH:mm”，更早显示 `YYYY/MM/DD HH:mm`。
- 默认跟随系统时区（`System.UtcOffset`），可手动填时区偏移覆盖。
- 点击时间复制完整时间戳（`YYYY-MM-DD HH:mm:ss +08:00`）；消息右键菜单里也有 **复制消息时间**。
- 可选显示秒、可选显示日期。
- 只改界面：不碰提示词和会话历史，前缀缓存命中不受影响。
- 只读插件：不需要特权能力，不联网。

## 要求

- 带 Rune 插件宿主的 OpenCode 桌面端，插件 contract `1.14` 或更高。
- `session.message.footer` 只挂在**助手**回复下面，用户消息气泡这个插件改不了。

## 安装

### 手动

把整个文件夹复制到 OpenCode 插件目录：

```
~/.config/opencode/plugins/turn-time-footer/
```

Windows 上是 `C:\Users\<你>\.config\opencode\plugins\turn-time-footer\`。

重启 OpenCode 桌面端，打开 **设置 → 扩展 → 插件**，允许并开启 **Turn Time**（已经列出来就点 **Reload**）。

### 以包的形式安装（发布之后）

```sh
opencode plugin add github:ALEXLZN7/opencode-turn-time-footer
# 或者 npm publish 之后
opencode plugin add opencode-turn-time-footer
```

## 设置

**设置 → 扩展 → 插件 → Turn Time**：

| 设置 | 默认 | 说明 |
| --- | --- | --- |
| 时区偏移 | 自动（系统时区） | 留空跟随系统时区；也可填 `+08:00`、`480`、`UTC+9`、`-05:30`，按回车保存。 |
| 智能日期 | 开 | 今天只显示时间，昨天显示“昨天”，更早显示年月日。 |
| 显示秒 | 关 | 加上 `:ss`。 |
| 显示日期 | 开 | 时间前显示年月日；关掉只显示时分。 |

也可以在 `opencode.jsonc` 里给首次安装设默认值：

```jsonc
{
  "plugins": [
    {
      "package": "opencode-turn-time-footer",
      "options": { "utcOffset": 480, "smartDate": true, "showSeconds": false, "showDate": true }
    }
  ]
}
```

在应用里改过的值会被持久保存，之后优先于上面的默认值。

## 实现说明

- 用 `ctx.AddSlot({ at: "session.message.footer" })` 渲染一行可点击的 `ui.row` + `ui.text`。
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

MIT
