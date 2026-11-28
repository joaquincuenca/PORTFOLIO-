import React, { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { audio } from '../../audio/AudioEngine'

/**
 * Fixed, full-viewport WebGPU canvas behind the whole page.
 * The scene (Earth + compute particles) lives in src/three/createScene.js and is code-split.
 */
const SpaceCanvas = () => {
  const hostRef = useRef(null)
  const controllerRef = useRef(null)
  const { isDark } = useTheme()
  const isLightRef = useRef(!isDark)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    isLightRef.current = !isDark
    controllerRef.current?.setTheme(!isDark)
  }, [isDark])

  useEffect(() => {
    const host = hostRef.current
    let cancelled = false
    let controller = null

    // React StrictMode mounts twice in dev: give every run its own <canvas>.
    const canvas = document.createElement('canvas')
    canvas.className = 'absolute inset-0 w-full h-full'
    host.appendChild(canvas)

    ;(async () => {
      try {
        const { createScene } = await import('../../three/createScene')
        const c = await createScene(canvas, {
          isLight: isLightRef.current,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          getBeat: () => audio.getLevel(),
          onBurst: () => audio.blip(0.9, Math.random() * 10),
        })
        if (cancelled) {
          c.dispose()
          return
        }
        controller = c
        controllerRef.current = c
        c.setTheme(isLightRef.current)
        setReady(true)
        if (import.meta.env.DEV) console.info(`[3D] mode: ${c.mode}`)
      } catch (err) {
        // No WebGPU and no WebGL2 → the page simply keeps its CSS background.
        console.warn('[3D] disabled:', err)
      }
    })()

    return () => {
      cancelled = true
      controller?.dispose()
      controllerRef.current = null
      canvas.remove()
    }
  }, [])

  return (
    <div
      ref={hostRef}
      aria-hidden
      className={`fixed inset-0 z-0 pointer-events-none transition-opacity duration-[1600ms] ease-out ${ready ? 'opacity-100' : 'opacity-0'}`}
    />
  )
}

export default SpaceCanvas
