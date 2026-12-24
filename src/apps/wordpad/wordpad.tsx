import { ClipboardEvent, KeyboardEvent, MouseEvent, useEffect, useRef, useState } from 'react'
import Glyph from '../../components/glyph'
import { isEncoded } from '../../lib/asset'
import { DOCUMENTS, extensionOf, FsNode } from '../../lib/file-system'
import { sanitizeHtml } from '../../lib/sanitize-html'
import { AppProps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useWindowsApi, useWindowTitle } from '../../system/windows-context'
import FileDialog from '../shared/file-dialog'
import MenuBar from '../shared/menu-bar'
import { useDocumentFile } from '../shared/use-document-file'
import styles from './wordpad.module.scss'

const TOGGLES = [
    { command: 'bold', label: 'Bold', symbol: <b>B</b> },
    { command: 'italic', label: 'Italic', symbol: <i>I</i> },
    { command: 'underline', label: 'Underline', symbol: <u>U</u> },
    { command: 'strikeThrough', label: 'Strikethrough', symbol: <s>S</s> },
    { command: 'insertUnorderedList', label: 'Bullets', symbol: '•' },
    { command: 'insertOrderedList', label: 'Numbering', symbol: '1.' },
    { command: 'justifyLeft', label: 'Align left', symbol: '⇤' },
    { command: 'justifyCenter', label: 'Center', symbol: '↔' },
    { command: 'justifyRight', label: 'Align right', symbol: '⇥' }
]
const FONTS = ['Calibri', 'Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Comic Sans MS']
const SIZES = [
    { value: '2', label: 'Small' },
    { value: '3', label: 'Normal' },
    { value: '5', label: 'Large' },
    { value: '6', label: 'Huge' }
]

const isDocument = (node: FsNode) => node.type === 'file' && ['doc', 'txt'].includes(extensionOf(node.name)) && !isEncoded(node.content)

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>')
const htmlOf = (node?: FsNode) => {
    if (!node) return ''
    return extensionOf(node.name) === 'txt' ? escapeHtml(node.content) : sanitizeHtml(node.content)
}

const WordPad = ({ windowId, payload }: AppProps) => {
    const { fs } = useFiles()
    const { requestClose } = useWindowsApi()
    const page = useRef<HTMLDivElement>(null)
    const [dirty, setDirty] = useState(false)
    const [active, setActive] = useState<string[]>([])
    const opened = fs[payload.nodeId]
    const { file, name, dialog, setDialog, setFileId, save, saveAs, cancelDialog, confirmDiscard, prepareOpen } = useDocumentFile({
        windowId,
        appName: 'WordPad',
        initialId: opened && isDocument(opened) ? opened.id : undefined,
        dirty,
        read: (fileName) => (extensionOf(fileName) === 'txt' ? page.current.innerText : sanitizeHtml(page.current.innerHTML)),
        onSaved: () => setDirty(false)
    })
    useWindowTitle(windowId, `${dirty ? '*' : ''}${name} - WordPad`)

    useEffect(() => {
        page.current.innerHTML = htmlOf(opened)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        const readFormatting = () => {
            if (!page.current?.contains(document.getSelection().anchorNode)) return
            setActive(TOGGLES.map((toggle) => toggle.command).filter((command) => document.queryCommandState(command)))
        }
        document.addEventListener('selectionchange', readFormatting)
        return () => document.removeEventListener('selectionchange', readFormatting)
    }, [])

    const format = (command: string, value?: string) => {
        page.current.focus()
        document.execCommand('styleWithCSS', false, 'false')
        document.execCommand(command, false, value)
        setActive(TOGGLES.map((toggle) => toggle.command).filter((item) => document.queryCommandState(item)))
    }

    const show = (html: string, id: string | null) => {
        page.current.innerHTML = html
        setFileId(id)
        setDirty(false)
    }

    const paste = (event: ClipboardEvent) => {
        event.preventDefault()
        const html = event.clipboardData.getData('text/html')
        const content = html ? sanitizeHtml(html) : escapeHtml(event.clipboardData.getData('text/plain'))
        document.execCommand('insertHTML', false, content)
    }

    const onKeyDown = (event: KeyboardEvent) => {
        if (!event.ctrlKey) return
        const shortcuts: Record<string, () => void> = {
            s: () => (event.shiftKey ? setDialog('save') : save()),
            o: () => setDialog('open')
        }
        const run = shortcuts[event.key.toLowerCase()]
        if (!run) return
        event.preventDefault()
        run()
    }

    const keepSelection = (event: MouseEvent) => event.preventDefault()

    const menus = [
        {
            label: 'File',
            items: [
                { label: 'New', onSelect: async () => (await confirmDiscard()) && show('', null) },
                { label: 'Open...', hint: 'Ctrl+O', onSelect: () => setDialog('open') },
                { label: 'Save', hint: 'Ctrl+S', onSelect: save },
                { label: 'Save as...', hint: 'Ctrl+Shift+S', onSelect: () => setDialog('save') },
                { separator: true },
                { label: 'Exit', onSelect: () => requestClose(windowId) }
            ]
        }
    ]

    return (
        <div className={styles.wordpad} onKeyDown={onKeyDown}>
            <MenuBar groups={menus} />
            <div className={styles.ribbon} role="toolbar" aria-label="Formatting">
                <button aria-label="Undo" onMouseDown={keepSelection} onClick={() => format('undo')}>
                    <Glyph name="back" />
                </button>
                <button aria-label="Redo" onMouseDown={keepSelection} onClick={() => format('redo')}>
                    <Glyph name="forward" />
                </button>
                <hr />
                <select aria-label="Style" value="" onChange={(event) => format('formatBlock', event.target.value)}>
                    <option value="" disabled>
                        Style
                    </option>
                    <option value="div">Body</option>
                    <option value="h1">Heading 1</option>
                    <option value="h2">Heading 2</option>
                    <option value="blockquote">Quote</option>
                </select>
                <select aria-label="Font" value="" onChange={(event) => format('fontName', event.target.value)}>
                    <option value="" disabled>
                        Font
                    </option>
                    {FONTS.map((font) => (
                        <option key={font}>{font}</option>
                    ))}
                </select>
                <select aria-label="Font size" value="" onChange={(event) => format('fontSize', event.target.value)}>
                    <option value="" disabled>
                        Size
                    </option>
                    {SIZES.map(({ value, label }) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                <hr />
                {TOGGLES.map(({ command, label, symbol }) => (
                    <button
                        key={command}
                        aria-label={label}
                        title={label}
                        aria-pressed={active.includes(command)}
                        onMouseDown={keepSelection}
                        onClick={() => format(command)}
                    >
                        {symbol}
                    </button>
                ))}
                <hr />
                <input
                    type="color"
                    aria-label="Text color"
                    title="Text color"
                    defaultValue="#c00000"
                    onChange={(event) => format('foreColor', event.target.value)}
                />
            </div>
            <div className={styles.desk}>
                <div
                    ref={page}
                    className={styles.page}
                    contentEditable
                    suppressContentEditableWarning
                    role="textbox"
                    aria-multiline="true"
                    aria-label="Document"
                    data-autofocus
                    onInput={() => setDirty(true)}
                    onPaste={paste}
                    onDrop={(event) => event.preventDefault()}
                />
            </div>
            {dialog && (
                <FileDialog
                    mode={dialog}
                    folderId={file?.parentId ?? DOCUMENTS}
                    fileName={dialog === 'save' ? file?.name ?? 'Document.doc' : ''}
                    extension="doc"
                    accept={isDocument}
                    onOpen={async (node) => {
                        const fresh = await prepareOpen(node.id)
                        if (fresh) show(htmlOf(fresh), fresh.id)
                    }}
                    onSave={saveAs}
                    onCancel={cancelDialog}
                />
            )}
        </div>
    )
}

export default WordPad
