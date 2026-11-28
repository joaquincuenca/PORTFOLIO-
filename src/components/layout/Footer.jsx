import React from 'react'
import { motion } from 'motion/react'
import { EASE } from '../motion/ease'

const NAME = 'JOAQUIN CUENCA'

const Footer = () => (
  <footer className="bg-bg2 border-t border-white/10 overflow-hidden">
    {/* Giant name: letters rise in one by one, then react to hover */}
    <div className="px-6 md:px-12 pt-14 md:pt-20">
      <motion.div
        aria-label={NAME}
        className="font-display leading-[0.82] text-[clamp(52px,13.5vw,230px)] whitespace-nowrap select-none"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.5 }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.045 } } }}
      >
        <span className="block overflow-hidden pb-[0.14em]">
          {NAME.split('').map((ch, i) => (
            <motion.span
              key={i}
              aria-hidden
              className="inline-block text-outline hover:text-gold hover:[-webkit-text-stroke-color:transparent] transition-colors duration-300"
              variants={{ hidden: { y: '110%' }, show: { y: 0, transition: { duration: 0.9, ease: EASE } } }}
              whileHover={{ y: -18, rotate: i % 2 ? 4 : -4, transition: { duration: 0.2 } }}
            >
              {ch === ' ' ? '\u00A0' : ch}
            </motion.span>
          ))}
        </span>
      </motion.div>
    </div>

    <div className="py-7 px-6 md:px-12 flex flex-col md:flex-row items-center justify-between font-mono text-[11px] text-grey gap-3">
      <span>
        <strong className="text-gold font-medium">JOAQUIN CUENCA</strong> — Full-Stack Developer
      </span>
      <a href="#hero" className="link-line hover:text-white transition-colors">
        Back to top ↑
      </a>
      <span>© 2026 Joaquin Cuenca. All rights reserved.</span>
    </div>
  </footer>
)

export default Footer