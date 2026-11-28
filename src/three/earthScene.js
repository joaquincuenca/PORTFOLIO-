import * as THREE from 'three'
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js'

/**
 * Particle Earth + GPU-simulated swirling ribbons + starfield.
 *
 *  - Earth: a Fibonacci-sphere point cloud coloured from NASA texture maps (land dense, ocean sparse).
 *  - Ribbons: GPGPU particles (position/velocity textures) pulled by orbiting attractors with a
 *    spinning force, a shell constraint and a mouse force — the same ideas as the three.js
 *    "compute attractors" and "compute particles" examples, but on WebGL2 so it runs everywhere.
 *  - Atmosphere: fresnel glow shell, like the TSL earth example.
 */

const FOV = 40
const CAM_Z = 6

const loadImageData = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0)
      resolve(ctx.getImageData(0, 0, img.width, img.height))
    }
    img.onerror = reject
    img.src = url
  })

/* ------------------------------ shaders ------------------------------ */

const earthVert = /* glsl */ `
  uniform float uScale; uniform float uProj; uniform float uPR; uniform vec3 uSun;
  attribute vec3 aColor; attribute float aLand; attribute float aSeed;
  varying vec3 vColor; varying float vAlpha;
  void main() {
    vec3 n = normalize(mat3(modelMatrix) * position);
    float light = clamp(dot(n, normalize(uSun)), 0.0, 1.0);
    float day = smoothstep(-0.05, 0.45, dot(n, normalize(uSun)));
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vColor = aColor * (0.16 + 1.7 * day) + vec3(0.03, 0.05, 0.12);
    vAlpha = mix(0.55, 1.0, aLand) * (0.45 + 0.55 * day);
    float size = mix(0.009, 0.013, aLand) * (0.7 + aSeed * 0.6);
    gl_PointSize = size * uScale * uProj * uPR / -mv.z;
  }
`
const softPointFrag = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.05, d) * vAlpha;
    gl_FragColor = vec4(vColor, a);
  }
`

const ribbonVert = /* glsl */ `
  uniform sampler2D tPosition; uniform sampler2D tVelocity;
  uniform float uScale; uniform float uProj; uniform float uPR; uniform float uTime;
  attribute vec2 aRef; attribute float aSeed;
  varying vec3 vColor; varying float vAlpha;
  void main() {
    vec3 pos = texture2D(tPosition, aRef).xyz;
    vec3 vel = texture2D(tVelocity, aRef).xyz;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float sp = clamp(length(vel) * 0.55, 0.0, 1.0);
    float h = clamp(0.5 + 0.5 * sin(pos.y * 2.2 + aSeed * 3.0 + uTime * 0.2) + sp * 0.5, 0.0, 1.0);
    vec3 pink = vec3(1.0, 0.74, 0.86);
    vec3 blue = vec3(0.32, 0.46, 1.0);
    vColor = mix(blue, pink, smoothstep(0.3, 0.7, h)) * (0.55 + 0.35 * sp);
    vAlpha = 0.28 + 0.22 * sp;
    float size = (0.009 + aSeed * 0.009) * (1.0 + sp * 0.5);
    gl_PointSize = size * uScale * uProj * uPR / -mv.z;
  }
`

const velocityFrag = /* glsl */ `
  uniform float uDelta; uniform float uTime; uniform float uRadius;
  uniform vec3 uA0; uniform vec3 uA1; uniform vec3 uA2;
  uniform vec3 uPointer; uniform float uPointerOn;
  float aPhase(vec2 uv) { return fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453) * 1.2; }
  vec3 attract(vec3 pos, vec3 a, vec3 axis, float strength) {
    vec3 d = a - pos;
    float dist = max(length(d), 0.001);
    vec3 dir = d / dist;
    float g = strength / (dist * dist + 0.25);
    vec3 spin = cross(axis, dir) * (strength * 0.5) / (dist + 0.35);
    return dir * g + spin;
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec3 pos = texture2D(texturePosition, uv).xyz;
    vec3 vel = texture2D(textureVelocity, uv).xyz;
    float r = max(length(pos), 0.001);
    vec3 n = pos / r;

    vec3 f = vec3(0.0);
    f += attract(pos, uA0, normalize(uA0), 0.3);
    f += attract(pos, uA1, normalize(uA1), 0.25);
    f += attract(pos, uA2, normalize(uA2), 0.22);

    // global shear swirl around a tilted axis: gives the banded, sweeping ribbons
    vec3 axis = normalize(vec3(0.35, 1.0, 0.25));
    float lat = dot(n, axis);
    f += cross(axis, pos) * (2.6 * sin(lat * 5.5 + uTime * 0.22) + 0.6);

    // keep particles on a thick shell around the planet
    float target = uRadius + 0.16 * sin(lat * 9.0 + uTime * 0.3 + aPhase(uv));
    f += -n * (r - target) * 9.0;

    // mouse repels
    vec3 pd = pos - uPointer;
    float pdist = length(pd);
    f += pd / (pdist * pdist + 0.04) * 0.35 * uPointerOn;

    vel += f * uDelta;
    vel *= exp(-1.6 * uDelta);
    float sp = length(vel);
    if (sp > 3.0) vel *= 3.0 / sp;
    gl_FragColor = vec4(vel, 1.0);
  }
`
const positionFrag = /* glsl */ `
  uniform float uDelta;
  void main() {
    vec2 uv = gl_FragCoord.xy / resolution.xy;
    vec3 pos = texture2D(texturePosition, uv).xyz;
    vec3 vel = texture2D(textureVelocity, uv).xyz;
    gl_FragColor = vec4(pos + vel * uDelta, 1.0);
  }
`

const atmoVert = /* glsl */ `
  varying vec3 vN;
  void main() {
    vN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const atmoFrag = /* glsl */ `
  varying vec3 vN;
  void main() {
    float i = pow(0.72 - dot(vN, vec3(0.0, 0.0, 1.0)), 3.0);
    gl_FragColor = vec4(0.25, 0.45, 1.0, 1.0) * i * 0.55;
  }
`

/* ------------------------------ builder ------------------------------ */

export async function createEarthScene({ canvas, section, stage }) {
  const coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const EARTH_POINTS = coarse ? 32000 : 80000
  const SIM = coarse ? 128 : 224
  const STAR_COUNT = coarse ? 900 : 2400

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200)
  camera.position.set(0, 0, CAM_Z)

  const earth = new THREE.Group()
  scene.add(earth)

  const sharedUniforms = {
    uScale: { value: 1 },
    uProj: { value: 1000 },
    uPR: { value: 1 },
    uTime: { value: 0 },
  }

  /* ---- Earth point cloud ---- */
  let atmos, spec
  try {
    ;[atmos, spec] = await Promise.all([
      loadImageData('/textures/earth_atmos_2048.jpg'),
      loadImageData('/textures/earth_specular_2048.jpg'),
    ])
  } catch {
    atmos = null
  }

  const sample = (img, u, v) => {
    const x = Math.min(img.width - 1, Math.floor(u * img.width))
    const y = Math.min(img.height - 1, Math.floor(v * img.height))
    const i = (y * img.width + x) * 4
    return [img.data[i] / 255, img.data[i + 1] / 255, img.data[i + 2] / 255]
  }

  const pos = []
  const col = []
  const land = []
  const seed = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < EARTH_POINTS; i++) {
    const y = 1 - (i / (EARTH_POINTS - 1)) * 2
    const rad = Math.sqrt(1 - y * y)
    const th = golden * i
    const x = Math.cos(th) * rad
    const z = Math.sin(th) * rad
    // point → equirectangular uv (matches three.js SphereGeometry mapping)
    const uu = (Math.atan2(z, -x) / (2 * Math.PI) + 1) % 1
    const vv = 0.5 - Math.asin(y) / Math.PI
    let isLand = 1
    let c = [0.2, 0.5, 0.3]
    if (atmos && spec) {
      c = sample(atmos, uu, vv)
      isLand = sample(spec, uu, vv)[0] < 0.35 ? 1 : 0
    } else {
      isLand = Math.random() < 0.3 ? 1 : 0
    }
    if (!isLand && Math.random() > 0.3) continue
    pos.push(x, y, z)
    if (isLand) col.push(c[0] * 1.25, c[1] * 1.25, c[2] * 1.3)
    else col.push(c[0] * 0.8 + 0.05, c[1] * 1.3 + 0.1, c[2] * 2.2 + 0.2)
    land.push(isLand)
    seed.push(Math.random())
  }
  const eg = new THREE.BufferGeometry()
  eg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  eg.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3))
  eg.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 1))
  eg.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1))
  const earthMat = new THREE.ShaderMaterial({
    vertexShader: earthVert,
    fragmentShader: softPointFrag,
    uniforms: { ...sharedUniforms, uSun: { value: new THREE.Vector3(-0.7, 0.35, 0.8) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const earthPoints = new THREE.Points(eg, earthMat)
  earthPoints.frustumCulled = false
  earth.add(earthPoints)

  // depth-only occluder so ribbons passing behind the planet are hidden
  const occluder = new THREE.Mesh(
    new THREE.SphereGeometry(0.985, 48, 32),
    new THREE.MeshBasicMaterial({ colorWrite: false })
  )
  occluder.renderOrder = -1
  earth.add(occluder)

  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 64, 48),
    new THREE.ShaderMaterial({
      vertexShader: atmoVert,
      fragmentShader: atmoFrag,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
  )
  atmo.scale.setScalar(1.12)
  earth.add(atmo)

  /* ---- GPU ribbons ---- */
  let gpu = null
  let ribbons = null
  let velVar, posVar
  const attractors = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const pointer = new THREE.Vector3(99, 99, 99)
  let pointerOn = 0
  try {
    gpu = new GPUComputationRenderer(SIM, SIM, renderer)
    if (coarse) gpu.setDataType(THREE.HalfFloatType)
    const pTex = gpu.createTexture()
    const vTex = gpu.createTexture()
    const pd = pTex.image.data
    for (let i = 0; i < pd.length; i += 4) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()
      v.multiplyScalar(1.25 + Math.random() * 0.35)
      pd[i] = v.x; pd[i + 1] = v.y; pd[i + 2] = v.z; pd[i + 3] = 1
    }
    velVar = gpu.addVariable('textureVelocity', velocityFrag, vTex)
    posVar = gpu.addVariable('texturePosition', positionFrag, pTex)
    gpu.setVariableDependencies(velVar, [posVar, velVar])
    gpu.setVariableDependencies(posVar, [posVar, velVar])
    Object.assign(velVar.material.uniforms, {
      uDelta: { value: 1 / 60 },
      uTime: { value: 0 },
      uRadius: { value: 1.38 },
      uA0: { value: attractors[0] },
      uA1: { value: attractors[1] },
      uA2: { value: attractors[2] },
      uPointer: { value: pointer },
      uPointerOn: { value: 0 },
    })
    posVar.material.uniforms.uDelta = { value: 1 / 60 }
    const err = gpu.init()
    if (err) throw new Error(err)

    const count = SIM * SIM
    const refs = new Float32Array(count * 2)
    const seeds = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      refs[i * 2] = ((i % SIM) + 0.5) / SIM
      refs[i * 2 + 1] = (Math.floor(i / SIM) + 0.5) / SIM
      seeds[i] = Math.random()
    }
    const rg = new THREE.BufferGeometry()
    rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    rg.setAttribute('aRef', new THREE.BufferAttribute(refs, 2))
    rg.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
    const rm = new THREE.ShaderMaterial({
      vertexShader: ribbonVert,
      fragmentShader: softPointFrag,
      uniforms: { ...sharedUniforms, tPosition: { value: null }, tVelocity: { value: null } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    ribbons = new THREE.Points(rg, rm)
    ribbons.frustumCulled = false
    earth.add(ribbons)
  } catch (e) {
    console.warn('GPU ribbons unavailable, showing planet only:', e)
    gpu = null
  }

  /* ---- Stars ---- */
  const sp = new Float32Array(STAR_COUNT * 3)
  const ss = new Float32Array(STAR_COUNT)
  for (let i = 0; i < STAR_COUNT; i++) {
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()
    v.multiplyScalar(30 + Math.random() * 40)
    sp.set([v.x, v.y, v.z], i * 3)
    ss[i] = Math.random()
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
  sg.setAttribute('aSeed', new THREE.BufferAttribute(ss, 1))
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: sharedUniforms.uTime, uPR: sharedUniforms.uPR },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uPR; attribute float aSeed; varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0));
        gl_PointSize = (0.8 + aSeed * 1.8) * uPR;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(0.85, 0.9, 1.0, vA * smoothstep(0.5, 0.1, d));
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const stars = new THREE.Points(sg, starMat)
  scene.add(stars)

  /* ---- Layout: fit planet into the `stage` element ---- */
  let W = 1
  let H = 1
  const layout = () => {
    const sr = section.getBoundingClientRect()
    W = Math.max(1, sr.width)
    H = Math.max(1, sr.height)
    const pr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2)
    renderer.setPixelRatio(pr)
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.updateProjectionMatrix()
    const worldH = 2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z
    const wpp = worldH / H
    const st = stage.getBoundingClientRect()
    const cx = st.left - sr.left + st.width / 2
    const cy = st.top - sr.top + st.height / 2
    earth.position.set((cx - W / 2) * wpp, -(cy - H / 2) * wpp, 0)
    const fit = (Math.min(st.width, st.height) * wpp) / 3.3 // ribbons reach r≈1.6
    earth.scale.setScalar(fit)
    sharedUniforms.uScale.value = fit
    sharedUniforms.uProj.value = H / (2 * Math.tan((FOV * Math.PI) / 360))
    sharedUniforms.uPR.value = pr
  }
  layout()
  const ro = new ResizeObserver(layout)
  ro.observe(section)
  ro.observe(stage)

  /* ---- Pointer → world → earth-local ---- */
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const tmp = new THREE.Vector3()
  const onPointer = (e) => {
    const sr = section.getBoundingClientRect()
    ndc.set(((e.clientX - sr.left) / sr.width) * 2 - 1, -(((e.clientY - sr.top) / sr.height) * 2 - 1))
    ray.setFromCamera(ndc, camera)
    // intersect a sphere in front of the planet (radius of the ribbon shell)
    const sphere = new THREE.Sphere(earth.position, 1.4 * earth.scale.x)
    if (!ray.ray.intersectSphere(sphere, tmp)) {
      ray.ray.closestPointToPoint(earth.position, tmp)
    }
    earth.worldToLocal(tmp)
    pointer.copy(tmp)
    pointerOn = 1
    camTarget.set(ndc.x * 0.25, ndc.y * 0.15)
  }
  const camTarget = new THREE.Vector2()
  const onLeave = () => { pointerOn = 0; camTarget.set(0, 0) }
  section.addEventListener('pointermove', onPointer)
  section.addEventListener('pointerleave', onLeave)

  /* ---- Loop ---- */
  let visible = true
  let raf = 0
  let last = performance.now()
  let spin = 0
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0 })
  io.observe(section)

  const stepSim = (dt, t) => {
    if (!gpu) return
    // attractors orbit on three tilted paths around the planet
    attractors[0].set(Math.cos(t * 0.55) * 1.5, Math.sin(t * 0.55) * 0.7, Math.sin(t * 0.55) * 1.2)
    attractors[1].set(Math.sin(t * 0.4 + 2) * 1.4, Math.cos(t * 0.4 + 2) * 1.1, Math.cos(t * 0.7) * 0.9)
    attractors[2].set(Math.cos(t * 0.33 + 4) * 1.2, -Math.sin(t * 0.5) * 1.3, Math.sin(t * 0.33 + 4) * 1.3)
    const vu = velVar.material.uniforms
    vu.uDelta.value = dt
    vu.uTime.value = t
    vu.uPointerOn.value += (pointerOn - vu.uPointerOn.value) * 0.1
    posVar.material.uniforms.uDelta.value = dt
    gpu.compute()
    const rm = ribbons.material.uniforms
    rm.tPosition.value = gpu.getCurrentRenderTarget(posVar).texture
    rm.tVelocity.value = gpu.getCurrentRenderTarget(velVar).texture
  }

  let simTime = 0
  // warm start so the ribbons are already shaped when you arrive
  for (let i = 0; i < 160; i++) {
    simTime += 1 / 60
    stepSim(1 / 60, simTime)
  }

  const draw = () => {
    renderer.render(scene, camera)
  }

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    if (!visible) { last = now; return }
    const dt = Math.min((now - last) / 1000, 1 / 30)
    last = now
    simTime += dt
    sharedUniforms.uTime.value = simTime
    spin += dt * 0.12
    earthPoints.rotation.y = spin
    stars.rotation.y = simTime * 0.004
    camera.position.x += (camTarget.x - camera.position.x) * 0.04
    camera.position.y += (camTarget.y - camera.position.y) * 0.04
    camera.lookAt(0, 0, 0)
    stepSim(dt, simTime)
    draw()
  }

  if (reduced) {
    sharedUniforms.uTime.value = simTime
    draw()
  } else {
    raf = requestAnimationFrame(frame)
  }

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
    section.removeEventListener('pointermove', onPointer)
    section.removeEventListener('pointerleave', onLeave)
    scene.traverse((o) => {
      o.geometry?.dispose?.()
      o.material?.dispose?.()
    })
    gpu?.dispose?.()
    renderer.dispose()
  }
}