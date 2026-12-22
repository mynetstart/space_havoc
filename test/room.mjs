import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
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
    origin.replace(/^http/, 'ws') + '/room/' + code + '?' + query,
    { headers: { Origin: origin } },
  )
  all.push(ws)
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.error) ws.failure = m.error
    if (m.type === 'room') ws.lobby = m
    if (m.type === 'frame') ws.frame = m.state
  }
  ws.onerror = (e) => console.error(e.message)
  await until(() => ws.lobby || ws.failure)
  return ws
}
try {
  const a = await connect('create=1&name=A&arena=2')
  const b = await connect('name=B')
  await until(() => a.lobby.players[1])
  assert.equal(b.lobby.id, 1)
  assert.notEqual(b.lobby.players[1].alien, b.lobby.players[0].alien)
  b.send('{"type":"start"}')
  await wait(240)
  assert.equal(a.frame, undefined)
  a.send('{"type":"start"}')
  await until(() => b.frame && a.frame)
  assert.equal(a.frame.arena, 2)
  assert.equal(b.frame.ps[0].name, 'A')
  assert.equal((await connect('name=C')).failure, 'Match in progress')
  b.send('{"type":"move","x":1,"y":0,"fire":true,"score":5}')
  await until(() => a.frame.t > 0.5 && b.frame.t > 0.5)
  for (const ws of [a, b]) {
    assert.ok(ws.frame.ps[1].x > -215)
    assert.ok(ws.frame.ps[1].score < 5)
    assert.equal(ws.frame.ps[2].bot, true)
  }
  a.close()
  await until(() => b.lobby.host === 1 && b.frame.ps[0].bot)
  console.log(
    'PASS room join, authority, match sync, late join rejection, host migration and bot takeover',
  )
} finally {
  for (const ws of all) ws.close()
}
