import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Stroke } from './stroke.js'

const { randFloat: random } = T.MathUtils

// A brushed steel plate. Each tooth has a dark opening, a rolled cutting
// lip and a shallow ramp that reflects the long highlights on the metal.
function steel(perforated = false, width = 1) {
  return new T.ShaderMaterial({
    uniforms: { punched: { value: perforated }, width: { value: width } },
    vertexShader: `
      varying vec3 p, n, v;
      void main(){
        p = position;
        #ifdef USE_INSTANCING
          p = (instanceMatrix * vec4(position,1.)).xyz;
        #endif
        n = normalMatrix * normal;
        vec4 mv = modelViewMatrix * vec4(p,1.);
        v = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform bool punched;
      uniform float width;
      varying vec3 p, n, v;
      float sq(float x) { return x*x; }
      void main(){
        vec3 r = reflect(-normalize(v),normalize(n));
        float a = r.y*5. + r.x*2.7 + p.x*.84 + p.y*.31;
        float metal = .31+.16*sin(a*2.)+.07*sin(a*5.)+.43*pow(max(0.,cos(a*3.1)),12.);
        float brush = fract(sin(dot(floor(p.xy*vec2(23.,420.)),vec2(13.13,42.57)))*945.51);
        metal += (brush-.5)*.084;
        if(punched && p.z > .034 && abs(p.x)<2.42 && abs(p.y)<1.07) {
          vec2 uv = p.xy * vec2(1.,width) / vec2(.434,.297);
          float row = floor(uv.y+.5);
          uv.x += .5*mod(row,2.);
          if (abs(floor(uv.x+.5)-.5*mod(row,2.)) <= 5.) {
          vec2 q = (fract(uv+.5)-.5) * vec2(2.85,2.52);
          float d = length(q);
          float aa = max(.013,fwidth(d)*.62);
          float inside = 1.-smoothstep(.85-aa,.85+aa,d);
          float gloss = exp(-sq((d-.93)*9.));
          // Looking down the stroke, the opening is on the handle side.
          q.x = -q.x;
          float edge = 1.-smoothstep(.02,.12,abs(q.x+.08));
          float ramp = .20+.6*sq(q.y)+.11*sin(q.y*13.+.5)+.46*edge;
          float hole = .009+.026*sq(q.y)+.045*max(0.,q.x);
          float tooth = mix(hole,ramp,smoothstep(-aa,aa,q.x+.06-.29*sq(q.y)));
          metal = mix(metal,tooth,inside) + gloss*(.24-.31*q.y);
          metal *= 1.-.56*exp(-sq((d-1.05)*12.));
          }
        }
        vec3 tint = mix(vec3(.64,.77,1.),vec3(1.,.96,.89),smoothstep(-.8,.85,r.y));
        gl_FragColor = vec4(tint*metal,1.);
        #include <colorspace_fragment>
      }`
  })
}

// Raised half-domes taper down towards the foot (-X). The open,
// sharpened edge faces the handle (+X) where the potato starts.
function teeth(width) {
  const shape = new T.BufferGeometry()
  const points = [], indices = []
  for (let i=0;i<=8;i++) {
    const a = i*Math.PI/16
    for (let j=0;j<=16;j++) {
      const t = j*Math.PI/16
      points.push(.012-.146*Math.sin(a),.106*Math.cos(t)*Math.cos(a),
        .039+.063*Math.sin(t)*Math.cos(a))
      const k = i*17+j
      if (i<8 && j<16) indices.push(k,k+17,k+1,k+1,k+17,k+18)
    }
  }
  shape.setAttribute('position',new T.Float32BufferAttribute(points,3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  const lips = new T.InstancedMesh(shape,steel(),192)
  const matrix = new T.Matrix4()
  lips.count = 0
  for (let row=-Math.floor(1.07*width/.297);row<=1.07*width/.297;row++) {
    const stagger = Math.abs(row%2)*.5
    for (let col=-5+stagger;col<=5;col++) {
      lips.setMatrixAt(lips.count++,matrix.makeTranslation(col*.434,row*.297,0))
    }
  }
  return lips
}

function buildTool(lanes) {
  const width = 1 + .55*(lanes-1)
  const tool = new T.Group()
  const chrome = steel()
  const grip = new T.MeshStandardMaterial({ color: 0x242934, roughness: .48 })
  function part(w,h,d,r,x,y,z,material) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w,h,d,4,r),material)
    mesh.position.set(x,y,z)
    tool.add(mesh)
    return mesh
  }
  part(5.24,2.42,.08,.04,0,0,0,steel(true,width)).scale.y = width
  tool.add(teeth(width))
  for (const sign of [-1,1]) {
    part(5.32,.154,.18,.074,0,sign*1.193*width,0,chrome)
    part(.16,2.44*width,.15,.07,sign*2.59,0,0,chrome)
    part(.065,2.28*width,.07,.032,sign*2.47,0,.033,chrome)
  }
  part(.24,2.55*width,.235,.098,-2.69,0,0,grip)
  part(.53,.64,.27,.12,2.8,0,0,chrome)
  part(1.84,.77,.48,.23,3.8,0,0,grip)
  part(.12,.79,.51,.055,2.99,0,0,chrome)
  part(.066,.76,.49,.032,3.14,0,0,new T.MeshStandardMaterial({color:0xe9a94f}))
  for (let i=0;i<7;i++) part(.045,.6,.482,.022,3.4+.12*i,0,0,grip)
  const loop = new T.Mesh(new T.TorusGeometry(.23,.051,12,40),chrome)
  loop.position.x = 4.77
  tool.add(loop)
  return tool
}

// Sweep a flattened, rounded cross-section along a twisting strip. The
// three meshes share one draw call each, even during a long stroke.
function ribbon(curl, twist) {
  const shape = new T.BufferGeometry()
  const vertices = [], indices = [], colors = []
  for (let i=0; i<=16; i++) {
    const u = i/16 - .5
    const a = u*curl, b = u*twist
    const radius = (1 - .84*(2*u)**6) * (1+.075*Math.sin(29*u+twist))
    for (let j=0; j<8; j++) {
      const t = j*Math.PI/4
      const w = (.11+.013*Math.sin(22*u))*Math.cos(t)*radius
      const h = .056*Math.sin(t)*radius
      const offset = w*Math.sin(b) + h*Math.cos(b)
      vertices.push(Math.sin(a)*(1/curl-offset), (1-Math.cos(a))/curl+Math.cos(a)*offset, w*Math.cos(b)-h*Math.sin(b))
      // A ragged strip of skin runs down one side of some cuts.
      const rind = twist > 2 && Math.cos(t) > .67+.14*Math.sin(i*3) ? .65 : 0
      const grain = .94+.06*Math.sin(i*4+j*.7)
      colors.push(grain-rind*.45,grain-rind,grain*.95-rind*1.23)
      if (i===16) continue
      const k = i*8+j, next = i*8+(j+1)%8
      indices.push(k,k+8,next, next,k+8,next+8)
    }
  }
  for (let j=1; j<7; j++) indices.push(0,j,j+1, 128,129+j,128+j)
  shape.setIndex(indices)
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  shape.computeVertexNormals()
  return shape
}

function shavings() {
  const mesh = new T.Group()
  const material = new T.MeshStandardMaterial({roughness:.36, vertexColors:true, side:T.DoubleSide})
  const batches = [[.85,1.3],[2.6,-1.7],[4.9,2.1],[1.6,-.6]].map(([curl,twist]) => {
    const strips = new T.InstancedMesh(ribbon(curl,twist),material,64)
    strips.frustumCulled = false
    strips.count = 0
    mesh.add(strips)
    return strips
  })
  const pieces = []
  const temp = new T.Object3D()
  const color = new T.Color()
  const down = new T.Vector3()
  function emit(x,y,peel) {
    const skin = Math.random() < peel
    const length = random(.38,.93) * (skin ? .7 : 1)
    const row = Math.round((y+random(-.48,.48))/.297)
    const stagger = Math.abs(row%2)*.5
    const hole = (Math.round(x/.434-stagger)+stagger)*.434
    pieces.push({
      mesh: batches[Math.floor(Math.random()*3)],
      position: new T.Vector3(hole,row*.297,-.12),
      speed: new T.Vector3(random(-1.55,.65),random(-1.5,.9),random(-3.75,-2.1)),
      spin: random(-4,4), phase: random(0,6.28), age: 0,
      scale: new T.Vector3(length,random(.39,.66),random(.44,.77)),
      tint: skin ? 0xd58a46 : Math.random() < .5 ? 0xffe6a1 : 0xfff1cf
    })
  }
  function update(dt,tilt) {
    down.set(0,-2.35,0).applyQuaternion(tilt.clone().invert())
    for (const batch of batches) batch.count = 0
    for (let i=pieces.length-1;i>=0;i--) {
      const piece = pieces[i]
      piece.age += dt
      if (piece.age>2.65 || piece.mesh.count>=piece.mesh.instanceMatrix.count) { pieces.splice(i,1); continue }
      piece.speed.addScaledVector(down,dt)
      piece.position.addScaledVector(piece.speed,dt)
      temp.position.copy(piece.position)
      const t = piece.spin*piece.age
      temp.rotation.set(t*.6+piece.phase,t*.7+.32*Math.sin(piece.age*5),t+piece.phase)
      temp.scale.copy(piece.scale).multiplyScalar(Math.min(1,piece.age*12,(2.65-piece.age)*2))
      temp.updateMatrix()
      piece.mesh.setMatrixAt(piece.mesh.count,temp.matrix)
      piece.mesh.setColorAt(piece.mesh.count++,color.setHex(piece.tint))
    }
    for (const batch of batches) {
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
  }
  return { mesh, emit, update, clear: () => { pieces.length = 0 } }
}

export function makeGrater(potato,onComplete) {
  const rig = new T.Group()
  let tool, lanes = 0, speed = 1, release = false
  const chips = shavings()
  // Share the baked maps and mesh between lanes. A coarser index is
  // enough for the smaller on-board potatoes.
  let geometry = potato.geometry
  if (geometry.attributes.position?.count === 257*385) {
    geometry = new T.BufferGeometry()
    geometry.setAttribute('position',potato.geometry.attributes.position)
    geometry.setAttribute('uv',potato.geometry.attributes.uv)
    const index = []
    for (let y=0;y<384;y+=2) for (let x=0;x<256;x+=2) {
      const a = y*257+x, b = a+514
      index.push(a,b,a+2,b,b+2,a+2)
    }
    geometry.setIndex(index)
  }
  const spuds = [], shadows = []
  const light = new T.DirectionalLight(0xfff5df,2.9)
  light.position.set(-2,4,5)
  const bounce = new T.HemisphereLight(0xfff8e9,0x899ac8,1.52)
  const shadow = new T.Mesh(new T.PlaneGeometry(3.35,2.1), new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.023,.011,.006,.88*(1.-smoothstep(.06,.49,distance(v,vec2(.5)))));}`
  }))
  rig.add(chips.mesh,light,bounce)
  function configure(count, strength) {
    speed = strength
    if (lanes === count) return
    if (tool) {
      rig.remove(tool)
      const materials = new Set()
      tool.traverse(obj => {
        if (!obj.isMesh) return
        obj.geometry.dispose()
        if (obj.isInstancedMesh) obj.dispose()
        materials.add(obj.material)
      })
      for (const material of materials) material.dispose()
    }
    lanes = count
    tool = buildTool(lanes)
    rig.add(tool)
    while (spuds.length < lanes) {
      const material = potato.material.clone()
      for (const key of ['skin','relief','tint']) material.uniforms[key] = potato.material.uniforms[key]
      const spud = new T.Mesh(geometry,material)
      spuds.push(spud)
      shadows.push(shadow.clone())
      rig.add(spud,shadows.at(-1))
    }
    for (let i=0;i<spuds.length;i++) spuds[i].visible = shadows[i].visible = i<lanes
    orient()
  }
  rig.visible = false
  let stroke, pixels, sequence = 0, drop = 0, remainder = 0, bite = 0
  configure(1,1)
  function resize(w,h,units,portrait) {
    const angle = portrait ? .87 : .39
    // Leave the lower left clear for the chapter text on landscape screens.
    const cap = portrait ? (h < 740 ? .29 : .41) : (h < 560 ? .52 : .635)
    const scale = Math.min(units*(w/h)/(portrait ? 6.85+.82*(lanes-1) : 11.1),cap)
    pixels = Math.min(42,Math.min(w,h)*.068)
    rig.scale.setScalar(scale)
    rig.rotation.set(-.84,0,angle,'ZYX')
    const offset = portrait ? 0 : T.MathUtils.clamp((w/h-.55)*.76,0,1.05)
    rig.position.set(offset-.87*scale*Math.cos(angle), (portrait ? (h < 740 ? .66 : .49) : .29) - .87*scale*Math.sin(angle),0)
  }
  function fresh(atFoot = false) {
    stroke = new Stroke(atFoot)
    release = false
    remainder = bite = 0
    drop = atFoot ? 0 : .26
    sequence++
    orient()
  }
  function orient() {
    spuds.forEach((spud,i) => {
      spud.rotation.set((sequence+i)*1.73,.11,-.19+.13*i,'ZYX')
      spud.material.uniforms.up.value.set(0,0,1).applyQuaternion(spud.quaternion.clone().invert())
    })
  }
  function laneY(i) { return (i-(lanes-1)/2)*1.68 }
  function rub(dx,dy,boost = 1) {
    release = false
    return grate(stroke.move(dx,dy,pixels,speed*boost))
  }
  function drive(step,boost) {
    release = false
    return grate(stroke.slide(step,boost))
  }
  function grate(distance) {
    if (!distance) { bite = 0; return 0 }
    drop = 0
    bite = 1
    const density = 4/Math.sqrt(lanes)
    remainder += distance*density
    while (remainder>=1) {
      remainder--
      for (let i=0;i<lanes;i++) chips.emit(stroke.x + remainder/density,laneY(i),stroke.progress<.15 ? .35 : .04)
    }
    if (stroke.progress>=1) {
      // Keep the new potato at the foot until the hand returns. Repeated
      // down events from this stroke must not cut the next potato.
      fresh(true)
      onComplete()
    }
    return distance
  }
  function update(dt,reduced) {
    if (release) stroke.slide(reduced ? -1 : -dt*6)
    const {x,progress} = stroke
    drop = Math.max(0,drop-dt)
    bite = Math.max(0,bite-dt*9)
    // Catch briefly on each row of teeth, then slip over the lip.
    const tooth = x*2*Math.PI/.434
    const pressure = reduced ? 0 : bite
    const contact = x - .046*pressure*Math.sin(tooth)
    const elevation = reduced ? 0 : 1.15*(drop/.26)**2 + .018*pressure*(1+Math.cos(tooth))
    const scale = (lanes===1 ? .81 : .72)*(1-.32*progress)
    const cut = -.92+1.79*progress
    for (let i=0;i<lanes;i++) {
      const spud = spuds[i], shade = shadows[i], y = laneY(i)
      spud.scale.setScalar(scale)
      spud.position.set(contact,y,.092-cut*scale+elevation)
      spud.material.uniforms.cut.value = cut
      shade.position.set(contact+.09,y-.05,.043)
      shade.scale.setScalar(scale*(1-progress*.47))
      shade.rotation.z = spud.rotation.z
    }
    chips.update(dt,rig.quaternion)
  }
  function enter() {
    chips.clear()
    if (!stroke) fresh()
  }
  return {
    rig,resize,rub,drive,configure,update,fresh,enter,
    release() { release = true },
    get progress() { return stroke.progress },
    get position() { return stroke.position }
  }
}
