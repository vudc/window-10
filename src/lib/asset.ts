const INLINE_LIMIT = 50000
const EMPTY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='

const MAX_OBJECT_URLS = 100

export const isEncoded = (content = '') => /^data:[^,\s]*;base64,/.test(content)

const objectUrls = new Map<string, string>()

const toObjectUrl = (dataUrl: string) => {
    const cached = objectUrls.get(dataUrl)
    if (cached) {
        objectUrls.delete(dataUrl)
        objectUrls.set(dataUrl, cached)
        return cached
    }
    const [header, body] = dataUrl.split(',', 2)
    const decoded = atob(body)
    const bytes = new Uint8Array(decoded.length)
    for (let index = 0; index < decoded.length; index++) bytes[index] = decoded.charCodeAt(index)
    const url = URL.createObjectURL(new Blob([bytes], { type: header.slice('data:'.length).split(';')[0] }))
    objectUrls.set(dataUrl, url)
    if (objectUrls.size > MAX_OBJECT_URLS) {
        const [oldest, oldestUrl] = objectUrls.entries().next().value
        objectUrls.delete(oldest)
        URL.revokeObjectURL(oldestUrl)
    }
    return url
}

export const asset = (content: string) => {
    if (content.startsWith('/assets/')) return `${process.env.assetPath ?? ''}${content}`
    if (isEncoded(content)) return content.length > INLINE_LIMIT ? toObjectUrl(content) : content
    if (content.startsWith('data:')) return content
    if (/^\s*<(\?xml|svg)/.test(content)) return `data:image/svg+xml,${encodeURIComponent(content)}`
    return EMPTY_IMAGE
}
