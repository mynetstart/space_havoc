// Art that is painted once and reused lives on extra canvases called layers.
// A browser may discard the pixels of every canvas at any time, for example
// when the graphics driver restarts or a phone puts the game in the
// background. The layers then have to be painted again.
const caches = []
let generation = 0

// Register a function that forgets cached layers. They are repainted when
// they are next needed.
export const onWipe = (forget) => caches.push(forget)
export function wipe() {
  generation++
  for (const forget of caches) forget()
}
export function layer(width, height) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  const born = generation
  // One incident restores many canvases. Only the first needs a response.
  el.addEventListener('contextrestored', () => born === generation && wipe())
  return el
}
// Phones have little canvas memory and may be slow to collect it.
export function release(el) {
  if (el) el.width = el.height = 0
}

// Some browsers clear canvases in the background without any event, so test
// one opaque pixel of a layer when the game is visible again.
const probe = document
  .createElement('canvas')
  .getContext('2d', { willReadFrequently: true })
export function verify(el) {
  if (!el) return
  probe.clearRect(0, 0, 1, 1)
  probe.drawImage(el, el.width / 2, el.height / 2, 1, 1, 0, 0, 1, 1)
  if (!probe.getImageData(0, 0, 1, 1).data[3]) wipe()
}
