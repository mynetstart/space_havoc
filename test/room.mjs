import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { unpack, protocol } from '../public/net.js'
const origin = new URL(process.argv[2] || 'http://127.0.0.1:8787').origin
const code = crypto.randomUUID().slice(0, 6).toUpperCase()
const all = []
async function until(ok) {
  for (let i = 0; i < 160; i++) {
    if (ok()) return
    await wait(50)
  }
  throw Error('Timed out waiting for room state')
}
async function connect(query) {
  const ws = new WebSocket(
    origin.replace(/^http/, 'ws') + `/room/${code}?v=${protocol}&${query}`,
    { headers: { Origin: origin } },
  )
  all.push(ws)
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.error) ws.failure = m.error
    if (m.type === 'room') ws.lobby = m
    if (m.type === 'frame') {
      ws.frame = unpack(m.state)
      // Observe the motion over time, even if another handshake takes seconds.
      if (ws.frame.ps[1].x > -650) ws.moved = true
    }
  }
  ws.onerror = (e) => console.error(e.message)
  await until(() => ws.lobby || ws.failure)
  return ws
}
try {
  const a = await connect('create=1&name=A&arena=0&skin=12&alien=8')
  const b = await connect('name=B&skin=7&alien=6')
  const c = await connect('name=C&skin=13&alien=6')
  const d = await connect('name=D&skin=6&alien=9')
  const players = [a, b, c, d]
  await until(() => a.lobby.players.every(Boolean))
  assert.deepEqual(
    a.lobby.players.map((p) => p.alien),
    [8, 6, 7, 0],
  )
  assert.equal(new Set(a.lobby.players.map((p) => p.alien)).size, 4)
  assert.deepEqual(
    a.lobby.players.map((p) => p.skin),
    [12, 7, 0, 6],
  )
  assert.equal((await connect('name=Fifth')).failure, 'Room full')
  assert.equal(b.lobby.id, 1)
  assert.notEqual(b.lobby.players[1].alien, b.lobby.players[0].alien)
  b.send('{"type":"start"}')
  await wait(240)
  assert.equal(a.frame, undefined)
  a.send('{"type":"start"}')
  await until(() => b.frame && a.frame)
  assert.equal(a.frame.arena, 0)
  assert.deepEqual(
    b.frame.ps.map((p) => p.alien),
    [8, 6, 7, 0],
  )
  assert.equal(b.frame.ps[0].name, 'A')
  await until(() => b.frame.t >= 0)
  b.send('{"type":"move","x":1,"y":0,"score":5}')
  await until(() => players.every((ws) => ws.moved))
  b.send('{"type":"move","x":0,"y":0}')
  for (const ws of players) {
    assert.deepEqual(
      ws.frame.ps.map((p) => p.skin),
      [12, 7, 0, 6],
    )
    assert.equal(ws.frame.ps[1].score, 0)
    assert.equal(ws.frame.ps[2].bot, false)
  }
  assert.equal((await connect('name=Late')).failure, 'Match in progress')
  a.close()
  await until(() => b.lobby.host === 1 && b.frame.ps[0].bot)
  console.log(
    'PASS four-player room, capacity, authority, match sync, late join rejection, host migration and bot takeover',
  )
} finally {
  for (const ws of all) ws.close()
}
