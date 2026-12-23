import { useState } from 'react'
import Glyph from '../../components/glyph'
import { createStore } from '../../lib/store'
import { useSettings } from '../../system/settings-context'
import { useNow } from '../../system/use-now'
import styles from './clock.module.scss'

const CITIES = [
    { name: 'Auckland', zone: 'Pacific/Auckland' },
    { name: 'Berlin', zone: 'Europe/Berlin' },
    { name: 'Cairo', zone: 'Africa/Cairo' },
    { name: 'Dubai', zone: 'Asia/Dubai' },
    { name: 'Hanoi', zone: 'Asia/Ho_Chi_Minh' },
    { name: 'London', zone: 'Europe/London' },
    { name: 'Los Angeles', zone: 'America/Los_Angeles' },
    { name: 'New Delhi', zone: 'Asia/Kolkata' },
    { name: 'New York', zone: 'America/New_York' },
    { name: 'Paris', zone: 'Europe/Paris' },
    { name: 'Sao Paulo', zone: 'America/Sao_Paulo' },
    { name: 'Singapore', zone: 'Asia/Singapore' },
    { name: 'Sydney', zone: 'Australia/Sydney' },
    { name: 'Tokyo', zone: 'Asia/Tokyo' }
]

const cityStore = createStore<string[]>('world-clock', ['London', 'New York', 'Tokyo'])

const WorldTab = () => {
    const now = useNow()
    const { settings } = useSettings()
    const chosen = cityStore.use()
    const available = CITIES.filter((city) => !chosen.includes(city.name))
    const [next, setNext] = useState('')
    const candidate = available.find((city) => city.name === next) ?? available[0]
    const hourCycle = settings.clock24 ? 'h23' : 'h12'

    return (
        <>
            {candidate && (
                <div className={styles.form}>
                    <select aria-label="City" value={candidate.name} onChange={(event) => setNext(event.target.value)}>
                        {available.map((city) => (
                            <option key={city.name}>{city.name}</option>
                        ))}
                    </select>
                    <button className={styles.button} onClick={() => cityStore.set((list) => [...list, candidate.name])}>
                        Add city
                    </button>
                </div>
            )}
            {CITIES.filter((city) => chosen.includes(city.name)).map(({ name, zone }) => (
                <div key={name} className={styles.alarm}>
                    <div>
                        <strong>
                            {now.toLocaleTimeString('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit', hourCycle })}
                        </strong>
                        <small>
                            {name}, {now.toLocaleDateString('en-US', { timeZone: zone, weekday: 'long', month: 'short', day: 'numeric' })}
                        </small>
                    </div>
                    <button
                        className={styles.icon}
                        aria-label={`Remove ${name}`}
                        onClick={() => cityStore.set((list) => list.filter((item) => item !== name))}
                    >
                        <Glyph name="trash" />
                    </button>
                </div>
            ))}
        </>
    )
}

export default WorldTab
