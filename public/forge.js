import { layer, onWipe } from './layers.js'
import { remixes as SKINS } from './discs.js'
// Project the raised body and its independent moving parts onto a tilted plane.
// Radii use 100 as one cosmetic. Z points out of the disc.
const tau = Math.PI * 2,
  cos = Math.cos,
  sin = Math.sin,
  white = '#fffef7',
  ink = '#100f31',
  night = '#211847'
export function glow(c, x, y, r, col, alpha = 1) {
  c.save()
  c.globalAlpha *= alpha
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(0.45, col + '68')
  g.addColorStop(1, col + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.restore()
}
function grad(g, arr) {
  arr.forEach((col, i) => g.addColorStop(i / (arr.length - 1), col))
  return g
}
function line(c, pts, col, w, closed = false) {
  c.beginPath()
  for (const [x, y] of pts) c.lineTo(x, y)
  if (closed) c.closePath()
  c.lineWidth = w
  c.strokeStyle = col
  c.stroke()
}
function path(c, pts, f, s, w = 0.65) {
  c.beginPath()
  for (const [x, y] of pts) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = f
  c.fill()
  if (s) {
    c.strokeStyle = s
    c.lineWidth = w
    c.stroke()
  }
}
function oval(c, x, y, rx, ry, f, s, w) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, tau)
  if (f) {
    c.fillStyle = f
    c.fill()
  }
  if (s) {
    c.strokeStyle = s
    c.lineWidth = w
    c.stroke()
  }
}
export function flare(c, x, y, r, col, n = 4, rot = 0, k = 0.23) {
  const pts = []
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n + rot,
      rad = i % 2 ? r * k : r
    pts.push([x + cos(a) * rad, y + sin(a) * rad])
  }
  path(c, pts, col)
}
function jewel(c, x, y, r, skin, seed) {
  const colors = [
    '#fff5ff',
    '#f6b6ff',
    '#8031ef',
    '#4620c1',
    '#bc68ff',
    '#6a39df',
    '#fe8bfd',
    '#ae55f8',
  ]
  const tilt = cos(seed) * 0.11
  const verts = [
    [-1, -0.24],
    [-0.55, -0.78],
    [0.55, -0.78],
    [1, -0.24],
    [0.04, 1.07],
    [-0.53, -0.2],
    [0.52, -0.2],
    [0.03, -0.76],
  ].map(([a, b]) => [x + (a + b * tilt) * r, y + b * r])
  path(c, verts.slice(0, 5), skin.deep, skin.edge, r * 0.115)
  ;[
    [0, 1, 5],
    [1, 7, 5],
    [0, 5, 4],
    [5, 6, 4],
    [7, 6, 5],
    [7, 2, 6],
    [2, 3, 6],
    [3, 4, 6],
  ].forEach((ids, i) =>
    path(
      c,
      ids.map((k) => verts[k]),
      colors[i],
      '#fff5ff80',
      r * 0.022,
    ),
  )
  flare(c, x - r * 0.49, y - r * 0.19, r * (0.26 + sin(seed * 2) * 0.11), white)
}
function starCore(c, x, y, r, t) {
  c.save()
  c.translate(x, y)
  c.rotate(0.14 * sin(t * 2))
  for (let i = 2; i >= 0; i--) {
    c.save()
    c.translate(0, i * 2.1)
    const pts = Array.from({ length: 10 }, (_, j) => {
      const a = (tau * j) / 10 - Math.PI / 2
      const k = (j % 2 ? 0.55 : 1) * r
      return [cos(a) * k, sin(a) * k]
    })
    path(
      c,
      pts,
      i
        ? '#ff714d'
        : grad(c.createLinearGradient(0, -r, 0, r), [
            '#ffffce',
            '#ffeb59',
            '#ff9f24',
          ]),
      i ? '#9e265b' : '#fff5cd',
      i ? 3.9 : 1.6,
    )
    c.restore()
  }
  for (const d of [-1, 1]) {
    oval(c, d * 0.235 * r, 0, 0.076 * r, 0.138 * r, '#491139')
    oval(c, d * 0.235 * r - 0.6, -r * 0.05, 0.029 * r, 0.04 * r, white)
    oval(c, d * 0.39 * r, r * 0.147, 0.09 * r, 0.044 * r, '#ff706b')
  }
  c.beginPath()
  c.moveTo(-r * 0.11, r * 0.112)
  c.quadraticCurveTo(0, r * 0.255, r * 0.11, r * 0.112)
  c.strokeStyle = '#591044'
  c.lineWidth = 1.6
  c.stroke()
  c.restore()
}
// The chassis, floating blades and orbiting lamps all share one projection.
export function sculpt(
  c,
  id,
  x,
  y,
  r,
  time,
  phase,
  tilt = 0.59,
  bank = -0.26,
  detail = 2,
) {
  const s = SKINS[id],
    { tone, flare: bright, edge, deep } = s
  const a = phase,
    zScale = Math.sqrt(1 - tilt * tilt)
  c.save()
  c.translate(x, y)
  c.scale(r / 100, r / 100)
  c.rotate(bank)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const map = (rad, ang, z = 0) => [
    rad * cos(ang),
    rad * tilt * sin(ang) - z * zScale,
  ]
  const ellipse = (rad, z, f, b, w) =>
    oval(c, 0, -z * zScale, rad, rad * tilt, f, b, w)
  const v = (top, bottom, ...cols) =>
    grad(c.createLinearGradient(-8, top, 8, bottom), cols)
  const sheen = (...cols) =>
    grad(c.createLinearGradient(-96, -40, 102, 18), cols)
  const arc = (radius, h, angle, length, col, width) => {
    c.beginPath()
    c.ellipse(0, -h * zScale, radius, radius * tilt, 0, angle, angle + length)
    c.strokeStyle = col
    c.lineWidth = width
    c.stroke()
  }
  if (detail) {
    c.save()
    c.scale(1, tilt + 0.17)
    c.globalCompositeOperation = 'lighter'
    glow(c, 0, 0, 149, tone, 0.52)
    c.restore()
  }
  const chassis = [76, 72, 83, 80, 73, 77][id]
  ellipse(chassis, -10, ink, edge, 1.9)
  ellipse(chassis, -8, sheen(night, deep, ink, tone, ink), tone, 3.5)
  ellipse(chassis, -3, sheen(ink, '#7587ad', ink, '#4d558e', night), edge, 1.6)
  ellipse(
    chassis,
    2,
    v(-52, 54, '#505681', '#100c2e', '#32346b', ink),
    ink,
    1.3,
  )
  ellipse(chassis - 3, 3, null, tone, 2.1)
  ellipse(51, 4, ink, edge, 1)
  if (detail > 0) {
    for (let i = 0; i < 36; i++)
      arc(
        chassis - 7,
        4,
        a + (i * tau) / 36,
        0.083,
        i % 3 ? '#9aa0da88' : edge,
        i % 3 ? 1 : 2,
      )
  }
  // Each raised plate is a mesh of triangles around a ridge. Visible
  // outer walls are shaded separately from the upper and inset surfaces.
  function plate(points, ridge, angle, palette, thickness = 7) {
    const project = ([rad, ang, h]) => map(rad, angle + ang, h)
    const p = points.map(project),
      mid = project(ridge),
      base = p.map(([x, y]) => [x, y + thickness * zScale])
    path(c, base, ink, deep, 1.6)
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length
      if (p[j][0] < p[i][0])
        path(c, [p[i], p[j], base[j], base[i]], i % 2 ? deep : night, ink, 0.5)
    }
    const center = angle + ridge[1]
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length
      const pp = p[i],
        color = palette[i % palette.length]
      const lit = cos(center + 2.3 + i * 0.92) > 0.56
      path(
        c,
        [pp, p[j], mid],
        lit
          ? grad(c.createLinearGradient(pp[0], pp[1], mid[0], mid[1]), [
              edge,
              color,
            ])
          : color,
        color,
        0.37,
      )
    }
    line(c, p, edge, 1.02, true)
    if (detail) line(c, [p[0], p[1], p[2]], '#ffffffac', 1.16)
  }
  const gold = ['#fffcc3', '#ffc347', '#f58024', '#ffce51', '#fff2a2']
  if (id === 0) {
    // Three curved solar sails interlock with smaller hot-metal vanes.
    for (let i = 0; i < 3; i++) {
      const k = a + (i * tau) / 3
      plate(
        [
          [48, -0.65, 6],
          [75, -0.57, 8],
          [90, -0.24, 8],
          [91, 0.23, 8],
          [76, 0.64, 7],
          [51, 0.99, 6],
          [50, 0.55, 6],
        ],
        [65, 0.09, 17],
        k,
        [
          '#ff5b0a',
          '#ffa717',
          '#fff690',
          '#ff9908',
          '#e6360a',
          '#8b1522',
          '#ffa019',
        ],
      )
      plate(
        [
          [54, 0.28, 12],
          [69, 0.09, 14],
          [86, 0.05, 14],
          [107, 0.49, 9],
          [99, 0.93, 8],
          [88, 1.25, 7],
          [82, 0.88, 11],
          [68, 0.71, 11],
        ],
        [88, 0.53, 21],
        k,
        [
          '#f66b08',
          '#fff3a8',
          '#ffeb6a',
          '#ff7a0c',
          '#d33212',
          '#fc5016',
          '#ffb522',
          '#ffe24b',
        ],
      )
      arc(60, 14, k - 0.46, 0.6, ink, 5)
      arc(60, 15, k - 0.44, 0.51, bright, 1.7)
      arc(95, 5, k - 0.75, 0.7, bright, 1.6)
    }
  } else if (id === 1) {
    for (let i = 0; i < 6; i++) {
      const k = a + (i * tau) / 6,
        h = 9 + 2 * sin(time * 2 + i)
      plate(
        [
          [56, -0.4, 7],
          [73, -0.32, 9],
          [107, 0, h],
          [82, 0.26, 9],
          [56, 0.4, 6],
          [47, 0, 8],
        ],
        [76, -0.06, 24],
        k,
        ['#2a73ff', '#e8ffff', '#8beeff', '#1f9afc', '#3743d2', '#affdff'],
      )
      plate(
        [
          [56, 0.37, 7],
          [74, 0.38, 7],
          [91, 0.53, 12],
          [73, 0.68, 7],
          [55, 0.67, 7],
        ],
        [72, 0.54, 17],
        k,
        ['#476dff', '#bdffff', '#4eeaff', '#0958d5', '#3346af'],
      )
    }
  } else if (id === 2) {
    ellipse(88, 4, sheen('#ff8ac9', '#cc1ab3', '#721ca4', '#ff81e1'), edge, 2)
    for (let i = 0; i < 5; i++) {
      const k = a + (i * tau) / 5
      arc(72, 8, k + 0.08, 1.04, '#511076', 23)
      arc(72, 10, k + 0.1, 1.02, '#ff48be', 19)
      arc(73, 13, k + 0.11, 1, '#ffbff0', 9)
      arc(74, 15, k + 0.13, 0.52, '#fff1ff', 2)
      const [x, y] = map(73, k + 0.55, 17)
      flare(c, x, y, 8, '#db209f', 4, 0.38)
      flare(c, x, y - 1, 6, white, 4, 0.38)
      const [m, n] = map(87, k, 13)
      oval(c, m, n, 8.8, 7.2, '#ffec5d', '#ffeecb', 1.8)
      oval(c, m - 2, n - 2, 3, 2, white)
    }
    arc(99, 1, -a * 0.85, 5.49, bright, 1.2)
  } else if (id === 3) {
    for (let i = 0; i < 4; i++) {
      const k = a + (i * tau) / 4
      plate(
        [
          [48, -0.21, 7],
          [73, -0.34, 9],
          [97, -0.18, 9],
          [92, 0.65, 7],
          [57, 1.12, 8],
          [48, 0.9, 5],
        ],
        [71, 0.19, 21],
        k,
        ['#134747', '#467885', '#32506a', '#13233f', '#496476', '#2f5661'],
      )
      const q = [
        [60, -0.15, 17],
        [80, 0.05, 18],
        [78, 0.29, 17],
        [106, 0.14, 11],
        [78, 0.8, 15],
        [79, 0.51, 17],
        [58, 0.75, 17],
      ].map(([r, v, h]) => map(r, k + v, h))
      path(c, q, bright, ink, 2.4)
      line(c, [q[1], q[2], q[3]], white, 1.6)
      arc(91, 9, k - 0.21, 0.48, tone, 3)
      if (detail === 2) {
        const pts = Array.from({ length: 10 }, (_, n) =>
          map(
            98 + sin(time * 24 + n * 47 + i * 5) * 5,
            k + 0.22 + n * 0.105,
            12,
          ),
        )
        line(c, pts, tone, 2.6)
        line(c, pts, white, 0.72)
      }
    }
  } else if (id === 4) {
    for (let i = 0; i < 5; i++) {
      const k = a + (i * tau) / 5
      plate(
        [
          [44, -0.27, 7],
          [80, -0.27, 9],
          [98, 0.05, 9],
          [80, 0.15, 11],
          [101, 0.46, 13],
          [74, 0.95, 7],
          [49, 0.8, 7],
        ],
        [69, 0.35, 21],
        k,
        [
          '#451330',
          '#8d1835',
          '#fa4320',
          '#ff9926',
          '#c1142c',
          '#390b21',
          '#ed3233',
        ],
      )
      plate(
        [
          [50, -0.28, 12],
          [72, -0.34, 15],
          [91, -0.17, 14],
          [79, 0.18, 14],
          [84, 0.45, 14],
          [61, 0.68, 14],
        ],
        [65, 0.06, 25],
        k,
        ['#484461', '#322944', '#151735', '#211a36', '#100b23', '#692942'],
      )
      line(
        c,
        [
          map(51, k - 0.08, 17),
          map(67, k - 0.1, 24),
          map(65, k + 0.14, 24),
          map(78, k + 0.07, 17),
        ],
        tone,
        2,
      )
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const k = a + (i * tau) / 6
      plate(
        [
          [49, -0.46, 7],
          [74, -0.47, 7],
          [91, 0, 9],
          [74, 0.47, 7],
          [49, 0.46, 7],
        ],
        [71, 0, 21],
        k,
        ['#c764ff', '#eee1ff', '#772dce', '#55189d', '#af73f9'],
      )
      plate(
        [
          [53, -0.16, 16],
          [77, -0.14, 20],
          [101, 0, 14],
          [77, 0.14, 20],
          [53, 0.16, 16],
        ],
        [75, 0, 25],
        k,
        gold,
      )
      arc(89, 3, k + 0.12, 0.8, edge, 2.3)
      const [mx, my] = map(90, k + 0.52, 5)
      flare(c, mx, my, 9, '#ffc755', 4, 0, 0.5)
      flare(c, mx, my, 5, white)
    }
  }
  // Raised centre bearing with counter-rotating illumination.
  ellipse(51, 8, '#101024', edge, 1.3)
  ellipse(48, 11, v(-36, 33, edge, deep, ink, bright), ink, 1.25)
  ellipse(41, 13, ink, id === 5 ? edge : tone, 2.4)
  ellipse(36, 14, v(-28, 13, deep, ink, deep))
  for (let i = 0; i < 3; i++)
    arc(44, 13, (tau * i) / 3 - a * 1.2, 1.1, edge, 1.85)
  const up = -17 * zScale
  if (id === 0) {
    glow(c, 0, up, 54, tone, 0.97)
    for (let i = 0; i < 12; i++) {
      const k = a * 0.6 + (i * tau) / 12,
        q = 42 + 3 * cos(i * 3 + time * 4)
      path(
        c,
        [map(25, k - 0.15, 19), map(q, k + 0.12, 18), map(25, k + 0.18, 19)],
        i % 2 ? bright : tone,
      )
    }
    const g = grad(c.createRadialGradient(-9, up - 10, 1, 0, up, 28), [
      '#fff',
      '#fffbd0',
      '#ffe75c',
      '#ffa521',
      '#e7450f',
    ])
    oval(c, 0, up, 27, 26, g, '#fff4af', 1.3)
    oval(c, -9, up - 11, 6, 3, '#fff')
    arc(32, 18, time * 1.6, 3.6, white, 1.3)
  } else if (id === 1) {
    glow(c, 0, up, 34, tone, 0.65)
    for (let j = 0; j < 6; j++) {
      const k = -a * 0.37 + (j * tau) / 6
      line(c, [[0, up], map(36, k, 17)], white, 3.9)
      for (const d of [-1, 1])
        line(c, [map(18, k, 17), map(29, k + 0.27 * d, 17)], edge, 3)
    }
    flare(c, 0, up, 12, white, 6, 0, 0.57)
  } else if (id === 2) {
    starCore(c, 0, up - 5 + sin(time * 3) * 2, 33, time)
  } else if (id === 3) {
    glow(c, 0, up, 42, tone, 0.83)
    const bolt = [
      [3, -34],
      [-26, 4],
      [-5, 4],
      [-13, 32],
      [25, -8],
      [6, -8],
      [19, -34],
    ].map(([x, y]) => [x, y + up])
    path(
      c,
      bolt.map(([x, y]) => [x, y + 3]),
      deep,
      ink,
      2,
    )
    path(c, bolt, v(-55, 13, white, bright, tone), white, 1.5)
  } else if (id === 4) {
    glow(c, 0, up, 40, '#ff3801')
    oval(
      c,
      0,
      up,
      29,
      23,
      v(-44, 8, '#691242', '#0c0b26', '#260924'),
      '#ff6129',
      1.6,
    )
    for (const d of [-1, 1]) {
      path(
        c,
        [
          [d * 11, up - 12],
          [d * 30, up - 32],
          [d * 25, up - 5],
        ],
        v(up - 34, up - 6, bright, '#c2173c'),
        tone,
      )
      path(
        c,
        [
          [d * 5, up + 2],
          [d * 24, up - 7],
          [d * 15, up + 9],
          [d * 6, up + 8],
        ],
        bright,
        '#ff6a12',
        0.8,
      )
    }
  } else {
    glow(c, 0, up, 46, tone)
    jewel(c, 0, up - 9 + sin(time * 2) * 3, 28, s, time)
  }
  if (detail === 2) {
    for (let i = 0; i < 13; i++) {
      const k = i * 2.4 + time * 0.75
      const [u, v] = map(
        102 + 14 * sin(i * 8 + time * 2),
        k,
        10 + 8 * cos(i * 7 + time * 2),
      )
      if (id === 5 && i % 4 === 0) {
        jewel(c, u, v, 6, s, k)
        continue
      }
      const f = 0.5 + 0.5 * cos(i * 128 + time * 3.3)
      flare(
        c,
        u,
        v,
        1 + 5 * f,
        i % 2 ? bright : white,
        id === 2 ? 5 : 4,
        k,
        id === 2 ? 0.47 : 0.22,
      )
    }
    const [sx, sy] = map(82, -2.66 + 0.15 * sin(time), 17)
    glow(c, sx, sy, 20, white, 0.64)
    flare(c, sx, sy, 9, white)
  }
  c.restore()
}

// At arena scale use a fixed pool of small transparent frames instead of
// rebuilding every facet of all four projectiles on every animation frame.
const frames = new Map()
onWipe(() => frames.clear())
export function drawRemix(c, id, x, y, r, t, bank) {
  if (r > 50) {
    sculpt(c, id, x, y, r, t, t * 1.5, 0.61, bank, 1)
    return
  }
  const count = 24,
    frame = Math.floor((((((t * 1.7) % tau) + tau) % tau) / tau) * count),
    key = id * count + frame
  let sprite = frames.get(key)
  if (!sprite) {
    sprite = layer(144, 144)
    sculpt(
      sprite.getContext('2d'),
      id,
      72,
      72,
      61,
      frame * 0.09,
      (tau * frame) / count,
      0.69,
      0,
      0,
    )
    frames.set(key, sprite)
  }
  const b = (r * 72) / 61
  c.save()
  c.translate(x, y)
  c.rotate(bank)
  c.drawImage(sprite, -b, -b, b * 2, b * 2)
  c.restore()
}

// Follow the recorded path instead of predicting the flight. A bounce,
// deflection or early return changes the ribbon on the following update.
export function remixTrail(c, id, points, t, scale = 1) {
  if (points.length < 2) return
  const s = SKINS[id],
    n = points.length
  const coords = points.map((p, i) => {
    const a = points[Math.max(i - 1, 0)],
      b = points[Math.min(i + 1, n - 1)]
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy) || 1
    return { x: p.x, y: p.y, nx: dy / len, ny: -dx / len, k: (i + 1) / n }
  })
  const at = (p, r) => [p.x + r * p.nx * scale, p.y + r * p.ny * scale]
  const band = (w, f, alpha, offset = () => 0) => {
    const side = (sign) => coords.map((p) => at(p, sign * w * p.k + offset(p)))
    c.globalAlpha = alpha
    path(c, [...side(-1), ...side(1).reverse()], f)
  }
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.lineJoin = 'round'
  band(31, s.deep, 0.22)
  band(19, s.tone, 0.46)
  band(8, s.flare, 0.74)
  band(3, white, 0.9)
  for (const sign of [-1, 1]) {
    if (id === 3) {
      const seed = Math.floor(t * 12)
      const pts = coords.map((p, i) =>
        at(
          p,
          sign *
            (20 +
              sin(14.713 * i + seed + sign * 324) * sin(i * 2.35 - seed) * 21) *
            Math.sqrt(p.k),
        ),
      )
      c.globalAlpha = 0.75
      line(c, pts, s.tone, 5 * scale)
      line(c, pts, s.edge, 1.8 * scale)
    } else {
      const wave = (p) =>
        sign * (20 + 7 * sin(p.k * 16 + t * 5)) * Math.sqrt(p.k)
      band(3.6, s.tone, 0.71, wave)
      band(1.5, s.edge, 0.95, wave)
    }
  }
  const step = Math.max(1, Math.ceil(n / 26))
  for (let i = 0; i < n - 1; i += step) {
    const p = coords[i],
      k = p.k,
      wobble = sin(i * 53.7 + t * 4),
      r = (3 + 7 * k) * scale
    const [x, y] = at(p, wobble * (59 - 27 * k))
    c.globalAlpha = Math.min(1, k * 1.65)
    if (id === 2)
      flare(c, x, y, r, i % 3 ? '#ffdf26' : '#ff93ef', 5, i + t * 3, 0.47)
    else if (id === 1 || id === 5) {
      flare(
        c,
        x,
        y,
        r * 1.4,
        id === 5 && i % 3 ? s.edge : s.tone,
        4,
        -0.2 + wobble * 0.5,
        0.46,
      )
      flare(c, x, y, r * 0.87, white, 4, -0.2 + wobble * 0.5, 0.18)
    } else if (id === 3) flare(c, x, y, r, s.flare)
    else if (id === 4) {
      const yy = y - 44 * scale * (1 - k),
        rr = r * 0.77
      path(
        c,
        [
          [x - rr, yy],
          [x + rr, yy + rr],
          [x + rr * 0.3, yy - rr * 2.8],
        ],
        i % 3 ? s.tone : s.flare,
      )
      flare(c, x, yy, rr, s.flare)
    } else {
      line(
        c,
        [
          [x, y],
          [x - 18 * scale * p.ny, y + 18 * scale * p.nx],
        ],
        i % 3 ? s.tone : s.flare,
        (2 + 3 * k) * scale,
      )
      if (i % 3 === 1) flare(c, x, y, r, s.flare)
    }
  }
  c.restore()
}
