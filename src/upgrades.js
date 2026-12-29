import { basePasses } from './stroke.js'

// Saves from the original shop only recorded levels.
const legacyPrices = {
  speed: [1,5,20,65,150,300,550,850,1200,1600],
  power: [3,40,250,1200],
  lanes: [10,180],
  motor: [15,100,650],
  turbo: [5,90,600],
}

export const upgrades = {
  speed: {
    title: 'Sharper blades', prices: [10,35,90,200,450,900,1600,2600,4000,6000],
    detail: n => `${basePasses-n} strokes per potato`,
    icon: 'M3 19 18 4l3 3-10 10q-3 3-8 2ZM5 4v5M2.5 6.5h5M18 15v6M15 18h6'
  },
  power: {
    title: 'Power potatoes', prices: [50,400,2000,8000],
    detail: n => `Each potato counts as ${power[n]}`,
    icon: 'M5 9c3-7 12-9 15-3 3 6-4 16-12 15-6-1-6-7-3-12ZM8 12h.2M12 7h.2M14 15h.2'
  },
  lanes: {
    title: 'Wider grater', prices: [150,1500],
    detail: n => `Grate ${n+1} potatoes side by side`,
    icon: 'M3 6V3h18v3M3 18v3h18v-3M2 12h20M6 8l-4 4 4 4M18 8l4 4-4 4'
  },
  motor: {
    title: 'Auto-grater', prices: [500,2000,6000],
    detail: n => `Runs ${runTime[n]}s, cools for ${restTime[n]}s`,
    icon: 'M12 2v3M5 5l2 2M19 5l-2 2M4 10Q4 7 8 7h8q4 0 4 3v7q0 3-4 3H8q-4 0-4-3zM8 12v2M16 12v2M10 17h4M1 12v3M23 12v3'
  },
  turbo: {
    title: 'Turbo boost', prices: [250,1200,4500],
    detail: n => `${boostTime[n]}s of automatic grating at 4× speed`,
    icon: 'M3 17a10 10 0 1 1 18 0M5 12h2M12 5v2M12 14l5-6M10 15a2 2 0 1 0 4 0 2 2 0 0 0-4 0M6 21h12'
  }
}
const power = [1,2,3,5,8]
const runTime = [0,12,18,24]
const restTime = [0,5,4,3]
const boostTime = [0,5,8,12]
const storageKey = 'spudnik.workshop'
const ids = Object.keys(upgrades)

export function loadLevels(total, fallback = {}) {
  let saved = fallback
  try { saved = JSON.parse(localStorage.getItem(storageKey)) || fallback } catch {}
  const levels = {}
  for (const id of ids) {
    const n = saved?.[id]
    levels[id] = Number.isInteger(n) && n >= 0 && n <= upgrades[id].prices.length ? n : 0
  }
  // Track actual spending so future price changes only affect new purchases.
  levels.spent = saved.spent ?? ids.reduce((sum,id) =>
    sum + legacyPrices[id].slice(0,levels[id]).reduce((a,b) => a+b,0),0)
  if (!Number.isSafeInteger(levels.spent) || levels.spent < 0 || levels.spent > total) {
    return Object.fromEntries([...ids,'spent'].map(id => [id,0]))
  }
  return levels
}

export function balance(total,levels) {
  return total - levels.spent
}

export function buy(total, levels, id) {
  const price = upgrades[id].prices[levels[id]]
  if (price === undefined || balance(total,levels) < price) return false
  levels[id]++
  levels.spent += price
  try { localStorage.setItem(storageKey,JSON.stringify(levels)) } catch {}
  return true
}

export function sharpness(levels) {
  return basePasses/(basePasses-levels.speed)
}

export function output(levels) {
  return power[levels.power]*(levels.lanes+1)
}

// The motor and boost drive the same rail as the player. Walk through
// reversals even on slow frames, so distance is independent of frame rate.
export class Drive {
  enabled = false
  running = 0
  cooling = 0
  boost = 0
  cooldown = 0
  returning = true

  startBoost(level) {
    if (!level || this.cooldown > 0 || this.boost > 0) return
    this.boost = boostTime[level]
  }

  advance(dt, levels, grater, onCut, manual = false, elapsed = dt) {
    const motor = levels.motor
    const boosted = this.boost > 0
    this.cooldown = Math.max(0,this.cooldown-elapsed)
    if (this.cooling > 0) this.cooling = Math.max(0,this.cooling-elapsed)
    if (!boosted && (manual || !this.enabled || !motor || this.cooling)) return
    const duration = boosted ? Math.min(dt,this.boost) : Math.min(dt,runTime[motor]-this.running)
    if (boosted) {
      this.boost -= duration
      if (!this.boost) this.cooldown = 25
    } else {
      this.running += duration
      if (this.running >= runTime[motor]) {
        this.running = 0
        this.cooling = restTime[motor]
      }
    }

    if (manual) return
    // Two leg lengths per cycle. Turbo doubles the cadence and bite.
    // Apply sharpness to motor speed so each level pays off even
    // when the motor completes full passes.
    let travel = duration * (boosted ? 8 : 4) * (1+levels.speed*.1)
    while (travel > 0) {
      const room = this.returning ? grater.position : 1-grater.position
      const step = Math.min(travel,room)
      if (step > 0) {
        const cut = grater.drive(this.returning ? -step : step, boosted ? basePasses : basePasses/2)
        if (cut && onCut(cut)) break
      }
      travel -= step
      if (step >= room) this.returning = !this.returning
    }
  }
}
