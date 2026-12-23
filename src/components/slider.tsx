interface SliderProps {
    label: string
    value: number
    min?: number
    max?: number
    onChange: (value: number) => void
    onCommit?: () => void
}

const Slider = ({ label, value, min = 0, max = 100, onChange, onCommit }: SliderProps) => (
    <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onCommit}
        style={{ flex: 1, width: '100%', minWidth: 0 }}
    />
)

export default Slider
