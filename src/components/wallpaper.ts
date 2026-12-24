import { CSSProperties } from 'react'
import { asset } from '../lib/asset'
import { Settings } from '../lib/settings'

export const wallpaperStyle = ({ wallpaper, wallpaperFit }: Pick<Settings, 'wallpaper' | 'wallpaperFit'>): CSSProperties => {
    if (wallpaper.startsWith('#')) return { background: wallpaper }
    const tiled = wallpaperFit === 'repeat'
    return {
        backgroundColor: '#000',
        backgroundImage: `url("${asset(wallpaper)}")`,
        backgroundPosition: tiled ? '0 0' : 'center',
        backgroundRepeat: tiled ? 'repeat' : 'no-repeat',
        backgroundSize: tiled ? '320px' : wallpaperFit
    }
}
