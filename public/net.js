import { walk, launch, fly, dt, dist, clamp } from './game.js'

// Change this when a tab with older code can no longer read the messages.
// A six-character client cannot render players with the new IDs.
export const protocol = 3

// The server sends 30 frames a second, so fighters travel as plain lists.
const fields = [
  'alien',
  'name',
  'skin',
  'bot',
  'emoji',
  'score',
  'kos',
  'alive',
  'x',
  'y',
  'vx',
  'vy',
  'dx',
  'dy',
  'shield',
  'stun',
  'dash',
  'boost',
  'emote',
  'cool',
  'power',
  'guard',
  'mega',
]
const places = ['x', 'y', 'vx', 'vy']
const round = (v, k) => (typeof v === 'number' ? Math.round(v * k) / k : v)
export function pack(g) {
  const { ps, sequence, next, ...rest } = g
  return JSON.stringify(
    {
      ...rest,
      ps: ps.map((p) => [
        ...fields.map((k) => round(p[k], places.includes(k) ? 10 : 1000)),
        p.disc && [p.disc.x, p.disc.y, p.disc.age, p.disc.angle, !!p.disc.mega],
      ]),
    },
    (_, v) => round(v, 1000),
  )
}
export function unpack(state) {
  return {
    ...state,
    ps: state.ps.map((list) => {
      const p = Object.fromEntries(fields.map((k, i) => [k, list[i]]))
      const d = list[fields.length]
      p.disc = d && { x: d[0], y: d[1], age: d[2], angle: d[3], mega: d[4] }
      return p
    }),
  }
}

// The server labels its state with the last tick of a player's controls that
// it contains, so the player can replay the ones that are still on the way.
// It also names the last tick it heard about, because a late message means that
// the label went on with old controls.
export function hear(u, m) {
  if (!Number.isInteger(m.n)) return
  u.heard = m.n
  // A repeated message changes nothing. Follow it only when far off.
  if (u.next == null || !m.same || Math.abs(m.n - u.next) > 2) u.next = m.n
}
export function count(u) {
  if (u.next != null) u.label = u.next++
}
export const labels = (inputs) =>
  inputs.map((u) => (u.label == null ? null : [u.label, u.heard]))
// Controls end with a round, but the count goes on.
export const keep = ({ label, next, heard }) => ({ label, next, heard })

const mix = (a, b, k) => a + (b - a) * k
const blend = (a, b, k) => ({ ...b, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) })
const copy = (p) => ({ ...p, disc: p.disc && { ...p.disc } })
// Shown at once, instead of when the server reports them.
const early = ['dash', 'throw']
const alone = (g, p) => ({ ...g, ps: [p], events: [], sequence: 0 })
// Where a disc will be after some time, without anybody in its way.
function ahead(g, owner, seconds) {
  const p = copy(owner),
    world = alone(g, p)
  let from = p.disc
  for (let left = seconds / dt; left > 0; left--) {
    from = { ...p.disc }
    fly(world, p, new Map())
    if (!p.disc) return null
    if (left < 1) return blend(from, p.disc, left)
  }
  return p.disc
}

// Rivals are shown slightly in the past, where their movement is known, which
// hides an uneven connection. The player's own fighter runs ahead of the
// server and is corrected gently when the server disagrees.
export function createNet(me, show) {
  const frames = [],
    lags = []
  let current = null, // The frame on display. Later ones wait in the list.
    latest = null,
    time = -Infinity,
    behind = null,
    goal = 0
  let mine = null,
    from = null,
    frozen = false,
    history = [],
    local = [],
    n = 0,
    acc = 0
  const offset = { x: 0, y: 0 }

  // The last tick that the server ran with the right controls.
  function known(label) {
    if (!label) return null
    const late = history.find((h) => h.news && h.n > label[1])
    return late ? Math.min(label[0], late.n - 1) : label[0]
  }
  function next() {
    current = frames.shift()
    show(current.state)
  }
  function spot() {
    const k = acc / dt
    return {
      x: mix(from.x, mine.x, k) + offset.x,
      y: mix(from.y, mine.y, k) + offset.y,
    }
  }
  // One tick of the player's own fighter, as the server will run it.
  function run(entry) {
    from = copy(mine)
    const g = latest.state
    const t = g.t + (entry.n - latest.ack) * dt
    if (t < 0) return []
    const world = {
      ...alone(g, mine),
      t,
      ps: [mine, ...g.ps.filter((_, i) => i !== me)],
    }
    walk(world, mine, { ...entry.u })
    launch(world, mine, entry.u)
    // Keep the aim. Rivals move before this tick is replayed.
    if (mine.disc && !mine.disc.age) entry.u.angle = mine.disc.angle
    const { events } = world
    if (mine.disc) fly(alone({ ...g, t }, mine), mine, new Map())
    return events
      .filter((e) => early.includes(e.type))
      .map((e) => ({ ...e, who: me }))
  }
  function correct() {
    const { state, ack } = latest,
      p = state.ps[me]
    if (ack == null) return
    // A knockout or the end of a round is shown when its frame comes up.
    if (!p.alive) {
      if (mine && !frozen) {
        const { x, y } = spot()
        mine = { ...mine, x: x - offset.x, y: y - offset.y }
        from = copy(mine)
      }
      frozen = true
      return
    }
    // The first correction starts from the place on display.
    const last = mine || { ...current.state.ps[me], round: current.state.round }
    const seen = last.round === state.round && (mine ? spot() : last)
    history = history.filter((h) => h.n > ack)
    mine = { ...copy(p), round: state.round }
    from = copy(mine)
    frozen = !!state.breakTime
    if (!frozen) for (const h of history) run(h)
    offset.x = offset.y = 0
    if (!seen) return
    const now = spot(),
      x = seen.x - now.x,
      y = seen.y - now.y
    // Slide to the right place. A dash that a laser stopped is 170 units off.
    if (Math.hypot(x, y) < 300) Object.assign(offset, { x, y })
  }

  return {
    get tick() {
      return n
    },
    get mine() {
      return mine && !frozen ? mine : null
    },
    receive({ at, acks, state }, now) {
      latest = { at: at * dt, ack: known(acks[me]), state: unpack(state) }
      frames.push(latest)
      // The quickest frames show the clock difference, the slow ones how
      // uneven the connection is.
      lags.push({ now, lag: now - latest.at })
      while (now - lags[0].now > 3) lags.shift()
      const sorted = lags.map((l) => l.lag).sort((a, b) => a - b)
      const spread = sorted[Math.floor(sorted.length * 0.93)] - sorted[0]
      goal = sorted[0] + clamp(spread + 0.036, 0.045, 0.25)
      if (behind == null || Math.abs(goal - behind) > 0.6) {
        behind = goal
        time = -Infinity
      }
      if (!current) next()
      // Do not fall behind in a hidden tab, or miss the end of a match.
      while (frames.length > 40 || (state.over && frames.length)) next()
      correct()
    },
    // Move to the present. Controls are read and sent once per tick. The
    // function that sends them returns true if they are new.
    advance(now, elapsed, read, send) {
      if (!current) return
      behind += (goal - behind) * Math.min(1, elapsed * 2.5)
      time = Math.max(time, now - behind)
      while (frames.length && frames[0].at <= time) next()
      const fade = Math.exp(-elapsed * 11)
      offset.x *= fade
      offset.y *= fade
      acc += Math.min(elapsed, 0.2)
      while (acc >= dt) {
        acc -= dt
        const entry = { n: ++n, u: read() }
        entry.news = send(n, entry.u)
        history.push(entry)
        if (history.length > 40) history.shift()
        if (mine && !frozen && latest.ack != null) local.push(...run(entry))
      }
    },
    scene() {
      const a = current.state,
        b = frames[0]?.state.round === a.round ? frames[0] : null
      const k = b && clamp((time - current.at) / (b.at - current.at), 0, 1)
      // Bridge a short gap with the last known speed.
      const over = b || a.breakTime ? 0 : clamp(time - current.at, 0, 0.1)
      const ps = a.ps.map((p, i) => {
        const q = b?.state.ps[i]
        if (!q) return { ...p, x: p.x + p.vx * over, y: p.y + p.vy * over }
        const d = p.disc,
          e = q.disc
        return {
          ...(dist(p, q) < 124 ? blend(q, p, 1 - k) : p),
          disc:
            d && e && e.age > d.age
              ? { ...blend(d, e, k), age: mix(d.age, e.age, k) }
              : d,
        }
      })
      const events = local
      local = []
      const p = ps[me]
      if (!mine || mine.round !== a.round || !p.alive)
        return { ...a, ps, local: events }
      // The server compares the player with discs that are further along than
      // the ones on display. Bring forward those that come close.
      const lead = clamp(
        latest.at + (n - 1 - latest.ack) * dt + acc - time,
        0,
        0.35,
      )
      const here = spot()
      for (const q of ps) {
        if (q === p || !q.disc || a.breakTime) continue
        const near = clamp((650 - dist(q.disc, here)) / 300, 0, 1)
        const grown = clamp(q.disc.age / 0.25, 0, 1)
        q.disc = ahead(a, q, lead * near * grown)
      }
      ps[me] = {
        ...mine,
        ...here,
        score: p.score,
        kos: p.kos,
        disc: ownDisc(p.disc, lead),
      }
      return {
        ...a,
        ps,
        local: events,
        // These already happened on this screen.
        events: a.events.filter((e) => e.who !== me || !early.includes(e.type)),
      }
    },
  }

  // A throw leaves the hand at once, then eases back to the time of the
  // rivals, so that it is seen to hit what it really hits.
  function ownDisc(there, lead) {
    const d = mine.disc
    if (!d || frozen) return there
    const here = {
      ...d,
      ...blend(from.disc || from, d, acc / dt),
      age: d.age - dt + acc,
    }
    here.x += offset.x
    here.y += offset.y
    const same = there && there.age <= d.age + 0.1
    if (!same) return d.age < lead + 0.3 ? here : there
    // Never slower than half speed, however long the way to the server is.
    const k = clamp((there.age - 0.05) / Math.max(0.35, lead * 2), 0, 1)
    return { ...blend(here, there, k), age: mix(here.age, there.age, k) }
  }
}
