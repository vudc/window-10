import { MouseEvent } from 'react'
import { MenuItem, useShell } from '../../system/shell-context'
import styles from './shared.module.scss'

export interface MenuGroup {
    label: string
    items: MenuItem[]
}

const MenuBar = ({ groups }: { groups: MenuGroup[] }) => {
    const { openMenu } = useShell()

    const open = (event: MouseEvent<HTMLElement>, items: MenuItem[]) => {
        const { left, bottom } = event.currentTarget.getBoundingClientRect()
        openMenu({ x: left, y: bottom, items })
    }

    return (
        <div className={styles['menu-bar']} role="menubar">
            {groups.map(({ label, items }) => (
                <button key={label} role="menuitem" aria-haspopup="menu" onClick={(event) => open(event, items)}>
                    {label}
                </button>
            ))}
        </div>
    )
}

export default MenuBar
