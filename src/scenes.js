import { guests } from './economy.js'

const repeat = (n,draw) => Array.from({length:n},(_,i)=>draw(i)).join('')
const colors = ['#7df1bd','#f39dc9','#ffcd70','#8ddcff']
function diner(w) {
  const guest = w.served%guests.length
  return `<path fill="#24334b" d="M20 160V48Q20 5 64 5H316Q360 5 360 48V160H343V50Q343 20 315 20H65Q37 20 37 50V160Z"/>
    <g fill="${colors[guest]}" stroke="#161832" stroke-width="3">
    <path d="M222 136V83Q216 43 262 43T302 83V136Z"/>
    <path d="M241 53L230 25M280 53L291 25"/><circle cx="230" cy="25" r="7"/><circle cx="291" cy="25" r="7"/>
    ${repeat(guest+1,i=>`<circle cx="${261+(i-guest/2)*17}" cy="74" r="7" fill="#19203a"/><circle cx="${263+(i-guest/2)*17}" cy="72" r="2" fill="white" stroke="none"/>`)}
    <path d="M248 94Q261 110 275 94" fill="none"/></g>
    <path fill="#805471" d="M0 121H380V165H0Z"/><path stroke="#ffb382" stroke-width="7" d="M0 121H380"/>
    <path fill="#486482" d="M60 86H166L152 138H74Z"/><path stroke="#96bed0" stroke-width="8" d="M58 87H168"/>
    ${w.frying?repeat(10,i=>`<circle fill="#ffcd70" cx="${77+i*8}" cy="${76-i%3*12}" r="4"/>`):''}
    <ellipse cx="260" cy="134" rx="50" ry="9" fill="#f3f5ff"/>
    ${w.ready?repeat(11,i=>`<rect x="${234+5*i}" y="${101+i%4*4}" width="6" height="27" rx="2" fill="#ffbd50" transform="rotate(${i*5-25} 260 130)"/>`):''}`
}
function farm(w) {
  return `<circle cx="288" cy="60" r="32" fill="#ffce73"/><path fill="#438e88" d="M0 100L80 37L135 75L178 46L282 92L338 60L380 89V165H0Z"/>
    <path fill="#724839" d="M0 94H380V165H0Z"/>
    ${repeat(w.land,i=>`<path d="M${130+i*16} 94L${-35+i*63} 165" stroke="#dc9860" stroke-width="13"/>`)}
    ${repeat(w.farmers,i=>`<g transform="translate(${32+i*34} 86)"><path stroke="#85def6" stroke-width="15" d="M0 0v22"/><circle r="9" fill="#ffbc91"/><path stroke="#ffda74" stroke-width="5" d="M-14 -5h28"/></g>`)}
    ${w.tractors?'<path fill="#f56851" d="M252 127V76H290V99H332V127Z"/><path fill="#b9f4ed" d="M258 82H284V99H258Z"/><circle cx="265" cy="128" r="21" fill="#202238"/><circle cx="321" cy="134" r="14" fill="#202238"/>':''}`
}
function garage(w) {
  return `<path fill="#22364c" d="M0 128H380V165H0Z"/>
    ${repeat(3,i=>w.assets.includes(i*2)?`<g transform="translate(${15+i*119} ${74-20*i})"><rect width="109" height="${56+i*20}" fill="#f5c99b"/><path fill="#c46854" d="M-6 0L54 -23L115 0Z"/>${repeat(3+i*3,k=>`<rect x="${11+k%3*32}" y="${9+20*Math.floor(k/3)}" width="21" height="14" fill="#407684"/>`)}</g>`:'')}
    ${repeat(3,i=>w.assets.includes(i*2+1)?`<g transform="translate(${7+i*122} 139)"><path d="M0 0L10 -15L36 -19L53 -33H78L93 -15L116 -8V3H0Z" fill="${colors[i]}"/><circle cx="26" r="12" fill="#0b101e"/><circle cx="94" r="12" fill="#0b101e"/></g>`:'')}
    ${!w.assets.length?'<path stroke="#ffcb78" stroke-dasharray="6 6" stroke-width="2" fill="none" d="M128 128V68L190 24L252 68V128Z"/>':''}`
}
export function scene(i,w) {
  const body = [
    ()=>diner(w),
    ()=>w.fleet.map((t,k)=>`<g transform="translate(${13+k*92} 25)" opacity="${t?1:.32}"><rect width="78" height="112" rx="16" stroke="${colors[k]}" stroke-width="3" fill="#28314a"/>${repeat(15,j=>`<ellipse cx="${19+j%3*20}" cy="${20+Math.floor(j/3)*15}" rx="7" ry="4" fill="#0b1021" stroke="#9cadc9"/>`)}<rect x="10" y="94" width="${7*t}" height="7" fill="${colors[k]}"/></g>`).join(''),
    ()=>farm(w),()=>garage(w),
    ()=>`<g transform="rotate(-25 190 82)"><ellipse cx="190" cy="82" rx="99" ry="61" fill="${['#df9e5b','#cc84fa','#73efbd','#ffcd47','#67baff'][w.skin]}"/>${repeat(7,k=>`<circle cx="${130+k*19}" cy="${58+k%3*24}" r="5" fill="#482935" opacity=".34"/>`)}</g>`
  ][i]()
  return `<svg viewBox="0 0 380 165" aria-hidden="true">${body}</svg>`
}
