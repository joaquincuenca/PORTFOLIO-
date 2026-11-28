import React, { useRef } from 'react'
import { motion, useMotionValue, useSpring } from 'motion/react'
import Reveal from '../motion/Reveal'
import MaskLines from '../motion/MaskLines'
import SpotlightCard from '../motion/SpotlightCard'
import { servicesData } from '../../data/servicesData'

/** Card tilts toward the cursor in 3D (spring-smoothed). */
const Tilt = ({ children, className = '' }) => {
  const ref = useRef(null)
  const rx = useSpring(useMotionValue(0), { stiffness: 180, damping: 18 })
  const ry = useSpring(useMotionValue(0), { stiffness: 180, damping: 18 })
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect()
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 14)
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 14)
  }
  const onLeave = () => { rx.set(0); ry.set(0) }
  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

const Services = () => (
  <section id="services" className="py-24 md:py-32 px-6 md:px-12 border-b border-white/10">
    <div className="max-w-7xl mx-auto">
      <div className="mb-14 md:mb-20 grid md:grid-cols-[1fr_auto] gap-6 items-end">
        <div>
          <Reveal className="flex items-center gap-3 mb-5">
            <div className="w-8 h-px bg-gold" />
            <span className="text-gold font-mono text-xs tracking-[0.2em]">WHAT I DO</span>
          </Reveal>
          <MaskLines
            className="font-display text-[clamp(48px,7vw,100px)] leading-[0.95]"
            lines={['MY', { text: 'SERVICES', className: 'text-outline' }]}
          />
        </div>
        <Reveal delay={0.2} className="flex items-center gap-5">
          <motion.span
            aria-hidden
            className="text-gold text-4xl hidden md:block"
            animate={{ rotate: 360, scale: [1, 1.25, 1] }}
            transition={{ rotate: { duration: 9, repeat: Infinity, ease: 'linear' }, scale: { duration: 3, repeat: Infinity } }}
          >
            ✦
          </motion.span>
          <p className="text-grey max-w-sm text-sm leading-relaxed">
            Web app experiences — end-to-end solutions with clean code and sharp design.
          </p>
        </Reveal>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {servicesData.map((service, idx) => (
          <Reveal key={service.num || idx} delay={idx * 0.1} className="h-full">
            <Tilt className="h-full">
            <SpotlightCard className="group h-full p-8 bg-bg2 rounded-2xl border border-white/10 hover:-translate-y-2 transition-transform duration-500 flex flex-col">
              <div className="flex items-start justify-between mb-10">
                <span className="font-display text-6xl text-gold/30 group-hover:text-gold transition-colors duration-500 leading-none">
                  {service.num}
                </span>
                <span className="text-grey group-hover:text-gold group-hover:rotate-45 transition-all duration-500 text-xl">↗</span>
              </div>
              <h3 className="font-display text-3xl mb-3 leading-none">{service.name}</h3>
              <p className="text-grey text-sm leading-relaxed mb-6 flex-1">{service.desc}</p>
              <div className="flex flex-wrap gap-2">
                {service.tags.split(' · ').map((tag) => (
                  <span key={tag} className="text-[11px] text-gold/80 bg-gold/5 border border-gold/10 px-2 py-1 rounded">
                    {tag}
                  </span>
                ))}
              </div>
            </SpotlightCard>
            </Tilt>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
)

export default Services