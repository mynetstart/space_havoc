import assert from 'node:assert/strict'
import test from 'node:test'
import { game, step, dt, empty, cover } from '../public/game.js'
import { createNet, pack, unpack, hear, count, labels } from '../public/net.js'

// A server and one player on a slow, uneven connection, in simulated time.
// Rivals stand still unless the plan moves them.
function match({ delay = 0.05, jitter = 0.03, plan, seconds = 4, setup }) {
  const g = game(
    0,
    [1, 2, 3, 4].map((alien) => ({ alien, name: 'P' + alien })),
  )
  g.t = -0.4
  g.pickups = []
  g.next = 99
  setup?.(g)
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pipe = () => {
    const list = []
    let last = 0
    return {
      add(now, m) {
        last = Math.max(last, now + delay + random() * jitter)
        list.push([last, m])
      },
      take(now) {
        const n = list.findIndex(([at]) => at > now)
        return list.splice(0, n < 0 ? list.length : n).map(([, m]) => m)
      },
    }
  }
  const up = pipe(),
    down = pipe()
  const inputs = [0, 1, 2, 3].map(empty)
  const net = createNet(0, () => {})
  const log = []
  let tick = 0,
    held = ''
  for (let f = 0; f < seconds * 60; f++) {
    const now = f / 60
    for (const m of up.take(now)) {
      const u = inputs[0]
      hear(u, m)
      Object.assign(u, { x: m.x, y: m.y, fire: m.fire, angle: m.angle })
      u.dash ||= m.dash
    }
    while (tick * dt <= now) {
      plan.server?.(g, inputs)
      step(g, inputs)
      inputs.forEach(count)
      tick++
      const acks = JSON.parse(JSON.stringify(labels(inputs)))
      down.add(now, { at: tick, acks, state: JSON.parse(pack(g)) })
    }
    for (const m of down.take(now)) net.receive(m, now)
    net.advance(
      now,
      1 / 60,
      () => ({ ...empty(), ...plan.controls?.(now) }),
      (n, u) => {
        const text = JSON.stringify(u)
        const same = text === held && !u.dash
        if (!same || n % 7 === 0) up.add(now, { n, same, ...u })
        held = text
        return !same
      },
    )
    if (net.tick && f > 12) {
      const s = net.scene()
      const real = g.ps.map((p) => ({ x: p.x, y: p.y }))
      log.push({ now, me: s.ps[0], ps: s.ps, local: s.local, real })
    }
  }
  return { log, g }
}
const travel = (log, i) =>
  log.slice(1).map((b, k) => {
    const a = log[k]
    return Math.hypot(b.ps[i].x - a.ps[i].x, b.ps[i].y - a.ps[i].y)
  })
const open = (g) => {
  Object.assign(g.ps[0], { x: -200, y: 95 })
  Object.assign(g.ps[1], { x: 900, y: 560 })
  Object.assign(g.ps[2], { x: -900, y: 560 })
  Object.assign(g.ps[3], { x: 900, y: -560 })
}

test('a packed frame holds everything a client shows', () => {
  const g = game(2, [{ alien: 4, name: 'Zed', skin: 12, emoji: 1 }])
  for (let i = 0; i < 90; i++) step(g, [{ ...empty(), x: 1, fire: true }])
  const text = pack(g),
    back = unpack(JSON.parse(text))
  assert.ok(text.length < 1000, text.length + ' bytes')
  assert.deepEqual(back.maps, g.maps)
  for (const [i, p] of g.ps.entries()) {
    for (const k of ['alien', 'name', 'skin', 'bot', 'emoji', 'alive'])
      assert.equal(back.ps[i][k], p[k])
    assert.ok(Math.abs(back.ps[i].x - p.x) < 0.06)
    assert.equal(!!back.ps[i].disc, !!p.disc)
  }
})

test('controls respond at once on a slow connection and stay correct', () => {
  const { log } = match({
    delay: 0.09,
    jitter: 0.05,
    setup: open,
    seconds: 5,
    plan: {
      controls: (t) =>
        t > 1 && t < 1.8
          ? { x: 1 }
          : t > 2.2 && t < 3
            ? { x: -0.6, y: 0.5 }
            : {},
    },
  })
  const start = log.findIndex((s) => s.now > 1)
  const moved = log.findIndex(
    (s, i) => i > start && s.me.x > log[start].me.x + 3,
  )
  assert.ok(moved - start <= 4, moved - start + ' frames until movement')
  // At rest both sides agree, and corrections never look like a jump.
  const end = log.at(-1)
  assert.ok(Math.hypot(end.me.x - end.real[0].x, end.me.y - end.real[0].y) < 1)
  assert.ok(end.me.x - log[start].me.x > 60)
  assert.ok(
    Math.max(...travel(log, 0)) < 12,
    'smooth ' + Math.max(...travel(log, 0)),
  )
})

test('a dash and a throw are shown at once and only once', () => {
  let pressed = false
  const { log } = match({
    delay: 0.1,
    setup: open,
    plan: {
      controls(t) {
        const dash = !pressed && t > 1
        pressed ||= dash
        return {
          x: 1,
          dash,
          fire: t > 2 && t < 2.1,
          angle: t > 2 ? 0.3 : undefined,
        }
      },
    },
  })
  for (const [type, at] of [
    ['dash', 1],
    ['throw', 2],
  ]) {
    const shown = log.filter((s) => s.local.some((e) => e.type === type))
    assert.equal(shown.length, 1, type)
    assert.ok(shown[0].now - at < 0.07, type + ' after ' + (shown[0].now - at))
  }
  const first = log.findIndex((s) => s.me.disc)
  assert.ok(log[first].now < 2.07)
  // The disc flies on without a break or a step back until it returns.
  const flight = log.slice(first, first + 34)
  assert.ok(flight.every((s) => s.me.disc))
  flight.slice(1).forEach((s, i) => {
    const a = flight[i].me.disc,
      b = s.me.disc
    assert.ok(b.age >= a.age && b.x > a.x, 'forward at ' + i)
    assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 26)
  })
})

test('a dash whose message is late does not pull the player back', () => {
  let pressed = 0
  const { log, g } = match({
    delay: 0.08,
    jitter: 0.12,
    seconds: 8,
    setup: open,
    plan: {
      // Keep the laser out of it. A stun really does cancel a dash.
      server: (g) => (g.ps[0].shield = 1),
      controls(t) {
        const dash = t > 1 + pressed * 3
        if (dash) pressed++
        const x = Math.floor(t / 0.65) % 2 ? 1 : -1
        return { x, y: x * 0.2, dash }
      },
    },
  })
  assert.ok(pressed >= 3 && g.ps[0].alive)
  // A dash covers 16 units per frame. A cancelled one would jump by 150.
  assert.ok(Math.max(...travel(log, 0)) < 40, Math.max(...travel(log, 0)) + '')
})

test('rivals move evenly although packets arrive unevenly', () => {
  const { log } = match({
    delay: 0.05,
    jitter: 0.05,
    setup(g) {
      open(g)
      Object.assign(g.ps[1], { x: -400, y: 560, bot: false })
    },
    plan: { server: (g, inputs) => (inputs[1].x = 1) },
  })
  const steps = travel(log, 1).slice(90, -5)
  assert.ok(
    Math.min(...steps) > 2.5 && Math.max(...steps) < 7.5,
    [Math.min(...steps), Math.max(...steps)].join(),
  )
})

test('walls and stuns are predicted without a fight over the position', () => {
  const b = cover[0][0]
  const { log } = match({
    setup(g) {
      open(g)
      Object.assign(g.ps[0], { x: b.x - 180, y: b.y + 4 })
    },
    plan: { controls: (t) => (t > 0.7 ? { x: 1 } : {}) },
  })
  assert.ok(Math.max(...travel(log, 0)) < 12)
  for (const s of log)
    assert.ok(Math.hypot(s.me.x - b.x, s.me.y - b.y) > b.r + 14)
})

test('each round of a match uses another arena', () => {
  for (let first = 0; first < 4; first++) {
    const g = game(first, [])
    const seen = [g.arena]
    for (let n = 0; n < 9000 && !g.over && seen.length < 3; n++) {
      const round = g.round
      step(g, [])
      if (g.round !== round) seen.push(g.arena)
    }
    assert.equal(seen[0], first)
    assert.equal(new Set(seen).size, 3)
    assert.equal(new Set(g.maps).size, 4)
  }
})
