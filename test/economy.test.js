import test from 'node:test'
import assert from 'node:assert/strict'
import {till,createWorld,produce,fry,serve,tick,millRate,harvestRate,purchase} from '../src/economy.js'

test('crossing the shortage only credits available potatoes',()=>{
  const w=createWorld(99999999)
  assert.equal(produce(w,99999999,24),1)
  assert.equal(produce(w,100000000,24),0)
  w.raw=10
  assert.equal(produce(w,100000000,24),10)
  assert.equal(w.raw,0)
  assert.equal(w.stock,100000010)
})
test('diner charges inventory once and staff keep serving',()=>{
  const w=createWorld(10000)
  w.branches=1
  assert.ok(fry(w))
  assert.ok(!fry(w)&&!serve(w))
  tick(w,1e6,2)
  assert.ok(serve(w))
  assert.ok(!serve(w))
  assert.equal(w.cash,15)
  assert.equal(w.stock,9995)
  assert.equal(purchase(w,16,()=>w.cooks++),false)
  w.cooks=w.servers=1
  for(let i=0;i<5;i++) tick(w,1e6,1)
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

test('existing staff wait for one million and farms wait for one hundred million',()=>{
  const w=createWorld(10000)
  Object.assign(w,{branches:1,cooks:1,servers:1,land:1,farmers:1})
  tick(w,999999,1)
  assert.equal(w.frying,0)
  tick(w,1e6,1)
  assert.equal(w.frying,2)
  tick(w,99999999,1)
  assert.equal(w.raw,0)
  tick(w,1e8,1)
  assert.equal(w.raw,1)
})

test('farm requires six different rows and a tractor pays once per expansion',()=>{
  const w=createWorld(1e8)
  for(const row of [0,1,1,2,3,4])till(w,row)
  assert.equal(w.land,0)
  till(w,5)
  assert.equal(w.land,1)
  till(w,1)
  assert.equal(w.furrows,0)
  Object.assign(w,{cash:501,tractors:1,ploughing:true})
  for(let i=0;i<7;i++)tick(w,1e8,1)
  assert.equal(w.land,2)
  assert.equal(w.cash,1)
  assert.equal(w.ploughing,false)
})

test('a late game farm and fleet can reach the last chapter',()=>{
  const w=createWorld(5e15-1)
  w.fleet.fill(16)
  Object.assign(w,{land:16,tractors:8,farmers:8})
  assert.ok(tick(w,5e15-1,1)>7e10)
  assert.ok(Number.isSafeInteger(w.stock))
})
