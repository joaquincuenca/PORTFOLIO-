import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react'
import Reveal from '../motion/Reveal'
import { EASE } from '../motion/ease'
import MaskLines from '../motion/MaskLines'
import { projectsData } from '../../data/projectsData'

const Projects = () => {
  const [activeProject, setActiveProject] = useState(null)
  const [activeScreenshot, setActiveScreenshot] = useState(0)
  const [hovered, setHovered] = useState(null)
  const px = useSpring(useMotionValue(0), { stiffness: 220, damping: 26 })
  const py = useSpring(useMotionValue(0), { stiffness: 220, damping: 26 })

  useEffect(() => {
    if (!activeProject) return undefined
    const onKey = (e) => e.key === 'Escape' && setActiveProject(null)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [activeProject])

  const openCaseStudy = (project) => {
    setActiveProject(project)
    setActiveScreenshot(0)
  }

  return (
    <section
      id="projects"
      className="border-b border-white/10"
      onMouseMove={(e) => {
        px.set(e.clientX)
        py.set(e.clientY)
      }}
    >
      <div className="px-6 md:px-12 pt-24 pb-14 border-b border-white/10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <Reveal className="flex items-center gap-3 mb-5">
            <div className="w-8 h-px bg-gold" />
            <span className="text-gold font-mono text-xs tracking-[0.2em]">SELECTED WORK</span>
          </Reveal>
          <MaskLines
            className="font-display text-[clamp(52px,8vw,120px)] leading-[0.92]"
            lines={['MY', { text: 'PROJECTS', className: 'text-outline' }]}
          />
        </div>
        <Reveal delay={0.2}>
          <span className="font-display text-7xl md:text-8xl text-gold/30 leading-none">
            {String(projectsData.length).padStart(2, '0')}
          </span>
        </Reveal>
      </div>

      <div>
        {projectsData.map((project, i) => (
          <motion.article
            key={project.id}
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.8, delay: (i % 2) * 0.05, ease: EASE }}
            className="group relative overflow-hidden border-b border-white/10 last:border-b-0"
            onMouseEnter={() => setHovered(project)}
            onMouseLeave={() => setHovered(null)}
          >
            {/* Hover fill that rises from the bottom */}
            <span className="absolute inset-0 bg-bg2 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]" />
            {/* Gold edge that draws across the top */}
            <span className="absolute top-0 left-0 h-px w-full bg-gold origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" />

            <div className="relative grid grid-cols-1 md:grid-cols-[80px_1fr_1fr_auto] items-start p-6 md:p-10 gap-6 md:gap-8">
              <span className="font-mono text-[11px] text-grey tracking-[0.1em] pt-2 group-hover:text-gold transition-colors">
                {project.id}
              </span>

              <div className="md:group-hover:translate-x-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
                <h3 className="font-display text-[clamp(28px,3.4vw,48px)] tracking-[0.01em] leading-none group-hover:text-gold transition-colors duration-300">
                  {project.name}
                </h3>
                <div className="font-mono text-[10px] text-grey tracking-[0.12em] uppercase mt-2">{project.subtitle}</div>
                {project.status && (
                  <span className="inline-block mt-3 text-[9px] tracking-[0.15em] uppercase text-green-400 border border-green-400/30 bg-green-400/5 rounded-full px-2.5 py-1">
                    ● {project.status}
                  </span>
                )}
              </div>

              <div className="text-[12.5px] text-grey leading-relaxed pt-1">
                <div className="font-mono text-[11px] leading-relaxed">
                  <span className="text-green-400">1</span> <span className="text-gold">export</span> {project.name.split(' ')[0]} <br />
                  <span className="text-green-400">2</span>{' '}
                  <span className="text-blue-400">from</span> <span>"{project.source || 'Project'}"</span> <br />
                  <span className="text-green-400">3</span> {project.description}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 md:flex-col md:items-end">
                {project.tags.map((tag) => (
                  <span key={tag} className="text-[10px] tracking-[0.1em] uppercase text-gold bg-gold/10 border border-gold/20 px-2.5 py-1 rounded whitespace-nowrap">
                    {tag}
                  </span>
                ))}
                <div className="flex flex-wrap gap-2 md:flex-col md:items-end md:mt-2">
                  {project.live && (
                    <a
                      href={project.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] tracking-[0.12em] uppercase font-semibold text-black bg-gold hover:bg-white px-3 py-2 rounded transition-colors whitespace-nowrap"
                    >
                      Live demo ↗
                    </a>
                  )}
                  {project.screenshots && (
                    <button
                      type="button"
                      onClick={() => openCaseStudy(project)}
                      className="text-[10px] tracking-[0.12em] uppercase font-semibold text-gold border border-gold/50 hover:bg-gold hover:text-black px-3 py-2 rounded transition-colors whitespace-nowrap"
                    >
                      View case study ↗
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      {/* Preview card that trails the cursor while hovering a project (desktop only) */}
      <AnimatePresence>
        {hovered?.screenshots?.[0]?.image && !activeProject && (
          <motion.div
            key={hovered.id}
            aria-hidden
            className="hidden lg:block fixed top-0 left-0 z-[60] pointer-events-none w-[340px] aspect-video rounded-xl overflow-hidden border border-gold/50 bg-black shadow-[0_30px_80px_rgba(0,0,0,0.45)]"
            style={{ x: px, y: py, marginLeft: 36, marginTop: -110 }}
            initial={{ opacity: 0, scale: 0.6, rotate: -6 }}
            animate={{ opacity: 1, scale: 1, rotate: -2 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <img src={hovered.screenshots[0].image} alt="" className="w-full h-full object-cover" />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeProject && (
          <motion.div
            className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onMouseDown={(e) => e.target === e.currentTarget && setActiveProject(null)}
            role="presentation"
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="case-study-title"
              data-lenis-prevent
              className="w-full max-w-6xl max-h-[94vh] overflow-y-auto bg-[#111318] text-[#edecf0] border border-white/15 rounded-2xl shadow-2xl"
              initial={{ opacity: 0, y: 60, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.97 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-[#111318]/95 backdrop-blur border-b border-white/10">
                <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#f0b429]">Project case study</div>
                <button
                  type="button"
                  onClick={() => setActiveProject(null)}
                  className="w-9 h-9 rounded-full border border-white/20 hover:bg-white/10 hover:rotate-90 transition-all duration-300 text-xl"
                  aria-label="Close case study"
                >
                  ×
                </button>
              </div>

              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                  <div>
                    <h3 id="case-study-title" className="font-display text-3xl sm:text-5xl">{activeProject.name}</h3>
                    <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#7a7a8e] mt-2">{activeProject.subtitle}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeProject.tags.map((tag) => (
                      <span key={tag} className="text-[9px] tracking-wider uppercase text-[#f0b429] border border-[#f0b429]/25 bg-[#f0b429]/10 rounded px-2.5 py-1">{tag}</span>
                    ))}
                  </div>
                </div>

                <p className="text-sm leading-7 text-gray-300 mb-8 max-w-4xl">{activeProject.description}</p>

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(250px,0.8fr)] gap-7">
                  <div>
                    <div className="rounded-xl overflow-hidden border border-white/10 bg-black">
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={activeScreenshot}
                          src={activeProject.screenshots[activeScreenshot].image}
                          alt={activeProject.screenshots[activeScreenshot].title}
                          className="block w-full h-auto object-contain"
                          initial={{ opacity: 0, scale: 1.02 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.3 }}
                        />
                      </AnimatePresence>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {activeProject.screenshots.map((shot, index) => (
                        <button
                          key={shot.image}
                          type="button"
                          onClick={() => setActiveScreenshot(index)}
                          aria-pressed={activeScreenshot === index}
                          className={`text-[10px] uppercase tracking-wider rounded-lg border px-3 py-2 transition-colors ${
                            activeScreenshot === index
                              ? 'border-[#f0b429] text-[#f0b429] bg-[#f0b429]/10'
                              : 'border-white/15 text-gray-400 hover:text-white hover:border-white/40'
                          }`}
                        >
                          {shot.title}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-gray-400 mt-3 leading-relaxed">{activeProject.screenshots[activeScreenshot].description}</p>
                  </div>

                  <aside>
                    <h4 className="font-display text-2xl mb-4">System features</h4>
                    <div className="space-y-4">
                      {activeProject.features.map((feature, index) => (
                        <motion.div
                          key={feature.title}
                          className="border-l border-[#f0b429]/50 pl-4"
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 + index * 0.08, duration: 0.5, ease: EASE }}
                        >
                          <div className="font-mono text-[9px] text-[#f0b429] mb-1">0{index + 1}</div>
                          <h5 className="text-sm font-semibold">{feature.title}</h5>
                          <p className="text-xs leading-6 text-gray-400 mt-1">{feature.description}</p>
                        </motion.div>
                      ))}
                    </div>
                    <div className="mt-6 p-4 rounded-xl border border-emerald-400/20 bg-emerald-400/5">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 mb-2">Privacy notice</div>
                      <p className="text-xs leading-6 text-gray-300">
                        Screenshots are sanitized for portfolio viewing. Names, contact details, addresses, and individual records are hidden. Only interface layouts, aggregate summaries, and system features are presented.
                      </p>
                    </div>
                  </aside>
                </div>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default Projects