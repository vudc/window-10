export interface Pixels {
    data: Uint8ClampedArray
    width: number
    height: number
}

const TOLERANCE = 40

export const floodFill = ({ data, width, height }: Pixels, x: number, y: number, color: [number, number, number]) => {
    const start = y * width + x
    const [r, g, b, a] = [0, 1, 2, 3].map((channel) => data[start * 4 + channel])
    if (r === color[0] && g === color[1] && b === color[2] && a === 255) return
    const visited = new Uint8Array(width * height)
    const matches = (index: number) => {
        if (visited[index]) return false
        const at = index * 4
        const distance = Math.abs(data[at] - r) + Math.abs(data[at + 1] - g) + Math.abs(data[at + 2] - b) + Math.abs(data[at + 3] - a)
        return distance <= TOLERANCE
    }
    const stack = [start]
    while (stack.length) {
        const seed = stack.pop()
        if (!matches(seed)) continue
        const row = Math.floor(seed / width)
        const rowStart = row * width
        let left = seed
        while (left > rowStart && matches(left - 1)) left--
        let above = false
        let below = false
        for (let index = left; index < rowStart + width && matches(index); index++) {
            visited[index] = 1
            data.set([...color, 255], index * 4)
            const canAbove = row > 0 && matches(index - width)
            const canBelow = row < height - 1 && matches(index + width)
            if (canAbove && !above) stack.push(index - width)
            if (canBelow && !below) stack.push(index + width)
            above = canAbove
            below = canBelow
        }
    }
}
