const SEARCH = 'https://www.bing.com/search?q='

export const toUrl = (input: string) => {
    const text = input.trim()
    if (!text) return ''
    if (/^https?:\/\//i.test(text)) return text
    const looksLikeHost = /^(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?([/?#]\S*)?$/i.test(text)
    return looksLikeHost ? `https://${text}` : SEARCH + encodeURIComponent(text)
}

export const hostOf = (url: string) => {
    try {
        return new URL(url).hostname.replace(/^www\./, '')
    } catch {
        return url
    }
}
