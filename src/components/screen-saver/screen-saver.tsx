import { useEffect, useRef, useState } from 'react'
import { useSettings } from '../../system/settings-context'

const STAR_COUNT = 420
const SPEED = 0.0045
const WAKE_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
const WAKE_DISTANCE = 12
const CHECK_MS = 1000

interface Star {
    x: number
    y: number
    depth: number
}

const newStar = (depth = 1): Star => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, depth })

const Starfield = () => {
    const canvas = useRef<HTMLCanvasElement>(null)

    useEffect(() => {
        const stars = Array.from({ length: STAR_COUNT }, () => newStar(Math.random()))
        let frame = 0
        const draw = () => {
            const element = canvas.current
            if (element.width !== window.innerWidth || element.height !== window.innerHeight) {
                element.width = window.innerWidth
                element.height = window.innerHeight
            }
            const { width, height } = element
            const target = element.getContext('2d')
            target.fillStyle = '#000'
            target.fillRect(0, 0, width, height)
            target.fillStyle = '#fff'
            stars.forEach((star, index) => {
                star.depth -= SPEED
                const x = width / 2 + (star.x / star.depth) * width * 0.3
                const y = height / 2 + (star.y / star.depth) * height * 0.3
                if (star.depth <= 0.02 || x < 0 || y < 0 || x > width || y > height) {
                    stars[index] = newStar()
                    return
                }
                const size = (1 - star.depth) * 3 + 0.4
                target.globalAlpha = 1 - star.depth
                target.fillRect(x, y, size, size)
            })
            target.globalAlpha = 1
            frame = requestAnimationFrame(draw)
        }
        draw()
        return () => cancelAnimationFrame(frame)
    }, [])

    return <canvas ref={canvas} data-screen-saver style={{ position: 'fixed', inset: 0, zIndex: 8000, cursor: 'none' }} />
}

const ScreenSaver = ({ paused }: { paused: boolean }) => {
    const { settings } = useSettings()
    const minutes = settings.screenSaverMinutes
    const [active, setActive] = useState(false)

    useEffect(() => {
        if (!minutes || paused) {
            setActive(false)
            return
        }
        let lastUsed = Date.now()
        let showing = false
        let origin: { x: number; y: number } | null = null

        const wake = (event: Event) => {
            lastUsed = Date.now()
            if (!showing) return
            showing = false
            setActive(false)
            event.preventDefault()
            event.stopPropagation()
        }
        const onMove = (event: PointerEvent) => {
            if (!showing) {
                lastUsed = Date.now()
                return
            }
            origin = origin ?? { x: event.clientX, y: event.clientY }
            if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > WAKE_DISTANCE) wake(event)
        }
        const interval = setInterval(() => {
            if (showing || Date.now() - lastUsed < minutes * 60000) return
            showing = true
            origin = null
            setActive(true)
        }, CHECK_MS)

        WAKE_EVENTS.forEach((name) => window.addEventListener(name, wake, { capture: true, passive: false }))
        window.addEventListener('pointermove', onMove, true)
        return () => {
            clearInterval(interval)
            WAKE_EVENTS.forEach((name) => window.removeEventListener(name, wake, true))
            window.removeEventListener('pointermove', onMove, true)
        }
    }, [minutes, paused])

    return active ? <Starfield /> : null
}

export default ScreenSaver
