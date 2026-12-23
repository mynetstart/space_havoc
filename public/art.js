import { tr } from './ui-copy.js'
import { firstRemix, remixes, isRemix } from './discs.js'
import { drawRemix, remixTrail, flare } from './forge.js'
import { layer, onWipe, wipe, release } from './layers.js'
import { advancePose, handoff } from './motion.js'
import { actor, tilt } from './rig.js'
import { slice, play as playSlice, drawPools, drawSlice } from './slice.js'
import { universe } from './space.js'
import {
  colors,
  hazard,
  bounds,
  cover,
  clamp,
  arenaScale,
  bend,
  throwRange,
  lockOn,
  threat,
  strikes,
  safeRadius,
  nextArena,
  roundLimit,
  closeTime,
} from './game.js'
import { side } from './layout.js'
const canvas = document.querySelector('#art')
export let c = canvas.getContext('2d', { alpha: false })
// Layout stays inside a 1280 × 720 safe area. On wider or taller screens the
// canvas continues past it, so the scene reaches the edges of the display.
export const bleed = { x: 0, y: 0 }
let ratio = 1,
  quality = 1
function resizeCanvas() {
  const stage = canvas.parentElement
  const unit = stage.clientWidth / 1280
  bleed.x = clamp((window.innerWidth / unit - 1280) / 2, 0, 400)
  bleed.y = clamp((window.innerHeight / unit - 720) / 2, 0, 260)
  const width = 1280 + bleed.x * 2,
    height = 720 + bleed.y * 2
  Object.assign(canvas.style, {
    left: -bleed.x / 12.8 + '%',
    top: -bleed.y / 7.2 + '%',
    width: width / 12.8 + '%',
    height: height / 7.2 + '%',
  })
  ratio = clamp(unit * (window.devicePixelRatio || 1), 1, 1.5) * quality
  const w = Math.round(width * ratio),
    h = Math.round(height * ratio)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
}
// Tell whether the space beside the layout changed, so the screen can follow.
export function measure() {
  const stage = canvas.parentElement
  const unit = stage.clientWidth / 1280,
    style = getComputedStyle(stage)
  const free = (name) => {
    const notch = parseFloat(style.getPropertyValue(name)) || 0
    return Math.round(clamp(bleed.x - notch / unit, 0, 240))
  }
  const left = free('--notch-left'),
    right = free('--notch-right')
  if (left === side.left && right === side.right) return false
  Object.assign(side, { left, right })
  return true
}
// A canvas that lost its pixels also forgets its scale, so set it every frame.
export function beginFrame() {
  if (c.isContextLost?.()) return false
  c.setTransform(ratio, 0, 0, ratio, bleed.x * ratio, bleed.y * ratio)
  return true
}
canvas.addEventListener('contextrestored', wipe)
// Menu parts that never move are painted once and then reused as pictures.
// The size follows the screen, so a reused part is as sharp as a fresh one.
const stills = new Map()
export function dropStills() {
  for (const el of stills.values()) release(el)
  stills.clear()
}
onWipe(dropStills)
export function still(name, x, y, w, h, paint) {
  const key = name + '|' + w + '|' + h + '|' + ratio
  let el = stills.get(key)
  if (el) stills.delete(key)
  else {
    el = layer(Math.ceil(w * ratio), Math.ceil(h * ratio))
    const main = c
    c = el.getContext('2d')
    c.scale(ratio, ratio)
    c.lineJoin = 'round'
    paint()
    c = main
  }
  // The most recently used picture is last, so the first one can go.
  stills.set(key, el)
  if (stills.size > 14) {
    const [oldest, unused] = stills.entries().next().value
    release(unused)
    stills.delete(oldest)
  }
  // Whole pixels keep the edges crisp.
  const m = c.getTransform()
  const left = Math.round(m.a * x + m.e),
    top = Math.round(m.d * y + m.f)
  c.save()
  c.setTransform(1, 0, 0, 1, left, top)
  c.drawImage(el, 0, 0)
  c.restore()
}
// Slow phones get a softer picture instead of an uneven one. If that does not
// help, something else limits the speed and the sharp picture returns.
let frames = 0,
  watched = 0,
  slow = 0,
  before = 0,
  settled = false
export function pace(elapsed) {
  if (settled || !(elapsed > 0 && elapsed < 0.12)) return
  frames++
  watched += elapsed
  if (watched < 2) return
  const mean = watched / frames
  frames = watched = 0
  if (before) {
    settled = mean > before * 0.92
    before = slow = 0
    if (!settled) return
    quality /= 0.8
  } else {
    slow = mean > 1 / 48 ? slow + 1 : 0
    if (slow < 2 || quality < 0.7) return
    before = mean
    quality *= 0.8
  }
  resizeCanvas()
}
// Dim everything, including the area outside the layout.
export function shade(color) {
  c.fillStyle = color
  c.fillRect(-bleed.x, -bleed.y, 1280 + bleed.x * 2, 720 + bleed.y * 2)
}
resizeCanvas()
measure()
window.addEventListener('resize', resizeCanvas)
const tau = Math.PI * 2
const ease = (k) => k * k * (3 - 2 * k)
const white = '#fff',
  navy = '#090e30'
function grad(g, colors) {
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
  return g
}
const lin = (y, h, ...cols) =>
  grad(c.createLinearGradient(0, y, 0, y + h), cols)
function fill(f, s, w = 2) {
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
export function oval(x, y, a, b, f, s, w) {
  c.beginPath()
  c.ellipse(x, y, a, b, 0, 0, tau)
  fill(f, s, w)
}
export function box(x, y, w, h, r, f, s, l) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  fill(f, s, l)
}
function poly(coords, f, s, w) {
  c.beginPath()
  for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
  c.closePath()
  fill(f, s, w)
}
function stroke(x, y, u, v, col, w) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  fill(null, col, w)
}
export function at(x, y, s, a, draw) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.rotate(a)
  draw()
  c.restore()
}
// Headlines and numbers use the display face, small labels the rounder one.
const setFont = (size) => {
  c.font =
    size < 24
      ? '600 ' + size * 1.06 + 'px Fredoka,system-ui,sans-serif'
      : size * 1.1 + 'px "Lilita One",Fredoka,system-ui,sans-serif'
}
export function textWidth(str, size) {
  setFont(size)
  return c.measureText(str).width
}
// The largest size, up to the one given, at which the text fits the width.
export const fit = (str, size, max) =>
  Math.min(size, (size * max) / textWidth(str, size))
export function text(
  str,
  x,
  y,
  size,
  col = white,
  outline = navy,
  width = clamp(size * 0.2, 3, 7),
  align = 'center',
) {
  setFont(size)
  c.textAlign = align
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  if (outline) {
    c.lineWidth = width
    c.strokeStyle = outline
    c.strokeText(str, x, y)
  }
  c.fillStyle = col
  c.fillText(str, x, y)
}
function aura(x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + '00')
  oval(x, y, r, r, g)
}
export function star(x, y, r, color) {
  const coords = []
  for (let j = 0; j < 8; j++)
    coords.push(
      x + Math.cos((j * tau) / 8) * r * (j % 2 ? 0.23 : 1),
      y + Math.sin((j * tau) / 8) * r * (j % 2 ? 0.23 : 1),
    )
  poly(coords, color)
}

export function sky(t, view, home, motion) {
  // The painted sky has a small margin. Zoom in when the screen needs more.
  const k = Math.max(1, (640 + bleed.x) / 674, (360 + bleed.y) / 402)
  c.save()
  c.translate(640, 360)
  c.scale(k, k)
  c.translate(-640, -360)
  universe(c, t, view, home, motion)
  c.restore()
}
export function coin(x, y, s = 1) {
  at(x, y, s, 0, () => {
    oval(0, 0, 11, 11, '#cc6717', '#582549', 2)
    oval(
      0,
      -1,
      10.5,
      10.5,
      lin(-11, 21, '#fffeb0', '#ffce22', '#ffab16'),
      '#ffef9c',
      1.5,
    )
    oval(0, -1, 7.2, 7.2, '#ffa12f', '#dc7214', 1)
    flare(c, 0, -1, 6.8, '#fff49b', 5, -Math.PI / 2, 0.53)
    flare(c, -7, -8, 3, '#fff')
  })
}
export function gem(x, y, s = 1) {
  at(x, y, s, 0, () => {
    poly([-12, -3, -6, -9, 6, -9, 12, -3, 0, 10], '#42ffff', '#91faff', 1.5)
    poly([-12, -3, -6, -9, -5, -3], '#edffff')
    poly([-12, -3, -5, -3, 0, 10], '#12a6ff')
    poly([-5, -3, 5, -3, 0, 10], '#31eaff')
    poly([-6, -9, 6, -9, 5, -3, -5, -3], '#96ffff')
    poly([6, -9, 12, -3, 5, -3], '#1edefb')
    poly([5, -3, 12, -3, 0, 10], '#0586fb')
    flare(c, -5, -5, 4, 'white')
  })
}
// The three emotes, about 60 units tall at scale 1.
export function emote(id, x, y, s = 1) {
  at(x, y, s, 0, () => {
    const shape = new Path2D()
    let cols
    if (id === 0) {
      shape.moveTo(0, 28)
      shape.bezierCurveTo(-46, -2, -34, -32, -15, -30)
      shape.bezierCurveTo(-6, -29, -2, -23, 0, -17)
      shape.bezierCurveTo(2, -23, 6, -29, 15, -30)
      shape.bezierCurveTo(34, -32, 46, -2, 0, 28)
      cols = ['#ff9be4', '#ff48b0', '#e0147f']
    } else if (id === 1) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2,
          k = i % 2 ? 16 : 31
        shape.lineTo(Math.cos(a) * k, Math.sin(a) * k + 2)
      }
      shape.closePath()
      cols = ['#fffbb0', '#ffd43a', '#ff9d1c']
    } else {
      shape.roundRect(-9, -31, 18, 38, [9, 9, 6, 6])
      shape.moveTo(9, 20)
      shape.arc(0, 20, 9, 0, tau)
      cols = ['#c9ffff', '#3fe3ff', '#0b9cf0']
    }
    c.lineJoin = 'round'
    c.strokeStyle = navy
    c.lineWidth = 11
    c.stroke(shape)
    c.fillStyle = lin(-31, 60, ...cols)
    c.strokeStyle = cols[1]
    c.lineWidth = 3
    c.fill(shape)
    c.stroke(shape)
    if (id === 0) oval(-15, -17, 6, 4.5, '#ffffffc9')
    else if (id === 1) oval(-4, -13, 3.2, 5.5, '#ffffffc9')
    else oval(-3, -21, 2.4, 6, '#ffffffc9')
  })
}
export function tick(x, y, s = 1) {
  at(x, y, s, 0, () => {
    oval(0, 0, 15, 15, '#b5ff28', '#223232', 2)
    c.beginPath()
    c.moveTo(-7, 0)
    c.lineTo(-1.5, 5.5)
    c.lineTo(7, -6)
    fill(null, '#191534', 4.2)
  })
}
export function padlock(x, y, s = 1) {
  at(x, y, s, 0, () => {
    oval(0, 0, 15, 15, '#0b0930', '#a9a0ff', 2)
    c.beginPath()
    c.arc(0, -2.5, 4.2, Math.PI, 0)
    fill(null, '#fff', 2.4)
    box(-6.5, -2, 13, 10, 2.5, '#fff')
    oval(0, 3, 1.7, 1.7, '#0b0930')
  })
}
// A small rounded tag. Returns its width so callers can place neighbours.
export function tag(label, x, y, color, ink = navy, size = 22) {
  const w = textWidth(label, size) + 22
  box(x - w / 2, y - 17, w, 34, 17, color)
  text(label, x, y + 1, size, ink, null)
  return w
}
// Portraits have fixed poses. Rasterize them at a higher resolution
// than the largest tile, then reuse them for the HUD, results and radar.
const portraits = []
onWipe(() => (portraits.length = 0))
export function alien(
  id,
  x,
  y,
  scale,
  pose = 0,
  t = 0,
  face = false,
  action = {},
) {
  if (!face) {
    // This callback runs between the palm and the fingers in the local rig.
    if (action.skin != null) {
      const radius = action.radius ?? 40
      action.grip = (hx, hy, d, angle) => {
        const along = radius * 0.56
        const up = action.toss ?? 0
        disc(
          hx + d * along * Math.cos(angle) + up * (d * 94 - hx),
          hy - 5 + d * along * Math.sin(angle) - up * 83,
          radius / 78,
          action.skin,
          t,
          angle + up * 0.54,
        )
      }
    }
    return actor(c, id, x, y, scale, pose, t, false, action)
  }
  c.drawImage(
    headshot(id),
    x - 96 * scale,
    y - 98 * scale,
    192 * scale,
    160 * scale,
  )
}
function headshot(id) {
  if (!portraits[id]) {
    const portrait = layer(288, 240)
    actor(portrait.getContext('2d'), id, 144, 147, 1.5, 0, 0, true, {})
    portraits[id] = portrait
  }
  return portraits[id]
}
// A picture for markup outside the canvas.
export function portrait(id) {
  const picture = new Image()
  picture.alt = ''
  picture.src = headshot(id).toDataURL()
  return picture
}
export const skinColors = [
  '#24ebff',
  '#ff9820',
  '#99d8ff',
  '#ff48e4',
  '#aeff3a',
  '#ff3d44',
  '#b67cff',
  ...remixes.map((skin) => skin.tone),
]
export function disc(x, y, s, skin = 0, t = 0, a = -0.2) {
  if (isRemix(skin)) {
    drawRemix(c, skin - firstRemix, x, y, s * 78, t, a)
    return
  }
  const col = skinColors[skin] ?? skinColors[0]
  at(x, y, s, a, () => {
    aura(0, 0, 95, col + '88')
    c.scale(1, 0.47)
    oval(0, 15, 77, 75, navy, col, 7)
    oval(
      0,
      9,
      78,
      75,
      lin(-74, 148, '#131948', col, navy, '#707ef5'),
      '#86eaff',
      3,
    )
    oval(0, 8, 78, 75, null, '#f2ffff', 2)
    oval(0, 0, 75, 73, lin(-70, 140, white, col, '#1e205b', col), white, 3)
    c.rotate(t * 3)
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8)
      poly([44, -15, 68, -22, 68, 22, 44, 16], i % 2 ? col : '#111743', col, 2)
    }
    oval(0, 0, 43, 43, '#251443', '#fff', 3)
    oval(
      0,
      0,
      34,
      34,
      lin(-32, 65, white, skin ? col : '#ffae22', skin ? '#171060' : '#ee5f12'),
    )
    oval(0, 0, 29, 29, null, white, 2)
    if (skin === 2) {
      for (let i = 0; i < 3; i++) {
        stroke(-26, 0, 26, 0, white, 5)
        c.rotate(Math.PI / 3)
      }
    } else if (skin === 4)
      poly([-3, -26, -19, 5, -1, 5, -6, 26, 20, -6, 2, -6, 8, -26], white)
    else if (skin === 6) poly([0, -26, 20, 0, 0, 26, -20, 0], white)
    else if (skin === 5) oval(0, 0, 19, 19, navy, white, 4)
    else if (skin === 1) {
      star(0, 0, 32, '#ff4')
      oval(0, 0, 17, 17, '#fff8ac')
    } else star(0, 0, 28, white)
  })
}

export function podium(x, y, s, color = '#39edff') {
  at(x, y, s, 0, () => {
    oval(0, 45, 400, 82, '#080823', '#57449b', 2)
    oval(
      0,
      39,
      411,
      78,
      lin(-25, 148, '#484598', '#141642', '#090c26'),
      color,
      4,
    )
    for (let i = -7; i <= 7; i++) {
      const a = i * 0.202
      at(
        402 * Math.sin(a),
        34 + 79 * Math.cos(a),
        Math.max(0.25, Math.cos(a)),
        -a * 0.22,
        () => {
          box(
            -37,
            -16,
            74,
            27,
            5,
            lin(-16, 25, '#6876b9', '#1c2852', '#121339'),
            navy,
            2,
          )
          box(-30, -5, 60, 10, 5, navy)
          box(-25, -3, 50, 5, 3, i % 3 ? color : '#ffb523')
        },
      )
    }
    oval(0, 18, 416, 81, '#121534', '#c1bdff', 2)
    oval(0, 10, 416, 81, '#323973', color, 4)
    oval(
      0,
      0,
      420,
      81,
      lin(-80, 164, '#7772bc', '#46439f', '#b6d5ff'),
      '#d4d3ff',
      3,
    )
    oval(0, 0, 408, 78, '#0a1439')
    oval(
      0,
      0,
      397,
      74,
      lin(-75, 150, '#1f3361', '#36569d', '#10173c'),
      color,
      2,
    )
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32,
        u = Math.cos(a),
        v = Math.sin(a)
      stroke(u * 215, v * 41, u * 397, v * 74, '#070c2c80', 2)
      stroke(u * 350, v * 65, u * 375, v * 70, '#c4e7ff66', 4)
    }
    oval(0, 0, 318, 59, null, color, 3)
    oval(
      0,
      0,
      203,
      39,
      lin(-40, 77, '#6476b9', '#303a77', '#11173e'),
      '#101440',
      6,
    )
    oval(0, 0, 193, 35, null, color, 2)
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8 + performance.now() / 2000
      c.beginPath()
      c.ellipse(0, 0, 333, 62, 0, a, a + 0.26)
      fill(null, white, 3)
    }
  })
}
let emblem
onWipe(() => (emblem = null))
// Canvas text does not wait for web fonts, and the logo is only drawn once.
Promise.all(
  ['40px "Lilita One"', '600 20px Fredoka'].map((f) => document.fonts.load(f)),
).then(
  () => {
    emblem = null
    dropStills()
  },
  () => {},
)
export function logo(x, y, s) {
  if (!emblem) {
    emblem = layer(1152, 486)
    const main = c
    c = emblem.getContext('2d')
    c.lineJoin = 'round'
    buildLogo(576, 243, 1.8)
    c = main
  }
  c.drawImage(emblem, x - 320 * s, y - 135 * s, 640 * s, 270 * s)
}
function buildLogo(x, y, s) {
  at(x, y, s, -0.065, () => {
    at(0, 6, 1, -0.18, () => {
      oval(0, 0, 265, 54, null, '#1eeaff99', 10)
      oval(0, 0, 265, 54, null, '#c7ffff', 3)
    })
    for (const [str, cy, size, cols, side] of [
      ['SPACE', -41, 104, ['#fff', '#a1fcff', '#1cebff', '#0394ff'], '#124caa'],
      [
        'HAVOC',
        39,
        122,
        ['#fff4f9', '#ffa6f6', '#ff36cc', '#ee108c'],
        '#7c077b',
      ],
    ]) {
      at(0, cy, 1, 0, () => {
        c.transform(1, 0, -0.165, 1, 0, 0)
        text(str, 0, 10, size, side, '#070830', 26)
        for (let i = 12; i >= 0; i -= 3)
          text(str, 0, i, size, side, i < 5 ? '#49207e' : side, 11)
        text(str, 0, -2, size, lin(-46, 89, ...cols), cols[1], 5)
        text(str, 0, -4, size, lin(-43, 89, ...cols), '#ffffff9e', 1.5)
      })
    }
    disc(231, -41, 0.58, 1, 1, -0.45)
    alien(1, -196, -36, 0.47, 0, 0, true)
    for (const [x, y, r] of [
      [203, 70, 14],
      [-153, -85, 10],
      [130, -81, 8],
      [-224, 39, 8],
    ])
      star(x, y, r, '#fff9ad')
  })
}
// Most of an arena is off screen. Skip what the camera cannot see.
function inView(view, p, margin) {
  if (!view) return true
  const w = (640 + bleed.x) / view.zoom + margin,
    h = (400 + bleed.y) / (view.zoom * tilt) + margin
  return Math.abs(p.x - view.x) < w && Math.abs(p.y - view.y) < h
}
// Bake the unchanging deck once per arena. Moving hazards and characters
// remain independent so the camera can track without repainting every tile.
const decks = [],
  posts = []
onWipe(() => (decks.length = posts.length = 0))
// One deck uses about 13 MB. During a match only its own arena is needed.
function keepDeck(arena, next) {
  decks.forEach((deck, i) => {
    if (i === arena || i === next) return
    release(deck)
    delete decks[i]
  })
}
const neon = ['#26deff', '#ffac46', '#e27aff', '#58ffaf']
function bake(arena) {
  const quality = 1.7
  const deck = layer(1280 * quality, 880 * quality)
  const main = c
  c = deck.getContext('2d')
  c.scale(quality, quality)
  c.translate(640, 420)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const accent = neon[arena]
  const [base, shade] = [
    ['#354c84', '#101738'],
    ['#8f4845', '#311739'],
    ['#583588', '#1d103a'],
    ['#1d6176', '#0c173c'],
  ][arena]
  box(
    -617,
    -399,
    1234,
    833,
    78,
    lin(-399, 830, '#c8c4ff', '#413267', '#0c0a26'),
    accent,
    3,
  )
  box(
    -617,
    -399,
    1234,
    798,
    77,
    lin(-399, 810, '#a9beff', '#2a3369', '#6663aa'),
    navy,
    6,
  )
  box(-600, -381, 1200, 762, 60, '#0c173f', accent, 4)
  box(-589, -371, 1178, 742, 47, lin(-370, 740, base, shade), navy, 3)
  c.save()
  c.clip()
  // Tiles keep their world size, so a larger field reads as more floor.
  const tile = 151 / arenaScale
  c.save()
  c.scale(tile / 108, tile / 108)
  for (let i = -8; i <= 8; i++)
    for (let j = -5; j <= 5; j++) {
      const x = i * 108,
        y = j * 108
      const k = (Math.abs(i) + Math.abs(j)) % 3
      if (arena === 1) {
        poly(
          [x - 55, y - 55, x + 55, y - 55, x - 55, y + 55],
          k === 1 ? '#ffbb6614' : '#713f3417',
        )
        poly(
          [x - 55, y + 55, x + 55, y - 55, x + 55, y + 55],
          k === 0 ? '#13092a1e' : '#ff888911',
        )
        for (let n = 0; n < 3; n++)
          oval(
            x + Math.sin(i * 123 + j + n) * 41,
            y + Math.cos(i + j * 53 + n) * 39,
            4 + k * 3,
            3 + k * 2,
            '#190e274a',
            '#ffad7540',
          )
      } else {
        box(
          x - 53,
          y - 53,
          106,
          106,
          6,
          lin(y - 53, 106, '#d4e1ff18', '#15204b1e'),
          '#080c2777',
          1.8,
        )
        stroke(x - 47, y - 51, x + 47, y - 51, '#ffffff26', 1.4)
        if (!k)
          for (const a of [-1, 1]) oval(x + a * 42, y - 42, 2, 2, '#0c163b99')
        if (Math.abs(i) === 4 && Math.abs(j) === 1) {
          box(x - 35, y - 13, 70, 26, 6, navy, '#7787b2')
          for (let n = -3; n <= 3; n++)
            stroke(x + n * 9 - 3, y - 8, x + n * 9 + 3, y + 8, '#354373', 5)
        }
      }
    }
  c.restore()
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      at(s * 408, d * 212, 1, 0, () => {
        oval(0, 0, 70, 70, '#13224536', accent + '46', 3)
        c.setLineDash([8, 12])
        oval(0, 0, 60, 60, null, accent + '5c', 4)
        c.setLineDash([])
        text(
          '0' + (s < 0 ? (d < 0 ? 2 : 1) : d < 0 ? 3 : 4),
          0,
          0,
          49,
          '#f1f5ff26',
          null,
        )
      })
      stroke(s * 124, d * 315, s * 309, d * 315, accent + '55', 2)
      stroke(s * 309, d * 315, s * 363, d * 270, accent + '55', 2)
      for (let n = 0; n < 3; n++) {
        const x = s * (111 + 25 * n)
        poly(
          [x, -10, x + 10 * s, 0, x, 10, x - 10 * s, 10, x, 0, x - 10 * s, -10],
          accent + '33',
        )
      }
    }
  }
  // Cool reflections on the bevels and pools of light from the rails.
  for (const sign of [-1, 1]) {
    for (let j = -2; j <= 2; j++) {
      aura(j * 225, sign * 395, 171, accent + '40')
      aura(sign * 600, j * 150, 132, accent + '2c')
    }
    for (let j = -5; j <= 5; j++) {
      const x = sign * 564,
        y = j * 58
      box(x - 2, y - 12, 4, 24, 2, accent + '87')
    }
    for (let j = -7; j <= 7; j++) {
      const x = j * 72,
        y = sign * 346
      box(x - 16, y - 2, 32, 4, 2, accent + '8d')
    }
  }
  const vignette = c.createRadialGradient(0, 0, 100, 0, 0, 650)
  vignette.addColorStop(0, '#02072400')
  vignette.addColorStop(1, '#0505265e')
  c.fillStyle = vignette
  c.fillRect(-600, -400, 1200, 800)
  for (let i = -1; i <= 1; i++) {
    const x = i * 374
    poly(
      [x - 211, 371, x + 127, -371, x + 220, -371, x - 125, 371],
      lin(-370, 740, '#d5e9ff16', '#cef6ff00'),
    )
  }
  aura(0, 0, 425, accent + '24')
  oval(0, 0, 139, 139, shade + '55', accent + '45', 3)
  c.setLineDash([24, 9])
  oval(0, 0, 126, 126, null, accent + '47', 7)
  c.setLineDash([])
  // The deck is a scaled texture, colliders stay in simulation units.
  c.scale(1 / arenaScale, 1 / arenaScale)
  for (const b of cover[arena]) {
    aura(b.x, b.y, b.r * 2.45, accent + '42')
    oval(b.x + 16, b.y + 22, b.r + 13, b.r + 12, '#02061c64')
    oval(b.x + 7, b.y + 12, b.r + 11, b.r + 10, '#02061c81')
    oval(b.x, b.y, b.r + 7, b.r + 7, navy, accent + '77', 3)
  }
  c.restore()
  for (let j = -9; j <= 9; j++) {
    const x = j * 58
    box(
      x - 27,
      399,
      54,
      32,
      4,
      lin(399, 32, '#101939', '#303062', '#111328'),
      navy,
      2,
    )
    box(x - 20, 405, 40, 14, 3, '#090e26')
    for (let k = 0; k < 4; k++)
      box(x - 17 + 9 * k, 407, 6, 10, 1, j % 2 ? accent : '#3f4980')
  }
  for (const s of [-1, 1]) {
    for (let j = -4; j <= 4; j++) {
      const x = j * 116,
        y = s * 386
      box(
        x - 54,
        y - 12,
        108,
        24,
        5,
        lin(y - 12, 24, '#7d8dd0', '#253166'),
        navy,
        2,
      )
      box(x - 38, y - 5, 76, 10, 4, navy)
      box(x - 34, y - 3, 68, 6, 3, accent)
    }
    for (let j = -2; j <= 2; j++) {
      const y = j * 125,
        x = s * 605
      box(x - 11, y - 58, 22, 116, 6, '#465392', navy, 2)
      box(x - 4, y - 38, 8, 76, 3, accent)
    }
    for (const d of [-1, 1]) {
      at(s * 565, d * 356, 1, -s * d * 0.76, () => {
        box(-53, -19, 106, 38, 9, '#242241', '#98a8df', 3)
        for (let i = -2; i <= 2; i++)
          poly(
            [i * 18 - 9, 12, i * 18 + 1, -12, i * 18 + 11, -12, i * 18 + 1, 12],
            '#ffb830',
          )
      })
    }
  }
  c = main
  decks[arena] = deck
  return deck
}
// Paint an arena before the match needs it, while a still screen is up.
export const prepare = (arena) => decks[arena] || bake(arena)
// The solid part of a bumper is the same everywhere in one arena.
function post(arena) {
  const main = c,
    el = layer(260, 344)
  c = el.getContext('2d')
  c.scale(2, 2)
  c.translate(65, 94)
  c.lineJoin = c.lineCap = 'round'
  solid(arena)
  c = main
  return (posts[arena] = el)
}
function bumper(arena, b, t) {
  const col = neon[arena]
  at(b.x, b.y, b.r / 42, 0, () => {
    c.drawImage(posts[arena] || post(arena), -65, -94, 130, 172)
    if (arena === 2) {
      const h = -32 + Math.sin(t * 2 + b.x) * 5
      poly(
        [0, h - 34, 19, h, 0, h + 19, -19, h],
        lin(h - 34, 54, white, col, '#6b1cdb'),
        '#ffd2ff',
        2,
      )
      poly([0, h - 34, 0, h + 19, -19, h], '#5713bf88')
      poly([0, h - 34, 0, h - 4, 19, h], '#ffeaff99')
    } else if (arena === 0) {
      for (let i = 0; i < 3; i++) {
        const phase = t * 1.2 + (i * tau) / 3
        c.beginPath()
        c.arc(0, -25, 32, phase, phase + 0.51)
        fill(null, white, 2)
      }
    }
  })
}
function solid(arena) {
  const col = neon[arena]
  if (arena === 1) {
    poly(
      [-42, 1, -34, -33, 4, -49, 35, -30, 43, 8, 25, 33, -11, 39, -31, 26],
      lin(-44, 80, '#ffbf67', '#b25935', '#572038'),
      '#ff9759',
      2,
    )
    poly([-42, 1, -34, -33, 4, -49, 16, -13], '#eca267')
    poly([-42, 1, 16, -13, -11, 39], '#743449')
    poly([4, -49, 16, -13, 35, -30], '#ffcf81')
    poly([16, -13, 43, 8, -11, 39], '#ba5d43')
  } else {
    const hex = (y, r, f, s, w) => {
      const pts = []
      for (let i = 0; i < 8; i++)
        pts.push(
          Math.cos(((i + 0.5) * tau) / 8) * r,
          y + Math.sin(((i + 0.5) * tau) / 8) * r,
        )
      poly(pts, f, s, w)
    }
    hex(3, 45, '#0d0e2b', navy, 4)
    for (const lift of [0, -9, -18]) {
      hex(
        lift,
        45,
        lin(-57, 90, '#646da5', '#090e27', '#253265'),
        lift === -9 ? col : '#6771ab',
        2.5,
      )
    }
    for (const d of [-1, 1]) stroke(d * 17, 19, d * 17, 39, navy, 4)
    hex(-25, 45, lin(-70, 88, '#dbeaff', '#56649a', '#353e74'), '#c4dafa', 2)
    hex(-25, 36, '#181744', navy, 3)
    hex(-25, 30, lin(-54, 62, '#0d1535', '#283d71'), col, 2)
    aura(0, -26, 51, col + '79')
    if (arena === 3) {
      oval(
        0,
        -27,
        23,
        22,
        lin(-49, 44, '#ecfff8', '#0bb697', '#0a444b'),
        col,
        2,
      )
      oval(-6, -37, 8, 4, white)
    } else if (arena === 0) {
      for (const x of [-10, 0, 10]) stroke(x - 5, -18, x + 5, -33, col, 5)
    }
  }
}
export function floor(arena, t, view) {
  const col = neon[arena]
  const s = arenaScale
  c.drawImage(
    decks[arena] || bake(arena),
    -640 * s,
    -420 * s,
    1280 * s,
    880 * s,
  )
  box(-589 * s, -371 * s, 1178 * s, 742 * s, 47 * s)
  c.save()
  c.clip()
  for (const d of [-1, 1]) {
    const u = ((t * 218) % (1236 * s)) - 618 * s
    const lane = 366 * s
    aura(d * u, d * lane, 108, col + '40')
    for (let j = 0; j < 3; j++) {
      const x = d * (u - j * 25)
      poly(
        [
          x,
          (lane - 14) * d,
          x + 10 * d,
          lane * d,
          x,
          (lane + 13) * d,
          x - 8 * d,
          (lane + 13) * d,
          x + 2 * d,
          lane * d,
          x - 8 * d,
          (lane - 14) * d,
        ],
        col + 'ac',
      )
    }
  }
  const h = hazard(arena, t)
  if (arena === 0) {
    at(0, 0, 1, h.angle, () => {
      if (h.active) {
        for (const [w, f] of [
          [42, '#ff104b29'],
          [24, '#ff185155'],
          [12, '#ff255e'],
          [4, white],
        ])
          stroke(-730 * s, 0, 730 * s, 0, f, w)
      } else {
        c.setLineDash([14, 11])
        stroke(-730 * s, 0, 730 * s, 0, '#ffc950a8', 3)
        c.setLineDash([])
      }
      oval(0, 0, 44, 44, navy, '#8694c8', 5)
      oval(0, 0, 30, 30, '#3b4b87', col, 5)
      aura(0, 0, 82, h.active ? '#ff224cc0' : '#18efffaa')
      oval(0, 0, 16, 16, h.active ? '#ff3261' : col, white, 3)
      for (const d of [-1, 1])
        box(d * 43 - 8, -10, 16, 20, 4, h.active ? '#ff2054' : goldColor, navy)
    })
  } else if (arena === 2) {
    at(0, 0, 1, t * 0.83, () => {
      aura(0, 0, 247, '#fb29ffab')
      for (let i = 0; i < 13; i++) {
        c.rotate(tau / 13)
        c.beginPath()
        c.moveTo(6, 3)
        c.bezierCurveTo(-140, 11, -118, 137, 28, 165)
        fill(null, i % 2 ? '#f74efa9c' : '#c392ff9c', i % 3 ? 4 : 8)
        star(0, 103 + 41 * Math.sin(t * 2 + i), 6, '#fff')
      }
      oval(0, 0, 78, 78, '#060319', '#f595ff', 7)
      oval(0, 0, 67, 67, null, '#9f55ff', 3)
    })
  } else {
    for (const h of strikes(arena, hazard(arena, t))) {
      oval(h.x, h.y, h.r, h.r, h.active ? col + '60' : col + '1a', col, 5)
      const ring = h.r * (0.7 + 0.23 * Math.sin(t * 7))
      oval(h.x, h.y, ring, ring, null, col, 3)
      if (arena === 1) {
        const y = h.y - 198 * Math.max(0, 3.25 - (t % 4))
        if (!h.active) {
          text('!', h.x, h.y, 54, goldColor)
          poly([h.x - 20, y, h.x + 53, y - 120, h.x + 23, y], '#ff7813')
          bumper(1, { x: h.x, y, r: 32 }, t)
        } else {
          aura(h.x, h.y, 180, '#ff7900df')
          for (let i = 0; i < 12; i++) {
            const r = ((t % 4) - 3.2) * 140
            star(
              h.x + Math.cos((i * tau) / 12) * r,
              h.y + Math.sin((i * tau) / 12) * r,
              8,
              '#ffffba',
            )
          }
        }
      } else {
        poly(
          [
            h.x - 85,
            h.y,
            h.x - 29,
            h.y - 125,
            h.x + 29,
            h.y - 125,
            h.x + 85,
            h.y,
          ],
          lin(h.y - 125, 125, '#92ff62ad', '#9fff672b'),
        )
        oval(
          h.x,
          h.y - 123,
          32,
          31,
          lin(h.y - 150, 52, '#edfffa', '#03e680', '#03696c'),
          white,
          2,
        )
        oval(
          h.x,
          h.y - 106,
          66,
          20,
          lin(h.y - 125, 43, '#fff', '#7689cc', '#0b1236'),
          col,
          3,
        )
        for (let i = 0; i < 6; i++)
          oval(
            h.x + 52 * Math.cos((i * tau) / 6 + t),
            h.y - 103 + 13 * Math.sin((i * tau) / 6 + t),
            6,
            4,
            col,
          )
      }
    }
  }
  c.restore()
  for (const b of cover[arena])
    if (inView(view, b, b.r * 2)) bumper(arena, b, t)
}
const goldColor = '#ffbe29'

export function hangar(t, id, skin, motion) {
  const left = id === 0 ? 1 : 0,
    right = id === 2 ? 3 : 2
  const bob = motion ? Math.sin(t * 2.3) * 8 : 0
  const swing = motion ? Math.sin(t * 1.25) : 0
  for (const [x, i] of [
    [316, left],
    [640, id],
    [964, right],
  ]) {
    aura(x, 311, 209, colors[i] + '55')
    poly(
      [x - 74, 435, x - 158, 173, x + 158, 173, x + 74, 435],
      lin(173, 262, colors[i] + '00', colors[i] + '23'),
    )
  }
  podium(640, 432, 1.37)
  for (const [x, y, i] of [
    [316, 425, left],
    [964, 425, right],
    [640, 464, id],
  ]) {
    oval(x, y, 121, 23, colors[i] + '35', colors[i] + 'c3', 2.6)
    oval(x, y, 94, 15, '#080b27af')
  }
  for (const d of [-1, 1]) {
    const hue = d < 0 ? '#46feff' : '#ff4bdb'
    const x = 640 + d * 462,
      y = 312 - bob * d
    at(x, y, 1, -d * 0.39, () => {
      c.scale(d, 1)
      for (const [width, col] of [
        [21, hue + '20'],
        [10, hue + '77'],
        [5, hue],
        [1.8, white],
      ]) {
        c.beginPath()
        c.moveTo(27, 3)
        c.bezierCurveTo(214, -10, 106, -135, -126, -163)
        const trail = c.createLinearGradient(50, 5, 0, -148)
        trail.addColorStop(0, col)
        trail.addColorStop(1, hue + '00')
        fill(null, trail, width)
      }
    })
    at(640 + d * 331, 307 - bob * d, 1, d * 0.125, () => {
      c.scale(d, 1)
      alien(d === 1 ? right : left, 0, 0, 1.13, 0.79, t + d, false, {
        yaw: -0.26 + swing * 0.085,
        skin: d < 0 ? 0 : 3,
        radius: 57,
        calm: !motion,
      })
    })
  }
  alien(id, 640, 327 + bob * 0.18, 1.305, 0.26, t, false, {
    yaw: 0.18 + swing * 0.25,
    skin,
    radius: 46,
    calm: !motion,
  })
  if (motion)
    for (let j = 0; j < 27; j++) {
      const d = (t * 0.42 + j * 0.37) % 1
      c.globalAlpha = Math.sin(d * Math.PI)
      star(
        84 + ((j * 251) % 1104),
        502 - 208 * d,
        2 + (j % 5),
        j % 2 ? '#ffdb60' : white,
      )
    }
  c.globalAlpha = 1
  logo(640, 92, 0.77)
}
export function makeView() {
  return {
    x: 0,
    y: 0,
    zoom: 0.8,
    sx: 640,
    sy: 395,
    seq: 0,
    particles: [],
    feed: [],
    shake: 0,
    boost: 0,
    near: 0.55,
    punch: 0,
    last: null,
    runners: [0, 1, 2, 3].map(() => ({
      run: 0,
      cast: 0,
      samples: [],
      after: [],
      score: 0,
    })),
  }
}
// Both projection and inverse pointer mapping use the same camera tilt.
export function aimAngle(view, player, x, y) {
  const dx = (x - view.sx) / view.zoom + view.x - player.x,
    dy = (y - view.sy) / (view.zoom * tilt) + view.y - player.y
  const angle =
    Math.atan2(dy, dx) - bend(Math.hypot(dx, dy), throwRange(player))
  // The server accepts angles between -PI and PI only.
  return angle < -Math.PI ? angle + tau : angle
}
export const pickupInfo = {
  boost: { color: '#baff33', dark: '#50c146', label: 'BOOST' },
  guard: { color: '#41e4ff', dark: '#2371d8', label: 'SHIELD' },
  mega: { color: '#ff62d2', dark: '#a02bd0', label: 'MEGA DISC' },
}
// Words shown over the local player when something happens to them.
const callout = (e, who) => {
  if (e.type === 'hit') return e.by === who ? 'KO!' : e.who === who && 'OUT'
  if (e.type === 'clash') return (e.by === who || e.who === who) && 'CLASH!'
  if (e.type === 'block') return (e.by === who || e.who === who) && 'BLOCKED!'
  if (e.who !== who) return
  if (e.type === 'power') return pickupInfo[e.kind].label
  if (e.type === 'dodge') return 'DODGE!'
}
function sparkles(view, t, who) {
  for (const e of view.particles) {
    const age = t - e.birth,
      life = age / e.duration
    if (life > 1) continue
    const hit = e.type === 'hit',
      r = (hit ? 90 : 50) * Math.sqrt(life)
    const stars = hit && e.by >= 0 ? 0 : hit ? 17 : 8
    c.globalAlpha = 1 - life
    if (stars)
      oval(e.x, e.y - 19, r, r * 0.79, null, e.color, 6 * (1 - life) + 0.1)
    for (let j = 0; j < stars; j++) {
      const angle = j * 2.39 + e.id,
        rad = r * (0.66 + 0.22 * (j % 4))
      star(
        e.x + rad * Math.cos(angle),
        e.y - 20 + Math.sin(angle) * rad * 0.84 + life * life * 22,
        (1 - life) * 12 + 1,
        j % 2 ? e.color : white,
      )
    }
    const word = callout(e, who)
    if (word) {
      c.globalAlpha = Math.min(1, 3 * (1 - life))
      text(
        tr(word),
        clamp(e.x, view.x - 465 / view.zoom, view.x + 465 / view.zoom),
        clamp(
          // Keep the word above an alien that is being cut.
          e.y - (hit && e.by >= 0 ? 165 : 67) - life * 64,
          view.y - 233 / (view.zoom * tilt),
          view.y + 157 / (view.zoom * tilt),
        ),
        33 + 6 * Math.sin(life * Math.PI),
        e.color,
      )
    }
    c.globalAlpha = 1
  }
}
function ring(g, t) {
  if (g.t < roundLimit(g.round) - closeTime) return
  const { x, y } = g.center,
    r = safeRadius(g)
  c.save()
  box(
    -589 * arenaScale,
    -371 * arenaScale,
    1178 * arenaScale,
    742 * arenaScale,
    47 * arenaScale,
  )
  c.clip()
  c.beginPath()
  c.rect(-1200, -800, 2400, 1600)
  c.moveTo(x + r, y)
  c.arc(x, y, r, 0, tau)
  c.fillStyle = '#ec186a55'
  c.fill('evenodd')
  oval(x, y, r, r, null, '#ff3184a8', 14)
  oval(x, y, r, r, null, '#fff5cf', 3.5)
  c.setLineDash([22, 15])
  c.lineDashOffset = -t * 48
  oval(x, y, r + 10, r + 10, null, '#ff8b53', 5)
  c.restore()
}
function pickup({ x, y, kind }, t) {
  const { color, dark } = pickupInfo[kind]
  oval(x, y + 6, 39, 15, color + '3e', color, 2)
  at(x, y - 21 + 6 * Math.sin(t * 4), 1, 0.22 + 0.1 * Math.sin(t * 3), () => {
    aura(0, 0, 68, color + 'bb')
    box(-16, -25, 32, 50, 10, lin(-24, 48, white, dark, '#113a64'), white, 2)
    for (const d of [-1, 1])
      box(-16, d * 22 - 5, 32, 10, 3, goldColor, white, 2)
    if (kind === 'guard')
      poly([0, -15, 11, -10, 9, 6, 0, 15, -9, 6, -11, -10], color, navy, 1.5)
    else if (kind === 'mega') {
      oval(0, 0, 12, 12, color, navy, 1.5)
      oval(0, 0, 5, 5, white)
    } else
      poly(
        [2, -15, -10, 3, 0, 3, -4, 16, 10, -3, 2, -3, 7, -15],
        '#edff65',
        '#417024',
        1,
      )
  })
}
// Corner brackets mark the rival that an automatic throw will go for.
function lockMarker(g, me, t) {
  const p = g.ps[me]
  if (!p.alive || g.t < 0 || g.breakTime) return
  const q = lockOn(g, p)
  if (!q) return
  const ready = !p.disc && !p.cool && !p.stun
  const r = 50 + (ready ? 4 * Math.sin(t * 9) : 0)
  c.globalAlpha = ready ? 1 : 0.4
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = q.x + a * r,
        y = q.y - 45 + b * (r + 12)
      stroke(x, y, x - a * 17, y, '#ffe45c', 5)
      stroke(x, y, x, y - b * 17, '#ffe45c', 5)
    }
  c.globalAlpha = 1
}
// A red arrow on the side an enemy disc is coming from.
function warning(g, me, t) {
  const p = g.ps[me]
  if (!p.alive || g.breakTime) return
  const d = threat(g, p)
  if (!d) return
  at(p.x, p.y, 1, Math.atan2(d.y - p.y, d.x - p.x), () => {
    c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 30)
    poly([66, -21, 98, 0, 66, 21, 74, 0], '#ff3157', white, 2.5)
    c.globalAlpha = 1
  })
}
export function battlefield(g, me, t, elapsed, view, motion, play, focus = me) {
  // Paint the next arena behind the round banner, where nobody notices.
  const next = g.breakTime && g.champion < 0 ? nextArena(g) : g.arena
  if (g.breakTime < 1.5) prepare(next)
  keepDeck(g.arena, next)
  // The cut that ends a round is always in the picture.
  const hero = (motion && g.breakTime && view.last) || g.ps[focus] || g.ps[me]
  const factor = 1 - Math.exp(-elapsed * 8)
  const approach = clamp((g.t + 1.65) / 1.25, 0, 1)
  const blend = motion ? ease(approach) : 1
  const pan = motion ? factor : 1
  view.near += ((focus === me ? 0.55 : 0.4) - view.near) * pan
  view.punch = Math.max(0, view.punch - elapsed * 1.5)
  view.zoom = 0.47 + blend * view.near + 0.16 * ease(view.punch)
  view.x += (hero.x * 0.8 * blend - view.x) * pan
  view.y += (hero.y * 0.82 * blend - view.y) * pan
  view.particles = view.particles.filter((e) => t - e.birth < e.duration)
  const fresh = g.events.filter((e) => e.id > view.seq)
  if (fresh.length) view.seq = fresh.at(-1).id
  // Local events come from the player's own controls.
  for (const e of [...fresh, ...(g.local || [])]) {
    const col = colors[g.ps[e.by < 0 ? e.who : e.by].alien]
    if (e.type === 'throw') view.runners[e.who].cast = 1
    if (e.type === 'catch') {
      view.runners[e.who].receive = 1
      if (e.who === me) view.catchPulse = 1
    }
    if (e.type === 'hit') {
      if (e.by >= 0) view.runners[e.by].score = 1
      if (e.who === me || e.by === me) view.shake = e.by === me ? 4 : 7
      if (e.by >= 0) {
        const p = g.ps[e.who],
          by = g.ps[e.by],
          r = view.runners[e.who]
        r.slice = slice({
          id: p.alien,
          // Start from the place where the alien was last seen.
          x: r.x ?? e.x,
          y: r.y ?? e.y,
          angle: e.angle ?? Math.atan2(e.y - by.y, e.x - by.x),
          yaw: r.yaw,
          calm: !motion,
        })
        view.last = { x: e.x, y: e.y }
        if (motion && (e.who === me || e.who === focus || e.by === me))
          view.punch = 1
      }
    }
    if (e.type === 'dash') view.runners[e.who].after = []
    play(e)
    if (e.type === 'hit') view.feed.push({ by: e.by, who: e.who, birth: t })
    const word = callout(e, me)
    if (motion || word || e.type === 'hit')
      view.particles.push({
        ...e,
        birth: t,
        color: e.type === 'power' ? pickupInfo[e.kind].color : col,
        duration: e.type === 'hit' ? 0.7 : word ? 0.6 : 0.26,
      })
  }
  view.shake = Math.max(0, view.shake - elapsed * 28)
  view.catchPulse = Math.max(0, (view.catchPulse || 0) - elapsed * 3.2)
  view.sx = 640 + (motion ? Math.sin(t * 137) * view.shake : 0)
  view.sy = 395 + (motion ? Math.cos(t * 104) * view.shake : 0)
  at(view.sx, view.sy, view.zoom, 0, () => {
    c.scale(1, tilt)
    c.translate(-view.x, -view.y)
    floor(g.arena, Math.max(0, g.t), view)
    for (const { slice } of view.runners)
      if (slice) {
        playSlice(slice, elapsed)
        drawPools(c, slice)
      }
    ring(g, t)
    for (const k of g.pickups) pickup(k, t)
    for (const i of [0, 1, 2, 3].sort((a, b) => g.ps[a].y - g.ps[b].y)) {
      const p = g.ps[i],
        r = view.runners[i],
        col = colors[p.alien]
      if (!p.alive) {
        if (r.slice) drawSlice(c, r.slice, t)
        continue
      }
      const pose = advancePose(r, p, elapsed, motion)
      r.score = Math.max(0, r.score - elapsed * 1.8)
      r.after = r.after.filter((a) => t - a.t < 0.21)
      if (!inView(view, p, 170)) continue
      for (const ghost of r.after) {
        c.globalAlpha = 0.32 * (1 - (t - ghost.t) / 0.21)
        oval(ghost.x, ghost.y - 52, 37, 51, col, white, 2)
        star(ghost.x - 21, ghost.y - 6, 12, white)
      }
      c.globalAlpha = 1
      if (p.boost && motion) r.after.push({ x: p.x, y: p.y, t })
      // Ground contact, reflected light and a soft directional shadow.
      oval(p.x + 12, p.y + 9, 43, 21, '#03051b51')
      oval(p.x + 6, p.y + 6, 35, 16, '#03051b91')
      oval(p.x, p.y + 3, 42, 21, '#06092187', col, i === me ? 4 : 2)

      if (i === me && motion && view.catchPulse) {
        const k = view.catchPulse
        oval(
          p.x,
          p.y - 14,
          74 - k * 35,
          39 - k * 19,
          null,
          'rgba(164,255,104,' + k + ')',
          4 * k,
        )
      }
      if (i === focus) {
        oval(p.x, p.y + 2, 48, 26, null, col + '66', 2)
        aura(p.x, p.y - 35, 67, col + '53')
      }
      if (p.power || p.boost)
        aura(p.x, p.y - 30, 76, p.power ? '#baff3487' : col + '88')
      if (p.mega) aura(p.x, p.y - 30, 76, pickupInfo.mega.color + '87')
      const size = 0.464
      const radius = p.mega ? 55 : 39
      // Record the same anchor used to paint the palm. The projectile can
      // then leave from the hand and settle back into it without a jump.
      if (!p.disc) pose.skin = p.skin
      pose.radius = radius
      if (!p.disc || pose.reach > 0) {
        pose.track = (x, y, d, angle) => {
          const along = d * radius * 0.56
          r.grip = {
            x: (x + along * Math.cos(angle)) * size,
            y: -56 + ((y - 5 + along * Math.sin(angle)) * size) / tilt,
          }
        }
      }
      at(
        p.x,
        p.y - 56,
        1,
        motion && p.stun ? Math.sin(t * 55) * 0.14 : 0,
        () => {
          c.scale(1, 1 / tilt)
          alien(p.alien, 0, 0, size, 0.15, t, false, pose)
        },
      )
      if (p.shield) {
        const glow = grad(
          c.createRadialGradient(p.x, p.y - 35, 16, p.x, p.y - 35, 55),
          [col + '00', col + '27', col + '88'],
        )
        oval(p.x, p.y - 53, 55, 74, glow, '#e6ffff', 2.3)
      }
      if (p.guard) {
        const spin = t * 1.8
        oval(p.x, p.y - 53, 53, 72, pickupInfo.guard.color + '1f')
        for (let k = 0; k < 3; k++) {
          c.beginPath()
          c.ellipse(
            p.x,
            p.y - 53,
            53,
            72,
            0,
            spin + k * 2.09,
            spin + k * 2.09 + 1.5,
          )
          fill(null, pickupInfo.guard.color, 4)
        }
      }
      if (p.emote > 0) {
        const pop = Math.min(1, (2 - p.emote) * 7 + 0.2, p.emote * 6)
        at(p.x + 52, p.y - 118, pop, 0.06 * Math.sin(t * 9), () => {
          poly([-26, 14, -34, 42, -4, 24], white, navy, 4)
          box(-34, -32, 68, 60, 22, white, navy, 4)
          poly([-24, 14, -31, 37, -4, 21], white)
          emote(p.emoji, 0, -2, 0.66)
        })
      }
      if (p.stun)
        for (let k = 0; k < 3; k++)
          star(
            p.x + 32 * Math.sin(t * 8 + k * 2.09),
            p.y - 96 + Math.cos(t * 8 + k * 2.09) * 10,
            10,
            goldColor,
          )
      if (i === focus) {
        const y = p.y - 136 + Math.sin(t * 5) * 3
        poly([p.x - 10, y, p.x + 10, y, p.x, y + 11], col, white, 2)
        if (g.t < 1 && i === me)
          text(tr('YOU'), p.x, y - 4 - 11 / view.zoom, 22 / view.zoom, white)
      } else if (g.t < 1) {
        // Names stay readable while the camera shows the whole arena.
        text(p.name, p.x, p.y - 136, 22 / view.zoom, col)
      }
    }
    g.ps.forEach((p, i) => {
      const a = view.runners[i].samples,
        d = p.disc && motion ? handoff(p, view.runners[i]) : p.disc,
        col = (p.skin && skinColors[p.skin]) || colors[p.alien]
      if (!d) {
        a.length = 0
        return
      }
      if (a.length && d.age < a.at(-1).age) a.length = 0
      if (!a.length || a.at(-1).x !== d.x || a.at(-1).y !== d.y)
        a.push({ ...d, time: t })
      while (a.length && a[0].time < t - 0.24) a.shift()
      if (motion && isRemix(p.skin)) {
        remixTrail(c, p.skin - firstRemix, a, t, d.mega ? 0.84 : 0.57)
      } else {
        for (let j = 1; j < a.length; j++) {
          const k = j / a.length
          for (const [w, f] of [
            [d.mega ? 44 : 26, col + '46'],
            [d.mega ? 19 : 11, col],
            [3, white],
          ])
            stroke(a[j - 1].x, a[j - 1].y, a[j].x, a[j].y, f, w * k)
        }
      }
      oval(d.x + 6, d.y + 19, 27, 10, '#0608246e')
      aura(d.x, d.y, 68, col + 'b9')
      disc(
        d.x,
        d.y,
        d.mega ? 0.6 : 0.386,
        p.skin,
        t * 3,
        Math.sin(t * 9) * 0.28,
      )
    })
    lockMarker(g, me, t)
    warning(g, me, t)
    sparkles(view, t, me)
  })
  // Keep direction cues clear of the lower touch controls and the score bar.
  for (const [i, p] of g.ps.entries()) {
    if (i === focus || !p.alive) continue
    const px = (p.x - view.x) * view.zoom + view.sx,
      py = (p.y - view.y) * view.zoom * tilt + view.sy - 48
    // Arrows sit at the edge of the screen but keep clear of the HUD.
    const x = clamp(px, 35 - side.left, 1245 + side.right)
    const free = 29 - bleed.y
    const top =
      x < 220 - side.left
        ? 151
        : x > 1140 + side.right
          ? 231
          : x > 310 && x < 970
            ? 131
            : free
    const bottom =
      x < 235 - side.left || x > 925 + side.right ? 482 : 689 + bleed.y
    const covered =
      (top !== free && py > -20 && py < top - 16) ||
      (bottom === 482 && py > 498 && py < 740)
    if (
      px > 23 - bleed.x &&
      px < 1257 + bleed.x &&
      py > free - 16 &&
      py < 705 + bleed.y &&
      !covered
    )
      continue
    const y = clamp(py, top, bottom)
    at(x, y, 0.92, Math.atan2(py - y, px - x), () => {
      oval(0, 0, 17, 17, '#0a1039de', colors[p.alien], 2)
      poly([23, 0, 10, -8, 10, 8], colors[p.alien], navy, 1)
    })
    alien(p.alien, x, y + 2, 0.164, 0, t, true)
  }
  // Fixed north-up radar. Pulsing white ring identifies the local player.
  const edge = 21 - side.left
  box(edge, 14, 176, 109, 20, '#0b0d33e6', '#5d58c4', 3)
  at(edge + 88, 68, 1, 0, () => {
    const sx = 74 / bounds.x,
      sy = 42 / bounds.y
    if (g.t > roundLimit(g.round) - closeTime) {
      c.save()
      box(-85, -52, 170, 104, 16)
      c.clip()
      const r = safeRadius(g)
      oval(
        g.center.x * sx,
        g.center.y * sy,
        r * sx,
        r * sy,
        '#3cffe017',
        '#ff7a91',
        2,
      )
      star(g.center.x * sx, g.center.y * sy, 5, white)
      c.restore()
    }
    for (const b of cover[g.arena]) oval(b.x * sx, b.y * sy, 4, 4, '#8998c489')
    for (const k of g.pickups)
      star(k.x * sx, k.y * sy, 7, pickupInfo[k.kind].color)
    for (const [i, p] of g.ps.entries()) {
      if (!p.alive) continue
      oval(p.x * sx, p.y * sy, 5.8, 5.8, colors[p.alien], navy, 1.5)
      if (i === focus)
        oval(
          p.x * sx,
          p.y * sy,
          9 + Math.sin(6 * t),
          9 + Math.sin(6 * t),
          null,
          white,
          2,
        )
    }
  })
  // Knockouts often happen off screen on the larger maps.
  view.feed = view.feed.filter((e) => t - e.birth < 4)
  view.feed.forEach((e, i) => {
    const y = 152 + i * 48
    c.save()
    c.globalAlpha = Math.min(1, 4 - (t - e.birth))
    c.translate(edge, 0)
    box(0, y - 21, 172, 42, 19, '#081334df', '#ff5f8c', 2)
    if (e.by >= 0) alien(g.ps[e.by].alien, 35, y + 2, 0.24, 0, t, true)
    else text(tr('ZONE'), 43, y, 22, '#ff9db4')
    text('KO', 92, y, 23, '#ffc864')
    // A disc leaves the portrait in two halves as well.
    for (const d of e.by >= 0 ? [-1, 1] : [0]) {
      c.save()
      if (d) {
        c.translate(d * 2.5, d * 2)
        c.beginPath()
        c.rect(138, y - 28, d * 36, 56)
        c.clip()
      }
      alien(g.ps[e.who].alien, 138, y + 2, 0.24, 0, t, true)
      c.restore()
    }
    c.restore()
  })
}
