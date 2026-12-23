import { RefObject, useCallback, useEffect, useRef } from 'react'

const BARS = 48

export const useVisualizer = (media: RefObject<HTMLMediaElement>, canvas: RefObject<HTMLCanvasElement>, active: boolean) => {
    const audio = useRef<{ context: AudioContext; analyser: AnalyserNode } | null>(null)

    const start = useCallback(() => {
        if (!audio.current) {
            const context = new AudioContext()
            const analyser = context.createAnalyser()
            analyser.fftSize = 256
            context.createMediaElementSource(media.current).connect(analyser).connect(context.destination)
            audio.current = { context, analyser }
        }
        audio.current.context.resume()
    }, [media])

    useEffect(
        () => () => {
            audio.current?.context.close()
        },
        []
    )

    useEffect(() => {
        if (!active || !audio.current) return
        const { analyser } = audio.current
        const levels = new Uint8Array(analyser.frequencyBinCount)
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent')
        let frame = 0
        const drawFrame = () => {
            const element = canvas.current
            const target = element.getContext('2d')
            element.width = element.clientWidth
            element.height = element.clientHeight
            analyser.getByteFrequencyData(levels)
            target.fillStyle = accent
            const width = element.width / BARS
            for (let bar = 0; bar < BARS; bar++) {
                const height = (levels[bar] / 255) * element.height * 0.75
                target.fillRect(bar * width + 1, element.height - height, width - 2, height)
            }
            frame = requestAnimationFrame(drawFrame)
        }
        drawFrame()
        return () => cancelAnimationFrame(frame)
    }, [active, canvas])

    return start
}
