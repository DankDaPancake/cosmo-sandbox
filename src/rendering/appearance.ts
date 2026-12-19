import * as T from 'three'
import { corona } from './scene'
import { randomSource } from '../core/random'
import { BLACK_HOLE, DEBRIS, NEUTRON, WHITE_DWARF } from '../data/catalog'

// Approximate sidereal hours (signed for retrograde spin) and axial tilt in degrees.
const spin: Record<number,[number,number]> = {
  10:[609,7.25],199:[1407.6,0],299:[-5832.5,2.64],399:[23.934,23.44],301:[655.72,6.68],
  499:[24.62,25.19],599:[9.925,3.13],699:[10.66,26.73],799:[-17.24,82.23],899:[16.11,28.32],
}
export const layers = { atmosphere:'Khí quyển', clouds:'Mây', rings:'Vành đai', galaxy:'Ngân Hà', glow:'Hào quang', bloom:'Quầng sáng', zone:'Vùng ôn hòa (một sao)' }
export type Layers = Record<keyof typeof layers,boolean>

function haze(color: string) {
  return new T.ShaderMaterial({
    uniforms: { tint: { value:new T.Color(color) }, sun: { value:new T.Vector3() } },
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader: `varying vec3 n; varying vec3 eye;
      void main(){
        n = normalMatrix * normal;
        vec4 v = modelViewMatrix * vec4(position,1.);
        eye = -v.xyz;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `uniform vec3 tint; uniform vec3 sun; varying vec3 n; varying vec3 eye;
      void main(){
        float rim = 1.0 - max(dot(normalize(n),normalize(eye)),0.0);
        float day = smoothstep(-.35,.55,dot(normalize(n),sun));
        gl_FragColor = vec4(tint, pow(rim,3.)*(.19+day*.85));
        #include <colorspace_fragment>
      }`,
  })
}

function saturnRings() {
  const group = new T.Group()
  const random = randomSource()
  const bands = [[1.23,1.51,0.26],[1.53,1.94,0.88],[2.01,2.18,0.64],[2.20,2.27,0.49]] as const
  for (const [inner,outer,opacity] of bands) {
    const geometry = new T.RingGeometry(inner,outer,96,24)
    const colors:number[] = []
    for (let i=0;i<=24;i++) {
      const color = new T.Color(0xffdfaa).multiplyScalar(0.36+random()*.59)
      for (let j=0;j<=96;j++) colors.push(...color.toArray())
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const ring = new T.Mesh(geometry,new T.MeshBasicMaterial({ vertexColors:true,transparent:true,opacity,side:T.DoubleSide,depthWrite:false }))
    ring.rotation.x = Math.PI/2
    group.add(ring)
  }
  return group
}

// Blur a luminous disc once at several scales instead of filtering the whole frame.
function bloomMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.globalCompositeOperation = 'lighter'
  for (const blur of [5,18,44]) {
    ctx.filter = `blur(${blur}px)`
    ctx.fillStyle = '#ffad4480'
    ctx.beginPath(); ctx.arc(256,256,128,0,Math.PI*2); ctx.fill()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function appearance() {
  const maps = new Map<string,T.Texture>()
  const loader = new T.TextureLoader()
  function texture(name:string) {
    let tex = maps.get(name)
    if (!tex) {
      tex = loader.load(`${import.meta.env.BASE_URL}maps/${name}.webp`)
      if (name !== 'clouds') tex.colorSpace = T.SRGBColorSpace
      tex.wrapS = T.RepeatWrapping
      maps.set(name,tex)
    }
    return tex
  }
  const glow = corona()
  glow.colorSpace = T.SRGBColorSpace
  const bloom = new T.SpriteMaterial({map:bloomMap(),blending:T.AdditiveBlending,depthWrite:false})
  const shell = new T.SphereGeometry(1,64,40)
  const rings = saturnRings()
  const cloudMaterial = new T.MeshPhongMaterial({ alphaMap:texture('clouds'),transparent:true,opacity:.93,depthWrite:false })
  const haloMaterial = new T.SpriteMaterial({map:glow, blending:T.AdditiveBlending,depthWrite:false,opacity:.65})
  function planet(template:number, color:string, sphere:T.SphereGeometry) {
    const compact = template === NEUTRON || template === WHITE_DWARF
    const star = template === 10 || compact
    const hole = template === BLACK_HOLE
    const map = hole || compact ? null : texture(String(template === DEBRIS ? 301 : template))
    const material = star || hole ? new T.MeshBasicMaterial({map,color:hole ? '#010105' : compact ? color : '#ffffff'}) : new T.MeshPhongMaterial({
      map, shininess:template === 399 ? 22 : 4, specular:template === 399 ? 0x182637 : 0x060606,
      emissive:color, emissiveIntensity:.014,
    })
    const mesh = new T.Mesh(sphere,material)
    const [hours,tilt] = spin[template] ?? [24,0]
    mesh.rotation.order = 'ZYX'
    mesh.rotation.z = T.MathUtils.degToRad(tilt)
    const halo = star ? new T.Sprite(haloMaterial) : null
    const disc = star ? new T.Sprite(bloom) : null
    if (disc) { disc.scale.setScalar(4.1); mesh.add(disc) }
    if (halo) { halo.scale.setScalar(12); mesh.add(halo) }
    const ring = template === 699 ? rings.clone() : null
    const rim = hole ? new T.Mesh(new T.RingGeometry(1.04,1.095,96),new T.MeshBasicMaterial({color,side:T.DoubleSide})) : null
    if (rim) mesh.add(rim)
    const clouds = template === 399 ? new T.Mesh(shell,cloudMaterial) : null
    const air = [299,399,499,599,699,799,899].includes(template) ? new T.Mesh(shell,haze(color)) : null
    if (ring) mesh.add(ring)
    if (clouds) { clouds.scale.setScalar(1.012); mesh.add(clouds) }
    if (air) { air.scale.setScalar(1.04); air.renderOrder=2; mesh.add(air) }
    return {mesh,
      draw(days:number, px:number, layers:Layers, light:T.Vector3, camera:T.Camera) {
        mesh.rotation.y = (days*24/hours%1)*Math.PI*2 + (template===399 ? 1.36 : 0)
        if (rim) rim.quaternion.copy(mesh.quaternion).invert().multiply(camera.quaternion)
        if (halo) halo.visible = layers.glow
        if (disc) disc.visible = layers.bloom
        if (ring) ring.visible = layers.rings && px>12
        if (clouds) { clouds.visible = layers.clouds && px>12; clouds.rotation.y = days*.19 }
        if (air) {
          air.visible = layers.atmosphere && px>12
          if (air.visible) air.material.uniforms.sun!.value.subVectors(light,mesh.position).transformDirection(camera.matrixWorldInverse)
        }
      },
      dispose() { material.dispose(); air?.material.dispose(); rim?.geometry.dispose(); rim?.material.dispose() },
    }
  }
  return {planet,
    dispose() {
      for (const tex of maps.values()) tex.dispose()
      bloom.map?.dispose(); bloom.dispose(); shell.dispose(); cloudMaterial.dispose()
      haloMaterial.dispose(); glow.dispose()
      for (const ring of rings.children) if (ring instanceof T.Mesh) { ring.geometry.dispose(); ring.material.dispose() }
    },
  }
}
