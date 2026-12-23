const INLINE_LIMIT = 50000
const EMPTY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='

const objectUrls = new Map<string, string>()

const toObjectUrl = (dataUrl: string) => {
    const cached = objectUrls.get(dataUrl)
    if (cached) return cached
    const [header, body] = dataUrl.split(',', 2)
    const bytes = Uint8Array.from(atob(body), (character) => character.charCodeAt(0))
    const url = URL.createObjectURL(new Blob([bytes], { type: header.slice('data:'.length).split(';')[0] }))
    objectUrls.set(dataUrl, url)
    return url
}

export const asset = (content: string) => {
    if (content.startsWith('/assets/')) return `${process.env.assetPath ?? ''}${content}`
    if (/^data:[^,]*;base64,/.test(content)) return content.length > INLINE_LIMIT ? toObjectUrl(content) : content
    if (content.startsWith('data:')) return content
    if (/^\s*<(\?xml|svg)/.test(content)) return `data:image/svg+xml,${encodeURIComponent(content)}`
    return EMPTY_IMAGE
}
