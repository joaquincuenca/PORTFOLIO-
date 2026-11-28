import React from 'react'

/** Buttons with a fill-sweep hover. variants: gold | ghost | outline */
const Button = ({ children, href, variant = 'gold', className = '', ...props }) => {
  const base =
    'group relative inline-flex items-center justify-center overflow-hidden text-[11px] sm:text-[11.5px] font-semibold tracking-[0.1em] uppercase py-3 sm:py-3.5 px-5 sm:px-8 rounded-md no-underline transition-colors duration-300'

  const variants = {
    gold: 'bg-gold text-black hover:shadow-[0_12px_32px_rgba(240,180,41,0.35)]',
    ghost: 'bg-transparent text-white border border-white/15 hover:border-gold hover:text-black',
    outline: 'border-2 border-gold text-gold hover:text-black',
  }
  const sweep = {
    gold: 'bg-white',
    ghost: 'bg-gold',
    outline: 'bg-gold',
  }

  const content = (
    <>
      <span
        aria-hidden
        className={`absolute inset-0 ${sweep[variant]} translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]`}
      />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  )

  const cls = `${base} ${variants[variant]} ${className}`
  if (href) {
    return (
      <a href={href} className={cls} {...props}>
        {content}
      </a>
    )
  }
  return (
    <button className={cls} {...props}>
      {content}
    </button>
  )
}

export default Button
