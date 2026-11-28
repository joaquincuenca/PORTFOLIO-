import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { audio } from '../../audio/AudioEngine'

/**
 * Intro: counter 0→100 + name reveal, then a "Touch to start" gate.
 * (Pablo the Flamingo-style: the visitor's tap is also the user gesture that unlocks audio.)
 */
const Preloader = ({ onDone }) => {
  const [count, setCount] = useState(0)
  const [armed, setArmed] = useState(false)
  const startRef = useRef(null)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    let raf
    let start
    const duration = 1900
    const tick = (t) => {
      if (!start) start = t
      const p = Math.min((t - start) / duration, 1)
      setCount(Math.floor((1 - Math.pow(1 - p, 3)) * 100))
      if (p < 1) raf = requestAnimationFrame(tick)
      else setTimeout(() => setArmed(true), 250)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      document.body.style.overflow = ''
    }
  }, [])

  useEffect(() => {
    if (armed) startRef.current?.focus({ preventScroll: true })
  }, [armed])

  const enter = (withSound) => {
    if (withSound) audio.start() // must run inside the click handler
    onDone()
  }

  return (
    <motion.div
      className="fixed inset-0 z-[10000] bg-[#080809] text-[#edecf0] flex flex-col justify-between p-6 md:p-12 overflow-hidden"
      initial={{ y: 0 }}
      exit={{ y: '-100%', transition: { duration: 0.9, ease: [0.76, 0, 0.24, 1] } }}
    >
      <div className="flex justify-between font-mono text-[10px] tracking-[0.25em] uppercase text-[#7a7a8e]">
        <span>Portfolio — 2026</span>
        <span>Philippines</span>
      </div>

      <div>
        <div className="overflow-hidden">
          <motion.div
            className="font-display text-[clamp(44px,9vw,120px)] leading-[0.9]"
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
          >
            JOAQUIN <span className="text-[#f0b429]">CUENCA</span>
          </motion.div>
        </div>
        <motion.div
          className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#7a7a8e] mt-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          Full-Stack Developer
        </motion.div>
      </div>

      {/* Bottom row swaps from the counter to the start gate */}
      <div className="relative min-h-[9.5rem] md:min-h-[12rem]">
        <AnimatePresence mode="wait">
          {!armed ? (
            <motion.div key="count" exit={{ opacity: 0, y: 12, transition: { duration: 0.3 } }} className="absolute inset-x-0 bottom-0">
              <div className="flex items-end justify-between mb-4">
                <span className="font-mono text-[10px] tracking-[0.25em] uppercase text-[#7a7a8e]">Loading</span>
                <span className="font-display text-7xl md:text-9xl leading-none text-[#f0b429] tabular-nums">
                  {String(count).padStart(2, '0')}
                </span>
              </div>
              <div className="h-px bg-white/10">
                <div className="h-full bg-[#f0b429]" style={{ width: `${count}%` }} />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="gate"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6"
            >
              <div className="font-mono text-[10px] md:text-[11px] tracking-[0.25em] uppercase text-[#7a7a8e] leading-relaxed">
                <span className="block text-[#edecf0]">Turn up your sound…</span>
                <button
                  type="button"
                  onClick={() => enter(false)}
                  className="mt-3 underline underline-offset-4 decoration-white/20 hover:text-[#f0b429] hover:decoration-[#f0b429] transition-colors"
                >
                  Enter without sound
                </button>
              </div>

              <button
                ref={startRef}
                type="button"
                onClick={() => enter(true)}
                aria-label="Touch to start, with sound"
                className="group relative flex flex-col items-center gap-3 outline-none"
              >
                <span className="egg-wobble relative block w-20 h-24 md:w-24 md:h-28">
                  <span className="absolute inset-0 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-gradient-to-b from-[#ffd166] to-[#c98f0a] shadow-[0_0_60px_rgba(240,180,41,0.45)] group-hover:shadow-[0_0_90px_rgba(240,180,41,0.7)] group-focus-visible:ring-2 group-focus-visible:ring-white transition-shadow duration-300" />
                  <span className="absolute left-[24%] top-[16%] w-[22%] h-[16%] rounded-full bg-[#fff4cf]/70 blur-[2px] rotate-[-25deg]" />
                </span>
                <span className="font-mono text-[10px] md:text-[11px] tracking-[0.3em] uppercase text-[#f0b429]">Touch to start</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

export default Preloader
