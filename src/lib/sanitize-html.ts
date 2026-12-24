const TAGS = new Set([
    'P',
    'DIV',
    'BR',
    'B',
    'I',
    'U',
    'S',
    'STRIKE',
    'STRONG',
    'EM',
    'SPAN',
    'FONT',
    'H1',
    'H2',
    'H3',
    'UL',
    'OL',
    'LI',
    'BLOCKQUOTE'
])
const DROPPED = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'SVG', 'MATH', 'TITLE', 'NOSCRIPT'])
const STYLES = ['color', 'background-color', 'font-size', 'font-family', 'font-weight', 'font-style', 'text-align', 'text-decoration']
const FONT_ATTRIBUTES = ['color', 'size', 'face']

const cleanChildren = (source: Node, target: Node, output: Document) => {
    source.childNodes.forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
            target.appendChild(output.createTextNode(child.textContent))
            return
        }
        const isElement = child instanceof HTMLElement || (child as Element).tagName
        if (!isElement) return
        const element = child as HTMLElement
        const tag = element.tagName.toUpperCase()
        if (DROPPED.has(tag)) return
        if (!TAGS.has(tag)) {
            cleanChildren(element, target, output)
            return
        }
        const copy = output.createElement(tag)
        STYLES.forEach((property) => {
            const value = element.style?.getPropertyValue(property)
            if (value && !/url|expression|image/i.test(value)) copy.style.setProperty(property, value)
        })
        if (tag === 'FONT') {
            FONT_ATTRIBUTES.forEach((name) => element.hasAttribute(name) && copy.setAttribute(name, element.getAttribute(name)))
        }
        cleanChildren(element, copy, output)
        target.appendChild(copy)
    })
}

export const sanitizeHtml = (html: string) => {
    const parsed = new DOMParser().parseFromString(html, 'text/html')
    const output = document.implementation.createHTMLDocument('')
    cleanChildren(parsed.body, output.body, output)
    return output.body.innerHTML
}
