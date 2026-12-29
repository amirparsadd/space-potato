import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Stroke } from './stroke.js'

const { randFloat: random } = T.MathUtils

// A brushed steel plate. Each tooth has a dark opening, a rolled cutting
// lip and a shallow ramp that reflects the long highlights on the metal.
function steel(perforated = false) {
  return new T.ShaderMaterial({
    uniforms: { punched: { value: perforated } },
    vertexShader: `
      varying vec3 p, n, v;
      void main(){
        p = position;
        n = normalMatrix * normal;
        vec4 mv = modelViewMatrix * vec4(position,1.);
        v = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform bool punched;
      varying vec3 p, n, v;
      float sq(float x) { return x*x; }
      void main(){
        vec3 r = reflect(-normalize(v),normalize(n));
        float a = r.y*5. + r.x*2.7 + p.x*.84 + p.y*.31;
        float metal = .31+.16*sin(a*2.)+.07*sin(a*5.)+.43*pow(max(0.,cos(a*3.1)),12.);
        float brush = fract(sin(dot(floor(p.xy*vec2(23.,420.)),vec2(13.13,42.57)))*945.51);
        metal += (brush-.5)*.084;
        if(punched && p.z > .034 && abs(p.x)<2.42 && abs(p.y)<1.07) {
          vec2 uv = p.xy / vec2(.434,.297);
          float row = floor(uv.y+.5);
          uv.x += .5*mod(row,2.);
          if (abs(floor(uv.x+.5)-.5*mod(row,2.)) <= 5.) {
          vec2 q = (fract(uv+.5)-.5) * vec2(2.85,2.52);
          float d = length(q);
          float aa = max(.013,fwidth(d)*.62);
          float inside = 1.-smoothstep(.85-aa,.85+aa,d);
          float gloss = exp(-sq((d-.93)*9.));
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

function buildTool() {
  const tool = new T.Group()
  const chrome = steel()
  const grip = new T.MeshStandardMaterial({ color: 0x242934, roughness: .48 })
  function part(w,h,d,r,x,y,z,material) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w,h,d,4,r),material)
    mesh.position.set(x,y,z)
    tool.add(mesh)
    return mesh
  }
  part(5.24,2.42,.08,.04,0,0,0,steel(true))
  for (const sign of [-1,1]) {
    part(5.32,.154,.18,.074,0,sign*1.193,0,chrome)
    part(.16,2.44,.15,.07,sign*2.59,0,0,chrome)
    part(.065,2.28,.07,.032,sign*2.47,0,.033,chrome)
  }
  part(.24,2.55,.235,.098,-2.69,0,0,grip)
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
    const radius = 1 - .66*(2*u)**6
    for (let j=0; j<8; j++) {
      const t = j*Math.PI/4
      const w = (.09+.012*Math.sin(22*u))*Math.cos(t)*radius
      const h = .033*Math.sin(t)*radius
      const offset = w*Math.sin(b) + h*Math.cos(b)
      vertices.push(Math.sin(a)*(1/curl-offset), (1-Math.cos(a))/curl+Math.cos(a)*offset, w*Math.cos(b)-h*Math.sin(b))
      colors.push(1, .95+.05*Math.sin(t), .87+.13*Math.sin(t))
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
  const material = new T.MeshStandardMaterial({roughness:.55, vertexColors:true, side:T.DoubleSide})
  const batches = [[1.1,1.3],[2.5,-1.7],[4.6,2.1]].map(([curl,twist]) => {
    const strips = new T.InstancedMesh(ribbon(curl,twist),material,128)
    strips.frustumCulled = false
    strips.count = 0
    mesh.add(strips)
    return strips
  })
  const pieces = []
  const temp = new T.Object3D()
  const color = new T.Color()
  const down = new T.Vector3()
  function emit(x,peel) {
    const skin = Math.random() < peel
    const length = random(.24,.68) * (skin ? .75 : 1)
    pieces.push({
      mesh: batches[Math.floor(Math.random()*3)],
      position: new T.Vector3(Math.round(x/.434)*.434, Math.round(random(-2,2))*.297,-.12),
      speed: new T.Vector3(random(-1.85,.35),random(-1.35,.8),random(-2.8,-1.4)),
      spin: random(-6,6), phase: random(0,6.28), age: 0,
      scale: new T.Vector3(length,random(.28,.5),random(.32,.54)),
      tint: skin ? 0xb46a32 : Math.random() < .5 ? 0xffe6a1 : 0xfff1cf
    })
  }
  function update(dt,tilt) {
    down.set(0,-2.35,0).applyQuaternion(tilt.clone().invert())
    for (const batch of batches) batch.count = 0
    for (let i=pieces.length-1;i>=0;i--) {
      const piece = pieces[i]
      piece.age += dt
      if (piece.age>3 || piece.mesh.count>=128) { pieces.splice(i,1); continue }
      piece.speed.addScaledVector(down,dt)
      piece.position.addScaledVector(piece.speed,dt)
      temp.position.copy(piece.position)
      const t = piece.spin*piece.age
      temp.rotation.set(t*.6+piece.phase,t*.7,t+piece.phase)
      temp.scale.copy(piece.scale).multiplyScalar(Math.min(1,(3-piece.age)*2))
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
  const tool = buildTool()
  const chips = shavings()
  const spud = potato.clone()
  spud.material = potato.material.clone()
  const light = new T.DirectionalLight(0xfff5df,2.9)
  light.position.set(-2,4,5)
  const bounce = new T.HemisphereLight(0xfff8e9,0x899ac8,1.52)
  const shadow = new T.Mesh(new T.PlaneGeometry(3.35,2.1), new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.023,.011,.006,.88*(1.-smoothstep(.06,.49,distance(v,vec2(.5)))));}`
  }))
  rig.add(tool,spud,chips.mesh,shadow,light,bounce)
  rig.visible = false
  let stroke, pixels, sequence = 0, drop = 0, remainder = 0, bite = 0
  function resize(w,h,units,portrait) {
    const angle = portrait ? .87 : .39
    // Leave the lower left clear for the chapter text on landscape screens.
    const scale = Math.min(units*(w/h)/(portrait ? 6.85 : 11.1),portrait ? .41 : h < 560 ? .52 : .635)
    pixels = scale*h/units
    rig.scale.setScalar(scale)
    rig.rotation.set(-.84,0,angle,'ZYX')
    const offset = portrait ? 0 : T.MathUtils.clamp((w/h-.55)*.76,0,1.05)
    rig.position.set(offset-.87*scale*Math.cos(angle), (portrait ? .49 : .29) - .87*scale*Math.sin(angle),0)
  }
  function fresh(atFoot = false) {
    stroke = new Stroke(atFoot)
    remainder = bite = 0
    drop = .26
    spud.rotation.set(sequence++*1.73,.11,-.19,'ZYX')
    const up = new T.Vector3(0,0,1).applyQuaternion(spud.quaternion.clone().invert())
    spud.material.uniforms.up.value.copy(up)
  }
  function rub(dx,dy) {
    const distance = stroke.move(dx,dy,pixels)
    if (!distance) { bite = 0; return 0 }
    drop = 0
    bite = 1
    remainder += distance*6
    while (remainder>=1) {
      remainder--
      chips.emit(stroke.x + remainder/6,stroke.progress<.13 ? .52 : .08)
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
    const {x,progress} = stroke
    drop = Math.max(0,drop-dt)
    bite = Math.max(0,bite-dt*9)
    // Catch briefly on each row of teeth, then slip over the lip.
    const tooth = x*2*Math.PI/.434
    const pressure = reduced ? 0 : bite
    const contact = x - .046*pressure*Math.sin(tooth)
    const elevation = reduced ? 0 : 1.15*(drop/.26)**2 + .018*pressure*(1+Math.cos(tooth))
    const scale = .81*(1-.5*progress)
    const cut = -.92+1.79*progress
    spud.scale.setScalar(scale)
    spud.position.set(contact,0,.046-cut*scale+elevation)
    spud.material.uniforms.cut.value = cut
    shadow.position.set(contact+.09,-.05,.043)
    shadow.scale.setScalar(scale*(1-progress*.47))
    shadow.rotation.z = spud.rotation.z
    chips.update(dt,rig.quaternion)
  }
  function enter() {
    chips.clear()
    if (!stroke) fresh()
  }
  return {rig,resize,rub,update,fresh,enter,get progress() { return stroke.progress }}
}
