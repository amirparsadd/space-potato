import test from 'node:test'
import assert from 'node:assert/strict'
import { Drive, loadLevels, balance, buy, output, sharpness } from '../src/upgrades.js'
import { Stroke } from '../src/stroke.js'

const base = { speed:0, lanes:0, power:0, motor:0, turbo:0 }

test('starch funds upgrades without spending story progress', () => {
  const levels = loadLevels(0)
  const total = 210
  assert.equal(buy(9,levels,'speed'),false)
  for (const id of ['speed','power','lanes']) assert.ok(buy(total,levels,id))
  assert.equal(balance(total,levels),0)
  assert.equal(buy(total,levels,'speed'),false)
  assert.equal(sharpness(levels),12/11)
  assert.equal(output(levels),4)
  assert.equal(output({...levels,lanes:2,power:4}),24)
})

test('auto-grater rests, resumes and allows independent turbo bursts', () => {
  const engine = new Drive()
  const levels = {...base,motor:1,turbo:1}
  const rail = new Stroke()
  let grated = 0
  rail.drive = (step,strength) => {
    const cut = rail.slide(step,strength)
    if (rail.progress === 1) {
      grated++
      rail.progress = 0
    }
    return cut
  }
  const tick = seconds => {
    for (let i=0;i<seconds*16;i++) engine.advance(1/16,levels,rail,()=>false)
  }
  engine.enabled = true
  tick(12)
  assert.equal(grated,12)
  assert.equal(engine.cooling,5)
  tick(5)
  assert.equal(grated,12)
  tick(1)
  assert.equal(grated,13)
  engine.enabled = false
  engine.startBoost(1)
  tick(5)
  assert.equal(grated,33)
  assert.equal(engine.cooldown,25)
  engine.startBoost(1)
  assert.equal(engine.boost,0)
  tick(25)
  engine.startBoost(1)
  assert.equal(engine.boost,5)
})

test('legacy purchases retain their original cost after a new purchase', () => {
  const levels = loadLevels(54,{...base,speed:1,power:1})
  assert.equal(balance(54,levels),50)
  assert.ok(buy(54,levels,'speed'))
  assert.equal(balance(54,loadLevels(54,levels)),15)
})

test('each blade level removes one full stroke', () => {
  for (let speed=0; speed<=10; speed++) {
    const stroke = new Stroke()
    for (let pass=1; pass<=12-speed; pass++) {
      assert.ok(stroke.progress<1)
      stroke.slide(1,sharpness({speed}))
      stroke.slide(-1)
    }
    assert.equal(stroke.progress,1)
  }
})

test('dragging permits turbo to expire and recharge without moving the rail',()=>{
  const drive=new Drive()
  drive.startBoost(1)
  drive.advance(5,base,null,null,true)
  assert.equal(drive.cooldown,25)
  drive.advance(10,base,null,null,true)
  assert.equal(drive.cooldown,15)
  drive.advance(15,base,null,null,true)
  assert.equal(drive.cooldown,0)
})
