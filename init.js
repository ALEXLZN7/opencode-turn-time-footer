"use strict"

const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")
const {
  parseOffset,
  formatOffset,
  offsetMinutesAt,
  formatDisplay,
  formatFull,
} = require("./time.js")

module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server")
  const Timeline = ctx.GetService("Timeline")
  const Store = ctx.GetService("Store")
  const I18n = ctx.GetService("I18n")
  const Toast = ctx.GetService("Toast")
  const System = ctx.GetService("System")

  const options = ctx.options || {}
  const initial = {
    utcOffset: parseOffset(options.utcOffset), // null = follow the system time zone
    showSeconds: options.showSeconds === true,
    showDate: options.showDate !== false,
    smartDate: options.smartDate !== false,
  }
  const prefs = Store.Value("prefs", initial)

  function current() {
    return Object.assign({}, initial, prefs.Get() || {})
  }

  let warned = false
  function warnOnce(err) {
    if (warned) return
    warned = true
    console.warn(
      "[turn-time-footer] could not read the message time:",
      err && err.message ? err.message : String(err),
    )
  }

  function offsetFor(ms, p) {
    let systemSeconds
    if (typeof p.utcOffset !== "number") {
      try {
        systemSeconds = System.UtcOffset(ms)
      } catch (err) {
        warnOnce(err)
      }
    }
    return offsetMinutesAt(p, systemSeconds)
  }

  function timeOf(sessionId, messageId, completed) {
    try {
      const path =
        "/api/session/" +
        Server.EncodeUri(sessionId) +
        "/message/" +
        Server.EncodeUri(messageId)
      const res = Server.Resource(path, completed ? "done" : "live")
      const data = res && res.json && res.json.data
      if (data && data.time) {
        const t = data.time.completed != null ? data.time.completed : data.time.created
        if (t) return t
      }
    } catch (err) {
      warnOnce(err)
    }
    try {
      const turns = Timeline.Turns(sessionId) || []
      for (let i = 0; i < turns.length; i++) {
        const turn = turns[i]
        if (turn.messageId === messageId && turn.timestamp) return turn.timestamp
      }
    } catch (err) {
      warnOnce(err)
    }
    return 0
  }

  function copyTime(ms, p) {
    const offset = offsetFor(ms, p)
    const full = formatFull(ms, offset)
    System.CopyText(full)
    Toast.Success(I18n.T("toast.copied"), full)
  }

  const TEXT = Object.freeze({ size: 12, color: "text-weak", tabular: true })
  const PRESSABLE = Object.freeze({ gap: 4, align: "center", cursor: "pointer" })

  ctx.AddSlot({
    id: "footer-time",
    at: "session.message.footer",
    order: 100,
    render: (view, props) => {
      if (!props.sessionId || !props.messageId) return null
      const ms = timeOf(props.sessionId, props.messageId, props.completed)
      if (!ms) return null
      const p = current()
      const offset = offsetFor(ms, p)
      const text = formatDisplay(ms, {
        prefs: p,
        offsetMinutes: offset,
        now: System.Now(),
        relativeDay: (days) => I18n.RelativeDay(days),
      })
      const full = formatFull(ms, offset)
      const locale = I18n.Locale().id
      const version = [ms, offset, text, locale, prefs.Version()].join(":")
      // The footer slot is a stretching column, so a bare pressable row fills the whole
      // line. The wrapper stays full width while the row hugs the text.
      return view.Memo("turn-time:" + props.messageId, version, () =>
        ui.box({ key: "turn-time-wrap", w: "full", align: "start" }, [
          ui.row(
            PRESSABLE,
            {
              key: "turn-time-row",
              help: I18n.T("help.copy", { time: full }),
              onPress: view.Handler(() => copyTime(ms, current())),
            },
            [ui.text(text, TEXT)],
          ),
        ]),
      )
    },
  })

  ctx.AddMenuItem({
    menu: "session.message",
    id: "copy-time",
    title: I18n.T("menu.copyTime"),
    order: 100,
    when: (messageId, context) => Boolean(messageId && context && context.role === "assistant"),
    run: (messageId, context) => {
      if (!messageId || !context || !context.sessionId) return
      const ms = timeOf(context.sessionId, messageId, true)
      if (!ms) return
      copyTime(ms, current())
    },
  })

  const offsetEditor = ctx.CreateEditor(
    typeof current().utcOffset === "number" ? formatOffset(current().utcOffset) : "",
  )

  ctx.AddSetting({
    id: "utc-offset",
    title: I18n.T("setting.timezone.title"),
    description: I18n.T("setting.timezone.desc"),
    keywords: "timezone utc offset gmt 时区",
    render: (view) =>
      ui.field({
        editor: offsetEditor,
        placeholder: I18n.T("setting.timezone.placeholder"),
        onSubmit: view.Handler((event) => {
          const text = event && typeof event.text === "string" ? event.text : offsetEditor.Text()
          const trimmed = String(text || "").trim()
          let value = null
          if (trimmed !== "") {
            value = parseOffset(trimmed)
            if (value === null) {
              Toast.Error(I18n.T("error.offset"))
              return
            }
          }
          const next = Object.assign({}, current(), { utcOffset: value })
          prefs.Set(next)
          offsetEditor.SetText(value === null ? "" : formatOffset(value))
          Toast.Success(
            I18n.T("toast.saved"),
            value === null ? I18n.T("toast.auto") : formatOffset(value),
          )
        }),
      }),
  })

  ctx.AddSetting({
    id: "smart-date",
    title: I18n.T("setting.smart.title"),
    description: I18n.T("setting.smart.desc"),
    keywords: "smart date today yesterday 今天 昨天",
    render: (view) =>
      ui.switch({
        checked: current().smartDate !== false,
        onChange: view.Handler((event) => {
          prefs.Set(Object.assign({}, current(), { smartDate: event.checked === true }))
        }),
      }),
  })

  ctx.AddSetting({
    id: "show-seconds",
    title: I18n.T("setting.seconds.title"),
    description: I18n.T("setting.seconds.desc"),
    keywords: "seconds 秒",
    render: (view) =>
      ui.switch({
        checked: current().showSeconds === true,
        onChange: view.Handler((event) => {
          prefs.Set(Object.assign({}, current(), { showSeconds: event.checked === true }))
        }),
      }),
  })

  ctx.AddSetting({
    id: "show-date",
    title: I18n.T("setting.date.title"),
    description: I18n.T("setting.date.desc"),
    keywords: "date 日期 年月日",
    render: (view) =>
      ui.switch({
        checked: current().showDate !== false,
        onChange: view.Handler((event) => {
          prefs.Set(Object.assign({}, current(), { showDate: event.checked === true }))
        }),
      }),
  })
})
