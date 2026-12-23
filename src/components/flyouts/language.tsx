import { Settings } from '../../lib/settings'
import { useSettings } from '../../system/settings-context'
import { useShell } from '../../system/shell-context'
import styles from './flyouts.module.scss'

const LANGUAGES: { id: Settings['language']; name: string; keyboard: string }[] = [
    { id: 'ENG', name: 'English (United States)', keyboard: 'US keyboard' },
    { id: 'VIE', name: 'Vietnamese', keyboard: 'Vietnamese Telex' }
]

const Language = () => {
    const { settings, change } = useSettings()
    const { closeFlyout } = useShell()
    return (
        <div className={styles.flyout} style={{ width: 280 }} data-flyout aria-label="Input language">
            {LANGUAGES.map(({ id, name, keyboard }) => (
                <button
                    key={id}
                    className={styles.language}
                    aria-pressed={settings.language === id}
                    style={settings.language === id ? { background: 'var(--accent)', color: 'var(--on-accent)' } : undefined}
                    onClick={() => {
                        change({ language: id })
                        closeFlyout()
                    }}
                >
                    <strong>{id}</strong>
                    <span>
                        {name}
                        <small style={settings.language === id ? { color: 'inherit' } : undefined}>{keyboard}</small>
                    </span>
                </button>
            ))}
        </div>
    )
}

export default Language
