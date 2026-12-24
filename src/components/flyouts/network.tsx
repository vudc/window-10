import cn from 'classnames'
import { useState } from 'react'
import { useSettings } from '../../system/settings-context'
import { useWindowsApi } from '../../system/windows-context'
import Glyph from '../glyph'
import styles from './flyouts.module.scss'
import QuickTile from './quick-tile'

export const NETWORKS = ['HOME', 'COFFEE HOUSE', 'Public_wifi', 'private_wifi', 'Office-5G', 'Guest network']

const Network = () => {
    const { settings, change } = useSettings()
    const { launch } = useWindowsApi()
    const [expanded, setExpanded] = useState(settings.network)
    const available = settings.wifi && !settings.airplane
    const networks = [...NETWORKS].sort((a, b) => Number(b === settings.network) - Number(a === settings.network))

    return (
        <div className={styles.flyout} data-flyout aria-label="Network">
            {available ? (
                <div className={styles.networks}>
                    {networks.map((name) => {
                        const connected = settings.network === name
                        return (
                            <div key={name}>
                                <button
                                    className={cn(styles.network, { [styles.expanded]: expanded === name })}
                                    aria-expanded={expanded === name}
                                    onClick={() => setExpanded(expanded === name ? '' : name)}
                                >
                                    <Glyph name="wifi" size={24} />
                                    <span>
                                        {name}
                                        <small>{connected ? 'Connected, secured' : name.startsWith('Public') ? 'Open' : 'Secured'}</small>
                                    </span>
                                </button>
                                {expanded === name && (
                                    <div className={styles.connect}>
                                        <button className={styles.action} onClick={() => change({ network: connected ? '' : name })}>
                                            {connected ? 'Disconnect' : 'Connect'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            ) : (
                <p className={styles.empty}>{settings.airplane ? 'Airplane mode is on.' : 'Wi-Fi is turned off.'}</p>
            )}
            <button className={styles.link} onClick={() => launch('settings', { section: 'network' })}>
                Network &amp; Internet settings
            </button>
            <div className={styles.toggles}>
                <QuickTile icon="wifi" label="Wi-Fi" on={available} onToggle={() => change({ wifi: !available, airplane: false })} />
                <QuickTile
                    icon="airplane"
                    label="Airplane mode"
                    on={settings.airplane}
                    onToggle={() => change({ airplane: !settings.airplane })}
                />
            </div>
        </div>
    )
}

export default Network
