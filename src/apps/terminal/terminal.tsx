import { KeyboardEvent, useEffect, useRef, useState } from 'react'
import { childrenOf, HOME, pathOf } from '../../lib/file-system'
import { COMMAND_NAMES, runCommand } from '../../lib/terminal'
import { AppProps, APPS } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useWindowsApi } from '../../system/windows-context'
import styles from './terminal.module.scss'

const BANNER = 'Microsoft Windows [Version 10.0.19045.3803]\n(c) Microsoft Corporation. All rights reserved.\n\n'
const APP_ALIASES: Record<string, string> = { calc: 'calculator', cmd: 'terminal', mspaint: 'paint', msedge: 'edge', '.': 'explorer' }
const MAX_OUTPUT = 60000

const Terminal = ({ windowId, payload }: AppProps) => {
    const { fs, current, apply } = useFiles()
    const { launch, requestClose } = useWindowsApi()
    const [cwd, setCwd] = useState(payload.folderId ?? HOME)
    const [output, setOutput] = useState(BANNER)
    const [line, setLine] = useState('')
    const history = useRef<string[]>([])
    const cursor = useRef(0)
    const root = useRef<HTMLDivElement>(null)
    const input = useRef<HTMLInputElement>(null)
    const folder = fs[cwd] ? cwd : HOME
    const prompt = `${pathOf(fs, folder)}>`

    useEffect(() => {
        root.current.scrollTop = root.current.scrollHeight
    }, [output])

    const start = (target: string) => {
        const key = target.toLowerCase().replace(/\.exe$/, '')
        const app = APPS.find(({ id, name }) => id === (APP_ALIASES[key] ?? key) || name.toLowerCase() === key)
        if (!app) return `The system cannot find the file ${target}.`
        launch(app.id, app.id === 'explorer' ? { folderId: folder } : undefined)
        return ''
    }

    const execute = () => {
        const result = runCommand(line, current(), folder)
        if (line.trim()) history.current.push(line)
        cursor.current = history.current.length
        setLine('')
        if (result.exit) {
            requestClose(windowId)
            return
        }
        if (result.fs !== current()) apply(() => result.fs)
        setCwd(result.cwd)
        const text = result.launch ? start(result.launch) : result.output
        const printed = `${prompt}${line}\n${text}${text && !text.endsWith('\n') ? '\n' : ''}${line.trim() ? '\n' : ''}`
        setOutput(result.clear ? '' : (output + printed).slice(-MAX_OUTPUT))
    }

    const recall = (delta: number) => {
        cursor.current = Math.max(0, Math.min(history.current.length, cursor.current + delta))
        setLine(history.current[cursor.current] ?? '')
    }

    const complete = () => {
        const [, head, partial] = line.match(/^(.*\s)?"?([^\s"]*)$/) ?? []
        if (!partial) return
        const names = head ? childrenOf(fs, folder).map((node) => node.name) : COMMAND_NAMES
        const match = names.find((name) => name.toLowerCase().startsWith(partial.toLowerCase()))
        if (match) setLine(`${head ?? ''}${match.includes(' ') ? `"${match}"` : match}`)
    }

    const onKeyDown = (event: KeyboardEvent) => {
        const actions: Record<string, () => void> = {
            Enter: execute,
            ArrowUp: () => recall(-1),
            ArrowDown: () => recall(1),
            Tab: complete,
            Escape: () => setLine('')
        }
        if (!actions[event.key]) return
        event.preventDefault()
        actions[event.key]()
    }

    return (
        <div ref={root} className={styles.terminal} onClick={() => !window.getSelection().toString() && input.current.focus()}>
            <pre aria-live="polite">{output}</pre>
            <div className={styles.prompt}>
                <span>{prompt}</span>
                <input
                    ref={input}
                    autoFocus
                    data-autofocus
                    aria-label="Command"
                    spellCheck={false}
                    autoComplete="off"
                    value={line}
                    onChange={(event) => setLine(event.target.value)}
                    onKeyDown={onKeyDown}
                />
            </div>
        </div>
    )
}

export default Terminal
