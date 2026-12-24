import assert from 'node:assert/strict'
import test from 'node:test'
import { dueAlarms, formatDuration } from '../src/lib/alarms.ts'

const alarm = (time, days = [], enabled = true) => ({ id: 1, label: '', time, days, enabled })
const at = (h, m, s = 0) => new Date(2026, 11, 24, h, m, s)

test('an alarm rings once, in the minute it is set for', () => {
    assert.equal(dueAlarms([alarm('07:30')], at(7, 29, 59), at(7, 30, 0)).length, 1)
    assert.equal(dueAlarms([alarm('07:30')], at(7, 30, 0), at(7, 30, 1)).length, 0)
    assert.equal(dueAlarms([alarm('07:30', [], false)], at(7, 29, 59), at(7, 30, 0)).length, 0)
})

test('alarms missed while the tab slept still ring, but not from long ago', () => {
    assert.equal(dueAlarms([alarm('07:30')], at(7, 10), at(7, 45)).length, 1)
    assert.equal(dueAlarms([alarm('07:30')], at(3, 0), at(12, 0)).length, 0)
})

test('repeating alarms respect their days', () => {
    assert.equal(dueAlarms([alarm('07:30', [4])], at(7, 29), at(7, 30)).length, 1)
    assert.equal(dueAlarms([alarm('07:30', [1, 5])], at(7, 29), at(7, 30)).length, 0)
})

test('durations round up for timers and show hundredths for stopwatches', () => {
    assert.equal(formatDuration(59001), '00:01:00')
    assert.equal(formatDuration(3723450, true), '01:02:03.45')
})
