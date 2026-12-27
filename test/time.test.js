"use strict"

const test = require("node:test")
const assert = require("node:assert/strict")
const { parseOffset, formatOffset, formatStamp } = require("../time.js")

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

test("parseOffset rejects garbage and out-of-range values", () => {
  assert.equal(parseOffset("abc"), null)
  assert.equal(parseOffset(""), null)
  assert.equal(parseOffset(null), null)
  assert.equal(parseOffset(900), null)
  assert.equal(parseOffset("+15:00"), null)
  assert.equal(parseOffset("+08:60"), null)
})

test("formatOffset prints signed hours and minutes", () => {
  assert.equal(formatOffset(480), "+08:00")
  assert.equal(formatOffset(-330), "-05:30")
  assert.equal(formatOffset(0), "+00:00")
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
