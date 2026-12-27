"use strict"

const test = require("node:test")
const assert = require("node:assert/strict")
const {
  parseOffset,
  formatOffset,
  offsetMinutesAt,
  formatStamp,
  formatDisplay,
  formatFull,
} = require("../time.js")

test("parseOffset accepts minutes, colon and UTC/GMT forms", () => {
  assert.equal(parseOffset(480), 480)
  assert.equal(parseOffset(-300), -300)
  assert.equal(parseOffset("480"), 480)
  assert.equal(parseOffset("+08:00"), 480)
  assert.equal(parseOffset("-05:30"), -330)
  assert.equal(parseOffset("UTC+9"), 540)
  assert.equal(parseOffset("GMT-3"), -180)
  assert.equal(parseOffset("+8"), 480)
})

test("parseOffset treats empty as auto and rejects garbage", () => {
  assert.equal(parseOffset(""), null)
  assert.equal(parseOffset("   "), null)
  assert.equal(parseOffset(null), null)
  assert.equal(parseOffset("abc"), null)
  assert.equal(parseOffset(900), null)
  assert.equal(parseOffset("+15:00"), null)
  assert.equal(parseOffset("+08:60"), null)
})

test("formatOffset prints signed hours and minutes", () => {
  assert.equal(formatOffset(480), "+08:00")
  assert.equal(formatOffset(-330), "-05:30")
  assert.equal(formatOffset(0), "+00:00")
})

test("offsetMinutesAt prefers an explicit offset, else the system offset in seconds", () => {
  assert.equal(offsetMinutesAt({ utcOffset: 480 }, 0), 480)
  assert.equal(offsetMinutesAt({ utcOffset: null }, 28800), 480)
  assert.equal(offsetMinutesAt({ utcOffset: null }, 19800), 330) // +05:30
  assert.equal(offsetMinutesAt({}, -18000), -300)
  assert.equal(offsetMinutesAt({}, undefined), 0)
})

test("formatStamp uses the configured offset, not the runtime zone", () => {
  const at = Date.parse("2026-12-27T07:55:00Z")
  assert.equal(formatStamp(at, { utcOffset: 480 }), "2026/12/27 15:55")
  assert.equal(formatStamp(at, { utcOffset: 0 }), "2026/12/27 07:55")
  assert.equal(formatStamp(at, { utcOffset: -300 }), "2026/12/27 02:55")
})

test("formatStamp handles day rollover", () => {
  const at = Date.parse("2026-01-01T02:00:00Z")
  assert.equal(formatStamp(at, { utcOffset: -300 }), "2025/12/31 21:00")
})

test("formatStamp honours showSeconds and showDate", () => {
  const at = Date.parse("2026-12-27T07:55:09Z")
  assert.equal(formatStamp(at, { utcOffset: 480, showSeconds: true }), "2026/12/27 15:55:09")
  assert.equal(formatStamp(at, { utcOffset: 480, showDate: false }), "15:55")
  assert.equal(
    formatStamp(at, { utcOffset: 480, showDate: false, showSeconds: true }),
    "15:55:09",
  )
})

test("formatDisplay shows time only for today", () => {
  const at = Date.parse("2026-12-27T07:55:00Z")
  const now = Date.parse("2026-12-27T10:00:00Z")
  const prefs = { utcOffset: 480, smartDate: true }
  assert.equal(
    formatDisplay(at, { prefs, offsetMinutes: 480, now, relativeDay: () => "yesterday" }),
    "15:55",
  )
})

test("formatDisplay labels yesterday and falls back when no label exists", () => {
  const at = Date.parse("2026-12-26T07:55:00Z")
  const now = Date.parse("2026-12-27T10:00:00Z")
  const prefs = { utcOffset: 480, smartDate: true }
  assert.equal(
    formatDisplay(at, { prefs, offsetMinutes: 480, now, relativeDay: (d) => (d === -1 ? "昨天" : null) }),
    "昨天 15:55",
  )
  assert.equal(
    formatDisplay(at, { prefs, offsetMinutes: 480, now, relativeDay: () => null }),
    "2026/12/26 15:55",
  )
})

test("formatDisplay shows the date for older days", () => {
  const at = Date.parse("2026-12-25T07:55:00Z")
  const now = Date.parse("2026-12-27T10:00:00Z")
  assert.equal(
    formatDisplay(at, { prefs: { utcOffset: 480 }, offsetMinutes: 480, now, relativeDay: () => "昨天" }),
    "2026/12/25 15:55",
  )
})

test("formatDisplay compares local days, not UTC days", () => {
  // 15:00Z on the 27th is 23:00 local (+08); 16:30Z is 00:30 local on the 28th.
  const at = Date.parse("2026-12-27T15:00:00Z")
  const now = Date.parse("2026-12-27T16:30:00Z")
  assert.equal(
    formatDisplay(at, {
      prefs: { utcOffset: 480, smartDate: true },
      offsetMinutes: 480,
      now,
      relativeDay: (d) => (d === -1 ? "昨天" : null),
    }),
    "昨天 23:00",
  )
})

test("formatDisplay respects smartDate off, showDate off and showSeconds", () => {
  const at = Date.parse("2026-12-27T07:55:09Z")
  const now = Date.parse("2026-12-27T10:00:00Z")
  assert.equal(
    formatDisplay(at, { prefs: { utcOffset: 480, smartDate: false }, offsetMinutes: 480, now }),
    "2026/12/27 15:55",
  )
  assert.equal(
    formatDisplay(at, { prefs: { utcOffset: 480, showDate: false, showSeconds: true }, offsetMinutes: 480, now }),
    "15:55:09",
  )
})

test("formatFull prints an ISO-like timestamp with the offset", () => {
  const at = Date.parse("2026-12-27T07:55:09Z")
  assert.equal(formatFull(at, 480), "2026-12-27 15:55:09 +08:00")
  assert.equal(formatFull(at, -330), "2026-12-27 02:25:09 -05:30")
})
