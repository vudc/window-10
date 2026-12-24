import { KeyboardEvent, useLayoutEffect, useRef } from 'react'
import { extensionOf, FsNode } from '../../lib/file-system'
import { useFiles } from '../../system/files-context'
import { useFileActions } from '../../system/use-file-actions'

const NameEditor = ({ node }: { node: FsNode }) => {
    const ref = useRef<HTMLInputElement>(null)
    const finished = useRef(false)
    const { setRenaming } = useFiles()
    const { rename } = useFileActions()

    useLayoutEffect(() => {
        const extension = node.type === 'file' ? extensionOf(node.name) : ''
        ref.current.focus()
        ref.current.setSelectionRange(0, node.name.length - (extension ? extension.length + 1 : 0))
    }, [node.id, node.name, node.type])

    const finish = (commit: boolean) => {
        if (finished.current) return
        finished.current = true
        if (commit) rename(node.id, ref.current.value)
        else setRenaming(null)
    }

    const onKeyDown = (event: KeyboardEvent) => {
        event.stopPropagation()
        if (event.key === 'Enter') finish(true)
        if (event.key === 'Escape') finish(false)
    }

    return (
        <input
            ref={ref}
            aria-label="Name"
            defaultValue={node.name}
            onKeyDown={onKeyDown}
            onBlur={() => finish(true)}
            onClick={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
            draggable
            onDragStart={(event) => {
                event.preventDefault()
                event.stopPropagation()
            }}
            style={{
                width: '100%',
                minWidth: 0,
                padding: '0 2px',
                color: '#000',
                background: '#fff',
                border: '1px solid #0078d7',
                textAlign: 'inherit'
            }}
        />
    )
}

export default NameEditor
