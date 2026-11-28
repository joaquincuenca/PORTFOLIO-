/**
 * Portfolio 3D scene — built from three official three.js WebGPU examples:
 *
 *  1. webgpu_tsl_earth                       → textured Earth, day/night terminator, fresnel atmosphere
 *  2. webgpu_tsl_compute_attractors_particles → GPU-computed particles orbiting gravity attractors
 *  3. webgpu_compute_particles               → pointer interaction (stir) + click "hit" impulse
 *
 * Everything heavy (three.js itself) is loaded with dynamic import() so it never blocks first paint.
 * Falls back gracefully: WebGPU → WebGL2 (Earth + static star disk, no compute) → nothing.
 */

// A pin on the globe. Camarines Norte, Philippines — change these to move it.
const PIN = { lat: 14.1, lon: 122.9 }

const EARTH_LOCAL_RADIUS = 0.62 // globe radius inside the swarm's local space (attractors sit ~1 unit out)
const BASE_TILT = 0.38 // tilts the north pole toward the camera

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/** Direction on a unit sphere for lat/lon, matching three's SphereGeometry + an equirectangular texture. */
const latLonToDir = (THREE, lat, lon) => {
  const la = THREE.MathUtils.degToRad(lat)
  const lo = THREE.MathUtils.degToRad(lon)
  return new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo))
}

export async function createScene(canvas, { isLight = false, reducedMotion = false, getBeat = () => 0, onBurst } = {}) {
  const THREE = await import('three/webgpu')
  const TSL = await import('three/tsl')
  const {
    Fn, If, Loop, PI, uniform, uniformArray, instancedArray, instanceIndex, hash, uint, float, vec3, vec4,
    mix, mod, sin, cos, step, max, texture, uv, normalize, color, output, bumpMap, shapeCircle,
    positionWorld, cameraPosition, normalWorldGeometry,
  } = TSL

  const coarse = window.matchMedia('(pointer: coarse)').matches
  const smallScreen = window.innerWidth < 800

  // ------------------------------------------------------------------ renderer
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setClearColor(0x000000, 0)
  await renderer.init()

  const hasCompute = renderer.backend?.isWebGPUBackend === true

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(25, window.innerWidth / window.innerHeight, 0.1, 100)
  camera.position.set(0, 0, 10)

  const disposables = []
  const track = (obj) => {
    disposables.push(obj)
    return obj
  }

  // ------------------------------------------------------------------ Earth (webgpu_tsl_earth)
  const sun = new THREE.DirectionalLight('#ffffff', 2.4)
  sun.position.set(-3.2, 1.3, 3.4)
  scene.add(sun)

  const atmosphereDayColor = uniform(color('#4db2ff'))
  const atmosphereTwilightColor = uniform(color('#bc490b'))
  const atmoBoost = uniform(1)

  const res = coarse || smallScreen ? '2048' : '4096'
  const base = `${import.meta.env.BASE_URL}textures/`
  const loader = new THREE.TextureLoader()
  const loadTex = (name, srgb) => {
    const t = track(loader.load(`${base}${name}_${res}.jpg`))
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  const dayTexture = loadTex('earth_day', true)
  const nightTexture = loadTex('earth_night', true)
  const bumpRoughnessCloudsTexture = loadTex('earth_bump_roughness_clouds', false)

  const viewDirection = positionWorld.sub(cameraPosition).normalize()
  const fresnel = viewDirection.dot(normalWorldGeometry).abs().oneMinus().toVar()
  const sunOrientation = normalWorldGeometry.dot(normalize(sun.position)).toVar()
  const atmosphereColor = mix(atmosphereTwilightColor, atmosphereDayColor, sunOrientation.smoothstep(-0.25, 0.75))

  const globeMaterial = track(new THREE.MeshStandardNodeMaterial())
  const cloudsStrength = texture(bumpRoughnessCloudsTexture, uv()).b.smoothstep(0.2, 1)
  globeMaterial.colorNode = mix(texture(dayTexture), vec3(1), cloudsStrength.mul(2))
  const roughness = max(texture(bumpRoughnessCloudsTexture).g, step(0.01, cloudsStrength))
  globeMaterial.roughnessNode = roughness.remap(0, 1, 0.25, 0.35)

  const dayStrength = sunOrientation.smoothstep(-0.25, 0.5)
  const atmosphereMix = sunOrientation.smoothstep(-0.5, 1).mul(fresnel.pow(2)).clamp(0, 1)
  let finalOutput = mix(texture(nightTexture).rgb, output.rgb, dayStrength)
  finalOutput = mix(finalOutput, atmosphereColor, atmosphereMix)
  globeMaterial.outputNode = vec4(finalOutput, output.a)
  globeMaterial.normalNode = bumpMap(max(texture(bumpRoughnessCloudsTexture).r, cloudsStrength))

  const sphereGeometry = track(new THREE.SphereGeometry(1, 64, 64))
  const globe = new THREE.Mesh(sphereGeometry, globeMaterial)

  const atmosphereMaterial = track(new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, transparent: true }))
  const atmosphereAlpha = fresnel.remap(0.73, 1, 1, 0).pow(3).mul(sunOrientation.smoothstep(-0.5, 1)).mul(atmoBoost)
  atmosphereMaterial.outputNode = vec4(atmosphereColor, atmosphereAlpha)
  const atmosphere = new THREE.Mesh(sphereGeometry, atmosphereMaterial)
  atmosphere.scale.setScalar(1.045)

  // location pin + two expanding pulse rings
  const pinDir = latLonToDir(THREE, PIN.lat, PIN.lon)
  const pinGroup = new THREE.Group()
  pinGroup.position.copy(pinDir)
  pinGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pinDir)
  const pinMaterial = track(new THREE.MeshBasicNodeMaterial({ color: '#ffd166' }))
  const pinDot = new THREE.Mesh(track(new THREE.SphereGeometry(0.014, 16, 16)), pinMaterial)
  pinGroup.add(pinDot)
  const ringGeometry = track(new THREE.RingGeometry(0.018, 0.024, 48))
  const rings = [0, 1].map(() => {
    const m = track(new THREE.MeshBasicNodeMaterial({ color: '#f0b429', transparent: true, side: THREE.DoubleSide, depthWrite: false }))
    const ring = new THREE.Mesh(ringGeometry, m)
    pinGroup.add(ring)
    return ring
  })
  globe.add(pinGroup)

  const earth = new THREE.Group()
  earth.add(globe, atmosphere)
  scene.add(earth)

  // Rotate so the pin faces the camera (+Z) at rest.
  const faceYaw = -Math.PI / 2 - THREE.MathUtils.degToRad(PIN.lon)

  // ------------------------------------------------------------------ Particle swarm
  const swarm = new THREE.Group()
  swarm.rotation.set(1.0, 0, -0.32)
  scene.add(swarm)

  const particleCount = Math.pow(2, coarse || smallScreen ? 14 : 16)
  const colorA = uniform(color('#4db2ff'))
  const colorB = uniform(color('#ffc94d'))
  const opacityU = uniform(1)
  const beat = uniform(0)

  const pointerPos = uniform(new THREE.Vector3(999, 999, 999))
  const pointerForce = uniform(0)
  const pointerRadius = uniform(0.95)
  const burstPos = uniform(new THREE.Vector3(999, 999, 999))
  const burstForce = uniform(0)
  const burstRadius = uniform(2.4)

  const attractorBase = [new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, -0.5), new THREE.Vector3(0, 0.5, 1)]
  const attractorsPositions = uniformArray(attractorBase.map((v) => v.clone()))
  const attractorsRotationAxes = uniformArray([
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(1, 0, -0.5).normalize(),
  ])

  let particleMaterial = null
  let updateCompute = null
  let lite = null // WebGL2 fallback points

  const buildCompute = () => {
    const attractorsLength = uniform(attractorBase.length, 'uint')
    const attractorMass = uniform(1e7)
    const particleGlobalMass = uniform(1e4)
    const spinningStrength = uniform(2.75)
    const maxSpeed = uniform(8)
    const velocityDamping = uniform(0.1)
    const scale = uniform(0.0085)
    const boundHalfExtent = uniform(8)
    const gravityConstant = 6.67e-11

    const positionBuffer = instancedArray(particleCount, 'vec3')
    const velocityBuffer = instancedArray(particleCount, 'vec3')

    const sphericalToVec3 = Fn(([phi, theta]) => {
      const sinPhiRadius = sin(phi)
      return vec3(sinPhiRadius.mul(sin(theta)), cos(phi), sinPhiRadius.mul(cos(theta)))
    })

    const seed = () => hash(instanceIndex.add(uint(Math.random() * 0xffffff)))

    const init = Fn(() => {
      const position = positionBuffer.element(instanceIndex)
      const velocity = velocityBuffer.element(instanceIndex)
      position.assign(vec3(seed(), seed(), seed()).sub(0.5).mul(vec3(6, 0.25, 6)))
      const phi = seed().mul(PI).mul(2)
      const theta = seed().mul(PI)
      velocity.assign(sphericalToVec3(phi, theta).mul(0.05))
    })
    renderer.compute(init().compute(particleCount).setName('Swarm / Init'))

    const particleMassMultiplier = hash(instanceIndex.add(uint(Math.random() * 0xffffff))).remap(0.25, 1).toVar()
    const particleMass = particleMassMultiplier.mul(particleGlobalMass).toVar()

    const update = Fn(() => {
      const delta = float(1 / 60).toVar() // fixed step → deterministic, same as the official example
      const position = positionBuffer.element(instanceIndex)
      const velocity = velocityBuffer.element(instanceIndex)
      const force = vec3(0).toVar()

      // gravity + swirl around each attractor
      Loop(attractorsLength, ({ i }) => {
        const attractorPosition = attractorsPositions.element(i)
        const attractorRotationAxis = attractorsRotationAxes.element(i)
        const toAttractor = attractorPosition.sub(position)
        const distance = toAttractor.length()
        const direction = toAttractor.normalize()
        const gravityStrength = attractorMass.mul(particleMass).mul(gravityConstant).div(distance.pow(2)).toVar()
        force.addAssign(direction.mul(gravityStrength))
        const spinningForce = attractorRotationAxis.mul(gravityStrength).mul(spinningStrength)
        force.addAssign(spinningForce.cross(toAttractor))
      })

      // keep particles out of the planet so ribbons wrap around it
      const fromCenter = position.length().max(0.001)
      const penetration = float(EARTH_LOCAL_RADIUS + 0.04).sub(fromCenter).max(0)
      force.addAssign(position.div(fromCenter).mul(penetration).mul(160))

      // pointer "stir": soft repulsion following the cursor
      const toPointer = pointerPos.sub(position)
      const pointerDist = toPointer.length().max(0.001)
      const pointerFall = float(1).sub(pointerDist.div(pointerRadius)).max(0)
      force.addAssign(toPointer.div(pointerDist).mul(pointerFall.mul(pointerFall)).mul(pointerForce).negate())

      // click "burst": strong, decaying shockwave
      const toBurst = burstPos.sub(position)
      const burstDist = toBurst.length().max(0.001)
      const burstFall = float(1).sub(burstDist.div(burstRadius)).max(0)
      force.addAssign(toBurst.div(burstDist).mul(burstFall).mul(burstForce).negate())

      velocity.addAssign(force.mul(delta))
      If(velocity.length().greaterThan(maxSpeed), () => {
        velocity.assign(velocity.normalize().mul(maxSpeed))
      })
      velocity.mulAssign(velocityDamping.oneMinus())
      position.addAssign(velocity.mul(delta))

      // wrap inside a box
      const halfExtent = boundHalfExtent.div(2).toVar()
      position.assign(mod(position.add(halfExtent), boundHalfExtent).sub(halfExtent))
    })
    updateCompute = update().compute(particleCount).setName('Swarm / Update')

    particleMaterial = track(
      new THREE.SpriteNodeMaterial({
        blending: isLight ? THREE.NormalBlending : THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      })
    )
    particleMaterial.positionNode = positionBuffer.toAttribute()
    particleMaterial.colorNode = Fn(() => {
      const speed = velocityBuffer.toAttribute().length()
      return vec4(mix(colorA, colorB, speed.div(maxSpeed).smoothstep(0, 0.5)), 1)
    })()
    particleMaterial.opacityNode = shapeCircle().mul(opacityU)
    particleMaterial.scaleNode = particleMassMultiplier.mul(scale).mul(beat.mul(0.9).add(1))

    const mesh = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1, 1)), particleMaterial, particleCount)
    mesh.frustumCulled = false
    swarm.add(mesh)
  }

  const buildLite = () => {
    // No compute on the WebGL2 backend → a static galaxy disk that still drifts slowly.
    const n = 6000
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const r = 0.9 + Math.pow(Math.random(), 1.6) * 2.6
      const a = Math.random() * Math.PI * 2
      pos[i * 3] = Math.cos(a) * r
      pos[i * 3 + 1] = (Math.random() - 0.5) * 0.12
      pos[i * 3 + 2] = Math.sin(a) * r
    }
    const geo = track(new THREE.BufferGeometry())
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = track(new THREE.PointsMaterial({ size: 0.012, color: isLight ? '#b8760a' : '#ffc94d', transparent: true, opacity: 0.7, depthWrite: false }))
    lite = new THREE.Points(geo, mat)
    swarm.add(lite)
  }

  if (hasCompute) {
    try {
      buildCompute()
    } catch (err) {
      console.warn('[3D] compute particles unavailable, using fallback', err)
      updateCompute = null
      buildLite()
    }
  } else {
    buildLite()
  }

  // ------------------------------------------------------------------ theme
  const applyTheme = (light) => {
    if (particleMaterial) {
      colorA.value.set(light ? '#1f5fd1' : '#4db2ff')
      colorB.value.set(light ? '#b8760a' : '#ffc94d')
      opacityU.value = light ? 0.55 : 1
      particleMaterial.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending
      particleMaterial.needsUpdate = true
    }
    if (lite) lite.material.color.set(light ? '#b8760a' : '#ffc94d')
    atmosphereDayColor.value.set(light ? '#2f86e8' : '#4db2ff')
    theme.light = light
  }
  const theme = { light: isLight }
  applyTheme(isLight)

  // ------------------------------------------------------------------ layout + interaction
  let baseX = 0
  let baseY = 0
  const layout = () => {
    const aspect = window.innerWidth / window.innerHeight
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z
    const halfW = halfH * aspect
    const desktop = aspect >= 1.15
    const radius = desktop ? Math.min(1.55, halfH * 0.7) : Math.min(1.3, halfW * 0.82)
    baseX = desktop ? halfW * 0.46 : 0
    baseY = desktop ? 0 : halfH * 0.22
    earth.scale.setScalar(radius)
    swarm.scale.setScalar(radius / EARTH_LOCAL_RADIUS)
  }
  layout()

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(window.innerWidth, window.innerHeight)
    layout()
  }
  window.addEventListener('resize', onResize)

  const ndc = new THREE.Vector2(0, 0)
  const raycaster = new THREE.Raycaster()
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  const hit = new THREE.Vector3()
  let pointerActiveUntil = 0
  let hasPointer = false

  const toSwarmLocal = (clientX, clientY, out) => {
    ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    if (!raycaster.ray.intersectPlane(plane, hit)) return false
    swarm.updateMatrixWorld()
    out.copy(swarm.worldToLocal(hit))
    return true
  }

  const onPointerMove = (e) => {
    if (!updateCompute || reducedMotion) return
    hasPointer = true
    pointerActiveUntil = performance.now() + 160
    toSwarmLocal(e.clientX, e.clientY, pointerPos.value)
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  const pointer = { x: 0, y: 0 }
  const onPointerDown = (e) => {
    if (!updateCompute || reducedMotion) return
    if (e.target.closest?.('a, button, input, textarea, select, [data-no-burst]')) return
    if (toSwarmLocal(e.clientX, e.clientY, burstPos.value)) {
      burstForce.value = 190
      onBurst?.()
    }
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })

  // ------------------------------------------------------------------ frame loop
  let last = performance.now()
  let acc = 0
  let elapsed = 0
  let smoothBeat = 0
  let smoothPx = 0
  let smoothPy = 0
  let lastCanvasOpacity = -1
  const spinSpeed = reducedMotion ? 0.004 : 0.018

  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    elapsed += dt

    // scroll: the globe rises away faster than the swarm → parallax depth
    const p = window.scrollY / window.innerHeight
    earth.position.set(baseX, baseY + p * 2.1, 0)
    swarm.position.set(baseX, baseY + p * 1.1, 0)
    earth.visible = p < 1.9

    // audio beat → atmosphere glow + particle size
    const b = getBeat()
    smoothBeat += (b - smoothBeat) * 0.35
    beat.value = smoothBeat
    atmoBoost.value = 1 + smoothBeat * 1.4

    // pointer parallax on the globe
    smoothPx += ((hasPointer ? pointer.x : 0) - smoothPx) * 0.04
    smoothPy += ((hasPointer ? pointer.y : 0) - smoothPy) * 0.04
    globe.rotation.set(0, faceYaw + Math.sin(elapsed * 0.1) * 0.45 + smoothPx * 0.35, 0)
    earth.rotation.set(BASE_TILT + smoothPy * 0.12, 0, 0)

    // pin pulse rings
    rings.forEach((ring, i) => {
      const ph = (elapsed * (0.55 + smoothBeat * 0.6) + i * 0.5) % 1
      ring.scale.setScalar(1 + ph * 6)
      ring.material.opacity = (1 - ph) * 0.85
    })

    swarm.rotation.y += dt * spinSpeed

    if (updateCompute) {
      // gentle drift of the attractors so the ribbons never settle
      const k = reducedMotion ? 0 : 1
      for (let i = 0; i < attractorBase.length; i++) {
        attractorsPositions.array[i]
          .copy(attractorBase[i])
          .add(new THREE.Vector3(Math.sin(elapsed * 0.21 + i * 2.1), Math.cos(elapsed * 0.17 + i), Math.sin(elapsed * 0.13 + i * 1.3)).multiplyScalar(0.16 * k))
      }

      const active = performance.now() < pointerActiveUntil
      pointerForce.value += ((active ? 16 : 0) - pointerForce.value) * 0.12
      burstForce.value *= Math.pow(0.0008, dt) // ~0.2s half-life

      acc += dt
      let steps = 0
      while (acc >= 1 / 60 && steps < 2) {
        renderer.compute(updateCompute)
        acc -= 1 / 60
        steps++
      }
      if (steps === 2) acc = 0
    } else if (lite) {
      lite.rotation.y += dt * 0.03
    }

    // fade the whole scene back after the hero so text stays readable
    const o = theme.light ? 0.8 - 0.4 * clamp(p, 0, 1) : 1 - 0.55 * clamp(p, 0, 1)
    if (Math.abs(o - lastCanvasOpacity) > 0.004) {
      canvas.style.opacity = o.toFixed(3)
      lastCanvasOpacity = o
    }

    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(frame)

  return {
    mode: hasCompute && updateCompute ? 'webgpu-compute' : 'lite',
    setTheme: applyTheme,
    dispose() {
      renderer.setAnimationLoop(null)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      disposables.forEach((d) => d.dispose?.())
      renderer.dispose()
    },
  }
}
