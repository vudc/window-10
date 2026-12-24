import cn from 'classnames'
import { MouseEvent, useEffect, useRef, useState } from 'react'
import { formatTime } from '../../lib/clock'
import { useSettings } from '../../system/settings-context'
import { Flyout, useShell } from '../../system/shell-context'
import { useBattery } from '../../system/use-battery'
import { useNow } from '../../system/use-now'
import { usePower } from '../../system/use-power'
import { useWindowsApi } from '../../system/windows-context'
import ActionCenter from '../flyouts/action-center'
import Battery from '../flyouts/battery'
import Calendar from '../flyouts/calendar'
import Language from '../flyouts/language'
import Network from '../flyouts/network'
import Volume from '../flyouts/volume'
import Glyph from '../glyph'
import SearchPanel, { SearchPanelHandle } from '../search-panel/search-panel'
import StartMenu from '../start-menu/start-menu'
import TaskbarApps from './taskbar-apps'
import styles from './taskbar.module.scss'

const WINDOWS_LOGO = 'M0 2.2 6.5 1.3v6.2H0zM7.3 1.2 16 0v7.5H7.3zM0 8.3h6.5v6.3L0 13.7zM7.3 8.3H16V16l-8.7-1.2z'

const Taskbar = () => {
    const { flyout, toggleFlyout, closeFlyout, notifications, menu, openMenu } = useShell()
    const { settings } = useSettings()
    const { dispatch, launch } = useWindowsApi()
    const { charging, level } = useBattery()
    const power = usePower()
    const now = useNow()
    const [query, setQuery] = useState('')
    const searchInput = useRef<HTMLInputElement>(null)
    const searchPanel = useRef<SearchPanelHandle>(null)

    useEffect(() => {
        if (flyout === 'search') searchInput.current.focus()
        else setQuery('')
        if (!flyout) return
        const onPointerDown = (event: PointerEvent) => {
            const inside = (event.target as Element).closest?.('[data-flyout], [data-flyout-toggle], [role="menu"], [role="alertdialog"]')
            if (!inside) closeFlyout()
        }
        const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && closeFlyout()
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('keydown', onKeyDown)
        window.addEventListener('blur', closeFlyout)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true)
            document.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('blur', closeFlyout)
        }
    }, [flyout, closeFlyout])

    const toggle = (name: Flyout, label: string) => ({
        'data-flyout-toggle': name,
        'aria-label': label,
        'aria-expanded': flyout === name,
        title: label,
        onClick: () => toggleFlyout(name)
    })

    const startSearch = (text: string) => {
        setQuery(text)
        if (flyout !== 'search') toggleFlyout('search')
    }

    const openTaskbarMenu = (event: MouseEvent) => {
        event.preventDefault()
        const items = [
            { label: 'Show the desktop', onSelect: () => dispatch({ type: 'toggle-desktop' }) },
            { separator: true },
            { label: 'Task Manager', icon: 'taskmgr', onSelect: () => launch('taskmgr') },
            { separator: true },
            { label: 'Taskbar settings', icon: 'settings', onSelect: () => launch('settings', { section: 'taskbar' }) }
        ]
        openMenu({ x: event.clientX, y: window.innerHeight - 44, items, above: true })
    }

    const openQuickLinks = (event: MouseEvent) => {
        event.preventDefault()
        event.stopPropagation()
        const items = [
            { label: 'System', onSelect: () => launch('settings', { section: 'about' }) },
            { label: 'Storage', onSelect: () => launch('settings', { section: 'storage' }) },
            { label: 'Network Connections', onSelect: () => launch('settings', { section: 'network' }) },
            { separator: true },
            { label: 'Command Prompt', onSelect: () => launch('terminal') },
            { label: 'Task Manager', onSelect: () => launch('taskmgr') },
            { label: 'Settings', onSelect: () => launch('settings') },
            { label: 'File Explorer', onSelect: () => launch('explorer') },
            { label: 'Search', onSelect: () => toggleFlyout('search') },
            { label: 'Run', onSelect: () => launch('run') },
            { separator: true },
            { label: 'Shut down or sign out', items: [{ label: 'Sign out', onSelect: power.signOut }, ...power.menu] },
            { label: 'Desktop', onSelect: () => dispatch({ type: 'toggle-desktop' }) }
        ]
        openMenu({ x: 0, y: window.innerHeight - 40, items, above: true })
    }

    const online = settings.wifi && !settings.airplane && settings.network

    return (
        <>
            {flyout === 'start' && <StartMenu onType={startSearch} />}
            {flyout === 'search' && <SearchPanel ref={searchPanel} query={query} />}
            {flyout === 'network' && <Network />}
            {flyout === 'volume' && <Volume />}
            {flyout === 'battery' && <Battery />}
            {flyout === 'language' && <Language />}
            {flyout === 'calendar' && <Calendar />}
            {flyout === 'action-center' && <ActionCenter />}

            <div
                className={cn(styles.taskbar, { [styles.held]: flyout || menu })}
                role="toolbar"
                aria-label="Taskbar"
                onContextMenu={openTaskbarMenu}
            >
                <button
                    {...toggle('start', 'Start')}
                    onContextMenu={openQuickLinks}
                    className={cn(styles.button, styles.start, { [styles.open]: flyout === 'start' })}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                        <path d={WINDOWS_LOGO} />
                    </svg>
                </button>
                <label
                    data-flyout-toggle="search"
                    className={cn(styles.search, styles.optional, { [styles.open]: flyout === 'search' })}
                    onContextMenu={(event) => event.stopPropagation()}
                >
                    <Glyph name="search" />
                    <input
                        ref={searchInput}
                        aria-label="Search"
                        placeholder="Type here to search"
                        value={query}
                        onFocus={() => flyout !== 'search' && toggleFlyout('search')}
                        onChange={(event) => startSearch(event.target.value)}
                        onKeyDown={(event) => searchPanel.current?.onKeyDown(event)}
                    />
                </label>
                <button {...toggle('task-view', 'Task View')} className={cn(styles.button, { [styles.open]: flyout === 'task-view' })}>
                    <Glyph name="taskView" />
                </button>
                <TaskbarApps />
                <div className={styles.tray}>
                    <button {...toggle('battery', `Battery: ${level}%${charging ? ', plugged in' : ''}`)} className={styles.optional}>
                        <Glyph name="battery" />
                    </button>
                    <button {...toggle('network', online ? `${settings.network}: connected` : 'Not connected')}>
                        <Glyph name={settings.airplane ? 'airplane' : online ? 'wifi' : 'globe'} />
                    </button>
                    <button {...toggle('volume', `Speakers: ${settings.muted ? 'muted' : `${settings.volume}%`}`)}>
                        <Glyph name={settings.muted || !settings.volume ? 'volumeMuted' : 'volume'} />
                    </button>
                    <button {...toggle('language', 'Input language')} className={styles.optional}>
                        {settings.language}
                    </button>
                    <button {...toggle('calendar', now.toDateString())} className={styles.clock}>
                        <span>{formatTime(now, settings.clock24, settings.showSeconds)}</span>
                        <span>{now.toLocaleDateString('en-US')}</span>
                    </button>
                    <button {...toggle('action-center', 'Action center')} className={styles.actions}>
                        <Glyph name="message" />
                        {notifications.length > 0 && <span className={styles.badge}>{notifications.length}</span>}
                    </button>
                    <button className={styles.peek} aria-label="Show desktop" onClick={() => dispatch({ type: 'toggle-desktop' })} />
                </div>
            </div>
        </>
    )
}

export default Taskbar
