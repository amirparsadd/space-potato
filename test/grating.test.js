import test from 'node:test'
import assert from 'node:assert/strict'
import { Stroke } from '../src/stroke.js'
import { makeGrater } from '../src/grater.js'
import * as T from 'three'

test('down strokes resist motion, stop at the edge and lift without cutting', () => {
  const s = new Stroke()
  const distance = s.move(0,100,100)
  assert.ok(distance > 0 && distance < 1)
  const progress = s.progress
  assert.equal(s.move(-60,-20,100),0)
  assert.equal(s.move(0,-100,100),0)
  assert.equal(s.move(100,0,100),0)
  assert.equal(s.progress,progress)
  s.move(0,10000,100)
  assert.equal(s.move(0,10000,100),0)
})

test('only finishing twelve full cutting passes scores, including after a reset', () => {
  let count = 0
  const mesh = new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
    uniforms:{up:{value:new T.Vector3()},cut:{value:-2}}
  }))
  const g = makeGrater(mesh,() => count++)
  g.resize(1400,900,4.6,false)
  g.enter()
  const pass = () => { g.rub(0,-1000); g.rub(0,1000) }
  pass()
  g.fresh()
  g.enter()
  pass()
  assert.equal(g.progress,1/12)
  for (let i=1;i<11;i++) pass()
  assert.equal(count,0)
  pass()
  assert.equal(count,1)
  g.fresh()
  assert.equal(count,1)
})

test('a continuing downstroke cannot start the next potato', () => {
  const s = new Stroke(true)
  assert.equal(s.move(0,100,100),0)
  assert.equal(s.progress,0)
  assert.equal(s.move(0,-100,100),0)
  assert.ok(s.move(0,100,100)>0)
})
