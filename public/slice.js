import { bounds, colors } from './game.js'
import { accents, actor, tilt } from './rig.js'

// A disc cuts an alien in two along its flight path. A sideways throw takes
// the top off and the legs panic without it. A throw up or down the screen
// splits the alien like a log. The goo has the color of the alien.
const size = 0.464
const beat = 0.1, // The body holds together for a moment before it opens.
  melting = 2.5,
  gone = 3.1
// How long the camera and the round banner wait for the scene.
export const sceneTime = 1.35
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (k) => k * k * (3 - 2 * k)
const between = (a, b) => a + Math.random() * (b - a)
function mix(a, b, k) {
  const at = (hex, i) => parseInt(hex.slice(i, i + 2), 16)
  const parts = [1, 3, 5].map((i) =>
    Math.round(at(a, i) + (at(b, i) - at(a, i)) * k),
  )
  return '#' + parts.map((v) => v.toString(16).padStart(2, '0')).join('')
}
function oval(c, x, y, a, b, fill, turn = 0) {
  c.beginPath()
  c.ellipse(x, y, Math.max(0, a), Math.max(0, b), turn, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
}

export function slice({ id, x, y, angle, yaw = 0, calm = false }) {
  const way = Math.cos(angle) < 0 ? -1 : 1
  let line = Math.atan2(Math.sin(angle) * tilt, Math.cos(angle))
  if (line > Math.PI / 2) line -= Math.PI
  if (line < -Math.PI / 2) line += Math.PI
  const log = Math.abs(line) > 0.95
  const push = { x: Math.cos(angle), y: Math.sin(angle) }
  const w = {
    id,
    x,
    y,
    yaw,
    calm,
    line,
    log,
    age: 0,
    leak: 0,
    drops: [],
    pools: [],
    goo: accents[id],
    pale: mix(colors[id], '#ffffff', 0.55),
    dark: mix(accents[id], '#12072b', 0.5),
  }
  const half = (side, cx, cy, tall, wide, more) => ({
    side,
    cx,
    cy,
    tall,
    wide,
    x,
    y,
    h: 56 * tilt - cy * size,
    rot: 0,
    down: false,
    ...more,
  })
  // The upper side of a cut that leans is also the right or the left side.
  const right = line < 0 ? -1 : 1
  w.halves = log
    ? [-1, 1].map((side) => {
        const d = -side * right
        return half(side, 30 * d, 12, 42, 15, {
          vx: d * 124 + push.x * 40,
          vy: push.y * 60,
          vh: 265,
          spin: d * 1.5,
          rest: d * 1.36,
        })
      })
    : [
        half(1, 0, 38, 25, 17, {
          legs: true,
          vx: -way * 92,
          vy: -push.y * 40,
          vh: 0,
          spin: 0,
          rest: -way * 1.42,
        }),
        half(-1, 0, -38, 15, 27, {
          vx: push.x * 165,
          vy: push.y * 120,
          vh: 425,
          spin: way * 8.6,
          rest: way * 0.3,
        }),
      ]
  // Without effects, show the result of the cut instead of the action.
  if (calm) {
    for (let i = 0; i < 90; i++) advance(w, 1 / 60)
    w.age = 1
    for (const p of w.pools) p.born = 0
  }
  return w
}

function splash(w, x, y, h, n, power) {
  for (let i = 0; i < n && w.drops.length < 70; i++) {
    const a = between(0, Math.PI * 2),
      v = between(20, 150) * power
    w.drops.push({
      x,
      y,
      h,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      vh: between(120, 420) * power,
      r: between(2.5, 7.5),
    })
  }
}
function pool(w, x, y, r) {
  if (w.pools.length < 60) w.pools.push({ x, y, r, born: w.age })
}
function advance(w, dt) {
  const before = w.age
  w.age += dt
  if (w.age < beat || w.age > gone + 0.5) return
  if (before < beat && !w.calm) splash(w, w.x, w.y, 48, 34, 1)
  for (const p of w.halves) {
    if (p.legs && w.age < 0.92) {
      // Run on in a panic while the cut keeps squirting.
      p.x += p.vx * dt
      p.y += p.vy * dt + Math.sin(w.age * 13) * 46 * dt
      p.rot = Math.sin(w.age * 21) * 0.13
      w.leak += dt
      if (w.leak > 0.045 && !w.calm) {
        w.leak = 0
        splash(w, p.x, p.y, p.h + 18, 1, 0.75)
      }
    } else {
      p.vh -= 1150 * dt
      p.h += p.vh * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += p.down ? 0 : p.spin * dt
      if (p.down || p.legs) {
        const turn = Math.PI * 2,
          goal = p.rest + turn * Math.round((p.rot - p.rest) / turn)
        p.rot += (goal - p.rot) * Math.min(1, dt * (p.legs ? 13 : 9))
      }
    }
    p.x = clamp(p.x, -bounds.x, bounds.x)
    p.y = clamp(p.y, -bounds.y, bounds.y)
    const floor =
      Math.abs(Math.cos(p.rot)) * p.tall + Math.abs(Math.sin(p.rot)) * p.wide
    if (p.h > floor) continue
    p.h = floor
    if (p.legs && w.age < 0.92) continue
    if (!p.down) {
      p.down = true
      pool(w, p.x, p.y + 4, p.legs ? 27 : 35)
      if (!w.calm) splash(w, p.x, p.y, 8, 5, 0.55)
    } else if (p.vh < -90) pool(w, p.x, p.y + 4, 19)
    p.vh = p.vh < -150 ? p.vh * -0.36 : 0
    p.vx *= 0.8
    p.vy *= 0.8
  }
  w.drops = w.drops.filter((d) => {
    d.vh -= 1050 * dt
    d.x += d.vx * dt
    d.y += d.vy * dt
    d.h += d.vh * dt
    if (d.h > 0) return true
    pool(w, d.x, d.y, d.r * 1.7)
    return false
  })
}
// Small fixed steps keep the bounce the same at every frame rate.
export function play(w, elapsed) {
  const steps = Math.ceil(elapsed * 60)
  for (let i = 0; i < steps; i++) advance(w, elapsed / steps)
}

// Goo on the floor stays for the round, but fades so that it cannot be
// mistaken for a hazard or a pickup.
export function drawPools(c, w) {
  if (!w.pools.length) return
  c.save()
  c.globalAlpha = 0.94 - 0.54 * clamp((w.age - gone) / 1.5, 0, 1)
  for (const [grow, y, col] of [
    [2.6, 2, w.dark],
    [0, 0, w.goo],
  ]) {
    c.beginPath()
    for (const p of w.pools) {
      const r = p.r * (0.35 + 0.65 * Math.min(1, (w.age - p.born) * 5)) + grow
      c.moveTo(p.x + r, p.y + y)
      c.ellipse(p.x, p.y + y, r, r * 0.86, 0, 0, Math.PI * 2)
    }
    c.fillStyle = col
    c.fill()
  }
  for (const p of w.pools)
    if (p.r > 9) {
      oval(c, p.x - p.r * 0.3, p.y - p.r * 0.34, p.r * 0.36, p.r * 0.13, w.pale)
    }
  c.restore()
}

// The line meets the round head and body. Each crossing shows the inside.
const middle = -3
function crossing(line, y, a, b) {
  const co = Math.cos(line),
    si = Math.sin(line),
    gap = middle - y
  const A = (co / a) ** 2 + (si / b) ** 2,
    B = (gap * si) / b ** 2,
    D = B * B - A * ((gap / b) ** 2 - 1)
  if (D <= 0) return
  return { s: -B / A, half: Math.sqrt(D) / A }
}
function inside(c, w) {
  c.save()
  c.translate(0, middle)
  c.rotate(w.line)
  for (const [y, a, b] of [
    [28, 37, 31],
    [-25, w.id === 1 ? 63 : 67, w.id === 1 ? 54 : 53],
  ]) {
    const x = crossing(w.line, y, a, b)
    if (!x) continue
    const { s, half } = x,
      deep = half * (w.log ? 0.24 : 0.31)
    oval(c, s, 0, half + 1, deep + 3, w.dark)
    oval(c, s, -1, half - 3, deep, colors[w.id])
    oval(c, s, 0, half - 9, deep - 4, w.goo)
    oval(c, s, 1, half * 0.5, deep * 0.48, w.pale)
    oval(c, s, 1, half * 0.22, deep * 0.24, w.dark)
    oval(c, s - half * 0.62, -deep * 0.34, half * 0.13, 2.4, '#ffffffd0')
  }
  c.restore()
}
function drawHalf(c, w, p, t) {
  const melt = ease(clamp((w.age - melting) / (gone - melting), 0, 1))
  if (melt === 1) return
  const running = p.legs && w.age > beat && w.age < 0.92
  c.save()
  oval(c, p.x + 5, p.y + 6, 33 - p.h * 0.06, 15 - p.h * 0.03, '#03051b80')
  c.translate(p.x, p.y)
  c.scale(1 + melt * 0.4, (1 - melt) / tilt)
  c.translate(0, -p.h)
  c.rotate(p.rot)
  c.scale(size, size)
  c.translate(-p.cx, -p.cy)
  c.save()
  c.save()
  c.translate(0, middle)
  c.rotate(w.line)
  c.beginPath()
  c.rect(-400, p.side < 0 ? -400 : 0, 800, 400)
  c.restore()
  c.clip()
  actor(c, w.id, 0, 0, 1, running ? 0.9 : 0.18, t, false, {
    run: running ? 1 : 0,
    yaw: w.yaw,
    pitch: 0.095,
    shock: true,
    stun: w.age > 1.15,
  })
  c.restore()
  if (w.age > beat) inside(c, w)
  c.restore()
}
function ghost(c, w, t) {
  const k = (w.age - 0.95) / 1.9
  if (w.calm || k <= 0 || k >= 1) return
  const p = w.halves.at(-1)
  c.save()
  c.translate(p.x + Math.sin(t * 3.4) * 9, p.y)
  c.scale(1, 1 / tilt)
  c.translate(0, -34 - k * 78)
  c.globalAlpha = Math.min(1, k * 6, (1 - k) * 3) * 0.88
  c.scale(0.9, 0.9)
  c.beginPath()
  c.moveTo(-19, 18)
  c.bezierCurveTo(-23, -34, 23, -34, 19, 18)
  for (const x of [9.5, 0, -9.5, -19])
    c.quadraticCurveTo(x + 5, 10 + Math.sin(t * 9 + x) * 3, x, 18)
  c.fillStyle = w.pale
  c.fill()
  c.lineWidth = 2.5
  c.strokeStyle = '#ffffff'
  c.stroke()
  const eyes = w.id === 1 ? [0] : w.id === 3 ? [-10, 0, 10] : [-7, 7]
  for (const x of eyes) oval(c, x, -5, 3.2, 4.6, '#1a1040')
  oval(c, 0, 6, 3.6, 2.6, '#1a1040')
  c.beginPath()
  c.ellipse(0, -31, 13, 4.2, 0, 0, Math.PI * 2)
  c.lineWidth = 3.4
  c.strokeStyle = '#ffd84a'
  c.stroke()
  c.restore()
}
export function drawSlice(c, w, t) {
  if (w.age > gone) return
  for (const p of w.halves) drawHalf(c, w, p, t)
  for (const d of w.drops) {
    // Fast drops stretch along their path.
    const y = d.y - d.h / tilt,
      fall = d.vy * tilt - d.vh,
      long = d.r * (1.1 + Math.hypot(d.vx, fall) * 0.0032),
      turn = Math.atan2(fall / tilt, d.vx),
      thin = d.r * 0.86
    oval(c, d.x, y, long + 1.6, thin + 1.6, w.dark, turn)
    oval(c, d.x, y, long, thin, w.goo, turn)
    oval(c, d.x - thin * 0.2, y - thin * 0.35, thin * 0.42, thin * 0.3, w.pale)
  }
  ghost(c, w, t)
  const flash = w.age / 0.24
  if (w.calm || flash > 1) return
  // The path of the disc through the body.
  c.save()
  c.translate(w.x, w.y)
  c.scale(1, 1 / tilt)
  c.translate(0, -56 * tilt + middle * size)
  c.rotate(w.line)
  const reach = 74 + 96 * Math.sqrt(flash),
    thick = 1 - flash
  for (const [wide, col] of [
    [15, w.goo + '99'],
    [9, w.pale],
    [4.5, '#ffffff'],
  ])
    oval(c, 0, 0, reach, wide * thick, col)
  c.restore()
}
