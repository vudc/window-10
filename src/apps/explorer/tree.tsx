import cn from 'classnames'
import { DragEvent, useState } from 'react'
import { NodeIcon } from '../../components/app-icon'
import Glyph from '../../components/glyph'
import { childrenOf, DRIVE, isInside, LIBRARIES, RECYCLE, ROOT } from '../../lib/file-system'
import { useFiles } from '../../system/files-context'
import styles from './explorer.module.scss'

interface TreeProps {
    folderId: string
    onNavigate: (id: string) => void
    dropProps: (id: string) => { onDragOver: (event: DragEvent) => void; onDrop: (event: DragEvent) => void }
}

const Tree = ({ folderId, onNavigate, dropProps }: TreeProps) => {
    const { fs } = useFiles()
    const [toggled, setToggled] = useState<Record<string, boolean>>({ [ROOT]: true })

    const renderBranch = (id: string, depth: number) => {
        const folders =
            id === ROOT
                ? [...LIBRARIES, DRIVE]
                : childrenOf(fs, id)
                      .filter((node) => node.type === 'folder')
                      .map((node) => node.id)
        const expandable = folders.length > 0 && id !== RECYCLE
        const expanded =
            expandable &&
            (toggled[id] ??
                (depth > 0 && id !== folderId && isInside(fs, folderId, id) && !LIBRARIES.some((lib) => isInside(fs, folderId, lib))))
        return (
            <div key={id} role="treeitem" aria-expanded={expandable ? expanded : undefined} aria-selected={folderId === id}>
                <div
                    className={cn(styles.branch, { [styles.current]: folderId === id })}
                    style={{ paddingLeft: 4 + depth * 12 }}
                    {...dropProps(id)}
                >
                    <button
                        aria-label={`${expanded ? 'Collapse' : 'Expand'} ${fs[id].name}`}
                        tabIndex={-1}
                        style={{ visibility: expandable ? 'visible' : 'hidden' }}
                        onClick={() => setToggled({ ...toggled, [id]: !expanded })}
                    >
                        <Glyph name={expanded ? 'chevronDown' : 'chevronRight'} size={9} />
                    </button>
                    <button onClick={() => onNavigate(id)}>
                        <NodeIcon node={fs[id]} size={16} />
                        {fs[id].name}
                    </button>
                </div>
                {expanded && folders.map((child) => renderBranch(child, depth + 1))}
            </div>
        )
    }

    return (
        <div className={styles.tree} role="tree" aria-label="Folders">
            {renderBranch(ROOT, 0)}
            {renderBranch(RECYCLE, 0)}
        </div>
    )
}

export default Tree
