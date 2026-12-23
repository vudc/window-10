import { createStore } from './store'

export interface Alarm {
    id: number
    label: string
    time: string
    days: number[]
    enabled: boolean
}

export interface Timer {
    endsAt: number | null
    remaining: number
    duration: number
}

export const alarmStore = createStore<Alarm[]>('alarms', [])
export const timerStore = createStore<Timer>('timer', { endsAt: null, remaining: 5 * 60000, duration: 5 * 60000 })

export const formatDuration = (milliseconds: number, precise = false) => {
    const total = precise ? milliseconds : Math.ceil(milliseconds / 1000) * 1000
    const parts = [Math.floor(total / 3600000), Math.floor(total / 60000) % 60, Math.floor(total / 1000) % 60]
    const text = parts.map((part) => String(part).padStart(2, '0')).join(':')
    return precise ? `${text}.${String(Math.floor((total % 1000) / 10)).padStart(2, '0')}` : text
}

const minuteOf = (date: Date) => Math.floor(date.getTime() / 60000)

const occursAt = (alarm: Alarm, date: Date) => {
    const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    return alarm.time === time && (alarm.days.length === 0 || alarm.days.includes(date.getDay()))
}

const MAX_CATCH_UP_MINUTES = 60

export const dueAlarms = (alarms: Alarm[], previous: Date, now: Date) => {
    const last = minuteOf(now)
    const first = Math.max(minuteOf(previous) + 1, last - MAX_CATCH_UP_MINUTES)
    const minutes = Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => new Date((first + index) * 60000))
    return alarms.filter((alarm) => alarm.enabled && minutes.some((minute) => occursAt(alarm, minute)))
}
