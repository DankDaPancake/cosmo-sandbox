import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { auToMetres } from '../core/units'
import { predict, type Lab } from '../simulation/lab'

const au = auToMetres(1)
const colors = [0xffc46d, 0x6adeff, 0xe69dff]

export function randomSource() {
  let seed = 85431
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// A soft additive corona. All textures are generated locally.
export function corona() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(256,256,0,256,256,256)
  gradient.addColorStop(0, '#ffffdb')
  gradient.addColorStop(0.15, '#ffb33e')
  gradient.addColorStop(0.22, '#ff7e14a6')
  gradient.addColorStop(0.43, '#ff5e102e')
  gradient.addColorStop(1, '#ff400000')
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,512,512)
  return new THREE.CanvasTexture(canvas)
}

export function surface(index: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const random = randomSource()
  ctx.fillStyle = ['#ffb536', '#2868b4', '#a46190'][index]!
  ctx.fillRect(0,0,512,256)
  for (let i = 0; i < 3200; i++) {
    const x = random()*512, y = random()*256
    const noise = Math.sin(x/23 + Math.sin(y/16)) + Math.sin(y/18 + x/39) + Math.cos(x/11-y/17)
    if (index === 1 && noise < 0.8 && i < 2600) continue
    ctx.fillStyle = index === 0 ? (random() > 0.5 ? '#fff7a689' : '#ed59184a')
      : index === 1 ? (i < 2600 ? '#84c49aab' : '#ffffff55') : (random() > 0.5 ? '#ffc48c66' : '#995b8b66')
    ctx.beginPath()
    ctx.ellipse(x, y, index === 2 ? 110 : random()*12, random()*5, 0, 0, Math.PI*2)
    ctx.fill()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function mountScene(host: HTMLElement, lab: Lab, refresh: () => void, setFailed: (failed: boolean) => void) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context) return null
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  function lost() { lab.playing = false; setFailed(true) }
  function restored() { setFailed(false) }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  host.prepend(canvas)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(43, 1, 0.001, 300)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 0.25
  controls.maxDistance = 80
  const labels = host.querySelectorAll<HTMLElement>('[data-body]')
  const geometry = new THREE.SphereGeometry(1, 64, 40)
  const light = new THREE.PointLight(0xfff4df, 4.5)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: corona(), blending: THREE.AdditiveBlending, depthWrite: false }))
  scene.add(light, glow, new THREE.AmbientLight(0x99bbff, 0.85))
  const bodies = colors.map((color, i) => {
    const map = surface(i)
    const mesh = new THREE.Mesh(geometry, i === 0 ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshPhongMaterial({ map }))
    const trail = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color }))
    trail.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2050*3), 3))
    trail.frustumCulled = false
    scene.add(mesh, trail)
    return { mesh, trail, map }
  })
  const forecast = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({
    color: 0x89c8ed, dashSize: 0.025, gapSize: 0.019, transparent: true, opacity: 0.63,
  }))
  scene.add(forecast)
  const random = randomSource()
  const sky = new THREE.BufferGeometry()
  const stars = new Float32Array(18000)
  for (let i = 0; i < stars.length; i += 3) {
    const angle = random()*2*Math.PI, z = random()*2-1
    const radius = Math.sqrt(1-z*z)
    stars.set([radius*Math.cos(angle), radius*Math.sin(angle), z], i)
  }
  sky.setAttribute('position', new THREE.BufferAttribute(stars, 3))
  const points = new THREE.Points(sky, new THREE.PointsMaterial({ color: 0xe2edff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.78 }))
  points.scale.setScalar(150)
  scene.add(points)

  let enhanced = true, trails = true, prediction = true, revision = -1, lastTick = -1
  let initialDistance = 4
  const home = () => {
    camera.position.set(-0.28, 0.69, 0.67).setLength(initialDistance)
    controls.update()
  }
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    camera.aspect = w/h
    const zoomFactor = camera.position.length() / initialDistance
    initialDistance = Math.max(3.1, 4.25/camera.aspect)
    if (zoomFactor) camera.position.setLength(initialDistance*zoomFactor)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(w,h,false)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  home()
  const timer = new THREE.Timer()
  timer.connect(document)
  let lastRefresh = 0
  let predictedAt = -Infinity
  const projected = new THREE.Vector3()
  function draw() {
    timer.update()
    lab.advance(timer.getDelta())
    const changed = lastTick !== lab.tick || revision !== lab.revision
    if (revision !== lab.revision || (prediction && lab.tick - predictedAt >= 1024)) {
      revision = lab.revision
      predictedAt = lab.tick
      forecast.geometry.dispose()
      forecast.geometry = new THREE.BufferGeometry().setFromPoints(predict(lab.bodies).map(([x,y,z]) => new THREE.Vector3(x/au,z/au,-y/au)))
      forecast.computeLineDistances()
    }
    lastTick = lab.tick
    controls.update()
    camera.updateMatrixWorld()
    points.position.copy(camera.position)
    bodies.forEach(({ mesh, trail }, i) => {
      const b = lab.bodies[i]
      const label = labels[i]!
      mesh.visible = !!b
      trail.visible = !!b && trails
      label.hidden = !b
      if (!b) return
      const [x,y,z] = b.positionM
      const radius = enhanced ? [0.135, 0.055, 0.078][i]! : b.radiusM/au
      mesh.position.set(x/au,z/au,-y/au)
      mesh.scale.setScalar(radius)
      if (i === 0) {
        light.position.copy(mesh.position)
        glow.position.copy(mesh.position)
        glow.scale.setScalar(radius*12)
      }
      projected.copy(mesh.position).project(camera)
      label.hidden = Math.abs(projected.z) > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1
      const offset = radius * host.clientHeight / (camera.position.distanceTo(mesh.position) * 2 * Math.tan(camera.fov*Math.PI/360))
      label.style.left = `${(1+projected.x)*50}%`
      label.style.top = `${(1-projected.y)*host.clientHeight/2 + offset + 9}px`
      if (changed) {
        const attr = trail.geometry.getAttribute('position')
        let n = 0
        for (const sample of lab.history) {
          const p = sample[i]
          if (p) attr.setXYZ(n++, p[0]/au, p[2]/au, -p[1]/au)
        }
        attr.setXYZ(n++, x/au,z/au,-y/au)
        attr.needsUpdate = true
        trail.geometry.setDrawRange(0, n)
      }
    })
    forecast.visible = prediction
    renderer.render(scene, camera)
    if (performance.now() - lastRefresh > 80) {
      lastRefresh = performance.now()
      refresh()
    }
  }
  renderer.setAnimationLoop(draw)
  return {
    home,
    zoom(scale: number) { camera.position.multiplyScalar(scale); controls.update() },
    display(showTrails: boolean, showPrediction: boolean, enlarge: boolean) {
      trails = showTrails; prediction = showPrediction; enhanced = enlarge
    },
    dispose() {
      renderer.setAnimationLoop(null)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      observer.disconnect()
      timer.dispose()
      controls.dispose()
      for (const { mesh, trail, map } of bodies) {
        mesh.material.dispose(); map.dispose(); trail.geometry.dispose(); trail.material.dispose()
      }
      geometry.dispose(); sky.dispose(); points.material.dispose()
      glow.material.map?.dispose(); glow.material.dispose()
      forecast.geometry.dispose(); forecast.material.dispose()
      renderer.dispose(); canvas.remove()
    },
  }
}
