import { requireThat as check } from '../contracts/index.mjs'

// Fui yo, exposed bridge. Shape the upper voice in four-bar breaths.
const touch = [
  54,58,56,48,
  57,63,61,53, 60,64,58,46,
  78,72,74,67, 81,75,71,62,
  56,60,55,49, 61,66,59,48,
  60,57,51,43,
  73,67,77,69, 82,76,71,59,
  51,46,43,52
]

export function upright(notes) {
  check(notes.length === touch.length*3,'Expected the 44-bar space part')
  return notes.map((n,i) => {
    const bar = Math.floor(i/3), finger = i%3, down = bar*3840
    check(n.startTick >= down && n.startTick < n.endTickExclusive &&
      n.endTickExclusive <= down+3840,'Unexpected chord boundary')
    const spread = bar<4 || bar>=40 ? [0,-19,32] : bar>=20 && bar<28 ? [0,9,-9] : [0,-9,12]
    const startTick = n.startTick+spread[finger]
    // Lift the middle finger first. Leave the vowel clear in bar 32.
    const lift = bar===31 ? [120,320,0] : [95,285,0]
    const endTickExclusive = n.endTickExclusive-lift[finger]
    check(startTick>=down && startTick<endTickExclusive &&
      (bar!==31 || endTickExclusive<=down+1800),'Check the piano release')
    return {...n,startTick,endTickExclusive,velocity:touch[bar]+[-3,-11,4][finger]}
  })
}
