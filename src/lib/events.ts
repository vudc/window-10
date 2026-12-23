import { createStore } from './store'

export interface CalendarEvent {
    id: number
    title: string
    date: string
    time: string
    color: string
    reminded: boolean
}

export const EVENT_COLORS = ['#0078d7', '#107c10', '#d83b01', '#8764b8', '#c30052']

export const eventStore = createStore<CalendarEvent[]>('events', [])

export const dateKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const startOf = ({ date, time }: Pick<CalendarEvent, 'date' | 'time'>) => new Date(`${date}T${time || '00:00'}:00`)

export const eventsOn = (events: CalendarEvent[], date: Date) =>
    events.filter((event) => event.date === dateKey(date)).sort((a, b) => a.time.localeCompare(b.time))

export const nextEvent = (events: CalendarEvent[], now: Date) =>
    events
        .filter((event) => (event.time ? startOf(event) >= now : event.date >= dateKey(now)))
        .sort((a, b) => startOf(a).getTime() - startOf(b).getTime())[0]

const MAX_LATE_MS = 60 * 60000

export const dueReminders = (events: CalendarEvent[], now: Date) =>
    events.filter((event) => {
        const late = now.getTime() - startOf(event).getTime()
        return event.time && !event.reminded && late >= 0 && late < MAX_LATE_MS
    })

export const addEvent = (event: Pick<CalendarEvent, 'title' | 'date' | 'time' | 'color'>) =>
    eventStore.set((events) => [...events, { ...event, id: Date.now(), reminded: startOf(event).getTime() < Date.now() }])
