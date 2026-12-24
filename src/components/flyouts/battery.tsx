import { useBattery } from '../../system/use-battery'
import { useSettings } from '../../system/settings-context'
import Glyph from '../glyph'
import styles from './flyouts.module.scss'
import QuickTile from './quick-tile'

const Battery = () => {
    const { settings, change } = useSettings()
    const { level, charging } = useBattery()
    return (
        <div className={styles.flyout} data-flyout aria-label="Battery">
            <div className={styles.volume}>
                <div className={styles['slider-row']}>
                    <Glyph name="battery" size={34} />
                    <output style={{ width: 'auto' }}>{level}%</output>
                    <span>{charging ? 'Plugged in' : 'On battery'}</span>
                </div>
            </div>
            <div className={styles.toggles}>
                <QuickTile
                    icon="leaf"
                    label="Battery saver"
                    on={settings.batterySaver}
                    onToggle={() => change({ batterySaver: !settings.batterySaver })}
                />
                <QuickTile
                    icon="sun"
                    label={`Brightness ${settings.brightness}%`}
                    on
                    onToggle={() => change({ brightness: settings.brightness >= 100 ? 25 : Math.min(100, settings.brightness + 25) })}
                />
            </div>
        </div>
    )
}

export default Battery
