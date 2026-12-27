"use strict"

const plugin = require("@opencode/plugin")
const ui = require("@opencode/ui")
const { parseOffset, formatOffset, formatStamp } = require("./time.js")

module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server")
  const Timeline = ctx.GetService("Timeline")
  const Store = ctx.GetService("Store")
  const I18n = ctx.GetService("I18n")
  const Toast = ctx.GetService("Toast")

  const options = ctx.options || {}
  const fromOptions = parseOffset(options.utcOffset)
  const initial = {
    utcOffset: fromOptions === null ? 480 : fromOptions,
    showSeconds: options.showSeconds === true,
    showDate: options.showDate !== false,
  }
  const prefs = Store.Value("prefs", initial)

  let warned = false
  function warnOnce(err) {
    if (warned) return
    warned = true
    console.warn(
      "[turn-time-footer] could not read the message time:",
      err && err.message ? err.message : String(err),
    )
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

  const TEXT = Object.freeze({ size: 12, color: "text-weak", tabular: true })

  ctx.AddSlot({
    id: "footer-time",
    at: "session.message.footer",
    order: 100,
    render: (view, props) => {
      if (!props.sessionId || !props.messageId) return null
      const ms = timeOf(props.sessionId, props.messageId, props.completed)
      if (!ms) return null
      const p = prefs.Get()
      const text = formatStamp(ms, p)
      const version = ms + ":" + prefs.Version()
      return view.Memo("turn-time:" + props.messageId, version, () => ui.text(text, TEXT))
    },
  })

  const offsetEditor = ctx.CreateEditor(formatOffset(prefs.Get().utcOffset))

  ctx.AddSetting({
    id: "utc-offset",
    title: I18n.T("setting.timezone.title"),
    description: I18n.T("setting.timezone.desc"),
    keywords: "timezone utc offset gmt 时区",
    render: (view) =>
      ui.field({
        editor: offsetEditor,
        placeholder: "+08:00",
        onSubmit: view.Handler((event) => {
          const text = event && typeof event.text === "string" ? event.text : offsetEditor.Text()
          const parsed = parseOffset(text)
          if (parsed === null) {
            Toast.Error(I18n.T("error.offset"))
            return
          }
          const next = Object.assign({}, prefs.Get(), { utcOffset: parsed })
          prefs.Set(next)
          offsetEditor.SetText(formatOffset(parsed))
          Toast.Success(I18n.T("toast.saved", { value: formatOffset(parsed) }))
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
        checked: prefs.Get().showSeconds === true,
        onChange: view.Handler((event) => {
          prefs.Set(Object.assign({}, prefs.Get(), { showSeconds: event.checked === true }))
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
        checked: prefs.Get().showDate !== false,
        onChange: view.Handler((event) => {
          prefs.Set(Object.assign({}, prefs.Get(), { showDate: event.checked === true }))
        }),
      }),
  })
})
