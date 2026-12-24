import { useState } from 'react'
import Glyph from '../../components/glyph'
import AlarmTab from './alarm-tab'
import styles from './clock.module.scss'
import StopwatchTab from './stopwatch-tab'
import TimerTab from './timer-tab'
import WorldTab from './world-tab'

const TABS = [
    { id: 'alarm', label: 'Alarm', icon: 'message', component: AlarmTab },
    { id: 'world', label: 'World Clock', icon: 'globe', component: WorldTab },
    { id: 'timer', label: 'Timer', icon: 'refresh', component: TimerTab },
    { id: 'stopwatch', label: 'Stopwatch', icon: 'clock', component: StopwatchTab }
]

const Clock = () => {
    const [current, setCurrent] = useState(TABS[0].id)
    return (
        <div className={styles.clock}>
            <div className={styles.tabs} role="tablist">
                {TABS.map(({ id, label, icon }) => (
                    <button key={id} role="tab" aria-selected={current === id} onClick={() => setCurrent(id)}>
                        <Glyph name={icon} size={18} />
                        {label}
                    </button>
                ))}
            </div>
            {TABS.map(({ id, component: Tab }) => (
                <div key={id} className={styles.body} hidden={current !== id}>
                    <Tab />
                </div>
            ))}
        </div>
    )
}

export default Clock
