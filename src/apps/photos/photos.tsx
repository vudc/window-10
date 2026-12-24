import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import Glyph from '../../components/glyph'
import { asset } from '../../lib/asset'
import { isImage, isInside, RECYCLE } from '../../lib/file-system'
import { AppProps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useShell } from '../../system/shell-context'
import { useFileActions } from '../../system/use-file-actions'
import { useRestorePayload, useWindowsApi, useWindowTitle } from '../../system/windows-context'
import styles from './photos.module.scss'

const ZOOM = { min: 0.25, max: 6, step: 1.25 }

const Photos = ({ windowId, payload }: AppProps) => {
    const { fs } = useFiles()
    const { notify } = useShell()
    const { launch } = useWindowsApi()
    const actions = useFileActions()
    const [currentId, setCurrentId] = useState(payload.nodeId ?? null)
    const root = useRef<HTMLDivElement>(null)
    const [zoom, setZoom] = useState(1)
    const [turns, setTurns] = useState(0)

    const images = useMemo(() => Object.values(fs).filter((node) => isImage(node) && !isInside(fs, node.id, RECYCLE)), [fs])
    const index = images.findIndex((node) => node.id === currentId)
    const photo = images[index]
    const viewing = Boolean(photo)
    useWindowTitle(windowId, photo ? `Photos - ${photo.name}` : 'Photos')
    useRestorePayload(windowId, photo ? { nodeId: photo.id } : {})

    useEffect(() => {
        if (document.activeElement === document.body) root.current.focus()
    }, [viewing])

    const show = (id: string | null) => {
        setCurrentId(id)
        setZoom(1)
        setTurns(0)
    }
    const step = (delta: number) => show(images[(index + delta + images.length) % images.length].id)
    const scale = (factor: number) => setZoom((value) => Math.max(ZOOM.min, Math.min(ZOOM.max, value * factor)))

    const remove = () => {
        const next = images.length > 1 ? images[(index + 1) % images.length].id : null
        actions.remove([photo.id])
        show(next)
    }

    const setBackground = () => {
        actions.setWallpaper(photo.content)
        notify({ appId: 'photos', title: 'Background changed', body: `${photo.name} is now your desktop background.` })
    }

    const onKeyDown = (event: KeyboardEvent) => {
        if (!photo) return
        const shortcuts: Record<string, () => void> = {
            ArrowLeft: () => step(-1),
            ArrowRight: () => step(1),
            Escape: () => show(null),
            Delete: remove,
            '+': () => scale(ZOOM.step),
            '-': () => scale(1 / ZOOM.step)
        }
        shortcuts[event.key]?.()
    }

    if (!photo) {
        return (
            <div ref={root} className={styles.photos} tabIndex={-1} data-autofocus>
                <h1>Collection</h1>
                {images.length === 0 && <p className={styles.empty}>No pictures yet. Draw one in Paint!</p>}
                <div className={styles.gallery}>
                    {images.map((image) => (
                        <button key={image.id} title={image.name} aria-label={image.name} onClick={() => show(image.id)}>
                            <img src={asset(image.content)} alt="" loading="lazy" draggable={false} />
                        </button>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div ref={root} className={styles.photos} tabIndex={-1} data-autofocus onKeyDown={onKeyDown}>
            <div className={styles.toolbar}>
                <button onClick={() => show(null)}>
                    <Glyph name="back" /> All photos
                </button>
                <span>{photo.name}</span>
                <button aria-label="Zoom out" title="Zoom out" onClick={() => scale(1 / ZOOM.step)}>
                    <Glyph name="minimize" />
                </button>
                <button aria-label="Zoom in" title="Zoom in" onClick={() => scale(ZOOM.step)}>
                    <Glyph name="plus" />
                </button>
                <button aria-label="Rotate" title="Rotate" onClick={() => setTurns(turns + 1)}>
                    <Glyph name="refresh" />
                </button>
                <button aria-label="Edit in Paint" title="Edit in Paint" onClick={() => launch('paint', { nodeId: photo.id })}>
                    <Glyph name="brush" />
                </button>
                <button aria-label="Set as background" title="Set as background" onClick={setBackground}>
                    <Glyph name="monitor" />
                </button>
                <button aria-label="Delete" title="Delete" onClick={remove}>
                    <Glyph name="trash" />
                </button>
            </div>
            <div className={styles.stage} onWheel={(event) => scale(event.deltaY < 0 ? ZOOM.step : 1 / ZOOM.step)}>
                <img
                    src={asset(photo.content)}
                    alt={photo.name}
                    draggable={false}
                    style={{ transform: `scale(${zoom}) rotate(${turns * 90}deg)` }}
                />
                {images.length > 1 && (
                    <>
                        <button className={styles.arrow} style={{ left: 0 }} aria-label="Previous" onClick={() => step(-1)}>
                            <Glyph name="chevronLeft" size={20} />
                        </button>
                        <button className={styles.arrow} style={{ right: 0 }} aria-label="Next" onClick={() => step(1)}>
                            <Glyph name="chevronRight" size={20} />
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}

export default Photos
