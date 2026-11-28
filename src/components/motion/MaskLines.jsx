import React from 'react'
import { motion } from 'motion/react'
import { EASE } from './ease'

/**
 * Big headings: every line slides up from behind a mask.
 * `lines` is an array of strings or { text, className } objects.
 */
const MaskLines = ({ lines, className = '', lineClassName = '', delay = 0, as = 'h2' }) => {
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: delay } } }}
    >
      {lines.map((line, i) => {
        const { text, className: c = '' } = typeof line === 'string' ? { text: line } : line
        return (
          <span key={i} className={`block overflow-hidden pb-[0.06em] ${lineClassName}`}>
            <motion.span
              className={`block ${c}`}
              variants={{ hidden: { y: '115%', rotate: 3 }, show: { y: 0, rotate: 0, transition: { duration: 1, ease: EASE } } }}
            >
              {text}
            </motion.span>
          </span>
        )
      })}
    </Tag>
  )
}

export default MaskLines
