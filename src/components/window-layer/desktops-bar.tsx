import cn from 'classnames'
import { useSettings } from '../../system/settings-context'
import { useWindows, useWindowsApi } from '../../system/windows-context'
import AppIcon from '../app-icon'
import Glyph from '../glyph'
import { wallpaperStyle } from '../wallpaper'
import styles from './window-layer.module.scss'

const DesktopsBar = () => {
    const { desktops, desktopId, windows } = useWindows()
    const { dispatch } = useWindowsApi()
    const { settings } = useSettings()

    return (
        <div className={styles.desktops} onClick={(event) => event.stopPropagation()}>
            {desktops.map((id, index) => (
                <div key={id} className={cn(styles.desktop, { [styles.current]: id === desktopId })}>
                    <button aria-current={id === desktopId || undefined} onClick={() => dispatch({ type: 'switch-desktop', desktopId: id })}>
                        Desktop {index + 1}
                        <i style={wallpaperStyle(settings)}>
                            {windows
                                .filter((w) => w.desktopId === id)
                                .map((w) => (
                                    <AppIcon key={w.id} name={w.appId} size={18} />
                                ))}
                        </i>
                    </button>
                    {desktops.length > 1 && (
                        <button
                            className={styles.remove}
                            aria-label={`Close Desktop ${index + 1}`}
                            onClick={() => dispatch({ type: 'remove-desktop', desktopId: id })}
                        >
                            <Glyph name="clear" size={10} />
                        </button>
                    )}
                </div>
            ))}
            <button className={styles.add} onClick={() => dispatch({ type: 'add-desktop' })}>
                <Glyph name="plus" size={20} />
                New desktop
            </button>
        </div>
    )
}

export default DesktopsBar
