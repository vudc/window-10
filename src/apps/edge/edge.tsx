import cn from 'classnames'
import { FormEvent, useEffect, useRef, useState } from 'react'
import Glyph from '../../components/glyph'
import { hostOf, toUrl } from '../../lib/address'
import { asset } from '../../lib/asset'
import { AppProps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useRestorePayload, useWindows, useWindowsApi, useWindowTitle } from '../../system/windows-context'
import styles from './edge.module.scss'

interface Page {
    url: string
    fileId?: string
}

interface BrowserTab {
    id: number
    stack: Page[]
    index: number
    reloads: number
}

const START: Page = { url: '' }
const LINKS = [
    { name: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Main_Page' },
    { name: 'Bing', url: 'https://www.bing.com' },
    { name: 'Maps', url: 'https://www.openstreetmap.org/export/embed.html' },
    { name: 'Archive', url: 'https://archive.org' },
    { name: 'Example', url: 'https://example.com' }
]

const readQuery = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    return toUrl(String(new FormData(event.currentTarget).get('address')))
}

const Edge = ({ windowId, payload }: AppProps) => {
    const { fs } = useFiles()
    const { activeId } = useWindows()
    const { requestClose } = useWindowsApi()
    const sequence = useRef(1)
    const addressBar = useRef<HTMLInputElement>(null)
    const firstPage: Page = payload.nodeId
        ? { url: fs[payload.nodeId]?.name ?? '', fileId: payload.nodeId }
        : { url: toUrl(payload.url ?? '') }
    const [tabs, setTabs] = useState<BrowserTab[]>([{ id: 1, stack: [firstPage], index: 0, reloads: 0 }])
    const [currentId, setCurrentId] = useState(1)

    const tab = tabs.find((item) => item.id === currentId)
    const page = tab.stack[tab.index]
    const titleOf = ({ stack, index }: BrowserTab) => (stack[index].fileId ? stack[index].url : hostOf(stack[index].url)) || 'New tab'
    useWindowTitle(windowId, `${titleOf(tab)} - Microsoft Edge`)
    useRestorePayload(windowId, page.fileId ? { nodeId: page.fileId } : { url: page.url })

    useEffect(() => {
        if (addressBar.current) addressBar.current.value = page.url
    }, [page, currentId])

    const updateTab = (change: (item: BrowserTab) => Partial<BrowserTab>) =>
        setTabs((list) => list.map((item) => (item.id === currentId ? { ...item, ...change(item) } : item)))

    const visit = (url: string) =>
        url && updateTab(({ stack, index }) => ({ stack: [...stack.slice(0, index + 1), { url }], index: index + 1 }))
    const travel = (delta: number) => updateTab(({ index }) => ({ index: index + delta }))

    const addTab = () => {
        const id = ++sequence.current
        setTabs([...tabs, { id, stack: [START], index: 0, reloads: 0 }])
        setCurrentId(id)
    }

    const closeTab = (id: number) => {
        if (tabs.length === 1) {
            requestClose(windowId)
            return
        }
        const position = tabs.findIndex((item) => item.id === id)
        const remaining = tabs.filter((item) => item.id !== id)
        setTabs(remaining)
        if (id === currentId) setCurrentId(remaining[Math.min(position, remaining.length - 1)].id)
    }

    const renderPage = (item: BrowserTab) => {
        const { url, fileId } = item.stack[item.index]
        const frame = { key: `${item.index}-${item.reloads}`, title: titleOf(item) }
        if (fileId) return <iframe {...frame} sandbox="allow-scripts" srcDoc={fs[fileId]?.content ?? ''} />
        if (url)
            return (
                <iframe
                    {...frame}
                    src={url}
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    referrerPolicy="no-referrer"
                />
            )
        return (
            <div className={styles.start} style={{ backgroundImage: `url("${asset('/assets/images/lake.svg')}")` }}>
                <h1>Where to next?</h1>
                <form onSubmit={(event) => visit(readQuery(event))}>
                    <input name="address" aria-label="Search the web" placeholder="Search the web or enter an address" autoComplete="off" />
                </form>
                <div className={styles.links}>
                    {LINKS.map((link) => (
                        <button key={link.url} onClick={() => visit(link.url)}>
                            <strong>{link.name[0]}</strong>
                            {link.name}
                        </button>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className={styles.edge}>
            <div className={styles.tabs} role="tablist">
                {tabs.map((item) => (
                    <div key={item.id} className={cn(styles.tab, { [styles.current]: item.id === currentId })}>
                        <button role="tab" aria-selected={item.id === currentId} onClick={() => setCurrentId(item.id)}>
                            {titleOf(item)}
                        </button>
                        <button aria-label={`Close tab ${titleOf(item)}`} onClick={() => closeTab(item.id)}>
                            <Glyph name="clear" size={9} />
                        </button>
                    </div>
                ))}
                <button aria-label="New tab" onClick={addTab}>
                    <Glyph name="plus" size={13} />
                </button>
            </div>
            <div className={styles.toolbar}>
                <button aria-label="Back" disabled={tab.index === 0} onClick={() => travel(-1)}>
                    <Glyph name="back" />
                </button>
                <button aria-label="Forward" disabled={tab.index === tab.stack.length - 1} onClick={() => travel(1)}>
                    <Glyph name="forward" />
                </button>
                <button aria-label="Refresh" onClick={() => updateTab(({ reloads }) => ({ reloads: reloads + 1 }))}>
                    <Glyph name="refresh" />
                </button>
                <button
                    aria-label="Home"
                    onClick={() =>
                        page.url && updateTab(({ stack, index }) => ({ stack: [...stack.slice(0, index + 1), START], index: index + 1 }))
                    }
                >
                    <Glyph name="home" />
                </button>
                <form onSubmit={(event) => visit(readQuery(event))}>
                    <input
                        ref={addressBar}
                        name="address"
                        data-autofocus
                        aria-label="Address bar"
                        placeholder="Search or enter web address"
                        defaultValue={page.url}
                        autoComplete="off"
                        spellCheck={false}
                        onFocus={(event) => event.target.select()}
                    />
                </form>
            </div>
            {page.url && !page.fileId && (
                <p className={styles.notice}>
                    Blank page? Some sites refuse to load inside another page.{' '}
                    <a href={page.url} target="_blank" rel="noopener noreferrer">
                        Open in a real tab
                    </a>
                </p>
            )}
            <div className={styles.page}>
                {tabs.map((item) => (
                    <div key={item.id} hidden={item.id !== currentId} style={{ height: '100%' }}>
                        {renderPage(item)}
                    </div>
                ))}
                {activeId !== windowId && <div className={styles.shield} />}
            </div>
        </div>
    )
}

export default Edge
