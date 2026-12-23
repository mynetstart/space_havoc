import test from 'node:test'
import assert from 'node:assert/strict'
import { names, colors, game, empty, step, dt } from '../public/game.js'
import { pack, unpack } from '../public/net.js'
import { side, alienShelf, alienCell } from '../public/layout.js'
import { advancePose, handoff, previewMotion } from '../public/motion.js'

test('each roster ID survives room snapshots without changing the simulation', () => {
  assert.deepEqual(names, [
    'Zipp',
    'Pip',
    'Nova',
    'Blaze',
    'Echo',
    'Luna',
    'Nori',
    'Rokk',
    'Lyra',
  ])
  assert.equal(new Set(colors).size, names.length)
  for (const [alien, name] of names.entries()) {
    const g = game(0, [{ alien }])
    assert.equal(g.ps[0].name, name)
    assert.equal(unpack(JSON.parse(pack(g))).ps[0].alien, alien)
    g.t = 0
    const before = g.ps[0].x
    step(g, [{ ...empty(), x: 1 }])
    assert.equal(g.ps[0].x - before, 300 * dt)
  }
})
test('nine shop and selection buttons fit without overlapping on wide and notched screens', () => {
  for (const left of [0, 62, 180, 240]) {
    Object.assign(side, { left, right: 240 - left })
    for (const slot of [alienShelf, alienCell]) {
      const cells = names.map((_, i) => slot(i))
      for (const [i, [x, y, w, h]] of cells.entries()) {
        assert.ok(
          x >= -left &&
            x + w <= 1280 + side.right &&
            y > 98 &&
            y + h < 711 &&
            w >= 120 &&
            h >= 155,
        )
        for (const [u, v, a, b] of cells.slice(i + 1))
          assert.ok(x + w < u || u + a < x || y + h < v || v + b < y)
      }
    }
  }
})
test('running is driven by travel, with equal stride timing across frame rates and no movement at rest', () => {
  for (const [alien] of names.entries()) {
    const phases = [30, 60, 120].map((hz) => {
      const r = { x: 0, y: 0, run: 0 }
      const p = { x: 0, y: 0, alien, dx: 1, dy: 0 }
      for (let i = 0; i < hz; i++) {
        p.x += 300 / hz
        advancePose(r, p, 1 / hz, true)
      }
      const phase = r.phase
      for (let i = 0; i < hz; i++) advancePose(r, p, 1 / hz, true)
      assert.equal(r.phase, phase)
      assert.ok(r.run < 0.001)
      return phase
    })
    assert.ok(phases.every((n) => Math.abs(phases[0] - n) < 1e-8))
  }
})
test('throw and catch attach visually to the hand and leave collision coordinates unchanged', () => {
  const r = { x: 0, y: 0, grip: { x: 38, y: -40 } }
  const p = {
    x: 0,
    y: 0,
    alien: 6,
    dx: 1,
    dy: 0,
    disc: { x: 0, y: 0, age: 0, angle: 0 },
  }
  assert.equal(handoff(p, r).x, 38)
  assert.equal(p.disc.x, 0)
  p.disc = { x: 230, y: 0, age: 0.3, angle: 0 }
  assert.equal(handoff(p, r), p.disc)
  p.disc = { x: 26, y: 0, age: 1, angle: Math.PI }
  const before = JSON.stringify(p)
  assert.ok(advancePose(r, p, 0.016, true).reach > 0.8)
  assert.equal(handoff(p, r).y, -40)
  assert.equal(advancePose(r, p, 0.016, false).reach, 0)
  assert.equal(JSON.stringify(p), before)
})
test('turntable toss, catch and run play in order, and respect reduced motion', () => {
  for (const [id] of names.entries()) {
    assert.equal(previewMotion(id, 0, true).toss, 0)
    assert.ok(previewMotion(id, 1.64, true).toss > 0.99)
    assert.ok(previewMotion(id, 2.12, true).receive > 0.6)
    assert.equal(previewMotion(id, 4, true).run, 1)
    assert.deepEqual(previewMotion(id, 4, false), { calm: true })
  }
})
