import { useEffect, useState } from 'react'
import Glyph from '../../components/glyph'
import { AppProps } from '../../system/apps'
import { useRestorePayload } from '../../system/windows-context'
import { PAGES } from './pages'
import { SETTINGS_SECTIONS } from './sections'
import styles from './settings.module.scss'

const SettingsApp = ({ windowId, payload }: AppProps) => {
    const [sectionId, setSectionId] = useState(payload.section ?? SETTINGS_SECTIONS[0].id)
    const [query, setQuery] = useState('')
    useRestorePayload(windowId, { section: sectionId })
    const section = SETTINGS_SECTIONS.find((item) => item.id === sectionId) ?? SETTINGS_SECTIONS[0]
    const Page = PAGES[section.id]
    const visible = SETTINGS_SECTIONS.filter(({ title, group }) => `${title} ${group}`.toLowerCase().includes(query.trim().toLowerCase()))

    useEffect(() => {
        if (payload.section) setSectionId(payload.section)
    }, [payload])

    return (
        <div className={styles.settings}>
            <nav className={styles.sidebar} aria-label="Settings">
                <input
                    data-autofocus
                    aria-label="Find a setting"
                    placeholder="Find a setting"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && visible.length && setSectionId(visible[0].id)}
                />
                {visible.map((item, index) => (
                    <div key={item.id}>
                        {item.group !== visible[index - 1]?.group && <h2>{item.group}</h2>}
                        <button
                            aria-label={item.title}
                            aria-current={item.id === section.id ? 'page' : undefined}
                            title={item.title}
                            onClick={() => setSectionId(item.id)}
                        >
                            <Glyph name={item.icon} />
                            <span>{item.title}</span>
                        </button>
                    </div>
                ))}
            </nav>
            <main className={styles.page} key={section.id}>
                <h1>{section.title}</h1>
                <Page />
            </main>
        </div>
    )
}

export default SettingsApp
