import { KeyboardEvent, useCallback, useRef, useState } from 'react'
import Glyph from '../../components/glyph'
import { createNode, DOCUMENTS, FsNode, isImage, newId, writeFile } from '../../lib/file-system'
import { AppProps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useShell } from '../../system/shell-context'
import { useFileActions } from '../../system/use-file-actions'
import { useCloseGuard, useRestorePayload, useWindowsApi, useWindowTitle } from '../../system/windows-context'
import FileDialog from '../shared/file-dialog'
import MenuBar from '../shared/menu-bar'
import styles from './notepad.module.scss'

const BASE_FONT = 15
const ZOOM_STEP = 10

const isText = (node: FsNode) => node.type === 'file' && !isImage(node)

const Notepad = ({ windowId, payload }: AppProps) => {
    const { fs, current, apply } = useFiles()
    const { ask } = useShell()
    const { launch, requestClose } = useWindowsApi()
    const { attempt } = useFileActions()
    const area = useRef<HTMLTextAreaElement>(null)
    const [fileId, setFileId] = useState(payload.nodeId ?? null)
    const [text, setText] = useState(() => fs[payload.nodeId]?.content ?? '')
    const [saved, setSaved] = useState(text)
    const [wrap, setWrap] = useState(true)
    const [statusBar, setStatusBar] = useState(true)
    const [zoom, setZoom] = useState(100)
    const [caret, setCaret] = useState(0)
    const [dialog, setDialog] = useState<'open' | 'save' | null>(null)
    const [finding, setFinding] = useState(false)
    const [needle, setNeedle] = useState('')
    const [replacement, setReplacement] = useState('')
    const afterSave = useRef<(saved: boolean) => void>(null)

    const file = fs[fileId]
    const name = file?.name ?? 'Untitled'
    const dirty = text !== saved
    useWindowTitle(windowId, `${dirty ? '*' : ''}${name} - Notepad`)
    useRestorePayload(windowId, fileId ? { nodeId: fileId } : {})

    const finishSave = useCallback((success: boolean) => {
        afterSave.current?.(success)
        afterSave.current = null
    }, [])

    const save = useCallback(() => {
        if (!current()[fileId]) {
            setDialog('save')
            return
        }
        const success = attempt(() => apply((next) => writeFile(next, fileId, text)))
        if (success) setSaved(text)
        finishSave(success)
    }, [apply, attempt, current, fileId, finishSave, text])

    const saveAs = (folderId: string, fileName: string, existingId: string | null) => {
        const id = existingId ?? newId()
        const success = attempt(() =>
            apply((next) =>
                existingId
                    ? writeFile(next, id, text)
                    : createNode(next, { id, parentId: folderId, name: fileName, type: 'file', content: text })
            )
        )
        if (success) {
            setFileId(id)
            setSaved(text)
        }
        setDialog(null)
        finishSave(success)
    }

    const confirmDiscard = useCallback(async () => {
        if (!dirty) return true
        const answer = await ask({
            title: 'Notepad',
            message: `Do you want to save changes to ${name}?`,
            tone: 'question',
            buttons: ['Save', "Don't save", 'Cancel']
        })
        if (answer !== 'Save') return answer === "Don't save"
        return new Promise<boolean>((resolve) => {
            afterSave.current = resolve
            save()
        })
    }, [ask, dirty, name, save])
    useCloseGuard(windowId, dirty ? confirmDiscard : null)

    const reset = (content: string, id: string | null) => {
        setText(content)
        setSaved(content)
        setFileId(id)
        setCaret(0)
    }

    const insert = (value: string) => {
        area.current.focus()
        document.execCommand('insertText', false, value)
    }

    const edit = (command: string) => {
        area.current.focus()
        document.execCommand(command)
    }

    const pasteText = async () => {
        try {
            insert(await navigator.clipboard.readText())
        } catch {
            ask({ title: 'Notepad', message: 'The browser blocked clipboard access. Press Ctrl+V instead.', tone: 'info' })
        }
    }

    const findNext = () => {
        if (!needle) return
        const haystack = area.current.value.toLowerCase()
        const from = area.current.selectionEnd
        const found = haystack.indexOf(needle.toLowerCase(), from)
        const position = found >= 0 ? found : haystack.indexOf(needle.toLowerCase())
        if (position < 0) {
            ask({ title: 'Notepad', message: `Cannot find "${needle}"`, tone: 'info' })
            return
        }
        area.current.focus()
        area.current.setSelectionRange(position, position + needle.length)
    }

    const replaceNext = () => {
        const { selectionStart, selectionEnd, value } = area.current
        if (needle && value.slice(selectionStart, selectionEnd).toLowerCase() === needle.toLowerCase()) insert(replacement)
        findNext()
    }

    const changeZoom = (delta: number) => setZoom((value) => Math.max(50, Math.min(300, value + delta)))

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'F3') {
            event.preventDefault()
            findNext()
        }
        if (event.key === 'F5') {
            event.preventDefault()
            insert(new Date().toLocaleString('en-US'))
        }
        if (event.key === 'Escape') setFinding(false)
        if (!event.ctrlKey) return
        const shortcuts: Record<string, () => void> = {
            s: () => (event.shiftKey ? setDialog('save') : save()),
            o: () => setDialog('open'),
            f: () => setFinding(true),
            h: () => setFinding(true),
            '=': () => changeZoom(ZOOM_STEP),
            '+': () => changeZoom(ZOOM_STEP),
            '-': () => changeZoom(-ZOOM_STEP),
            '0': () => setZoom(100)
        }
        const run = shortcuts[event.key.toLowerCase()]
        if (!run) return
        event.preventDefault()
        run()
    }

    const before = text.slice(0, caret)
    const line = before.split('\n').length
    const column = caret - before.lastIndexOf('\n')

    const menus = [
        {
            label: 'File',
            items: [
                { label: 'New', onSelect: async () => (await confirmDiscard()) && reset('', null) },
                { label: 'New Window', onSelect: () => launch('notepad') },
                { label: 'Open...', hint: 'Ctrl+O', onSelect: () => setDialog('open') },
                { label: 'Save', hint: 'Ctrl+S', onSelect: save },
                { label: 'Save As...', hint: 'Ctrl+Shift+S', onSelect: () => setDialog('save') },
                { separator: true },
                { label: 'Exit', onSelect: () => requestClose(windowId) }
            ]
        },
        {
            label: 'Edit',
            items: [
                { label: 'Undo', hint: 'Ctrl+Z', onSelect: () => edit('undo') },
                { separator: true },
                { label: 'Cut', hint: 'Ctrl+X', onSelect: () => edit('cut') },
                { label: 'Copy', hint: 'Ctrl+C', onSelect: () => edit('copy') },
                { label: 'Paste', hint: 'Ctrl+V', onSelect: pasteText },
                { separator: true },
                { label: 'Find and Replace...', hint: 'Ctrl+F', onSelect: () => setFinding(true) },
                { label: 'Find Next', hint: 'F3', disabled: !needle, onSelect: findNext },
                { separator: true },
                { label: 'Select All', hint: 'Ctrl+A', onSelect: () => edit('selectAll') },
                { label: 'Time/Date', hint: 'F5', onSelect: () => insert(new Date().toLocaleString('en-US')) }
            ]
        },
        { label: 'Format', items: [{ label: 'Word Wrap', checked: wrap, onSelect: () => setWrap(!wrap) }] },
        {
            label: 'View',
            items: [
                {
                    label: 'Zoom',
                    items: [
                        { label: 'Zoom In', hint: 'Ctrl+Plus', onSelect: () => changeZoom(ZOOM_STEP) },
                        { label: 'Zoom Out', hint: 'Ctrl+Minus', onSelect: () => changeZoom(-ZOOM_STEP) },
                        { label: 'Restore Default Zoom', hint: 'Ctrl+0', onSelect: () => setZoom(100) }
                    ]
                },
                { label: 'Status Bar', checked: statusBar, onSelect: () => setStatusBar(!statusBar) }
            ]
        }
    ]

    return (
        <div className={styles.notepad} onKeyDown={onKeyDown}>
            <MenuBar groups={menus} />
            <textarea
                ref={area}
                autoFocus
                data-autofocus
                aria-label="Text editor"
                spellCheck={false}
                className={styles.text}
                wrap={wrap ? 'soft' : 'off'}
                style={{ fontSize: (BASE_FONT * zoom) / 100 }}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
            />
            {finding && (
                <form
                    className={styles.find}
                    onSubmit={(event) => {
                        event.preventDefault()
                        findNext()
                    }}
                >
                    <input autoFocus aria-label="Find what" placeholder="Find" value={needle} onChange={(event) => setNeedle(event.target.value)} />
                    <input
                        aria-label="Replace with"
                        placeholder="Replace"
                        value={replacement}
                        onChange={(event) => setReplacement(event.target.value)}
                    />
                    <button>Next</button>
                    <button type="button" onClick={replaceNext}>
                        Replace
                    </button>
                    <button type="button" aria-label="Close find" onClick={() => setFinding(false)}>
                        <Glyph name="clear" size={11} />
                    </button>
                </form>
            )}
            {statusBar && (
                <div className={styles.status}>
                    <span>
                        Ln {line}, Col {column}
                    </span>
                    <span>{zoom}%</span>
                    <span>UTF-8</span>
                </div>
            )}
            {dialog && (
                <FileDialog
                    mode={dialog}
                    folderId={file?.parentId ?? DOCUMENTS}
                    fileName={dialog === 'save' ? file?.name ?? 'Untitled.txt' : ''}
                    extension="txt"
                    accept={isText}
                    onOpen={async (node) => {
                        setDialog(null)
                        if (await confirmDiscard()) reset(node.content, node.id)
                    }}
                    onSave={saveAs}
                    onCancel={() => {
                        setDialog(null)
                        finishSave(false)
                    }}
                />
            )}
        </div>
    )
}

export default Notepad
