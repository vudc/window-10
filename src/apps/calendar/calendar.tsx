import cn from 'classnames'
import { FormEvent, useEffect, useState } from 'react'
import Glyph from '../../components/glyph'
import { isSameDay, monthGrid } from '../../lib/calendar'
import { formatLongDate } from '../../lib/clock'
import { addEvent, dateKey, EVENT_COLORS, eventsOn, eventStore } from '../../lib/events'
import { AppProps } from '../../system/apps'
import { useSettings } from '../../system/settings-context'
import { useNow } from '../../system/use-now'
import { formatEventTime } from './format-event-time'
import shared from '../shared/shared.module.scss'
import styles from './calendar.module.scss'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SHOWN_PER_DAY = 3

const parseDay = (value?: string) => (value ? new Date(`${value}T00:00:00`) : new Date())

const Calendar = ({ payload }: AppProps) => {
    const now = useNow()
    const events = eventStore.use()
    const { settings } = useSettings()
    const [chosen, setChosen] = useState(() => parseDay(payload.date))
    const [month, setMonth] = useState(() => new Date(chosen.getFullYear(), chosen.getMonth(), 1))
    const [title, setTitle] = useState('')
    const [time, setTime] = useState('')
    const [color, setColor] = useState(EVENT_COLORS[0])

    const choose = (date: Date) => {
        setChosen(date)
        setMonth(new Date(date.getFullYear(), date.getMonth(), 1))
    }

    useEffect(() => {
        if (payload.date) choose(parseDay(payload.date))
    }, [payload])

    const shift = (delta: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))

    const submit = (event: FormEvent) => {
        event.preventDefault()
        if (!title.trim()) return
        addEvent({ title: title.trim(), time, color, date: dateKey(chosen) })
        setTitle('')
        setTime('')
    }

    const agenda = eventsOn(events, chosen)

    return (
        <div className={styles.calendar} tabIndex={-1} data-autofocus>
            <div className={styles.month}>
                <header>
                    <h1>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h1>
                    <button onClick={() => choose(new Date())}>Today</button>
                    <button aria-label="Previous month" onClick={() => shift(-1)}>
                        <Glyph name="chevronUp" size={14} />
                    </button>
                    <button aria-label="Next month" onClick={() => shift(1)}>
                        <Glyph name="chevronDown" size={14} />
                    </button>
                </header>
                <div className={styles.weekdays}>
                    {WEEKDAYS.map((day) => (
                        <span key={day}>{day.slice(0, 3)}</span>
                    ))}
                </div>
                <div className={styles.grid}>
                    {monthGrid(month.getFullYear(), month.getMonth()).map(({ date, inMonth }) => {
                        const items = eventsOn(events, date)
                        return (
                            <button
                                key={dateKey(date)}
                                aria-label={`${date.toDateString()}, ${items.length} events`}
                                aria-pressed={isSameDay(date, chosen)}
                                className={cn(styles.day, {
                                    [styles.outside]: !inMonth,
                                    [styles.today]: isSameDay(date, now),
                                    [styles.chosen]: isSameDay(date, chosen)
                                })}
                                onClick={() => setChosen(date)}
                            >
                                <b>{date.getDate()}</b>
                                {items.slice(0, SHOWN_PER_DAY).map((item) => (
                                    <i key={item.id} style={{ background: item.color }}>
                                        {item.title}
                                    </i>
                                ))}
                                {items.length > SHOWN_PER_DAY && <small>+{items.length - SHOWN_PER_DAY} more</small>}
                            </button>
                        )
                    })}
                </div>
            </div>
            <aside className={styles.agenda}>
                <h2>{formatLongDate(chosen)}</h2>
                <form onSubmit={submit}>
                    <input
                        aria-label="Event name"
                        placeholder="Add an event"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                    />
                    <input type="time" aria-label="Event time" value={time} onChange={(event) => setTime(event.target.value)} />
                    <div className={styles.colors}>
                        {EVENT_COLORS.map((item) => (
                            <button
                                type="button"
                                key={item}
                                aria-label={`Event color ${item}`}
                                aria-pressed={color === item}
                                style={{ background: item }}
                                onClick={() => setColor(item)}
                            />
                        ))}
                    </div>
                    <button className={shared.button} disabled={!title.trim()}>
                        Save
                    </button>
                </form>
                {agenda.length === 0 && <p>No events.</p>}
                {agenda.map((event) => (
                    <div key={event.id} className={styles.event} style={{ borderColor: event.color }}>
                        <div>
                            {event.title}
                            <small>{formatEventTime(event.time, settings.clock24)}</small>
                        </div>
                        <button
                            aria-label={`Delete ${event.title}`}
                            onClick={() => eventStore.set((list) => list.filter((item) => item.id !== event.id))}
                        >
                            <Glyph name="trash" size={14} />
                        </button>
                    </div>
                ))}
            </aside>
        </div>
    )
}

export default Calendar
