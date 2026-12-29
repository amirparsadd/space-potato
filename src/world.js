import {createWorld,shortage,skins,estate,plots,machines,guests,portions,harvestRate,yieldPerPlot,millRate,produce,fry,serve,tick,purchase} from './economy.js'
import {scene} from './scenes.js'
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
  let page=0, elapsed=0, startX, lastArt=''
  const save = ()=>{
    try {
      const {carry,...state}=w
      const json=JSON.stringify(state)
      if(localStorage.getItem(key)!==json) localStorage.setItem(key,json)
    } catch {}
  }
  const paint = ()=>tint.fromArray(skins[w.skin][2])
  paint()
  panel.innerHTML = `<div class="orbitrow"><b id="bank"></b><button aria-label="Close exploration" data-go="close">×</button></div>
    <div class="orbitrow"><button data-go="prev" aria-label="Previous station">‹</button><h2></h2><button data-go="next" aria-label="Next station">›</button></div>
    <div id="view"></div><nav>${['Diner','Mills','Farm','Estate','Skins'].map((n,i)=>`<button data-go="${i}">${n}</button>`).join('')}</nav>
    <p id="brief"></p><div id="choices"></div><small>Swipe the scene to travel · Esc to leave</small>`
  const el = s=>panel.querySelector(s)
  const actions=new Map()
  function render() {
    const total=read()
    const dry=total>=shortage && !w.raw
    map.classList.toggle('empty',dry)
    map.lastChild.textContent=dry?'Farm':'Explore'
    map.setAttribute('aria-label',dry?'Out of potatoes · Open farm':'Explore space')
    if (!panel.open) return
    el('#bank').textContent = '$'+num(w.cash)+'  ·  '+num(w.stock)+' grated  ·  '+(total<shortage?'∞':num(w.raw))+' raw'
    el('h2').textContent=names[page]
    panel.querySelectorAll('nav button').forEach((btn,i)=>btn.classList.toggle('here',i===page))
    const art = scene(page,w)
    if (lastArt!==art) { el('#view').innerHTML=art; lastArt=art }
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
    const buy=(id,label,cost,fn)=>add(id,label,'$'+fmt(cost),()=>purchase(w,cost,fn),w.cash<cost)
    let brief
    if (page===0) {
      brief=total<10000?'Reach 10,000 grated to claim your orbital restaurant. Each serving earns $3 per potato.':
        !w.branches?'Gary settled for a lifetime of fries. Your first diner is on the house.':
        guests[w.served%4]+' wants '+fmt(w.frying||w.ready?w.order:portions(w))+' fries. '+fmt(w.served)+' orders served · '+w.branches+' diner'+(w.branches>1?'s':'')+'.'
      if (!w.branches) add('open','Open the diner','Free',()=>w.branches++,total<10000)
      else {
        add('fry',w.frying?'Frying…':w.ready?'Order ready':'Fry potatoes',w.frying?w.frying.toFixed(1)+'s':fmt(portions(w))+' grated',()=>fry(w),!!(w.ready||w.frying)||w.stock<portions(w))
        add('serve','Serve '+guests[w.served%4],'$'+fmt(3*(w.frying||w.ready?w.order:portions(w))),()=>serve(w),!w.ready)
        if (!w.cooks) buy('cook','Hire a fry cook',120,()=>w.cooks++)
        if (!w.servers) buy('server','Hire a server',180,()=>w.servers++)
        if (w.branches<17) buy('branch','Add diner · 2× next order',450*2**(w.branches-1),()=>w.branches++)
        brief += (w.cooks?' Cook on duty.':'')+(w.servers?' Server on duty.':'')
      }
    } else if (page===1) {
      brief='Fleet output '+num(millRate(w))+'/s. Choose a bay to install or upgrade its grater.'+(dry?' Supply empty. Visit Farm.':'')
      w.fleet.forEach((t,i)=>{
        const id='bay'+i
        const title='Bay '+(i+1)+' · '+(machines[t]||machines[7])+' · '+num(2*5**Math.min(t,7))+'/s'
        if(t===8) add(id,title,'Installed',null,true)
        else buy(id,title,300*5**t,()=>w.fleet[i]++)
      })
    } else if (page===2) {
      brief=total<shortage?'The freighters run out at 100,000. Till a field now to stock up.':
        (w.land?plots[w.land-1]:'Untilled')+' · '+fmt(w.raw)+' raw potatoes · +'+fmt(harvestRate(w))+'/s. Mills consume raw potatoes.'
      if(w.land<plots.length) buy('till','Till · '+plots[w.land],w.land?500*4**(w.land-1):0,()=>w.land++)
      if(w.land) {
        add('harvest','Harvest by hand','+'+fmt(12*yieldPerPlot(w)),()=>w.raw+=12*yieldPerPlot(w))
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
  }
  function visit(i) {
    page=(i+names.length)%names.length
    el('#choices').replaceChildren()
    panel.scrollTop=0
    render()
    track('station',{station:names[page]})
  }
  function open(i) {
    if (!panel.open) panel.showModal()
    visit(i)
  }
  map.onclick=()=>open(read()>=shortage&&!w.raw?2:page)
  panel.onclick=e=>{
    const id=e.target.closest('button')?.dataset.go
    if (!id) return
    if (id==='close') return panel.close()
    if (id==='prev'||id==='next') return visit(page+(id==='next'?1:-1))
    if (/^\d$/.test(id)) return visit(Number(id))
    if (!actions.get(id)) return
    actions.get(id)()
    save()
    render()
    track('station-action',{action:id})
  }
  el('#view').onpointerdown=e=>{startX=e.clientX;el('#view').setPointerCapture(e.pointerId)}
  el('#view').onpointerup=e=>{
    if(Math.abs(startX-e.clientX)>38) visit(page+Math.sign(startX-e.clientX))
    else if(page===0 && w.branches) {
      const box=el('#view').getBoundingClientRect()
      el(e.clientX<box.left+box.width/2?'[data-go=fry]':'[data-go=serve]').click()
    }
  }
  window.addEventListener('storage',e=>{
    if(e.key!==key || !e.newValue) return
    try { Object.assign(w,JSON.parse(e.newValue)) } catch { return }
    paint()
    render()
  })
  render()
  return {
    explore:()=>open(0),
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
