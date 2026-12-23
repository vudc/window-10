import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { playSound } from '../lib/sound'
import { useSettings } from './settings-context'

export type Phase = 'boot' | 'lock' | 'desktop' | 'restarting' | 'shutting-down' | 'off'
export type Flyout = 'start' | 'search' | 'task-view' | 'network' | 'volume' | 'battery' | 'language' | 'calendar' | 'action-center'

export interface MenuItem {
    label?: string
    icon?: string
    hint?: string
    checked?: boolean
    disabled?: boolean
    bold?: boolean
    separator?: boolean
    onSelect?: () => void
    items?: MenuItem[]
}

export interface MenuState {
    x: number
    y: number
    items: MenuItem[]
    above?: boolean
}

export interface Notification {
    id: number
    title: string
    body: string
    appId: string
    time: number
}

export interface DialogRequest {
    title: string
    message: string
    tone?: 'info' | 'warning' | 'error' | 'question'
    buttons?: string[]
}

interface PendingDialog extends DialogRequest {
    id: number
    resolve: (button: string | null) => void
}

interface ShellApi {
    phase: Phase
    setPhase: (phase: Phase) => void
    flyout: Flyout | null
    toggleFlyout: (flyout: Flyout) => void
    closeFlyout: () => void
    menu: MenuState | null
    openMenu: (menu: MenuState) => void
    closeMenu: () => void
    notifications: Notification[]
    toasts: Notification[]
    notify: (notification: Pick<Notification, 'title' | 'body' | 'appId'>) => void
    dismissToast: (id: number) => void
    dismissNotification: (id: number) => void
    clearNotifications: () => void
    dialogs: PendingDialog[]
    ask: (request: DialogRequest) => Promise<string | null>
    answer: (id: number, button: string | null) => void
}

const SESSION_KEY = 'window-10:signed-in'
const MAX_NOTIFICATIONS = 30

const ShellContext = createContext<ShellApi>(null)

export const ShellProvider = ({ children }: { children: ReactNode }) => {
    const { settings } = useSettings()
    const settingsRef = useRef(settings)
    settingsRef.current = settings
    const sequence = useRef(0)

    const [phase, setPhase] = useState<Phase>(() => (sessionStorage.getItem(SESSION_KEY) ? 'desktop' : 'boot'))
    const [flyout, setFlyout] = useState<Flyout | null>(null)
    const [menu, setMenu] = useState<MenuState | null>(null)
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [toasts, setToasts] = useState<Notification[]>([])
    const [dialogs, setDialogs] = useState<PendingDialog[]>([])

    useEffect(() => {
        if (phase === 'desktop') sessionStorage.setItem(SESSION_KEY, '1')
        else sessionStorage.removeItem(SESSION_KEY)
        if (phase !== 'desktop') {
            setFlyout(null)
            setMenu(null)
        }
    }, [phase])

    const toggleFlyout = useCallback((next: Flyout) => {
        setMenu(null)
        setFlyout((current) => (current === next ? null : next))
    }, [])
    const closeFlyout = useCallback(() => setFlyout(null), [])
    const openMenu = useCallback((next: MenuState) => setMenu(next), [])
    const closeMenu = useCallback(() => setMenu(null), [])

    const notify = useCallback<ShellApi['notify']>((content) => {
        const notification = { ...content, id: ++sequence.current, time: Date.now() }
        setNotifications((list) => [notification, ...list].slice(0, MAX_NOTIFICATIONS))
        if (settingsRef.current.focusAssist) return
        setToasts((list) => [...list, notification])
        if (!settingsRef.current.muted) playSound('notify', settingsRef.current.volume)
    }, [])

    const dismissToast = useCallback((id: number) => setToasts((list) => list.filter((item) => item.id !== id)), [])
    const dismissNotification = useCallback((id: number) => setNotifications((list) => list.filter((item) => item.id !== id)), [])
    const clearNotifications = useCallback(() => setNotifications([]), [])

    const ask = useCallback<ShellApi['ask']>((request) => {
        if (request.tone === 'error' && !settingsRef.current.muted) playSound('error', settingsRef.current.volume)
        return new Promise((resolve) => setDialogs((list) => [...list, { ...request, id: ++sequence.current, resolve }]))
    }, [])

    const answer = useCallback((id: number, button: string | null) => {
        setDialogs((list) => {
            list.find((dialog) => dialog.id === id)?.resolve(button)
            return list.filter((dialog) => dialog.id !== id)
        })
    }, [])

    const api = useMemo(
        () => ({
            phase,
            setPhase,
            flyout,
            toggleFlyout,
            closeFlyout,
            menu,
            openMenu,
            closeMenu,
            notifications,
            toasts,
            notify,
            dismissToast,
            dismissNotification,
            clearNotifications,
            dialogs,
            ask,
            answer
        }),
        [
            phase,
            flyout,
            menu,
            notifications,
            toasts,
            dialogs,
            toggleFlyout,
            closeFlyout,
            openMenu,
            closeMenu,
            notify,
            dismissToast,
            dismissNotification,
            clearNotifications,
            ask,
            answer
        ]
    )
    return <ShellContext.Provider value={api}>{children}</ShellContext.Provider>
}

export const useShell = () => useContext(ShellContext)
