import { tr } from './ui-copy.js'
import { panel } from './ui-art.js'
import {
  c,
  podium,
  disc,
  at,
  text,
  box,
  oval,
  coin,
  gem,
  tick,
  padlock,
  textWidth,
  skinColors,
} from './art.js'
import {
  remixes as SKINS,
  discCosts,
  firstRemix,
  isRemix,
  isLocked,
  plasmaOf,
  discName,
  amount,
  balanceFor,
} from './discs.js'
import { flare, sculpt, glow } from './forge.js'
import { layer, onWipe } from './layers.js'
import { shelf, stand } from './layout.js'

const { PI, sin } = Math,
  TAU = 2 * PI
const count = SKINS.length
const starter = {
  name: 'Starter',
  tone: skinColors[0],
  flare: '#adffff',
  edge: '#f3ffff',
  deep: '#2651ee',
}
const model = (i) => (i === 0 ? starter : SKINS[(i - 1) % count])

function linear(y, h, ...colors) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function poly(pts, fill, line, w = 1, closed = true) {
  c.beginPath()
  for (const [x, y] of pts) c.lineTo(x, y)
  if (closed) c.closePath()
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (line) {
    c.strokeStyle = line
    c.lineWidth = w
    c.stroke()
  }
}
const path = (pts, color, w) => poly(pts, null, color, w, false)
export function shopTitle(str, x, y, size, fill, edge) {
  c.save()
  c.translate(x, y)
  c.transform(1, 0, -0.085, 1, 0, 0)
  text(str, 0, 5, size, edge, '#090925', 11)
  text(str, 0, 4, size, edge, edge, 6)
  text(str, 0, 0, size, linear(-size * 0.45, size, '#ffffff', fill, fill), null)
  c.restore()
}
// One card for every item in the shop: art, name, then price or ownership.
export function shopCard(
  {
    place: [x, y, w, h],
    name,
    tone,
    edge,
    active,
    hover,
    cost,
    price,
    owned,
    equipped,
    locked,
  },
  render,
  { time = 0, seed = 0, badge } = {},
) {
  const i = seed,
    r = 24
  const bottom = h - 205
  c.save()
  c.translate(x, y)
  panel(0, 0, w, h, tone, active)
  if (hover && !active) box(1, 1, w - 2, h - 2, r, '#ffffff0a', '#85eaff', 2)
  c.save()
  c.beginPath()
  c.roundRect(3, 3, w - 6, h - 6, r - 2)
  c.clip()
  glow(c, w / 2, h * 0.26, w * 0.63, tone, active ? 0.47 : 0.32)
  poly(
    [
      [0, 0],
      [w * 0.61, 0],
      [0, h * 0.69],
    ],
    '#e8e7ff08',
  )
  const f = 0.5 + 0.4 * sin(time * 2 + i * 4)
  for (let j = 0; j < 7; j++) {
    const x = ((j * 41 + i * 29) % (w - 38)) + 19,
      y = ((j * 17 + i * 3) % 94) + 20
    flare(c, x, y, (j % 3 ? 2.3 : 4) + f, edge + 'bf')
  }
  c.restore()
  oval(w * 0.5, 120 + bottom, 54, 7, '#0807258a')
  oval(w * 0.5, 120 + bottom, 45, 4, tone + '3a')
  render(w / 2, 68 + bottom * 0.5 + (active ? sin(time * 2.8) * 2 : 0))
  c.save()
  c.translate(0, bottom)
  text(name, w / 2, 144, 26, '#ffffff', '#0a072b', 5)
  box(
    w / 2 - 72,
    162,
    144,
    35,
    17,
    equipped ? '#c0ff42' : '#060e29',
    equipped ? '#baff32' : '#354776',
    1.5,
  )
  if (price) text(price, w / 2, 181, 23, '#ffffff', null)
  else if (owned)
    text(
      equipped ? tr('Equipped') : tr('Owned'),
      w / 2,
      181,
      22,
      equipped ? '#0a143a' : '#8eeaff',
      null,
    )
  else {
    const label = amount(cost),
      half = (textWidth(label, 23) + 31) / 2
    ;(cost < 0 ? gem : coin)(w / 2 - half + 11, 180)
    text(label, w / 2 + 15, 181, 23, cost < 0 ? '#41f2ff' : '#ffd946', null)
  }
  c.restore()
  if (badge)
    at(w - 36, 13, 1, -0.14, () => {
      box(
        -42,
        -18,
        84,
        36,
        16,
        linear(-18, 36, '#ff7ed3', '#ff0b90'),
        '#fface0',
        1.8,
      )
      text(badge, 0, 1, 22, 'white', '#b51e81', 2)
    })
  if (locked) padlock(23, 23)
  else if (active) tick(23, 23)
  c.restore()
}

export function createDiscShop({ user, button, el, choose }) {
  let skin = 0,
    id = 0,
    old = false
  let time = 0,
    phase = 0.2,
    tilt = 0.59,
    drag = null,
    swap = 0
  const slot = (i) => (old ? 1 : firstRemix) + i
  const cards = []
  function controls(selected) {
    skin = selected
    id = skin === 0 ? -1 : (skin - 1) % count
    old = !isRemix(skin)
    phase = 0.25
    tilt = 0.59
    drag = null
    swap = time
    const viewer = el('div', '', stand().x - 232, 173, 464, 347, 'turntable')
    viewer.tabIndex = 0
    viewer.setAttribute('role', 'slider')
    viewer.setAttribute('aria-label', tr('Rotate disc'))
    viewer.setAttribute('aria-valuemin', '0')
    viewer.setAttribute('aria-valuemax', '360')
    const angle = () =>
      viewer.setAttribute(
        'aria-valuenow',
        String(Math.round(((((phase % TAU) + TAU) % TAU) * 360) / TAU)),
      )
    angle()
    viewer.onpointerdown = (e) => {
      if (drag) return
      viewer.setPointerCapture(e.pointerId)
      drag = { x: e.clientX, y: e.clientY, phase, tilt, pointer: e.pointerId }
    }
    viewer.onpointermove = (e) => {
      if (drag?.pointer !== e.pointerId) return
      const factor = 464 / viewer.clientWidth
      phase = drag.phase + (e.clientX - drag.x) * factor * 0.013
      tilt = Math.min(
        0.76,
        Math.max(0.35, drag.tilt + (drag.y - e.clientY) * factor * 0.003),
      )
      angle()
    }
    viewer.onlostpointercapture = () => {
      drag = null
    }
    viewer.onkeydown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        phase += e.key === 'ArrowRight' ? 0.25 : -0.25
        angle()
      }
    }
    const family = skin === 0 ? 0 : old ? 1 : 2
    const variant = Math.max(0, id)
    const choices = [
      ['Starter', 0],
      ['Plasma', 1 + variant],
      ['Remix', firstRemix + variant],
    ]
    choices.forEach(([label, next], i) => {
      const [x, , w] = shelf(i)
      const active = family === i
      const b = button(
        tr(label),
        x,
        578,
        w,
        86,
        () => choose(next),
        active ? 'segment aqua' : 'segment',
        31,
      )
      b.setAttribute('aria-pressed', String(active))
    })
    cards.length = 0
    SKINS.forEach((s, i) => {
      const n = slot(i)
      const b = button('', ...shelf(i), () => choose(n), 'tile')
      b.setAttribute('aria-label', tr(discName(n)))
      b.setAttribute('aria-pressed', String(skin === n))
      b.setAttribute(
        'aria-description',
        user.skin === n
          ? tr('Equipped')
          : user.owned.includes('d' + n)
            ? tr('Owned')
            : amount(discCosts[n]) +
              ' ' +
              tr(balanceFor(discCosts[n])) +
              (isLocked(user, n)
                ? ', ' + tr('needs') + ' ' + discName(plasmaOf(n))
                : ''),
      )
      b.style.background = 'transparent'
      b.style.border = '0'
      b.style.boxShadow = 'none'
      cards.push(b)
    })
  }
  const renders = new Map()
  onWipe(() => renders.clear())
  function thumb(i, x, y, r) {
    if (old) {
      disc(x, y, r / 78, i + 1, 0.2, -0.34)
      return
    }
    if (!renders.has(i)) {
      const buf = layer(406, 326)
      sculpt(
        buf.getContext('2d'),
        i,
        203,
        171,
        142,
        1,
        [0.5, 0.03, 0.3, 0.38, 0.5, 0.2][i],
        0.64,
        -0.29,
        1,
      )
      renders.set(i, buf)
    }
    c.drawImage(
      renders.get(i),
      x - (203 * r) / 142,
      y - (171 * r) / 142,
      (406 * r) / 142,
      (326 * r) / 142,
    )
  }
  function drawCard(i) {
    const { name, tone, edge } = SKINS[i],
      n = slot(i)
    shopCard(
      {
        place: shelf(i),
        name,
        tone,
        edge,
        active: id === i,
        hover: cards[i].matches(':hover'),
        cost: discCosts[n],
        owned: user.owned.includes('d' + n),
        equipped: user.skin === n,
        locked: isLocked(user, n),
      },
      (cx, cy) => thumb(i, cx, cy, 74),
      { time, seed: i, badge: !old && i === 2 && tr('NEW') },
    )
  }
  function showcase() {
    const s = model(skin),
      { x } = stand(),
      y = 309 + sin(time * 2.1) * 5
    c.save()
    c.translate(0, -32)
    podium(x, 494, 0.495, s.tone)
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(c, x, 421, 190, s.tone, 0.19)
    const beam = linear(335, 170, s.tone + '00', s.tone + '20', s.tone + '55')
    poly(
      [
        [x - 138, 495],
        [x - 179, 320],
        [x + 179, 320],
        [x + 138, 495],
      ],
      beam,
    )
    for (let i = 0; i < 28; i++) {
      const progress = (time * 0.34 + i * 0.37) % 1,
        px = x + 143 * sin(i * 47.8),
        py = 502 - progress * 173
      c.globalAlpha = sin(progress * PI) * 0.7
      path(
        [
          [px, py],
          [px, py - 2 - (i % 8)],
        ],
        s.flare,
        (i % 2) + 1,
      )
    }
    c.restore()
    oval(x, 496, 113, 17, '#0b082c77', s.tone, 1.8)
    oval(x, 496, 95, 13, s.tone + '1f', s.flare, 1)
    c.save()
    c.translate(x, 496)
    c.scale(1, 0.16)
    glow(c, 0, 0, 138, s.tone, 0.75)
    c.restore()
    c.restore()
    const delta = user.motion ? time - swap : 1
    const r =
      184 *
      (old ? 1 : Math.min(1, 0.595 / tilt)) *
      (1 + 0.085 * Math.exp(-delta * 9) * sin(delta * 21))
    if (old) disc(x, y, r / 78, skin, phase / 3, -0.29)
    else
      sculpt(
        c,
        id,
        x,
        y,
        r,
        time,
        phase,
        tilt,
        -0.27 + 0.026 * sin(time * 1.26),
      )
    shopTitle(tr(discName(skin)), x, 135, 40, s.flare, s.deep)
    c.save()
    c.translate(x, 520)
    const hint = tr('Drag to rotate'),
      half = textWidth(hint, 22) / 2 + 44
    box(-half, -20, half * 2, 40, 20, '#0a0b2ee8', '#62579d', 1.6)
    text(hint, 16, 1, 22, '#dfdcff', null)
    // The arrow is drawn 93 left of its own origin.
    c.translate(121 - half, 0)
    c.beginPath()
    c.ellipse(-93, 0, 12, 5, 0, 0.6, TAU - 0.32)
    c.strokeStyle = '#52ebff'
    c.lineWidth = 2
    c.stroke()
    path(
      [
        [-86, -7],
        [-81, -1],
        [-88, 0],
      ],
      '#52ebff',
      2.2,
    )
    c.restore()
    for (let i = 0; i < count; i++) drawCard(i)
  }
  function draw(dt) {
    c.save()
    c.lineCap = c.lineJoin = 'round'
    if (user.motion) {
      time += dt
      if (!drag) phase += dt * 0.81
    }
    showcase()
    c.restore()
  }
  return { draw, controls }
}
