import {
  c,
  podium,
  disc,
  alien,
  at,
  text,
  box,
  oval,
  skinColors,
} from './art.js'
import {
  remixes as SKINS,
  discCosts,
  firstRemix,
  isRemix,
  amount,
  balanceFor,
} from './discs.js'
import { flare, sculpt, glow, remixTrail } from './forge.js'

const { PI, sin, cos } = Math,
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

export function createDiscShop({ user, button, el, beep, choose }) {
  let skin = 0,
    id = 0,
    old = false,
    flight = false,
    paused = false
  let time = 0,
    phase = 0.2,
    tilt = 0.59,
    drag = null,
    swap = 0,
    start = 0
  const slot = (i) => (old ? 1 : firstRemix) + i
  const cards = []
  function controls(selected, testing) {
    skin = selected
    id = skin === 0 ? -1 : (skin - 1) % count
    old = !isRemix(skin)
    flight = testing
    phase = 0.25
    tilt = 0.59
    drag = null
    swap = time
    if (flight) {
      paused = false
      start = time
      lastLoop = -1
      button('←  Shop', 34, 608, 225, 66, () => choose(skin, false), '', 26)
      const pause = button(
        'Pause',
        1073,
        30,
        171,
        62,
        () => {
          paused = !paused
          pause.textContent = paused ? 'Resume' : 'Pause'
        },
        '',
        24,
      )
    } else {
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
      button(
        'Plasma',
        537,
        605,
        140,
        70,
        () => choose(0, false),
        skin === 0 ? 'aqua' : '',
        23,
      )
      button(
        'Test Throw',
        1032,
        605,
        201,
        70,
        () => choose(skin, true),
        'lime',
        24,
      )
    }
    for (const remix of [false, true]) {
      const label = remix ? 'Remix' : 'Original'
      const active = remix ? !old : old && (flight || skin !== 0)
      const next = remix ? firstRemix + Math.max(0, id) : 1 + Math.max(0, id)
      const x = flight ? (remix ? 1071 : 898) : remix ? 860 : 690
      const b = button(
        label,
        x,
        flight ? 610 : 605,
        flight ? 167 : 158,
        flight ? 64 : 70,
        () => choose(next, flight),
        active ? 'aqua' : '',
        24,
      )
      b.setAttribute('aria-pressed', String(active))
    }
    cards.length = 0
    SKINS.forEach((s, i) => {
      const n = slot(i),
        [x, y] = grid(i)
      const b = button(
        '',
        flight ? 287 + 98 * i : x,
        flight ? 593 : y,
        flight ? 89 : 215,
        flight ? 95 : 205,
        () => choose(n, flight),
        'tile',
      )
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
  function drawCard(i, xx, yy, small = false) {
    c.save()
    c.translate(xx, yy)
    const s = SKINS[i],
      active = id === i,
      w = small ? 89 : 215,
      h = small ? 95 : 205,
      r = small ? 20 : 24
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
    if (!small) {
      for (let j = 0; j < 7; j++) {
        const x = ((j * 41 + i * 29) % 177) + 19,
          y = ((j * 17 + i * 3) % 94) + 20
        flare(c, x, y, (j % 3 ? 2.3 : 4) + f, s.edge + 'bf')
      }
    }
    c.restore()
    if (!small) {
      oval(w * 0.5, 120, 54, 7, '#0807258a')
      oval(w * 0.5, 120, 45, 4, s.tone + '3a')
    }
    thumb(
      i,
      w / 2,
      (small ? 50 : 68) + (active ? sin(time * 2.8) * 2 : 0),
      small ? 36 : 74,
    )
    if (!small) {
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
    if (!old && !user.owned.includes('d' + skin)) {
      const cost = discCosts[skin],
        remaining = cost - user.coins
      if (remaining > 0) {
        box(83, 576, 360, 10, 5, '#0b0c26', '#8d78cc', 1.4)
        if (user.coins > 0)
          box(83, 576, (360 * user.coins) / cost, 10, 5, '#ffcb38')
        text(amount(remaining) + ' coins to go', 263, 558, 21, '#ffe480')
      } else text('Ready to unlock', 263, 565, 22, '#bcff31')
    } else
      text(
        skin === user.skin ? 'Equipped' : old ? 'Original collection' : s.trail,
        263,
        565,
        22,
        s.flare,
      )
  }
  let lastLoop = -1,
    rang = false
  function arena() {
    box(31, 159, 1218, 405, 39, '#100c34', '#070727', 9)
    box(
      31,
      144,
      1218,
      405,
      39,
      linear(144, 403, '#9285ea', '#403679', '#403975', '#6864b4'),
      '#b4abff',
      2,
    )
    box(
      43,
      156,
      1194,
      381,
      32,
      linear(153, 386, '#111133', '#242463', '#132050'),
      '#3fcbfa',
      3,
    )
    c.save()
    c.clip()
    for (let i = -7; i <= 7; i++) {
      const x = 640 + i * 104
      path(
        [
          [640 + i * 81, 154],
          [x + i * 27, 535],
        ],
        '#8780ff23',
        2.2,
      )
    }
    for (const y of [191, 240, 298, 365, 443, 531]) {
      path(
        [
          [38, y],
          [1240, y],
        ],
        '#0a14367a',
        3,
      )
      path(
        [
          [38, y + 2],
          [1240, y + 2],
        ],
        '#adafff1f',
        2,
      )
    }
    glow(c, 160, 335, 255, '#2885ff', 0.25)
    glow(c, 1070, 345, 320, model(skin).tone, 0.13)
    for (const d of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = 590 + d * (i * 72 + 77),
          y = 348
        path(
          [
            [x - 8, y - 20],
            [x + 10, y],
            [x - 8, y + 20],
          ],
          '#b5c3fa1c',
          10,
        )
      }
    }
    for (let i = 0; i < 5; i++) {
      const x = 151 + i * 237
      for (const y of [167, 524]) {
        box(x - 58, y - 6, 116, 12, 5, '#050e31', '#504884')
        box(x - 52, y - 3, 104, 6, 2, '#57e9ff')
        box(x - 50, y - 2, 100, 2, 1, '#d6ffff')
      }
    }
    c.setLineDash([6, 14])
    oval(665, 350, 425, 116, null, '#b1c8ff49', 2)
    c.restore()
    for (let i = 0; i < 11; i++)
      box(89 + i * 108, 551, 42, 6, 3, i % 2 ? '#3d3474' : '#19c7f4')
    for (let i = 0; i < count; i++) drawCard(i, 287 + 98 * i, 593, true)
    box(889, 602, 359, 80, 23, '#0b0a2beb', '#7862c6', 2.7)
  }
  function course(u) {
    const theta = u * TAU
    return [665 - 425 * cos(theta), 350 - 116 * sin(theta)]
  }
  function burst(x, y, t, s) {
    if (t < 0 || t > 0.45) return
    const f = t / 0.45
    c.save()
    c.globalAlpha = (1 - f) ** 1.6
    c.globalCompositeOperation = 'lighter'
    oval(x, y, 33 + f * 106, 28 + f * 62, null, s.tone, 6 - 4 * f)
    glow(c, x, y, 125, s.tone, 0.54)
    for (let j = 0; j < 17; j++) {
      const a = (j * TAU) / 17 + 0.17
      const r = 31 + (97 + 23 * sin(j * 34)) * f
      flare(
        c,
        x + r * cos(a),
        y + r * 0.74 * sin(a),
        4 + 7 * (1 - f),
        j % 2 ? s.flare : s.edge,
        id === 2 ? 5 : 4,
        a,
        0.33,
      )
    }
    c.restore()
  }

  function wake(s, u) {
    const from = Math.max(0, u - (old ? 0.09 : 0.204)),
      to = Math.min(u, 1)
    if (from >= to) return
    const points = Array.from({ length: 46 }, (_, i) => {
      const [x, y] = course(from + ((to - from) * i) / 45)
      return { x, y }
    })
    if (!old && user.motion) remixTrail(c, id, points, time)
    else
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i]
        path(
          [
            [a.x, a.y],
            [b.x, b.y],
          ],
          s.tone,
          (13 * i) / points.length,
        )
      }
  }
  function shoot() {
    const s = model(skin),
      elapsed = time - start,
      period = 3.35,
      dt = elapsed % period,
      loop = Math.floor(elapsed / period)
    if (loop !== lastLoop) {
      lastLoop = loop
      rang = false
      beep(250 + id * 38, 0.13)
    }
    const u = Math.max(0, (dt - 0.12) / 2.74)
    if (u >= 1 && !rang) {
      beep(760 + id * 42, 0.12)
      rang = true
    }
    const [x, y] = course(Math.min(u, 1))
    title(s.name, 640, 57, 46, s.flare, s.deep)
    text(old ? 'Original' : s.trail, 640, 108, 24, s.flare)
    text('TEST THROW', 147, 57, 27, '#33edff')
    arena()
    podium(147, 406, 0.233, '#27ecff')
    oval(147, 404, 47, 8, '#0c102698')
    const swing =
      Math.max(0, 1 - dt * 1.6) + Math.max(0, 1 - Math.abs(dt - 2.87) * 3) * 0.7
    alien(
      user.alien,
      150 - swing * 7,
      316 + 4 * swing,
      0.87,
      0.28,
      time,
      false,
      { yaw: 0.5 - 0.38 * swing, cast: swing, look: 0.8 },
    )
    if (u > 0 && u < 1.21) wake(s, u)
    if (!old && user.motion) {
      burst(240, 350, dt - 0.075, s)
      burst(1090, 350, dt - 1.48, s)
      burst(240, 350, dt - 2.86, s)
    }
    oval(x, y + 40, 43, 9, '#0a07265c')
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(c, x, y, 94, s.tone, 0.68)
    c.restore()
    const bank = -0.25 - 0.31 * cos(u * TAU)
    if (old) disc(x, y, 54 / 78, skin, time * 3, bank)
    else sculpt(c, id, x, y, 55, time, phase + time * 7, 0.64, bank, 0)
  }
  function draw(dt) {
    c.save()
    c.lineCap = c.lineJoin = 'round'
    if (flight ? !paused : user.motion) {
      time += dt
      if (!drag) phase += dt * 0.81
    }
    if (flight) shoot()
    else showcase()
    c.restore()
  }
  return { draw, controls }
}
