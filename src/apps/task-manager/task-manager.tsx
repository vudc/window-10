import cn from 'classnames'
import { useEffect, useState } from 'react'
import AppIcon from '../../components/app-icon'
import { formatSize } from '../../lib/file-system'
import { appById } from '../../system/apps'
import { useWindows, useWindowsApi } from '../../system/windows-context'
import shared from '../shared/shared.module.scss'
import styles from './task-manager.module.scss'

interface Sample {
    fps: number
    memory: number
}

interface ChartProps {
    title: string
    value: string
    points: number[]
    max: number
    color: string
}

const HISTORY = 60

const readMemory = () => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0

const usePerformanceSamples = () => {
    const [samples, setSamples] = useState<Sample[]>([])
    useEffect(() => {
        let frames = 0
        let started = performance.now()
        let request = 0
        const onFrame = (time: number) => {
            frames++
            if (time - started >= 1000) {
                const fps = Math.round((frames * 1000) / (time - started))
                setSamples((list) => [...list, { fps, memory: readMemory() }].slice(-HISTORY))
                frames = 0
                started = time
            }
            request = requestAnimationFrame(onFrame)
        }
        request = requestAnimationFrame(onFrame)
        return () => cancelAnimationFrame(request)
    }, [])
    return samples
}

const Chart = ({ title, value, points, max, color }: ChartProps) => {
    const offset = HISTORY - points.length
    const line = points.map((point, index) => `${offset + index},${100 - Math.min(100, (point / max) * 100)}`).join(' ')
    return (
        <section>
            <header>
                <strong>{title}</strong>
                {value}
            </header>
            <svg
                viewBox={`0 0 ${HISTORY - 1} 100`}
                preserveAspectRatio="none"
                style={{ borderColor: color }}
                role="img"
                aria-label={`${title}: ${value}`}
            >
                {[25, 50, 75].map((y) => (
                    <path key={y} d={`M0 ${y}H${HISTORY}`} stroke={color} strokeOpacity="0.2" vectorEffect="non-scaling-stroke" />
                ))}
                {points.length > 1 && (
                    <>
                        <polygon points={`${offset},100 ${line} ${HISTORY - 1},100`} fill={color} fillOpacity="0.15" />
                        <polyline points={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                    </>
                )}
            </svg>
        </section>
    )
}

const TaskManager = () => {
    const { windows } = useWindows()
    const { dispatch, requestClose } = useWindowsApi()
    const [tab, setTab] = useState<'processes' | 'performance'>('processes')
    const [selected, setSelected] = useState<string | null>(null)
    const samples = usePerformanceSamples()
    const latest = samples[samples.length - 1] ?? { fps: 0, memory: 0 }
    const chosen = windows.find((item) => item.id === selected)

    return (
        <div
            className={styles.manager}
            tabIndex={-1}
            data-autofocus
            onKeyDown={(event) => event.key === 'Delete' && chosen && requestClose(chosen.id)}
        >
            <div className={styles.tabs} role="tablist">
                <button role="tab" aria-selected={tab === 'processes'} onClick={() => setTab('processes')}>
                    Processes
                </button>
                <button role="tab" aria-selected={tab === 'performance'} onClick={() => setTab('performance')}>
                    Performance
                </button>
            </div>
            {tab === 'processes' ? (
                <>
                    <div className={cn(styles.row, styles.head)}>
                        <span>Apps ({windows.length})</span>
                        <span>Status</span>
                        <span>PID</span>
                    </div>
                    <div className={styles.list}>
                        {windows.map((item) => (
                            <button
                                key={item.id}
                                className={cn(styles.row, { [styles.selected]: item.id === selected })}
                                aria-pressed={item.id === selected}
                                onClick={() => setSelected(item.id)}
                                onDoubleClick={() => dispatch({ type: 'focus', id: item.id })}
                            >
                                <span title={item.title}>
                                    <AppIcon name={item.appId} size={16} />
                                    {appById(item.appId).name}
                                </span>
                                <span>{item.minimized ? 'Minimized' : 'Running'}</span>
                                <span>{1000 + Number(item.id.slice(1)) * 4}</span>
                            </button>
                        ))}
                    </div>
                    <div className={styles.footer}>
                        <button className={shared.button} disabled={!chosen} onClick={() => dispatch({ type: 'focus', id: chosen.id })}>
                            Switch to
                        </button>
                        <button className={shared.button} disabled={!chosen} onClick={() => requestClose(chosen.id)}>
                            End task
                        </button>
                    </div>
                </>
            ) : (
                <div className={styles.charts}>
                    <Chart
                        title="Frame rate"
                        value={`${latest.fps} fps`}
                        points={samples.map((s) => s.fps)}
                        max={Math.max(60, ...samples.map((s) => s.fps))}
                        color="#117dbb"
                    />
                    {latest.memory > 0 && (
                        <Chart
                            title="Memory (this page)"
                            value={formatSize(latest.memory)}
                            points={samples.map((s) => s.memory)}
                            max={Math.max(...samples.map((s) => s.memory)) * 1.25}
                            color="#8b12ae"
                        />
                    )}
                    <p>Measured live from this browser tab.</p>
                </div>
            )}
        </div>
    )
}

export default TaskManager
