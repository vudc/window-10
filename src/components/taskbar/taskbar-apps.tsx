import cn from 'classnames'
import { MouseEvent, useEffect, useRef, useState } from 'react'
import { WindowState } from '../../lib/window-manager'
import { appById } from '../../system/apps'
import { useSettings } from '../../system/settings-context'
import { MenuItem, useShell } from '../../system/shell-context'
import { useDesktopWindows, useWindows, useWindowsApi } from '../../system/windows-context'
import AppIcon from '../app-icon'
import Glyph from '../glyph'
import styles from './taskbar.module.scss'

const HOVER_DELAY = 350
const PREVIEW_WIDTH = 190

const TaskbarApps = () => {
    const { activeId } = useWindows()
    const windows = useDesktopWindows()
    const { dispatch, launch, requestClose } = useWindowsApi()
    const { settings, change } = useSettings()
    const { openMenu, flyout } = useShell()
    const [preview, setPreview] = useState<{ appId: string; x: number } | null>(null)
    const timer = useRef<ReturnType<typeof setTimeout>>(null)

    const pinned = settings.pinned.filter(appById)
    const running = Array.from(new Set(windows.map((w) => w.appId))).filter((id) => !pinned.includes(id))
    const windowsOf = (appId: string) => windows.filter((w) => w.appId === appId && !w.closing)
    const previewed = preview ? windowsOf(preview.appId) : []

    useEffect(() => () => clearTimeout(timer.current), [])
    useEffect(() => setPreview(null), [flyout])

    const showPreview = (appId: string, element: HTMLElement) => {
        const { left, width } = element.getBoundingClientRect()
        const total = windowsOf(appId).length * PREVIEW_WIDTH
        setPreview({ appId, x: Math.max(0, Math.min(left + width / 2 - total / 2, window.innerWidth - total)) })
    }

    const schedule = (action: () => void, delay = HOVER_DELAY) => {
        clearTimeout(timer.current)
        timer.current = setTimeout(action, delay)
    }

    const activate = (event: MouseEvent<HTMLElement>, appId: string) => {
        clearTimeout(timer.current)
        const group = windowsOf(appId)
        if (group.length > 1) return showPreview(appId, event.currentTarget)
        setPreview(null)
        if (!group.length || event.shiftKey) return launch(appId)
        const [only] = group
        dispatch({ type: only.id === activeId && !only.minimized ? 'minimize' : 'focus', id: only.id })
    }

    const openAppMenu = (event: MouseEvent, appId: string) => {
        event.preventDefault()
        event.stopPropagation()
        setPreview(null)
        clearTimeout(timer.current)
        const group = windowsOf(appId)
        const isPinned = pinned.includes(appId)
        const items: MenuItem[] = [
            { label: appById(appId).name, icon: appId, onSelect: () => launch(appId) },
            {
                label: isPinned ? 'Unpin from taskbar' : 'Pin to taskbar',
                onSelect: () => change({ pinned: isPinned ? pinned.filter((id) => id !== appId) : [...pinned, appId] })
            }
        ]
        if (group.length) {
            items.push({
                label: group.length > 1 ? 'Close all windows' : 'Close window',
                onSelect: async () => {
                    for (const { id } of group) if (!(await requestClose(id))) break
                }
            })
        }
        const { left } = event.currentTarget.getBoundingClientRect()
        openMenu({ x: left - 60, y: window.innerHeight - 44, items, above: true })
    }

    const renderPreview = (item: WindowState) => (
        <div key={item.id} className={styles.preview}>
            <button
                onClick={() => {
                    dispatch({ type: 'focus', id: item.id })
                    setPreview(null)
                }}
            >
                <span className={styles['preview-title']}>{item.title}</span>
                <span className={styles['preview-body']}>
                    <AppIcon name={item.appId} size={56} />
                </span>
            </button>
            <button className={styles['preview-close']} aria-label={`Close ${item.title}`} onClick={() => requestClose(item.id)}>
                <Glyph name="clear" size={12} />
            </button>
        </div>
    )

    return (
        <div className={styles.apps} onPointerLeave={() => schedule(() => setPreview(null), 250)}>
            {[...pinned, ...running].map((appId) => {
                const group = windowsOf(appId)
                return (
                    <button
                        key={appId}
                        data-taskbar-app={appId}
                        aria-label={appById(appId).name}
                        title={group.length ? undefined : appById(appId).name}
                        className={cn(styles.button, {
                            [styles.running]: group.length > 0,
                            [styles.many]: group.length > 1,
                            [styles.active]: group.some((w) => w.id === activeId)
                        })}
                        onClick={(event) => activate(event, appId)}
                        onAuxClick={(event) => event.button === 1 && launch(appId)}
                        onContextMenu={(event) => openAppMenu(event, appId)}
                        onPointerEnter={(event) => {
                            const element = event.currentTarget
                            schedule(() => (group.length ? showPreview(appId, element) : setPreview(null)))
                        }}
                    >
                        <AppIcon name={appId} size={24} />
                    </button>
                )
            })}
            {previewed.length > 0 && (
                <div className={styles.previews} style={{ left: preview.x }} onPointerEnter={() => clearTimeout(timer.current)}>
                    {previewed.map(renderPreview)}
                </div>
            )}
        </div>
    )
}

export default TaskbarApps
