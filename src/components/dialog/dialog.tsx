import cn from 'classnames'
import { KeyboardEvent, useEffect, useRef } from 'react'
import { useShell } from '../../system/shell-context'
import Glyph from '../glyph'
import styles from './dialog.module.scss'

const SYMBOLS = { info: 'i', warning: '!', error: '×', question: '?' }

const Dialog = () => {
    const { dialogs, answer } = useShell()
    const dialog = dialogs[0]
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!dialog) return
        const previous = document.activeElement as HTMLElement
        ref.current.querySelector<HTMLElement>('[data-primary]').focus()
        return () => previous?.focus({ preventScroll: true })
    }, [dialog])

    if (!dialog) return null

    const { id, title, message, tone = 'info', buttons = ['OK'] } = dialog
    const cancel = () => answer(id, null)

    const onKeyDown = (event: KeyboardEvent) => {
        event.stopPropagation()
        if (event.key === 'Escape') cancel()
        if (event.key !== 'Tab') return
        const focusable = Array.from(ref.current.querySelectorAll('button'))
        const next = focusable.indexOf(document.activeElement as HTMLButtonElement) + (event.shiftKey ? -1 : 1)
        focusable[(next + focusable.length) % focusable.length].focus()
        event.preventDefault()
    }

    return (
        <div className={styles.backdrop} onKeyDown={onKeyDown} onContextMenu={(event) => event.preventDefault()}>
            <div ref={ref} key={id} role="alertdialog" aria-modal="true" aria-label={title} className={styles.dialog}>
                <div className={styles.title}>
                    <span>{title}</span>
                    <button aria-label="Close" onClick={cancel}>
                        <Glyph name="clear" size={12} />
                    </button>
                </div>
                <div className={styles.body}>
                    <span className={cn(styles.tone, styles[tone])}>{SYMBOLS[tone]}</span>
                    <p>{message}</p>
                </div>
                <div className={styles.actions}>
                    {buttons.map((button, index) => (
                        <button
                            key={button}
                            data-primary={index === 0 || undefined}
                            className={styles.button}
                            onClick={() => answer(id, button)}
                        >
                            {button}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default Dialog
