import { loot } from './loot.js'
import { tr } from './ui-copy.js'
import {
  c,
  at,
  box,
  oval,
  text,
  fit,
  textWidth,
  star,
  podium,
  alien,
  logo,
  still,
} from './art.js'
const ink = '#070d2b',
  aqua = '#22e4ff',
  lime = '#bcff41',
  gold = '#ffbf27'
function poly(points, fill, stroke, width = 2) {
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.lineJoin = 'round'
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
function gradient(y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function light(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  oval(x, y, r, r, g)
}
// The same pair of racing stripes appears on the menu, on cards and on the podium.
function fins(half, y, size, color) {
  for (const d of [-1, 1])
    at(640 + d * half, y, size, 0, () => {
      c.scale(d, 1)
      poly(
        [
          [0, -3],
          [107, -3],
          [55, 3],
          [0, 3],
        ],
        color,
      )
      for (let i = 0; i < 3; i++) {
        const x = 9 + i * 19
        poly(
          [
            [x - 6, -16],
            [x + 5, -16],
            [x + 18, 16],
            [x + 7, 16],
          ],
          i === 0 ? color : color + (i === 1 ? 'af' : '62'),
        )
      }
    })
}
export function title(label, color = aqua) {
  const size = fit(label, 52, 780)
  const half = textWidth(label, size) / 2
  const w = Math.ceil(half + 130) * 2
  still('title' + label + color, 640 - w / 2, 0, w, 112, () => {
    c.translate(w / 2 - 640, 0)
    paintTitle(label, size, half, color)
  })
}
function paintTitle(label, size, half, color) {
  fins(half + 24, 55, 0.85, color)
  at(640, 56, 1, 0, () => {
    c.transform(1, 0, -0.105, 1, 0, 0)
    text(label, 0, 7, size, '#344889', ink, 14)
    text(label, 0, 4, size, color, '#172653', 7)
    text(
      label,
      0,
      -1,
      size,
      gradient(-18, 48, '#fff', '#fff', color),
      '#141541',
      5,
    )
  })
}
// Room around a panel for its border and the shadow below it.
const margin = 12
export function panel(x, y, w, h, color = aqua, active = false) {
  still(
    'panel' + color + active,
    x - margin,
    y - margin,
    w + margin * 2,
    h + margin * 2,
    () => paintPanel(margin, margin, w, h, color, active),
  )
}
function paintPanel(x, y, w, h, color, active) {
  const r = Math.min(32, h * 0.15),
    line = active ? lime : color
  box(x - 2, y + 6, w + 4, h + 2, r + 2, '#060922dc', ink, 3)
  box(
    x,
    y,
    w,
    h,
    r,
    gradient(y, h, '#292867', '#141849', '#0b1234'),
    active ? lime : '#5668b3',
    active ? 4 : 2.4,
  )
  c.save()
  c.clip()
  light(
    x + w * 0.55,
    y - h * 0.05,
    Math.min(h * 1.12, w * 0.82),
    color + (active ? '6a' : '2f'),
  )
  poly(
    [
      [x, y],
      [x + w * 0.71, y],
      [x + w * 0.42, y + h * 0.47],
      [x, y + h * 0.59],
    ],
    '#c4dfff08',
  )
  box(x + 1, y + 1, w - 2, h - 2, r, '#fff0', '#ffffff18', 3)
  const l = Math.min(w * 0.26, 120)
  const m = x + w * 0.5
  poly(
    [
      [m - l, y],
      [m + l, y],
      [m + l - 8, y + 6],
      [m - l + 8, y + 6],
    ],
    line,
  )
  for (const d of [-1, 1])
    for (let i = 0; i < 2; i++) {
      const a = m + d * (l + 6 + i * 13)
      poly(
        [
          [a, y],
          [a + d * 9, y],
          [a + d, y + 6],
          [a - d * 8, y + 6],
        ],
        line + '9c',
      )
    }
  c.restore()
}
export function stageLights(x, y, color, t, scale = 1) {
  at(x, y, scale, 0, () => {
    light(0, 0, 238, color + '45')
    c.save()
    c.rotate(-0.21)
    for (const d of [-1, 1]) {
      c.beginPath()
      c.ellipse(0, 0, 198, 157, 0, d * 1.45, d * 1.45 + 1.38)
      c.lineWidth = 2
      c.strokeStyle = color + '66'
      c.stroke()
      const a = d * 1.45 + 0.68 + 0.47 * Math.sin(t * 1.1)
      star(198 * Math.cos(a), 157 * Math.sin(a), 10, color)
    }
    c.restore()
  })
}
export function runway(t) {
  for (const d of [-1, 1])
    at(640 + d * 258, 531, 1, 0, () => {
      c.scale(d, 1)
      poly(
        [
          [-30, -36],
          [126, -26],
          [78, 32],
          [-30, 36],
        ],
        '#0a0e32ed',
        '#42519c',
        3,
      )
      for (let i = 0; i < 3; i++) {
        const x = 11 + i * 27
        const glow = 0.5 + 0.48 * Math.sin(t * 4 + i * 1.4)
        c.globalAlpha = glow
        poly(
          [
            [x, -19],
            [x + 16, -19],
            [x + 3, 0],
            [x + 16, 19],
            [x, 19],
            [x - 14, 0],
          ],
          lime,
        )
      }
    })
}
// Project the champion onto the bright central deck. The name and title
// sit below the ship, clear of antennae, wings and the animated crown.
export function winner(x, t, top, age) {
  const rise = Math.min(1, Math.max(0, age / 0.55))
  const lift = 16 * (1 - rise) ** 3
  const beat = Math.sin(t * 2.4)
  light(x, 322, 300, '#873cff85')
  light(x, 291, 244, '#ffc83c6b')
  at(x, 354, 1, 0, () => {
    c.rotate(t * 0.085)
    for (let i = 0; i < 14; i++) {
      c.rotate(Math.PI / 7)
      poly(
        [
          [0, 0],
          [-16, -262],
          [44, -262],
        ],
        gradient(-262, 262, '#ffde6400', '#ffc02e16', '#fff49b47'),
      )
    }
  })
  // Rising sparks and ribbon confetti stay clear of the standings.
  for (let i = 0; i < 33; i++) {
    const phase = (t * (0.17 + (i % 4) * 0.025) + i * 0.617) % 1
    const u =
      (i % 2 ? 1 : -1) * (127 + ((i * 71) % 128)) + Math.sin(t * 2 + i) * 13
    const y = 486 - phase * 384
    const tone = ['#ffe274', '#ff85e9', '#8affff', '#faffed'][i % 4]
    c.save()
    c.globalAlpha = Math.sin(Math.PI * phase)
    if (i % 3 === 0) star(x + u, y, 4 + (i % 9), tone)
    else
      at(x + u, y, 1, i + t * 1.6, () => {
        c.scale(0.6 + 0.38 * Math.sin(i + t * 5), 1)
        box(-4, -7, 8, 14, 2, tone)
      })
    c.restore()
  }
  at(x, 448 + lift, 1, 0, () => {
    light(0, 20, 196, '#00cfff81')
    loot(c, 'podium', 0, 19, 469, 271)
    oval(0, 0, 90, 18, '#0d0e477d')
    star(-147, 6, 6 + beat * 4, '#fffce7')
    star(131, -16, 6 - beat * 5, '#fffce7')
    star(26, 76, 6 + beat * 4, '#fff5be')
    const bounce = 5 * beat
    alien(top.alien, 0, -133 + bounce, 1.225, 1, t, false, { calm: !t })
    at(0, -336 + bounce * 0.9, 1, -0.11 + beat * 0.06, () => {
      light(0, 0, 84, '#ffe95188')
      loot(c, 'crown', 0, 0, 104, 83)
      star(-34, -18, 7 + beat * 5, '#fff')
    })
  })
  const tag = tr('CHAMPION')
  const width = textWidth(tag, 25) + 40
  for (const d of [-1, 1])
    at(x, 622, 1, 0, () => {
      c.scale(d, 1)
      poly(
        [
          [width / 2, -2],
          [width / 2 + 70, 0],
          [width / 2, 2],
        ],
        '#ffc638',
      )
    })
  text(tag, x, 622, 25, '#ffda59', ink, 5)
  text(top.name, x, 667, fit(top.name, 48, 467), '#ffffff', ink, 8)
}
export function rotateScene(id, skin, t, crew = false) {
  stageLights(640, 351, aqua, t, 1.6)
  logo(640, -23, crew ? 1.52 : 1.36)
  podium(640, 607, crew ? 1.35 : 0.78)
  if (crew) {
    for (const d of [-1, 1]) {
      const other = d < 0 ? (id === 0 ? 1 : 0) : id === 2 ? 3 : 2
      const y = 419 + d * 10 * Math.sin(t * 2)
      alien(other, 640 + d * 361, y, 1.21, 0.72, t + d, false, {
        yaw: -0.3 * d,
        side: d,
        skin: d < 0 ? 0 : 3,
        radius: 51,
      })
    }
  }
  alien(id, 638, 401 + 4 * Math.sin(t * 1.85), 1.94, 0.4, t, false, {
    skin,
    radius: 47,
  })
}
export function scoreStrip(
  g,
  me,
  label,
  roundColor,
  secs,
  closing,
  alive,
  t,
  motion,
  colors,
  roundLength,
) {
  const tint = closing ? '#ff6d88' : roundColor
  box(438, 61, 404, 59, 22, '#080e2cf5', '#5669ad', 2)
  box(319, 11, 642, 70, 24, '#090d2cf5', '#788bcd', 2)
  g.ps.forEach((p, i) => {
    const x = 327 + i * 126 + (i > 1 ? 122 : 0)
    const hue = colors[p.alien]
    if (i === me) box(x, 16, 122, 60, 18, hue + '35', hue, 2)
    box(x + 27, 74, 67, 4, 2, p.alive ? hue : '#64678d')
    c.save()
    if (!p.alive) c.globalAlpha = 0.45
    alien(p.alien, x + 39, 47, 0.41, 0, t, true)
    c.restore()
    if (!p.alive) text('×', x + 39, 45, 44, '#ff617f', ink, 5)
    text(p.score, x + 92, 47, 37, p.alive ? '#fff' : '#afbadf')
  })
  box(
    582,
    3,
    116,
    85,
    26,
    gradient(4, 84, closing ? '#7e2446' : '#1c4374', '#101432'),
    tint,
    3,
  )
  box(601, 74, 78, 5, 2, '#0005')
  box(601, 74, Math.max(4, (78 * secs) / roundLength), 5, 2, tint)
  const hurry = motion && secs <= 10 ? 1 + 0.055 * Math.sin(t * 12) : 1
  text(secs, 640, 42, 50 * hurry, closing ? '#ffd787' : '#fff')
  text(label, 456, 101, fit(label, 23, 175), roundColor, null, 0, 'left')
  const count = tr('{n} left', { n: alive })
  text(count, 739, 101, fit(count, 22, 101), lime, null, 0, 'right')
  for (let j = 0; j < 4; j++) {
    const x = 756 + j * 14
    poly(
      [
        [x, 94],
        [x + 9, 94],
        [x + 4, 108],
        [x - 5, 108],
      ],
      j < alive ? lime : '#414378',
    )
  }
}
