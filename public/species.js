// Species details use coordinates relative to the head. The rig supplies
// the same orthographic projection for appendages, faces and portraits.
const tau = Math.PI * 2
function ramp(c, y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
  return g
}
function facet(c, points, color, edge, width = 1.5) {
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fillStyle = color
  c.fill()
  if (edge) {
    c.lineWidth = width
    c.strokeStyle = edge
    c.lineJoin = 'round'
    c.stroke()
  }
}
export function glint(c, x, y, r, color) {
  facet(
    c,
    [
      [x, y - r],
      [x + r * 0.25, y - r * 0.26],
      [x + r * 0.84, y],
      [x + r * 0.25, y + r * 0.26],
      [x, y + r],
      [x - r * 0.25, y + r * 0.26],
      [x - r * 0.84, y],
      [x - r * 0.25, y - r * 0.26],
    ],
    color,
  )
}

export function tail(c, project, t, run, phase, ball) {
  // A flexible tapered tail follows the hips, with a delayed curl at the tip.
  const sway = Math.sin(t * 3.7) * 0.35 + Math.sin(phase - 0.8) * run
  for (let i = 12; i >= 0; i--) {
    const k = i / 12
    const [x, y] = project(
      -9 - k * 68,
      48 + Math.sin(k * 4.4) * 16 + 12 * sway * k,
      -18 - k * 27,
    )
    const r = 10 + 5 * Math.sin(k * 2.8)
    ball(x, y, r, r, '#13cfa3')
    if (i === 12) ball(x - 2, y - 6, 6, 4, '#90ffcb', -0.4)
  }
}
export function fins(c, d, project, flex, oval) {
  for (let i = -1; i <= 1; i++) {
    const root = project(d * 52, -1 + 13 * i, -10)
    const tip = project(d * (i ? 77 : 84), i * 34 + flex * d * 0.58, -6)
    const len = Math.hypot(tip[0] - root[0], tip[1] - root[1])
    c.save()
    c.translate(...root.slice(0, 2))
    c.rotate(Math.atan2(tip[1] - root[1], tip[0] - root[0]))
    const g = c.createLinearGradient(0, 0, len + 10, 0)
    ;['#0b987b', '#45f5bd', '#ff92a5', '#ff577e'].forEach((s, k) =>
      g.addColorStop([0, 0.45, 0.74, 1][k], s),
    )
    c.beginPath()
    c.moveTo(-4, -7)
    c.bezierCurveTo(len * 0.4, -7, len * 0.67, -14, len, -11)
    c.bezierCurveTo(len + 14, -8, len + 13, 10, len, 12)
    c.bezierCurveTo(len * 0.58, 15, len * 0.43, 8, -4, 6)
    c.fillStyle = g
    c.fill()
    c.strokeStyle = '#bdffe0ae'
    c.lineWidth = 1.4
    c.stroke()
    oval(len, -6 * d, 6, 2.6, '#fff7', 0.15)
    oval(len * 0.61, 1, len * 0.4, 1, '#ffffff67')
    c.restore()
  }
}
export function freckles(project, oval) {
  for (const [x, y, r] of [
    [-13, -44, 4],
    [1, -43, 5],
    [14, -45, 3.2],
  ]) {
    const p = project(x, y, 24)
    oval(p[0], p[1], r, r * 0.7, '#bcffe1c9')
  }
  for (const d of [-1, 1]) {
    for (const [x, y] of [
      [42, 17],
      [52, 14],
      [48, 23],
    ]) {
      const p = project(x * d, y, 34)
      if (p[2] > 4) oval(p[0], p[1], 2.3, 2.2, '#008b7a')
    }
  }
}
export function horn(c, d, project) {
  const a = project(39 * d, -29, -3)
  c.save()
  c.translate(a[0], a[1])
  c.scale(d, 1)
  facet(
    c,
    [
      [-17, -4],
      [-9, -29],
      [18, -51],
      [19, -19],
      [10, -3],
    ],
    ramp(c, -51, 46, '#fffbb7', '#ff9b16', '#ee2332', '#901244'),
    '#ffb046',
  )
  facet(
    c,
    [
      [18, -51],
      [2, -23],
      [19, -19],
    ],
    '#ff5e27',
  )
  facet(
    c,
    [
      [18, -51],
      [-9, -29],
      [2, -23],
    ],
    '#ffbe43',
  )
  facet(
    c,
    [
      [18, -51],
      [-9, -29],
      [-10, -23],
    ],
    '#fff6bb',
  )
  c.restore()
}
export function basalt(c, project, oval, flex) {
  c.save()
  const face = project(0, 0, 38)
  const shift = face[0] * 0.5
  for (const d of [-1, 1]) {
    c.save()
    c.scale(d, 1)
    const s = shift * d
    const plates = [
      [
        [s, -50],
        [24 + s, -59],
        [44, -51],
        [35 + s, -32],
        [9 + s, -28],
      ],
      [
        [40 + s, -33],
        [49, -49],
        [66, -33],
        [69, -16],
        [53 + s, -21],
      ],
      [
        [54 + s, -15],
        [70, -9],
        [70, 10],
        [61, 18],
        [53, 6],
      ],
      [
        [60, 20],
        [69, 14],
        [64, 33],
        [49, 43],
      ],
    ]
    for (const points of plates) {
      const [a, b, u] = points
      facet(
        c,
        points,
        ramp(c, a[1] - 10, 34, '#52456b', '#261d43', '#14132a'),
        '#ffac22',
        2.25,
      )
      facet(c, [a, b, u, [b[0] - 4, b[1] + 10]], '#8974ac77')
    }
    c.restore()
  }
  c.translate(shift, -73 + flex * 0.55)
  facet(
    c,
    [
      [0, -14],
      [10, 3],
      [6, 11],
      [-5, 12],
      [-10, 1],
    ],
    ramp(c, -14, 26, '#fffab2', '#ffbe15', '#ff5422'),
    '#ffde54',
    1,
  )
  facet(
    c,
    [
      [-8, 3],
      [0, -14],
      [2, 1],
    ],
    '#fff799',
  )
  oval(13, 8, 1.7, 2.1, '#ffae25')
  oval(-11, -9, 1.5, 2, '#ffff94')
  c.restore()
}
export function hood(c, project, oval) {
  const p = project(0, 2, 39)
  c.save()
  c.beginPath()
  c.ellipse(0, 0, 66, 53, 0, 0, tau)
  c.clip()
  c.translate(p[0], p[1])
  c.beginPath()
  c.moveTo(0, -23)
  c.bezierCurveTo(43, -71, 84, 5, 40, 30)
  c.bezierCurveTo(19, 45, -19, 45, -40, 30)
  c.bezierCurveTo(-84, 5, -43, -71, 0, -23)
  c.fillStyle = ramp(c, -40, 84, '#453480', '#191340', '#391775')
  c.fill()
  c.strokeStyle = '#fff8ff7d'
  c.lineWidth = 1.5
  c.stroke()
  oval(-36, -25, 8, 3, '#ffffff18', -0.52)
  c.restore()
}
export function halo(c, t, front, flex) {
  c.save()
  c.translate(0, -40 + flex * 0.32)
  c.rotate(-0.27 + Math.sin(t * 1.5) * 0.036)
  const y = 15 + Math.sin(t * 1.8) * 3
  for (const [width, color] of [
    [12, '#ffba3245'],
    [7, '#ffab19'],
    [4.6, '#ffef85'],
    [1.7, '#fffceb'],
  ]) {
    c.beginPath()
    c.ellipse(0, 0, 89, y, 0, front ? 0 : Math.PI, front ? Math.PI : tau)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  if (front) {
    const a = t * 0.98
    glint(c, 87 * Math.cos(a), y * Math.abs(Math.sin(a)), 5.6, '#fff')
    glint(c, 84, 1, 12 + Math.sin(4 * t) * 2, '#ffdb40')
    glint(c, 84, 1, 7, '#fffed6')
  }
  c.restore()
}
