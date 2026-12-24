import { FormEvent, useState } from 'react'
import AppIcon from '../../components/app-icon'
import { load, save } from '../../lib/storage'
import { AppProps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { resolveRunTarget } from '../../system/run-target'
import { useShell } from '../../system/shell-context'
import { useWindowsApi } from '../../system/windows-context'
import shared from '../shared/shared.module.scss'

const LAST_COMMAND = 'last-run'

const Run = ({ windowId }: AppProps) => {
    const { fs } = useFiles()
    const { ask } = useShell()
    const { launch, requestClose } = useWindowsApi()
    const [text, setText] = useState(() => load<string>(LAST_COMMAND) ?? '')

    const submit = (event: FormEvent) => {
        event.preventDefault()
        if (!text.trim()) return
        const target = resolveRunTarget(text, fs)
        if (!target) {
            const message = `Windows cannot find '${text}'. Make sure you typed the name correctly, and then try again.`
            ask({ title: text, message, tone: 'error' })
            return
        }
        save(LAST_COMMAND, text)
        requestClose(windowId)
        launch(target.appId, target.payload)
    }

    return (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ display: 'flex', gap: 14, padding: '18px 14px', flex: 1 }}>
                <AppIcon name="run" size={32} />
                <span>Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.</span>
            </div>
            <div className={shared.footer} style={{ background: 'none', paddingTop: 0 }}>
                <label htmlFor={`${windowId}-open`}>Open:</label>
                <input
                    id={`${windowId}-open`}
                    autoFocus
                    data-autofocus
                    autoComplete="off"
                    spellCheck={false}
                    value={text}
                    onFocus={(event) => event.target.select()}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={(event) => event.key === 'Escape' && requestClose(windowId)}
                />
            </div>
            <div className={shared.footer} style={{ justifyContent: 'flex-end' }}>
                <button className={shared.button} disabled={!text.trim()}>
                    OK
                </button>
                <button type="button" className={shared.button} onClick={() => requestClose(windowId)}>
                    Cancel
                </button>
            </div>
        </form>
    )
}

export default Run
