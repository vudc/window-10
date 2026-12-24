export const readableOn = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16))
    return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? '#000' : '#fff'
}
