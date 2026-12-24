import cn from 'classnames'
import { memo, MouseEvent, PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { boundsFor, Rect, resizeRect, Slot, snapTarget, WindowMode, WindowState } from '../../lib/window-manager'
import { appById } from '../../system/apps'
import { useSettings } from '../../system/settings-context'
import { MenuItem, useShell } from '../../system/shell-context'
import { useWindowsApi, useWorkArea } from '../../system/windows-context'
import AppIcon from '../app-icon'
import Glyph from '../glyph'
import CrashGuard from './crash-guard'
import styles from './window.module.scss'

const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']
const DEFAULT_MIN = { width: 260, height: 160 }
const DRAG_THRESHOLD = 4

interface Gesture {
    edge: string | null
    startX: number
    startY: number
    rect: Rect
    moved: boolean
}

interface WindowProps {
    state: WindowState
    active: boolean
    away?: boolean
    slot?: Slot
    desktops: number[]
}

const Window = ({ state, active, away, slot, desktops }: WindowProps) => {
    const { id, appId, title, mode, minimized, closing, z, payload } = state
    const { dispatch, requestClose } = useWindowsApi()
    const { openMenu, closeFlyout, flyout, phase } = useShell()
    const { settings } = useSettings()
    const area = useWorkArea()
    const app = appById(appId)
    const App = app.component
    const root = useRef<HTMLDivElement>(null)
    const gesture = useRef<Gesture>(null)
    const [live, setLive] = useState<Rect | null>(null)
    const [snap, setSnap] = useState<WindowMode | null>(null)

    const resizable = app.resizable !== false
    const bounds = live ?? boundsFor(mode, state.rect, area)
    const preview = snap && boundsFor(snap, state.rect, area)

    useEffect(() => {
        if (!active || flyout || phase !== 'desktop') return
        const element = root.current
        const focusApp = () => {
            const target = element.querySelector<HTMLElement>('[data-autofocus]')
            target?.focus({ preventScroll: true })
            return Boolean(target)
        }
        if (element.contains(document.activeElement) || focusApp()) return
        element.focus({ preventScroll: true })
        const observer = new MutationObserver(() => {
            if (document.activeElement !== element || focusApp()) observer.disconnect()
        })
        observer.observe(element, { childList: true, subtree: true })
        return () => observer.disconnect()
    }, [active, flyout, phase])

    const beginGesture = (event: PointerEvent<HTMLElement>, edge: string | null) => {
        if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return
        event.currentTarget.setPointerCapture(event.pointerId)
        gesture.current = { edge, startX: event.clientX, startY: event.clientY, rect: bounds, moved: false }
    }

    const continueGesture = (event: PointerEvent<HTMLElement>) => {
        const current = gesture.current
        if (!current) return
        const dx = event.clientX - current.startX
        const dy = event.clientY - current.startY
        if (!current.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
        if (!current.moved && !current.edge && mode !== 'normal') {
            const grip = (current.startX - bounds.x) / bounds.width
            const { width, height } = state.rect
            current.rect = { width, height, x: current.startX - width * grip, y: bounds.y }
        }
        current.moved = true
        if (current.edge) {
            setLive(resizeRect(current.rect, current.edge, dx, dy, app.minSize ?? DEFAULT_MIN))
            return
        }
        setLive({ ...current.rect, x: current.rect.x + dx, y: Math.max(0, current.rect.y + dy) })
        setSnap(resizable && settings.snapWindows ? snapTarget(event.clientX, event.clientY, area) : null)
    }

    const endGesture = () => {
        const current = gesture.current
        gesture.current = null
        if (current?.moved && live) {
            if (snap) dispatch({ type: 'snap', id, mode: snap, assist: settings.snapAssist })
            else dispatch({ type: 'set-rect', id, rect: live })
        }
        setLive(null)
        setSnap(null)
    }

    const cancelGesture = () => {
        gesture.current = null
        setLive(null)
        setSnap(null)
    }

    const openSystemMenu = (event: MouseEvent) => {
        event.preventDefault()
        event.stopPropagation()
        const items: MenuItem[] = [
            { label: 'Restore', disabled: mode === 'normal', onSelect: () => dispatch({ type: 'set-mode', id, mode: 'normal' }) },
            { label: 'Minimize', onSelect: () => dispatch({ type: 'minimize', id }) },
            {
                label: 'Maximize',
                disabled: mode === 'maximized' || !resizable,
                onSelect: () => dispatch({ type: 'set-mode', id, mode: 'maximized' })
            },
            ...(desktops.length > 1
                ? [
                      {
                          label: 'Move to',
                          items: desktops.map((desktopId, index) => ({
                              label: `Desktop ${index + 1}`,
                              checked: desktopId === state.desktopId,
                              onSelect: () => dispatch({ type: 'move-to-desktop', id, desktopId })
                          }))
                      }
                  ]
                : []),
            { separator: true },
            { label: 'Close', bold: true, onSelect: () => requestClose(id) }
        ]
        openMenu({ x: event.clientX, y: event.clientY, items })
    }

    const toggleMaximize = () => resizable && dispatch({ type: 'toggle-maximize', id })
    const content = useMemo(
        () => (
            <CrashGuard>
                <App windowId={id} payload={payload} />
            </CrashGuard>
        ),
        [App, id, payload]
    )
    const gestureProps = { onPointerMove: continueGesture, onPointerUp: endGesture, onPointerCancel: cancelGesture }

    return (
        <>
            {preview && (
                <div
                    className={styles['snap-preview']}
                    style={{ left: preview.x, top: preview.y, width: preview.width, height: preview.height, zIndex: z }}
                />
            )}
            <div
                ref={root}
                role="dialog"
                aria-label={title}
                aria-hidden={(minimized && !slot) || undefined}
                tabIndex={-1}
                data-window={appId}
                className={cn(styles.window, {
                    [styles.active]: active,
                    [styles.fitted]: !live,
                    [styles.maximized]: mode === 'maximized' && !live,
                    [styles.minimized]: minimized && !slot,
                    [styles.slotted]: slot,
                    [styles.closing]: closing
                })}
                hidden={away}
                data-flyout={slot ? true : undefined}
                style={{
                    left: bounds.x,
                    top: bounds.y,
                    width: bounds.width,
                    height: bounds.height,
                    zIndex: z,
                    transform: slot && `translate(${slot.x - bounds.x}px, ${slot.y - bounds.y}px) scale(${slot.scale})`
                }}
                onPointerDownCapture={() => !slot && dispatch({ type: 'focus', id })}
            >
                {slot && (
                    <button
                        className={styles.pick}
                        aria-label={`Switch to ${title}`}
                        onClick={() => {
                            dispatch({ type: 'focus', id })
                            closeFlyout()
                        }}
                        onContextMenu={openSystemMenu}
                    />
                )}
                <div
                    className={styles['title-bar']}
                    data-title-bar
                    onMouseDown={(event) => event.preventDefault()}
                    onPointerDown={(event) => beginGesture(event, null)}
                    onDoubleClick={(event) => !(event.target as HTMLElement).closest('button') && toggleMaximize()}
                    onContextMenu={openSystemMenu}
                    {...gestureProps}
                >
                    <div className={styles.caption}>
                        <AppIcon name={appId} size={16} />
                        <span>{title}</span>
                    </div>
                    <button className={styles.control} aria-label="Minimize" onClick={() => dispatch({ type: 'minimize', id })}>
                        <Glyph name="minimize" size={14} />
                    </button>
                    {resizable && (
                        <button
                            className={styles.control}
                            aria-label={mode === 'maximized' ? 'Restore' : 'Maximize'}
                            onClick={toggleMaximize}
                        >
                            <Glyph name={mode === 'maximized' ? 'restore' : 'maximize'} size={14} />
                        </button>
                    )}
                    <button className={cn(styles.control, styles.close)} aria-label="Close" onClick={() => requestClose(id)}>
                        <Glyph name="clear" size={14} />
                    </button>
                </div>
                <div className={styles.content}>
                    {content}
                    {live && <div className={styles.shield} />}
                </div>
                {resizable &&
                    mode !== 'maximized' &&
                    EDGES.map((edge) => (
                        <div
                            key={edge}
                            data-edge={edge}
                            className={cn(styles.handle, styles[edge])}
                            onPointerDown={(event) => beginGesture(event, edge)}
                            {...gestureProps}
                        />
                    ))}
            </div>
        </>
    )
}

export default memo(Window)
