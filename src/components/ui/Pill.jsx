import React from 'react'

const Pill = ({ children }) => (
  <span className="inline-block text-[11.5px] font-semibold px-3.5 py-1.5 rounded-md bg-bg3 border border-white/10 text-white hover:bg-gold hover:border-gold hover:text-black hover:-translate-y-0.5 transition-all duration-300">
    {children}
  </span>
)

export default Pill
