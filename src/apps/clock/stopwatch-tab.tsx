import cn from 'classnames'
import { useEffect, useState } from 'react'
import { formatDuration } from '../../lib/alarms'
import styles from './clock.module.scss'

const REFRESH_MS = 40

const StopwatchTab = () => {
    const [startedAt, setStartedAt] = useState<number | null>(null)
    const [banked, setBanked] = useState(0)
    const [now, setNow] = useState(0)
    const [laps, setLaps] = useState<number[]>([])
    const running = startedAt !== null
    const elapsed = banked + (running ? Math.max(0, now - startedAt) : 0)

    useEffect(() => {
        if (!running) return
        const interval = setInterval(() => setNow(performance.now()), REFRESH_MS)
        return () => clearInterval(interval)
    }, [running])

    const toggle = () => {
        const time = performance.now()
        setNow(time)
        if (running) setBanked(banked + time - startedAt)
        setStartedAt(running ? null : time)
    }

    const reset = () => {
        setStartedAt(null)
        setBanked(0)
        setLaps([])
    }

    return (
        <>
            <div className={styles.big}>{formatDuration(elapsed, true)}</div>
            <div className={styles.controls}>
                <button className={cn(styles.button, styles.primary)} onClick={toggle}>
                    {running ? 'Stop' : 'Start'}
                </button>
                <button className={styles.button} disabled={!running} onClick={() => setLaps([elapsed, ...laps])}>
                    Lap
                </button>
                <button className={styles.button} disabled={!elapsed} onClick={reset}>
                    Reset
                </button>
            </div>
            <ol className={styles.laps}>
                {laps.map((lap, index) => (
                    <li key={laps.length - index}>
                        <span>Lap {laps.length - index}</span>
                        <span>{formatDuration(lap - (laps[index + 1] ?? 0), true)}</span>
                        <span>{formatDuration(lap, true)}</span>
                    </li>
                ))}
            </ol>
        </>
    )
}

export default StopwatchTab
