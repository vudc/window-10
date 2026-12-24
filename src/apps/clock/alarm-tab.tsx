import cn from 'classnames'
import { FormEvent, useState } from 'react'
import Glyph from '../../components/glyph'
import { Alarm, alarmStore } from '../../lib/alarms'
import { formatTime } from '../../lib/clock'
import { useSettings } from '../../system/settings-context'
import styles from './clock.module.scss'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const describeDays = (days: number[]) => {
    if (!days.length) return 'Only once'
    if (days.length === 7) return 'Every day'
    return [...days]
        .sort()
        .map((day) => DAYS[day].slice(0, 3))
        .join(', ')
}

const AlarmTab = () => {
    const alarms = alarmStore.use()
    const { settings } = useSettings()
    const [time, setTime] = useState('07:00')
    const [label, setLabel] = useState('')
    const [days, setDays] = useState<number[]>([])

    const add = (event: FormEvent) => {
        event.preventDefault()
        if (!time) return
        alarmStore.set((list) => [...list, { id: Date.now(), time, days, label: label.trim() || 'Alarm', enabled: true }])
        setLabel('')
        setDays([])
    }

    const update = (id: number, change: Partial<Alarm>) =>
        alarmStore.set((list) => list.map((alarm) => (alarm.id === id ? { ...alarm, ...change } : alarm)))

    const display = (value: string) => {
        const [hours, minutes] = value.split(':').map(Number)
        return formatTime(new Date(2000, 0, 1, hours, minutes), settings.clock24)
    }

    return (
        <>
            <form className={styles.form} onSubmit={add}>
                <input type="time" aria-label="Alarm time" value={time} onChange={(event) => setTime(event.target.value)} />
                <input aria-label="Alarm name" placeholder="Alarm name" value={label} onChange={(event) => setLabel(event.target.value)} />
                <div className={styles.days}>
                    {DAYS.map((day, index) => (
                        <button
                            type="button"
                            key={day}
                            aria-label={day}
                            aria-pressed={days.includes(index)}
                            onClick={() => setDays(days.includes(index) ? days.filter((item) => item !== index) : [...days, index])}
                        >
                            {day[0]}
                        </button>
                    ))}
                </div>
                <button className={cn(styles.button, styles.primary)}>Add</button>
            </form>
            {alarms.length === 0 && <p className={styles.empty}>You have no alarms.</p>}
            {alarms.map((alarm) => (
                <div key={alarm.id} className={cn(styles.alarm, { [styles.off]: !alarm.enabled })}>
                    <div>
                        <strong>{display(alarm.time)}</strong>
                        <small>
                            {alarm.label}, {describeDays(alarm.days)}
                        </small>
                    </div>
                    <button
                        role="switch"
                        aria-checked={alarm.enabled}
                        aria-label={`${alarm.label} on or off`}
                        className={cn(styles.button, { [styles.primary]: alarm.enabled })}
                        onClick={() => update(alarm.id, { enabled: !alarm.enabled })}
                    >
                        {alarm.enabled ? 'On' : 'Off'}
                    </button>
                    <button
                        className={styles.icon}
                        aria-label={`Delete ${alarm.label}`}
                        onClick={() => alarmStore.set((list) => list.filter((item) => item.id !== alarm.id))}
                    >
                        <Glyph name="trash" />
                    </button>
                </div>
            ))}
            <p className={styles.empty}>Alarms ring while this page is open, even if the app is closed.</p>
        </>
    )
}

export default AlarmTab
