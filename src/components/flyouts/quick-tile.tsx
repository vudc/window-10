import cn from 'classnames'
import Glyph from '../glyph'
import styles from './flyouts.module.scss'

interface QuickTileProps {
    icon: string
    label: string
    on?: boolean
    onToggle: () => void
}

const QuickTile = ({ icon, label, on, onToggle }: QuickTileProps) => (
    <button className={cn(styles.tile, { [styles.on]: on })} aria-pressed={on} onClick={onToggle}>
        <Glyph name={icon} />
        <span>{label}</span>
    </button>
)

export default QuickTile
