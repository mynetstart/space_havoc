import { layer, onWipe } from './layers.js'

// Cache the expensive light falloff and curved cells per material. Only
// the glints and a moving rim need to be drawn again on each frame.
const textures = new Map()
onWipe(() => textures.clear())
const tau = 2 * Math.PI
function texture(name, paint) {
  if (!textures.has(name)) {
    const tile = layer(320, 320),
      g = tile.getContext('2d')
    g.setTransform(2, 0, 0, 2, 160, 160)
    paint(g)
    textures.set(name, tile)
  }
  return textures.get(name)
}
function falloff(g, r, stops) {
  const f = g.createRadialGradient(0, 0, 0, 0, 0, r)
  for (const [k, col] of stops) f.addColorStop(k, col)
  g.fillStyle = f
  g.fillRect(-r, -r, 2 * r, 2 * r)
}
function facet(g, points, tint) {
  g.beginPath()
  for (let [x, y] of points) g.lineTo(x, y)
  g.closePath()
  g.fillStyle = tint
  g.fill()
}
function flash(g, x, y, r, tint) {
  g.save()
  g.translate(x, y)
  falloff(g, r, [
    [0, '#ffffff'],
    [0.19, tint + 'bb'],
    [1, tint + '00'],
  ])
  g.scale(1, 0.16)
  falloff(g, r, [
    [0, '#ffffff'],
    [1, '#ffffff00'],
  ])
  g.restore()
}

function glass(g, col) {
  // Vary the opacity with the viewing angle. Keep the face clear.
  falloff(g, 80, [
    [0, col + '00'],
    [0.64, col + '00'],
    [0.775, col + '76'],
    [1, col + '00'],
  ])
  g.beginPath()
  g.arc(0, 0, 62, 0, tau)
  g.clip()
  falloff(g, 62, [
    [0, col + '00'],
    [0.48, col + '07'],
    [0.75, col + '20'],
    [0.91, col + '54'],
    [0.968, col + 'd9'],
    [1, '#ebffff'],
  ])
  // A hex lattice projected onto the near hemisphere, compressed at
  // grazing angles. The alpha mask keeps the middle transparent.
  const size = 14
  for (let row = -5; row <= 5; row++)
    for (let i = -5; i <= 5; i++) {
      const x = (i + Math.abs(row % 2) * 0.5) * size * Math.sqrt(3),
        y = row * size * 1.5
      const radius = Math.hypot(x, y)
      if (radius > 101 || radius < 28) continue
      const points = []
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * tau) / 6,
          u = x + size * 0.955 * Math.cos(a),
          v = y + size * 0.955 * Math.sin(a),
          r = Math.hypot(u, v),
          scale = (62 * Math.sin(Math.min(Math.PI / 2, r / 62))) / r
        points.push([u * scale, v * scale])
      }
      g.globalAlpha = Math.min(1, (radius - 26) / 45)
      facet(g, points, (i + row) % 3 === 0 ? '#b3fbff37' : col + '19')
      g.lineWidth = 0.85
      g.strokeStyle = '#ccffffa6'
      g.stroke()
    }
  g.globalAlpha = 1
  g.rotate(-0.62)
  const light = g.createLinearGradient(0, -60, 0, -21)
  light.addColorStop(0, '#ffffffd9')
  light.addColorStop(0.45, '#e9ffff2e')
  light.addColorStop(1, '#ffffff00')
  g.beginPath()
  g.ellipse(0, -43, 33, 15, 0, 0, tau)
  g.fillStyle = light
  g.fill()
  g.beginPath()
  g.ellipse(2, -55, 15, 1.8, 0, 0, tau)
  g.fillStyle = '#fff'
  g.fill()
  g.beginPath()
  g.ellipse(25, -49, 3, 1.5, 0.36, 0, tau)
  g.fill()
  g.rotate(Math.PI)
  flash(g, -13, -58, 30, col)
}
// The shield pickup has a small cut-crystal crest, distinct from spawn protection.
function crest(g) {
  const border = [
    [0, -14],
    [13, -9],
    [12, 3],
    [8, 10],
    [0, 16],
    [-8, 10],
    [-12, 3],
    [-13, -9],
  ]
  facet(g, border, '#0e2c64')
  g.lineWidth = 1.5
  g.strokeStyle = '#bfffff'
  g.stroke()
  g.scale(0.84, 0.84)
  facet(g, border, '#3aeaff')
  facet(
    g,
    [
      [0, -14],
      [13, -9],
      [0, -5],
      [-13, -9],
    ],
    '#eaffff',
  )
  facet(
    g,
    [
      [0, -5],
      [13, -9],
      [8, 9],
      [0, 16],
    ],
    '#1471e8',
  )
  facet(
    g,
    [
      [0, -5],
      [8, 9],
      [0, 16],
      [-8, 9],
    ],
    '#00bfff',
  )
  facet(
    g,
    [
      [0, -9],
      [2, -2],
      [7, 0],
      [2, 2],
      [0, 10],
      [-2, 2],
      [-7, 0],
      [-2, -2],
    ],
    '#fff',
  )
}
export function forceField(c, x, y, tilt, t, col, guard) {
  c.save()
  c.translate(x, y)
  const k = 1 + 0.012 * Math.sin(t * 4)
  c.scale(k, k / tilt)
  const tex = texture('glass' + col, (g) => glass(g, col))
  c.drawImage(tex, -80, -80, 160, 160)
  const spin = t * 1.75
  flash(c, 61 * Math.cos(spin), 61 * Math.sin(spin), 13, col)
  if (guard) {
    c.translate(42, 42)
    crest(c)
  }
  c.restore()
}
function pool(g, col) {
  falloff(g, 80, [
    [0, '#060b298a'],
    [0.32, '#090724bb'],
    [0.45, col + '34'],
    [0.56, col + 'cd'],
    [0.62, col + '6b'],
    [0.8, col + '14'],
    [1, col + '00'],
  ])
  // Feathered light reflected off the floor under the soles.
  g.scale(1, 0.72)
  falloff(g, 48, [
    [0, '#030521fc'],
    [0.56, '#030521c4'],
    [1, '#03052100'],
  ])
}
export function footLight(c, x, y, col, lit, t, pulse = 0) {
  c.save()
  c.translate(x, y + 2)
  c.save()
  c.scale(lit ? 1 : 0.9, lit ? 0.58 : 0.5)
  c.globalAlpha = lit ? 1 : 0.78
  c.drawImage(
    texture('pool' + col, (g) => pool(g, col)),
    -80,
    -80,
    160,
    160,
  )
  // Swept tapered emitter streaks with opposing hot spots.
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = lit ? 0.98 : 0.55
  // A slim moving ribbon, sharp on the leading side and soft in its wake.
  for (let d of [0, Math.PI]) {
    const a = t * (lit ? 1.85 : 1.2) + d
    c.save()
    c.rotate(a)
    const sweep = c.createLinearGradient(0, -49, 0, 9)
    sweep.addColorStop(0, col + '00')
    sweep.addColorStop(0.86, col + 'cb')
    sweep.addColorStop(1, '#ffffff')
    c.beginPath()
    c.arc(0, 0, 46, -1.98, 0.1)
    c.bezierCurveTo(41, -10, 38, -30, 13, -42)
    c.quadraticCurveTo(-5, -46, -18, -42)
    c.fillStyle = sweep
    c.fill()
    flash(c, 45, 3, lit ? 18 : 11, col)
    c.restore()
  }
  if (pulse) {
    c.scale(1.6 - pulse * 0.58, 1.6 - pulse * 0.58)
    c.globalAlpha = pulse
    c.drawImage(textures.get('pool' + col), -80, -80, 160, 160)
  }
  c.restore()
  if (lit) {
    for (const d of [-1, 1]) {
      c.save()
      c.translate(38 * d, 2)
      c.scale(0.4, 0.82)
      falloff(c, 37, [
        [0, col + '6e'],
        [1, col + '00'],
      ])
      c.restore()
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.89 + 0.37 * i + (d > 0 ? 0.1 : 0)) % 1
        c.globalAlpha = Math.sin(k * Math.PI) * 0.86
        const h = 2 + k * 5,
          u = d * (39 + i * 5 + k * 3),
          v = -34 * k + 5
        facet(
          c,
          [
            [u, v - h],
            [u + 1.45, v],
            [u, v + h * 0.4],
            [u - 1.45, v],
          ],
          i === 0 ? '#ffffff' : col,
        )
      }
    }
  }
  c.restore()
}
