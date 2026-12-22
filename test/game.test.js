import test from 'node:test'
import assert from 'node:assert/strict'
import { step, game, empty, dt, bounds, cover } from '../public/game.js'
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
test('auto aim awards point and ends round at five', () => {
  const g = setup()
  g.ps[0].score = 4
  for (let i = 0; i < 30; i++) step(g, [{ ...empty(), fire: true }])
  assert.equal(g.ps[0].score, 5)
  assert.equal(g.over, true)
  const t = g.t
  step(g, [])
  assert.equal(g.t, t)
})
test('dash cooldown, pickup and timer', () => {
  const g = setup()
  const p = g.ps[0]
  g.pickup = { x: p.x, y: p.y }
  step(g, [{ ...empty(), dash: true }])
  assert.ok(p.power > 0 && p.dash > 0)
  assert.equal(g.pickup, null)
  const before = p.dash
  step(g, [{ ...empty(), dash: true }])
  assert.ok(p.dash < before)
  g.t = 90 - dt / 2
  step(g, [])
  assert.ok(g.over)
})
for (let i = 0; i < 4; i++)
  test('bounded simulation on arena ' + i, () => {
    const g = game(i, [])
    for (let n = 0; n < 3000 && !g.over; n++) {
      step(g, [])
      for (const p of g.ps)
        assert.ok(
          Math.abs(p.x) <= bounds.x &&
            Math.abs(p.y) <= bounds.y &&
            p.score <= 5,
        )
    }
    assert.ok(g.over)
  })

test('new arena extends past old limits and cover stops outbound shots', () => {
  const g = setup(),
    p = g.ps[0],
    b = cover[0][0]
  p.x = -510
  p.y = b.y
  for (let i = 0; i < 4; i++) step(g, [{ ...empty(), x: -1 }])
  assert.ok(p.x < -520)
  step(g, [{ ...empty(), fire: true, angle: 0 }])
  for (let i = 0; i < 11; i++) step(g, [])
  assert.ok(g.events.some((e) => e.type === 'spark'))
  for (let i = 0; i < 38; i++) step(g, [{ ...empty(), x: 1 }])
  assert.ok(p.x <= b.x - b.r - 25)
  assert.equal(p.disc, null)
})
