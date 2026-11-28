import React, { useRef } from 'react'

/** Card with a glow + border highlight that tracks the mouse (see .spotlight in CSS). */
const SpotlightCard = ({ children, className = '', ...props }) => {
  const ref = useRef(null)
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`)
    ref.current.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <div ref={ref} onMouseMove={onMove} className={`spotlight ${className}`} {...props}>
      {children}
    </div>
  )
}

export default SpotlightCard
