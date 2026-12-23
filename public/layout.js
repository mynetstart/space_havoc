// Screens are laid out in 1280 × 720 units. A phone is wider than that, so
// controls and panels also use the free space on both sides of it. A camera
// notch is not free space.
export const side = { left: 0, right: 0 }

// Equal columns that reach from one side to the other.
export function columns(count, from, to, gap) {
  const x = from - side.left,
    w = (to + side.right - x - gap * (count - 1)) / count
  return Array.from({ length: count }, (_, i) => ({ x: x + i * (w + gap), w }))
}
// The shop shows one item on a stand to the left and six on shelves.
export const stand = () => ({
  x: 263 - side.left * 0.7,
  left: 65 - side.left,
  width: 396 + side.left * 0.6,
})
export function shelf(i, top = 126) {
  const { x, w } = columns(3, 537 + side.left * 0.65, 1228, 23)[i % 3]
  return [x, top + Math.floor(i / 3) * 216, w, 205]
}

// 3 × 3, with room for a name and price even at the 16:9 minimum.
export function alienCell(i) {
  const w = 133 + side.left / 3
  return [
    20 - side.left + (i % 3) * (w + 12),
    126 + Math.floor(i / 3) * 184,
    w,
    169,
  ]
}
export function alienShelf(i) {
  const [x, , w] = shelf(i)
  return [x, 119 + Math.floor(i / 3) * 191, w, 177]
}
