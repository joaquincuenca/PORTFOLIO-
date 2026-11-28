import React, { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'

const Word = ({ children, progress, range }) => {
  const opacity = useTransform(progress, range, [0.15, 1])
  return (
    <span className="relative inline-block mr-[0.28em]">
      <motion.span style={{ opacity }}>{children}</motion.span>
    </span>
  )
}

/** Paragraph whose words light up one by one as you scroll past it. */
const ScrollWords = ({ text, className = '' }) => {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.55'] })
  const words = text.split(' ')
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => {
        const start = i / words.length
        const end = start + 1 / words.length
        return (
          <Word key={i} progress={scrollYProgress} range={[start, end]}>
            {w}
          </Word>
        )
      })}
    </p>
  )
}

export default ScrollWords
