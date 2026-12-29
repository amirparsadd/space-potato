import {createWorld,restaurant,grants,venues,till,plotCost,shortage,skins,estate,plots,machines,guests,portions,harvestRate,yieldPerPlot,millRate,produce,fry,serve,tick,purchase} from './economy.js'
import {makeStage} from './scenes.js'
const key = 'spudnik.orbit'
const names = ['Star diner','Mill docks','Earth farm','Estate','Skins']
const fmt = n=>n.toLocaleString('en-US')
const short = new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2})
const num = n=>short.format(n)
const track = (event,data)=>window.umami?.track(event,data)
export function setupWorld(read,credit,tint) {
  const panel = document.getElementById('world')
  const map = document.getElementById('map')
  const w = createWorld(read())
  try { Object.assign(w,JSON.parse(localStorage.getItem(key))) } catch {}
  let page=1, elapsed=0, stage,venue=0
  const save = ()=>{
    try {
      const {carry,...state}=w
      const json=JSON.stringify(state)
      if(localStorage.getItem(key)!==json) localStorage.setItem(key,json)
    } catch {}
  }
  const paint = ()=>tint.fromArray(skins[w.skin][2])
  paint()
  panel.innerHTML = `<div class="topline"><nav></nav><button aria-label="Close" data-go="close">×</button></div>
    <canvas id="view" aria-label="Interactive 3D station"></canvas>
    <section id="station"><div id="bank"></div><h2></h2><p id="brief"></p><div id="choices"></div></section>`
  const allowed=(i,total)=>i===1 || (i===2?total>=shortage:total>=restaurant)
  const el = s=>panel.querySelector(s)
  const actions=new Map()
  function interact(id){
    if(id.startsWith('row')){
      if(page!==2 || read()<shortage || w.ploughing)return
      till(w,Number(id.slice(3)))
      save()
      render()
    }else el('[data-go="'+id+'"]')?.click()
  }
  function render() {
    const total=read()
    const dry=total>=shortage && !w.raw
    map.classList.toggle('empty',dry)
    map.lastChild.textContent=dry?'Farm':'Explore'
    map.setAttribute('aria-label',dry?'Out of potatoes · Open farm':'Explore space')
    if (!panel.open) return
    const wallet='$'+num(w.cash)+'  ·  '+num(w.stock)+' grated'
    el('#bank').textContent=page===4?'Wardrobe  ·  $'+num(w.cash):total<restaurant?fmt(total)+' lifetime grated':wallet+(total>=shortage?'  ·  '+num(w.raw)+' raw':'')
    el('h2').textContent=page===0?venues[venue%venues.length]+(venue>=6?' #'+(venue+1):''):names[page]
    const tabs=page===4?'':['Diner','Mills','Farm','Estate'].map((name,i)=>allowed(i,total)?`<button data-go="${i}" class="${i===page?'here':''}">${name}</button>`:'').join('')
    if(el('nav').innerHTML!==tabs)el('nav').innerHTML=tabs
    panel.dataset.station=page
    if(page!==4){
      stage??=makeStage(el('#view'),interact)
      stage.show(page,w,venue)
    }
    const choices=el('#choices')
    actions.clear()
    function add(id,label,caption,fn,disabled=false) {
      let b=choices.querySelector('[data-go="'+id+'"]')
      if (!b) {
        b=document.createElement('button')
        b.dataset.go=id
        b.innerHTML='<span></span><b></b>'
        choices.append(b)
      }
      b.firstChild.textContent=label
      b.lastChild.textContent=caption
      b.disabled=disabled
      actions.set(id,fn)
    }
    const buy=(id,label,cost,fn)=>add(id,label,'$'+num(cost),()=>purchase(w,cost,fn),w.cash<cost)
    let brief
    if (page===0) {
      brief=
        !w.branches?'Gary settled for a lifetime of fries. Your first diner is on the house.':
        guests[w.served%4]+' wants '+fmt(w.frying||w.ready?w.order:portions(w))+' fries. '+fmt(w.served)+' orders served · '+w.branches+' diner'+(w.branches>1?'s':'')+'.'
      if (!w.branches) add('open','Open the diner','Free',()=>w.branches++,total<restaurant)
      else {
        add('fry',w.frying?'Frying…':w.ready?'Order ready':'Fry potatoes',w.frying?w.frying.toFixed(1)+'s':num(portions(w))+' grated',()=>fry(w),!!(w.ready||w.frying)||w.stock<portions(w))
        add('serve','Serve '+guests[w.served%4],'$'+num(3*(w.frying||w.ready?w.order:portions(w))),()=>serve(w),!w.ready)
        if (!w.cooks) buy('cook','Hire a fry cook',120,()=>w.cooks++)
        if (!w.servers) buy('server','Hire a server',180,()=>w.servers++)
        if(w.branches>1) add('tour','Visit next restaurant',(venue+1)+' / '+w.branches,()=>venue=(venue+1)%w.branches)
        if(w.branches<38) buy('branch','Open branch · 2× portions',450*2**(w.branches-1),()=>{venue=w.branches++})
        if(!w.cooks&&!w.servers)brief+=' Tap the fryer, then the customer.'
        brief += (w.cooks?' Cook on duty.':'')+(w.servers?' Server on duty.':'')
      }
    } else if (page===1) {
      brief='Fleet · '+num(millRate(w))+'/s. '+(total<restaurant?'Install grant-funded mills. Restaurants unlock at 1 million.':'Tap a mill to upgrade it.')+(dry?' Supply empty. Visit Farm.':'')
      w.fleet.forEach((t,i)=>{
        const id='bay'+i
        const title='Bay '+(i+1)+' · '+(machines[t]||machines.at(-1))+' · '+num(2*5**Math.min(t,machines.length-1))+'/s'
        if(t===machines.length) add(id,title,'Installed',null,true)
        else if(t<grants.length) add(id,title,total<grants[t]?num(grants[t])+' grated':'Install',()=>w.fleet[i]++,total<grants[t])
        else if(total<restaurant) add(id,title,'1M grated',null,true)
        else buy(id,title,300*5**t,()=>w.fleet[i]++)
      })
    } else if (page===2) {
      const cost=plotCost(w)
      const progress=w.furrows.toString(2).split('1').length-1
      brief=(w.land?plots[w.land-1]:'Bare ground')+' · +'+num(harvestRate(w))+'/s. '
      if(w.land<plots.length){
        brief+='Drag across soil to plough six rows. Tap plants to harvest.'
        if(w.tractors) add('plough',w.ploughing?'Tractor working':'Plough by tractor',w.ploughing?progress+'/6 rows':w.furrows?'Resume':'$'+num(cost),()=>{w.ploughing=true;w.carry=0},w.ploughing||(!w.furrows&&w.cash<cost))
        if(!w.ploughing)add('till',plots[w.land]+' · '+progress+'/6 rows',w.furrows?'Till next row':cost?'$'+num(cost):'Till free',()=>till(w,[0,1,2,3,4,5].find(i=>!(w.furrows&(1<<i)))),!w.furrows&&w.cash<cost)
      }
      if(w.land) {
        add('harvest','Harvest by hand','+'+num(12*yieldPerPlot(w)),()=>w.raw=Math.min(7e15,w.raw+12*yieldPerPlot(w)))
        if(w.farmers<8) buy('farmer','Hire farmer · '+w.farmers+' working',150*(w.farmers+1),()=>w.farmers++)
        if(w.tractors<8) buy('tractor','Buy tractor · '+w.tractors+' working',2000*(w.tractors+1),()=>w.tractors++)
      }
    } else if (page===3) {
      brief='Spend diner profits on Earth. '+w.assets.length+' of '+estate.length+' collected.'
      estate.forEach(([name,cost],i)=>w.assets.includes(i)?add('a'+i,name,'Owned',null,true):buy('a'+i,name,cost,()=>w.assets.push(i)))
    } else {
      brief='Choose a finish for every potato in orbit and on your grater.'
      skins.forEach(([name,cost],i)=>{
        const wear=()=>{w.skin=i;paint()}
        if(w.owned.includes(i)) add('s'+i,name,i===w.skin?'Wearing':'Wear',wear,w.skin===i)
        else buy('s'+i,name,cost,()=>{w.owned.push(i);wear()})
      })
    }
    el('#brief').textContent=brief
    for(const b of [...choices.children]) if(!actions.has(b.dataset.go)) b.remove()
    let index=0
    for(const id of actions.keys()){
      if(choices.children[index]?.dataset.go!==id)choices.insertBefore(el('[data-go="'+id+'"]'),choices.children[index]||null)
      index++
    }
  }
  function visit(i) {
    page=i===4||allowed(i,read())?i:1
    panel.classList.toggle('wardrobe',page===4)
    panel.setAttribute('aria-label',page===4?'Potato skins':'Explore space')
    el('#choices').replaceChildren()
    el('#station').scrollTop=0
    render()
    track('station',{station:names[page]})
  }
  function open(i) {
    if (!panel.open) panel.showModal()
    visit(i)
    el('[data-go=close]').focus({preventScroll:true})
  }
  map.onclick=()=>open(read()>=shortage&&!w.raw?2:read()>=restaurant?0:1)
  document.getElementById('skins').onclick=()=>open(4)
  panel.onclick=e=>{
    const id=e.target.closest('button')?.dataset.go
    if (!id) return
    if (id==='close') return panel.close()
    if (/^\d$/.test(id)) return visit(Number(id))
    if (!actions.get(id)) return
    actions.get(id)()
    if(id==='harvest')stage.harvest()
    save()
    render()
    track('station-action',{action:id})
  }
  window.addEventListener('storage',e=>{
    if(e.key!==key || !e.newValue) return
    try { Object.assign(w,JSON.parse(e.newValue)) } catch { return }
    paint()
    render()
  })
  render()
  return {
    explore:()=>map.click(),
    draw(t){if(page!==4)stage?.draw(t)},
    get open(){return panel.open},
    collect(n) {
      const amount=produce(w,read(),n)
      if(amount) credit(amount)
      save()
      render()
      if (read()>=shortage&&!w.raw&&!w.farmers&&!w.tractors && !panel.open) open(2)
    },
    advance(dt) {
      if (!w.branches && !w.land && !w.fleet.some(Boolean)) return
      elapsed+=dt
      const made=tick(w,read(),dt)
      if(made) {
        const crossed=read()<shortage && read()+made>=shortage
        credit(made)
        if(crossed && !w.raw && !panel.open && !document.querySelector('dialog[open]')) open(2)
      }
      if(made||elapsed>=.25) {
        if(w.branches||w.land||made) save()
        if(panel.open || made || read()>=shortage) render()
        elapsed=0
      }
    }
  }
}
