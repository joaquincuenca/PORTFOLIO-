import React from 'react'
import { motion } from 'motion/react'
import { audio } from '../../audio/AudioEngine'
import { useSound } from '../../hooks/useSound'

const BARS = [0.5, 1, 0.7, 0.9]

/** "Sound | on" pill, bottom-left. The bars bounce while music plays. */
const SoundToggle = ({ visible = true }) => {
  const on = useSound()

  return (
    <motion.button
      type="button"
      onClick={() => audio.toggle()}
      aria-pressed={on}
      aria-label={on ? 'Turn sound off' : 'Turn sound on'}
      initial={{ opacity: 0, y: 20 }}
      animate={visible ? { opacity: 1, y: 0 } : {}}
      transition={{ delay: 0.6, duration: 0.6 }}
      className="fixed bottom-5 left-5 md:bottom-7 md:left-12 z-50 flex items-center gap-3 pl-3.5 pr-4 py-2.5 rounded-full bg-bg2/80 backdrop-blur-sm border border-white/10 hover:border-gold/50 transition-colors duration-300 shadow-lg font-mono text-[10px] tracking-[0.2em] uppercase text-grey"
    >
      <span className="flex items-end gap-[3px] h-3.5" aria-hidden>
        {BARS.map((h, i) => (
          <span
            key={i}
            className="w-[3px] rounded-full bg-gold origin-bottom"
            style={{
              height: '100%',
              transform: on ? undefined : 'scaleY(0.2)',
              animation: on ? `eq 0.9s ease-in-out ${i * 0.13}s infinite alternate` : 'none',
              '--eq-min': h * 0.35,
            }}
          />
        ))}
      </span>
      <span>
        Sound <span className="text-grey2">|</span> <span className={on ? 'text-gold' : ''}>{on ? 'on' : 'off'}</span>
      </span>
    </motion.button>
  )
}

export default SoundToggle
