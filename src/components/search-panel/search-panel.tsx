import cn from 'classnames'
import { forwardRef, KeyboardEvent, useEffect, useImperativeHandle, useState } from 'react'
import { DRIVE, FsNode, pathOf, searchNodes, typeLabel } from '../../lib/file-system'
import { APPS, searchApps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useFileActions } from '../../system/use-file-actions'
import { useWindowsApi } from '../../system/windows-context'
import { SETTINGS_SECTIONS } from '../../apps/settings/sections'
import AppIcon, { NodeIcon } from '../app-icon'
import styles from './search-panel.module.scss'

interface Result {
    key: string
    group: string
    title: string
    detail: string
    icon?: string
    node?: FsNode
    run: () => void
}

export interface SearchPanelHandle {
    onKeyDown: (event: KeyboardEvent) => void
}

const FILE_LIMIT = 12
const TOP_APPS = 10

const SearchPanel = forwardRef<SearchPanelHandle, { query: string }>(({ query }, ref) => {
    const { fs } = useFiles()
    const { open } = useFileActions()
    const { launch } = useWindowsApi()
    const [index, setIndex] = useState(0)
    const text = query.trim()

    const results: Result[] = text
        ? [
              ...searchApps(text).map((app) => ({
                  key: app.id,
                  group: 'Apps',
                  title: app.name,
                  detail: 'App',
                  icon: app.id,
                  run: () => launch(app.id)
              })),
              ...SETTINGS_SECTIONS.filter((section) => section.title.toLowerCase().includes(text.toLowerCase())).map((section) => ({
                  key: `settings:${section.id}`,
                  group: 'Settings',
                  title: section.title,
                  detail: 'System settings',
                  icon: 'settings',
                  run: () => launch('settings', { section: section.id })
              })),
              ...searchNodes(fs, text, DRIVE)
                  .slice(0, FILE_LIMIT)
                  .map((node) => ({
                      key: node.id,
                      group: 'Files and folders',
                      title: node.name,
                      detail: `${typeLabel(node)} in ${pathOf(fs, node.parentId)}`,
                      node,
                      run: () => open(node)
                  })),
              {
                  key: 'web',
                  group: 'Search the web',
                  title: text,
                  detail: 'See web results',
                  icon: 'edge',
                  run: () => launch('edge', { url: text })
              }
          ]
        : []
    const chosen = results[Math.min(index, results.length - 1)]

    useEffect(() => setIndex(0), [query])

    useImperativeHandle(ref, () => ({
        onKeyDown: (event) => {
            const move = { ArrowDown: 1, ArrowUp: -1 }[event.key]
            if (move && results.length) {
                event.preventDefault()
                setIndex((index + move + results.length) % results.length)
            }
            if (event.key === 'Enter') chosen?.run()
        }
    }))

    const iconOf = (result: Result, size: number) =>
        result.node ? <NodeIcon node={result.node} size={size} /> : <AppIcon name={result.icon} size={size} />

    return (
        <div className={styles.panel} data-flyout aria-label="Search results">
            {!text && (
                <>
                    <p className={styles.heading}>Top apps</p>
                    <div className={styles.top}>
                        {APPS.slice(0, TOP_APPS).map((app) => (
                            <button key={app.id} onClick={() => launch(app.id)}>
                                <AppIcon name={app.id} size={32} />
                                {app.name}
                            </button>
                        ))}
                    </div>
                </>
            )}
            {chosen && (
                <div className={styles.body}>
                    <div className={styles.results}>
                        {results.map((result, position) => (
                            <div key={result.key}>
                                {result.group !== results[position - 1]?.group && <p className={styles.heading}>{result.group}</p>}
                                <button className={cn(styles.result, { [styles.chosen]: result === chosen })} onClick={result.run}>
                                    {iconOf(result, 24)}
                                    <span>
                                        {result.title}
                                        <small>{result.detail}</small>
                                    </span>
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className={styles.detail}>
                        {iconOf(chosen, 64)}
                        <strong>{chosen.title}</strong>
                        <small>{chosen.detail}</small>
                        <button onClick={chosen.run}>Open</button>
                    </div>
                </div>
            )}
        </div>
    )
})

SearchPanel.displayName = 'SearchPanel'

export default SearchPanel
