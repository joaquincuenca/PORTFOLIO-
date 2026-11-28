import React, { useRef } from 'react'
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react'

const skills = [
  'React', 'Next.js', 'Node.js', 'TypeScript', 'Tailwind CSS',
  'Supabase', 'Firebase', 'Unity AR', 'Java OOP', 'PostgreSQL',
  'REST API', 'Full-Stack Dev',
]

const wrap = (min, max, v) => {
  const range = max - min
  return ((((v - min) % range) + range) % range) + min
}

/** One row. Drifts on its own, speeds up (and flips direction) with your scroll speed. */
const Row = ({ reverse = false, outline = false }) => {
  const base = useMotionValue(0)
  const { scrollY } = useScroll()
  const velocity = useVelocity(scrollY)
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 })
  const boost = useTransform(smooth, [-3000, 0, 3000], [-6, 0, 6], { clamp: false })
  const dir = useRef(reverse ? 1 : -1)
  const speed = reverse ? 2.2 : 1.8 // % per second

  useAnimationFrame((_, delta) => {
    const b = boost.get()
    if (b < -0.05) dir.current = reverse ? -1 : 1
    else if (b > 0.05) dir.current = reverse ? 1 : -1
    const step = dir.current * speed * (delta / 1000)
    base.set(base.get() + step + step * Math.abs(b))
  })

  const x = useTransform(base, (v) => `${wrap(-50, 0, v)}%`)
  const skew = useTransform(smooth, [-3000, 0, 3000], [-8, 0, 8], { clamp: true })

  return (
    <motion.div style={{ x, skewX: skew }} className="flex whitespace-nowrap w-max">
      {[...skills, ...skills].map((skill, i) => (
        <span
          key={i}
          className={`font-display text-4xl md:text-6xl px-6 md:px-10 ${outline ? 'text-outline' : 'text-black'} after:content-['✦'] after:ml-6 md:after:ml-10 after:text-2xl after:align-middle after:opacity-60`}
        >
          {skill}
        </span>
      ))}
    </motion.div>
  )
}

/** Two counter-scrolling rows that react to how fast you scroll. */
const MarqueeStrip = () => (
  <div className="relative z-10 overflow-hidden border-y border-white/10">
    <div className="bg-gold py-3 overflow-hidden">
      <Row />
    </div>
    <div className="py-3 overflow-hidden bg-bg2">
      <Row reverse outline />
    </div>
  </div>
)

export default MarqueeStrip