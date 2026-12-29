const limit = 2.08
const travelPerPotato = 40

// Slide on one rail. A vertical swipe and a drag along the sloped
// grater both work, even on the much steeper phone layout.
export class Stroke {
  constructor(atFoot = false) {
    this.x = atFoot ? -limit : limit
  }

  progress = 0

  move(dx, dy, pixels) {
    const travel = Math.abs(dy) >= Math.abs(dx) ? dy : -dx
    if (travel < 0 || dy < 0) {
      this.x = Math.min(limit, this.x + Math.max(-travel, -dy) / pixels)
      return 0
    }

    // The cutting edge resists pressure. The return slides freely.
    const distance = Math.min(this.x + limit, travel * .70 / pixels)
    this.x -= distance
    this.progress = Math.min(1, this.progress + distance / travelPerPotato)
    return distance
  }
}
