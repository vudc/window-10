import { boundsFor, taskViewSlots } from '../../lib/window-manager'
import { useShell } from '../../system/shell-context'
import { useDesktopWindows, useWindows, useWindowsApi, useWorkArea } from '../../system/windows-context'
import AppIcon from '../app-icon'
import Window from '../window/window'
import DesktopsBar from './desktops-bar'
import styles from './window-layer.module.scss'

const NO_RECT = { x: 0, y: 0, width: 0, height: 0 }

const WindowLayer = () => {
    const { windows, activeId, desktops, desktopId, assist, topZ } = useWindows()
    const { dispatch } = useWindowsApi()
    const { flyout, closeFlyout } = useShell()
    const visible = useDesktopWindows()
    const area = useWorkArea()
    const taskView = flyout === 'task-view'
    const slots = taskView
        ? taskViewSlots(
              visible.map((w) => boundsFor(w.mode, w.rect, area)),
              area
          )
        : []

    const renderAssist = () => {
        const { x, y, width, height } = boundsFor(assist.zone, NO_RECT, area)
        const candidates = visible.filter((w) => assist.candidates.includes(w.id) && !w.closing)
        return (
            <div
                className={styles.assist}
                aria-label="Snap assist"
                style={{ left: x, top: y, width, height, zIndex: topZ }}
                onClick={() => dispatch({ type: 'blur' })}
            >
                {candidates.map((w) => (
                    <button key={w.id} onClick={() => dispatch({ type: 'set-mode', id: w.id, mode: assist.zone })}>
                        <span>{w.title}</span>
                        <AppIcon name={w.appId} size={64} />
                    </button>
                ))}
            </div>
        )
    }

    return (
        <div className={styles.layer}>
            {taskView && (
                <div className={styles.backdrop} data-flyout onClick={closeFlyout}>
                    <DesktopsBar />
                    {visible.length === 0 && <p className={styles.empty}>No open windows on this desktop</p>}
                </div>
            )}
            {windows.map((state) => (
                <Window
                    key={state.id}
                    state={state}
                    active={state.id === activeId}
                    away={state.desktopId !== desktopId}
                    slot={slots[visible.indexOf(state)]}
                    desktops={desktops}
                />
            ))}
            {assist && renderAssist()}
        </div>
    )
}

export default WindowLayer
