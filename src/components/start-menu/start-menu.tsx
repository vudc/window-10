import cn from 'classnames'
import { KeyboardEvent, MouseEvent, useEffect, useRef } from 'react'
import { asset } from '../../lib/asset'
import { childrenOf, DOCUMENTS, isImage, PICTURES } from '../../lib/file-system'
import { eventStore, nextEvent } from '../../lib/events'
import { APPS, appById } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useSettings } from '../../system/settings-context'
import { useShell } from '../../system/shell-context'
import { usePower } from '../../system/use-power'
import { useWindowsApi } from '../../system/windows-context'
import AppIcon from '../app-icon'
import Glyph from '../glyph'
import styles from './start-menu.module.scss'

const toggleItem = (list: string[], id: string) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id])

const CalendarTile = () => {
    const now = new Date()
    const upcoming = nextEvent(eventStore.use(), now)
    return (
        <div className={styles.date}>
            <strong>{now.getDate()}</strong>
            <div>
                {now.toLocaleDateString('en-US', { weekday: 'long' })}
                <small>{upcoming ? upcoming.title : 'No upcoming events'}</small>
            </div>
        </div>
    )
}

const StartMenu = ({ onType }: { onType: (text: string) => void }) => {
    const { settings, change } = useSettings()
    const { openMenu } = useShell()
    const { launch } = useWindowsApi()
    const { fs } = useFiles()
    const power = usePower()
    const root = useRef<HTMLDivElement>(null)
    const photo = childrenOf(fs, PICTURES).find(isImage)

    useEffect(() => root.current.focus(), [])

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.altKey && !event.metaKey) {
            event.preventDefault()
            onType(event.key)
        }
    }

    const openAppMenu = (event: MouseEvent, appId: string) => {
        event.preventDefault()
        event.stopPropagation()
        const items = [
            {
                label: settings.tiles.includes(appId) ? 'Unpin from Start' : 'Pin to Start',
                onSelect: () => change({ tiles: toggleItem(settings.tiles, appId) })
            },
            {
                label: settings.pinned.includes(appId) ? 'Unpin from taskbar' : 'Pin to taskbar',
                onSelect: () => change({ pinned: toggleItem(settings.pinned, appId) })
            }
        ]
        openMenu({ x: event.clientX, y: event.clientY, items })
    }

    const openPowerMenu = (event: MouseEvent<HTMLElement>) => {
        const bounds = event.currentTarget.getBoundingClientRect()
        openMenu({ x: bounds.left, y: bounds.top - 4, items: power.menu, above: true })
    }

    const openUserMenu = (event: MouseEvent<HTMLElement>) => {
        const bounds = event.currentTarget.getBoundingClientRect()
        const items = [
            { label: 'Change account settings', onSelect: () => launch('settings', { section: 'account' }) },
            { label: 'Lock', onSelect: power.lock },
            { label: 'Sign out', onSelect: power.signOut }
        ]
        openMenu({ x: bounds.left, y: bounds.top - 4, items, above: true })
    }

    return (
        <div
            ref={root}
            className={styles.menu}
            data-flyout
            aria-label="Start menu"
            tabIndex={-1}
            onKeyDown={onKeyDown}
            onContextMenu={(event) => event.preventDefault()}
        >
            <div className={styles.rail}>
                <button aria-label="Start" title="Start">
                    <Glyph name="menu" />
                </button>
                <button aria-label={settings.userName} title={settings.userName} onClick={openUserMenu}>
                    <Glyph name="user" />
                </button>
                <button aria-label="Documents" title="Documents" onClick={() => launch('explorer', { folderId: DOCUMENTS })}>
                    <Glyph name="documents" />
                </button>
                <button aria-label="Pictures" title="Pictures" onClick={() => launch('explorer', { folderId: PICTURES })}>
                    <Glyph name="picture" />
                </button>
                <button aria-label="Settings" title="Settings" onClick={() => launch('settings')}>
                    <Glyph name="settings" />
                </button>
                <button aria-label="Power" title="Power" onClick={openPowerMenu}>
                    <Glyph name="power" />
                </button>
            </div>
            <div className={styles.list}>
                {APPS.map((app, index) => (
                    <div key={app.id}>
                        {app.name[0] !== APPS[index - 1]?.name[0] && <span className={styles.letter}>{app.name[0]}</span>}
                        <button className={styles.app} onClick={() => launch(app.id)} onContextMenu={(event) => openAppMenu(event, app.id)}>
                            <span className={styles.icon}>
                                <AppIcon name={app.id} size={24} />
                            </span>
                            {app.name}
                        </button>
                    </div>
                ))}
            </div>
            <div className={styles.tiles}>
                <h2>Life at a glance</h2>
                <div className={styles.grid}>
                    {settings.tiles.filter(appById).map((appId) => {
                        const app = appById(appId)
                        const live = appId === 'photos' && photo
                        return (
                            <button
                                key={appId}
                                className={cn(styles.tile, { [styles.wide]: app.tile === 'wide', [styles.live]: live })}
                                style={live ? { backgroundImage: `url("${asset(photo.content)}")` } : undefined}
                                onClick={() => launch(appId)}
                                onContextMenu={(event) => openAppMenu(event, appId)}
                            >
                                {appId === 'calendar' ? <CalendarTile /> : !live && <AppIcon name={appId} size={40} />}
                                <span style={live ? { textShadow: '0 0 4px #000', color: '#fff' } : undefined}>{app.name}</span>
                            </button>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}

export default StartMenu
