import { layer as canvas, onWipe, verify } from './layers.js'

// A seeded, layered star field. Only the nearest layers follow the camera.
let seed = 831
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const noise = new Float32Array(65536)
for (let i = 0; i < noise.length; i++) noise[i] = random()
const start = seed
function cloud(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y)
  let u = x - a,
    v = y - b
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const j = (b & 255) * 256,
    k = ((b + 1) & 255) * 256,
    l = a & 255,
    r = (a + 1) & 255
  return (
    ((1 - u) * noise[j + l] + u * noise[j + r]) * (1 - v) +
    v * ((1 - u) * noise[k + l] + u * noise[k + r])
  )
}
const layer = (w, h) => canvas(w, h).getContext('2d')
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function ellipse(c, x, y, w, h, fill) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
}
function stars() {
  const c = layer(1440, 840),
    low = layer(720, 420)
  const bits = low.createImageData(720, 420)
  for (let y = 0; y < 420; y++)
    for (let x = 0; x < 720; x++) {
      const i = (y * 720 + x) * 4,
        a = x / 85,
        b = y / 85,
        f = cloud(a, b)
      const v = b + 2.7 * cloud(a * 0.46, b * 0.84) - 1.26,
        u = a + 1.7 * cloud(a + 8, b)
      let n = 0
      for (let k = 1; k <= 64; k *= 2) n += cloud(u * k, v * k) / k
      const h = Math.max(
        0,
        1 - Math.abs((y - 350 + x * 0.36 + 72 * (f - 0.45)) / 212),
      )
      const m = h * h * Math.max(0, n - 0.4),
        spark = m * m,
        blue = cloud(a * 0.69 + 34, b * 0.53)
      bits.data[i] = 5 + 5 * f + spark * (161 - 142 * blue)
      bits.data[i + 1] = 7 + 6 * f + 48 * spark * blue + 21 * m
      bits.data[i + 2] = 31 + 34 * f + 140 * m + 45 * spark
      bits.data[i + 3] = 255
    }
  low.putImageData(bits, 0, 0)
  c.drawImage(low.canvas, 0, 0, 1440, 840)
  c.globalCompositeOperation = 'screen'
  for (let j = 0; j < 2700; j++) {
    const x = random() * 1440,
      y = random() * 840,
      r = 0.3 + random() ** 12 * 1.24
    if (r > 1.42) glow(c, x, y, 11, j % 2 ? '#408aff9b' : '#9b46ff9b')
    ellipse(c, x, y, r, r, j % 4 ? '#ced9ff99' : '#ffffffee')
  }
  return c.canvas
}
function planet(gold) {
  const c = layer(720, 440)
  c.translate(360, 220)
  glow(c, 0, 0, 220, gold ? '#ff684dae' : '#4079ffae')
  function rings(front) {
    c.save()
    c.scale(1, 0.21)
    for (const [radius, width, col] of [
      [230, 31, '#a4a3ff55'],
      [254, 8, '#dac5ffbf'],
      [271, 17, '#aa89ffbf'],
      [287, 3, '#ffdeff'],
      [297, 10, '#9579ffcf'],
      [315, 2, '#ccc8ff'],
    ]) {
      c.beginPath()
      c.arc(0, 0, radius, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2)
      c.strokeStyle = col
      c.lineWidth = width
      c.stroke()
    }
    c.restore()
  }
  if (!gold) rings(false)
  c.save()
  const g = c.createLinearGradient(0, -151, 0, 151)
  const cols = gold
    ? ['#fff68d', '#ffb350', '#fe5680', '#942479', '#371860']
    : ['#83ffff', '#508fff', '#a065ff', '#6139dd', '#1e115a']
  cols.forEach((col, i) => g.addColorStop(i / 4, col))
  ellipse(c, 0, 0, 150, 150, g)
  c.clip()
  for (let i = 0; i < 78; i++) {
    const y = random() * 310 - 154
    c.beginPath()
    c.moveTo(-156, y)
    c.bezierCurveTo(-60, y + 15, 45, y + 48, 157, y - 10)
    c.strokeStyle = i % 3 ? '#fff9ee15' : '#2513761c'
    c.lineWidth = 1 + random() ** 3 * 18
    c.stroke()
  }
  const shade = c.createRadialGradient(109, -115, 6, 80, -84, 245)
  for (const [v, col] of [
    [0, '#ffffff99'],
    [0.43, '#ffffff00'],
    [0.68, '#23156362'],
    [0.95, '#0e0c42d9'],
    [1, '#4c339a'],
  ])
    shade.addColorStop(v, col)
  ellipse(c, 0, 0, 150, 150, shade)
  c.restore()
  c.beginPath()
  c.arc(0, 0, 150, -2.37, 0.45)
  c.lineWidth = 3.5
  c.strokeStyle = gold ? '#ffe7b0' : '#99f4ff'
  c.stroke()
  if (!gold) rings(true)
  return c.canvas
}
function horizon() {
  const c = layer(1440, 590),
    g = c.createRadialGradient(720, 2030, 1550, 720, 2030, 2020)
  for (const [p, col] of [
    [0, '#090831'],
    [0.3, '#201474'],
    [0.49, '#5523aa'],
    [0.64, '#2b69cc'],
    [0.738, '#49cbff'],
    [0.757, '#efffff'],
    [0.766, '#7bbfff'],
    [0.8, '#438aff98'],
    [1, '#681eff00'],
  ])
    g.addColorStop(p, col)
  c.fillStyle = g
  c.fillRect(0, 0, 1440, 590)
  glow(c, 1120, 167, 140, '#ffbbedd9')
  glow(c, 1120, 167, 48, '#ffffffde')
  return c.canvas
}
function rock(c, x, y, r, a) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(r, r)
  function facet(points, col) {
    c.beginPath()
    for (const [u, v] of points) c.lineTo(u, v)
    c.closePath()
    c.fillStyle = col
    c.fill()
  }
  const A = [-0.96, -0.15],
    B = [-0.47, -0.95],
    D = [0.4, -0.81],
    E = [1, -0.19],
    F = [0.59, 0.69],
    G = [-0.32, 1],
    H = [-0.94, 0.57],
    P = [-0.45, 0.06],
    Q = [0.41, 0.28]
  facet([A, B, D, E, F, G, H], '#20184b')
  facet([A, B, P], '#7162bc')
  facet([P, B, D], '#a492fa')
  facet([D, E, Q, P], '#544293')
  facet([P, Q, G, H], '#35256b')
  facet([P, H, A], '#514087')
  facet([G, Q, F], '#19123b')
  c.restore()
}
let far, giant, moon, edge, backdrop
// The seed restarts so a repainted sky looks the same as before.
function paint() {
  seed = start
  far = stars()
  giant = planet(false)
  moon = planet(true)
  edge = horizon()
}
onWipe(() => (far = backdrop = null))
document.addEventListener(
  'visibilitychange',
  () => document.hidden || verify(far),
)
window.addEventListener('pageshow', () => verify(far))
// During a match the arena covers most of the sky, so use one still picture.
function battleSky() {
  const still = layer(1440, 840)
  still.translate(80, 60)
  universe(still, 0, null, false, false)
  still.fillStyle = '#05072b38'
  still.fillRect(-80, -60, 1440, 840)
  return still.canvas
}
export function universe(c, t, view, home, full) {
  if (view) {
    backdrop ||= battleSky()
    c.drawImage(backdrop, -80 - view.x * 0.045, -60 - view.y * 0.045)
    return
  }
  const k = full ? t : 0
  if (!far) paint()
  c.drawImage(far, -80, -60)
  function orbit(img, xx, yy, s, a) {
    c.save()
    c.translate(xx, yy)
    c.rotate(a)
    c.scale(s, s)
    c.drawImage(img, -360, -220)
    c.restore()
  }
  orbit(
    giant,
    home ? 119 : 79,
    home ? 232 : 263 + Math.sin(k * 0.4) * 6,
    home ? 0.82 : 0.7,
    -0.38,
  )
  orbit(moon, 1156, 175 + Math.sin(k * 0.48) * 6, 0.47, 0.43)
  c.drawImage(edge, -80, 263)
  if (!home) {
    c.fillStyle = '#07092d6b'
    c.fillRect(-400, -300, 2080, 1320)
  }
  for (const [u, v, r] of [
    [38, 478, 53],
    [1216, 538, 75],
    [1089, 320, 11],
    [61, 400, 14],
    [201, 335, 9],
    [1192, 352, 20],
    [1045, 140, 9],
    [240, 113, 10],
    [78, 660, 16],
  ]) {
    rock(c, u, v + Math.sin(k * 0.6 + u) * 9, r, u + k * 0.062)
  }
  c.lineCap = 'round'
  c.lineJoin = 'round'
  if (!full) return
  for (let i = 0; i < 32; i++) {
    const xx = (i * 313 + 124) % 1280,
      yy = (i * 237 + 78) % 720,
      r = 3 + 2.6 * Math.sin(k * 1.8 + i)
    ellipse(c, xx, yy, r, 0.8, '#bce9ffaf')
    ellipse(c, xx, yy, 0.8, 1.3 * r, '#ffffffab')
  }
  for (let j = 0; j < 3; j++) {
    const f = (t + j * 2.5) % 8
    if (f > 1.45) continue
    const xx = 1320 - 888 * f,
      yy = -138 + 374 * f + j * 131
    const g = c.createLinearGradient(xx, yy, xx + 159, yy - 68)
    g.addColorStop(0, '#c3feff')
    g.addColorStop(1, '#648dff00')
    c.strokeStyle = g
    c.lineWidth = 2.2
    c.beginPath()
    c.moveTo(xx, yy)
    c.lineTo(xx + 159, yy - 68)
    c.stroke()
    glow(c, xx, yy, 12, '#6eeaff')
  }
}
