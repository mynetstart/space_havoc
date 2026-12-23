import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { unpack, protocol } from '../public/net.js'
const origin = new URL(process.argv[2] || 'http://127.0.0.1:8787').origin
const all = []
async function until(fn) {
  for (let i = 0; i < 280; i++) {
    if (fn()) return
    await wait(50)
  }
  throw Error('Timeout: ' + fn.toString())
}
function join(name) {
  const ws = new WebSocket(
    origin.replace(/^http/, 'ws') + `/quick?v=${protocol}&name=${name}`,
    { headers: { Origin: origin } },
  )
  all.push(ws)
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.type === 'room') ws.room = m
    if (m.type === 'frame') ws.frame = unpack(m.state)
    if (m.error) throw Error(m.error)
  }
  ws.onerror = (e) => console.error(e.message)
  return ws
}
try {
  const a = join('TesterA')
  await until(() => a.room)
  assert.equal(a.room.host, null)
  assert.ok(a.room.quick && a.room.wait <= 6000)
  a.send('{"type":"start"}')
  await wait(220)
  assert.equal(a.frame, undefined)
  const team = [a, join('TesterB'), join('TesterC'), join('TesterD')]
  await until(() => team.every((p) => p.frame))
  const roster = a.frame.ps.map((p) => p.name)
  assert.equal(new Set(team.map((p) => p.room.id)).size, 4)
  for (const p of team) {
    assert.equal(p.frame.arena, a.frame.arena)
    assert.deepEqual(
      p.frame.ps.map((q) => q.name),
      roster,
    )
    assert.ok(p.frame.ps.every((q) => !q.bot))
  }
  console.log(
    'PASS public matchmaking: four clients, same arena, no host override',
  )
  const other = join('NextPlayer')
  await until(() => other.room)
  assert.equal(other.room.players.filter(Boolean).length, 1)
  const cancel = join('Cancel')
  await until(() => cancel.room)
  assert.equal(cancel.room.players.filter(Boolean).length, 2)
  cancel.close()
  await until(() => other.room.players.filter(Boolean).length === 1)
  await until(() => other.frame)
  assert.equal(other.frame.ps.filter((p) => p.bot).length, 3)
  assert.equal(other.frame.ps[other.room.id].name, 'NextPlayer')
  console.log(
    'PASS concurrent rounds, queue cancellation and filling three bot slots',
  )
} finally {
  for (const ws of all) ws.close()
}
