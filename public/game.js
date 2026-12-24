// World units are shared by the local simulation and the room authority.
export const names = [
  'Zipp',
  'Pip',
  'Nova',
  'Blaze',
  'Echo',
  'Luna',
  'Nori',
  'Rokk',
  'Lyra',
]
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
  '#35f6bf',
  '#ff423a',
  '#e2d8ff',
]
export const dt = 1 / 30
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const arenaScale = 1.8
export const bounds = { x: 998, y: 598 }
export const regulation = 3
export const closeTime = 22
export const roundLimit = (round) => (round > regulation ? 36 : 50)
// Shared geometry keeps the elimination test, minimap and field in sync.
export function safeRadius(g) {
  return clamp((roundLimit(g.round) - g.t) / closeTime, 0, 1) * 1400
}
const home = [
  [-730, 378],
  [-730, -378],
  [730, -378],
  [730, 378],
]
// Bumpers are the same colliders on the server, on the radar and in previews.
const mirrored = (x, y, r) =>
  [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ x: a * x, y: b * y, r })))
// The shortest opening shot crosses a bumper on every map.
const flankCover = [
  { x: -730, y: 0, r: 52 },
  { x: 730, y: 0, r: 52 },
]
export const cover = [
  [
    ...mirrored(400, 215, 54),
    ...mirrored(560, 470, 38),
    { x: 0, y: -390, r: 46 },
    { x: 0, y: 390, r: 46 },
    { x: -235, y: 0, r: 40 },
    { x: 235, y: 0, r: 40 },
    ...flankCover,
  ],
  [
    ...mirrored(530, 250, 62),
    ...mirrored(215, 415, 44),
    { x: 0, y: -230, r: 46 },
    { x: 0, y: 230, r: 46 },
    { x: -330, y: 0, r: 48 },
    { x: 330, y: 0, r: 48 },
    ...flankCover,
  ],
  [
    ...mirrored(365, 320, 50),
    ...mirrored(560, 120, 42),
    { x: 0, y: -400, r: 42 },
    { x: 0, y: 400, r: 42 },
    ...flankCover,
  ],
  [
    ...mirrored(565, 185, 50),
    ...mirrored(300, 415, 42),
    { x: -255, y: 0, r: 56 },
    { x: 255, y: 0, r: 56 },
    { x: 0, y: -300, r: 40 },
    { x: 0, y: 300, r: 40 },
    ...flankCover,
  ],
]
// Pickups: speed boost, a guard that absorbs one disc, and a wider, longer throw.
export const kinds = ['boost', 'guard', 'mega']
export const spots = [
  [0, -535],
  [0, 535],
  [880, 0],
  [-880, 0],
  ...mirrored(420, 500).map((p) => [p.x, p.y]),
]
const discSpeed = 936
const discTurn = 0.65
const reach = (mega) => (mega ? 0.95 : 0.76)
export const throwRange = (p) => reach(p.mega) * discSpeed
export const dashTime = 2.6
// Discs bend in flight. Rotating the throw back by half of the turn puts the
// arc through the point the player actually aimed at.
export const bend = (d, range) =>
  (Math.min(d, range) * discTurn) / (2 * discSpeed)
function event(g, type, p, point = p, by = -1, kind, angle) {
  g.events.push({
    id: ++g.sequence,
    type,
    who: g.ps.indexOf(p),
    x: point.x,
    y: point.y,
    by,
    kind,
    angle,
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

// Coins for each place at the end of a match.
export const rewards = [30, 15, 10, 5]
// Rounds won decide the places, then knockouts. Players who are still level
// share a place.
export function placings(ps) {
  const order = (a, b) => b.score - a.score || b.kos - a.kos
  const sorted = ps.slice().sort(order)
  return sorted.map((player) => ({
    player,
    place: sorted.findIndex((p) => !order(p, player)) + 1,
  }))
}

// Bots sit in the empty seats. They may bring their own name and character.
export function game(arena, players, bots = []) {
  const available = names
    .map((_, i) => i)
    .filter((i) => ![...players, ...bots].some((p) => p?.alien === i))
  const ps = home.map((_, i) => {
    const seat = players[i] || bots[i]
    const alien = seat?.alien ?? available.shift()
    return {
      alien,
      name: seat?.name || names[alien],
      skin: seat?.skin || 0,
      bot: !players[i],
      emoji: seat?.emoji || 0,
      score: 0,
      kos: 0,
    }
  })
  // Every round moves on. A tiebreak uses the last arena, then they repeat.
  const rest = arenas.map((_, i) => i).filter((i) => i !== arena)
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[rest[i], rest[j]] = [rest[j], rest[i]]
  }
  const maps = [arena, ...rest]
  const g = {
    ps,
    arena,
    maps,
    round: 0,
    sequence: 0,
    over: false,
    champion: -1,
  }
  startRound(g)
  return g
}

export const nextArena = (g) => g.maps[g.round % g.maps.length]
const randomKind = () => kinds[Math.floor(Math.random() * kinds.length)]
function startRound(g) {
  g.arena = nextArena(g)
  g.round++
  g.t = -2.5
  g.events = []
  g.breakTime = 0
  g.winner = -1
  g.next = 3
  g.pickups = [{ x: 0, y: g.arena === 1 ? 0 : 151, kind: randomKind() }]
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
      guard: 0,
      mega: 0,
      vx: 0,
      vy: 0,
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
  g.breakTime = 3.2
}

// The angle is the flight path of the disc that made the cut.
function knockOut(g, p, { by, angle }) {
  p.alive = false
  p.disc = null
  p.boost = p.shield = p.power = p.guard = p.mega = 0
  if (by >= 0) g.ps[by].kos++
  event(g, 'hit', p, p, by, undefined, angle)
}

export function hazard(arena, t) {
  const phase = t % 4
  if (arena === 0) return { angle: t * 0.55, active: t > 3 && t % 7 > 2 }
  if (arena === 1) {
    const n = Math.floor(t / 4)
    return {
      x: Math.sin(n * 19 + 3) * 823,
      y: Math.cos(n * 11 + 5) * 457,
      r: 145,
      active: phase > 3.2,
    }
  }
  if (arena === 2) return { x: 0, y: 0, r: 78, active: true }
  return {
    x: 735 * Math.cos(t * 0.55),
    y: 441 * Math.sin(t * 0.98),
    r: 140,
    active: phase > 1,
  }
}
// Meteors land in mirrored pairs, so both halves of the field stay dangerous.
export const strikes = (arena, h) =>
  arena === 1 ? [h, { ...h, x: -h.x, y: -h.y }] : [h]
function nearest(g, p) {
  return g.ps
    .filter((q) => q.alive && q !== p && !q.shield)
    .sort((a, b) => dist(a, p) - dist(b, p))[0]
}
// True when no bumper stands between two points.
export function clearShot(g, a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = dx * dx + dy * dy || 1
  return cover[g.arena].every((o) => {
    const k = clamp(((o.x - a.x) * dx + (o.y - a.y) * dy) / len, 0, 1)
    return Math.hypot(a.x + dx * k - o.x, a.y + dy * k - o.y) > o.r + 12
  })
}
// The closest rival a throw can actually reach. The client draws its lock-on
// marker with this same function.
export function lockOn(g, p) {
  return g.ps
    .filter(
      (q) =>
        q.alive &&
        q !== p &&
        !q.shield &&
        dist(p, q) < throwRange(p) + 20 &&
        clearShot(g, p, q),
    )
    .sort((a, b) => dist(a, p) - dist(b, p))[0]
}
function throwAngle(p, q, lead) {
  const time = Math.min(dist(p, q) / discSpeed, reach(p.mega)) * lead
  const spot = { x: q.x + q.vx * time, y: q.y + q.vy * time }
  return (
    Math.atan2(spot.y - p.y, spot.x - p.x) - bend(dist(p, spot), throwRange(p))
  )
}
// An enemy disc that is close and heading for this player.
export function threat(g, p, range = 380) {
  for (const q of g.ps) {
    const d = q.disc
    if (q === p || !d) continue
    const away = dist(d, p)
    const toward = Math.atan2(p.y - d.y, p.x - d.x)
    if (away < range && Math.cos(d.angle - toward) > 0.93) return d
  }
}
function bot(g, p, i) {
  const target = nearest(g, p) || { x: 0, y: 0 }
  const a = Math.atan2(target.y - p.y, target.x - p.x)
  const edge = safeRadius(g) - dist(g.center, p)
  const prize = g.pickups.find((k) => dist(k, p) < 300)
  // Take up a position in the bot's own corner before hunting for rivals.
  const post = { x: Math.sign(p.x) * 420, y: Math.sign(p.y) * 500 }
  const opening = g.t < 4 && dist(post, p) > 60 && post
  const aim = edge < 195 ? g.center : prize || opening || target
  let dir =
    aim === target
      ? a +
        Math.sin(g.t * 1.6 + i * 7) * 1.24 +
        (dist(target, p) < 340 ? 1.6 : 0)
      : Math.atan2(aim.y - p.y, aim.x - p.x)
  // Sidestep an incoming disc, and sometimes spend the dash on it.
  const danger = threat(g, p, 380)
  if (danger && edge > 120) {
    const side = Math.sin(
      danger.angle - Math.atan2(p.y - danger.y, p.x - danger.x),
    )
    dir = danger.angle + (side > 0 ? -1 : 1) * 1.5
  }
  const avoid =
    g.arena === 2 ? [...cover[2], { x: 0, y: 0, r: 160 }] : cover[g.arena]
  for (const b of avoid) {
    const toward = Math.atan2(b.y - p.y, b.x - p.x)
    const delta = dir - toward
    if (dist(b, p) < b.r + 76 && Math.cos(delta) > 0.35) {
      dir = toward + (Math.sin(delta) < 0 ? -1 : 1) * 1.3
      break
    }
  }
  const shot = lockOn(g, p)
  return {
    x: Math.cos(dir) * 0.82,
    y: Math.sin(dir) * 0.82,
    fire: !!shot && g.t > 3 && Math.random() < 0.03,
    dash: Math.random() < (danger ? 0.12 : 0.003),
    angle: shot && throwAngle(p, shot, 0.5) + (Math.random() - 0.5) * 0.7,
  }
}
export function fly(g, p, hits) {
  const d = p.disc
  const range = reach(d.mega)
  d.age += dt
  if (
    d.age < range &&
    Math.abs(d.x) < bounds.x + 12 &&
    Math.abs(d.y) < bounds.y + 12
  ) {
    d.angle += discTurn * dt
  } else {
    d.age = Math.max(d.age, range)
    d.angle = Math.atan2(p.y - d.y, p.x - d.x)
    if (dist(p, d) < 34 || d.age > 2.5) {
      event(g, 'catch', p)
      p.disc = null
      p.cool = p.power ? 0.04 : 0.19
      return
    }
  }
  d.x += Math.cos(d.angle) * dt * discSpeed
  d.y += Math.sin(d.angle) * dt * discSpeed
  if (d.age < range) {
    const block = cover[g.arena].find((b) => dist(d, b) < b.r + 12)
    if (block) {
      event(g, 'spark', p, d)
      d.age = range
      return
    }
  }
  for (const q of g.ps) {
    if (!q.alive || q === p || q.shield || dist(q, d) >= (d.mega ? 58 : 40))
      continue
    if (q.boost) {
      // Dashing through a disc pays back most of the dash, once per dash.
      if (!q.dodged) {
        q.dodged = true
        q.dash = Math.min(q.dash, 0.6)
        event(g, 'dodge', q)
      }
      continue
    }
    const cut = d.angle
    d.age = Math.max(d.age, range)
    if (hits.has(q)) break
    if (q.guard) {
      q.guard = 0
      q.shield = 0.9
      event(g, 'block', q, q, g.ps.indexOf(p))
    } else hits.set(q, { by: g.ps.indexOf(p), angle: cut })
    break
  }
}
// Two outbound discs that meet knock each other back to their owners.
function clash(g) {
  const live = g.ps.filter((p) => p.disc && p.disc.age < reach(p.disc.mega))
  for (const [i, p] of live.entries())
    for (const q of live.slice(i + 1)) {
      if (dist(p.disc, q.disc) > 38) continue
      event(g, 'clash', p, p.disc, g.ps.indexOf(q))
      for (const o of [p, q])
        o.disc.age = Math.max(o.disc.age, reach(o.disc.mega))
    }
}
// Everything that moves a fighter in one tick. Clients run the same code ahead
// of the server, so that the controls respond at once.
export function walk(g, p, u) {
  const h = hazard(g.arena, g.t)
  for (const k of [
    'shield',
    'stun',
    'cool',
    'boost',
    'dash',
    'power',
    'mega',
    'emote',
  ])
    p[k] = Math.max(0, p[k] - dt)
  const size = Math.hypot(u.x, u.y)
  const from = { x: p.x, y: p.y }
  if (!p.boost && size > 0.08) {
    p.dx = u.x / size
    p.dy = u.y / size
  }
  if (u.dash && !p.dash && !p.stun) {
    p.dash = dashTime
    p.dodged = false
    p.boost = 0.17
    event(g, 'dash', p)
  }
  if (u.emote && !p.emote) p.emote = 2
  u.dash = u.emote = false
  const speed = p.stun
    ? 0
    : p.boost
      ? 976
      : (p.power ? 395 : 300) * Math.min(1, size)
  p.x += p.dx * speed * dt
  p.y += p.dy * speed * dt
  if (g.arena === 2 || (g.arena === 3 && h.active)) {
    const r = dist(p, h)
    const pull =
      g.arena === 2 ? Math.max(0, 220 - r * 0.42) : r < h.r + 37 ? 126 : 0
    p.x += ((h.x - p.x) * pull * dt) / (r || 1)
    p.y += ((h.y - p.y) * pull * dt) / (r || 1)
  }
  const danger =
    g.arena === 0
      ? Math.abs(p.x * Math.sin(h.angle) - p.y * Math.cos(h.angle)) < 12
      : strikes(g.arena, h).some((k) => dist(p, k) < k.r)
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
  // Used to lead moving targets. A dash is too short to extrapolate.
  p.vx = p.boost ? 0 : clamp((p.x - from.x) / dt, -400, 400)
  p.vy = p.boost ? 0 : clamp((p.y - from.y) / dt, -400, 400)
}
export function launch(g, p, u) {
  if (!u.fire || p.cool || p.disc || p.stun) return
  const q = lockOn(g, p) || nearest(g, p)
  const angle = u.angle ?? (q ? throwAngle(p, q, 0.6) : Math.atan2(p.dy, p.dx))
  p.disc = { x: p.x, y: p.y, age: 0, angle }
  if (p.mega) p.disc.mega = true
  event(g, 'throw', p)
}
export function step(g, inputs) {
  if (g.over) return
  if (g.breakTime > 0) {
    // Clients receive rounded numbers, so a tiny rest must not remain.
    g.breakTime = g.breakTime > dt * 1.01 ? g.breakTime - dt : 0
    if (!g.breakTime) {
      if (g.champion >= 0) g.over = true
      else startRound(g)
    }
    return
  }
  g.t += dt
  g.events = g.events.filter((e) => g.t - e.t < 0.25)
  if (g.t < 0) {
    // A dash during the countdown does not wait for the start.
    for (const u of inputs) if (u) u.dash = u.emote = false
    return
  }
  const hits = new Map()
  const radius = safeRadius(g)
  g.pickups = g.pickups.filter((k) => dist(k, g.center) <= radius)
  if (g.pickups.length < 3 && g.t > g.next) {
    const free = spots.filter(
      ([x, y]) =>
        dist({ x, y }, g.center) < radius - 200 &&
        !g.pickups.some((k) => k.x === x && k.y === y),
    )
    if (free.length) {
      const [x, y] = free[Math.floor(Math.random() * free.length)]
      g.pickups.push({ x, y, kind: randomKind() })
    }
    g.next = g.t + 5
  }
  for (const [i, p] of g.ps.entries()) {
    if (!p.alive) continue
    const u = p.bot ? bot(g, p, i) : inputs[i] || empty()
    walk(g, p, u)
    const got = g.pickups.find((k) => dist(k, p) < 45)
    if (got) {
      if (got.kind === 'guard') p.guard = 1
      else if (got.kind === 'mega') p.mega = 8
      else p.power = 6
      event(g, 'power', p, p, -1, got.kind)
      g.pickups = g.pickups.filter((k) => k !== got)
    }
    launch(g, p, u)
    if (dist(p, g.center) > radius || radius === 0) hits.set(p, { by: -1 })
  }
  // Resolve the full simulation tick together. Opponents can knock each
  // other out simultaneously, including on the very last throw.
  for (const p of g.ps) if (p.alive && p.disc) fly(g, p, hits)
  clash(g)
  for (const [victim, hit] of hits) knockOut(g, victim, hit)
  closeRound(g)
}
