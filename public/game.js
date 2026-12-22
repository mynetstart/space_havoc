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
const home = [
  [-295, 173],
  [-295, -165],
  [295, -165],
  [295, 173],
]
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
  return { ps, arena, t: -2.5, over: false, pickup: { x: 0, y: 147 }, next: 0 }
}
export function hazard(arena, t) {
  const phase = t % 4
  if (arena === 0) return { angle: t * 0.55, active: t > 3 && t % 7 > 2 }
  if (arena === 1) {
    const n = Math.floor(t / 4)
    return {
      x: Math.sin(n * 19 + 3) * 257,
      y: Math.cos(n * 11 + 5) * 152,
      r: 85,
      active: phase > 3.2,
    }
  }
  if (arena === 2) return { x: 0, y: 0, r: 59, active: true }
  return {
    x: 245 * Math.cos(t * 0.55),
    y: 147 * Math.sin(t * 0.98),
    r: 80,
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
  const aim = g.pickup && dist(g.pickup, p) < 198 ? g.pickup : target
  const dir =
    aim === target
      ? a +
        Math.sin(g.t * 1.6 + i * 7) * 1.24 +
        (dist(target, p) < 156 ? 1.6 : 0)
      : Math.atan2(aim.y - p.y, aim.x - p.x)
  return {
    x: Math.cos(dir) * 0.76,
    y: Math.sin(dir) * 0.76,
    fire: Math.random() < 0.048,
    dash: Math.random() < 0.005,
    angle: a + (Math.random() - 0.5) * 0.66,
  }
}
function hit(g, p, owner) {
  if (p.shield > 0 || p.boost > 0) return
  owner.score++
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
  if (d.age < 0.6 && Math.abs(d.x) < 370 && Math.abs(d.y) < 231) {
    d.angle += 0.62 * dt
  } else {
    d.age = Math.max(d.age, 0.6)
    d.angle = Math.atan2(p.y - d.y, p.x - d.x)
    if (dist(p, d) < 32 || d.age > 2) {
      p.disc = null
      p.cool = p.power ? 0.04 : 0.19
      return
    }
  }
  d.x += Math.cos(d.angle) * dt * 750
  d.y += Math.sin(d.angle) * dt * 750
  for (const q of g.ps) {
    if (q !== p && dist(q, d) < 40 && !q.shield && !q.boost) {
      hit(g, q, p)
      d.age = Math.max(d.age, 0.6)
      break
    }
  }
}
export function step(g, inputs) {
  if (g.over) return
  g.t += dt
  if (g.t < 0) return
  if (g.t >= 90) {
    g.over = true
    return
  }
  const h = hazard(g.arena, g.t)
  if (!g.pickup && g.t > g.next)
    g.pickup = {
      x: Math.random() * 480 - 240,
      y: Math.random() > 0.5 ? 135 : -135,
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
    }
    if (u.emote && !p.emote) p.emote = 2
    u.dash = u.emote = false
    const speed = p.stun
      ? 0
      : p.boost
        ? 790
        : (p.power ? 306 : 232) * Math.min(1, size)
    p.x += p.dx * speed * dt
    p.y += p.dy * speed * dt
    if (g.arena === 2 || (g.arena === 3 && h.active)) {
      const r = dist(p, h)
      const pull =
        g.arena === 2 ? Math.max(0, 185 - r * 0.52) : r < 132 ? 126 : 0
      p.x += ((h.x - p.x) * pull * dt) / (r || 1)
      p.y += ((h.y - p.y) * pull * dt) / (r || 1)
    }
    const danger =
      g.arena === 0
        ? Math.abs(p.x * Math.sin(h.angle) - p.y * Math.cos(h.angle)) < 12
        : dist(p, h) < h.r
    if (h.active && danger && !p.boost && !p.shield) {
      p.stun = 0.38
      p.shield = 1.12
      if (g.arena === 2) {
        p.x = home[i][0]
        p.y = home[i][1]
      }
    }
    p.x = clamp(p.x, -350, 350)
    p.y = clamp(p.y, -213, 213)
    if (g.pickup && dist(g.pickup, p) < 45) {
      p.power = 6
      g.pickup = null
      g.next = g.t + 8
    }
    if (u.fire && !p.cool && !p.disc && !p.stun) {
      const q = nearest(g, p)
      const angle =
        u.angle ??
        (q
          ? Math.atan2(q.y - p.y, q.x - p.x) - Math.min(0.18, dist(p, q) / 2400)
          : Math.atan2(p.dy, p.dx))
      p.disc = { x: p.x, y: p.y, age: 0, angle }
    }
    if (p.disc) fly(g, p)
    if (g.over) return
  }
}
