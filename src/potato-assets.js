// Change the revision when the baked mesh or maps change. Cache Storage
// can be unavailable in private browsing, so it must never gate rendering.
const revision = 'v1'
const store = 'spudnik-potato-' + revision
async function openCache() {
  try {
    return await caches.open(store)
  } catch {
    return null
  }
}
const cache = openCache()

async function load(name, decode) {
  const url = new URL('./'+name+'?'+revision,document.baseURI).href
  const storage = await cache
  if (storage) {
    try {
      const hit = await storage.match(url)
      if (hit) return await decode(hit)
    } catch { /* Replace an unreadable entry from the network. */ }
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error('Failed to load '+name)
  const copy = storage && response.clone()
  const data = await decode(response)
  if (copy) storage.put(url,copy).catch(()=>{})
  return data
}

async function image(response) {
  const src = URL.createObjectURL(await response.blob())
  try {
    const img = new Image()
    img.src = src
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(src)
  }
}

export function loadPotato(lite) {
  const suffix = lite ? '-lite' : ''
  const width = lite ? 128 : 256
  const height = lite ? 192 : 384
  return Promise.all([
    load('tuber'+suffix+'.bin',async response=>{
      const data = await response.arrayBuffer()
      if (data.byteLength !== (width+1)*(height+1)*6) throw new Error('Invalid potato mesh')
      return new Int16Array(data)
    }),
    load('skin'+suffix+'.webp',image),
    load('relief'+suffix+'.webp',image)
  ]).then(([positions,skin,relief])=>({positions,skin,relief,width,height}))
}
