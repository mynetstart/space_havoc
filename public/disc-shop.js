import { c, podium, disc, at, text, box, oval, skinColors } from './art.js'
import {
  remixes as SKINS,
  discCosts,
  firstRemix,
  isRemix,
  amount,
  balanceFor,
} from './discs.js'
import { flare, sculpt, glow } from './forge.js'

const { PI, sin } = Math,
  TAU = 2 * PI
const count = SKINS.length
const plasma = {
  name: 'Plasma',
  tone: skinColors[0],
  flare: '#adffff',
  edge: '#f3ffff',
  deep: '#2651ee',
}
const model = (i) => (i === 0 ? plasma : SKINS[(i - 1) % count])
const grid = (i) => [537 + (i % 3) * 238, 126 + Math.floor(i / 3) * 216]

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
    const viewer = el('div', '', 29, 173, 464, 347, 'turntable')
    viewer.tabIndex = 0
    viewer.setAttribute('role', 'slider')
    viewer.setAttribute('aria-label', 'Rotate disc')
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
      ['Plasma', 0],
      ['Original', 1 + variant],
      ['Remix', firstRemix + variant],
    ]
    choices.forEach(([label, next], i) => {
      const [x] = grid(i)
      const active = family === i
      const b = button(
        label,
        x,
        580,
        215,
        81,
        () => choose(next),
        active ? 'aqua' : '',
        27,
      )
      b.setAttribute('aria-pressed', String(active))
    })
    cards.length = 0
    SKINS.forEach((s, i) => {
      const n = slot(i),
        [x, y] = grid(i)
      const b = button('', x, y, 215, 205, () => choose(n), 'tile')
      b.setAttribute('aria-label', s.name + (old ? '' : ' Remix'))
      b.setAttribute('aria-pressed', String(skin === n))
      b.setAttribute(
        'aria-description',
        user.skin === n
          ? 'Equipped'
          : user.owned.includes('d' + n)
            ? 'Owned'
            : amount(discCosts[n]) + ' ' + balanceFor(discCosts[n]),
      )
      b.style.background = 'transparent'
      b.style.border = '0'
      b.style.boxShadow = 'none'
      cards.push(b)
    })
  }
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
  function title(str, x, y, size, fill, edge) {
    c.save()
    c.translate(x, y)
    c.transform(1, 0, -0.085, 1, 0, 0)
    text(str, 0, 5, size, edge, '#090925', 11)
    text(str, 0, 4, size, edge, edge, 6)
    text(
      str,
      0,
      0,
      size,
      linear(-size * 0.45, size, '#ffffff', fill, fill),
      null,
    )
    c.restore()
  }
  function coin(x, y) {
    oval(x, y, 11, 11, '#cc6717', '#582549', 2)
    oval(
      x,
      y - 1,
      10.5,
      10.5,
      linear(y - 11, 21, '#fffeb0', '#ffce22', '#ffab16'),
      '#ffef9c',
      1.5,
    )
    oval(x, y - 1, 7.2, 7.2, '#ffa12f', '#dc7214', 1)
    flare(c, x, y - 1, 6.8, '#fff49b', 5, -PI / 2, 0.53)
    flare(c, x - 7, y - 8, 3, '#fff')
  }
  function gem(x, y) {
    const p = [
      [-12, -3],
      [-6, -9],
      [6, -9],
      [12, -3],
      [0, 10],
      [-5, -3],
      [5, -3],
    ].map(([a, b]) => [x + a, y + b])
    poly(p.slice(0, 5), '#42ffff', '#91faff', 1.5)
    ;[
      [0, 1, 5],
      [0, 5, 4],
      [5, 6, 4],
      [1, 2, 6, 5],
      [2, 3, 6],
      [6, 3, 4],
    ].forEach((inds, i) =>
      poly(
        inds.map((j) => p[j]),
        ['#edffff', '#12a6ff', '#31eaff', '#96ffff', '#1edefb', '#0586fb'][i],
      ),
    )
    flare(c, x - 5, y - 5, 4, 'white')
  }
  const renders = new Map()
  function thumb(i, x, y, r) {
    if (old) {
      disc(x, y, r / 78, i + 1, 0.2, -0.34)
      return
    }
    if (!renders.has(i)) {
      const buf = document.createElement('canvas')
      buf.width = 406
      buf.height = 326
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
  function drawCard(i, xx, yy) {
    c.save()
    c.translate(xx, yy)
    const s = SKINS[i],
      active = id === i,
      w = 215,
      h = 205,
      r = 24
    const hover = cards[i].matches(':hover')
    const width = active ? 4 : 2
    if (active) {
      c.shadowColor = '#a6ff24'
      c.shadowBlur = 16
    }
    box(0, 6, w, h, r, '#120a37', '#0a0625', 3)
    box(
      0,
      0,
      w,
      h,
      r,
      linear(0, h, '#7051b0', '#362174', '#261257'),
      active ? '#baff30' : hover ? '#7cf9ff' : '#9175da',
      width,
    )
    c.shadowBlur = 0
    box(
      4,
      4,
      w - 8,
      h - 8,
      r - 4,
      linear(4, h - 8, active ? '#50407e' : '#453585', '#19133e', '#120e35'),
      '#fff3',
      1,
    )
    c.save()
    c.clip()
    glow(c, w / 2, h * 0.26, w * 0.63, s.tone, active ? 0.47 : 0.32)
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
      const x = ((j * 41 + i * 29) % 177) + 19,
        y = ((j * 17 + i * 3) % 94) + 20
      flare(c, x, y, (j % 3 ? 2.3 : 4) + f, s.edge + 'bf')
    }
    c.restore()
    oval(w * 0.5, 120, 54, 7, '#0807258a')
    oval(w * 0.5, 120, 45, 4, s.tone + '3a')
    thumb(i, w / 2, 68 + (active ? sin(time * 2.8) * 2 : 0), 74)
    text(s.name, w / 2, 146, 24, '#ffffff', '#0a072b', 4)
    const n = slot(i),
      cost = discCosts[n],
      currency = cost >= 0,
      owned = user.owned.includes('d' + n)
    box(w / 2 - 66, 165, 132, 31, 16, '#09092dd6', '#4a3880', 1.3)
    if (owned)
      text(
        user.skin === n ? 'Equipped' : 'Owned',
        w / 2,
        181,
        20,
        user.skin === n ? '#bcff31' : '#7bffff',
        null,
      )
    else {
      if (currency) coin(w / 2 - 42, 181)
      else gem(w / 2 - 32, 181)
      text(
        amount(cost),
        w / 2 + 13,
        181,
        20,
        currency ? '#ffd946' : '#41f2ff',
        null,
      )
    }
    if (!old && i === 2)
      at(w - 28, 13, 1, -0.14, () => {
        box(
          -34,
          -14,
          68,
          29,
          13,
          linear(-14, 29, '#ff7ed3', '#ff0b90'),
          '#fface0',
          1.8,
        )
        text('NEW', 0, 0.5, 17, 'white', '#b51e81', 2)
      })
    if (active) {
      oval(23, 23, 15, 15, '#b5ff28', '#223232', 2)
      path(
        [
          [16, 23],
          [21.5, 28.5],
          [30, 17],
        ],
        '#191534',
        4.2,
      )
    }
    c.restore()
  }
  function showcase() {
    const s = model(skin),
      x = 263,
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
    title(s.name, x, 135, 40, s.flare, s.deep)
    c.save()
    c.translate(x, 520)
    box(-110, -17, 220, 35, 18, '#0a0b2ee8', '#62579d', 1.6)
    c.beginPath()
    c.ellipse(-83, 0, 12, 5, 0, 0.6, TAU - 0.32)
    c.strokeStyle = '#52ebff'
    c.lineWidth = 2
    c.stroke()
    path(
      [
        [-76, -7],
        [-71, -1],
        [-78, 0],
      ],
      '#52ebff',
      2.2,
    )
    text('Drag to rotate', 16, 0, 19, '#dfdcff', null)
    c.restore()
    for (let i = 0; i < count; i++) drawCard(i, ...grid(i))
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
