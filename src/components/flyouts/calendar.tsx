import cn from 'classnames'
import { useState } from 'react'
import { isSameDay, monthGrid } from '../../lib/calendar'
import { formatLongDate, formatTime } from '../../lib/clock'
import { dateKey, eventsOn, eventStore } from '../../lib/events'
import { formatEventTime } from '../../apps/calendar/format-event-time'
import { useWindowsApi } from '../../system/windows-context'
import { useSettings } from '../../system/settings-context'
import { useNow } from '../../system/use-now'
import Glyph from '../glyph'
import styles from './flyouts.module.scss'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

const Calendar = () => {
    const now = useNow()
    const { settings } = useSettings()
    const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
    const [chosen, setChosen] = useState(now)
    const events = eventStore.use()
    const { launch } = useWindowsApi()
    const agenda = eventsOn(events, chosen)
    const shift = (delta: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))

    return (
        <div className={cn(styles.flyout, styles.calendar)} data-flyout aria-label="Calendar">
            <div className={styles.clock}>{formatTime(now, settings.clock24, true)}</div>
            <button
                className={styles.today}
                style={{ width: '100%', textAlign: 'left' }}
                onClick={() => {
                    setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
                    setChosen(now)
                }}
            >
                {formatLongDate(now)}, {now.getFullYear()}
            </button>
            <div className={styles.month}>
                <span>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                <span>
                    <button aria-label="Previous month" onClick={() => shift(-1)}>
                        <Glyph name="chevronUp" size={14} />
                    </button>
                    <button aria-label="Next month" onClick={() => shift(1)}>
                        <Glyph name="chevronDown" size={14} />
                    </button>
                </span>
            </div>
            <div className={styles.days}>
                {WEEKDAYS.map((day) => (
                    <span key={day}>{day}</span>
                ))}
                {monthGrid(month.getFullYear(), month.getMonth()).map(({ date, inMonth }) => (
                    <button
                        key={date.toDateString()}
                        aria-label={date.toDateString()}
                        aria-current={isSameDay(date, now) ? 'date' : undefined}
                        className={cn({
                            [styles.outside]: !inMonth,
                            [styles.current]: isSameDay(date, now),
                            [styles.chosen]: isSameDay(date, chosen)
                        })}
                        onClick={() => setChosen(date)}
                    >
                        {date.getDate()}
                        {eventsOn(events, date).length > 0 && <span className={styles.dot} />}
                    </button>
                ))}
            </div>
            <div className={styles.agenda}>
                {agenda.length === 0 && <p>No events on {formatLongDate(chosen)}</p>}
                {agenda.map((event) => (
                    <p key={event.id}>
                        {formatEventTime(event.time, settings.clock24)}: {event.title}
                    </p>
                ))}
                <button
                    className={styles.link}
                    style={{ padding: '6px 0 0' }}
                    onClick={() => launch('calendar', { date: dateKey(chosen) })}
                >
                    Open Calendar
                </button>
            </div>
        </div>
    )
}

export default Calendar
