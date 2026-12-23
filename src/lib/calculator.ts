export type Operator = '+' | '-' | '×' | '÷'

export interface CalculatorState {
    display: string
    expression: string
    accumulator: number | null
    operator: Operator | null
    repeat: { operator: Operator; operand: number } | null
    fresh: boolean
    error: boolean
    memory: number | null
}

export const initialCalculator: CalculatorState = {
    display: '0',
    expression: '',
    accumulator: null,
    operator: null,
    repeat: null,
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

const unary = (state: CalculatorState, label: string, apply: (value: number) => number, message: string): CalculatorState => {
    const value = Number(state.display)
    const result = apply(value)
    if (!Number.isFinite(result)) return fail(state, message)
    const pending = state.operator ? `${formatNumber(state.accumulator)} ${state.operator} ` : ''
    return { ...state, display: formatNumber(result), expression: `${pending}${label}(${formatNumber(value)})`, fresh: true }
}

const enterDigit = (state: CalculatorState, digit: string): CalculatorState => {
    if (state.fresh) {
        const expression = state.operator ? `${formatNumber(state.accumulator)} ${state.operator}` : ''
        return { ...state, display: digit === '.' ? '0.' : digit, expression, fresh: false }
    }
    if (digit === '.' && state.display.includes('.')) return state
    if (state.display.replace(/\D/g, '').length >= MAX_DIGITS) return state
    return { ...state, display: state.display === '0' && digit !== '.' ? digit : state.display + digit }
}

const chooseOperator = (state: CalculatorState, operator: Operator): CalculatorState => {
    const value = Number(state.display)
    const awaitingOperand = state.operator && state.fresh && !state.expression.endsWith(')')
    if (awaitingOperand) return { ...state, operator, expression: `${formatNumber(state.accumulator)} ${operator}` }
    const accumulator = state.operator ? compute(state.accumulator, state.operator, value) : value
    if (!Number.isFinite(accumulator)) return fail(state, failureFor(state.operator, value))
    return {
        ...state,
        accumulator,
        operator,
        repeat: null,
        display: formatNumber(accumulator),
        expression: `${formatNumber(accumulator)} ${operator}`,
        fresh: true
    }
}

const equals = (state: CalculatorState): CalculatorState => {
    const value = Number(state.display)
    const repeated = !state.operator
    if (repeated && !state.repeat) return { ...state, expression: `${formatNumber(value)} =`, fresh: true }
    const left = repeated ? value : state.accumulator
    const operator = repeated ? state.repeat.operator : state.operator
    const right = repeated ? state.repeat.operand : value
    const result = compute(left, operator, right)
    if (!Number.isFinite(result)) return fail(state, failureFor(operator, right))
    return {
        ...state,
        display: formatNumber(result),
        expression: `${formatNumber(left)} ${operator} ${formatNumber(right)} =`,
        operator: null,
        repeat: { operator, operand: right },
        fresh: true
    }
}

const percent = (state: CalculatorState): CalculatorState => {
    const value = Number(state.display)
    const base = state.operator === '+' || state.operator === '-' ? state.accumulator : 1
    const result = state.operator ? (base * value) / 100 : 0
    const pending = state.operator ? `${formatNumber(state.accumulator)} ${state.operator} ` : ''
    return { ...state, display: formatNumber(result), expression: `${pending}(${formatNumber(result)})`, fresh: true }
}

const negate = (state: CalculatorState): CalculatorState => {
    if (Number(state.display) === 0) return state
    return { ...state, display: state.display.startsWith('-') ? state.display.slice(1) : `-${state.display}` }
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
            return { ...state, display: '0', fresh: false }
        case '⌫':
            return state.fresh ? state : { ...state, display: /^-?\d$/.test(state.display) ? '0' : state.display.slice(0, -1) }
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
            return state.memory === null ? state : { ...enterDigit({ ...state, fresh: true }, '0'), display: formatNumber(state.memory) }
        case 'M+':
            return { ...state, memory: (state.memory ?? 0) + Number(state.display), fresh: true }
        case 'M-':
            return { ...state, memory: (state.memory ?? 0) - Number(state.display), fresh: true }
        case 'MS':
            return { ...state, memory: Number(state.display), fresh: true }
        default:
            return state
    }
}
