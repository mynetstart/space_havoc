import { colors, hazard } from './game.js'
const canvas = document.querySelector('#art')
export const c = canvas.getContext('2d')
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
export function alien(id, x, y, scale, pose = 0, t = 0, face = false) {
  at(x, y, scale, 0, () => {
    const col = colors[id],
      low = dark[id],
      hi = light[id]
    const body = lin(-58, 112, hi, col, col, low)
    const shell = lin(-5, 85, white, '#c9d3ff', '#7273bb')
    const limb = (x, y, u, v, w) => {
      stroke(x, y, u, v, '#080b30', w + 5)
      stroke(x, y, u, v, '#283882', w)
      stroke(x - 3, y - 3, u - 3, v - 3, '#485ba8', w * 0.36)
    }
    if (!face) {
      for (const dir of [-1, 1]) {
        const xx = dir * (32 + pose * 12),
          yy = 88 + Math.sin(t * 10) * pose * dir * 10
        limb(dir * 16, 52, xx, yy, 22)
        at(xx, yy, 1, 0.2 * dir, () => {
          box(-23, -11, 46, 29, 11, '#141644')
          box(-22, -15, 44, 26, 11, lin(-13, 22, white, '#8d9de0'))
          box(-9, -13, 18, 8, 4, col)
        })
        const v = 45 - pose * 70 + pose * Math.sin(t * 4 + dir) * 6
        limb(dir * 27, 18, dir * 58, v, 18)
        oval(dir * 33, 16, 15, 14, dir > 0 ? '#ffac27' : white)
        oval(dir * 56, v, 15, 15, shell)
        oval(dir * 64, v - 3 * pose, 15, 15, col, low, 2)
        oval(dir * 55, v - 8, 7, 7, col)
      }
      box(-30, 6, 60, 59, 20, '#19225e')
      poly([-37, 6, 37, 6, 28, 41, 0, 53, -28, 41], shell, navy, 2)
      oval(0, 34, 15, 15, '#344584', white, 3)
      oval(0, 34, 10, 10, col)
      oval(-2, 31, 5, 4, white)
    }
    at(0, face ? 0 : -27, 1, pose * 0.075 * Math.sin(t * 3), () => {
      if (id === 1 || id === 4) {
        stroke(0, -36, -12, -76, col, 8)
        oval(-13, -79, 13, 13, lin(-92, 26, hi, col, low))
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
        -68, 1, -63, -22, -41, -45, -16, -53, 16, -53, 41, -45, 63, -22, 68, 1,
        61, 23, 42, 40, 18, 47, -18, 47, -42, 40, -61, 23,
      ]
      poly(shape, body, hi, 2)
      poly([-68, 1, -41, -45, -50, 12, -42, 40, -61, 23], '#11287322')
      poly([63, -22, 68, 1, 42, 40, 49, 7], '#33106526')
      poly([-41, -45, -16, -53, 16, -53, -7, -38], '#ffffff38')
      const eyes = id === 1 ? [0] : id === 3 ? [-36, 0, 36] : [-26, 26]
      for (const ex of eyes) {
        const k = id === 1 ? 1.4 : id === 3 ? 0.74 : 1
        at(ex, -7 - (id === 3 && !ex ? 7 : 0), k, ex * 0.004, () => {
          oval(0, 0, 21, 24, white, navy, 3)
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
      c.moveTo(-20, my)
      c.quadraticCurveTo(0, my + 6, 20, my - 1)
      c.bezierCurveTo(14, my + 22, -14, my + 22, -20, my)
      fill('#381334')
      oval(1, my + 11, 10, 4, '#ff648a')
      box(-8, my + 1, 16, 5, 2, white)
      for (const d of [-1, 1]) oval(48 * d, 18, 8, 4, '#ff7e9e99')
    })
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
    oval(0, 10, 75, 73, navy, col, 6)
    oval(0, 0, 75, 73, lin(-70, 140, white, col, '#1e205b', col), white, 3)
    c.rotate(t * 3)
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8)
      poly([44, -15, 68, -22, 68, 22, 44, 16], i % 2 ? col : '#111743', col, 2)
    }
    oval(0, 0, 43, 43, '#251443', '#fff', 3)
    oval(0, 0, 34, 34, skin ? col : '#ffae22')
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
export function floor(arena, t) {
  const col = ['#32dbff', '#ff9b3a', '#f455ff', '#96ff70'][arena]
  box(
    -409,
    -261,
    818,
    552,
    42,
    lin(-268, 560, '#818cc9', '#1f2757', '#121733'),
    col,
    4,
  )
  box(
    -388,
    -240,
    776,
    480,
    23,
    ['#414d84', '#764654', '#48346f', '#2e5769'][arena],
    navy,
    4,
  )
  c.save()
  c.clip()
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 3; j++) {
      box(
        i * 96 - 47,
        j * 96 - 47,
        94,
        94,
        5,
        lin(j * 96 - 46, 93, '#c8ceff22', '#18153722'),
        '#15143255',
        2,
      )
      for (const a of [-1, 1])
        oval(i * 96 + a * 39, j * 96 - 39, 2, 2, '#0d143e99')
    }
  oval(0, 0, 119, 119, '#20205033', '#fff3', 4)
  const h = hazard(arena, t)
  if (arena === 0) {
    at(0, 0, 1, h.angle, () => {
      stroke(
        -520,
        0,
        520,
        0,
        h.active ? '#ff205c77' : '#ffd37744',
        h.active ? 21 : 4,
      )
      if (h.active) {
        stroke(-520, 0, 520, 0, '#ff224c', 10)
        stroke(-520, 0, 520, 0, '#fff', 3)
      }
      oval(0, 0, 33, 33, navy, col, 4)
      oval(0, 0, 19, 19, col)
    })
  } else if (arena === 2) {
    at(0, 0, 1, t, () => {
      aura(0, 0, 160, '#ff11ff')
      for (let i = 0; i < 7; i++) {
        c.rotate(tau / 7)
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(-120, 15, -80, 100, 16, 112)
        fill(null, i % 2 ? '#f74efa' : '#bd8aff', 6)
      }
      oval(0, 0, 57, 57, '#090322', '#ffbaef', 4)
    })
  } else {
    oval(h.x, h.y, h.r, h.r, h.active ? col + '66' : col + '1a', col, 5)
    oval(
      h.x,
      h.y,
      h.r * (0.7 + 0.2 * Math.sin(t * 7)),
      h.r * (0.7 + 0.2 * Math.sin(t * 7)),
      null,
      col,
      3,
    )
    if (arena === 1) {
      const y = h.y - 165 * Math.max(0, 3.25 - (t % 4))
      poly([h.x - 16, y, h.x + 70, y - 98, h.x + 17, y], '#ffad3d')
      oval(h.x, y, 28, 28, '#863831', col, 6)
      if (h.active) star(h.x, h.y, 94, '#ffe585')
    } else {
      poly(
        [h.x - 60, h.y, h.x - 20, h.y - 90, h.x + 20, h.y - 90, h.x + 60, h.y],
        col + '55',
      )
      oval(h.x, h.y - 100, 28, 28, col)
      oval(h.x, h.y - 89, 60, 15, '#535fa1', col, 5)
    }
  }
  c.restore()
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i++)
      box(i * 101 - 34, side * 252 - 4, 68, 8, 4, col)
    for (let j = -2; j <= 2; j++)
      box(side * 398 - 4, j * 91 - 30, 8, 60, 4, col)
    for (const d of [-1, 1])
      for (let i = 0; i < 3; i++)
        box(side * (316 + i * 25) - 6, d * 254 - 12, 12, 24, 3, '#ffb020')
  }
}
export function battlefield(g, me, t, trails) {
  at(640, 391, 1.15, 0, () => {
    c.scale(1, 0.92)
    floor(g.arena, Math.max(0, g.t))
    if (g.pickup)
      at(g.pickup.x, g.pickup.y + 4 * Math.sin(t * 4), 1, 0.26, () => {
        aura(0, 0, 57, '#97ff27bb')
        box(-14, -25, 28, 50, 9, '#32986f', '#ffee81', 4)
        for (const d of [-1, 1]) box(-15, d * 21 - 4, 30, 8, 3, '#ffb728')
        text('ϟ', 0, 0, 30, '#ecff67', null)
      })
    for (const [i, p] of g.ps.entries()) {
      const col = colors[p.alien]
      oval(p.x, p.y + 8, 37, 14, '#070e3566', col, 3)
      if (p.power || p.boost) aura(p.x, p.y, 75, p.power ? '#aaff55bb' : col)
      at(p.x, p.y - 34, 1, 0, () => {
        c.scale(p.dx < 0 ? -1 : 1, 1.08)
        alien(p.alien, 0, Math.sin(t * 5 + i) * 2, 0.4, p.boost ? 1 : 0.26, t)
      })
      if (p.shield) oval(p.x, p.y - 32, 49, 51, col + '27', white, 2)
      if (i === me)
        poly(
          [p.x - 11, p.y - 95, p.x + 11, p.y - 95, p.x, p.y - 82],
          col,
          white,
          2,
        )
      if (p.stun) text('✦', p.x, p.y - 77, 25, '#ffcb11')
      if (p.emote > 0)
        text(['♥', '★', '!'][p.emoji], p.x + 38, p.y - 80, 34, '#ffdf58')
    }
    g.ps.forEach((p, i) => {
      const a = trails[i],
        d = p.disc
      if (!d) {
        a.length = 0
        return
      }
      if (!a.length || a.at(-1).x !== d.x || a.at(-1).y !== d.y)
        a.push({ ...d, time: t })
      while (a.length && a[0].time < t - 0.24) a.shift()
      for (let j = 1; j < a.length; j++) {
        stroke(
          a[j - 1].x,
          a[j - 1].y,
          a[j].x,
          a[j].y,
          skinColors[p.skin] + 'aa',
          (j / a.length) * 12,
        )
        stroke(
          a[j - 1].x,
          a[j - 1].y,
          a[j].x,
          a[j].y,
          white,
          (j / a.length) * 3,
        )
      }
      disc(d.x, d.y, 0.37, p.skin, t)
    })
  })
}
