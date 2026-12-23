import cn from 'classnames'
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react'
import Glyph from '../../components/glyph'
import Slider from '../../components/slider'
import { asset } from '../../lib/asset'
import { isInside, isMedia, isVideo, RECYCLE } from '../../lib/file-system'
import { AppProps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useSettings } from '../../system/settings-context'
import { useShell } from '../../system/shell-context'
import { useRestorePayload, useWindowTitle } from '../../system/windows-context'
import styles from './media-player.module.scss'
import { useVisualizer } from './use-visualizer'

const SEEK_SECONDS = 5

const clock = (seconds: number) =>
    Number.isFinite(seconds) ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}` : '0:00'

const MediaPlayer = ({ windowId, payload }: AppProps) => {
    const { fs } = useFiles()
    const { settings } = useSettings()
    const { ask } = useShell()
    const media = useRef<HTMLVideoElement>(null)
    const canvas = useRef<HTMLCanvasElement>(null)
    const openedPayload = useRef(payload)
    const autoplay = useRef(Boolean(payload.nodeId))
    const [currentId, setCurrentId] = useState(payload.nodeId ?? null)
    const [playing, setPlaying] = useState(false)
    const [time, setTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [repeat, setRepeat] = useState(false)
    const [shuffle, setShuffle] = useState(false)

    const library = useMemo(
        () =>
            Object.values(fs)
                .filter((node) => isMedia(node) && !isInside(fs, node.id, RECYCLE))
                .sort((a, b) => a.name.localeCompare(b.name)),
        [fs]
    )
    const index = library.findIndex((node) => node.id === currentId)
    const track = library[index] ?? library[0]
    const source = track && asset(track.content)
    const title = track?.name.replace(/\.\w+$/, '')
    const video = Boolean(track) && isVideo(track)
    useWindowTitle(windowId, playing ? `${title} - Media Player` : 'Media Player')
    useRestorePayload(windowId, {})
    const startVisualizer = useVisualizer(media, canvas, playing && !video)

    useEffect(() => {
        media.current.volume = settings.muted ? 0 : settings.volume / 100
    }, [settings.muted, settings.volume])

    const play = () => {
        startVisualizer()
        media.current.play().catch((error: DOMException) => {
            if (error.name === 'NotSupportedError')
                ask({
                    title: 'Media Player',
                    message: `Can't play ${track.name}. The browser does not support this format.`,
                    tone: 'error'
                })
        })
    }

    useEffect(() => {
        setTime(0)
        if (source && autoplay.current) play()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [source])

    const select = (id: string) => {
        autoplay.current = true
        if (id === track?.id) {
            media.current.currentTime = 0
            play()
        } else {
            setCurrentId(id)
        }
    }

    useEffect(() => {
        if (payload === openedPayload.current) return
        openedPayload.current = payload
        if (payload.nodeId) select(payload.nodeId)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [payload])

    const step = (delta: number) => {
        if (!library.length) return
        const position = Math.max(0, index)
        const others = library.length - 1
        const offset = shuffle && others > 0 ? 1 + Math.floor(Math.random() * others) : delta
        select(library[(position + offset + library.length) % library.length].id)
    }

    const toggle = () => (playing ? media.current.pause() : play())
    const seek = (seconds: number) => {
        media.current.currentTime = seconds
        setTime(seconds)
    }

    const onKeyDown = (event: KeyboardEvent) => {
        if ((event.target as HTMLElement).closest('button, input')) return
        const actions: Record<string, () => void> = {
            ' ': toggle,
            ArrowRight: () => seek(Math.min(duration, time + SEEK_SECONDS)),
            ArrowLeft: () => seek(Math.max(0, time - SEEK_SECONDS))
        }
        if (!actions[event.key] || !track) return
        event.preventDefault()
        actions[event.key]()
    }

    return (
        <div className={styles.player} tabIndex={-1} data-autofocus onKeyDown={onKeyDown}>
            <div className={styles.main}>
                <div className={styles.library}>
                    <h2>My media</h2>
                    {library.map((node) => (
                        <button
                            key={node.id}
                            title={node.name}
                            className={cn({ [styles.current]: node.id === track?.id })}
                            onClick={() => select(node.id)}
                        >
                            <Glyph name={isVideo(node) ? 'video' : 'music'} size={18} />
                            <span>{node.name}</span>
                        </button>
                    ))}
                </div>
                <div className={styles.stage}>
                    <video
                        ref={media}
                        src={source}
                        style={{ opacity: video ? 1 : 0 }}
                        onPlay={() => setPlaying(true)}
                        onPause={() => setPlaying(false)}
                        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
                        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                        onEnded={() => (repeat ? play() : step(1))}
                    />
                    <canvas ref={canvas} hidden={video} />
                    {!video && <p>{title ?? 'Drop audio or video files on the desktop to play them here.'}</p>}
                </div>
            </div>
            <div className={styles.controls}>
                <div className={styles.seek}>
                    <span>{clock(time)}</span>
                    <Slider label="Seek" value={Math.floor(time)} max={Math.max(1, Math.floor(duration) || 1)} onChange={seek} />
                    <span>{clock(duration)}</span>
                </div>
                <div className={styles.buttons}>
                    <button aria-label="Shuffle" title="Shuffle" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)}>
                        <Glyph name="shuffle" />
                    </button>
                    <button aria-label="Previous" title="Previous" disabled={!track} onClick={() => step(-1)}>
                        <Glyph name="previous" />
                    </button>
                    <button aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'} disabled={!track} onClick={toggle}>
                        <Glyph name={playing ? 'pause' : 'play'} size={24} />
                    </button>
                    <button aria-label="Next" title="Next" disabled={!track} onClick={() => step(1)}>
                        <Glyph name="next" />
                    </button>
                    <button aria-label="Repeat" title="Repeat this track" aria-pressed={repeat} onClick={() => setRepeat(!repeat)}>
                        <Glyph name="refresh" />
                    </button>
                </div>
            </div>
        </div>
    )
}

export default MediaPlayer
