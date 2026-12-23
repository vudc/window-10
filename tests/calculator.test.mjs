import assert from 'node:assert/strict'
import test from 'node:test'
import { initialCalculator, press } from '../src/lib/calculator.ts'

const type = (keys) => keys.split(' ').reduce(press, initialCalculator)

const cases = [
    ['1 2 + 3 =', '15'],
    ['2 + 3 × 4 =', '20'],
    ['0 . 1 + 0 . 2 =', '0.3'],
    ['5 + = =', '15'],
    ['1 0 - 3 = = =', '1'],
    ['9 √', '3'],
    ['5 + 9 √ =', '8'],
    ['2 0 0 + 1 0 % =', '220'],
    ['8 + × 2 =', '16'],
    ['5 ±', '-5'],
    ['1 2 3 ⌫', '12'],
    ['5 ± ⌫', '0'],
    ['1 ÷ 0 =', 'Cannot divide by zero'],
    ['1 ÷ 0 = 7', '7'],
    ['4 ± √', 'Invalid input'],
    ['7 MS C 2 + MR =', '9'],
    ['2 + 3 = 4 + 1 =', '5'],
    ['6 + 4 CE 3 =', '9'],
    ['. 5 + . 5 =', '1']
]

for (const [keys, expected] of cases) {
    test(`${keys} shows ${expected}`, () => assert.equal(type(keys).display, expected))
}
