const PATHS: Record<string, string> = {
    airplane: 'M8 1.5c.7 0 1 .8 1 1.7v3l5.5 3.3V11L9 9.4v3l1.7 1.3v1L8 14l-2.7.7v-1L7 12.4v-3L1.5 11V9.5L7 6.2v-3c0-.9.3-1.7 1-1.7z',
    back: 'M14 8H2.5M7.5 3l-5 5 5 5',
    battery: 'M1.5 5h11.5v6H1.5zM13 7h1.5v2H13M3 6.5h7v3H3z',
    bluetooth: 'M4.5 5l7 6L8 14V2l3.5 3-7 6',
    brush: 'M14 2L7 9M7 9c-2-.5-3 .5-3.2 2-.1 1-.8 1.7-1.8 2 3 .8 6 .2 6.2-2.5z',
    calendar: 'M2 3.5h12v10.5H2zM2 6.5h12M5 2v3M11 2v3',
    check: 'M2.5 8.5l3.5 3.5 7.5-8',
    chevronDown: 'M3 6l5 5 5-5',
    chevronLeft: 'M10 3L5 8l5 5',
    chevronRight: 'M6 3l5 5-5 5',
    chevronUp: 'M3 10l5-5 5 5',
    clear: 'M3 3l10 10M13 3L3 13',
    clock: 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M8 4v4.5h3.5',
    copy: 'M5 5h9v9H5zM5 11H2V2h9v3',
    cut: 'M4 2l6.5 9M12 2L5.5 11M4 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    details: 'M2 4h12M2 8h12M2 12h12',
    documents: 'M3 1.5h7l3 3v10H3zM10 1.5v3h3M5 7.5h6M5 10h6',
    download: 'M8 2v9M4 7.5L8 11.5l4-4M3 14h10',
    flag: 'M4 14.5V2M4 2.5h8.5l-2.5 3 2.5 3H4',
    folder: 'M1.5 3.5h5l1.5 2h6.5v8h-13z',
    forward: 'M2 8h11.5M8.5 3l5 5-5 5',
    globe: 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M1.5 8h13M8 1.5c-4 4-4 9 0 13M8 1.5c4 4 4 9 0 13',
    grid: 'M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z',
    home: 'M2 8l6-6 6 6M3.5 7v7h3.5v-4h2v4h3.5V7',
    info: 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M8 7v4.5M8 4.5v1',
    leaf: 'M3 13C3 6 7 3 14 2.5 14 9 11 13 5 11.5M3 14c1-3 3-5 6-6.5',
    location: 'M8 14.5C5 10.5 3.5 8.3 3.5 6a4.5 4.5 0 0 1 9 0c0 2.3-1.5 4.5-4.5 8.5zM8 7.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
    lock: 'M3.5 7h9v7h-9zM5.5 7V4.5a2.5 2.5 0 0 1 5 0V7',
    maximize: 'M3.5 3.5h9v9h-9z',
    menu: 'M2 4h12M2 8h12M2 12h12',
    message: 'M2 2.5h12v9H8l-3 3v-3H2z',
    minimize: 'M3 8h10',
    monitor: 'M1.5 2.5h13v9h-13zM5 14h6M8 11.5V14',
    moon: 'M10 2a6 6 0 1 0 4 8.5A5.5 5.5 0 0 1 10 2z',
    more: 'M3 8h.01M8 8h.01M13 8h.01',
    music: 'M6 12.5V3l7.5-1.5V11M4 14.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM11.5 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    paste: 'M4 3H2.5v11.5h11V3H12M5 1.5h6v3H5z',
    pause: 'M5 3v10M11 3v10',
    play: 'M4.5 2.5l8 5.5-8 5.5z',
    picture: 'M1.5 3h13v10.5h-13zM1.5 11l4-4 3.5 3.5 2-2 3.5 3.5M11 6.5h.01',
    pin: 'M6 2h5l-.5 5 2 2h-8l2-2zM8.5 9v5.5',
    plus: 'M8 2.5v11M2.5 8h11',
    next: 'M3 3l7 5-7 5zM12.5 3v10',
    previous: 'M13 3L6 8l7 5zM3.5 3v10',
    shuffle: 'M1.5 4.5H4l7 7h3M1.5 11.5H4l7-7h3M12 2.5l2 2-2 2M12 9.5l2 2-2 2',
    power: 'M8 1.5V8M4.5 3.5a5.7 5.7 0 1 0 7 0',
    refresh: 'M13.5 8a5.5 5.5 0 1 1-1.7-4M13.5 1.5v3.5H10',
    restore: 'M2.5 5.5h8v8h-8zM5 5.5V3h8v8h-2.5',
    save: 'M2 2h10l2 2v10H2zM5 2v4h6V2M4.5 14V9h7v5',
    search: 'M6.5 11a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10 10l4.5 4.5',
    settings:
        'M8 10.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM6.8 1.5h2.4l.4 1.9 1.3.7 1.8-.6 1.2 2.1-1.4 1.3v1.5l1.4 1.3-1.2 2.1-1.8-.6-1.3.7-.4 1.9H6.8l-.4-1.9-1.3-.7-1.8.6-1.2-2.1 1.4-1.3V6.9L2.1 5.6l1.2-2.1 1.8.6 1.3-.7z',
    sun: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M13 3l-1.4 1.4M4.4 11.6L3 13',
    taskView: 'M1.5 4.5h9v7h-9zM12.5 4.5h2v7h-2M3 2.5h6M3 13.5h6',
    trash: 'M2.5 4h11M6 4V2h4v2M4 4l.7 10.5h6.6L12 4M6.5 6.5v5.5M9.5 6.5v5.5',
    up: 'M8 14V2.5M3 7.5l5-5 5 5',
    user: 'M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 14.5c0-3.5 2.5-5 5.5-5s5.5 1.5 5.5 5',
    video: 'M1.5 4h9v8h-9zM10.5 7l4-2.5v7L10.5 9',
    volume: 'M2 6h2.5L8 3v10L4.5 10H2zM10 6a3 3 0 0 1 0 4M12 4a6 6 0 0 1 0 8',
    volumeMuted: 'M2 6h2.5L8 3v10L4.5 10H2zM10.5 6l4 4M14.5 6l-4 4',
    wifi: 'M1.5 6.5a9.5 9.5 0 0 1 13 0M3.7 9a6.2 6.2 0 0 1 8.6 0M6 11.3a3 3 0 0 1 4 0M8 13.5h.01'
}

export type GlyphName = keyof typeof PATHS

const Glyph = ({ name, size = 16 }: { name: GlyphName; size?: number }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={name === 'more' ? 2 : 1.1}
        strokeLinecap={name === 'more' ? 'round' : 'butt'}
        aria-hidden="true"
        style={{ flexShrink: 0 }}
    >
        <path d={PATHS[name]} />
    </svg>
)

export default Glyph
