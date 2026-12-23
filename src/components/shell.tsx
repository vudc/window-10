import { CSSProperties, useEffect } from 'react'
import { readableOn } from '../lib/color'
import { load, save } from '../lib/storage'
import { FilesProvider } from '../system/files-context'
import { SettingsProvider, useSettings } from '../system/settings-context'
import { Phase, ShellProvider, useShell } from '../system/shell-context'
import { useAlarmService } from '../system/use-alarm-service'
import { useTelex } from '../system/use-telex'
import { WindowsProvider } from '../system/windows-context'
import ContextMenu from './context-menu/context-menu'
import Desktop from './desktop/desktop'
import Dialog from './dialog/dialog'
import Glyph from './glyph'
import BootScreen from './lock-screen/boot-screen'
import LockScreen from './lock-screen/lock-screen'
import lockStyles from './lock-screen/lock-screen.module.scss'
import Taskbar from './taskbar/taskbar'
import ScreenSaver from './screen-saver/screen-saver'
import Switcher from './switcher/switcher'
import Toasts from './toasts/toasts'
import { useWallpaper } from './use-wallpaper'
import WindowLayer from './window-layer/window-layer'

const TIMED_PHASES: Partial<Record<Phase, { next: Phase; delay: number }>> = {
    boot: { next: 'lock', delay: 1600 },
    restarting: { next: 'boot', delay: 1800 },
    'shutting-down': { next: 'off', delay: 1800 }
}

const usePhaseTimer = () => {
    const { phase, setPhase } = useShell()
    useEffect(() => {
        const step = TIMED_PHASES[phase]
        if (!step) return
        const timer = setTimeout(() => setPhase(step.next), step.delay)
        return () => clearTimeout(timer)
    }, [phase, setPhase])
}

const Overlay = () => {
    const { settings } = useSettings()
    const cover: CSSProperties = { position: 'fixed', inset: 0, zIndex: 9000, pointerEvents: 'none' }
    return (
        <>
            {settings.nightLight && <div style={{ ...cover, background: '#ff9a3c', mixBlendMode: 'multiply', opacity: 0.28 }} />}
            {settings.brightness < 100 && <div style={{ ...cover, background: '#000', opacity: (100 - settings.brightness) / 125 }} />}
        </>
    )
}

const Screen = () => {
    const { phase, setPhase, notify, dialogs } = useShell()
    const { settings } = useSettings()
    const wallpaper = useWallpaper()
    usePhaseTimer()
    useAlarmService()
    useTelex()

    useEffect(() => {
        const root = document.documentElement
        root.dataset.theme = settings.theme
        root.dataset.transparency = String(settings.transparency)
        root.dataset.accentTaskbar = String(settings.accentTaskbar)
        root.dataset.autoHide = String(settings.autoHideTaskbar)
        root.style.setProperty('--accent', settings.accent)
        root.style.setProperty('--on-accent', readableOn(settings.accent))
    }, [settings.theme, settings.transparency, settings.accentTaskbar, settings.autoHideTaskbar, settings.accent])

    useEffect(() => {
        if (phase !== 'desktop' || load('welcomed')) return
        const timer = setTimeout(() => {
            save('welcomed', true)
            notify({ appId: 'settings', title: 'Welcome to Windows 10', body: 'Right-click the desktop to make it yours.' })
        }, 1200)
        return () => clearTimeout(timer)
    }, [phase, notify])

    if (phase === 'boot') return <BootScreen />
    if (phase === 'restarting') return <BootScreen message="Restarting" />
    if (phase === 'shutting-down') return <BootScreen message="Shutting down" />
    if (phase === 'off') {
        return (
            <div className={lockStyles.power}>
                <button aria-label="Turn on" title="Turn on" onClick={() => setPhase('boot')}>
                    <Glyph name="power" size={44} />
                </button>
            </div>
        )
    }

    return (
        <>
            <div style={{ position: 'fixed', inset: 0, ...wallpaper }} inert={phase === 'lock' ? '' : undefined}>
                <Desktop />
                <WindowLayer />
                <Taskbar />
                <Toasts />
                <Switcher />
            </div>
            {phase === 'lock' && <LockScreen />}
            <Dialog />
            <ContextMenu />
            <ScreenSaver paused={dialogs.length > 0} />
            <Overlay />
        </>
    )
}

const Shell = () => (
    <SettingsProvider>
        <ShellProvider>
            <FilesProvider>
                <WindowsProvider>
                    <Screen />
                </WindowsProvider>
            </FilesProvider>
        </ShellProvider>
    </SettingsProvider>
)

export default Shell
