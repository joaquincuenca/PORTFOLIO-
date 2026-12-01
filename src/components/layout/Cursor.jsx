import React, { useEffect, useState } from 'react'
import { motion, useMotionValue, useSpring } from 'motion/react'

/** Dot + trailing ring. Ring grows on links/buttons and shows a label for [data-cursor="text"]. */
const Cursor = () => {
  const [enabled] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  )
  const [state, setState] = useState({ hover: false, label: '' })
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const rx = useSpring(x, { stiffness: 180, damping: 22, mass: 0.5 })
  const ry = useSpring(y, { stiffness: 180, damping: 22, mass: 0.5 })

  useEffect(() => {
    if (!enabled) return undefined

    const move = (e) => {
      x.set(e.clientX)
      y.set(e.clientY)
    }
    const over = (e) => {
      const el = e.target.closest?.('a, button, [data-cursor]')
      if (!el) return setState({ hover: false, label: '' })
      setState({ hover: true, label: el.getAttribute('data-cursor-label') || '' })
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseover', over)
    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseover', over)
    }
  }, [enabled, x, y])

  if (!enabled) return null

  return (
    <>
      <motion.div
        className="fixed top-0 left-0 w-2.5 h-2.5 -ml-[5px] -mt-[5px] rounded-full bg-gold pointer-events-none z-[10002] mix-blend-difference"
        style={{ x, y }}
        animate={{ scale: state.hover ? 0 : 1 }}
        transition={{ duration: 0.2 }}
      />
      <motion.div
        className="fixed top-0 left-0 rounded-full pointer-events-none z-[10001] flex items-center justify-center border border-gold/60"
        style={{ x: rx, y: ry, width: 40, height: 40, marginLeft: -20, marginTop: -20 }}
        animate={{
          scale: state.label ? 2.4 : state.hover ? 1.7 : 1,
          backgroundColor: state.hover ? 'rgba(240,180,41,0.12)' : 'rgba(240,180,41,0)',
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      >
        {state.label && (
          <span className="font-mono text-[5px] tracking-[0.15em] uppercase text-gold whitespace-nowrap">{state.label}</span>
        )}
      </motion.div>
    </>
  )
}

export default Cursor
