import React, { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import Reveal from '../motion/Reveal'
import { EASE } from '../motion/ease'
import MaskLines from '../motion/MaskLines'
import ScrollWords from '../motion/ScrollWords'
import Pill from '../ui/Pill'
import SkillsPlayground from './SkillsPlayground'
import { skillsData } from '../../data/skillsData'

const groups = [
  { title: 'Frontend', key: 'frontend' },
  { title: 'Backend & Database', key: 'backend' },
  { title: 'Other Technologies', key: 'other' },
]

const Badge = () => (
  <div className="relative w-28 h-28 md:w-36 md:h-36 shrink-0 hidden sm:block">
    <motion.svg
      viewBox="0 0 120 120"
      className="absolute inset-0 w-full h-full"
      animate={{ rotate: 360 }}
      transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
    >
      <defs>
        <path id="badge-circle" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
      </defs>
      <text className="fill-gold font-mono" fontSize="10.5" letterSpacing="2.6">
        <textPath href="#badge-circle">OPEN TO WORK • FULL-STACK • OPEN TO WORK •</textPath>
      </text>
    </motion.svg>
    <motion.span
      className="absolute inset-0 flex items-center justify-center text-gold text-3xl"
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    >
      ↗
    </motion.span>
  </div>
)

const About = () => {
  const sectionRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] })
  const bgX = useTransform(scrollYProgress, [0, 1], ['8%', '-45%'])
  const bgX2 = useTransform(scrollYProgress, [0, 1], ['-40%', '5%'])

  return (
  <section ref={sectionRef} id="about" className="py-24 md:py-32 px-6 md:px-12 border-b border-white/10 relative overflow-hidden">
    {/* giant words that slide sideways as you scroll */}
    <motion.div
      aria-hidden
      style={{ x: bgX }}
      className="absolute top-16 left-0 whitespace-nowrap font-display text-[22vw] leading-none text-outline opacity-[0.06] pointer-events-none select-none"
    >
      DEVELOPER ✦ DESIGNER ✦ BUILDER
    </motion.div>
    <motion.div
      aria-hidden
      style={{ x: bgX2 }}
      className="absolute bottom-10 left-0 whitespace-nowrap font-display text-[16vw] leading-none text-gold opacity-[0.05] pointer-events-none select-none"
    >
      REACT ✦ SUPABASE ✦ NODE ✦ UI
    </motion.div>
    <div className="max-w-7xl mx-auto relative">
      <Reveal className="flex items-center gap-3 mb-8">
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE }}
          className="w-8 h-px bg-gold origin-left"
        />
        <span className="text-gold font-mono text-xs tracking-[0.2em]">ABOUT ME</span>
      </Reveal>

      <div className="flex items-end justify-between gap-6 mb-12 md:mb-16">
        <MaskLines
          className="font-display text-[clamp(48px,8vw,120px)] leading-[0.95]"
          lines={['Crafting Digital', { text: 'Experiences', className: 'text-gold' }]}
        />
        <Reveal delay={0.3} y={0}>
          <Badge />
        </Reveal>
      </div>

      <ScrollWords
        className="font-body font-semibold text-xl sm:text-2xl md:text-4xl leading-[1.35] max-w-5xl mb-16 md:mb-24 text-white"
        text="I'm a Full-Stack Developer based in the Philippines with 5+ years of coding experience. I build modern web applications, clean UIs, and full-stack systems — merging solid engineering with thoughtful design to ship experiences that actually work."
      />

      <div className="grid md:grid-cols-3 gap-10 md:gap-12">
        {groups.map((g, gi) => (
          <Reveal key={g.key} delay={gi * 0.12}>
            <h3 className="relative font-mono text-sm text-gold mb-5 pb-3 border-b border-white/10 flex items-center justify-between">
              {g.title}
              <span className="text-grey text-[10px]">0{gi + 1}</span>
              <motion.span
                className="absolute left-0 -bottom-px h-px w-full bg-gold origin-left"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.1, delay: gi * 0.15 + 0.3, ease: EASE }}
              />
            </h3>
            <motion.div
              className="flex flex-wrap gap-3"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: gi * 0.12 + 0.2 } } }}
            >
              {skillsData[g.key].map((skill) => (
                <motion.div
                  key={skill}
                  variants={{ hidden: { opacity: 0, y: 16, scale: 0.9 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE } } }}
                >
                  <Pill>{skill}</Pill>
                </motion.div>
              ))}
            </motion.div>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-16 md:mt-24" delay={0.1}>
        <SkillsPlayground />
      </Reveal>
    </div>
  </section>
  )
}

export default About