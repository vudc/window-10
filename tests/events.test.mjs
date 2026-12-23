import assert from 'node:assert/strict'
import test from 'node:test'
import { dueReminders, eventsOn, nextEvent } from '../src/lib/events.ts'

const event = (title, date, time = '', reminded = false) => ({ id: title, title, date, time, color: '', reminded })
const now = new Date(2026, 11, 24, 9, 0, 0)

test('events are listed by time, with all-day events first', () => {
    const list = [event('late', '2026-12-24', '18:00'), event('all day', '2026-12-24'), event('other', '2026-12-25')]
    assert.deepEqual(
        eventsOn(list, now).map((e) => e.title),
        ['all day', 'late']
    )
})

test('the next event skips the past and keeps all-day events for today', () => {
    assert.equal(nextEvent([event('past', '2026-12-24', '08:00'), event('soon', '2026-12-24', '10:00')], now).title, 'soon')
    assert.equal(nextEvent([event('today', '2026-12-24')], now).title, 'today')
    assert.equal(nextEvent([event('yesterday', '2026-12-23')], now), undefined)
})

test('reminders fire once, on time or a little late', () => {
    assert.equal(dueReminders([event('a', '2026-12-24', '09:00')], now).length, 1)
    assert.equal(dueReminders([event('a', '2026-12-24', '09:00', true)], now).length, 0)
    assert.equal(dueReminders([event('a', '2026-12-24', '09:01')], now).length, 0)
    assert.equal(dueReminders([event('a', '2026-12-24', '06:00')], now).length, 0)
})
