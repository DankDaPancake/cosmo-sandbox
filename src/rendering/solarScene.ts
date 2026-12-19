import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { auToMetres, G } from '../core/units'
import {locales,type Locale} from '../i18n'
import type {Site} from '../data/atlas'
import {atlasScene} from './atlasScene'
import type { StarBody } from '../data/j2000'
import { norm, sub, type Vec } from '../physics/gravity'
import { toScene as world, fromScene } from './coordinates'
import { BLACK_HOLE } from '../data/catalog'
import { temperateBand } from '../physics/astro'
import { SolarLab } from '../simulation/solar'
import { randomSource } from '../core/random'
import { appearance } from './appearance'

const AU = auToMetres(1)

// Instantaneous Kepler ellipses are guides, separate from integrated history.
function ellipse(body: StarBody, centre: StarBody) {
  const r = world(sub(body.positionM,centre.positionM))
  const v = world(sub(body.velocityMps,centre.velocityMps))
  const mu = G*(body.massKg + centre.massKg)/AU**3
  const h = r.clone().cross(v)
  if (!h.lengthSq() || !r.lengthSq()) return []
  const e = v.clone().cross(h).divideScalar(mu).sub(r.clone().normalize())
  const ecc = e.length()
  if (ecc >= 1 - 1e-10) return []
  const p = h.lengthSq()/mu
  const x = ecc > 1e-10 ? e.normalize() : r.normalize()
  const y = h.cross(x).normalize()
  return Array.from({ length: 192 }, (_,i) => {
    const angle = i*Math.PI/96
    return x.clone().multiplyScalar(Math.cos(angle)).addScaledVector(y,Math.sin(angle))
      .multiplyScalar(p/(1+ecc*Math.cos(angle)))
  })
}

function createVisual(b: StarBody, scene: T.Scene, host: HTMLElement, sphere: T.SphereGeometry, art:ReturnType<typeof appearance>, select: () => void) {
  const planet = art.planet(b.template,b.color,sphere)
  const {mesh} = planet
  const track = new T.LineLoop(new T.BufferGeometry(), new T.LineBasicMaterial({color: b.color, transparent:true, opacity: 0.32}))
  const trail = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({color: b.color}))
  trail.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(1025*3),3))
  trail.frustumCulled = false
  scene.add(mesh, track, trail)
  const label = document.createElement('button')
  label.className = 'solar-label'
  label.style.color = b.color
  label.onclick = select
  host.append(label)
  return { mesh, track, trail, label, template:b.template, draw:planet.draw, screen: new T.Vector2(), radius: 0, visible: false,
    dispose() {
      label.remove()
      scene.remove(mesh, track, trail)
      planet.dispose()
      for (const obj of [track, trail]) { obj.geometry.dispose(); obj.material.dispose() }
    },
  }
}

export function mountSolar(host: HTMLElement, lab: SolarLab, update: () => void, failed: (v:boolean) => void,
  pickSite:(site:Site)=>void, changeScale:(galactic:boolean)=>void) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  host.prepend(canvas)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(43, 1, 1e-7, 1000)
  const controls = new OrbitControls(camera,canvas)
  let atlas:ReturnType<typeof atlasScene>|undefined
  let ui=locales.en
  controls.enablePan = false
  controls.minDistance = 1e-8
  controls.maxDistance = 500
  const timer = new T.Timer()
  timer.connect(document)
  const art = appearance()
  const galaxy = document.createElement('div')
  galaxy.className = 'galaxy'
  host.prepend(galaxy)
  const light = new T.PointLight(0xfff4e7, 4.6, 0, 0)
  const secondary = new T.PointLight(0xfff4e7,0,0,0)
  scene.add(light,secondary,new T.AmbientLight(0xb4caff,0.28))
  const random = randomSource()
  const sky = new T.Points(new T.BufferGeometry().setFromPoints(Array.from({length: 9200}, () => {
    return new T.Vector3().setFromSphericalCoords(700,Math.acos(2*random()-1),random()*Math.PI*2)
  })), new T.PointsMaterial({ color: 0xc8ddff, size: 1.3, sizeAttenuation: false, transparent:true, opacity:0.72 }))
  scene.add(sky)
  const arrow = new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),1,0x79e7d4)
  const prediction = new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({ color: 0xffe9a9 }))
  scene.add(arrow,prediction)
  const zone = new T.Mesh(new T.RingGeometry(Math.sqrt(.36/1.1),1,160),
    new T.MeshBasicMaterial({color:0x59e9bc,side:T.DoubleSide,transparent:true,opacity:.14,depthWrite:false}))
  zone.rotation.x = -Math.PI/2
  scene.add(zone)
  let previousPath: Vec[] | undefined
  const visuals = new Map<number, ReturnType<typeof createVisual>>()
  const smallSphere = new T.SphereGeometry(1,12,8)
  const largeSphere = new T.SphereGeometry(1,64,40)
  const originM = new T.Vector3()
  const destinationM = new T.Vector3()
  const previousOriginM = new T.Vector3()
  const ray = new T.Raycaster()
  const plane = new T.Plane(new T.Vector3(0,1,0))
  const abort = new AbortController()
  const opts = { signal: abort.signal }
  const display = { enhanced: true, orbits: true, trails: true, labels: true, velocity: false,
    atmosphere:true,clouds:true,rings:true,galaxy:true,glow:true,bloom:true,zone:false }
  let portrait = false
  let focusId: number | null = null
  const cameraGoal = new T.Vector3()
  controls.addEventListener('start', () => { controls.autoRotate = false; targetDistance = 0; update() })
  let width = 1, height = 1, mode: 'inner'|'all'|'focus' = 'inner'
  let targetDistance = 0, lastRevision = -1, lastDay = -1, orbitDay = -1, lastUI = 0
  let placing: number | null = null
  let drag: { id: number; start: T.Vector2; moved: boolean } | null = null
  const local = (p: Vec) => world(p,originM.toArray())
  function overview(all = false) {
    portrait = controls.autoRotate = false
    focusId = null
    controls.minDistance = 1e-8
    lab.followId = null
    mode = all ? 'all' : 'inner'
    destinationM.set(0,0,0)
    originM.copy(destinationM)
    targetDistance = 0
    const binary = lab.bodies.length === 2 && lab.bodies.every(b=>b.luminosityW>0)
    const distance = (all ? 94 : binary ? 1.6 : 4.75) * Math.max(1, 1.04/camera.aspect)
    camera.position.set(-0.13,0.87,0.47).setLength(distance)
    controls.update()
  }
  function resize() {
    width = Math.max(1, host.clientWidth); height = Math.max(1,host.clientHeight)
    camera.aspect = width/height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(width,height,false)
    if (mode !== 'focus' && !atlas?.active) overview(mode === 'all')
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  function focus(follow: boolean, close = false) {
    const body = lab.selected
    focusId = body.id
    portrait = close
    if (!close) controls.autoRotate = false
    mode = 'focus'
    lab.followId = follow ? body.id : null
    destinationM.fromArray(body.positionM)
    targetDistance = close ? Math.max(1e-8,body.radiusM/AU * (body.template === 699 ? 7.2 : 4.9) * Math.max(1,1/camera.aspect))
      : Math.max(body.radiusM/AU * 9, body.template === 301 || body.template === 399 ? 0.009 : 0.018)
    cameraGoal.copy(camera.position).normalize()
    if (close) {
      const toward = world(sub((lab.find(10) ?? lab.primary).positionM,body.positionM)).normalize()
      if (toward.lengthSq() === 0) toward.set(0,0,1)
      cameraGoal.copy(toward).applyAxisAngle(new T.Vector3(0,1,0),.89)
      cameraGoal.y += .28
      cameraGoal.normalize()
    }
    if (!follow) originM.copy(destinationM)
    update()
  }
  function select(id: number) {
    lab.select(id)
    if (lab.followId !== null) focus(true,portrait)
    update()
  }
  function frameNearby() {
    focus(true)
    const extentM = Math.max(...lab.bodies.map(b=>norm(sub(b.positionM,lab.selected.positionM))+b.radiusM))
    targetDistance = Math.max(1e-8,extentM/AU*3.3*Math.max(1,1/camera.aspect))
    originM.copy(destinationM)
    camera.position.setLength(targetDistance)
  }
  function place(template: number | null) {
    placing = template
    canvas.style.cursor = template === null ? 'grab' : 'crosshair'
    controls.enabled = template === null
  }
  function explore(site:Site,wide:boolean) {
    lab.playing=false; drag=null; place(null); controls.enabled=false
    controls.autoRotate=false
    for (const item of visuals.values()) item.label.hidden=true
    galaxy.hidden=true
    atlas ??= atlasScene(host,canvas,renderer,pickSite,changeScale,ui)
    atlas.show(site,wide)
  }
  function leaveMap(arrive:boolean) {
    atlas?.hide(); controls.enabled=true
    if (!arrive) return
    overview(false)
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targetDistance=camera.position.length()
      cameraGoal.copy(camera.position).normalize()
      camera.position.setLength(420)
    }
  }
  function pointer(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    return new T.Vector2(e.clientX-rect.left,e.clientY-rect.top)
  }
  function pick(p: T.Vector2, skip?: number) {
    let nearest = Infinity, id: number | undefined
    for (const [key, item] of visuals) {
      const d = item.screen.distanceTo(p)
      if (key !== skip && item.visible && d <= Math.max(10,item.radius+3) && d < nearest) {
        nearest = d; id = key
      }
    }
    return id
  }
  function locate(p: T.Vector2, moving?: StarBody) {
    const target = pick(p, moving?.id)
    if (target !== undefined) return [...lab.find(target)!.positionM] as Vec
    const centre = moving ?? lab.primary
    const normal = camera.getWorldDirection(new T.Vector3())
    if (Math.abs(normal.y) > 0.08) normal.set(0,1,0)
    plane.setFromNormalAndCoplanarPoint(normal,local(centre.positionM))
    ray.setFromCamera(new T.Vector2(2*p.x/width-1,1-2*p.y/height),camera)
    const hit = ray.ray.intersectPlane(plane,new T.Vector3())
    return hit ? fromScene(hit,originM.toArray()) : null
  }
  canvas.addEventListener('pointerdown', e => {
    if (atlas?.active || e.button !== 0 || !e.isPrimary) return
    const p = pointer(e)
    if (placing !== null) {
      e.stopImmediatePropagation()
      const pos = locate(p)
      if (pos) { lab.insert(placing,pos); place(null); update() }
      return
    }
    if (portrait) return
    const id = pick(p)
    if (id === undefined) return
    e.stopImmediatePropagation()
    select(id)
    drag = { id, start:p, moved:false }
    canvas.setPointerCapture(e.pointerId)
  }, { ...opts, capture:true })
  canvas.addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary || !lab.find(drag.id)) return
    const p = pointer(e)
    if (!drag.moved && p.distanceTo(drag.start) < 5) return
    drag.moved = true
    portrait = controls.autoRotate = false
    lab.playing = false
    lab.followId = null
    targetDistance = 0
    destinationM.copy(originM)
    const pos = locate(p, lab.selected)
    if (pos) lab.move(pos)
    update()
  }, opts)
  canvas.addEventListener('lostpointercapture', () => { drag = null }, opts)
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && placing !== null) { place(null); update() }
  }, opts)
  canvas.addEventListener('wheel', () => { targetDistance = 0 }, opts)
  canvas.addEventListener('webglcontextlost', () => { lab.playing = false; failed(true) }, opts)
  canvas.addEventListener('webglcontextrestored', () => failed(false), opts)

  function draw() {
    timer.update()
    const dt = timer.getDelta()
    if (atlas?.active) {atlas.draw(dt); return}
    lab.advance(dt)
    const changed = lastRevision !== lab.revision
    const redrawOrbits = changed || lab.days - orbitDay >= 3
    const primary = lab.primary
    if (lab.followId !== null) destinationM.fromArray(lab.selected.positionM)
    const easing = 1 - Math.exp(-14*dt)
    if (targetDistance > 0) {
      if (lab.playing) originM.copy(destinationM)
      else originM.lerp(destinationM, easing)
      const distance = T.MathUtils.lerp(camera.position.length(), targetDistance, easing)
      camera.position.normalize().lerp(cameraGoal,easing).setLength(distance)
      if (Math.abs(camera.position.length()-targetDistance) < targetDistance*0.01) {
        camera.position.setLength(targetDistance); targetDistance = 0
      }
    } else originM.copy(destinationM)
    const rebased = !originM.equals(previousOriginM)
    previousOriginM.copy(originM)
    const centred = lab.followId !== null ? lab.selected : focusId !== null ? lab.find(focusId) : undefined
    controls.minDistance = centred ? Math.max(1e-8,centred.radiusM/AU*1.25) : 1e-8
    controls.update(dt)
    if (camera.position.length()>=499 && placing===null && !drag && !targetDistance) {
      camera.position.setLength(420)
      changeScale(false)
    }
    camera.near = camera.position.length()*0.0001
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const selected = lab.selected
    arrow.position.copy(local(selected.positionM))
    const velocity = world(selected.velocityMps)
    arrow.visible = display.velocity && velocity.lengthSq() > 0
    if (arrow.visible) {
      const length = Math.min(0.28, velocity.length()*AU/150000)*camera.position.length()
      arrow.setDirection(velocity.normalize())
      arrow.setLength(length,0.13*length,0.06*length)
    }
    prediction.visible = lab.prediction.length > 1
    if (prediction.visible) {
      if (rebased || lab.prediction !== previousPath) {
        prediction.geometry.dispose()
        prediction.geometry = new T.BufferGeometry().setFromPoints(lab.prediction.map(local))
        prediction.computeLineDistances()
        previousPath = lab.prediction
      }
      prediction.material.dashSize = camera.position.length()*0.009
      prediction.material.gapSize = camera.position.length()*0.005
    }
    sky.position.copy(camera.position)
    galaxy.hidden = !display.galaxy
    if (display.galaxy) {
      const dir = camera.getWorldDirection(new T.Vector3())
      const transform = `translate(${(dir.x*12).toFixed(2)}%,${(dir.y*12).toFixed(2)}%) rotate(-21deg)`
      if (galaxy.style.transform !== transform) galaxy.style.transform = transform
    }
    const [star,other] = lab.bodies.filter(b=>b.luminosityW>0).sort((a,b)=>b.luminosityW-a.luminosityW)
    if (star) light.position.copy(local(star.positionM))
    else light.position.copy(local(primary.positionM)).add(new T.Vector3(1,.3,1))
    light.intensity = star && other ? 4.6*star.luminosityW/(star.luminosityW+other.luminosityW) : 4.6
    secondary.intensity = 4.6-light.intensity
    if (other) secondary.position.copy(local(other.positionM))
    const band = display.zone && !portrait && temperateBand(lab.bodies)
    zone.visible = !!band
    if (band) {
      zone.scale.setScalar(band.outerM/AU)
      zone.position.copy(local(band.star.positionM))
    }
    if (changed) for (const [id,item] of visuals) {
      if (lab.find(id)?.template !== item.template) { item.dispose(); visuals.delete(id) }
    }
    const occupied: {x:number;y:number;half:number}[] = []
    const ordered = [lab.selected, ...lab.bodies.filter(b => b.id !== lab.selectedId)]
    for (const body of ordered) {
      const { id } = body
      let item = visuals.get(id)
      if (!item) {
        item = createVisual(body,scene,host,smallSphere,art,() => select(id))
        visuals.set(id,item)
      }
      const { mesh, track, trail, label } = item
      if (changed) label.textContent = ui.name(body.name)
      const position = local(body.positionM)
      mesh.position.copy(position)
      const ndc = position.clone().project(camera)
      const distance = position.distanceTo(camera.position)
      const pixels = height / (2*Math.tan(camera.fov*Math.PI/360)*distance)
      const shrink = T.MathUtils.clamp(6 / camera.position.length(),0.45,1)
      const minSize = (body.luminosityW || body.template === BLACK_HOLE ? 22 : Math.min(16, 5 + Math.sqrt(body.radiusM/1e6)*1.6))*shrink
      const radius = Math.max(body.radiusM/AU,display.enhanced ? minSize/pixels : 0)
      item.radius = radius*pixels
      mesh.geometry = item.radius > 12 ? largeSphere : smallSphere
      mesh.scale.setScalar(radius)
      item.draw(lab.days,item.radius,display,light.position,camera)
      item.screen.set((ndc.x+1)*width/2,(1-ndc.y)*height/2)
      item.visible = Math.abs(ndc.x)<1 && Math.abs(ndc.y)<1 && Math.abs(ndc.z)<1
      const half = Math.min(width/2,Math.max(38,label.textContent!.length*3.9+10))
      const x = Math.max(half,Math.min(width-half,item.screen.x)), y=item.screen.y+item.radius+7
      const overlap = occupied.some(p => Math.abs(p.x-x)<p.half+half && Math.abs(p.y-y)<29)
      label.hidden = !display.labels || !item.visible || overlap || (portrait && id !== lab.selectedId)
      if (!label.hidden) {
        occupied.push({x,y,half})
        label.style.left = `${x}px`
        label.style.top = `${y}px`
        label.classList.toggle('chosen', id === lab.selectedId)
      }
      const partner = lab.bodies.length === 2 && body.luminosityW > 0 && lab.bodies.find(b=>b !== body && b.luminosityW > 0)
      const centre = partner || (body.template === 301 && lab.find(399)) || primary
      const fraction = centre.massKg/(centre.massKg+body.massKg)
      if (redrawOrbits || !track.geometry.hasAttribute('position')) {
        const points = body === centre ? [] : ellipse(body,centre)
        if (partner) for (const point of points) point.multiplyScalar(fraction)
        track.geometry.dispose()
        track.geometry = new T.BufferGeometry().setFromPoints(points)
      }
      track.position.copy(local(centre.positionM))
      if (partner) track.position.lerp(position,1-fraction)
      track.material.opacity = id === lab.selectedId ? 0.78 : 0.26
      track.visible = !portrait && display.orbits && track.geometry.getAttribute('position').count > 0
      const path = lab.history.get(id) ?? []
      trail.visible = !portrait && display.trails && path.length > 0
      if (path.length && (changed || lastDay !== lab.days || rebased)) {
        const attr = trail.geometry.getAttribute('position')
        path.forEach((p,i) => attr.setXYZ(i,...local(p).toArray()))
        attr.setXYZ(path.length,...position.toArray())
        attr.needsUpdate = true
        trail.geometry.setDrawRange(0,path.length+1)
      }
    }
    lastRevision = lab.revision
    if (redrawOrbits) orbitDay = lab.days
    lastDay = lab.days
    renderer.render(scene,camera)
    if (changed || performance.now()-lastUI > 100) { lastUI = performance.now(); update() }
  }
  renderer.setAnimationLoop(draw)
  return { overview, focus, frameNearby, select, display, place, explore, leaveMap,
    distanceM:()=>camera.position.length()*AU,
    setLocale(next:Locale) {
      ui=next; atlas?.setLocale(next)
      for (const body of lab.bodies) {
        const item=visuals.get(body.id)
        if (item) item.label.textContent=ui.name(body.name)
      }
    },
    flying: () => controls.autoRotate,
    fly() {
      if (!portrait) focus(true,true)
      controls.autoRotate = !controls.autoRotate
      controls.autoRotateSpeed = 1.1
      update()
    },
    isPlacing: () => placing !== null,
    zoom(factor: number) {
      if (atlas?.active) {atlas.zoom(factor);return}
      targetDistance = 0; camera.position.multiplyScalar(factor); controls.update()
    },
    dispose() {
      renderer.setAnimationLoop(null); timer.dispose(); controls.dispose(); atlas?.dispose(); abort.abort(); observer.disconnect()
      for (const item of visuals.values()) item.dispose()
      smallSphere.dispose(); largeSphere.dispose()
      art.dispose(); galaxy.remove()
      arrow.dispose(); prediction.geometry.dispose(); prediction.material.dispose()
      zone.geometry.dispose(); zone.material.dispose()
      sky.geometry.dispose(); sky.material.dispose(); renderer.dispose(); canvas.remove()
    },
  }
}
