import { ReactNode } from 'react'
import styles from './settings.module.scss'

interface ToggleProps {
    label: string
    on: boolean
    disabled?: boolean
    onChange: (on: boolean) => void
}

export const Toggle = ({ label, on, disabled, onChange }: ToggleProps) => (
    <div className={styles.field}>
        <span>{label}</span>
        <button
            role="switch"
            aria-label={label}
            aria-checked={on}
            disabled={disabled}
            className={styles.switch}
            onClick={() => onChange(!on)}
        >
            <i />
            {on ? 'On' : 'Off'}
        </button>
    </div>
)

interface ChoiceProps<T extends string> {
    label: string
    value: T
    options: { value: T; label: string }[]
    onChange: (value: T) => void
}

export const Choice = <T extends string>({ label, value, options, onChange }: ChoiceProps<T>) => (
    <label className={styles.field}>
        {label}
        <select value={value} onChange={(event) => onChange(event.target.value as T)}>
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    </label>
)

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className={styles.field}>
        <span>{label}</span>
        <div>{children}</div>
    </div>
)
