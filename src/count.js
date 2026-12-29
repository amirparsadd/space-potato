const key = 'spudnik.grated'
const endpoint = import.meta.env.VITE_COUNTER_URL
const global = document.querySelector('#global')
let total = 0

export function read() {
  try {
    const saved = Number(localStorage.getItem(key))
    if (Number.isSafeInteger(saved) && saved >= 0) total = Math.max(total,saved)
  } catch { /* Private browsing can disable storage. */ }
  return total
}

export function recordPotato(amount) {
  total = read() + amount
  try { localStorage.setItem(key,String(total)) } catch { /* Keep this session's total. */ }
  if (endpoint && crypto.randomUUID) sync(crypto.randomUUID()+","+amount)
  return total
}

export function displayCount() {
  document.querySelector('#label').textContent = read().toLocaleString('en-US') + ' grated'
  return total
}

async function sync(id, retry = true) {
  try {
    const response = await fetch(endpoint,{
      method: id ? 'POST' : 'GET',
      body: id,
      cache: 'no-store',
      keepalive: !!id,
      signal: AbortSignal.timeout(8000)
    })
    if (!response.ok) throw new Error('Counter unavailable')
    const {count} = await response.json()
    if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid count')
    // An older poll may arrive after the response to a completion.
    if (count < Number(global.dataset.count)) return
    global.dataset.count = count
    global.textContent = count.toLocaleString('en-US') + ' worldwide'
    global.hidden = false
  } catch {
    if (id && retry) setTimeout(() => sync(id,false),3000)
    else global.hidden = true
  }
}

export function refreshGlobal() {
  if (endpoint && !document.hidden && document.querySelector('main').classList.contains('grating')) sync()
}

if (endpoint) {
  setInterval(refreshGlobal,30000)
  document.addEventListener('visibilitychange',refreshGlobal)
}
