import { ReactNode } from 'react'
import { asset } from '../lib/asset'
import { DOCUMENTS, DRIVE, FsNode, isImage, isMedia, isVideo, PICTURES, RECYCLE, ROOT, DESKTOP } from '../lib/file-system'

const IMAGES: Record<string, string> = {
    folder: '/assets/icons/folder_win10.png',
    'this-pc': '/assets/desktop/this-pc.ico',
    'recycle-bin': '/assets/desktop/recycle-bin.ico'
}

const page = (children: ReactNode) => (
    <>
        <path d="M9 3h21l9 9v33H9z" fill="#fff" stroke="#9aa0a6" />
        <path d="M30 3v9h9" fill="#e3e6ea" stroke="#9aa0a6" />
        {children}
    </>
)

const lines = <path d="M15 19h18M15 25h18M15 31h18M15 37h11" stroke="#7d8793" strokeWidth="2" />

const DRAWINGS: Record<string, ReactNode> = {
    calculator: (
        <>
            <rect x="8" y="3" width="32" height="42" rx="3" fill="#4a5461" />
            <rect x="12" y="7" width="24" height="9" fill="#d7ecfb" />
            {[0, 1, 2].flatMap((row) =>
                [0, 1, 2].map((column) => (
                    <rect
                        key={`${row}${column}`}
                        x={12 + column * 8.5}
                        y={20 + row * 7.5}
                        width="7"
                        height="6"
                        fill={column === 2 ? '#2196f3' : '#fff'}
                    />
                ))
            )}
        </>
    ),
    calendar: (
        <>
            <rect x="5" y="8" width="38" height="35" fill="#fff" stroke="#2b7cd3" strokeWidth="2" />
            <rect x="5" y="8" width="38" height="10" fill="#2b7cd3" />
            <path d="M14 4v8M34 4v8" stroke="#22262b" strokeWidth="3" />
            <path d="M12 25h6M21 25h6M30 25h6M12 34h6M21 34h6" stroke="#2b7cd3" strokeWidth="5" />
        </>
    ),
    wordpad: (
        <>
            <rect x="8" y="4" width="30" height="40" fill="#fff" stroke="#2b579a" strokeWidth="2" />
            <path d="M13 12h20M13 19h20M13 26h20M13 33h12" stroke="#2b579a" strokeWidth="2.5" />
            <path d="M44 16L30 36l-6 4 1-7 14-20z" fill="#ffb900" stroke="#8a6d00" />
        </>
    ),
    clock: (
        <>
            <circle cx="24" cy="24" r="20" fill="#fff" stroke="#2b7cd3" strokeWidth="5" />
            <path d="M24 12v12l8 6" fill="none" stroke="#22262b" strokeWidth="3" />
        </>
    ),
    solitaire: (
        <>
            <rect x="6" y="6" width="26" height="36" rx="3" fill="#3584e4" stroke="#fff" strokeWidth="2" transform="rotate(-10 19 24)" />
            <rect x="17" y="7" width="26" height="36" rx="3" fill="#fff" stroke="#999" />
            <path d="M30 15c6 7 10 9 10 13 0 5-6 6-8 3l1 5h-6l1-5c-2 3-8 2-8-3 0-4 4-6 10-13z" fill="#22262b" />
        </>
    ),
    'sticky-notes': (
        <>
            <path d="M6 6h36v26L32 42H6z" fill="#ffd83b" />
            <path d="M42 32H32v10z" fill="#c79a00" />
            <path d="M13 16h22M13 23h22M13 30h13" stroke="#8a6d00" strokeWidth="2.5" />
        </>
    ),
    drive: (
        <>
            <path d="M8 18l5-8h22l5 8z" fill="#c4cad1" />
            <rect x="5" y="18" width="38" height="18" rx="2" fill="#8c96a2" />
            <circle cx="37" cy="30" r="2" fill="#6ee06e" />
            <path d="M10 30h14" stroke="#5d6671" strokeWidth="2" />
        </>
    ),
    edge: (
        <>
            <circle cx="24" cy="24" r="20" fill="#0c59a4" />
            <path d="M4 24C5 11 14 4 25 4c12 0 19 9 19 17 0 7-5 11-11 11-4 0-6-2-5-4 3-5-1-11-8-11C11 17 5 21 4 24z" fill="#35c1b1" />
            <path d="M20 17c-7 0-10 6-9 13 1 8 8 14 16 14-9-3-13-12-9-19 1-3 3-6 2-8z" fill="#1b9de2" />
        </>
    ),
    vscode: (
        <path
            transform="translate(3 3) scale(1.75)"
            d="M23.15 2.587L18.21.21a1.494 1.494 0 0 0-1.705.29l-9.46 8.63-4.12-3.128a.999.999 0 0 0-1.276.057L.327 7.261A1 1 0 0 0 .326 8.74L3.899 12 .326 15.26a1 1 0 0 0 .001 1.479L1.65 17.94a.999.999 0 0 0 1.276.057l4.12-3.128 9.46 8.63a1.492 1.492 0 0 0 1.704.29l4.942-2.377A1.5 1.5 0 0 0 24 20.06V3.939a1.5 1.5 0 0 0-.85-1.352zm-5.146 14.861L10.826 12l7.178-5.448v10.896z"
            fill="#0078d4"
        />
    ),
    explorer: (
        <>
            <path d="M4 9h15l4 5h21v7H4z" fill="#e8a317" />
            <path d="M4 16h40v23H4z" fill="#ffd45e" />
            <path d="M11 39V28h26v11h-7v-5H18v5z" fill="#2f9be0" />
        </>
    ),
    'media-player': (
        <>
            <circle cx="24" cy="24" r="21" fill="#f7630c" />
            <path d="M19 14l17 10-17 10z" fill="#fff" />
        </>
    ),
    'audio-file': page(
        <path d="M20 34V20l11-3v14M20 34a3.5 3.5 0 1 1-1-3M31 31a3.5 3.5 0 1 1-1-3" fill="none" stroke="#e64a19" strokeWidth="2.5" />
    ),
    'video-file': page(<path d="M14 19h20v15H14zM21 22.5v8l7-4z" fill="none" stroke="#7b1fa2" strokeWidth="2.5" />),
    minesweeper: (
        <>
            <rect x="4" y="4" width="40" height="40" fill="#bfc5cb" />
            <path d="M24 9v30M9 24h30M13.5 13.5l21 21M34.5 13.5l-21 21" stroke="#22262b" strokeWidth="3" />
            <circle cx="24" cy="24" r="10" fill="#22262b" />
            <circle cx="20.5" cy="20.5" r="2.5" fill="#fff" />
        </>
    ),
    notepad: (
        <>
            <rect x="8" y="6" width="32" height="38" fill="#fff" stroke="#6fa8d8" />
            <rect x="8" y="6" width="32" height="7" fill="#4aa3df" />
            {[13, 19, 25, 31].map((x) => (
                <path key={x} d={`M${x + 1} 3v7`} stroke="#37474f" strokeWidth="2" />
            ))}
            <path d="M13 20h22M13 26h22M13 32h22M13 38h14" stroke="#9db8cc" strokeWidth="2" />
        </>
    ),
    paint: (
        <>
            <path
                d="M23 6C11 6 3 14 3 24s8 18 18 18c5 0 4-4 3-6-2-4 1-7 5-7h8c5 0 8-3 8-7C45 12 35 6 23 6z"
                fill="#f3e4c8"
                stroke="#c9ae7c"
            />
            <circle cx="14" cy="20" r="3.5" fill="#e53935" />
            <circle cx="23" cy="14" r="3.5" fill="#fdd835" />
            <circle cx="33" cy="17" r="3.5" fill="#43a047" />
            <circle cx="13" cy="30" r="3.5" fill="#1e88e5" />
        </>
    ),
    photos: (
        <>
            <rect x="4" y="8" width="40" height="32" fill="#0f6cbd" />
            <circle cx="34" cy="17" r="4" fill="#ffd54f" />
            <path d="M4 40l14-18 11 13 5-6 10 11z" fill="#bfe3ff" />
        </>
    ),
    'picture-file': page(
        <>
            <rect x="13" y="18" width="22" height="18" fill="#7cc4f2" />
            <path d="M13 36l8-10 6 7 3-3 5 6z" fill="#3f8f4f" />
        </>
    ),
    run: (
        <>
            <rect x="3" y="9" width="42" height="30" fill="#fff" stroke="#5b6570" />
            <rect x="3" y="9" width="42" height="7" fill="#4aa3df" />
            <path d="M9 27h20" stroke="#9db8cc" strokeWidth="5" />
            <path d="M30 24l12 5-6 2-2 6z" fill="#22262b" />
        </>
    ),
    settings: (
        <>
            <rect x="4" y="4" width="40" height="40" fill="#5b6570" />
            <circle cx="24" cy="24" r="10" fill="none" stroke="#fff" strokeWidth="5" />
            {[0, 45, 90, 135].map((angle) => (
                <path key={angle} d="M24 8v6M24 34v6" stroke="#fff" strokeWidth="5" transform={`rotate(${angle} 24 24)`} />
            ))}
        </>
    ),
    taskmgr: (
        <>
            <rect x="4" y="7" width="40" height="34" fill="#fff" stroke="#5b6570" strokeWidth="2" />
            <path d="M5 31l8-3 6-11 7 17 6-9 11-2v17H5z" fill="#b9e3c6" />
            <path d="M5 31l8-3 6-11 7 17 6-9 11-2" fill="none" stroke="#2e9e55" strokeWidth="2.5" />
        </>
    ),
    terminal: (
        <>
            <rect x="3" y="7" width="42" height="34" fill="#0c0c0c" stroke="#8a8a8a" />
            <rect x="3" y="7" width="42" height="6" fill="#dcdcdc" />
            <path d="M9 20l6 5-6 5M18 31h10" fill="none" stroke="#fff" strokeWidth="2.5" />
        </>
    ),
    'text-file': page(lines)
}

const AppIcon = ({ name, size = 32 }: { name: string; size?: number }) => {
    if (IMAGES[name]) return <img src={asset(IMAGES[name])} width={size} height={size} alt="" draggable={false} style={{ flexShrink: 0 }} />
    return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ flexShrink: 0 }}>
            {DRAWINGS[name] ?? DRAWINGS['text-file']}
        </svg>
    )
}

const FOLDER_GLYPHS: Record<string, string> = {
    [DESKTOP]: '#2f9be0',
    [DOCUMENTS]: '#7d8793',
    [PICTURES]: '#3f8f4f',
    downloads: '#1976d2',
    music: '#e64a19',
    videos: '#7b1fa2'
}

export const NodeIcon = ({ node, size = 32 }: { node: FsNode; size?: number }) => {
    if (node.id === ROOT) return <AppIcon name="this-pc" size={size} />
    if (node.id === RECYCLE) return <AppIcon name="recycle-bin" size={size} />
    if (node.id === DRIVE) return <AppIcon name="drive" size={size} />
    if (node.type === 'folder') {
        const badge = FOLDER_GLYPHS[node.id]
        return (
            <span style={{ position: 'relative', width: size, height: size, flexShrink: 0, display: 'inline-block' }}>
                <AppIcon name="folder" size={size} />
                {badge && (
                    <span
                        style={{
                            position: 'absolute',
                            right: '8%',
                            bottom: '12%',
                            width: '36%',
                            height: '36%',
                            background: badge,
                            border: '1px solid #fff'
                        }}
                    />
                )}
            </span>
        )
    }
    if (isImage(node) && size > 24) {
        return (
            <span
                style={{ width: size, height: size, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
            >
                <img
                    src={asset(node.content)}
                    alt=""
                    draggable={false}
                    style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        border: '1px solid rgba(255,255,255,.8)',
                        boxShadow: '0 0 2px rgba(0,0,0,.5)'
                    }}
                />
            </span>
        )
    }
    const kind = isImage(node) ? 'picture-file' : isVideo(node) ? 'video-file' : isMedia(node) ? 'audio-file' : 'text-file'
    return <AppIcon name={kind} size={size} />
}

export default AppIcon
