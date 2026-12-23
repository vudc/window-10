import cn from 'classnames'
import { useEffect, useState } from 'react'
import { formatDuration, timerStore } from '../../lib/alarms'
import styles from './clock.module.scss'

const UNITS = [
    { label: 'Hours', factor: 3600000, max: 23 },
    { label: 'Minutes', factor: 60000, max: 59 },
    { label: 'Seconds', factor: 1000, max: 59 }
]
const REFRESH_MS = 200

const TimerTab = () => {
    const timer = timerStore.use()
    const [now, setNow] = useState(Date.now)
    const running = timer.endsAt !== null

    useEffect(() => {
        if (!running) return
        setNow(Date.now())
        const interval = setInterval(() => setNow(Date.now()), REFRESH_MS)
        return () => clearInterval(interval)
    }, [running])

    const left = running ? Math.max(0, timer.endsAt - now) : timer.remaining
    const setPart = (factor: number, max: number, value: number) => {
        const current = Math.floor(timer.duration / factor) % (max + 1)
        const duration = timer.duration + (Math.max(0, Math.min(max, value || 0)) - current) * factor
        timerStore.set(() => ({ endsAt: null, remaining: duration, duration }))
    }

    return (
        <>
            <div className={styles.big} role="timer">
                {formatDuration(left)}
            </div>
            <div className={styles.controls}>
                <button
                    className={cn(styles.button, styles.primary)}
                    disabled={!running && timer.remaining <= 0}
                    onClick={() =>
                        timerStore.set((value) =>
                            running
                                ? { ...value, endsAt: null, remaining: Math.max(0, value.endsAt - Date.now()) }
                                : { ...value, endsAt: Date.now() + value.remaining }
                        )
                    }
                >
                    {running ? 'Pause' : 'Start'}
                </button>
                <button
                    className={styles.button}
                    onClick={() => timerStore.set((value) => ({ ...value, endsAt: null, remaining: value.duration }))}
                >
                    Reset
                </button>
            </div>
            {!running && (
                <div className={styles.form} style={{ justifyContent: 'center' }}>
                    {UNITS.map(({ label, factor, max }) => (
                        <label key={label}>
                            {label}{' '}
                            <input
                                type="number"
                                min={0}
                                max={max}
                                value={Math.floor(timer.duration / factor) % (max + 1)}
                                onChange={(event) => setPart(factor, max, Number(event.target.value))}
                            />
                        </label>
                    ))}
                </div>
            )}
        </>
    )
}

export default TimerTab
