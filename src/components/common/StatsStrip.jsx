import React, { useRef } from 'react'
import useCountUp from '../../hooks/useCountUp'
import useScrollReveal from '../../hooks/useScrollReveal'

const Stat = ({ value, label, last }) => (
  <div
    className={`group p-4 sm:p-6 md:p-7 bg-bg2 hover:bg-bg3 transition-colors duration-300 ${last ? '' : 'sm:border-r border-white/10'}`}
  >
    <span className="font-display text-3xl sm:text-4xl md:text-5xl text-gold block leading-none mb-1 group-hover:translate-x-1 transition-transform duration-300">
      {value}+
    </span>
    <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.12em] text-grey">{label}</span>
  </div>
)

const StatsStrip = () => {
  const ref = useRef(null)
  const isVisible = useScrollReveal(ref, 0.4)

  const years = useCountUp(isVisible ? 5 : 0)
  const projects = useCountUp(isVisible ? 10 : 0)
  const experience = useCountUp(isVisible ? 2 : 0)
  const clients = useCountUp(isVisible ? 12 : 0)

  return (
    <div ref={ref} className="grid grid-cols-2 sm:grid-cols-4 gap-px sm:gap-0 border border-white/10 rounded-lg overflow-hidden bg-white/10">
      <Stat value={years} label="Years Coding" />
      <Stat value={projects} label="Completed Projects" />
      <Stat value={experience} label="Work Experience" />
      <Stat value={clients} label="Satisfied Clients" last />
    </div>
  )
}

export default StatsStrip
