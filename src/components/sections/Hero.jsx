import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useMotionValue, useSpring, useScroll, useTransform } from 'motion/react'
import StatsStrip from '../common/StatsStrip'
import Button from '../ui/Button'
import Magnetic from '../motion/Magnetic'
import { EASE } from '../motion/ease'

const roles = ['Web App Systems', 'Clean UIs', 'Government Platforms', 'Mobile Apps']

// The hero is always "space": pin the dark palette here so the planet glows in light mode too.
const DARK = {
  '--color-bg': '#080809',
  '--color-bg2': '#0e0e10',
  '--color-bg3': '#141416',
  '--color-gold': '#f0b429',
  '--color-gold2': '#ffd166',
  '--color-white': '#edecf0',
  '--color-grey': '#8a8aa0',
  '--color-grey2': '#3a3a4a',
  '--spot': 'rgba(240,180,41,0.16)',
  '--grid-line': 'rgba(255,255,255,0.045)',
  background: '#05061a',
}

const letterVariants = {
  hidden: { y: '115%', rotate: 8 },
  show: { y: 0, rotate: 0, transition: { duration: 1, ease: EASE } },
}
const lineVariants = { hidden: {}, show: { transition: { staggerChildren: 0.055 } } }

const Line = ({ text, className = '' }) => (
  <motion.span variants={lineVariants} className="block overflow-hidden pb-[0.08em]" aria-label={text}>
    {text.split('').map((ch, i) => (
      <motion.span key={i} variants={letterVariants} className={`inline-block ${className}`} aria-hidden>
        {ch}
      </motion.span>
    ))}
  </motion.span>
)

const Hero = ({ ready = true }) => {
  const heroRef = useRef(null)
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const [roleIdx, setRoleIdx] = useState(0)
  const [webglOk, setWebglOk] = useState(true)

  // Mouse-follow glow
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const gx = useSpring(mx, { stiffness: 50, damping: 18 })
  const gy = useSpring(my, { stiffness: 50, damping: 18 })

  // Scroll: text drifts + fades, the planet drifts slower and scales down (depth)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 160])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const planetY = useTransform(scrollYProgress, [0, 1], [0, 90])
  const planetScale = useTransform(scrollYProgress, [0, 1], [1, 0.85])
  const gridY = useTransform(scrollYProgress, [0, 1], [0, 80])

  useEffect(() => {
    const t = setInterval(() => setRoleIdx((i) => (i + 1) % roles.length), 2600)
    return () => clearInterval(t)
  }, [])

  // three.js particle Earth (lazy-loaded; same scene as the Contact section)
  useEffect(() => {
    let dispose = () => {}
    let cancelled = false
    const timer = setTimeout(() => {
      import('../../three/earthScene')
        .then(({ createEarthScene }) =>
          createEarthScene({ canvas: canvasRef.current, section: heroRef.current, stage: stageRef.current })
        )
        .then((d) => {
          if (cancelled) d?.()
          else dispose = d
        })
        .catch((err) => {
          console.warn('3D hero scene failed:', err)
          if (!cancelled) setWebglOk(false)
        })
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
      dispose()
    }
  }, [])

  const onMove = (e) => {
    const r = heroRef.current.getBoundingClientRect()
    mx.set(e.clientX - r.left)
    my.set(e.clientY - r.top)
  }

  const up = (delay) => ({
    initial: { opacity: 0, y: 30 },
    animate: ready ? { opacity: 1, y: 0 } : {},
    transition: { duration: 0.9, delay, ease: EASE },
  })

  return (
    <section
      ref={heroRef}
      id="hero"
      onMouseMove={onMove}
      style={DARK}
      className="min-h-screen flex items-center px-4 sm:px-6 md:px-12 relative border-b border-white/10 overflow-hidden text-white"
    >
      {/* Background layers */}
      <motion.div style={{ y: gridY }} className="absolute inset-0 bg-grid pointer-events-none" />
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 45% 60% at 78% 50%, rgba(80,70,200,0.28), transparent 70%), radial-gradient(ellipse 35% 35% at 10% 90%, rgba(240,180,41,0.08), transparent 70%)',
        }}
      />
      <motion.div
        aria-hidden
        style={{ x: gx, y: gy }}
        className="absolute top-0 left-0 w-[420px] h-[420px] -ml-[210px] -mt-[210px] rounded-full bg-gold/10 blur-[100px] pointer-events-none"
      />

      {/* 3D Earth: canvas covers the hero, the planet is fitted into the stage box */}
      {webglOk && (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{ y: planetY, scale: planetScale }}
          initial={{ opacity: 0 }}
          animate={ready ? { opacity: 1 } : {}}
          transition={{ duration: 1.6, delay: 0.4 }}
        >
          <canvas ref={canvasRef} className="w-full h-full opacity-45 lg:opacity-100" aria-hidden />
        </motion.div>
      )}
      <div
        ref={stageRef}
        aria-hidden
        className="absolute pointer-events-none top-[12%] left-1/2 -translate-x-1/2 w-[92vw] max-w-[540px] aspect-square lg:left-auto lg:translate-x-0 lg:right-[1%] lg:top-1/2 lg:-translate-y-1/2 lg:w-[50%] lg:max-w-none lg:max-h-[92vh]"
      />

      <motion.div style={{ y: contentY, opacity: contentOpacity }} className="max-w-7xl mx-auto w-full pt-28 pb-12 sm:pb-16 relative z-10">
        <div className="lg:max-w-[56%]">
          {/* Tagline */}
          <motion.div {...up(0.1)} className="flex items-center gap-3 mb-5">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={ready ? { scaleX: 1 } : {}}
              transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
              className="w-8 h-px bg-gold origin-left"
            />
            <span className="font-mono text-[10px] sm:text-xs tracking-[0.2em] uppercase text-gold font-semibold">
              Full-Stack Developer
            </span>
            <span className="relative flex h-2 w-2 ml-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
            </span>
          </motion.div>

          {/* Name: letters rise from behind a mask */}
          <motion.h1
            className="font-display leading-[0.85] tracking-tight mb-6 text-[clamp(60px,11vw,190px)]"
            initial="hidden"
            animate={ready ? 'show' : 'hidden'}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.18, delayChildren: 0.15 } } }}
          >
            <Line text="JOAQUIN" />
            <Line text="CUENCA" className="text-shine" />
          </motion.h1>

          {/* Rotating role line */}
          <motion.div {...up(0.9)} className="flex flex-wrap items-center gap-x-3 text-lg sm:text-2xl md:text-3xl font-display tracking-wide mb-5 h-9 sm:h-11">
            <span className="text-grey">I build</span>
            <span className="relative inline-block overflow-hidden h-9 sm:h-11 min-w-[260px]">
              <AnimatePresence mode="wait">
                <motion.span
                  key={roleIdx}
                  className="absolute left-0 top-0 text-gold whitespace-nowrap"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '-100%' }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  {roles[roleIdx]}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>

          <motion.p {...up(1.0)} className="text-grey text-sm sm:text-base md:text-lg max-w-xl leading-relaxed mb-8">
            Full-stack developer based in the Philippines, crafting modern web apps and systems that people actually use.
          </motion.p>

          <motion.div {...up(1.1)} className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-12 sm:mb-16">
            <Magnetic>
              <Button href="#projects" variant="ghost" className="w-full sm:w-auto">View Works ↓</Button>
            </Magnetic>
            <Magnetic>
              <Button href="/cuencacv.pdf" variant="gold" className="w-full sm:w-auto">Download CV</Button>
            </Magnetic>
          </motion.div>

          <motion.div {...up(1.25)}>
            <StatsStrip />
          </motion.div>
        </div>
      </motion.div>

      {/* Scroll hint */}
      <motion.a
        href="#about"
        aria-label="Scroll to about"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ delay: 1.8 }}
        className="hidden sm:flex absolute bottom-6 left-1/2 -translate-x-1/2 flex-col items-center gap-2 font-mono text-[9px] tracking-[0.3em] uppercase text-grey z-10"
      >
        Scroll
        <span className="relative w-5 h-9 border-2 border-gold/40 rounded-full">
          <span className="absolute top-2 left-1/2 w-1 h-2 bg-gold rounded-full animate-scroll-wheel" />
        </span>
      </motion.a>
    </section>
  )
}

export default Hero