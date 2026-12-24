// Decode each prop once. Menus draw on demand, so packs and the victory
// podium never block entry to a match.
const images = new Map()
export function loot(ctx, key, x, y, w, h, ready) {
  let image = images.get(key)
  if (!image) {
    image = new Image()
    images.set(key, image)
    if (ready) image.onload = ready
    image.src = '/loot/' + key + '.webp'
  }
  if (!image.naturalWidth) return false
  const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight)
  const width = image.naturalWidth * scale,
    height = image.naturalHeight * scale
  ctx.drawImage(image, x - width / 2, y - height / 2, width, height)
  return true
}
