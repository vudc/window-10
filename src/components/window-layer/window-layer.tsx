import { boundsFor, taskViewSlots } from '../../lib/window-manager'
import { useShell } from '../../system/shell-context'
import { useWindows, useWorkArea } from '../../system/windows-context'
import Window from '../window/window'
import styles from './window-layer.module.scss'

const WindowLayer = () => {
    const { windows, activeId } = useWindows()
    const { flyout, closeFlyout } = useShell()
    const area = useWorkArea()
    const taskView = flyout === 'task-view'
    const slots = taskView
        ? taskViewSlots(
              windows.map((w) => boundsFor(w.mode, w.rect, area)),
              area
          )
        : []

    return (
        <div className={styles.layer}>
            {taskView && (
                <div className={styles.backdrop} data-flyout onClick={closeFlyout}>
                    {windows.length ? 'Choose a window' : 'No open windows'}
                </div>
            )}
            {windows.map((state, index) => (
                <Window key={state.id} state={state} active={state.id === activeId} slot={slots[index]} />
            ))}
        </div>
    )
}

export default WindowLayer
