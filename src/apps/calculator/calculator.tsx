import cn from 'classnames'
import { KeyboardEvent, useReducer } from 'react'
import { initialCalculator, press } from '../../lib/calculator'
import styles from './calculator.module.scss'

const KEYS = ['%', 'CE', 'C', '⌫', '1/x', 'x²', '√', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '±', '0', '.', '=']
const MEMORY_KEYS = ['MC', 'MR', 'M+', 'M-', 'MS']
const LABELS: Record<string, string> = {
    '⌫': 'Backspace',
    '÷': 'Divide by',
    '×': 'Multiply by',
    '-': 'Minus',
    '+': 'Plus',
    '=': 'Equals',
    '±': 'Positive negative',
    '√': 'Square root',
    'x²': 'Square',
    '1/x': 'Reciprocal',
    '%': 'Percent',
    CE: 'Clear entry',
    C: 'Clear'
}
const KEYBOARD: Record<string, string> = {
    Enter: '=',
    '*': '×',
    '/': '÷',
    Backspace: '⌫',
    Escape: 'C',
    Delete: 'CE',
    F9: '±',
    '@': '√',
    ',': '.'
}

const group = (display: string) => {
    if (!/^-?\d+(\.\d*)?$/.test(display)) return display
    const [whole, fraction] = display.split('.')
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    return fraction === undefined ? grouped : `${grouped}.${fraction}`
}

const Calculator = () => {
    const [state, dispatch] = useReducer(press, initialCalculator)
    const display = group(state.display)

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.ctrlKey || event.altKey || event.metaKey) return
        const key = KEYBOARD[event.key] ?? event.key
        if (!KEYS.includes(key)) return
        event.preventDefault()
        dispatch(key)
    }

    return (
        <div className={styles.calculator} tabIndex={-1} data-autofocus onKeyDown={onKeyDown}>
            <div className={styles.mode}>Standard</div>
            <div className={styles.expression}>
                <span>{state.expression}</span>
            </div>
            <div className={styles.display} role="status" aria-label="Display" style={{ fontSize: Math.min(46, 500 / display.length) }}>
                {display}
            </div>
            <div className={styles.memory}>
                {MEMORY_KEYS.map((key) => (
                    <button key={key} disabled={state.memory === null && (key === 'MC' || key === 'MR')} onClick={() => dispatch(key)}>
                        {key}
                    </button>
                ))}
            </div>
            <div className={styles.keys}>
                {KEYS.map((key) => (
                    <button
                        key={key}
                        aria-label={LABELS[key]}
                        className={cn({ [styles.digit]: /^[\d.±]$/.test(key), [styles.equals]: key === '=' })}
                        onClick={() => dispatch(key)}
                    >
                        {key}
                    </button>
                ))}
            </div>
        </div>
    )
}

export default Calculator
