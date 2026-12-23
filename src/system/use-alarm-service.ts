import { useEffect, useRef } from 'react'
import { alarmStore, dueAlarms, formatDuration, timerStore } from '../lib/alarms'
import { dueReminders, eventStore } from '../lib/events'
import { playSound } from '../lib/sound'
import { useSettings } from './settings-context'
import { useShell } from './shell-context'

const CHECK_MS = 500

export const useAlarmService = () => {
    const { ask, notify, phase } = useShell()
    const awake = useRef(false)
    awake.current = phase === 'desktop' || phase === 'lock'
    const { settings } = useSettings()
    const volume = useRef(0)
    volume.current = settings.muted ? 0 : settings.volume

    useEffect(() => {
        let previous = new Date()

        const ring = async (message: string) => {
            playSound('alarm', volume.current)
            const repeat = setInterval(() => playSound('alarm', volume.current), 2000)
            await ask({ title: 'Alarms & Clock', message, buttons: ['Dismiss'] })
            clearInterval(repeat)
        }

        const check = () => {
            if (!awake.current) return
            const now = new Date()
            const due = dueAlarms(alarmStore.get(), previous, now)
            previous = now
            if (due.length) {
                const finished = due.filter((alarm) => !alarm.days.length).map((alarm) => alarm.id)
                alarmStore.set((list) => list.map((alarm) => (finished.includes(alarm.id) ? { ...alarm, enabled: false } : alarm)))
                due.forEach((alarm) => ring(`${alarm.label} (${alarm.time})`))
            }
            const reminders = dueReminders(eventStore.get(), now)
            if (reminders.length) {
                const ids = reminders.map((event) => event.id)
                eventStore.set((list) => list.map((event) => (ids.includes(event.id) ? { ...event, reminded: true } : event)))
                reminders.forEach((event) => notify({ appId: 'calendar', title: event.title, body: `Starts at ${event.time}` }))
            }
            const timer = timerStore.get()
            if (timer.endsAt !== null && timer.endsAt <= now.getTime()) {
                timerStore.set((value) => ({ ...value, endsAt: null, remaining: value.duration }))
                ring(`Your ${formatDuration(timer.duration)} timer is done.`)
            }
        }

        const interval = setInterval(check, CHECK_MS)
        return () => clearInterval(interval)
    }, [ask, notify])
}
