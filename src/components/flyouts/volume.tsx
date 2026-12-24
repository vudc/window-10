import { playSound } from '../../lib/sound'
import { useSettings } from '../../system/settings-context'
import Glyph from '../glyph'
import Slider from '../slider'
import styles from './flyouts.module.scss'

const Volume = () => {
    const { settings, change } = useSettings()
    const { volume, muted } = settings
    return (
        <div className={styles.flyout} data-flyout aria-label="Volume">
            <div className={styles.volume}>
                <p>Speakers (Web Audio)</p>
                <div className={styles['slider-row']}>
                    <button aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => change({ muted: !muted })}>
                        <Glyph name={muted ? 'volumeMuted' : 'volume'} size={22} />
                    </button>
                    <Slider
                        label="Volume"
                        value={volume}
                        onChange={(value) => change({ volume: value, muted: false })}
                        onCommit={() => playSound('volume', volume)}
                    />
                    <output>{volume}</output>
                </div>
            </div>
        </div>
    )
}

export default Volume
