import cn from 'classnames'
import styles from './lock-screen.module.scss'

const Spinner = ({ small }: { small?: boolean }) => (
    <span className={cn(styles.spinner, { [styles.small]: small })} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
    </span>
)

export default Spinner
