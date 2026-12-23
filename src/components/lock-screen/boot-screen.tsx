import styles from './lock-screen.module.scss'
import Spinner from './spinner'

const BootScreen = ({ message }: { message?: string }) => (
    <div className={styles.power} role="status" aria-label={message ?? 'Starting Windows'}>
        {!message && (
            <svg width="110" height="110" viewBox="0 0 88 88" fill="#00adef" aria-hidden="true">
                <path d="M0 12.4 35.7 7.5v34.5H0zM40 6.9 87.3 0v41.6H40zM0 45.7h35.7v34.6L0 75.3zM40 46.1h47.3V88L40 81.2z" />
            </svg>
        )}
        <Spinner />
        {message}
    </div>
)

export default BootScreen
