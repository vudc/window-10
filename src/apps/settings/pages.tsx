import cn from 'classnames'
import { FormEvent, Fragment, useState } from 'react'
import { NETWORKS } from '../../components/flyouts/network'
import Slider from '../../components/slider'
import { useWallpaper } from '../../components/use-wallpaper'
import { asset } from '../../lib/asset'
import { formatLongDate, formatTime } from '../../lib/clock'
import { clearFiles } from '../../lib/file-database'
import { DRIVE, formatSize, isImage, isInside, RECYCLE, sizeOf, WALLPAPER_COPY } from '../../lib/file-system'
import { ACCENTS, defaultSettings, Settings, SOLID_COLORS, WALLPAPERS } from '../../lib/settings'
import { playSound } from '../../lib/sound'
import { clearAll } from '../../lib/storage'
import { appById } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useSettings } from '../../system/settings-context'
import { useShell } from '../../system/shell-context'
import { useFileActions } from '../../system/use-file-actions'
import { useStorageQuota } from '../../system/use-storage-quota'
import { useNow } from '../../system/use-now'
import { Choice, Field, Toggle } from './controls'
import styles from './settings.module.scss'

const DisplayPage = () => {
    const { settings, change } = useSettings()
    return (
        <>
            <h3>Brightness and color</h3>
            <Field label="Change brightness">
                <Slider label="Change brightness" min={20} value={settings.brightness} onChange={(brightness) => change({ brightness })} />
                {settings.brightness}%
            </Field>
            <Toggle label="Night light" on={settings.nightLight} onChange={(nightLight) => change({ nightLight })} />
            <h3>Scale and layout</h3>
            <Choice
                label="Desktop icon size"
                value={settings.iconSize}
                options={[
                    { value: 'small', label: 'Small' },
                    { value: 'medium', label: 'Medium (Recommended)' },
                    { value: 'large', label: 'Large' }
                ]}
                onChange={(iconSize) => change({ iconSize, iconPositions: {} })}
            />
            <dl className={styles.facts}>
                <dt>Display resolution</dt>
                <dd>
                    {window.innerWidth} × {window.innerHeight}
                </dd>
            </dl>
        </>
    )
}

const SoundPage = () => {
    const { settings, change } = useSettings()
    return (
        <>
            <Field label="Master volume">
                <Slider
                    label="Master volume"
                    value={settings.volume}
                    onChange={(volume) => change({ volume, muted: false })}
                    onCommit={() => playSound('volume', settings.volume)}
                />
                {settings.volume}
            </Field>
            <Toggle label="Mute" on={settings.muted} onChange={(muted) => change({ muted })} />
            <button className={styles.button} onClick={() => playSound('notify', settings.muted ? 0 : settings.volume)}>
                Test
            </button>
        </>
    )
}

const NotificationsPage = () => {
    const { settings, change } = useSettings()
    const { notify } = useShell()
    return (
        <>
            <Toggle label="Show notification banners" on={!settings.focusAssist} onChange={(show) => change({ focusAssist: !show })} />
            <p>When banners are off (Focus assist), notifications go straight to the action center.</p>
            <button
                className={styles.button}
                onClick={() => notify({ appId: 'settings', title: 'Test notification', body: 'Notifications are working.' })}
            >
                Send a test notification
            </button>
        </>
    )
}

const StoragePage = () => {
    const { fs } = useFiles()
    const { ask } = useShell()
    const actions = useFileActions()
    const quota = useStorageQuota()
    const used = sizeOf(fs, DRIVE)
    const recycled = sizeOf(fs, RECYCLE)

    const reset = async () => {
        const message = 'This permanently removes every file you created here and restores all settings to their defaults.'
        const answer = await ask({ title: 'Reset this PC', message, tone: 'warning', buttons: ['Reset', 'Cancel'] })
        if (answer !== 'Reset') return
        window.addEventListener('pagehide', clearAll)
        await clearFiles()
        window.location.reload()
    }

    return (
        <>
            <h3>Local Disk (C:)</h3>
            <div className={styles.meter}>
                <i style={{ width: `${Math.min(100, (used / quota) * 100)}%` }} />
            </div>
            <p>
                {formatSize(used)} used of {formatSize(quota)} this browser allows.
            </p>
            <h3>Recycle Bin</h3>
            <p>{formatSize(recycled)} in the Recycle Bin.</p>
            <button className={styles.button} onClick={actions.emptyBin}>
                Empty Recycle Bin
            </button>
            <h3>Reset this PC</h3>
            <p>Start over with the original files and settings.</p>
            <button className={styles.button} onClick={reset}>
                Get started
            </button>
        </>
    )
}

const SHORTCUTS = [
    ['Ctrl + `', 'Switch between windows'],
    ['Ctrl + Alt + Up', 'Open Task View'],
    ['Ctrl + Alt + Left or Right', 'Switch between desktops'],
    ['Ctrl + Alt + N', 'New desktop'],
    ['Ctrl + Alt + D', 'Show the desktop'],
    ['Ctrl + Alt + R', 'Open Run']
]

const MultitaskingPage = () => {
    const { settings, change } = useSettings()
    return (
        <>
            <Toggle
                label="Snap windows by dragging them to an edge or corner"
                on={settings.snapWindows}
                onChange={(snapWindows) => change({ snapWindows })}
            />
            <Toggle
                label="When I snap a window, show what I can snap next to it"
                on={settings.snapAssist}
                disabled={!settings.snapWindows}
                onChange={(snapAssist) => change({ snapAssist })}
            />
            <h3>Keyboard shortcuts</h3>
            <dl className={styles.facts} style={{ gridTemplateColumns: '210px 1fr' }}>
                {SHORTCUTS.map(([keys, action]) => (
                    <Fragment key={keys}>
                        <dt>{keys}</dt>
                        <dd>{action}</dd>
                    </Fragment>
                ))}
            </dl>
        </>
    )
}

const AboutPage = () => (
    <>
        <h3>Device specifications</h3>
        <dl className={styles.facts}>
            <dt>Device name</dt>
            <dd>WEB-DESKTOP</dd>
            <dt>Processor</dt>
            <dd>{navigator.hardwareConcurrency} logical cores</dd>
            <dt>Browser</dt>
            <dd>{navigator.userAgent}</dd>
        </dl>
        <h3>Windows specifications</h3>
        <dl className={styles.facts}>
            <dt>Edition</dt>
            <dd>Windows 10 Web</dd>
            <dt>Version</dt>
            <dd>22H2</dd>
            <dt>OS build</dt>
            <dd>19045.3803</dd>
        </dl>
        <p>An open source recreation built with Next.js. Not affiliated with Microsoft.</p>
    </>
)

const BackgroundPage = () => {
    const { settings, change } = useSettings()
    const { setWallpaper } = useFileActions()
    const wallpaper = useWallpaper()
    const { fs } = useFiles()
    const own = Object.values(fs)
        .filter((node) => isImage(node) && !isInside(fs, node.id, RECYCLE))
        .map((node) => node.content)
    const current = settings.wallpaper === WALLPAPER_COPY ? fs[WALLPAPER_COPY]?.content : settings.wallpaper
    const pictures = Array.from(new Set([...WALLPAPERS, ...own]))
    return (
        <>
            <div className={styles.preview} style={wallpaper}>
                <div>Sample text</div>
                <span />
            </div>
            <h3>Choose your picture</h3>
            <div className={cn(styles.swatches, styles.pictures)}>
                {pictures.map((picture, index) => (
                    <button
                        key={picture}
                        aria-label={`Picture ${index + 1}`}
                        aria-pressed={current === picture}
                        style={{ backgroundImage: `url("${asset(picture)}")` }}
                        onClick={() => setWallpaper(picture)}
                    />
                ))}
            </div>
            <Choice<Settings['wallpaperFit']>
                label="Choose a fit"
                value={settings.wallpaperFit}
                options={[
                    { value: 'cover', label: 'Fill' },
                    { value: 'contain', label: 'Fit' },
                    { value: 'repeat', label: 'Tile' }
                ]}
                onChange={(wallpaperFit) => change({ wallpaperFit })}
            />
            <h3>Or a solid color</h3>
            <div className={styles.swatches}>
                {SOLID_COLORS.map((color) => (
                    <button
                        key={color}
                        aria-label={`Color ${color}`}
                        aria-pressed={settings.wallpaper === color}
                        style={{ background: color }}
                        onClick={() => change({ wallpaper: color })}
                    />
                ))}
            </div>
        </>
    )
}

const ColorsPage = () => {
    const { settings, change } = useSettings()
    return (
        <>
            <Choice<Settings['theme']>
                label="Choose your default app mode"
                value={settings.theme}
                options={[
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' }
                ]}
                onChange={(theme) => change({ theme })}
            />
            <Toggle label="Transparency effects" on={settings.transparency} onChange={(transparency) => change({ transparency })} />
            <h3>Choose your accent color</h3>
            <div className={styles.swatches}>
                {ACCENTS.map((color) => (
                    <button
                        key={color}
                        aria-label={`Accent ${color}`}
                        aria-pressed={settings.accent === color}
                        style={{ background: color }}
                        onClick={() => change({ accent: color })}
                    />
                ))}
                <input
                    type="color"
                    aria-label="Custom accent"
                    value={settings.accent}
                    onChange={(event) => change({ accent: event.target.value })}
                />
            </div>
            <Toggle
                label="Show accent color on the taskbar"
                on={settings.accentTaskbar}
                onChange={(accentTaskbar) => change({ accentTaskbar })}
            />
        </>
    )
}

const TaskbarPage = () => {
    const { settings, change } = useSettings()
    return (
        <>
            <Toggle label="Show seconds in the clock" on={settings.showSeconds} onChange={(showSeconds) => change({ showSeconds })} />
            <Toggle
                label="Automatically hide the taskbar"
                on={settings.autoHideTaskbar}
                onChange={(autoHideTaskbar) => change({ autoHideTaskbar })}
            />
            <h3>Pinned apps</h3>
            <p>
                {settings.pinned
                    .map((id) => appById(id)?.name)
                    .filter(Boolean)
                    .join(', ') || 'Nothing is pinned.'}
            </p>
            <p>Right-click an app in Start or on the taskbar to pin or unpin it.</p>
            <button className={styles.button} onClick={() => change({ pinned: defaultSettings.pinned, tiles: defaultSettings.tiles })}>
                Restore default pins
            </button>
        </>
    )
}

const SAVER_CHOICES = [0, 1, 3, 5, 10, 30]

const LockScreenPage = () => {
    const { settings, change } = useSettings()
    return (
        <>
            <h3>Background</h3>
            <div className={cn(styles.swatches, styles.pictures)}>
                {WALLPAPERS.map((picture, index) => (
                    <button
                        key={picture}
                        aria-label={`Lock screen picture ${index + 1}`}
                        aria-pressed={settings.lockWallpaper === picture}
                        style={{ backgroundImage: `url("${asset(picture)}")` }}
                        onClick={() => change({ lockWallpaper: picture })}
                    />
                ))}
            </div>
            <button className={styles.button} disabled={!settings.lockWallpaper} onClick={() => change({ lockWallpaper: '' })}>
                Use my desktop background
            </button>
            <h3>Screen saver</h3>
            <Choice
                label="Show stars when I am away for"
                value={String(settings.screenSaverMinutes)}
                options={SAVER_CHOICES.map((minutes) => ({
                    value: String(minutes),
                    label: minutes ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : 'Never'
                }))}
                onChange={(minutes) => change({ screenSaverMinutes: Number(minutes) })}
            />
        </>
    )
}

const AccountPage = () => {
    const { settings, change } = useSettings()
    const [name, setName] = useState(settings.userName)
    const save = (event: FormEvent) => {
        event.preventDefault()
        change({ userName: name.trim() || defaultSettings.userName })
    }
    return (
        <form onSubmit={save}>
            <label className={styles.field}>
                Your name
                <input maxLength={40} value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <button className={styles.button} disabled={name.trim() === settings.userName}>
                Save
            </button>
            <p>Shown on the sign-in screen and in Start. It stays in this browser.</p>
        </form>
    )
}

const TELEX_KEYS = [
    ['aa, ee, oo, dd', 'â, ê, ô, đ'],
    ['aw, ow, uw', 'ă, ơ, ư'],
    ['s, f, r, x, j', 'á, à, ả, ã, ạ'],
    ['z', 'Remove the tone'],
    ['Same key again', 'Undo the mark']
]

const LanguagePage = () => {
    const { settings, change } = useSettings()
    return (
        <>
            <Choice<Settings['language']>
                label="Keyboard"
                value={settings.language}
                options={[
                    { value: 'ENG', label: 'English (United States)' },
                    { value: 'VIE', label: 'Vietnamese Telex' }
                ]}
                onChange={(language) => change({ language })}
            />
            <p>With Vietnamese Telex, type &quot;tieengs Vieetj&quot; to get &quot;tiếng Việt&quot; in any text box here.</p>
            <dl className={styles.facts}>
                {TELEX_KEYS.map(([keys, result]) => (
                    <Fragment key={keys}>
                        <dt>{keys}</dt>
                        <dd>{result}</dd>
                    </Fragment>
                ))}
            </dl>
        </>
    )
}

const NetworkPage = () => {
    const { settings, change } = useSettings()
    const online = settings.wifi && !settings.airplane
    return (
        <>
            <Toggle label="Wi-Fi" on={online} onChange={(wifi) => change({ wifi, airplane: wifi ? false : settings.airplane })} />
            <Toggle label="Airplane mode" on={settings.airplane} onChange={(airplane) => change({ airplane })} />
            <Toggle
                label="Bluetooth"
                on={settings.bluetooth && !settings.airplane}
                disabled={settings.airplane}
                onChange={(bluetooth) => change({ bluetooth })}
            />
            {online && (
                <Choice
                    label="Network"
                    value={settings.network}
                    options={[{ value: '', label: 'Not connected' }, ...NETWORKS.map((name) => ({ value: name, label: name }))]}
                    onChange={(network) => change({ network })}
                />
            )}
            <p>These switches are part of the simulation. They do not change your real connection.</p>
        </>
    )
}

const TimePage = () => {
    const now = useNow()
    const { settings, change } = useSettings()
    return (
        <>
            <h3>Current date and time</h3>
            <p style={{ fontSize: 18 }}>
                {formatTime(now, settings.clock24, true)}, {formatLongDate(now)}, {now.getFullYear()}
            </p>
            <Toggle label="Use the 24-hour clock" on={settings.clock24} onChange={(clock24) => change({ clock24 })} />
            <dl className={styles.facts}>
                <dt>Time zone</dt>
                <dd>{Intl.DateTimeFormat().resolvedOptions().timeZone}</dd>
            </dl>
        </>
    )
}

export const PAGES: Record<string, () => JSX.Element> = {
    display: DisplayPage,
    sound: SoundPage,
    notifications: NotificationsPage,
    storage: StoragePage,
    multitasking: MultitaskingPage,
    about: AboutPage,
    background: BackgroundPage,
    colors: ColorsPage,
    taskbar: TaskbarPage,
    'lock-screen': LockScreenPage,
    account: AccountPage,
    language: LanguagePage,
    network: NetworkPage,
    time: TimePage
}
