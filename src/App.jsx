import React, { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import Lenis from 'lenis'
import { ThemeProvider } from './context/ThemeContext'
import Preloader from './components/layout/Preloader'
import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import Cursor from './components/layout/Cursor'
import Hero from './components/sections/Hero'
import About from './components/sections/About'
import Services from './components/sections/Services'
import Projects from './components/sections/Projects'
import Contact from './components/sections/Contact'
import SkillsPlayground from './components/sections/SkillsPlayground'
import SpaceCanvas from './components/three/SpaceCanvas'
import SoundToggle from './components/ui/SoundToggle'
import MarqueeStrip from './components/common/MarqueeStrip'
import ScrollIndicator from './components/common/ScrollIndicator'
import ThemeToggle from './components/ui/ThemeToggle'

function App() {
  // Show the intro once per browser session
  const [loading, setLoading] = useState(() => !sessionStorage.getItem('intro-seen'))
  const finishLoading = useCallback(() => {
    sessionStorage.setItem('intro-seen', '1')
    setLoading(false)
  }, [])

  // Smooth (inertia) scrolling + smooth anchor links
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: !reduce })
    let raf
    const loop = (t) => {
      lenis.raf(t)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const onClick = (e) => {
      const a = e.target.closest?.('a[href^="#"]')
      if (!a) return
      const href = a.getAttribute('href')
      const target = href === '#' ? 0 : document.querySelector(href)
      if (target === null) return
      e.preventDefault()
      lenis.scrollTo(target, { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) })
    }
    document.addEventListener('click', onClick)

    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('click', onClick)
      lenis.destroy()
    }
  }, [])

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <AnimatePresence>{loading && <Preloader key="preloader" onDone={finishLoading} />}</AnimatePresence>

        {/* WebGPU Earth + compute particles, fixed behind everything */}
        <SpaceCanvas />

        <div className="grain">
          <ThemeToggle />
          <SoundToggle visible={!loading} />
          <ScrollIndicator />
          <Cursor />
          <Navbar ready={!loading} />
          <main className="relative z-10">
            <Hero ready={!loading} />
            <MarqueeStrip />
            <About />
            <SkillsPlayground />
            <Services />
            <Projects />
            <Contact />
          </main>
          <Footer />
        </div>
      </MotionConfig>
    </ThemeProvider>
  )
}

export default App
