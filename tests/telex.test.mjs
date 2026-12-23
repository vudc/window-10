import assert from 'node:assert/strict'
import test from 'node:test'
import { typeTelex } from '../src/lib/telex.ts'

const type = (keys) =>
    keys
        .split(' ')
        .map((word) => Array.from(word).reduce(typeTelex, ''))
        .join(' ')

const cases = [
    ['tieengs Vieetj', 'tiếng Việt'],
    ['xin chaof', 'xin chào'],
    ['ddaats nuowcs', 'đất nước'],
    ['Nguyeenx', 'Nguyễn'],
    ['nguwowif', 'người'],
    ['nguowif', 'người'],
    ['dduowngf', 'đường'],
    ['hoas hoasn', 'hóa hoán'],
    ['quas quoocs', 'quá quốc'],
    ['giaf gif', 'già gì'],
    ['muaw muwa', 'mưa mưa'],
    ['quaw', 'quă'],
    ['tuwj', 'tự'],
    ['Awn', 'Ăn'],
    ['DDAF', 'ĐÀ'],
    ['thuyeenf', 'thuyền'],
    ['tooi', 'tôi'],
    ['tieesng', 'tiếng'],
    ['banj banjz', 'bạn ban'],
    ['ass', 'as'],
    ['aaa', 'aa'],
    ['ddd', 'dd'],
    ['khoer', 'khỏe'],
    ['hello', 'hello'],
    ['str', 'str']
]

for (const [keys, expected] of cases) {
    test(`telex ${keys}`, () => assert.equal(type(keys), expected))
}
