"use strict"

const DEFAULT_PREFS = Object.freeze({
  utcOffset: 480,
  showSeconds: false,
  showDate: true,
})

function pad(n) {
  return String(n).padStart(2, "0")
}

// Minutes east of UTC from a number ("480") or a string ("+08:00", "UTC+9", "-05:30").
// Returns null when the value is not a valid offset.
function parseOffset(value) {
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

// Rune's JavaScript runtime reports UTC for Date's local getters, so the offset is
// applied to the timestamp and every field is read with getUTC*.
function formatStamp(ms, prefs) {
  const opts = Object.assign({}, DEFAULT_PREFS, prefs || {})
  const offset =
    typeof opts.utcOffset === "number" && Number.isFinite(opts.utcOffset)
      ? Math.trunc(opts.utcOffset)
      : DEFAULT_PREFS.utcOffset
  const t = new Date(ms + offset * 60000)
  const datePart =
    opts.showDate === false
      ? ""
      : t.getUTCFullYear() + "/" + pad(t.getUTCMonth() + 1) + "/" + pad(t.getUTCDate()) + " "
  const timePart =
    pad(t.getUTCHours()) +
    ":" +
    pad(t.getUTCMinutes()) +
    (opts.showSeconds === true ? ":" + pad(t.getUTCSeconds()) : "")
  return datePart + timePart
}

module.exports = { DEFAULT_PREFS, parseOffset, formatOffset, formatStamp }
