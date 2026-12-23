import cn from 'classnames'
import { useEffect, useRef, useState } from 'react'
import { formatLongDate, formatTime } from '../../lib/clock'
import { useSettings } from '../../system/settings-context'
import { useShell } from '../../system/shell-context'
import { useNow } from '../../system/use-now'
import Glyph from '../glyph'
import { useWallpaper } from '../use-wallpaper'
import { wallpaperStyle } from '../wallpaper'
import styles from './lock-screen.module.scss'
import Spinner from './spinner'

const WELCOME_MS = 700

const LockScreen = () => {
    const { setPhase } = useShell()
    const { settings } = useSettings()
    const desktopWallpaper = useWallpaper()
    const wallpaper = settings.lockWallpaper
        ? wallpaperStyle({ wallpaper: settings.lockWallpaper, wallpaperFit: 'cover' })
        : desktopWallpaper
    const now = useNow()
    const [lifted, setLifted] = useState(false)
    const [entering, setEntering] = useState(false)
    const signIn = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        if (lifted) {
            signIn.current?.focus()
            return
        }
        const lift = () => setLifted(true)
        window.addEventListener('keydown', lift)
        return () => window.removeEventListener('keydown', lift)
    }, [lifted])

    useEffect(() => {
        if (!entering) return
        const timer = setTimeout(() => setPhase('desktop'), WELCOME_MS)
        return () => clearTimeout(timer)
    }, [entering, setPhase])

    return (
        <div className={styles.screen} style={wallpaper} onContextMenu={(event) => event.preventDefault()}>
            {lifted && (
                <div className={styles['sign-in']}>
                    <span className={styles.avatar}>
                        <Glyph name="user" size={100} />
                    </span>
                    <h1>{settings.userName}</h1>
                    <div className={styles.message}>
                        {entering ? (
                            <>
                                <Spinner small /> Welcome
                            </>
                        ) : (
                            <button ref={signIn} onClick={() => setEntering(true)}>
                                Sign in
                            </button>
                        )}
                    </div>
                </div>
            )}
            <button
                className={cn(styles.cover, { [styles.lifted]: lifted })}
                aria-label="Unlock"
                aria-hidden={lifted}
                tabIndex={lifted ? -1 : 0}
                onClick={() => setLifted(true)}
            >
                <span className={styles.clock}>
                    <strong>{formatTime(now, settings.clock24).replace(/ [AP]M$/, '')}</strong>
                    <span>{formatLongDate(now)}</span>
                </span>
            </button>
        </div>
    )
}

export default LockScreen
