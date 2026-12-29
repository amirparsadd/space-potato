import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {venues} from './economy.js'

const palette=['#ff7658','#f29544','#61d9ff','#fd8bcb','#bba1ff','#58efd4']
const ink=0x172334, steel=0x8a9db1, cream=0xffedd2
export function makeStage(canvas,action) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,120)
  const ray=new T.Raycaster(), point=new T.Vector2()
  const root=new T.Group()
  scene.add(root,new T.HemisphereLight(0xfff6e5,0xa7a0bc,1.55))
  const sun=new T.DirectionalLight(0xffebcc,3)
  sun.position.set(-5,9,5)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8})
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.normalBias=.018
  scene.add(sun)
  const sphere=new T.SphereGeometry(1,24,16),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,32)
  const shared=new Set([sphere,cube,cylinder])
  const materials=new Map()
  let harvestTime=-10, movers=[],signature='',page=-1,drag,angle=0,seed
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function group(parent,x,y,z) {
    const g=new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    return g
  }
  function mesh(parent,geometry,c,x,y,z) {
    if(!materials.has(c)) materials.set(c,new T.MeshStandardMaterial({color:c,roughness:c===steel?.29:.78,metalness:c===steel?.65:0}))
    const m=new T.Mesh(geometry,materials.get(c))
    m.position.set(x,y,z)
    m.castShadow=m.receiveShadow=true
    parent.add(m)
    return m
  }
  function box(p,c,x,y,z,a,b,d,r=0) {
    const m=mesh(p,r?new RoundedBoxGeometry(a,b,d,2,r):cube,c,x,y,z)
    if(!r)m.scale.set(a,b,d)
    return m
  }
  function ball(p,c,x,y,z,a,b=a,d=a) {
    const m=mesh(p,sphere,c,x,y,z)
    m.scale.set(a,b,d)
    return m
  }
  function cyl(p,c,x,y,z,r,h) {
    const m=mesh(p,cylinder,c,x,y,z)
    m.scale.set(r,h,r)
    return m
  }
  function glow(m,c) {
    m.material=new T.MeshBasicMaterial({color:c})
    m.userData.own=true
    return m
  }
  function sign(title,color,x,y,z,width) {
    const c=document.createElement('canvas')
    c.width=1024;c.height=192
    const ctx=c.getContext('2d')
    ctx.font='italic 900 106px Helvetica, sans-serif'
    ctx.textAlign='center'
    ctx.shadowColor=color;ctx.shadowBlur=22;ctx.fillStyle=color
    ctx.fillText(title,512,130,970)
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace
    const m=new T.Mesh(new T.PlaneGeometry(width,width*192/1024),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    m.userData.own=true
    m.position.set(x,y,z)
    root.add(m)
  }
  function tractor(x,z,work) {
    const g=group(root,x,.07,z)
    box(g,0xe54422,0,.49,.18,.69,.52,1.32,.08)
    box(g,0x293f4b,0,.99,-.26,.62,.64,.65,.05)
    box(g,0xffebc6,0,1.34,-.26,.83,.09,.82,.04)
    box(g,ink,0,.48,.85,.52,.33,.06)
    cyl(g,ink,.23,.96,.53,.04,.62)
    for(const side of [-1,1]) {
      box(g,0xffda7c,side*.23,.68,.86,.12,.1,.04)
      for(const front of [true,false]){
        const r=front?.24:.4, wheel=group(g,side*.44,r,front?.55:-.36)
        cyl(wheel,0x202126,0,0,0,r,.24).rotation.z=Math.PI/2
        cyl(wheel,0xeecf8d,side*.13,0,0,r*.54,.04).rotation.z=Math.PI/2
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6
          box(wheel,0x333333,0,r*Math.cos(a),r*Math.sin(a),.26,.045,.086).rotation.x=a
        }
        movers.push(t=>wheel.rotation.x=work?.ploughing?work.carry*12:t*3)
      }
    }
    box(g,steel,0,.17,-1,1.5,.1,.18)
    for(let i=-2;i<=2;i++)box(g,ink,i*.3,.1,-1,.08,.28,.1).rotation.x=.4
    movers.push(t=>{
      if(work?.ploughing){
        const row=[0,1,2,3,4,5].find(i=>!(work.furrows&(1<<i)))
        g.position.x=(row-2.5)*1.3
        g.position.z=(work.carry-.5)*4.6*(row%2?-1:1)
        g.rotation.y=row%2?Math.PI:0
      }else{
        g.position.z=2.1*Math.sin(t*.55)
        g.rotation.y=Math.cos(t*.55)>0?0:Math.PI
      }
    })
    g.userData.id='harvest'
  }
  function field(w) {
    scene.background=new T.Color(0xc3e2ef)
    scene.fog=new T.FogExp2(0xffebca,.012)
    box(root,0x526d32,0,-.32,0,100,.42,100)
    const grass=new T.InstancedMesh(new T.ConeGeometry(.035,1,3),new T.MeshStandardMaterial({color:0xffffff}),16000)
    grass.userData.own=true
    const blade=new T.Object3D()
    for(let k=0;k<grass.count;k++){
      const x=random()*23-11.5,z=random()*18-9
      if(Math.abs(x)<4.03&&Math.abs(z)<3.05){k--;continue}
      const h=.09+random()*.23
      blade.position.set(x,h*.5-.12,z)
      blade.rotation.set(random()*.54,random()*6,random()*.7-.35)
      blade.scale.set(1,h,1)
      blade.updateMatrix()
      grass.setMatrixAt(k,blade.matrix)
      grass.setColorAt(k,new T.Color().setHSL(.19+random()*.06,.48,.21+random()*.23))
    }
    root.add(grass)
    const barn=group(root,2.1,0,-6.8)
    box(barn,0xa73523,0,.98,0,3.8,2.1,2.6)
    for(let k=-8;k<=8;k++)box(barn,0x842519,k*.22,1,1.31,.025,1.98,.04)
    box(barn,cream,0,.85,1.37,1.72,1.88,.1)
    box(barn,0x762619,0,.82,1.44,1.54,1.75,.08)
    for(const side of [-1,1]){
      box(barn,cream,0,.84,1.5,.09,2.28,.05).rotation.z=side*.73
      box(barn,0x404552,0,2.38,side*.77,4.2,.18,1.87).rotation.x=side*.53
    }
    cyl(barn,steel,-2.62,1.3,0,.63,2.86)
    ball(barn,steel,-2.62,2.72,0,.64,.42,.64)
    // Neighboring terraces fill in as the farm expands.
    for(let i=1;i<w.land;i++){
      const side=i%2?1:-1
      const x=side*(7.1+Math.floor((i-1)/6)*5.5)
      const z=5.8-5.8*(Math.floor((i-1)/2)%3)
      box(root,0x71442d,x,.06,z,5.1,.28,5.36)
      for(let j=0;j<7;j++){
        const ridge=ball(root,0x60351e,x-2.1+j*.7,.21,z,.29,.15,2.65)
        ridge.receiveShadow=true
      }
    }
    for(let i=0;i<36;i++)ball(root,i%2?0x728459:0x5b7859,random()*60-30,-2,-12-random()*17,7,3+random()*6,7)
    for(let i=0;i<26;i++){
      const x=random()*30-15,z=-5-random()*6
      cyl(root,0x624936,x,.68,z,.13,1.6)
      ball(root,i%2?0x405e29:0x63833e,x,1.6,z,.6,.7+random(),.63)
    }
    box(root,0x724324,0,-.21,0,8,.35,5.9,.12)
    for(let i=0;i<6;i++) {
      const row=group(root,(i-2.5)*1.3,0,0)
      row.userData.id='row'+i
      const planted=!!(w.furrows&(1<<i))
      const tilled=planted||w.land>0
      const geo=new T.PlaneGeometry(1.31,5.8,36,128)
      geo.rotateX(-Math.PI/2)
      const pos=geo.attributes.position,colors=[]
      for(let j=0;j<pos.count;j++) {
        const x=pos.getX(j),z=pos.getZ(j)
        const ridge=Math.cos(x*14.5+Math.sin(z*4)*.12)
        const noise=random()
        pos.setY(j,tilled?.07+.085*ridge+noise*.055:noise*.065+.014*Math.sin(z*9))
        const col=new T.Color(planted?0x502e19:tilled?0x734522:0x845431)
        col.multiplyScalar(.52+noise*.65+random()*.23+(tilled?ridge*.2:0))
        colors.push(col.r,col.g,col.b)
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.computeVertexNormals()
      const earth=mesh(row,geo,0xffffff,0,0,0)
      earth.material=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
      earth.userData.own=true
      const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:tilled?0x60381f:0x926040}),140)
      stones.userData.own=true
      const o=new T.Object3D()
      for(let k=0;k<140;k++){
        const s=.012+random()*.053
        o.position.set(random()*1.25-.625,tilled?.085:.038,random()*5.7-2.85)
        o.scale.set(s*1.35,s*.83,s);o.rotation.set(random(),random(),random());o.updateMatrix()
        stones.setMatrixAt(k,o.matrix)
      }
      row.add(stones)
      if(w.land&&!planted) for(let j=0;j<6;j++){
        const plant=group(row,0,.164,j*.9-2.25)
        plant.userData.id='harvest'
        movers.push(t=>plant.scale.setScalar(Math.min(1,.08+Math.max(0,t-harvestTime)*1.15)))
        ball(plant,0xd39844,.1,.036,0,.19,.13,.14)
        for(let k=0;k<4;k++){
          const leaf=group(plant,0,0,0)
          leaf.rotation.y=k*1.57+j
          ball(leaf,k%2?0x56842b:0x87a639,.14,.21,0,.24,.062,.105).rotation.z=.73
        }
      }
    }
    for(const z of [-3.23,3.23]){
      for(let i=-4;i<=4;i++)box(root,0x815338,i,.25,z,.13,.65,.13)
      box(root,0xb58452,0,.32,z,8.3,.12,.075)
    }
    for(let i=0;i<w.farmers;i++){
      const g=group(root,i-3.5,0,-3.65)
      cyl(g,0x477897,0,.39,0,.2,.6)
      ball(g,0xce8551,0,.83,0,.19)
      cyl(g,0xeeb65a,0,1,0,.32,.06)
      cyl(g,0xd79942,0,1.09,0,.2,.14)
    }
    if(w.tractors)tractor(3.21,0,w)
    if(w.tractors>1)tractor(-3.21,1,null)
  }
  function diner(w,venue) {
    const c=palette[venue%6]
    const planet=ball(root,c,-4,1,-13,3.1)
    planet.material=new T.MeshStandardMaterial({color:c,roughness:.89})
    planet.userData.own=true
    const ring=mesh(root,new T.TorusGeometry(4,.13,10,72),cream,-4,1,-13)
    ring.rotation.set(1.33,.2,venue*.24+.17)
    const light=new T.PointLight(c,24,10)
    light.position.set(-3,3,1);root.add(light)
    box(root,ink,0,-.4,0,22,.55,14)
    for(let i=-5;i<=5;i++)for(let j=-4;j<=2;j++)
      box(root,(i+j)%2?0x32405a:0xb1b5b2,i,-.102,j,1,.05,1)
    for(const x of [-4.3,4.3]){
      box(root,ink,x,2,-3.8,.34,7,.38)
      glow(box(root,c,x,2,-3.58,.075,6,.05),c)
      for(let i=0;i<2;i++) {
        box(root,c,x,1,-2+i*2,1.5,1.5,.48,.2)
        box(root,c,x,.5,-1.45+i*2,1.5,.42,1.2,.15)
      }
    }
    box(root,ink,0,3.3,-3.6,8.6,1.28,.32,.12)
    sign(venues[venue%6].toUpperCase(),c,0,3.35,-3.38,6.6)
    for(const x of [-3,3]){
      cyl(root,ink,x,4,-1,.035,2.2)
      cyl(root,c,x,3,-1,.47,.29)
      glow(ball(root,cream,x,2.86,-1,.36,.15,.36),0xffedb5)
    }
    box(root,c,0,.4,1.7,8.5,1.7,1.95,.2)
    box(root,cream,0,1.27,1.7,8.8,.21,2.1,.09)
    glow(box(root,c,0,.99,2.68,8.43,.055,.05),0xffeac3)
    for(let j=0;j<2;j++){
      if(j?!w.servers:!w.cooks)continue
      const bot=group(root,j?2.45:-1.72,1.9,-.85)
      box(bot,steel,0,0,0,.81,.61,.58,.14)
      box(bot,ink,0,0,.28,.7,.42,.12,.06)
      for(const side of [-1,1])glow(ball(bot,c,side*.14,.015,.35,.052,.095,.03),0x6afaff)
      cyl(bot,steel,0,-.48,0,.23,.36)
      glow(cyl(bot,c,0,-.7,0,.17,.1),c)
      if(!j){
        cyl(bot,cream,0,.41,0,.29,.28)
        for(let i=-1;i<2;i++)ball(bot,cream,i*.22,.59,0,.22)
      }
      movers.push(t=>{bot.position.y=1.94+.14*Math.sin(t*2+j);bot.rotation.y=.27*Math.sin(t)})
    }
    const fryer=group(root,-1.75,1.4,1.7)
    fryer.userData.id='fry'
    box(fryer,steel,0,.23,0,1.68,.56,1.4,.11)
    box(fryer,ink,0,.52,0,1.48,.06,1.24,.03)
    box(fryer,0xee911c,0,.55,0,1.32,.04,1.12)
    box(fryer,ink,-.67,.66,.68,.16,.16,1.04,.05).rotation.x=-.26
    for(let i=0;i<3;i++)cyl(fryer,i?ink:c,i*.28-.17,.25,.71,.094,.1).rotation.x=Math.PI/2
    if(w.frying)for(let i=0;i<20;i++) {
      const b=ball(fryer,0xffdf67,random()- .5,.6,random()-.5,.05)
      movers.push(t=>b.position.y=.57+((t+i*.13)%.47))
    }
    for(let j=0;j<9;j++)box(fryer,steel,j*.14-.56,.575,0,.019,.016,1.03)
    const plate=group(root,.56,1.41,1.86)
    plate.userData.id='serve'
    cyl(plate,0xf5f2e8,0,0,0,.79,.095)
    if(w.ready) {
      box(plate,c,0,.28,0,.78,.55,.44,.06)
      for(let i=0;i<17;i++)box(plate,i%2?0xffbc2b:0xffda60,random()*.72-.36,.68+random()*.16,random()*.31-.15,.088,.73,.095,.025).rotation.z=random()*.48-.24
    }
    const guest=group(root,1.15,0,-.31)
    guest.userData.id='serve'
    const skin=[0x76e4aa,0xf5a4ce,0x83caff,0xffc859][w.served%4]
    ball(guest,skin,0,1.05,0,.79,.97,.64)
    ball(guest,skin,0,2,0,.92,.78,.72)
    for(const side of [-1,1]){
      cyl(guest,skin,side*.52,2.73,0,.044,.72).rotation.z=-side*.44
      ball(guest,c,side*.68,3.06,0,.12)
      ball(guest,skin,side*.69,1.4,.87,.23,.19,.35)
    }
    const eyes=1+w.served%3
    for(let j=0;j<eyes;j++){
      const x=(j-(eyes-1)/2)*.42
      ball(guest,ink,x,2.16,.68-x*x*.42,.175,.245,.1)
      ball(guest,0xffffff,x+.044,2.24,.776-x*x*.42,.05)
    }
    ball(guest,ink,0,1.82,.7,.15,.062,.05)
    movers.push(t=>guest.position.y=Math.sin(t*2)*.045)
    for(const x of [-3.5,3.5]){
      cyl(root,0xdb4631,x,1.68,1.64,.13,.58)
      cyl(root,cream,x,2,1.64,.064,.18)
    }
  }
  function docks(w) {
    for(let i=0;i<4;i++){
      const g=group(root,(i-1.5)*2,0,0)
      g.userData.id='bay'+i
      box(g,ink,0,0,0,1.92,.38,2.4,.11)
      const c=palette[i]
      glow(box(g,c,0,.03,1.22,1.54,.06,.02),c)
      sign('0'+(i+1),c,g.position.x,2.92,0,2.35)
      if(!w.fleet[i])continue
      cyl(g,c,0,.41,0,.79,.43)
      const barrel=group(g,0,1.43,0)
      cyl(barrel,steel,0,0,0,.65,1.66)
      for(let j=0;j<40;j++){
        const a=j*.628+Math.floor(j/10)*.29
        ball(barrel,ink,.65*Math.sin(a),Math.floor(j/10)*.36-.53,.65*Math.cos(a),.106,.075,.106)
      }
      movers.push(t=>barrel.rotation.y=t*(.6+w.fleet[i]*.13))
      cyl(g,c,0,2.3,0,.77,.2)
      ball(g,0xcc8742,0,2.45,0,.38,.28,.31)
    }
  }
  function estate(w) {
    box(root,0x457354,0,-.19,0,13,.35,8)
    box(root,0x505664,0,0,2,12,.06,2)
    for(let i=0;i<3;i++){
      const g=group(root,3*i-3,0,-1)
      if(w.assets.includes(2*i)){
        box(g,cream,0,1+i*.36,0,2.77,2+i*.72,2)
        for(let j=0;j<=i;j++)box(g,0x2d5872,0,.82+j*.82,1,2.46,.57,.07)
        box(g,ink,0,2+i*.72,0,2.93,.18,2.16)
      } else box(g,0xaab186,0,.025,0,2.6,.05,2)
      if(!w.assets.includes(2*i+1))continue
      box(g,palette[i],0,.44,3,2.63,.48,1.18,.19)
      box(g,ink,0,.79,3,1.48,.46,1.08,.22)
      for(const x of [-.8,.8])for(const z of [2.46,3.54])cyl(g,0x1a1920,x,.32,z,.29,.2).rotation.x=Math.PI/2
    }
  }
  function clear(){
    root.traverse(m=>{
      if(m.geometry&&!shared.has(m.geometry))m.geometry.dispose()
      if(m.isInstancedMesh)m.dispose()
      if(m.userData.own){m.material.map?.dispose();m.material.dispose()}
    })
    root.clear()
    movers=[]
    scene.background=scene.fog=null
  }
  function show(i,w,venue){
    const next=JSON.stringify([i,venue,i===0?[w.served,w.cooks,w.servers,!!w.frying,!!w.ready]:i===1?w.fleet:i===2?[w.land,w.furrows,w.farmers,w.tractors]:w.assets])
    if(signature===next)return
    signature=next
    if(i!==page)angle=0
    page=i
    clear()
    seed=17
    if(i===0)diner(w,venue)
    if(i===1)docks(w)
    if(i===2)field(w)
    if(i===3)estate(w)
  }
  function draw(t){
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w||!h)return
    if(camera.aspect!==w/h || canvas.width!==Math.floor(w*renderer.getPixelRatio())){
      renderer.setSize(w,h,false)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
    }
    const farm=page===2
    const elevation=farm?.8:page===0?.285:.41
    const radius=Math.max(farm?10.4:page===0?8.6:8, (page===0?10:14)/camera.aspect)
    const y=farm?0:page===0?1.67:1.26
    camera.position.set(Math.sin(angle)*radius*Math.cos(elevation),y+radius*Math.sin(elevation),Math.cos(angle)*radius*Math.cos(elevation))
    camera.lookAt(0,y,0)
    for(const move of movers)move(t)
    renderer.render(scene,camera)
  }
  function pick(e) {
    const rect=canvas.getBoundingClientRect()
    point.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
    ray.setFromCamera(point,camera)
    for(const hit of ray.intersectObjects(root.children,true)){
      let obj=hit.object
      while(obj){
        if(obj.userData.id)return obj.userData.id
        obj=obj.parent
      }
    }
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    drag={done:new Set(),x:e.clientX,y:e.clientY,a:angle,id:pick(e)}
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    const dx=e.clientX-drag.x
    if(page===2 && drag.id?.startsWith('row')){
      if(Math.hypot(dx,e.clientY-drag.y)<6)return
      const id=pick(e)
      if(id?.startsWith('row')){
        const from=Number((drag.last||drag.id).slice(3)),to=Number(id.slice(3))
        for(let j=Math.min(from,to);j<=Math.max(from,to);j++){
          if(!drag.done.has(j)){drag.done.add(j);action('row'+j)}
        }
        drag.last=id
      }
    }else angle=T.MathUtils.clamp(drag.a+dx*.005,-.86,.86)
  }
  canvas.onpointerup=e=>{
    if(drag && !drag.done.size && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6 && drag.id)action(drag.id)
    drag=null
  }
  canvas.onpointercancel=()=>drag=null
  return {show,draw,harvest(){harvestTime=performance.now()/1000}}
}
