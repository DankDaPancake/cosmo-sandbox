import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {randomSource} from '../core/random'
import {LIGHT_YEAR_M} from '../core/units'
import type {Locale} from '../i18n'
import {regions,neighborhood,spiral,type Site} from '../data/atlas'
import {sub,type Vec} from '../physics/gravity'

const map = ([x,y,z]:Vec)=>new T.Vector3(x,z,-y)

function starField(galactic:boolean,seed:number) {
  const random = randomSource(seed)
  const positions:number[] = [], colors:number[] = []
  const palette = [0xffbd87,0xffe3bd,0xa2cfff,0x7b94ff,0xcbb6ff].map(c=>new T.Color(c))
  for (let i=0;i<(galactic ? 52000 : 3400);i++) {
    const core = galactic && i<7500
    if (galactic) {
      const r = core ? 100+random()**1.8*9200 : 4500+random()*45000
      const spread = (random()+random()+random()-1.5)*(i%5===0 ? 2 : .42)
      const [x,y] = spiral(r,i%4,spread)
      positions.push(x,(random()+random()-1)*(core ? 4800 : 1600),-y)
    } else {
      positions.push(...new T.Vector3().setFromSphericalCoords(270,Math.acos(2*random()-1),random()*Math.PI*2).toArray())
    }
    const color = palette[core ? i%2 : Math.floor(random()*5)]!
    const intensity = .1+random()**3*.9
    colors.push(color.r*intensity,color.g*intensity,color.b*intensity)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return new T.Points(geometry,new T.PointsMaterial({size:galactic ? 1.55 : 1.25,sizeAttenuation:false,
    vertexColors:true,transparent:true,opacity:galactic ? .31 : .7,blending:T.AdditiveBlending,depthWrite:false}))
}

function galaxy() {
  const group = new T.Group(), random = randomSource(513)
  group.add(starField(true,513))
  const canvas = document.createElement('canvas'); canvas.width=canvas.height=128
  const ctx = canvas.getContext('2d')!, gradient = ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#fff'); gradient.addColorStop(.4,'#ffffff55'); gradient.addColorStop(1,'#ffffff00')
  ctx.fillStyle=gradient; ctx.fillRect(0,0,128,128)
  const texture = new T.CanvasTexture(canvas)
  // Batch the nebulae by size; a point spans size * viewportHeight / (2 * depth).
  const palette=[0x8970ed,0xee4788,0x396dff].map(c=>new T.Color(c))
  for (const diameter of [28000,4800,7800,10500]) {
    const core=diameter===28000, positions:T.Vector3[]=[], colors:number[]=[]
    for (let i=0;i<(core ? 1 : 106);i++) {
      const color=core ? new T.Color(0xffb26e) : palette[Math.floor(random()*3)]!
      colors.push(...color.toArray())
      positions.push(core ? new T.Vector3() : map(spiral(5400+random()*40800,i%4,(random()-.5)*.3)))
    }
    const geometry=new T.BufferGeometry().setFromPoints(positions)
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    group.add(new T.Points(geometry,new T.PointsMaterial({map:texture,vertexColors:true,
      size:diameter/Math.tan(43*Math.PI/360),transparent:true,opacity:core ? .6 : .25,
      depthWrite:false,blending:T.AdditiveBlending})))
  }
  return {group,dispose(){texture.dispose()}}
}

// The map shares the local renderer and animation loop, but has its own origin in light years.
export function atlasScene(host:HTMLElement,canvas:HTMLCanvasElement,renderer:T.WebGLRenderer,
  onPick:(site:Site)=>void,changeScale:(galactic:boolean)=>void,ui:Locale) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(43,1,.001,500000)
  const controls = new OrbitControls(camera,canvas)
  controls.enablePan=false; controls.enabled=false
  const scale = document.createElement('span'); scale.className='map-scale'; host.append(scale)
  const markers:HTMLButtonElement[] = []
  const local = new T.Group()
  const rings = new T.LineBasicMaterial({color:0x72bcec,transparent:true,opacity:.21})
  for (const radius of [5,10,15]) {
    const points = Array.from({length:160},(_,i)=>new T.Vector3(radius*Math.sin(i*Math.PI/80),0,radius*Math.cos(i*Math.PI/80)))
    local.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(points),rings))
  }
  scene.add(local)
  let disk:ReturnType<typeof galaxy>|undefined, sky:ReturnType<typeof starField>|undefined
  let region=-1, wide=false, active=false, selected:Site, list:Site[]=[]
  let goal=0, startDistance=0, elapsed=0, duration=0
  const focus = new T.Vector3(), startFocus = new T.Vector3()
  let aspectFactor=1
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const position = (site:Site)=>map(wide ? site.positionLy : sub(site.positionLy,regions[region]!.positionLy))
  function setLocale(next:Locale) {
    ui=next
    markers.forEach((el,i)=>{
      const name=ui.name(list[i]!.name)
      el.textContent=name
      el.setAttribute('aria-label',`${ui.t('Select','Chọn')} ${name}`)
    })
  }
  function animate(distance:number,centre:T.Vector3,seconds:number) {
    startDistance = controls.getDistance(); goal=distance; elapsed=0; duration=reduced.matches ? 0 : seconds
    startFocus.copy(controls.target); focus.copy(centre)
  }
  controls.addEventListener('start',()=>{goal=0})
  function fitViewport(factor:number) {
    aspectFactor=factor
    controls.minDistance=(wide ? 8000 : .005)*factor
    controls.maxDistance=(wide ? 450000 : 160)*factor
    camera.far=(wide ? 600000 : 500)*factor
  }
  function overview(seconds:number) {
    animate((wide ? 150000 : 43)*aspectFactor,new T.Vector3(),seconds)
  }
  function show(site:Site,galactic:boolean) {
    selected=site
    controls.enabled=true; scale.hidden=false
    if (active && wide===galactic && (wide || region===site.region)) {
      const target=wide ? regions[site.region]! : site
      // The last projection hides markers outside the usable viewport.
      if (markers[list.findIndex(s=>s.id===target.id)]?.hidden) overview(.4)
      return
    }
    active=true; wide=galactic
    if (wide && !disk) {disk=galaxy(); scene.add(disk.group)}
    if (disk) disk.group.visible=wide
    if (site.region!==region) {
      if (sky) { local.remove(sky); sky.material.dispose(); sky.geometry.dispose() }
      sky=starField(false,site.region+430); local.add(sky)
    }
    region=site.region; local.visible=!wide
    list=wide ? regions : neighborhood(region)
    markers.splice(0).forEach(el=>el.remove())
    for (const s of list) {
      const el=document.createElement('button')
      el.className='map-marker'; el.hidden=true
      el.onclick=()=>onPick(s); host.append(el); markers.push(el)
    }
    setLocale(ui)
    fitViewport(Math.max(1,host.clientHeight/Math.max(1,host.clientWidth)))
    controls.target.copy(position(regions[region]!))
    camera.position.set(-.16,1,.56).setLength((wide ? 12000 : 2)*aspectFactor).add(controls.target)
    controls.update()
    overview(.68)
  }
  function draw(dt:number) {
    const w=host.clientWidth,h=host.clientHeight
    if (!w || !h) return
    const fit=Math.max(1,h/w)
    if (fit!==aspectFactor) {
      camera.position.sub(controls.target).multiplyScalar(fit/aspectFactor).add(controls.target)
      startDistance*=fit/aspectFactor; goal*=fit/aspectFactor; fitViewport(fit)
    }
    if (goal) {
      elapsed+=dt
      const t=duration ? Math.min(1,elapsed/duration) : 1, f=t*t*(3-2*t)
      const d=startDistance*(goal/startDistance)**f
      camera.position.sub(controls.target).setLength(d)
      controls.target.lerpVectors(startFocus,focus,f)
      camera.position.add(controls.target)
      if (t===1) goal=0
    }
    controls.update(dt)
    const distance=controls.getDistance()
    if (!goal && ((!wide && distance>=controls.maxDistance*.999) || (wide && distance<controls.minDistance*1.0125))) changeScale(!wide)
    camera.aspect=w/h; camera.near=distance*.0001
    camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    const text=`${ui.t('Distance','Cự ly')} · ${ui.distance(distance*LIGHT_YEAR_M)}`
    if (scale.textContent!==text) scale.textContent=text
    const occupied:T.Vector2[]=[]
    const chosen=wide ? regions[selected.region]! : selected
    const order=[chosen,...list.filter(s=>s.id!==chosen.id)]
    for (const s of order) {
      const el=markers[list.findIndex(v=>v.id===s.id)]!
      const v=position(s).project(camera), p=new T.Vector2((1+v.x)*w/2,(1-v.y)*h/2)
      el.hidden=Math.abs(v.z)>1 || p.x<12 || p.x>w-12 || p.y<15 || p.y>h-38
      if (el.hidden) continue
      el.classList.toggle('target',s.id===chosen.id)
      const compact=occupied.some(o=>Math.abs(o.x-p.x)<(w<510 ? 104 : 120) && Math.abs(o.y-p.y)<38)
      el.classList.toggle('dot',compact)
      if (!compact) occupied.push(p)
      el.style.left=`${p.x}px`; el.style.top=`${p.y}px`
    }
    renderer.render(scene,camera)
  }
  function hide() {
    active=controls.enabled=false; scale.hidden=true
    markers.forEach(el=>{el.hidden=true})
  }
  return {show,draw,hide,setLocale, get active(){return active},
    zoom(factor:number){goal=0;camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target); controls.update()},
    dispose(){
      controls.dispose(); markers.forEach(el=>el.remove()); scale.remove(); disk?.dispose()
      scene.traverse(obj=>{if (obj instanceof T.Points || obj instanceof T.Line) {obj.geometry.dispose(); obj.material.dispose()}})
    },
  }
}
