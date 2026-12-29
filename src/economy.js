export const shortage = 100000
export const skins = [
  ['Russet',0,[1,1,1]], ['Amethyst',300,[.85,.35,3.8]],
  ['Mint',2500,[.28,1.5,2]], ['Solar gold',50000,[1.65,1.2,.35]],
  ['Blue dwarf',1e6,[.2,.85,5]]
]
export const estate = [['Beach house',5000],['Moon buggy',25000],['Cliffside mansion',250000],['Ion supercar',2e6],['Island palace',5e7],['Solar roadster',1e9]]
export const plots = ['Back garden','Village','Valley','Province','Country','Continent','Hemisphere','All Earth']
export const machines = ['Hand crank','Twin turbine','Plasma mill','Fusion mill','Gravity well','Pulsar','Quasar','Singularity']
export function createWorld(total) {
  return {stock:total,cash:0,raw:0,served:0,ready:0,frying:0,order:0,
    branches:0,cooks:0,servers:0,land:0,farmers:0,tractors:0,
    fleet:[0,0,0,0],owned:[0],skin:0,assets:[],carry:0}
}
export const yieldPerPlot = w => 4 ** Math.max(0,w.land-1)
export const harvestRate = w => yieldPerPlot(w)*(w.farmers+8*w.tractors)
export const millRate = w => w.fleet.reduce((n,t)=>n+(t ? 2*5**(t-1) : 0),0)
export const portions = w => 5*2**Math.max(0,w.branches-1)
export const guests = ['Zee','Momo','Captain Pip','Vega']
export function produce(w,total,n) {
  const free = Math.max(0,shortage-total)
  const amount = Math.min(n,free+w.raw)
  w.raw -= Math.max(0,amount-free)
  w.stock += amount
  return amount
}
export function fry(w) {
  if (!w.branches || w.frying || w.ready || w.stock<portions(w)) return false
  w.order = portions(w)
  w.stock -= w.order
  w.frying = 2
  return true
}
export function serve(w) {
  if (!w.ready) return false
  w.cash += w.ready*3
  w.ready = 0
  w.served++
  return true
}
export function tick(w,total,dt) {
  w.carry += dt
  if (w.frying>0) {
    w.frying = Math.max(0,w.frying-dt)
    if (!w.frying) w.ready = w.order
  }
  if (w.carry<1) return 0
  const seconds = Math.floor(w.carry)
  w.carry -= seconds
  w.raw += harvestRate(w)*seconds
  const made = produce(w,total,millRate(w)*seconds)
  if (w.servers) serve(w)
  if (w.cooks) fry(w)
  return made
}
export function purchase(w,cost,apply) {
  if (cost>w.cash) return false
  w.cash -= cost
  apply()
  return true
}
