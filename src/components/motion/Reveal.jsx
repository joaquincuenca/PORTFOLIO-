import React from 'react'
import { motion } from 'motion/react'

import { EASE } from './ease'

/** Fade + rise when scrolled into view. */
const Reveal = ({ children, delay = 0, y = 40, className = '', as = 'div', once = true, amount = 0.2 }) => {
  const Tag = motion[as] || motion.div
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </Tag>
  )
}

export default Reveal
