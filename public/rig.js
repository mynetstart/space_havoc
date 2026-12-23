import {
  tail,
  fins,
  freckles,
  glint,
  horn,
  basalt,
  hood,
  halo,
} from './species.js'
import { colors } from './game.js'
import { layer, onWipe } from './layers.js'

// The camera looks down on the arena, so the floor is this much shorter.
export const tilt = 0.775
export const accents = [
  '#178cff',
  '#4ccc27',
  '#ed21a6',
  '#ff5123',
  '#7a36fc',
  '#fa3865',
  '#059a8b',
  '#ff8f18',
  '#a450ff',
]
// Matcaps bake a key, a cool edge light and bounced violet light into
// reusable spheres. All the articulated parts share the same small cache.
const materials = new Map()
onWipe(() => materials.clear())
const suit = '#f5fbff',
  rubber = '#373676',
  glass = '#191644'
function surface(hex) {
  if (materials.has(hex)) return materials.get(hex)
  const size = hex === suit || hex === rubber || hex === glass ? 144 : 288
  const sphere = layer(size, size)
  const c = sphere.getContext('2d'),
    rgba = c.createImageData(size, size)
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) * 2) / size - 1,
        y = ((j + 0.5) * 2) / size - 1,
        d = x * x + y * y
      if (d > 1) continue
      const z = Math.sqrt(1 - d)
      const sun = Math.max(0, -0.46 * x - 0.71 * y + 0.53 * z)
      const hot = Math.max(0, -0.31 * x - 0.54 * y + 0.782 * z)
      const rim = Math.pow(1 - z, 2.7)
      const edge = Math.max(0, 0.78 * x - 0.6 * y - 0.25 * z + 0.18)
      const shade = 0.38 + 0.57 * sun + 0.12 * z - 0.12 * y
      const spec = Math.pow(hot, 33) * 0.28 + Math.pow(hot, 8) * 0.14
      const ice = (rim * 0.76 + Math.pow(edge, 4) * 0.48) * (0.9 - y * 0.38)
      const bounce = Math.max(0, y - 0.64) * 1.65,
        k = (j * size + i) * 4
      rgba.data[k] =
        rgb[0] * shade +
        16 * (1 - sun) +
        220 * (spec + 0.77 * ice) +
        85 * bounce
      rgba.data[k + 1] = rgb[1] * shade + 250 * (spec + ice) + 13 * bounce
      rgba.data[k + 2] =
        rgb[2] * (0.8 + 0.18 * sun) +
        (hex === suit ? 0 : 58) * (1 - sun) +
        260 * (spec + ice) +
        100 * bounce
      rgba.data[k + 3] = 255 * Math.min(1, (1 - d) * size * 0.25)
    }
  c.putImageData(rgba, 0, 0)
  materials.set(hex, sphere)
  return sphere
}
export function actor(c, id, x, y, size, pose, t, portrait, action) {
  const hue = colors[id],
    accent = accents[id]
  const { cast = 0, run = 0, look = 0, stun = 0, shock = false } = action
  const {
    dash = 0,
    lean = 0,
    receive = 0,
    reach = 0,
    toss = 0,
    dip = 0,
    calm = false,
    grip,
    phase = t * 15,
  } = action
  const step = Math.sin(phase) * run
  const idle = portrait || calm ? 0 : Math.sin(t * (id === 7 ? 2.35 : 2.9) + id)
  const cheer =
    portrait || calm ? 0 : pose * Math.max(0, Math.sin(2.4 * t + id)) ** 4
  const throwSide = action.side ?? 1
  const shot = cast * cast
  const recoil = Math.sin(Math.PI * receive) * receive
  const weight = id === 7 ? 0.72 : id === 6 ? 1.16 : 1
  const float =
    id === 8 && !shock ? (calm ? 7 : 14 + 6 * Math.sin(t * 2.55)) : 0
  const hop =
    (weight * run * (0.5 + 0.5 * Math.cos(phase * 2)) * 8 + cheer * 12) *
    (1 - dash)
  const bodyY = -hop - float + dash * 8 + recoil * 8 + idle * 1.8 + dip * 6
  const bodyX =
    lean * (8 + dash * 13) +
    step * 2.8 +
    shot * Math.cos(action.aim ?? 0) * 7 -
    toss * 14

  const facing = action.yaw ?? look * 0.044 + 0.15 * Math.sin(t * 1.7 + id)
  const yaw = portrait ? 0 : facing + (0.34 - facing) * toss
  const pitch = action.pitch || 0
  const co = Math.cos(yaw),
    si = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch)
  // Orthographic rig, z towards the camera.
  function project(x, y, z = 0) {
    const depth = z * co - x * si
    return [co * x + si * z, cp * y + sp * depth, depth * cp - y * sp]
  }
  function oval(x, y, a, b, f, r = 0) {
    c.beginPath()
    c.ellipse(x, y, a, b, r, 0, Math.PI * 2)
    c.fillStyle = f
    c.fill()
  }
  function ball(x, y, w, h, material, angle = 0) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.drawImage(surface(material), -w, -h, 2 * w, 2 * h)
    c.restore()
  }
  function place([x, y], w, h, mat, a = 0) {
    ball(x, y, w, h, mat, a)
  }
  function joint(a, b, r, mat) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    ball(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      r,
      Math.hypot(dx, dy) / 2 + r * 0.78,
      mat,
      -Math.atan2(dx, dy),
    )
  }
  const far = yaw < 0 ? -1 : 1
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.lineCap = 'round'
  // The root stays at the arena contact point. Lift only the airborne
  // foot, and pass the hip motion through the knees and opposite shoulder.
  function leg(d) {
    const swing = -step * d
    const lift = Math.max(0, -d * Math.cos(phase)) * run
    const floating = float > 0
    const skate = floating ? Math.sin(t * 2.8) * d * (calm ? 0 : 1) : 0
    const hip = project(14 * d + bodyX * 0.55, 46 + bodyY)
    const knee = project(
      (23 + pose * 4) * d + bodyX * 0.36,
      69 + bodyY * 0.64 - lift * 12,
      10 + swing * 21,
    )
    const toe = project(
      (28 + pose * 9) * d + lean * swing * 13 - lean * dash * 16,
      94 -
        lift * 23 +
        5 * swing -
        pose * (d > 0 ? 9 : 1) -
        float -
        10 * cheer -
        (floating ? 8 + skate * 8 : 0) -
        dash * (d > 0 ? 13 : 5),
      7 + swing * 30 - lift * 9 + skate * 14,
    )
    joint(hip, knee, 12, rubber)
    joint(knee, toe, 10.5, glass)
    const a =
      -d * (0.18 + pose * 0.23) + swing * 0.26 + lift * 0.39 + dash * lean * 0.2
    const scale = 1 + toe[2] * 0.0026
    ball(toe[0], toe[1] + 5, 23 * scale, 13 * scale, glass, a)
    ball(toe[0], toe[1], 22 * scale, 14 * scale, suit, a)
    ball(toe[0] + d * 2, toe[1] - 6, 11 * scale, 6 * scale, hue, a)
  }
  let glove
  function arm(d) {
    const throwing = d === throwSide
    const carrying = throwing && grip
    const wave = throwing ? 0 : cheer * 16
    const swing = step * d * (carrying ? 0.48 : 1)
    const shoulder = project(27 * d, 26 + swing * 3, -swing * 5)
    const elbow = project(
      (45 + pose * 8) * d - lean * dash * 18,
      44 - pose * 16 - swing * 7 - wave * 0.6,
      swing * 15,
    )
    const hand = project(
      (55 + pose * 10) * d - lean * dash * 26,
      46 - pose * 44 - swing * 16 - wave + idle * 4 + dash * 7,
      16 + swing * 29 + pose * 6,
    )
    if (throwing) {
      const aim = action.aim ?? 0
      if (carrying || reach || receive) {
        const amount = carrying ? 1 : Math.max(reach, receive)
        // Bend the supporting wrist so the disc clears the head at every yaw.
        hand[0] +=
          (d * (62 + reach * 14 - recoil * 13 + idle * 3) + si * 14 - hand[0]) *
          amount
        hand[1] +=
          (38 -
            pose * 22 -
            swing * 10 +
            idle * 5 +
            recoil * 14 -
            reach * 10 +
            dip * 10 -
            toss * 9 -
            hand[1]) *
          amount
        elbow[1] += 6 * amount
      }
      if (shot > 0) {
        const extension = Math.sin(Math.PI * cast) * 0.55 + shot
        hand[0] += (Math.cos(aim) * 83 - hand[0]) * extension
        hand[1] += (23 + Math.sin(aim) * 44 - hand[1]) * extension
        elbow[0] += (hand[0] * 0.74 - elbow[0]) * extension
        elbow[1] += (hand[1] * 0.75 - elbow[1]) * extension
      }
    }
    joint(shoulder, elbow, 11, rubber)
    joint(elbow, hand, 10.5, glass)
    place(shoulder, 15, 16, suit)
    place(elbow, 13, 14, suit)
    const scale = 1 + (hand[2] - 8) * 0.0025
    if (throwing) glove = { x: hand[0], y: hand[1], scale, d }
    else mitten(hand[0], hand[1], scale, d)
  }
  function mitten(x, y, scale, d) {
    ball(x, y, 17 * scale, 16 * scale, hue)
    ball(x - d * 10, y + 4, 8 * scale, 8 * scale, hue)
    oval(x - 4, y - 8, 4, 2.1, '#ffffffa1', -0.4)
  }
  if (!portrait) {
    if (id === 6) tail(c, project, calm ? 0 : t, run, phase, ball)
    leg(far)
    leg(-far)
    c.translate(bodyX, bodyY)
    arm(far)
    place(project(0, 34, -19), 41, 32, glass)
    ball(0, 45, 32, 28, rubber)
    ball(0, 28, 37, 31, suit)
    place(project(0, 36, 30), 17, 16, glass)
    place(project(0, 36, 32), 13, 12, accent)
    place(project(0, 36, 34), 9, 9, hue)
    place(project(-2, 34, 34), 5, 4, suit)
    arm(-far)
  }
  c.save()
  c.translate(
    portrait ? 0 : bodyX * 0.25,
    portrait ? 0 : -25 + idle * 1.7 - hop * 0.18 + recoil * 3,
  )
  c.rotate(
    portrait
      ? 0
      : pose * 0.09 * idle +
          step * 0.058 +
          lean * (0.1 + dash * 0.17) +
          shot * 0.13 -
          recoil * 0.12 -
          toss * 0.095,
  )
  const flex =
    portrait || calm ? 0 : Math.sin(t * 3.6 + id) * 4 + step * 6 + dash * 5
  if (id === 8) halo(c, calm ? 0 : t, false, flex)

  for (const d of [far, -far]) {
    if (id === 6) fins(c, d, project, flex, oval)
    else if (id === 7) horn(c, d, project)
    else if (id === 8) continue
    else if (id === 0 || id === 2 || id === 4) {
      const base = project(30 * d, -34, -6)
      const end = project(
        (46 + (id === 2 ? 9 : 0)) * d,
        -71 + d * flex + (id === 2 ? 9 : 0),
        -12,
      )
      joint(base, end, id === 4 ? 12 : 15, hue)
      if (id === 2) {
        const tip = project(74 * d, -35 + d * flex, -9)
        joint(end, tip, 14, hue)
        place(tip, 13, 13, accent)
      } else {
        place(end, id === 4 ? 14 : 15, 13, hue)
        joint(
          project(37 * d, -46, 4),
          project(46 * d, -68 + d * flex, 1),
          5.5,
          accent,
        )
      }
    } else if (id === 3 || id === 5) {
      joint(project(43 * d, -4), project(74 * d, -21 + flex * d), 12, hue)
      joint(project(10 * d, -35), project(26 * d, -62 + flex * d, -4), 12, hue)
    } else {
      place(project(63 * d, 2), 13, 16, accent)
      place(project(67 * d, 1, 2), 10, 12, hue)
    }
  }
  if (id === 1 || id === 4 || id === 5) {
    const end = project(-10 + flex * 2, -76, -6)
    joint(project(0, -42), end, 4.5, accent)
    place(end, 13, 13, hue)
    oval(end[0] - 3, end[1] - 5, 4, 2, '#fff9', -0.6)
  }
  const rx = id === 1 ? 63 : 67,
    ry = id === 1 ? 54 : 53
  if (id === 7) {
    c.save()
    c.beginPath()
    c.roundRect(-67, -49, 134, 102, [45, 45, 32, 32])
    c.clip()
    ball(0, 0, 79, 63, hue)
    c.restore()
    basalt(c, project, oval, flex)
  } else {
    if (id === 8) {
      c.beginPath()
      c.moveTo(-50, -31)
      c.quadraticCurveTo(-9, -54, 0, -75)
      c.quadraticCurveTo(10, -55, 47, -34)
      c.fillStyle = hue
      c.fill()
    }
    ball(0, 0, rx, ry, hue)
    if (id === 8) hood(c, project, oval)
    if (id === 6) freckles(project, oval)
    else {
      oval(-25, -39, 13, 4, '#ffffff65', -0.39)
      oval(-40, -30, 4, 2.6, '#ffffff80', -0.58)
    }
  }
  const single = id === 1 || id === 7
  const eyes = single
    ? [0]
    : id === 3
      ? [-36, 0, 36]
      : id === 6
        ? [-31, 31]
        : [-25, 25]
  for (const ex of eyes) {
    const k =
      id === 7 ? 1.29 : single ? 1.39 : id === 3 ? 0.731 : id === 8 ? 0.92 : 1
    const theta = yaw + Math.asin(ex / rx)
    if (Math.abs(theta) > 1.51) continue
    const lift = id === 3 && !ex ? -14 : id === 7 ? -3 : id === 8 ? 1 : -6
    c.save()
    c.translate(
      Math.sin(theta) * (rx - 7 * Math.abs(si)),
      lift + Math.cos(theta) * 44 * sp,
    )
    c.rotate(ex * 0.003 - 0.11 * si)
    c.scale(k * Math.max(0.16, Math.cos(theta) ** 0.66), k * cp)
    const blink =
      portrait || shock || calm
        ? 1
        : Math.min(1, Math.abs(((t + 0.61 * id) % 4.67) - 2.4) * 12)
    if (stun || blink < 0.44) {
      c.strokeStyle = '#170f38'
      c.lineWidth = 5
      c.beginPath()
      if (stun) {
        c.moveTo(-9, -9)
        c.lineTo(9, 9)
        c.moveTo(9, -9)
        c.lineTo(-9, 9)
      } else {
        c.moveTo(-13, 2)
        c.quadraticCurveTo(0, -10, 13, 2)
      }
      c.stroke()
    } else {
      if (blink < 1) {
        c.beginPath()
        c.ellipse(0, 0, 23, blink * 27, 0, 0, Math.PI * 2)
        c.clip()
      }
      oval(0, 1, 22, 26, '#2c136657')
      oval(0, -0.7, 21.5, 25, '#151036')
      ball(0, 0, 19.6, 22.7, suit)
      oval(0, 1, 17.8, 20.3, '#fff')
      c.translate(look * 0.3 - Math.sign(ex) * 1.8 + si * 2, 0.4 - toss * 3)
      oval(0, 0, 15.8, 19.2, '#100d2a')
      const iris = c.createLinearGradient(0, -9, 0, 18)
      iris.addColorStop(0, '#15124e')
      iris.addColorStop(0.7, accent)
      iris.addColorStop(1, hue)
      oval(0, 1, 14, 17.5, iris)
      oval(0, -2, 12.9, 15.9, '#090823')
      oval(-5.7, -9.1, 5.1, 6.5, '#fff', 0.58)
      oval(6.5, 6.2, 2.4, 2.5, '#f3fdff')
      if (id === 8) glint(c, -2, -1, 9, '#fff49a')
      if (id === 2) {
        c.strokeStyle = '#24133b'
        c.lineWidth = 4
        c.beginPath()
        c.moveTo(Math.sign(ex) * 17, -11)
        c.lineTo(Math.sign(ex) * 24, -17)
        c.stroke()
      }
    }
    c.restore()
  }
  for (const d of [-1, 1]) {
    const a = yaw + d * 0.89
    if (Math.abs(a) < 1.5)
      oval(
        63 * Math.sin(a),
        19 + sp * 32,
        13 * Math.cos(a),
        4.5,
        '#ff6d91a8',
        -d * 0.16,
      )
  }
  if (id === 8) halo(c, calm ? 0 : t, true, flex)
  c.translate(52 * si, (single ? 28 : 23) + 44 * sp)
  c.scale(co, cp)
  c.rotate(-si * 0.23)
  c.beginPath()
  if (shock) c.ellipse(0, 7, 11, 13, 0, 0, Math.PI * 2)
  else {
    c.moveTo(-16, -1)
    c.quadraticCurveTo(0, 3, 16, -1)
    c.bezierCurveTo(12, 17, -11, 17, -16, -1)
  }
  c.fillStyle = '#341130'
  c.fill()
  c.clip()
  oval(1, shock ? 16 : 12, 10, 5, '#ff607f')
  if (!shock) {
    if (id === 7)
      for (const d of [-1, 1]) {
        c.beginPath()
        c.moveTo(d * 6, 0)
        c.lineTo(d * 13, -1)
        c.lineTo(d * 9, 7)
        c.fillStyle = '#fff'
        c.fill()
      }
    else if (id === 6) oval(-4, 2, 3.4, 4, '#fff')
    else oval(-1, 0, 8, 3.3, '#fff')
  }
  c.restore()
  if (glove) {
    const { x: gx, y: gy, scale, d } = glove
    mitten(gx, gy, scale, d)
    const angle =
      -d * (0.29 + idle * 0.075 + step * 0.16 + reach * 0.23 - recoil * 0.2)
    if (action.track) action.track(gx + bodyX, gy + bodyY, d, angle)
    if (grip) {
      grip(gx, gy, d, angle, bodyX, bodyY)
      // The thumb crosses the near rim, keeping the palm underneath.
      ball(gx + d * 4, gy - 7 + toss * 4, 8.8, 7.8, hue, angle)
      oval(gx + d * 3, gy - 10 + toss * 4, 3.8, 1.7, '#ffffff96', angle)
      for (let i = 0; i < 2; i++)
        ball(gx + d * (9 + i * 7), gy + 6 - i, 5, 6, hue, angle)
    }
  }
  c.restore()
}
