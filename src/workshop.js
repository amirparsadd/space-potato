import { upgrades, balance, loadLevels, buy, Drive, output } from './upgrades.js'

const get = id => document.getElementById(id)
const format = amount => amount.toLocaleString('en-US')
const panel = get('workshop')
const motor = get('motor')
const turbo = get('turbo')
const shop = get('shop')
const list = get('parts')
const engine = new Drive()
const rows = new Map()
let levels, total

for (const [id,part] of Object.entries(upgrades)) {
  const row = document.createElement('li')
  row.innerHTML = `
    <div class="part-icon"><svg viewBox="0 0 24 24"><path d="${part.icon}"/></svg></div>
    <div class="part">
      <h3>${part.title}</h3>
      <div class="levels" aria-hidden="true">${'<i></i>'.repeat(part.prices.length)}</div>
      <p></p>
    </div>
    <button data-part="${id}"></button>`
  list.append(row)
  rows.set(id,row)
}

function renderShop() {
  const left = balance(total,levels)
  get('wallet').textContent = format(left)+' starch'
  get('yield').textContent = '+'+output(levels)+' per batch'
  for (const [id,row] of rows) {
    const part = upgrades[id]
    const n = levels[id]
    const price = part.prices[n]
    const button = row.querySelector('button')
    const info = row.querySelector('p')
    const max = price === undefined
    info.textContent = part.detail(max ? n : n+1)
    row.querySelectorAll('i').forEach((el,i) => el.classList.toggle('earned',i<n))
    button.disabled = max || price>left
    button.textContent = max ? 'Max' : format(price)
    button.classList.toggle('max',max)
    button.setAttribute('aria-label',max ? part.title+' fully upgraded' :
      `Buy ${part.title} level ${n+1} for ${price} starch. ${info.textContent}`)
  }
}

function updateButtons() {
  const autoText = !engine.enabled ? 'Auto off' : engine.cooling ? 'Cool '+Math.ceil(engine.cooling)+'s' : 'Auto on'
  const boostText = engine.boost ? 'Boost '+Math.ceil(engine.boost)+'s' :
    engine.cooldown ? Math.ceil(engine.cooldown)+'s' : 'Turbo'
  if (motor.textContent !== autoText) {
    motor.textContent = autoText
    motor.setAttribute('aria-pressed',String(engine.enabled))
    motor.classList.toggle('cooling',!!engine.cooling)
  }
  if (turbo.querySelector('span').textContent !== boostText) {
    turbo.querySelector('span').textContent = boostText
    turbo.disabled = !!(engine.boost || engine.cooldown)
    turbo.classList.toggle('active',!!engine.boost)
    document.querySelector('main').classList.toggle('boosting',!!engine.boost)
  }
}

export function setupWorkshop(getTotal, onChange) {
  function restore() {
    total = getTotal()
    levels = loadLevels(total,levels)
    engine.enabled = !!levels.motor
    try { engine.enabled &&= localStorage.getItem('spudnik.motor') !== 'off' } catch {}
    onChange(levels)
    refresh(total)
  }
  function refresh(count) {
    total = count
    const left = balance(total,levels)
    get('funds').textContent = format(left)
    shop.classList.toggle('ready',Object.keys(upgrades).some(id => upgrades[id].prices[levels[id]]<=left))
    motor.hidden = !levels.motor
    turbo.hidden = !levels.turbo
    updateButtons()
    if (panel.open) renderShop()
  }
  shop.onclick = () => {
    renderShop()
    panel.showModal()
    panel.scrollTop = 0
  }
  get('close-shop').onclick = () => panel.close()
  list.onclick = e => {
    const id = e.target.closest('button')?.dataset.part
    if (!id) return
    total = getTotal()
    levels = loadLevels(total,levels)
    if (!buy(total,levels,id)) return
    window.umami?.track('upgrade',{id,level:levels[id]})
    if (id === 'motor' && levels.motor === 1) {
      engine.enabled = true
      try { localStorage.setItem('spudnik.motor','on') } catch {}
    }
    onChange(levels)
    refresh(total)
  }
  motor.onclick = () => {
    engine.enabled = !engine.enabled
    try { localStorage.setItem('spudnik.motor',engine.enabled ? 'on' : 'off') } catch {}
    updateButtons()
  }
  turbo.onclick = () => {
    engine.startBoost(levels.turbo)
    updateButtons()
  }
  restore()
  return {
    refresh,restore,
    get open() { return panel.open },
    get value() { return output(levels) },
    get strength() { return engine.boost ? 2 : 1 },
    advance(dt,grater,onCut,manual,elapsed) {
      engine.advance(dt,levels,grater,onCut,manual,elapsed)
      updateButtons()
    }
  }
}
