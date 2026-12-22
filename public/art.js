import {
  colors,
  hazard,
  bounds,
  cover,
  clamp,
  arenaScale,
  safeRadius,
  roundLimit,
  closeTime,
} from './game.js'
const canvas = document.querySelector('#art')
export let c = canvas.getContext('2d')
const tau = Math.PI * 2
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
export function text(str, x, y, size, col = white, outline = navy, width = 5) {
  c.font =
    '1000 ' +
    size +
    'px "Arial Rounded MT Bold","Arial Black",system-ui,sans-serif'
  c.textAlign = 'center'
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
const space = document.createElement('canvas')
space.width = 1280
space.height = 720
function spaceArt() {
  let seed = 486
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  box(0, 0, 1280, 720, 0, lin(0, 720, '#040828', '#100c46', '#09082a'))
  c.globalCompositeOperation = 'screen'
  for (let i = 0; i < 360; i++) {
    const x = rand() * 1380 - 50,
      y = 630 - x * 0.4 + Math.sin(x * 0.011) * 90 + (rand() - 0.5) * 190
    aura(x, y, rand() * 145 + 20, i % 3 ? '#740adc19' : '#214dff20')
  }
  for (let i = 0; i < 850; i++) {
    const x = rand() * 1280,
      y = rand() * 720,
      r = rand() ** 4
    if (r > 0.85) aura(x, y, 13, '#3b78ffbb')
    if (i % 24 === 0) star(x, y, 4 + 6 * r, white)
    else
      oval(
        x,
        y,
        0.45 + r * 1.35,
        0.45 + r * 1.35,
        i % 2 ? '#ffffffc7' : '#769fff',
      )
  }
  c.globalCompositeOperation = 'source-over'
  function planet(x, y, r, rings) {
    at(x, y, r / 100, -0.32, () => {
      aura(0, 0, 160, rings ? '#9047ffaa' : '#ff508888')
      if (rings) oval(0, 0, 153, 24, null, '#c09dff', 6)
      oval(
        0,
        0,
        96,
        96,
        lin(
          -96,
          192,
          ...(rings
            ? ['#e9c5ff', '#8639f5', '#381b87', '#120f4a']
            : ['#ffe4a1', '#fc7469', '#673781', '#191039']),
        ),
      )
      c.save()
      c.clip()
      for (let i = 0; i < 45; i++) {
        let u = rand() * 220 - 110,
          v = rand() * 215 - 100
        poly(
          [u, v, u + 40, v - 25, u + 38, v + 34],
          i % 2 ? '#ffffff10' : '#07072f19',
        )
      }
      c.restore()
      if (rings)
        for (const k of [140, 149, 160]) {
          c.beginPath()
          c.ellipse(0, 0, k, k * 0.17, 0, 0, Math.PI)
          fill(null, k === 149 ? '#fff0ff' : '#b77cff', k === 149 ? 4 : 6)
        }
    })
  }
  planet(141, 187, 82, true)
  planet(1146, 215, 51, false)
  for (const [x, y, s] of [
    [49, 409, 0.68],
    [1172, 542, 1],
    [73, 623, 1.4],
    [1045, 119, 0.38],
    [1225, 352, 0.45],
    [241, 256, 0.25],
  ]) {
    at(x, y, s, x, () => {
      poly(
        [-37, -5, -26, -28, 5, -40, 29, -19, 34, 13, 4, 38, -27, 21],
        lin(-40, 70, '#d1a4ff', '#6144a5', '#211751'),
      )
      poly([-37, -5, 5, -40, 8, 1, -27, 21], '#9576d8')
      poly([8, 1, 29, -19, 4, 38, -27, 21], '#402877')
    })
  }
  space.getContext('2d').drawImage(canvas, 0, 0)
}
spaceArt()
export function sky(t) {
  c.drawImage(space, 0, 0)
  // A slow foreground dust layer with independent velocities.
  for (let j = 1; j < 55; j++) {
    const x = ((j * 307 + t * ((j % 5) + 4)) % 1320) - 20
    const y = 705 - ((j * 153 + t * (3 + (j % 9))) % 710)
    const k = 1.1 + 0.7 * Math.sin(t * 1.7 + j)
    oval(x, y, k, k, j % 2 ? '#98eaffaa' : '#fbacffcc')
  }
  const meteor = (t % 6) * 1.75
  if (meteor < 1.25) {
    const x = 1230 - 1100 * meteor,
      y = -36 + 520 * meteor
    const streak = c.createLinearGradient(x, y, x + 128, y - 60)
    streak.addColorStop(0, '#d8ffff')
    streak.addColorStop(1, '#713eff00')
    stroke(x, y, x + 128, y - 60, streak, 3)
    star(x, y, 7, '#8cfbff')
  }
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (let i = 0; i < 18; i++)
    star(
      (i * 277) % 1280,
      (i * 123 + 54) % 720,
      4 + 3 * Math.sin(t * 2 + i),
      i % 2 ? '#fff' : '#57faff',
    )
}
const dark = ['#006cbc', '#478e0c', '#a10992', '#c3371c', '#4525ad', '#bb1952']
const light = ['#96ffff', '#ecff86', '#ffacef', '#ffe267', '#eac9ff', '#ffd0ab']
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
  at(x, y, scale, 0, () => {
    const col = colors[id],
      low = dark[id],
      hi = light[id]
    const swing = Math.sin(t * 15) * (action.run || 0),
      cast = action.cast || 0
    const body = grad(c.createRadialGradient(-21, -26, 2, 0, 0, 71), [
      hi,
      col,
      col,
      low,
    ])
    const suit = lin(10, 62, '#ffffff', '#bac9ff', '#61679e')
    const shell = lin(-5, 85, white, '#c9d3ff', '#7273bb')
    const limb = (x, y, u, v, w) => {
      stroke(x, y, u, v, '#080b30', w + 5)
      stroke(x, y, u, v, '#283882', w)
      stroke(x - 3, y - 3, u - 3, v - 3, '#485ba8', w * 0.36)
    }
    if (!face) {
      for (const dir of [-1, 1]) {
        const xx = dir * (31 + pose * 16) + dir * swing * 29,
          yy =
            88 +
            Math.sin(t * 8) * pose * dir * 13 -
            Math.max(0, dir * swing) * 26
        limb(dir * 16, 52, xx, yy, 22)
        at(xx, yy, 1 + 0.1 * dir * swing, 0.2 * dir + swing * dir * 0.4, () => {
          box(-23, -11, 46, 29, 11, '#141644')
          box(-22, -15, 44, 26, 11, lin(-13, 22, white, '#8d9de0'))
          box(-10, -14, 20, 10, 3, low)
          box(-8, -14, 16, 7, 2, col)
          stroke(-15, 4, 15, 4, '#ffffffaa', 2)
        })
        const reach = dir > 0 ? cast : 0
        const v =
          49 -
          pose * (dir < 0 ? 62 : 38) +
          Math.sin(t * 3 + dir) * 6 -
          26 * reach +
          swing * dir * 17
        const hand = dir * (55 + 13 * pose + 34 * reach - swing * 13)
        limb(dir * 24, 19, hand, v, 20)
        oval(
          dir * 33,
          16,
          16,
          15,
          lin(0, 29, '#fff6ae', '#ffb020', '#df4c06'),
          navy,
          1.6,
        )
        at(hand, v, 1 + reach * 0.16, 0.28 * dir, () => {
          box(-14, -13, 27, 27, 9, suit, navy, 2)
          oval(dir * 9, 2, 16, 16, lin(-15, 32, hi, col, low), low, 1.8)
          for (let j = 0; j < 3; j++)
            oval(dir * (2 + j * 7), -1 + j, 4.6, 7, lin(-7, 14, hi, col))
          oval(0, 9, 7, 6, col, low, 1)
        })
      }
      box(-30, 6, 60, 59, 20, '#19225e')
      poly([-37, 6, 37, 6, 28, 41, 0, 53, -28, 41], shell, navy, 2)
      oval(0, 34, 15, 15, '#344584', white, 3)
      oval(0, 34, 10, 10, col)
      oval(-2, 31, 5, 4, white)
      box(-25, 52, 50, 9, 3, suit)
      box(-8, 50, 16, 12, 3, white)
    }
    at(
      face ? 0 : 4 * cast,
      face ? 0 : -27 + Math.sin(t * 3) * 2,
      1,
      pose * 0.092 * Math.sin(t * 3) + swing * 0.055 + cast * 0.12,
      () => {
        if (id === 1 || id === 4) {
          const antenna = -12 + Math.sin(t * 5) * 7 - swing * 7
          stroke(0, -36, antenna, -76, col, 8)
          oval(antenna, -79, 13, 13, lin(-92, 26, hi, col, low))
        }
        for (const d of [-1, 1]) {
          c.save()
          c.scale(d, 1)
          if (id === 0 || id === 2 || id === 4) {
            const floppy = id === 2
            poly(
              [
                16,
                -40,
                38,
                -78,
                60,
                -82,
                81,
                -58,
                76,
                floppy ? -30 : -58,
                57,
                -57,
                44,
                -25,
              ],
              lin(-82, 55, hi, col, low),
              hi,
              1.6,
            )
            poly([38, -78, 60, -82, 57, -57, 44, -25], col)
            poly([57, -57, 81, -58, 76, floppy ? -30 : -58], low)
          } else if (id === 3 || id === 5) {
            poly([38, -14, 85, -22, 68, 4, 35, 13], body)
            poly([-8, -44, -6, -77, 12, -60, 41, -67, 36, -26], body)
          }
          c.restore()
        }
        const shape = [
          -68, 1, -63, -22, -41, -45, -16, -53, 16, -53, 41, -45, 63, -22, 68,
          1, 61, 23, 42, 40, 18, 47, -18, 47, -42, 40, -61, 23,
        ]
        poly(shape, body, hi, 2)
        poly([-68, 1, -41, -45, -50, 12, -42, 40, -61, 23], '#11287322')
        poly([63, -22, 68, 1, 42, 40, 49, 7], '#33106526')
        poly([-41, -45, -16, -53, 16, -53, -7, -38], '#ffffff38')
        c.translate(action.look || 0, 0)
        const eyes = id === 1 ? [0] : id === 3 ? [-36, 0, 36] : [-26, 26]
        for (const ex of eyes) {
          const k = id === 1 ? 1.4 : id === 3 ? 0.74 : 1
          at(ex, -7 - (id === 3 && !ex ? 7 : 0), k, ex * 0.004, () => {
            const blink = (t + id * 0.73) % 4.3
            if (!face && (blink < 0.125 || action.stun)) {
              if (action.stun) {
                stroke(-10, -8, 10, 8, navy, 5)
                stroke(10, -8, -10, 8, navy, 5)
              } else {
                c.beginPath()
                c.moveTo(-15, 1)
                c.quadraticCurveTo(0, -10, 15, 1)
                fill(null, navy, 5)
              }
              return
            }
            if (id !== 3 && id !== 1) {
              const side = Math.sign(ex)
              c.beginPath()
              c.moveTo(side * 14, -25)
              c.quadraticCurveTo(side * 9, -34, -side * 10, -27 + cast * 5)
              fill(null, navy, 4.6)
            }
            oval(0, 0, 21, 24, lin(-24, 48, '#bac3e6', white, white), navy, 3)
            c.translate((action.look || 0) * 0.56, 0)
            oval(
              -Math.sign(ex) * 3,
              1,
              13.5,
              19,
              lin(-15, 36, navy, navy, low, col),
            )
            oval(-Math.sign(ex) * 3, -2, 9.5, 14, '#0b1336')
            oval(-5, -9, 5, 6, white)
            oval(5, 5, 2.5, 3, white)
            if (id === 2)
              stroke(17 * Math.sign(ex), -12, 26 * Math.sign(ex), -21, navy, 5)
          })
        }
        const my = id === 1 ? 29 : 20
        c.beginPath()
        if (action.stun) {
          oval(0, my + 5, 9, 8, navy)
          return
        }
        c.moveTo(-20, my)
        c.quadraticCurveTo(0, my + 6, 20, my - 1)
        c.bezierCurveTo(14, my + 22, -14, my + 22, -20, my)
        fill('#381334')
        oval(1, my + 11, 10, 4, '#ff648a')
        box(-8, my + 1, 16, 5, 2, white)
        for (const d of [-1, 1]) oval(48 * d, 18, 8, 4, '#ff7e9e99')
      },
    )
  })
}
export const skinColors = [
  '#24ebff',
  '#ff9820',
  '#99d8ff',
  '#ff48e4',
  '#aeff3a',
  '#ff3d44',
  '#b67cff',
]
export function disc(x, y, s, skin = 0, t = 0, a = -0.2) {
  const col = skinColors[skin]
  at(x, y, s, a, () => {
    aura(0, 0, 95, col + '88')
    c.scale(1, 0.5)
    oval(0, 12, 76, 73, navy, col, 6)
    oval(0, 8, 78, 75, null, '#f2ffff', 2)
    oval(0, 0, 75, 73, lin(-70, 140, white, col, '#1e205b', col), white, 3)
    c.rotate(t * 3)
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8)
      poly([44, -15, 68, -22, 68, 22, 44, 16], i % 2 ? col : '#111743', col, 2)
    }
    oval(0, 0, 43, 43, '#251443', '#fff', 3)
    oval(0, 0, 34, 34, skin ? col : '#ffae22')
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
    oval(
      0,
      24,
      410,
      73,
      lin(-20, 125, '#634db3', '#151545', '#070925'),
      color,
      3,
    )
    oval(
      0,
      0,
      410,
      71,
      lin(-76, 145, '#252859', '#7174ca', '#171949'),
      '#a39fff',
      5,
    )
    oval(0, 0, 360, 55, '#2c3270', color, 5)
    oval(0, 0, 189, 30, '#3f4894', color, 2)
    for (let j = 0; j < 18; j++) {
      const a = (j * tau) / 18
      stroke(
        Math.cos(a) * 198,
        Math.sin(a) * 33,
        Math.cos(a) * 351,
        Math.sin(a) * 51,
        '#a2a6fe45',
        2,
      )
      stroke(
        Math.cos(a) * 368,
        Math.sin(a) * 57,
        Math.cos(a) * 406,
        Math.sin(a) * 70,
        '#141950',
        4,
      )
    }
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6 + performance.now() / 1400
      c.beginPath()
      c.ellipse(0, 0, 319, 46, 0, a, a + 0.5)
      fill(null, color, 4)
    }
    for (let i = -3; i <= 3; i++)
      box(i * 102 - 26, 79 - i * i * 2.5, 52, 7, 4, i % 2 ? color : '#ffb02e')
  })
}
export function logo(x, y, s) {
  at(x, y, s, -0.045, () => {
    oval(0, 12, 237, 55, null, '#22e4ff', 4)
    for (const [str, cy, size, a, b, d] of [
      ['SPACE', -39, 91, '#aeffff', '#00bef9', '#11378b'],
      ['HAVOC', 38, 106, '#ffb3f2', '#ff16ae', '#680584'],
    ]) {
      at(0, cy, 1, 0, () => {
        c.transform(1, 0, -0.19, 1, 0, 0)
        text(str, 0, 10, size, d, navy, 22)
        text(str, 0, 6, size, d, d, 10)
        text(str, 0, -2, size, lin(-45, 76, a, b, b), a, 3)
      })
    }
    disc(218, -51, 0.56, 1, 1, -0.49)
    alien(1, -177, -46, 0.41, 0, 0, true)
    star(199, 65, 11, '#ffbd31')
    star(-137, -89, 9, white)
  })
}

// Bake the unchanging deck once per arena. Moving hazards and characters
// remain independent so the camera can track without repainting every tile.
const decks = []
const neon = ['#26deff', '#ffac46', '#e27aff', '#58ffaf']
function bake(arena) {
  const deck = document.createElement('canvas')
  deck.width = 1280
  deck.height = 880
  const main = c
  c = deck.getContext('2d')
  c.translate(640, 420)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const accent = neon[arena]
  const [base, shade] = [
    ['#344884', '#15234e'],
    ['#864b48', '#3c233e'],
    ['#4b347a', '#201942'],
    ['#205572', '#0d253f'],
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
  for (let i = -5; i <= 5; i++)
    for (let j = -3; j <= 3; j++) {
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
  aura(0, 0, 425, accent + '20')
  oval(0, 0, 139, 139, shade + '55', accent + '45', 3)
  c.setLineDash([24, 9])
  oval(0, 0, 126, 126, null, accent + '47', 7)
  c.setLineDash([])
  // The deck is a scaled texture, colliders stay in simulation units.
  c.scale(1 / arenaScale, 1 / arenaScale)
  for (const b of cover[arena]) {
    oval(b.x, b.y + 11, b.r + 10, b.r + 8, '#07091d88')
    oval(b.x, b.y, b.r + 7, b.r + 7, navy, accent + '77', 3)
  }
  c.restore()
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
    for (let i = 1; i < 5; i++)
      box(s * i * 120 - 37, 409, 74, 9, 4, i % 2 ? '#ffae30' : accent)
  }
  c = main
  decks[arena] = deck
  return deck
}
function bumper(arena, b, t) {
  const col = neon[arena]
  at(b.x, b.y, b.r / 42, 0, () => {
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
      hex(4, 44, '#121737', navy, 4)
      hex(-3, 44, '#212852', col, 3)
      hex(-12, 44, lin(-55, 90, '#b6cafa', '#404782', '#242a55'), '#8396d6', 2)
      hex(-12, 33, '#232750', '#0c1231', 3)
      hex(-12, 26, '#39427b', col, 2)
      aura(0, -13, 36, col + '6a')
      for (const x of [-10, 0, 10]) stroke(x - 4, -6, x + 4, -18, col, 4)
    }
  })
}
export function floor(arena, t) {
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
  c.restore()
  for (const b of cover[arena]) bumper(arena, b, t)
}
const goldColor = '#ffbe29'

export function hangar(t, id, skin, motion) {
  // Stage the chosen fighter in the middle, flanked by two different rivals.
  const left = id === 0 ? 1 : 0,
    right = id === 2 ? 3 : 2
  const bob = Math.sin(t * 2.3) * 6
  for (const [x, i] of [
    [287, left],
    [640, id],
    [993, right],
  ]) {
    aura(x, 314, 197, colors[i] + '4f')
    poly(
      [x - 70, 470, x - 158, 155, x + 158, 155, x + 70, 470],
      lin(155, 310, colors[i] + '00', colors[i] + '25'),
    )
  }
  podium(640, 447, 1.37)
  for (const [x, y, r] of [
    [287, 446, 106],
    [993, 446, 106],
    [640, 466, 112],
  ]) {
    oval(x, y, r, 17, '#0907298a')
  }
  at(292, 323 + bob, 1, -0.1, () => {
    c.scale(-1, 1)
    alien(left, 0, 0, 1.16, 0.69, t, false, { look: 5, cast: 0.56 })
  })
  at(988, 323 - bob, 1, 0.1, () =>
    alien(right, 0, 0, 1.16, 0.7, t + 1, false, { look: 5, cast: 0.56 }),
  )
  for (const dir of [-1, 1]) {
    const x = 640 + dir * 490,
      y = 321 - bob * dir
    const color = dir < 0 ? '#36edff' : '#ff69ee'
    at(x, y, 1, -dir * 0.29, () => {
      c.scale(dir, 1)
      for (const w of [18, 6, 2]) {
        c.beginPath()
        c.moveTo(31, 2)
        c.quadraticCurveTo(160, -5, 100, -106)
        fill(null, w === 2 ? white : color + (w === 18 ? '46' : 'aa'), w)
      }
      disc(0, 0, 0.99, dir < 0 ? 0 : 3, t, 0)
    })
  }
  alien(id, 640, 337 + Math.sin(t * 2) * 3, 1.29, 0.27, t, false, {
    look: 3 * Math.sin(t * 0.89),
    cast: 0.52,
  })
  disc(766, 377 + bob, 0.74, skin, t, -0.19)
  if (motion)
    for (let j = 0; j < 14; j++) {
      const d = (t * 0.55 + j * 0.37) % 1
      c.globalAlpha = Math.sin(d * Math.PI)
      star(
        173 + ((j * 251) % 901),
        462 - 219 * d,
        3 + (j % 5),
        j % 2 ? '#ffdb60' : white,
      )
    }
  c.globalAlpha = 1
  logo(640, 102, 0.9)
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
    shake: 0,
    boost: 0,
    runners: [0, 1, 2, 3].map(() => ({
      run: 0,
      cast: 0,
      samples: [],
      after: [],
      score: 0,
    })),
  }
}
export function aimAngle(view, player, x, y) {
  return Math.atan2(
    (y - view.sy) / (view.zoom * 0.87) + view.y - player.y,
    (x - view.sx) / view.zoom + view.x - player.x,
  )
}
function sparkles(view, t, who) {
  for (const e of view.particles) {
    const age = t - e.birth,
      life = age / e.duration
    if (life > 1) continue
    const hit = e.type === 'hit',
      r = (hit ? 90 : 50) * Math.sqrt(life)
    c.globalAlpha = 1 - life
    oval(e.x, e.y - 19, r, r * 0.79, null, e.color, 6 * (1 - life) + 0.1)
    for (let j = 0; j < (hit ? 17 : 8); j++) {
      const angle = j * 2.39 + e.id,
        rad = r * (0.66 + 0.22 * (j % 4))
      star(
        e.x + rad * Math.cos(angle),
        e.y - 20 + Math.sin(angle) * rad * 0.84 + life * life * 22,
        (1 - life) * 12 + 1,
        j % 2 ? e.color : white,
      )
    }
    if (
      (hit && (e.by === who || e.who === who)) ||
      (e.type === 'power' && e.who === who)
    ) {
      c.globalAlpha = Math.min(1, 3 * (1 - life))
      text(
        hit ? (e.by === who ? 'KO!' : 'OUT') : 'BOOST',
        e.x,
        e.y - 67 - life * 64,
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
  c.rect(-900, -560, 1800, 1120)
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
export function battlefield(g, me, t, elapsed, view, motion, play, focus = me) {
  const hero = g.ps[focus] || g.ps[me]
  const factor = 1 - Math.exp(-elapsed * 8)
  const approach = clamp((g.t + 1.65) / 1.25, 0, 1)
  const blend = motion ? approach * approach * (3 - 2 * approach) : 1
  view.zoom = 0.55 + blend * (g.ps[me].alive ? 0.5 : 0.36)
  const pan = motion ? factor : 1
  view.x += (hero.x * 0.71 * blend - view.x) * pan
  view.y += (hero.y * 0.74 * blend - view.y) * pan
  view.particles = view.particles.filter((e) => t - e.birth < e.duration)
  for (const e of g.events) {
    if (e.id <= view.seq) continue
    view.seq = e.id
    const col = colors[g.ps[e.by < 0 ? e.who : e.by].alien]
    if (e.type === 'throw') view.runners[e.who].cast = 1
    if (e.type === 'hit') {
      if (e.by >= 0) view.runners[e.by].score = 1
      if (e.who === me || e.by === me) view.shake = e.by === me ? 4 : 7
    }
    if (e.type === 'dash') view.runners[e.who].after = []
    if (e.who === me || e.by === me) play(e.type, e.by === me)
    if (motion || ['hit', 'power'].includes(e.type))
      view.particles.push({
        ...e,
        birth: t,
        color: e.type === 'power' ? '#baff24' : col,
        duration: e.type === 'hit' ? 0.7 : e.type === 'power' ? 0.6 : 0.26,
      })
  }
  view.shake = Math.max(0, view.shake - elapsed * 28)
  view.sx = 640 + (motion ? Math.sin(t * 137) * view.shake : 0)
  view.sy = 395 + (motion ? Math.cos(t * 104) * view.shake : 0)
  at(view.sx, view.sy, view.zoom, 0, () => {
    c.scale(1, 0.87)
    c.translate(-view.x, -view.y)
    floor(g.arena, Math.max(0, g.t))
    ring(g, t)
    if (g.pickup) {
      const { x, y } = g.pickup
      oval(x, y + 6, 39, 15, '#baff353e', '#baff35', 2)
      at(
        x,
        y - 21 + 6 * Math.sin(t * 4),
        1,
        0.22 + 0.1 * Math.sin(t * 3),
        () => {
          aura(0, 0, 68, '#baff33bb')
          box(
            -16,
            -25,
            32,
            50,
            10,
            lin(-24, 48, '#e1ffa7', '#50c146', '#115064'),
            '#eeffee',
            2,
          )
          for (const d of [-1, 1])
            box(-16, d * 22 - 5, 32, 10, 3, goldColor, white, 2)
          poly(
            [2, -15, -10, 3, 0, 3, -4, 16, 10, -3, 2, -3, 7, -15],
            '#edff65',
            '#417024',
            1,
          )
        },
      )
    }
    for (const i of [0, 1, 2, 3].sort((a, b) => g.ps[a].y - g.ps[b].y)) {
      const p = g.ps[i],
        r = view.runners[i],
        col = colors[p.alien]
      if (!p.alive) continue
      const travel = Math.hypot((r.x ?? p.x) - p.x, (r.y ?? p.y) - p.y)
      r.x = p.x
      r.y = p.y
      r.run +=
        ((travel > 0.4 && travel < 110 ? 1 : 0) - r.run) *
        Math.min(1, elapsed * 14)
      r.cast = Math.max(0, r.cast - elapsed * 3.6)
      r.score = Math.max(0, r.score - elapsed * 1.8)
      r.after = r.after.filter((a) => t - a.t < 0.21)
      for (const ghost of r.after) {
        c.globalAlpha = 0.32 * (1 - (t - ghost.t) / 0.21)
        oval(ghost.x, ghost.y - 31, 32, 43, col, white, 2)
      }
      c.globalAlpha = 1
      if (p.boost && motion) r.after.push({ x: p.x, y: p.y, t })
      oval(p.x, p.y + 4, 39, 17, '#06092187', col, i === me ? 4 : 2)
      if (p.power || p.boost)
        aura(p.x, p.y - 30, 76, p.power ? '#baff3487' : col + '88')
      const bounce = r.run * 7 * Math.abs(Math.sin(t * 15))
      at(
        p.x,
        p.y - 42 - bounce,
        1,
        p.stun
          ? Math.sin(t * 55) * 0.18
          : p.boost
            ? p.dx * 0.47
            : r.run * p.dx * 0.09,
        () => {
          c.scale(p.dx < 0 ? -1 : 1, 1.14)
          alien(p.alien, 0, 0, 0.415, 0.18, t, false, {
            cast: r.cast,
            run: r.run,
            look: 5,
            stun: p.stun,
          })
        },
      )
      if (p.shield) {
        const glow = grad(
          c.createRadialGradient(p.x, p.y - 35, 16, p.x, p.y - 35, 55),
          [col + '00', col + '27', col + '88'],
        )
        oval(p.x, p.y - 37, 51, 58, glow, '#e6ffff', 2.3)
      }
      if (p.emote > 0)
        text(['♥', '★', '!'][p.emoji], p.x + 44, p.y - 78, 37, goldColor)
      if (p.stun)
        for (let k = 0; k < 3; k++)
          star(
            p.x + 32 * Math.sin(t * 8 + k * 2.09),
            p.y - 96 + Math.cos(t * 8 + k * 2.09) * 10,
            10,
            goldColor,
          )
      if (i === focus) {
        const y = p.y - 115 + Math.sin(t * 5) * 3
        poly([p.x - 10, y, p.x + 10, y, p.x, y + 11], col, white, 2)
        if (g.t < 1 && i === me) text('YOU', p.x, y - 16, 21, white)
      } else if (g.t < 1) {
        text(p.name, p.x, p.y - 112, 18, col)
      }
    }
    g.ps.forEach((p, i) => {
      const a = view.runners[i].samples,
        d = p.disc,
        col = p.skin ? skinColors[p.skin] : colors[p.alien]
      if (!d) {
        a.length = 0
        return
      }
      if (a.length && d.age < a.at(-1).age) a.length = 0
      if (!a.length || a.at(-1).x !== d.x || a.at(-1).y !== d.y)
        a.push({ ...d, time: t })
      while (a.length && a[0].time < t - 0.24) a.shift()
      for (let j = 1; j < a.length; j++) {
        const k = j / a.length
        for (const [w, f] of [
          [26, col + '46'],
          [11, col],
          [3, white],
        ])
          stroke(a[j - 1].x, a[j - 1].y, a[j].x, a[j].y, f, w * k)
      }
      aura(d.x, d.y, 52, col + '80')
      disc(d.x, d.y, 0.35, p.skin, t * 3, Math.sin(t * 9) * 0.28)
    })
    sparkles(view, t, me)
  })
  // Keep direction cues clear of the lower touch controls and the score bar.
  for (const [i, p] of g.ps.entries()) {
    if (i === focus || !p.alive) continue
    const px = (p.x - view.x) * view.zoom + view.sx
    const py = (p.y - view.y) * view.zoom * 0.87 + view.sy - 48
    const top =
      px < 220 ? 151 : px > 1140 ? 231 : px > 360 && px < 930 ? 131 : 29
    const bottom = px < 235 || px > 935 ? 482 : 689
    if (px > 23 && px < 1257 && py > top - 16 && py < bottom + 16) continue
    const x = clamp(px, 35, 1245),
      y = clamp(py, top, bottom)
    at(x, y, 0.92, Math.atan2(py - y, px - x), () => {
      oval(0, 0, 17, 17, '#0a1039de', colors[p.alien], 2)
      poly([23, 0, 10, -8, 10, 8], colors[p.alien], navy, 1)
    })
    alien(p.alien, x, y + 2, 0.164, 0, t, true)
  }
  // Fixed north-up radar. Pulsing white ring identifies the local player.
  box(21, 18, 176, 109, 20, '#081334df', '#85b9ff', 2)
  at(109, 72, 1, 0, () => {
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
    if (g.pickup) star(g.pickup.x * sx, g.pickup.y * sy, 7, '#c1ff43')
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
}
