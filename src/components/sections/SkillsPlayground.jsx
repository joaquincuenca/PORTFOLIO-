import React, { useCallback, useEffect, useRef } from 'react'
import Matter from 'matter-js'
import { motion, useReducedMotion } from 'motion/react'
import Reveal from '../motion/Reveal'
import MaskLines from '../motion/MaskLines'
import { EASE } from '../motion/ease'
import { skillsData } from '../../data/skillsData'
import { audio } from '../../audio/AudioEngine'

const { Engine, Bodies, Body, Composite, Constraint, Events, Vector } = Matter

const items = Object.entries(skillsData).flatMap(([group, list]) => list.map((name) => ({ name, group })))

const STYLES = {
  frontend: 'bg-gold text-black border-gold',
  backend: 'bg-bg3 text-white border-gold/60',
  other: 'bg-bg2 text-white border-white/30',
}
const pillClass = (group) =>
  `select-none whitespace-nowrap text-[12.5px] md:text-sm font-semibold px-4 md:px-5 py-2 md:py-2.5 rounded-full border ${STYLES[group]}`

/**
 * Pablo-the-Flamingo-style playfulness: the skill tags are real rigid bodies (Matter.js).
 * Drag them, throw them, shake the box. With sound on, collisions play soft pentatonic pings.
 */
const SkillsPlayground = () => {
  const reduce = useReducedMotion()
  const wrapRef = useRef(null)
  const pillRefs = useRef([])
  const apiRef = useRef({ shake: () => {}, grab: () => {}, move: () => {}, release: () => {} })

  useEffect(() => {
    if (reduce) return undefined
    const wrap = wrapRef.current
    const els = pillRefs.current
    let w = wrap.clientWidth
    let h = wrap.clientHeight

    const engine = Engine.create({ gravity: { x: 0, y: 1.15 } })
    const T = 240
    const wallOpts = { isStatic: true, friction: 0.3, restitution: 0.3 }
    const floor = Bodies.rectangle(w / 2, h + T / 2, 6000, T, wallOpts)
    const left = Bodies.rectangle(-T / 2, h / 2 - 2000, T, h + 4000, wallOpts)
    const right = Bodies.rectangle(w + T / 2, h / 2 - 2000, T, h + 4000, wallOpts)
    Composite.add(engine.world, [floor, left, right])

    const bodies = els.map((el, i) => {
      const bw = el.offsetWidth
      const bh = el.offsetHeight
      const body = Bodies.rectangle(w * (0.12 + Math.random() * 0.76), -60 - i * 46, bw, bh, {
        chamfer: { radius: bh / 2.2 },
        restitution: 0.42,
        friction: 0.25,
        frictionAir: 0.012,
        density: 0.002,
        angle: (Math.random() - 0.5) * 1.2,
      })
      body.plugin = { index: i, w: bw, h: bh }
      return body
    })
    Composite.add(engine.world, bodies)

    // collision pings (only audible when sound is on)
    Events.on(engine, 'collisionStart', (ev) => {
      for (const pair of ev.pairs) {
        const speed = Vector.magnitude(Vector.sub(pair.bodyA.velocity, pair.bodyB.velocity))
        if (speed > 2.6) {
          const idx = pair.bodyA.plugin?.index ?? pair.bodyB.plugin?.index ?? 0
          audio.blip(speed / 14, idx)
        }
      }
    })

    // --- dragging via spring constraint
    let drag = null
    const toLocal = (e) => {
      const r = wrap.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    apiRef.current.grab = (i, e) => {
      const body = bodies[i]
      const pt = toLocal(e)
      const offset = Vector.rotate(Vector.sub(pt, body.position), -body.angle)
      drag = Constraint.create({ pointA: pt, bodyB: body, pointB: offset, stiffness: 0.14, damping: 0.1, length: 0 })
      Composite.add(engine.world, drag)
      audio.blip(0.4, i)
    }
    apiRef.current.move = (e) => {
      if (drag) drag.pointA = toLocal(e)
    }
    apiRef.current.release = () => {
      if (drag) Composite.remove(engine.world, drag)
      drag = null
    }
    apiRef.current.shake = () => {
      bodies.forEach((b) => {
        Body.setVelocity(b, { x: (Math.random() - 0.5) * 16, y: -(9 + Math.random() * 10) })
        Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.4)
      })
      audio.blip(1, 3)
    }

    // --- loop (only while visible)
    let raf = 0
    let visible = false
    const render = () => {
      Engine.update(engine, 1000 / 60)
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i]
        const { w: bw, h: bh } = b.plugin
        els[i].style.transform = `translate3d(${b.position.x - bw / 2}px, ${b.position.y - bh / 2}px, 0) rotate(${b.angle}rad)`
      }
      raf = requestAnimationFrame(render)
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !visible) {
          visible = true
          raf = requestAnimationFrame(render)
        } else if (!entry.isIntersecting && visible) {
          visible = false
          cancelAnimationFrame(raf)
        }
      },
      { threshold: 0.15 }
    )
    io.observe(wrap)

    const ro = new ResizeObserver(() => {
      w = wrap.clientWidth
      h = wrap.clientHeight
      Body.setPosition(floor, { x: w / 2, y: h + T / 2 })
      Body.setPosition(right, { x: w + T / 2, y: h / 2 - 2000 })
    })
    ro.observe(wrap)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      Events.off(engine)
      Composite.clear(engine.world, false)
      Engine.clear(engine)
    }
  }, [reduce])

  const onDown = useCallback((i, e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    apiRef.current.grab(i, e)
  }, [])

  return (
    <section id="playground" className="py-24 md:py-32 px-6 md:px-12 border-b border-white/10 relative">
      <div className="max-w-7xl mx-auto">
        <Reveal className="flex items-center gap-3 mb-8">
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE }}
            className="w-8 h-px bg-gold origin-left"
          />
          <span className="text-gold font-mono text-xs tracking-[0.2em]">PLAYGROUND</span>
        </Reveal>

        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
          <MaskLines
            className="font-display text-[clamp(44px,7vw,104px)] leading-[0.95]"
            lines={['Throw my stack', { text: 'around', className: 'text-gold' }]}
          />
          <Reveal delay={0.2} className="max-w-sm">
            <p className="text-grey text-sm leading-relaxed mb-4">
              Every tag is a physical object. Drag them, fling them, or shake the box
              {reduce ? '.' : ' — turn the sound on and they ping when they collide.'}
            </p>
            {!reduce && (
              <button
                type="button"
                onClick={() => apiRef.current.shake()}
                className="font-mono text-[11px] tracking-[0.2em] uppercase text-gold border border-gold/40 hover:bg-gold hover:text-black px-4 py-2.5 rounded-md transition-colors duration-300"
              >
                Shake it ↯
              </button>
            )}
          </Reveal>
        </div>

        <div
          ref={wrapRef}
          data-no-burst
          className={`relative rounded-2xl border border-white/10 bg-bg2/50 backdrop-blur-sm overflow-hidden ${
            reduce ? 'p-6 flex flex-wrap gap-3' : 'h-[400px] md:h-[480px]'
          }`}
          style={reduce ? undefined : { touchAction: 'pan-y' }}
        >
          {items.map((it, i) => (
            <span
              key={it.name}
              ref={(el) => {
                pillRefs.current[i] = el
              }}
              data-cursor
              data-cursor-label={reduce ? undefined : 'DRAG'}
              onPointerDown={reduce ? undefined : (e) => onDown(i, e)}
              onPointerMove={reduce ? undefined : (e) => apiRef.current.move(e)}
              onPointerUp={reduce ? undefined : () => apiRef.current.release()}
              onPointerCancel={reduce ? undefined : () => apiRef.current.release()}
              className={`${pillClass(it.group)} ${reduce ? 'inline-block' : 'absolute left-0 top-0 will-change-transform touch-none cursor-grab active:cursor-grabbing'}`}
              style={reduce ? undefined : { transform: 'translate3d(-9999px,-9999px,0)' }}
            >
              {it.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

export default SkillsPlayground
