export const basePasses = 12
export const rail = 4.16

export class Stroke {
  constructor(atFoot = false) {
    this.position = atFoot ? 1 : 0
  }

  progress = 0
  get x() { return (.5-this.position)*rail }

  // Positive travel runs from the handle to the foot. Down and left
  // both cut. Up is always a free return, even on a diagonal swipe.
  move(dx,dy,pixels,strength = 1) {
    const travel = dy < 0 ? Math.min(dy,-dx) : Math.abs(dy) >= Math.abs(dx) ? dy : -dx
    return this.slide(travel/pixels/rail * (travel > 0 ? .9 : 1),strength)
  }

  slide(amount,strength = 1) {
    const before = this.position
    this.position = Math.min(1,Math.max(0,before+amount))
    const cut = Math.max(0,this.position-before)
    this.progress = Math.min(1,this.progress+cut*strength/basePasses)
    if (this.progress > 1-1e-8) this.progress = 1
    return cut*rail
  }
}
