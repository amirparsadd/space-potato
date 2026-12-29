import test from 'node:test'
import assert from 'node:assert/strict'
import {createWorld,produce,fry,serve,tick,millRate,harvestRate,purchase} from '../src/economy.js'

test('crossing the shortage only credits available potatoes',()=>{
  const w=createWorld(99999)
  assert.equal(produce(w,99999,24),1)
  assert.equal(produce(w,100000,24),0)
  w.raw=10
  assert.equal(produce(w,100000,24),10)
  assert.equal(w.raw,0)
  assert.equal(w.stock,100010)
})
test('diner charges inventory once and staff keep serving',()=>{
  const w=createWorld(10000)
  w.branches=1
  assert.ok(fry(w))
  assert.ok(!fry(w)&&!serve(w))
  tick(w,10000,2)
  assert.ok(serve(w))
  assert.ok(!serve(w))
  assert.equal(w.cash,15)
  assert.equal(w.stock,9995)
  assert.equal(purchase(w,16,()=>w.cooks++),false)
  w.cooks=w.servers=1
  for(let i=0;i<5;i++) tick(w,10000,1)
  assert.equal(w.cash,45)
})
test('independent mills can run on a fully developed Earth',()=>{
  const w=createWorld(1e9)
  w.fleet.fill(8)
  w.land=8
  w.tractors=8
  assert.equal(millRate(w),625000)
  assert.ok(harvestRate(w)>millRate(w))
  assert.equal(tick(w,1e9,1),625000)
})
