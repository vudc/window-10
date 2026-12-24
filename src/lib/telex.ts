const TONE_KEYS = 'zsfrxj'
const TONED: Record<string, string> = {
    a: 'aáàảãạ',
    ă: 'ăắằẳẵặ',
    â: 'âấầẩẫậ',
    e: 'eéèẻẽẹ',
    ê: 'êếềểễệ',
    i: 'iíìỉĩị',
    o: 'oóòỏõọ',
    ô: 'ôốồổỗộ',
    ơ: 'ơớờởỡợ',
    u: 'uúùủũụ',
    ư: 'ưứừửữự',
    y: 'yýỳỷỹỵ'
}
const HORNED: Record<string, string> = { a: 'ă', o: 'ơ', u: 'ư', â: 'ă', ô: 'ơ' }
const HATTED: Record<string, string> = { a: 'â', e: 'ê', o: 'ô', ă: 'â', ơ: 'ô' }
const MARKED = 'ăâêôơư'

interface Letter {
    base: string
    upper: boolean
}

const split = (word: string) => {
    let tone = 0
    const letters: Letter[] = Array.from(word.normalize('NFC')).map((character) => {
        const lower = character.toLowerCase()
        const base = Object.keys(TONED).find((vowel) => TONED[vowel].includes(lower))
        if (base) tone = TONED[base].indexOf(lower) || tone
        return { base: base ?? lower, upper: character !== lower }
    })
    return { letters, tone }
}

const isVowel = (letter?: Letter) => Boolean(letter && TONED[letter.base])

const vowelRange = (letters: Letter[]) => {
    let start = letters.findIndex(isVowel)
    if (start < 0) return null
    const text = letters.map((letter) => letter.base).join('')
    const hasGlide = text.startsWith('qu') || text.startsWith('gi')
    if (hasGlide && start === 1 && isVowel(letters[2])) start = 2
    let end = start
    while (isVowel(letters[end + 1])) end++
    return { start, end }
}

const tonePosition = (letters: Letter[]) => {
    const range = vowelRange(letters)
    if (!range) return -1
    for (let index = range.end; index >= range.start; index--) if (MARKED.includes(letters[index].base)) return index
    const count = range.end - range.start + 1
    if (count === 1) return range.start
    if (count > 2) return range.start + 1
    return range.end < letters.length - 1 ? range.end : range.start
}

const join = (letters: Letter[], tone: number) => {
    const position = tone ? tonePosition(letters) : -1
    return letters
        .map(({ base, upper }, index) => {
            const character = index === position ? TONED[base][tone] : base
            return upper ? character.toUpperCase() : character
        })
        .join('')
}

const lastIndexWhere = (letters: Letter[], matches: (letter: Letter) => boolean) => {
    for (let index = letters.length - 1; index >= 0; index--) if (matches(letters[index])) return index
    return -1
}

const replaceBase = (letters: Letter[], index: number, base: string) =>
    letters.map((letter, position) => (position === index ? { ...letter, base } : letter))

const applyHorn = (letters: Letter[]) => {
    const index = lastIndexWhere(letters, ({ base }) => Boolean(HORNED[base]))
    if (index < 0) return null
    const isPair = letters[index].base === 'o' && letters[index - 1]?.base === 'u' && letters[index - 2]?.base !== 'q'
    const isReversedPair = letters[index].base === 'u' && ['a', 'o'].includes(letters[index - 1]?.base)
    if (isPair) return replaceBase(replaceBase(letters, index, 'ơ'), index - 1, 'ư')
    if (letters[index].base === 'a' && letters[index - 1]?.base === 'u' && letters[index - 2]?.base !== 'q') {
        return replaceBase(letters, index - 1, 'ư')
    }
    return replaceBase(letters, isReversedPair ? index - 1 : index, HORNED[letters[isReversedPair ? index - 1 : index].base])
}

const UNMARKED: Record<string, string> = { ă: 'a', â: 'a', ê: 'e', ô: 'o', ơ: 'o', ư: 'u', đ: 'd' }

const undoMark = (letters: Letter[], marks: string) => {
    if (!letters.some(({ base }) => marks.includes(base))) return null
    return letters.map((letter) => (marks.includes(letter.base) ? { ...letter, base: UNMARKED[letter.base] } : letter))
}

export const typeTelex = (word: string, key: string): string => {
    const { letters, tone } = split(word)
    const lower = key.toLowerCase()
    const typed: Letter = { base: lower, upper: key !== lower }
    const plain = () => join([...letters, typed], tone)

    if (TONE_KEYS.includes(lower) && vowelRange(letters)) {
        const nextTone = TONE_KEYS.indexOf(lower)
        if (nextTone === tone) return tone ? `${join(letters, 0)}${key}` : plain()
        return join(letters, nextTone)
    }
    if (lower === 'w') {
        const unfinished = lastIndexWhere(letters, ({ base }) => base === 'o')
        if (unfinished > 0 && letters[unfinished - 1].base === 'ư') return join(replaceBase(letters, unfinished, 'ơ'), tone)
        const undone = undoMark(letters, 'ăơư')
        if (undone) return `${join(undone, tone)}${key}`
        const horned = applyHorn(letters)
        if (horned) return join(horned, tone)
        return vowelRange(letters) ? plain() : join([...letters, { ...typed, base: 'ư' }], tone)
    }
    if ('aeo'.includes(lower)) {
        const hat = HATTED[lower]
        const undone = undoMark(letters, hat)
        if (undone) return `${join(undone, tone)}${key}`
        const index = lastIndexWhere(letters, ({ base }) => HATTED[base] === hat)
        if (index >= 0) return join(replaceBase(letters, index, hat), tone)
    }
    if (lower === 'd' && letters[0]?.base === 'd') return join(replaceBase(letters, 0, 'đ'), tone)
    if (lower === 'd' && letters[0]?.base === 'đ') return `${join(replaceBase(letters, 0, 'd'), tone)}${key}`
    return plain()
}
