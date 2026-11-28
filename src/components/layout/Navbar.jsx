import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'motion/react'
import Magnetic from '../motion/Magnetic'

const DARK = {
  '--color-bg': '#080809',
  '--color-white': '#edecf0',
  '--color-grey': '#8a8aa0',
}

const links = [
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'projects', label: 'Works' },
  { id: 'contact', label: 'Contact' },
]

const Navbar = ({ ready = true }) => {
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)
  const { scrollY } = useScroll()

  // Hide on scroll down, show on scroll up
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setScrolled(y > 40)
    setHidden(y > prev && y > 400 && !open)
  })

  // Highlight the link of the section in view
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    )
    links.forEach(({ id }) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <>
      <motion.nav
        initial={{ y: -90, opacity: 0 }}
        animate={ready ? { y: hidden ? -90 : 0, opacity: 1 } : {}}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={scrolled ? undefined : DARK}
        className={`fixed top-0 left-0 right-0 z-[100] flex items-center justify-between px-6 md:px-12 py-4 transition-[background-color,border-color,backdrop-filter] duration-300 ${
          scrolled ? 'bg-bg/80 backdrop-blur-md border-b border-white/10' : 'border-b border-transparent'
        }`}
      >
        <a href="#hero" className="font-display text-2xl tracking-wide text-white no-underline relative z-[110]" onClick={() => setOpen(false)}>
          JOAQUIN<span className="text-gold">.</span>
        </a>

        <ul className="hidden md:flex gap-9 list-none">
          {links.map((l) => (
            <li key={l.id}>
              <a
                href={`#${l.id}`}
                className={`link-line text-[11px] tracking-[0.18em] uppercase font-semibold transition-colors duration-300 ${
                  active === l.id ? 'text-gold active' : 'text-grey hover:text-white'
                }`}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-4 relative z-[110]">
          <Magnetic strength={0.3} className="hidden md:inline-block">
            <a
              href="/cuencacv.pdf"
              className="text-[11px] tracking-[0.12em] uppercase font-bold text-black bg-gold py-2.5 px-5 rounded-md hover:bg-white transition-colors duration-300 inline-block"
            >
              Download CV
            </a>
          </Magnetic>

          <button
            type="button"
            className="md:hidden w-10 h-10 flex flex-col items-center justify-center gap-1.5"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            <motion.span animate={open ? { rotate: 45, y: 4 } : { rotate: 0, y: 0 }} className="block w-6 h-0.5 bg-white" />
            <motion.span animate={open ? { rotate: -45, y: -4 } : { rotate: 0, y: 0 }} className="block w-6 h-0.5 bg-white" />
          </button>
        </div>
      </motion.nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[105] bg-bg flex flex-col justify-center px-8 md:hidden"
            initial={{ clipPath: 'circle(0% at calc(100% - 44px) 36px)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 44px) 36px)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 44px) 36px)' }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          >
            <ul className="list-none space-y-2">
              {links.map((l, i) => (
                <li key={l.id} className="overflow-hidden">
                  <motion.a
                    href={`#${l.id}`}
                    onClick={() => setOpen(false)}
                    className="block font-display text-7xl text-white no-underline hover:text-gold transition-colors"
                    initial={{ y: '110%' }}
                    animate={{ y: 0, transition: { delay: 0.25 + i * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] } }}
                    exit={{ y: '110%', transition: { duration: 0.3 } }}
                  >
                    {l.label}
                  </motion.a>
                </li>
              ))}
            </ul>
            <a href="/cuencacv.pdf" className="mt-10 self-start text-[11px] tracking-[0.12em] uppercase font-bold text-black bg-gold py-3 px-6 rounded-md">
              Download CV
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export default Navbar