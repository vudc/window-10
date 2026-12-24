import { useEffect } from 'react'
import { Flyout, Notification, useShell } from '../../system/shell-context'
import AppIcon from '../app-icon'
import Glyph from '../glyph'
import styles from './toasts.module.scss'

const TOAST_MS = 5000
const LEFT_FLYOUTS: Flyout[] = ['start', 'search', 'task-view']

const Toast = ({ toast }: { toast: Notification }) => {
    const { dismissToast } = useShell()

    useEffect(() => {
        const timer = setTimeout(() => dismissToast(toast.id), TOAST_MS)
        return () => clearTimeout(timer)
    }, [toast.id, dismissToast])

    return (
        <div className={styles.toast} role="status">
            <AppIcon name={toast.appId} size={32} />
            <div>
                <strong>{toast.title}</strong>
                <p>{toast.body}</p>
            </div>
            <button className={styles.close} aria-label="Dismiss" onClick={() => dismissToast(toast.id)}>
                <Glyph name="clear" size={12} />
            </button>
        </div>
    )
}

const Toasts = () => {
    const { toasts, flyout } = useShell()
    if (flyout && !LEFT_FLYOUTS.includes(flyout)) return null
    return (
        <div className={styles.stack}>
            {toasts.map((toast) => (
                <Toast key={toast.id} toast={toast} />
            ))}
        </div>
    )
}

export default Toasts
