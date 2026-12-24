import { extensionOf } from './file-system'

export const MAX_IMPORT_BYTES = 100 * 1024 * 1024

const TEXT_EXTENSIONS = [
    'txt',
    'md',
    'csv',
    'log',
    'json',
    'js',
    'ts',
    'tsx',
    'jsx',
    'css',
    'scss',
    'html',
    'htm',
    'xml',
    'yml',
    'yaml',
    'ini',
    'py',
    'sh',
    'bat',
    'sql'
]

const isText = (file: File) =>
    file.type !== 'image/svg+xml' && (file.type.startsWith('text/') || TEXT_EXTENSIONS.includes(extensionOf(file.name)))

const readAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
    })

export const readImport = async (file: File) => {
    if (isText(file)) return file.text()
    const isSavedByWordPad = extensionOf(file.name) === 'doc' && (await file.slice(0, 1).text()) === '<'
    return isSavedByWordPad ? file.text() : readAsDataUrl(file)
}
