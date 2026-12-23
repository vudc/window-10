import cn from 'classnames'
import { useState } from 'react'
import { useSettings } from '../../system/settings-context'
import { useShell } from '../../system/shell-context'
import { useWindowsApi } from '../../system/windows-context'
import AppIcon from '../app-icon'
import Glyph from '../glyph'
import Slider from '../slider'
import styles from './flyouts.module.scss'
import QuickTile from './quick-tile'

const COLLAPSED_COUNT = 4

const ActionCenter = () => {
    const { settings, change } = useSettings()
    const { notifications, dismissNotification, clearNotifications } = useShell()
    const { launch } = useWindowsApi()
    const [expanded, setExpanded] = useState(true)
    const { wifi, airplane, bluetooth, focusAssist, nightLight, location, batterySaver, theme } = settings
    const online = wifi && !airplane

    const tiles = [
        {
            icon: 'wifi',
            label: online && settings.network ? settings.network : 'Wi-Fi',
            on: online,
            onToggle: () => change({ wifi: !online, airplane: false })
        },
        { icon: 'bluetooth', label: 'Bluetooth', on: bluetooth && !airplane, onToggle: () => change({ bluetooth: !bluetooth }) },
        { icon: 'moon', label: 'Focus assist', on: focusAssist, onToggle: () => change({ focusAssist: !focusAssist }) },
        { icon: 'settings', label: 'All settings', on: false, onToggle: () => launch('settings') },
        { icon: 'airplane', label: 'Airplane mode', on: airplane, onToggle: () => change({ airplane: !airplane }) },
        { icon: 'sun', label: 'Night light', on: nightLight, onToggle: () => change({ nightLight: !nightLight }) },
        { icon: 'location', label: 'Location', on: location, onToggle: () => change({ location: !location }) },
        { icon: 'leaf', label: 'Battery saver', on: batterySaver, onToggle: () => change({ batterySaver: !batterySaver }) },
        { icon: 'brush', label: 'Dark mode', on: theme === 'dark', onToggle: () => change({ theme: theme === 'dark' ? 'light' : 'dark' }) }
    ]

    return (
        <div className={cn(styles.flyout, styles['action-center'])} data-flyout aria-label="Action center">
            <div className={styles.header}>
                <button onClick={() => launch('settings', { section: 'notifications' })}>Manage notifications</button>
            </div>
            <div className={styles.notifications}>
                {notifications.length === 0 && <p className={styles.none}>No new notifications</p>}
                {notifications.map(({ id, appId, title, body, time }) => (
                    <div key={id} className={styles.notification}>
                        <AppIcon name={appId} size={28} />
                        <div>
                            <strong>{title}</strong>
                            <p>{body}</p>
                            <small>{new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</small>
                        </div>
                        <button aria-label="Dismiss" onClick={() => dismissNotification(id)}>
                            <Glyph name="clear" size={11} />
                        </button>
                    </div>
                ))}
            </div>
            <div className={styles.quick}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <button className={styles['quick-toggle']} onClick={() => setExpanded(!expanded)}>
                        {expanded ? 'Collapse' : 'Expand'}
                    </button>
                    {notifications.length > 0 && (
                        <button className={styles['quick-toggle']} onClick={clearNotifications}>
                            Clear all notifications
                        </button>
                    )}
                </div>
                <div className={styles['quick-grid']}>
                    {(expanded ? tiles : tiles.slice(0, COLLAPSED_COUNT)).map((tile) => (
                        <QuickTile key={tile.icon} {...tile} />
                    ))}
                </div>
                <div className={styles['slider-row']}>
                    <Glyph name="sun" size={18} />
                    <Slider label="Brightness" min={20} value={settings.brightness} onChange={(brightness) => change({ brightness })} />
                </div>
            </div>
        </div>
    )
}

export default ActionCenter
