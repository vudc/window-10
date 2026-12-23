import { useMemo } from 'react'
import { WALLPAPER_COPY } from '../lib/file-system'
import { WALLPAPERS } from '../lib/settings'
import { useFiles } from '../system/files-context'
import { useSettings } from '../system/settings-context'
import { wallpaperStyle } from './wallpaper'

export const useWallpaper = () => {
    const { settings } = useSettings()
    const copy = useFiles().fs[WALLPAPER_COPY]?.content
    const { wallpaper, wallpaperFit } = settings
    const picture = wallpaper === WALLPAPER_COPY ? copy ?? WALLPAPERS[0] : wallpaper
    return useMemo(() => wallpaperStyle({ wallpaper: picture, wallpaperFit }), [picture, wallpaperFit])
}
