import test from 'node:test'
import assert from 'node:assert/strict'
import {
  step,
  game,
  empty,
  dt,
  bounds,
  cover,
  roundLimit,
  spots,
  bend,
  throwRange,
  lockOn,
  closeTime,
  safeRadius,
} from '../public/game.js'
function setup(arena = 0) {
  const g = game(arena, [
    { alien: 0 },
    { alien: 1 },
    { alien: 2 },
    { alien: 3 },
  ])
  g.t = 0
  for (const p of g.ps) p.cool = 0
  return g
}
test('disc returns to hand and can be thrown again', () => {
  const g = setup(),
    p = g.ps[0]
  step(g, [{ ...empty(), fire: true, angle: 0 }])
  assert.ok(p.disc)
  for (let i = 0; i < 55; i++) step(g, [])
  assert.equal(p.disc, null)
  step(g, [{ ...empty(), fire: true }])
  assert.ok(p.disc)
})
test('one disc knocks out an opponent until the next round without awarding a win', () => {
  const g = setup()
  g.ps[1].y = g.ps[0].y - 180
  step(g, [{ ...empty(), fire: true }])
  let hit
  for (let i = 0; i < 28; i++) {
    step(g, [])
    hit ||= g.events.find((e) => e.type === 'hit')
  }
  assert.equal(g.ps[1].alive, false)
  assert.equal(g.ps[0].kos, 1)
  assert.equal(g.ps[0].score, 0)
  // Clients cut the alien along the flight path, here almost straight up.
  assert.equal(hit.by, 0)
  assert.ok(Math.abs(hit.angle + Math.PI / 2) < 0.4)
  const p = g.ps[1],
    x = p.x
  for (let i = 0; i < 60; i++)
    step(g, [empty(), { ...empty(), x: 1, dash: true, fire: true }])
  assert.equal(p.x, x)
  assert.equal(p.disc, null)
  assert.ok(!p.alive)
})
function roundEnd(g, winner) {
  g.ps.forEach((p, i) => {
    p.alive = i === winner
  })
  g.t = 0
  step(g, [])
  assert.equal(g.winner, winner)
  assert.ok(g.breakTime > 0)
  for (let n = 0; n < 100 && g.breakTime; n++) step(g, [])
}
test('plays all three rounds and resets temporary state', () => {
  const g = setup()
  g.ps[0].power = 5
  roundEnd(g, 0)
  assert.equal(g.round, 2)
  assert.ok(g.ps.every((p) => p.alive && !p.disc && !p.power && !p.shield))
  roundEnd(g, 0)
  assert.equal(g.round, 3)
  assert.ok(!g.over)
  roundEnd(g, 2)
  assert.equal(g.champion, 0)
  assert.deepEqual(
    g.ps.map((p) => p.score),
    [2, 0, 1, 0],
  )
  assert.ok(g.over)
  const t = g.t
  step(g, [])
  assert.equal(g.t, t)
})
test('only tied leaders compete in extra rounds, including repeated ties', () => {
  const g = setup()
  for (const i of [0, 1, 2]) roundEnd(g, i)
  assert.equal(g.round, 4)
  assert.deepEqual(
    g.ps.map((p) => p.alive),
    [true, true, true, false],
  )
  for (let i = 0; i < 4; i++) roundEnd(g, -1)
  assert.equal(g.round, 8)
  assert.ok(!g.over && !g.ps[3].alive)
  roundEnd(g, 1)
  assert.ok(g.over)
  assert.equal(g.champion, 1)
})
test('simultaneous final hits give neither side the point', () => {
  const g = setup()
  g.ps[2].alive = g.ps[3].alive = false
  for (const i of [0, 1]) {
    const q = g.ps[1 - i]
    g.ps[i].disc = { x: q.x - 31, y: q.y, age: 0.1, angle: 0 }
  }
  step(g, [])
  assert.ok(g.ps.every((p) => !p.alive && p.score === 0))
  assert.equal(g.winner, -1)
  assert.ok(g.breakTime > 0)
})
test('dash cooldown, pickup and timer', () => {
  const g = setup()
  const p = g.ps[0]
  g.pickups = [{ x: p.x, y: p.y, kind: 'boost' }]
  step(g, [{ ...empty(), dash: true }])
  assert.ok(p.power > 0 && p.dash > 0)
  assert.equal(g.pickups.length, 0)
  const before = p.dash
  step(g, [{ ...empty(), dash: true }])
  assert.ok(p.dash < before)
  g.t = roundLimit(1) - 0.95
  Object.assign(g.ps[2], g.center)
  step(g, [])
  assert.equal(g.winner, 2)
  assert.equal(g.ps[2].score, 1)
  assert.ok(!p.alive && !g.over)
})
for (let i = 0; i < 4; i++)
  test('bounded simulation on arena ' + i, () => {
    const g = game(i, [])
    for (let n = 0; n < 20000 && !g.over; n++) {
      step(g, [])
      for (const p of g.ps)
        assert.ok(
          Math.abs(p.x) <= bounds.x &&
            Math.abs(p.y) <= bounds.y &&
            p.score <= 3,
        )
    }
    assert.ok(g.over)
  })

test('new arena extends past old limits and cover stops outbound shots', () => {
  const g = setup(),
    p = g.ps[0],
    b = cover[0][0]
  p.x = b.x - 320
  p.y = b.y
  for (let i = 0; i < 4; i++) step(g, [{ ...empty(), x: -1 }])
  assert.ok(p.x < b.x - 320)
  step(g, [{ ...empty(), fire: true, angle: 0 }])
  for (let i = 0; i < 10; i++) step(g, [])
  assert.ok(g.events.some((e) => e.type === 'spark'))
  for (let i = 0; i < 60; i++) step(g, [{ ...empty(), x: 1 }])
  assert.ok(p.x <= b.x - b.r - 25)
  assert.equal(p.disc, null)
})

test('idle players still produce one winner via the shrinking zone', () => {
  const g = setup()
  g.center = { x: 53, y: 84 }
  for (let i = 0; i < 7500 && !g.over; i++) step(g, [])
  assert.ok(g.over && g.champion >= 0)
  assert.equal(g.ps.filter((p) => p.score === g.ps[g.champion].score).length, 1)
})

test('opening lanes block automatic throws between stationary spawn points', () => {
  for (const map of [0, 1, 2, 3]) {
    const g = setup(map)
    step(
      g,
      g.ps.map(() => ({ ...empty(), fire: true })),
    )
    for (let i = 0; i < 35; i++) step(g, [])
    assert.ok(g.ps.every((p) => p.alive && !p.disc))
  }
})

// Two rivals in the open, away from bumpers and hazards.
function duel(distance = 400) {
  const g = setup()
  const [p, q] = g.ps
  g.ps[2].alive = g.ps[3].alive = false
  g.pickups = []
  Object.assign(p, { x: -distance / 2, y: 95 })
  Object.assign(q, { x: distance / 2, y: 95 })
  return { g, p, q }
}
test('throws aimed at a distant point land there despite the curve', () => {
  for (const d of [200, 400, 460]) {
    const { g, p, q } = duel(d)
    step(g, [{ ...empty(), fire: true, angle: -bend(d, throwRange(p)) }])
    for (let i = 0; i < 20; i++) step(g, [])
    assert.equal(q.alive, false, 'distance ' + d)
  }
})
test('automatic throws ignore rivals behind cover and lead moving ones', () => {
  const g = setup(),
    [p, near, far] = g.ps,
    b = cover[0][0]
  g.ps[3].alive = false
  Object.assign(p, { x: b.x - 150, y: b.y })
  Object.assign(near, { x: b.x + 150, y: b.y })
  Object.assign(far, { x: b.x - 150, y: b.y + 330 })
  assert.equal(lockOn(g, p), far)
  const { g: h, p: a, q } = duel(400)
  q.vy = 300
  step(h, [{ ...empty(), fire: true }])
  const lead = a.disc.angle
  q.vy = -300
  a.disc = null
  a.cool = 0
  step(h, [{ ...empty(), fire: true }])
  assert.ok(lead > a.disc.angle)
})
test('a guard absorbs exactly one disc but not the zone', () => {
  const { g, p, q } = duel()
  q.guard = 1
  p.disc = { x: q.x - 45, y: q.y, age: 0.1, angle: 0 }
  step(g, [])
  assert.ok(q.alive && !q.guard && q.shield > 0)
  q.shield = 0
  p.disc = { x: q.x - 45, y: q.y, age: 0.1, angle: 0 }
  step(g, [])
  assert.equal(q.alive, false)
  assert.equal(p.kos, 1)
  const z = setup()
  z.ps[0].guard = 1
  z.t = roundLimit(1)
  step(z, [])
  assert.equal(z.ps[0].alive, false)
})
test('dashing through a disc survives and refunds the dash once', () => {
  const { g, p, q } = duel()
  p.disc = { x: q.x - 45, y: q.y, age: 0.1, angle: 0 }
  step(g, [empty(), { ...empty(), y: 1, dash: true }])
  assert.ok(q.alive && q.dash <= 0.6)
  assert.equal(g.events.filter((e) => e.type === 'dodge').length, 1)
})
test('outbound discs that meet are both turned back', () => {
  const { g, p, q } = duel()
  p.disc = { x: -40, y: 95, age: 0.1, angle: 0 }
  q.disc = { x: 40, y: 95, age: 0.1, angle: Math.PI }
  step(g, [])
  assert.ok(g.events.some((e) => e.type === 'clash'))
  for (let i = 0; i < 40; i++) step(g, [])
  assert.ok(p.alive && q.alive && !p.disc && !q.disc)
})
test('bumpers leave spawns, pickups and passages clear', () => {
  for (const [a, list] of cover.entries()) {
    const g = game(a, [])
    const points = [...g.ps, ...g.pickups, ...spots.map(([x, y]) => ({ x, y }))]
    for (const [i, b] of list.entries()) {
      for (const p of points)
        assert.ok(Math.hypot(p.x - b.x, p.y - b.y) > b.r + 45, 'arena ' + a)
      for (const o of list.slice(i + 1))
        assert.ok(Math.hypot(o.x - b.x, o.y - b.y) > b.r + o.r + 60)
      assert.ok(Math.abs(b.y) + b.r + 25 < bounds.y)
      assert.ok(Math.abs(b.x) + b.r + 25 < bounds.x)
    }
  }
})
test('the zone covers the whole field until it starts to close', () => {
  for (let i = 0; i < 40; i++) {
    const g = game(i % 4, [])
    g.t = roundLimit(1) - closeTime
    const far = Math.hypot(
      bounds.x + Math.abs(g.center.x),
      bounds.y + Math.abs(g.center.y),
    )
    assert.ok(safeRadius(g) > far)
  }
})
