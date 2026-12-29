import { setupWorld } from './world.js'
import { sharpness } from './upgrades.js'
import { setupWorkshop } from './workshop.js'
import { finale } from './story.js'
import { updateStory, updateBar } from './log.js'
import { read, recordPotato, displayCount, refreshGlobal } from './count.js'
import { prepareBroadcast, celebrate } from './milestone.js'
import * as THREE from 'three'
import { makeGrater } from './grater.js'
import { makePotato, upgradeDetail } from './potato.js'

const get = id => document.getElementById(id)
const canvas = get('space')
const spin = get('spin')
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
let auto = !reduceMotion.matches
function setAuto(enabled) {
  auto = enabled
  spin.setAttribute('aria-checked', String(enabled))
}
setAuto(auto)
spin.onclick = () => setAuto(!auto)

const full = get('full')
full.hidden = !document.fullscreenEnabled
full.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
document.addEventListener('fullscreenchange', () => {
  const active = document.fullscreenElement
  full.title = active ? 'Exit fullscreen' : 'Enter fullscreen'
  full.setAttribute('aria-label', full.title)
  full.querySelector('path').setAttribute('d', active ?
    'M9 4v5H4m11-5v5h5m-5 11v-5h5M9 20v-5H4' :
    'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
})

// A slow, beating open chord. Create the audio graph only on request.
let audio, gain, rasp, audible = false
get('sound').onclick = async () => {
  if (!audio) {
    audio = new AudioContext()
    gain = audio.createGain()
    gain.gain.value = 0
    gain.connect(audio.destination)
    // Short, filtered noise bursts track the speed of each grating stroke.
    const noise = audio.createBufferSource()
    noise.buffer = audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
    const samples = noise.buffer.getChannelData(0)
    for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1
    noise.loop = true
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 2300
    filter.Q.value = .82
    rasp = audio.createGain()
    rasp.gain.value = 0
    noise.connect(filter).connect(rasp).connect(gain)
    noise.start()
    for (const [i, hz] of [73.42,110,146.83,147.08,220.12,277.18,329.63,440.1].entries()) {
      const tone = audio.createOscillator(), level = audio.createGain()
      tone.frequency.value = hz
      level.gain.value = .045 / (1 + i*.42)
      const lfo = audio.createOscillator(), depth = audio.createGain()
      depth.gain.value = level.gain.value * .85
      lfo.frequency.value = .045 + i*.013
      lfo.connect(depth).connect(level.gain)
      tone.connect(level).connect(gain)
      tone.start()
      lfo.start()
    }
  }
  await audio.resume()
  audible = !audible
  gain.gain.setTargetAtTime(audible ? 1 : 0, audio.currentTime, audible ? .45 : .06)
  get('sound').setAttribute('aria-pressed', String(audible))
  get('sound-text').textContent = audible ? 'Sound on' : 'Sound off'
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 40)
  camera.position.z = 8
  const scene = new THREE.Scene()
  const potato = await makePotato()
  scene.add(potato)
  const milestone = get('milestone')
  const log = get('log')
  function refreshScore() {
    const count = displayCount()
    workshop.refresh(count)
    updateStory(count,grater.progress,workshop.value)
    if (count < finale && count+workshop.value >= finale) prepareBroadcast()
  }
  function credit(amount) {
    const count = recordPotato(amount)
    if (grating) refreshScore()
    if (count >= finale && count-amount < finale) {
      pointers.clear()
      celebrate(false,count)
    }
  }
  const world = setupWorld(read,credit,potato.material.uniforms.tint.value)
  const grater = makeGrater(potato, () => world.collect(workshop.value))
  scene.add(grater.rig)
  const mode = get('grate')
  const orbitIcon = mode.innerHTML
  const orbitHint = canvas.getAttribute('aria-label')
  let grating = false
  const home = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.08,-.13,.46,'ZYX'))
  const target = home.clone()
  potato.quaternion.copy(home)
  let size, zoom = 1, visibleZoom = 1, idle = 0, last = performance.now()
  const pointers = new Map()
  const workshop = setupWorkshop(read, levels => {
    grater.configure(levels.lanes+1,sharpness(levels))
    resize()
  })
  window.addEventListener('storage',e => {
    if (!e.key?.startsWith('spudnik.') || e.key==='spudnik.orbit') return
    if (e.key !== 'spudnik.grated') workshop.restore()
    if (grating) refreshScore()
  })
  get('workshop').onclose = refreshScore
  function resize() {
    const {clientWidth:w, clientHeight:h} = canvas
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    camera.updateProjectionMatrix()
    const portrait = w <= 700 && h >= w
    const units = 2*camera.position.z*Math.tan(camera.fov*Math.PI/360)
    const center = portrait ? (get('space').clientHeight - document.querySelector('footer').offsetHeight)*.49 : .454*h
    size = units * Math.min(.226, (portrait ? .257 : .237)*w/h, portrait ? .172 : 1)
    potato.position.y = units*(.5-center/h)
    potato.position.x = size*.055
    grater.resize(w,h,units,portrait)
  }
  window.addEventListener('resize',resize)
  document.fonts.ready.then(resize)
  function turn(dx,dy) {
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(dy,dx,0,'YXZ'))
    target.premultiply(rotation).normalize()
    idle = 1.9
  }
  function magnify(ratio) {
    zoom = THREE.MathUtils.clamp(zoom*ratio,.48,2.4)
    if (zoom>1.22) upgradeDetail(potato)
    canvas.classList.toggle("closeup",zoom>1.22)
  }
  function reset() {
    target.copy(home)
    zoom = 1
    canvas.classList.remove("closeup")
    idle = 1
  }
  get('reset').onclick = reset
  function fresh() {
    grater.fresh()
    updateBar(0)
  }
  get('fresh').onclick = fresh
  mode.disabled = false
  function switchMode() {
    grating = !grating
    pointers.clear()
    document.querySelector('main').classList.toggle('grating',grating)
    grater.rig.visible = grating
    potato.visible = !grating
    canvas.classList.toggle('closeup',!grating && zoom>1.22)
    canvas.setAttribute('aria-label',grating ?
      'Drag down or press Down to grate. Drag up or press Up to return. Press Escape to leave the grater.' : orbitHint)
    mode.setAttribute('aria-pressed',String(grating))
    mode.innerHTML = grating ?
      '<svg viewBox="0 0 24 24"><path d="M4 12h16M11 5l-7 7 7 7"/></svg><span>Back<span class="long"> to orbit</span></span>' : orbitIcon
    if (grating) {
      grater.enter()
      refreshGlobal()
      refreshScore()
    }
    else get('label').textContent = 'In orbit'
  }
  mode.onclick = switchMode
  function cutSound(distance) {
    if (distance) updateBar(grater.progress)
    if (!audible) return
    const t = audio.currentTime
    rasp.gain.cancelScheduledValues(t)
    if (!distance) return rasp.gain.setTargetAtTime(0,t,.006)
    rasp.gain.setTargetAtTime(Math.min(.27,distance*.93),t,.006)
    rasp.gain.setTargetAtTime(0,t+.017,.023)
  }
  function rub(dx,dy) {
    cutSound(grater.rub(dx,dy,workshop.strength))
  }
  function autoCut(distance) {
    cutSound(distance)
    return milestone.open || world.open
  }
  const gap = () => {
    const [a,b] = pointers.values()
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  let swipe
  canvas.onpointerdown = event => {
    if (event.button !== 0 || (grating && pointers.size)) return
    swipe = !grating && !pointers.size ? event : null
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId,event)
  }
  canvas.onpointermove = event => {
    const old = pointers.get(event.pointerId)
    if (!old) return
    const before = pointers.size === 2 ? gap() : 0
    pointers.set(event.pointerId,event)
    if (grating) return rub(event.clientX-old.clientX,event.clientY-old.clientY)
    if (before) magnify(gap()/before)
    if (pointers.size === 1) {
      const speed = 4 / Math.min(canvas.clientWidth,canvas.clientHeight) / visibleZoom
      turn((event.clientX-old.clientX)*speed,(event.clientY-old.clientY)*speed)
    }
  }
  canvas.onpointerup = e => {
    if (swipe && !grating && Math.abs(e.clientX-swipe.clientX)>canvas.clientWidth*.38 &&
      Math.abs(e.clientY-swipe.clientY)<70 && e.timeStamp-swipe.timeStamp<600) world.explore()
    swipe=null
  }
  canvas.onlostpointercapture = e => {
    if (pointers.delete(e.pointerId) && grating) grater.release()
  }
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    if (grating) return
    magnify(Math.exp(-e.deltaY*(e.deltaMode ? .035 : e.ctrlKey ? .009 : .0013)))
  }, {passive:false})
  window.addEventListener('keydown', e => {
    if (world.open || milestone.open || log.open || workshop.open || e.metaKey || e.ctrlKey || e.altKey) return
    if (grating) {
      switch (e.key) {
        case 'Escape': switchMode(); break
        case 'ArrowLeft': rub(-64,0); break
        case 'ArrowRight': rub(64,0); break
        case 'ArrowUp': rub(0,-64); break
        case 'ArrowDown': rub(0,64); break
        case 'Home': fresh(); break
        default: return
      }
      e.preventDefault()
      return
    }
    switch (e.key) {
      case 'ArrowLeft': turn(-.16,0); break
      case 'ArrowRight': turn(.16,0); break
      case 'ArrowUp': turn(0,-.16); break
      case 'ArrowDown': turn(0,.16); break
      case '+': case '=': magnify(1.12); break
      case '-': magnify(1/1.12); break
      case 'Home': case '0': reset(); break
      default: return
    }
    e.preventDefault()
  })
  const axis = new THREE.Vector3(1,0,0)
  const step = new THREE.Quaternion()
  function frame(now) {
    const elapsed = Math.min(1,(now-last)/1000)
    const dt = Math.min(.08,elapsed)
    last = now
    idle -= dt
    if (!document.hidden && !milestone.open) world.advance(elapsed)
    if (grating && !document.hidden && !milestone.open && !log.open && !workshop.open) {
      workshop.advance(dt,grater,autoCut,world.open || pointers.size>0,elapsed)
      grater.update(dt,reduceMotion.matches)
    }
    if (!grating && auto && !pointers.size && idle < 0) target.multiply(step.setFromAxisAngle(axis,dt*.102))
    const rate = reduceMotion.matches ? 1 : 1 - Math.exp(-dt*15)
    visibleZoom += (zoom-visibleZoom)*rate
    potato.scale.setScalar(size*visibleZoom)
    potato.quaternion.slerp(target,rate)
    if (world.open) world.draw(now/1000)
    else renderer.render(scene,camera)
    requestAnimationFrame(frame)
  }
  get('status').hidden = true
  frame(last)
  if (!matchMedia('(pointer:coarse)').matches && !navigator.connection?.saveData) {
    requestAnimationFrame(()=>upgradeDetail(potato))
  }
}

start().catch(error => {
  console.error(error)
  get('status').textContent = 'Could not load 3D view. Check WebGL and reload.'
  document.querySelector('.controls').hidden = true
})
