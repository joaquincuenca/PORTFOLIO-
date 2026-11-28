import React, { useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'motion/react'

const sections = [
  { id: 'hero', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'projects', label: 'Works' },
  { id: 'contact', label: 'Contact' },
]

/** Smooth top progress bar + side dots showing the current section. */
const ScrollIndicator = () => {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, restDelta: 0.001 })
  const [active, setActive] = useState('hero')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    )
    sections.forEach(({ id }) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <motion.div className="fixed top-0 left-0 right-0 h-[3px] bg-gold origin-left z-[120]" style={{ scaleX }} />

      <div className="hidden xl:flex fixed right-3 top-1/2 -translate-y-1/2 z-50 flex-col gap-4">
        {sections.map((s) => (
          <a key={s.id} href={`#${s.id}`} aria-label={s.label} className="group relative flex items-center justify-end">
            <span className="absolute right-6 font-mono text-[9px] tracking-[0.2em] uppercase text-grey opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-300 whitespace-nowrap">
              {s.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                active === s.id ? 'w-2.5 h-2.5 bg-gold' : 'w-1.5 h-1.5 bg-grey/60 group-hover:bg-gold'
              }`}
            />
          </a>
        ))}
      </div>
    </>
  )
}

export default ScrollIndicator
