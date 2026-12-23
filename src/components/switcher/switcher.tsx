import cn from 'classnames'
import { useEffect, useRef, useState } from 'react'
import { useShell } from '../../system/shell-context'
import { useDesktopWindows, useWindows, useWindowsApi } from '../../system/windows-context'
import AppIcon from '../app-icon'
import styles from './switcher.module.scss'

const Switcher = () => {
    const { phase, dialogs, toggleFlyout } = useShell()
    const { desktops, desktopId, activeId } = useWindows()
    const { dispatch, launch } = useWindowsApi()
    const windows = useDesktopWindows()
    const [choice, setChoice] = useState<{ ids: string[]; index: number } | null>(null)
    const latest = useRef({ activeId, windows, desktops, desktopId, choice, enabled: true })
    latest.current = { activeId, windows, desktops, desktopId, choice, enabled: phase === 'desktop' && dialogs.length === 0 }

    useEffect(() => {
        const cycle = (backwards: boolean) => {
            const current = latest.current.choice
            const ids =
                current?.ids ??
                [...latest.current.windows].sort((a, b) => Number(a.minimized) - Number(b.minimized) || b.z - a.z).map((w) => w.id)
            if (!ids.length) return
            const next = (current?.index ?? (latest.current.activeId ? 0 : -1)) + (backwards ? -1 : 1)
            setChoice({ ids, index: (next + ids.length) % ids.length })
        }

        const switchDesktop = (delta: number) => {
            const position = latest.current.desktops.indexOf(latest.current.desktopId) + delta
            const target = latest.current.desktops[position]
            if (target) dispatch({ type: 'switch-desktop', desktopId: target })
        }

        const shortcuts: Record<string, () => void> = {
            ArrowUp: () => toggleFlyout('task-view'),
            ArrowLeft: () => switchDesktop(-1),
            ArrowRight: () => switchDesktop(1),
            KeyN: () => dispatch({ type: 'add-desktop' }),
            KeyD: () => dispatch({ type: 'toggle-desktop' }),
            KeyR: () => launch('run')
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (!latest.current.enabled || !event.ctrlKey || event.getModifierState('AltGraph')) return
            const run = event.altKey ? shortcuts[event.code] : event.code === 'Backquote' ? () => cycle(event.shiftKey) : null
            if (!run) return
            event.preventDefault()
            event.stopPropagation()
            run()
        }

        const onKeyUp = (event: KeyboardEvent) => {
            const current = latest.current.choice
            if (event.key !== 'Control' || !current) return
            dispatch({ type: 'focus', id: current.ids[current.index] })
            setChoice(null)
        }

        const cancel = () => setChoice(null)
        window.addEventListener('keydown', onKeyDown, true)
        window.addEventListener('keyup', onKeyUp, true)
        window.addEventListener('blur', cancel)
        return () => {
            window.removeEventListener('keydown', onKeyDown, true)
            window.removeEventListener('keyup', onKeyUp, true)
            window.removeEventListener('blur', cancel)
        }
    }, [dispatch, launch, toggleFlyout])

    if (!choice) return null

    return (
        <div className={styles.switcher} role="listbox" aria-label="Open windows">
            {choice.ids.map((id, index) => {
                const item = windows.find((w) => w.id === id)
                if (!item) return null
                return (
                    <div
                        key={id}
                        role="option"
                        aria-selected={index === choice.index}
                        className={cn(styles.choice, { [styles.current]: index === choice.index })}
                    >
                        <span>{item.title}</span>
                        <AppIcon name={item.appId} size={64} />
                    </div>
                )
            })}
        </div>
    )
}

export default Switcher
