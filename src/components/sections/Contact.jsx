import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import Reveal from '../motion/Reveal'
import MaskLines from '../motion/MaskLines'
import Magnetic from '../motion/Magnetic'
import { EASE } from '../motion/ease'

const EMAIL = 'jcuenca633@gmail.com'

const fieldBase =
  'w-full rounded-xl bg-[#17123a] text-[#f2f0ff] placeholder:text-[#8b85b8] px-6 py-5 text-base outline-none border border-transparent focus:border-[#f0b429]/70 focus:bg-[#1c1646] transition-colors duration-300'

const Contact = () => {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const [webglOk, setWebglOk] = useState(true)
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [sent, setSent] = useState(false)

  // Boot the scene only when the section is near the viewport (the hero already runs one)
  useEffect(() => {
    let dispose = () => {}
    let cancelled = false
    let started = false
    const start = () => {
      if (started) return
      started = true
      import('../../three/earthScene')
        .then(({ createEarthScene }) =>
          createEarthScene({ canvas: canvasRef.current, section: sectionRef.current, stage: stageRef.current })
        )
        .then((d) => {
          if (cancelled) d?.()
          else dispose = d
        })
        .catch((err) => {
          console.warn('3D contact scene failed:', err)
          if (!cancelled) setWebglOk(false)
        })
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && start(), { rootMargin: '700px 0px' })
    io.observe(sectionRef.current)
    return () => {
      cancelled = true
      io.disconnect()
      dispose()
    }
  }, [])

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const onSubmit = (e) => {
    e.preventDefault()
    const subject = `Portfolio message from ${form.name || 'a visitor'}`
    const body = `${form.message}\n\n— ${form.name} (${form.email})`
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setSent(true)
    setTimeout(() => setSent(false), 4000)
  }

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="relative overflow-hidden border-b border-white/10 bg-[#05061a] text-[#f2f0ff] py-24 md:py-32"
    >
      {/* nebula glow behind the planet */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 50% 60% at 75% 50%, rgba(80,70,200,0.22), transparent 70%), radial-gradient(ellipse 40% 40% at 15% 90%, rgba(240,180,41,0.06), transparent 70%)',
        }}
      />
      {webglOk && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden />}

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 grid md:grid-cols-2 gap-10 md:gap-6 items-center">
        {/* Form card */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 1, ease: EASE }}
          className="order-2 md:order-1 rounded-3xl bg-[#0f0b24]/85 backdrop-blur-md border border-white/5 p-7 sm:p-10 md:p-12"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-px bg-[#f0b429]" />
            <span className="text-[#f0b429] font-mono text-xs tracking-[0.2em]">GET IN TOUCH</span>
          </div>
          <MaskLines
            className="font-display text-[clamp(56px,7vw,104px)] leading-[0.92] mb-10"
            lines={[{ text: 'CONTACT', className: 'text-shine' }]}
          />

          <form onSubmit={onSubmit} className="space-y-6">
            <label className="block">
              <span className="block mb-3 font-semibold">Your Name</span>
              <input required value={form.name} onChange={update('name')} placeholder="Name?" className={fieldBase} />
            </label>
            <label className="block">
              <span className="block mb-3 font-semibold">Your Email</span>
              <input required type="email" value={form.email} onChange={update('email')} placeholder="E-mail Address?" className={fieldBase} />
            </label>
            <label className="block">
              <span className="block mb-3 font-semibold">Your Message</span>
              <textarea required rows={6} value={form.message} onChange={update('message')} placeholder="Comment?" className={`${fieldBase} resize-y`} />
            </label>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Magnetic>
                <button
                  type="submit"
                  className="group relative overflow-hidden rounded-xl bg-[#f0b429] text-black font-bold tracking-[0.1em] uppercase text-xs px-9 py-4"
                >
                  <span className="absolute inset-0 bg-white translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" />
                  <span className="relative z-10">{sent ? 'Opening mail…' : 'Send →'}</span>
                </button>
              </Magnetic>
              <span className="text-xs text-[#8b85b8]">Opens your email app with the message ready to send.</span>
            </div>
          </form>

          <div className="mt-10 pt-6 border-t border-white/10 grid sm:grid-cols-2 gap-5 text-sm">
            <div>
              <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8b85b8] mb-1">Direct</div>
              <a href={`mailto:${EMAIL}`} className="link-line font-semibold hover:text-[#f0b429] transition-colors">{EMAIL}</a>
            </div>
            <div>
              <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8b85b8] mb-1">GitHub</div>
              <a href="https://github.com/joaquincuenca" target="_blank" rel="noopener noreferrer" className="link-line font-semibold hover:text-[#f0b429] transition-colors">
                github.com/joaquincuenca
              </a>
            </div>
            <div>
              <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8b85b8] mb-1">Location</div>
              <span className="font-semibold">Philippines</span>
            </div>
            <div>
              <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#8b85b8] mb-1">Availability</div>
              <span className="font-semibold text-green-400">● Open to opportunities</span>
            </div>
          </div>
        </motion.div>

        {/* Stage: the planet is fitted into this box */}
        <Reveal className="order-1 md:order-2" y={0}>
          <div ref={stageRef} className="w-full aspect-square md:aspect-auto md:h-[min(78vh,720px)] max-h-[560px] md:max-h-none" />
        </Reveal>
      </div>
    </section>
  )
}

export default Contact