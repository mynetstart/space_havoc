// World units are shared by the local simulation and the room authority.
export const names = ['Zipp', 'Pip', 'Nova', 'Blaze', 'Echo', 'Luna']
export const arenas = [
  'Orbit Station',
  'Asteroid Belt',
  'Black Hole Rim',
  'UFO Hangar',
]
export const colors = [
  '#18eaff',
  '#a5ff37',
  '#ff42cc',
  '#ffac24',
  '#aa82ff',
  '#fb708a',
]
export const dt = 1 / 30
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const bounds = { x: 554, y: 332 }
const home = [
  [-406, 210],
  [-406, -210],
  [406, -210],
  [406, 210],
]
// Bumpers are the same colliders on the server, on the radar and in previews.
const mirrored = (x, y, r) =>
  [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ x: a * x, y: b * y, r })))
export const cover = [
  mirrored(243, 122, 41),
  [
    ...mirrored(289, 146, 48),
    { x: 0, y: -171, r: 32 },
    { x: 0, y: 171, r: 32 },
  ],
  mirrored(202, 192, 38),
  [...mirrored(331, 96, 36), { x: -148, y: 0, r: 44 }, { x: 148, y: 0, r: 44 }],
]
function event(g, type, p, point = p, by = -1) {
  g.events.push({
    id: ++g.sequence,
    type,
    who: g.ps.indexOf(p),
    x: point.x,
    y: point.y,
    by,
    t: g.t,
  })
}
function separate(p, bumper, r) {
  const d = dist(p, bumper)
  if (d >= r) return
  const nx = d ? (p.x - bumper.x) / d : 1,
    ny = d ? (p.y - bumper.y) / d : 0
  p.x = bumper.x + nx * r
  p.y = bumper.y + ny * r
}
export const empty = () => ({ x: 0, y: 0, fire: false, dash: false })

export function game(arena, players) {
  const available = names
    .map((_, i) => i)
    .filter((i) => !players.some((p) => p?.alien === i))
  const ps = home.map(([x, y], i) => {
    const alien = players[i]?.alien ?? available.shift()
    return {
      x,
      y,
      alien,
      name: players[i]?.name || names[alien],
      skin: players[i]?.skin || 0,
      bot: !players[i],
      score: 0,
      dx: x < 0 ? 1 : -1,
      dy: 0,
      dash: 0,
      boost: 0,
      shield: 0,
      stun: 0,
      cool: 0.4 + i * 0.1,
      disc: null,
      power: 0,
      emote: 0,
      emoji: players[i]?.emoji || 0,
    }
  })
  return {
    ps,
    arena,
    t: -2.5,
    over: false,
    pickup: { x: 0, y: arena === 1 ? 0 : 132 },
    next: 0,
    sequence: 0,
    events: [],
  }
}
export function hazard(arena, t) {
  const phase = t % 4
  if (arena === 0) return { angle: t * 0.55, active: t > 3 && t % 7 > 2 }
  if (arena === 1) {
    const n = Math.floor(t / 4)
    return {
      x: Math.sin(n * 19 + 3) * 438,
      y: Math.cos(n * 11 + 5) * 246,
      r: 110,
      active: phase > 3.2,
    }
  }
  if (arena === 2) return { x: 0, y: 0, r: 78, active: true }
  return {
    x: 399 * Math.cos(t * 0.55),
    y: 232 * Math.sin(t * 0.98),
    r: 103,
    active: phase > 1,
  }
}
function nearest(g, p) {
  return g.ps
    .filter((q) => q !== p && !q.shield)
    .sort((a, b) => dist(a, p) - dist(b, p))[0]
}
function bot(g, p, i) {
  const target = nearest(g, p) || { x: 0, y: 0 }
  const a = Math.atan2(target.y - p.y, target.x - p.x)
  const aim = g.pickup && dist(g.pickup, p) < 238 ? g.pickup : target
  let dir =
    aim === target
      ? a +
        Math.sin(g.t * 1.6 + i * 7) * 1.24 +
        (dist(target, p) < 156 ? 1.6 : 0)
      : Math.atan2(aim.y - p.y, aim.x - p.x)
  for (const b of cover[g.arena]) {
    const toward = Math.atan2(b.y - p.y, b.x - p.x)
    const delta = dir - toward
    if (dist(b, p) < b.r + 76 && Math.cos(delta) > 0.35) {
      dir = toward + (Math.sin(delta) < 0 ? -1 : 1) * 1.3
      break
    }
  }
  return {
    x: Math.cos(dir) * 0.82,
    y: Math.sin(dir) * 0.82,
    fire: dist(p, target) < 525 && Math.random() < 0.046,
    dash: Math.random() < 0.005,
    angle: a - dist(p, target) / 2600 + (Math.random() - 0.5) * 0.68,
  }
}
function hit(g, p, owner) {
  if (p.shield > 0 || p.boost > 0) return
  owner.score++
  event(g, 'hit', p, p, g.ps.indexOf(owner))
  p.shield = 1.65
  p.stun = 0.23
  p.disc = null
  p.cool = 0.4
  ;[p.x, p.y] = home[g.ps.indexOf(p)]
  if (owner.score >= 5) g.over = true
}
function fly(g, p) {
  const d = p.disc
  d.age += dt
  if (
    d.age < 0.7 &&
    Math.abs(d.x) < bounds.x + 12 &&
    Math.abs(d.y) < bounds.y + 12
  ) {
    d.angle += 0.65 * dt
  } else {
    d.age = Math.max(d.age, 0.7)
    d.angle = Math.atan2(p.y - d.y, p.x - d.x)
    if (dist(p, d) < 34 || d.age > 2.5) {
      event(g, 'catch', p)
      p.disc = null
      p.cool = p.power ? 0.04 : 0.19
      return
    }
  }
  d.x += Math.cos(d.angle) * dt * 862
  d.y += Math.sin(d.angle) * dt * 862
  if (d.age < 0.7) {
    const block = cover[g.arena].find((b) => dist(d, b) < b.r + 12)
    if (block) {
      event(g, 'spark', p, d)
      d.age = 0.7
      return
    }
  }
  for (const q of g.ps) {
    if (q !== p && dist(q, d) < 40 && !q.shield && !q.boost) {
      hit(g, q, p)
      d.age = Math.max(d.age, 0.7)
      break
    }
  }
}
export function step(g, inputs) {
  if (g.over) return
  g.t += dt
  g.events = g.events.filter((e) => g.t - e.t < 0.25)
  if (g.t < 0) return
  if (g.t >= 90) {
    g.over = true
    return
  }
  const h = hazard(g.arena, g.t)
  if (!g.pickup && g.t > g.next) {
    const spots = [
      [0, -259],
      [0, 259],
      [438, 0],
      [-438, 0],
    ]
    const [x, y] = spots[Math.floor(Math.random() * spots.length)]
    g.pickup = { x, y }
  }
  for (const [i, p] of g.ps.entries()) {
    const u = p.bot ? bot(g, p, i) : inputs[i] || empty()
    for (const k of [
      'shield',
      'stun',
      'cool',
      'boost',
      'dash',
      'power',
      'emote',
    ])
      p[k] = Math.max(0, p[k] - dt)
    const size = Math.hypot(u.x, u.y)
    if (!p.boost && size > 0.08) {
      p.dx = u.x / size
      p.dy = u.y / size
    }
    if (u.dash && !p.dash && !p.stun) {
      p.dash = 2.6
      p.boost = 0.17
      event(g, 'dash', p)
    }
    if (u.emote && !p.emote) p.emote = 2
    u.dash = u.emote = false
    const speed = p.stun
      ? 0
      : p.boost
        ? 976
        : (p.power ? 366 : 279) * Math.min(1, size)
    p.x += p.dx * speed * dt
    p.y += p.dy * speed * dt
    if (g.arena === 2 || (g.arena === 3 && h.active)) {
      const r = dist(p, h)
      const pull =
        g.arena === 2 ? Math.max(0, 220 - r * 0.46) : r < 159 ? 126 : 0
      p.x += ((h.x - p.x) * pull * dt) / (r || 1)
      p.y += ((h.y - p.y) * pull * dt) / (r || 1)
    }
    const danger =
      g.arena === 0
        ? Math.abs(p.x * Math.sin(h.angle) - p.y * Math.cos(h.angle)) < 12
        : dist(p, h) < h.r
    if (h.active && danger && !p.boost && !p.shield) {
      event(g, 'stun', p)
      p.stun = 0.38
      p.shield = 1.12
      if (g.arena === 2) {
        p.x = home[i][0]
        p.y = home[i][1]
      }
    }
    for (const other of g.ps)
      if (other !== p && !p.boost && !other.boost) separate(p, other, 53)
    for (const b of cover[g.arena]) separate(p, b, b.r + 25)
    p.x = clamp(p.x, -bounds.x, bounds.x)
    p.y = clamp(p.y, -bounds.y, bounds.y)
    if (g.pickup && dist(g.pickup, p) < 45) {
      p.power = 6
      event(g, 'power', p)
      g.pickup = null
      g.next = g.t + 8
    }
    if (u.fire && !p.cool && !p.disc && !p.stun) {
      const q = nearest(g, p)
      const angle =
        u.angle ??
        (q
          ? Math.atan2(q.y - p.y, q.x - p.x) - Math.min(0.18, dist(p, q) / 2600)
          : Math.atan2(p.dy, p.dx))
      p.disc = { x: p.x, y: p.y, age: 0, angle }
      event(g, 'throw', p)
    }
    if (p.disc) fly(g, p)
    if (g.over) return
  }
}
