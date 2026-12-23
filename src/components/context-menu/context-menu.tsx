import cn from 'classnames'
import { KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MenuItem, useShell } from '../../system/shell-context'
import AppIcon from '../app-icon'
import Glyph from '../glyph'
import styles from './context-menu.module.scss'

interface MenuListProps {
    items: MenuItem[]
    x: number
    y: number
    above?: boolean
    flipX?: number
    onClose: () => void
    onBack?: () => void
}

const SCREEN_MARGIN = 4

const isSelectable = (item: MenuItem) => !item.separator && !item.disabled

const MenuList = ({ items, x, y, above, flipX, onClose, onBack }: MenuListProps) => {
    const ref = useRef<HTMLDivElement>(null)
    const [position, setPosition] = useState({ left: x, top: y, visibility: 'hidden' as 'hidden' | 'visible' })
    const [highlighted, setHighlighted] = useState(-1)
    const [submenu, setSubmenu] = useState<{ index: number; x: number; y: number; flipX: number } | null>(null)

    useLayoutEffect(() => {
        const { offsetWidth: width, offsetHeight: height } = ref.current
        const overflowsRight = x + width > window.innerWidth - SCREEN_MARGIN
        const left = overflowsRight ? (flipX ?? x) - width : x
        const top = above || y + height > window.innerHeight - SCREEN_MARGIN ? y - height : y
        const maxTop = window.innerHeight - height - SCREEN_MARGIN
        setPosition({ left: Math.max(SCREEN_MARGIN, left), top: Math.max(SCREEN_MARGIN, Math.min(top, maxTop)), visibility: 'visible' })
    }, [x, y, above, flipX, items])

    useEffect(() => {
        if (position.visibility === 'visible') ref.current.focus({ preventScroll: true })
    }, [position.visibility])

    const openSubmenu = (index: number) => {
        const element = ref.current.children[index]
        if (!items[index].items || !element) return setSubmenu(null)
        const bounds = element.getBoundingClientRect()
        setSubmenu({ index, x: bounds.right - 3, y: bounds.top - 3, flipX: bounds.left + 3 })
    }

    const select = (index: number) => {
        const item = items[index]
        if (!item || !isSelectable(item)) return
        if (item.items) return openSubmenu(index)
        onClose()
        item.onSelect?.()
    }

    const step = (direction: 1 | -1) => {
        if (!items.some(isSelectable)) return
        let next = highlighted < 0 && direction < 0 ? 0 : highlighted
        do next = (next + direction + items.length) % items.length
        while (!isSelectable(items[next]))
        setHighlighted(next)
        setSubmenu(null)
    }

    const onKeyDown = (event: KeyboardEvent) => {
        const actions: Record<string, () => void> = {
            ArrowDown: () => step(1),
            ArrowUp: () => step(-1),
            ArrowRight: () => items[highlighted]?.items && openSubmenu(highlighted),
            ArrowLeft: () => onBack?.(),
            Enter: () => select(highlighted),
            ' ': () => select(highlighted),
            Escape: () => (onBack ?? onClose)()
        }
        event.stopPropagation()
        if (!actions[event.key]) return
        event.preventDefault()
        actions[event.key]()
    }

    return (
        <>
            <div ref={ref} role="menu" tabIndex={-1} className={styles.menu} style={position} onKeyDown={onKeyDown}>
                {items.map((item, index) =>
                    item.separator ? (
                        <div key={index} className={styles.separator} role="separator" />
                    ) : (
                        <button
                            key={index}
                            role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
                            aria-checked={item.checked}
                            aria-haspopup={item.items ? 'menu' : undefined}
                            tabIndex={-1}
                            disabled={item.disabled}
                            className={cn(styles.item, { [styles.highlighted]: highlighted === index || submenu?.index === index })}
                            onPointerEnter={() => {
                                setHighlighted(index)
                                openSubmenu(index)
                            }}
                            onClick={() => select(index)}
                        >
                            <span className={styles.icon}>
                                {item.checked ? (
                                    <Glyph name="check" size={12} />
                                ) : item.icon ? (
                                    <AppIcon name={item.icon} size={16} />
                                ) : null}
                            </span>
                            <span className={cn(styles.label, { [styles.bold]: item.bold })}>{item.label}</span>
                            {item.hint && <span className={styles.hint}>{item.hint}</span>}
                            {item.items && <Glyph name="chevronRight" size={10} />}
                        </button>
                    )
                )}
            </div>
            {submenu && (
                <MenuList
                    key={submenu.index}
                    items={items[submenu.index].items}
                    x={submenu.x}
                    y={submenu.y}
                    flipX={submenu.flipX}
                    onClose={onClose}
                    onBack={() => {
                        setSubmenu(null)
                        ref.current.focus()
                    }}
                />
            )}
        </>
    )
}

const ContextMenu = () => {
    const { menu, closeMenu } = useShell()
    const ref = useRef<HTMLDivElement>(null)
    const previousFocus = useRef<HTMLElement>(null)

    useEffect(() => {
        if (!menu) return
        previousFocus.current = document.activeElement as HTMLElement
        const onPointerDown = (event: PointerEvent) => {
            if (!ref.current?.contains(event.target as Node)) closeMenu()
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        window.addEventListener('blur', closeMenu)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true)
            window.removeEventListener('blur', closeMenu)
        }
    }, [menu, closeMenu])

    if (!menu) return null

    const close = () => {
        previousFocus.current?.focus({ preventScroll: true })
        closeMenu()
    }

    return (
        <div ref={ref} onContextMenu={(event) => event.preventDefault()}>
            <MenuList key={`${menu.x}-${menu.y}`} {...menu} onClose={close} />
        </div>
    )
}

export default ContextMenu
