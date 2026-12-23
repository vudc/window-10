export type Operator = '+' | '-' | '×' | '÷'

export interface CalculatorState {
    display: string
    value: number
    expression: string
    accumulator: number | null
    operator: Operator | null
    repeat: { operator: Operator; operand: number } | null
    awaiting: boolean
    fresh: boolean
    error: boolean
    memory: number | null
}

export const initialCalculator: CalculatorState = {
    display: '0',
    value: 0,
    expression: '',
    accumulator: null,
    operator: null,
    repeat: null,
    awaiting: false,
    fresh: true,
    error: false,
    memory: null
}

const MAX_DIGITS = 16

export const formatNumber = (value: number) => {
    const rounded = Number(value.toPrecision(15))
    return Object.is(rounded, -0) ? '0' : String(rounded)
}

const compute = (left: number, operator: Operator, right: number) => {
    if (operator === '+') return left + right
    if (operator === '-') return left - right
    if (operator === '×') return left * right
    return left / right
}

const fail = (state: CalculatorState, message: string): CalculatorState => ({
    ...initialCalculator,
    memory: state.memory,
    display: message,
    error: true
})

const failureFor = (operator: Operator, right: number) => (operator === '÷' && right === 0 ? 'Cannot divide by zero' : 'Overflow')

const pendingText = ({ operator, accumulator }: CalculatorState) => (operator ? `${formatNumber(accumulator)} ${operator} ` : '')

const show = (state: CalculatorState, value: number, expression: string): CalculatorState => ({
    ...state,
    value,
    expression,
    display: formatNumber(value),
    awaiting: false,
    fresh: true
})

const type = (state: CalculatorState, display: string): CalculatorState => ({
    ...state,
    display,
    value: Number(display),
    awaiting: false,
    fresh: false
})

const unary = (state: CalculatorState, label: string, apply: (value: number) => number, message: string): CalculatorState => {
    const result = apply(state.value)
    if (!Number.isFinite(result)) return fail(state, message)
    return show(state, result, `${pendingText(state)}${label}(${formatNumber(state.value)})`)
}

const enterDigit = (state: CalculatorState, digit: string): CalculatorState => {
    if (state.fresh) return { ...type(state, digit === '.' ? '0.' : digit), expression: pendingText(state) }
    if (digit === '.' && state.display.includes('.')) return state
    if (state.display.replace(/\D/g, '').length >= MAX_DIGITS) return state
    return type(state, state.display === '0' && digit !== '.' ? digit : state.display + digit)
}

const chooseOperator = (state: CalculatorState, operator: Operator): CalculatorState => {
    if (state.awaiting) return { ...state, operator, expression: `${formatNumber(state.accumulator)} ${operator}` }
    const accumulator = state.operator ? compute(state.accumulator, state.operator, state.value) : state.value
    if (!Number.isFinite(accumulator)) return fail(state, failureFor(state.operator, state.value))
    const chosen = show(state, accumulator, `${formatNumber(accumulator)} ${operator}`)
    return { ...chosen, accumulator, operator, repeat: null, awaiting: true }
}

const equals = (state: CalculatorState): CalculatorState => {
    const repeated = !state.operator
    if (repeated && !state.repeat) return show(state, state.value, `${formatNumber(state.value)} =`)
    const left = repeated ? state.value : state.accumulator
    const operator = repeated ? state.repeat.operator : state.operator
    const right = repeated ? state.repeat.operand : state.value
    const result = compute(left, operator, right)
    if (!Number.isFinite(result)) return fail(state, failureFor(operator, right))
    const shown = show(state, result, `${formatNumber(left)} ${operator} ${formatNumber(right)} =`)
    return { ...shown, operator: null, repeat: { operator, operand: right } }
}

const percent = (state: CalculatorState): CalculatorState => {
    const base = state.operator === '+' || state.operator === '-' ? state.accumulator : 1
    const result = state.operator ? (base * state.value) / 100 : 0
    return show(state, result, `${pendingText(state)}(${formatNumber(result)})`)
}

const negate = (state: CalculatorState): CalculatorState => {
    if (state.value === 0) return state
    const display = state.display.startsWith('-') ? state.display.slice(1) : `-${state.display}`
    return { ...state, display, value: -state.value, awaiting: false }
}

const backspace = (state: CalculatorState): CalculatorState => {
    if (state.fresh) return state
    return type(state, /^-?\d$/.test(state.display) ? '0' : state.display.slice(0, -1))
}

export const press = (state: CalculatorState, key: string): CalculatorState => {
    const cleared = { ...initialCalculator, memory: state.memory }
    if (key === 'C') return cleared
    if (state.error) return key === 'CE' ? cleared : /^[\d.]$/.test(key) ? enterDigit(cleared, key) : state
    if (/^[\d.]$/.test(key)) return enterDigit(state, key)
    switch (key) {
        case '+':
        case '-':
        case '×':
        case '÷':
            return chooseOperator(state, key)
        case '=':
            return equals(state)
        case 'CE':
            return type(state, '0')
        case '⌫':
            return backspace(state)
        case '±':
            return negate(state)
        case '%':
            return percent(state)
        case '√':
            return unary(state, '√', Math.sqrt, 'Invalid input')
        case 'x²':
            return unary(state, 'sqr', (value) => value * value, 'Overflow')
        case '1/x':
            return unary(state, '1/', (value) => 1 / value, 'Cannot divide by zero')
        case 'MC':
            return { ...state, memory: null }
        case 'MR':
            return state.memory === null ? state : show(state, state.memory, pendingText(state))
        case 'M+':
            return { ...state, memory: (state.memory ?? 0) + state.value, fresh: true }
        case 'M-':
            return { ...state, memory: (state.memory ?? 0) - state.value, fresh: true }
        case 'MS':
            return { ...state, memory: state.value, fresh: true }
        default:
            return state
    }
}
