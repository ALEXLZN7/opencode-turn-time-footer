"use strict"

const DEFAULT_PREFS = Object.freeze({
  utcOffset: null, // null means follow the system time zone
  showSeconds: false,
  showDate: true,
  smartDate: true,
})

function pad(n) {
  return String(n).padStart(2, "0")
}

// Minutes east of UTC from a number ("480") or a string ("+08:00", "UTC+9", "-05:30").
// An empty string means "follow the system time zone" and reads as null; invalid input also returns null.
function parseOffset(value) {
  if (value === null || value === undefined) return null
  if (typeof value === "number" && Number.isFinite(value)) {
    const n = Math.trunc(value)
    return Math.abs(n) <= 14 * 60 ? n : null
  }
  if (typeof value !== "string") return null
  const s = value.trim()
  if (!s) return null
  if (/^\d+$/.test(s)) {
    const n = Number(s)
    return n <= 14 * 60 ? n : null
  }
  if (/^[+-]\d{1,2}$/.test(s)) {
    const h = Number(s)
    return Math.abs(h) <= 14 ? h * 60 : null
  }
  if (/^[+-]\d{3,4}$/.test(s)) {
    const n = Number(s)
    return Math.abs(n) <= 14 * 60 ? n : null
  }
  const m = /^(?:utc|gmt)?\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?$/i.exec(s)
  if (!m) return null
  const hours = Number(m[2])
  const minutes = Number(m[3] || 0)
  if (hours > 14 || minutes > 59) return null
  const total = hours * 60 + minutes
  if (total > 14 * 60) return null
  return m[1] === "-" ? -total : total
}

function formatOffset(minutes) {
  const sign = minutes < 0 ? "-" : "+"
  const abs = Math.abs(minutes)
  return sign + pad(Math.floor(abs / 60)) + ":" + pad(abs % 60)
}

// Minutes to add to UTC for `ms`: the explicit preference when set, else the system offset
// (`System.UtcOffset(ms)` in seconds) rounded to the minute.
function offsetMinutesAt(prefs, systemOffsetSeconds) {
  const p = Object.assign({}, DEFAULT_PREFS, prefs || {})
  if (typeof p.utcOffset === "number" && Number.isFinite(p.utcOffset)) return Math.trunc(p.utcOffset)
  if (typeof systemOffsetSeconds === "number" && Number.isFinite(systemOffsetSeconds)) {
    return Math.round(systemOffsetSeconds / 60)
  }
  return 0
}

// Start of the local day containing `ms`, as a whole number of days since the epoch.
// Rune's JavaScript runtime reports UTC for Date's local getters, so the offset is applied
// to the timestamp and every field is read with getUTC*.
function dayIndex(ms, offsetMinutes) {
  const t = new Date(ms + offsetMinutes * 60000)
  return Math.floor(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) / 86400000)
}

function timeText(ms, offsetMinutes, showSeconds) {
  const t = new Date(ms + offsetMinutes * 60000)
  return (
    pad(t.getUTCHours()) +
    ":" +
    pad(t.getUTCMinutes()) +
    (showSeconds === true ? ":" + pad(t.getUTCSeconds()) : "")
  )
}

function dateText(ms, offsetMinutes) {
  const t = new Date(ms + offsetMinutes * 60000)
  return t.getUTCFullYear() + "/" + pad(t.getUTCMonth() + 1) + "/" + pad(t.getUTCDate())
}

// Full date and time in the fixed YYYY/MM/DD HH:mm format.
function formatStamp(ms, prefs) {
  const p = Object.assign({}, DEFAULT_PREFS, prefs || {})
  const offset = offsetMinutesAt(p)
  const prefix = p.showDate === false ? "" : dateText(ms, offset) + " "
  return prefix + timeText(ms, offset, p.showSeconds === true)
}

// What the footer shows. Today: "15:55". Yesterday: "<relativeDay(-1)> 15:55". Older: "2026/12/25 15:55".
// `options`: { prefs, offsetMinutes, now, relativeDay?(days) => string | null }
function formatDisplay(ms, options) {
  const o = options || {}
  const p = Object.assign({}, DEFAULT_PREFS, o.prefs || {})
  const offset =
    typeof o.offsetMinutes === "number" && Number.isFinite(o.offsetMinutes)
      ? Math.trunc(o.offsetMinutes)
      : 0
  const time = timeText(ms, offset, p.showSeconds === true)
  if (p.showDate === false) return time
  if (p.smartDate !== false && typeof o.now === "number" && Number.isFinite(o.now)) {
    const pastDays = dayIndex(o.now, offset) - dayIndex(ms, offset)
    if (pastDays === 0) return time
    if (pastDays === 1) {
      // I18n.RelativeDay(-1) is "yesterday".
      const label = typeof o.relativeDay === "function" ? o.relativeDay(-1) : null
      if (label) return label + " " + time
    }
  }
  return dateText(ms, offset) + " " + time
}

// Full timestamp for copying: YYYY-MM-DD HH:mm:ss plus the UTC offset, e.g. 2026-12-27 16:13:05 +08:00.
function formatFull(ms, offsetMinutes) {
  const offset =
    typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes)
      ? Math.trunc(offsetMinutes)
      : 0
  const t = new Date(ms + offset * 60000)
  return (
    t.getUTCFullYear() +
    "-" +
    pad(t.getUTCMonth() + 1) +
    "-" +
    pad(t.getUTCDate()) +
    " " +
    pad(t.getUTCHours()) +
    ":" +
    pad(t.getUTCMinutes()) +
    ":" +
    pad(t.getUTCSeconds()) +
    " " +
    formatOffset(offset)
  )
}

module.exports = {
  DEFAULT_PREFS,
  parseOffset,
  formatOffset,
  offsetMinutesAt,
  dayIndex,
  formatStamp,
  formatDisplay,
  formatFull,
}
