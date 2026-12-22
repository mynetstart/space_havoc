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
export const arenaScale = 1.4
export const bounds = { x: 776, y: 465 }
export const regulation = 3
export const closeTime = 18
export const roundLimit = (round) => (round > regulation ? 30 : 42)
// Shared geometry keeps the elimination test, minimap and field in sync.
export function safeRadius(g) {
  return clamp((roundLimit(g.round) - g.t) / closeTime, 0, 1) * 1160
}
const home = [
  [-568, 294],
  [-568, -294],
  [568, -294],
  [568, 294],
]
// Bumpers are the same colliders on the server, on the radar and in previews.
const mirrored = (x, y, r) =>
  [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ x: a * x, y: b * y, r })))
// The shortest opening shot crosses a bumper on every map.
const flankCover = [
  { x: -568, y: 0, r: 48 },
  { x: 568, y: 0, r: 48 },
]
export const cover = [
  [
    ...mirrored(327, 166, 49),
    { x: 0, y: -316, r: 43 },
    { x: 0, y: 316, r: 43 },
    ...flankCover,
  ],
  [
    ...mirrored(409, 209, 59),
    ...mirrored(167, 322, 39),
    { x: 0, y: -199, r: 43 },
    { x: 0, y: 199, r: 43 },
    ...flankCover,
  ],
  [
    ...mirrored(282, 254, 46),
    ...flankCover,
  ],
  [
    ...mirrored(458, 134, 46),
    ...mirrored(232, 326, 37),
    { x: -197, y: 0, r: 52 },
    { x: 197, y: 0, r: 52 },
    ...flankCover,
  ],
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
  const ps = home.map((_, i) => {
    const alien = players[i]?.alien ?? available.shift()
    return {
      alien,
      name: players[i]?.name || names[alien],
      skin: players[i]?.skin || 0,
      bot: !players[i],
      emoji: players[i]?.emoji || 0,
      score: 0,
      kos: 0,
    }
  })
  const g = { ps, arena, round: 0, sequence: 0, over: false, champion: -1 }
  startRound(g)
  return g
}

function startRound(g) {
  g.round++
  g.t = -2.5
  g.events = []
  g.breakTime = 0
  g.winner = -1
  g.next = 0
  g.pickup = { x: 0, y: g.arena === 1 ? 0 : 151 }
  // The closing ring never centers on the singularity or on a bumper.
  const sign = () => (Math.random() < 0.5 ? -1 : 1)
  g.center = {
    x: sign() * (36 + Math.random() * 53),
    y: sign() * (g.arena === 2 ? 223 : 84),
  }
  const best = Math.max(...g.ps.map((p) => p.score))
  g.ps.forEach((p, i) => {
    const [x, y] = home[(i + g.round - 1) % 4]
    Object.assign(p, {
      x,
      y,
      dx: x < 0 ? 1 : -1,
      dy: 0,
      disc: null,
      shield: 0,
      stun: 0,
      dash: 0,
      boost: 0,
      emote: 0,
      cool: 0.32,
      power: 0,
      alive: g.round <= regulation || p.score === best,
    })
  })
}

function closeRound(g) {
  const survivors = g.ps.filter((p) => p.alive)
  if (survivors.length > 1) return
  if (survivors.length) {
    const p = survivors[0]
    p.score++
    g.winner = g.ps.indexOf(p)
    p.disc = null
  }
  // No last survivor means no point. An extra round never uses KO count
  // or array order to break a tie.
  const best = Math.max(...g.ps.map((p) => p.score))
  const leaders = g.ps.filter((p) => p.score === best)
  if (g.round >= regulation && leaders.length === 1)
    g.champion = g.ps.indexOf(leaders[0])
  g.breakTime = 2.8
}

function knockOut(g, p, by) {
  p.alive = false
  p.disc = null
  p.boost = p.shield = p.power = 0
  if (by >= 0) g.ps[by].kos++
  event(g, 'hit', p, p, by)
}

export function hazard(arena, t) {
  const phase = t % 4
  if (arena === 0) return { angle: t * 0.55, active: t > 3 && t % 7 > 2 }
  if (arena === 1) {
    const n = Math.floor(t / 4)
    return {
      x: Math.sin(n * 19 + 3) * 640,
      y: Math.cos(n * 11 + 5) * 355,
      r: 133,
      active: phase > 3.2,
    }
  }
  if (arena === 2) return { x: 0, y: 0, r: 78, active: true }
  return {
    x: 572 * Math.cos(t * 0.55),
    y: 343 * Math.sin(t * 0.98),
    r: 122,
    active: phase > 1,
  }
}
function nearest(g, p) {
  return g.ps
    .filter((q) => q.alive && q !== p && !q.shield)
    .sort((a, b) => dist(a, p) - dist(b, p))[0]
}
function bot(g, p, i) {
  const target = nearest(g, p) || { x: 0, y: 0 }
  const a = Math.atan2(target.y - p.y, target.x - p.x)
  const edge = safeRadius(g) - dist(g.center, p)
  const aim =
    edge < 195
      ? g.center
      : g.pickup && dist(g.pickup, p) < 220
        ? g.pickup
        : target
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
    fire: dist(p, target) < 621 && Math.random() < 0.046,
    dash: Math.random() < 0.005,
    angle: a - dist(p, target) / 2600 + (Math.random() - 0.5) * 0.68,
  }
}
function fly(g, p, hits) {
  const d = p.disc
  d.age += dt
  if (
    d.age < 0.76 &&
    Math.abs(d.x) < bounds.x + 12 &&
    Math.abs(d.y) < bounds.y + 12
  ) {
    d.angle += 0.65 * dt
  } else {
    d.age = Math.max(d.age, 0.76)
    d.angle = Math.atan2(p.y - d.y, p.x - d.x)
    if (dist(p, d) < 34 || d.age > 2.5) {
      event(g, 'catch', p)
      p.disc = null
      p.cool = p.power ? 0.04 : 0.19
      return
    }
  }
  d.x += Math.cos(d.angle) * dt * 936
  d.y += Math.sin(d.angle) * dt * 936
  if (d.age < 0.76) {
    const block = cover[g.arena].find((b) => dist(d, b) < b.r + 12)
    if (block) {
      event(g, 'spark', p, d)
      d.age = 0.76
      return
    }
  }
  for (const q of g.ps) {
    if (q.alive && q !== p && dist(q, d) < 40 && !q.shield && !q.boost) {
      if (!hits.has(q)) hits.set(q, g.ps.indexOf(p))
      d.age = Math.max(d.age, 0.76)
      break
    }
  }
}
export function step(g, inputs) {
  if (g.over) return
  if (g.breakTime > 0) {
    g.breakTime = Math.max(0, g.breakTime - dt)
    if (!g.breakTime) {
      if (g.champion >= 0) g.over = true
      else startRound(g)
    }
    return
  }
  g.t += dt
  g.events = g.events.filter((e) => g.t - e.t < 0.25)
  if (g.t < 0) return
  const hits = new Map()
  const radius = safeRadius(g)
  const h = hazard(g.arena, g.t)
  if (g.pickup && dist(g.pickup, g.center) > radius) g.pickup = null
  if (!g.pickup && g.t > g.next && radius > 840) {
    const spots = [
      [0, -408],
      [0, 408],
      [648, 0],
      [-648, 0],
    ]
    const [x, y] = spots[Math.floor(Math.random() * spots.length)]
    g.pickup = { x, y }
  }
  for (const [i, p] of g.ps.entries()) {
    if (!p.alive) continue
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
        // Push away from the vortex without respawning the fighter.
        const a = Math.atan2(p.y, p.x)
        p.x = 231 * Math.cos(a)
        p.y = 231 * Math.sin(a)
      }
    }
    for (const other of g.ps)
      if (other.alive && other !== p && !p.boost && !other.boost)
        separate(p, other, 53)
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
    if (dist(p, g.center) > radius || radius === 0) hits.set(p, -1)
  }
  // Resolve the full simulation tick together. Opponents can knock each
  // other out simultaneously, including on the very last throw.
  for (const p of g.ps) if (p.alive && p.disc) fly(g, p, hits)
  for (const [victim, by] of hits) knockOut(g, victim, by)
  closeRound(g)
}
