import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { protocol } from '../public/net.js'

const origin = new URL(process.argv[2] || 'http://127.0.0.1:8787').origin
const sockets = []
async function until(ok, hint) {
  for (let i = 0; i < 180; i++) {
    if (ok()) return
    await wait(60)
  }
  throw Error('Timed out: ' + hint)
}
async function session() {
  const res = await fetch(origin + '/friends/session', {
    method: 'POST',
    headers: { Origin: origin },
  })
  assert.equal(res.status, 204)
  const set = res.headers.get('set-cookie')
  assert.ok(set?.includes('HttpOnly') && set.includes('SameSite=Strict'))
  return set.split(';')[0]
}
async function open(path, cookie) {
  const ws = new WebSocket(origin.replace(/^http/, 'ws') + path, {
    headers: { Origin: origin, Cookie: cookie },
  })
  sockets.push(ws)
  ws.messages = []
  ws.onmessage = (e) => {
    if (e.data === 'pong') {
      ws.pong = true
      return
    }
    const m = JSON.parse(e.data)
    ws.messages.push(m)
    ws[m.type] = m
  }
  ws.onerror = (e) => console.error(e.message)
  ws.s = (type, to) => ws.send(JSON.stringify({ type, to }))
  await until(() => ws.readyState === 1, 'socket ' + path)
  return ws
}
async function profile(cookie, name, roster = 9) {
  const ws = await open('/friends', cookie)
  ws.status = (status) =>
    ws.send(
      JSON.stringify({
        type: 'profile',
        name,
        alien: name === 'Pilot A' ? 8 : 6,
        roster,
        status,
      }),
    )
  ws.status('Online')
  await until(() => ws.contacts, 'initial contacts')
  ws.id = ws.contacts.id
  ws.find = (other) => ws.contacts.list.find((p) => p.id === other.id)
  return ws
}
try {
  const aKey = await session(),
    bKey = await session(),
    cKey = await session()
  const a = await profile(aKey, 'Pilot A'),
    b = await profile(bKey, 'Pilot B'),
    c = await profile(cKey, 'Pilot C')
  assert.notEqual(a.id, b.id)
  a.send('ping')
  await until(() => a.pong, 'automatic pong')
  a.s('add', a.id)
  await until(() => a.notice?.message.includes('own code'), 'self rejected')
  a.s('add', c.id)
  await until(() => c.find(a)?.kind === 'received', 'request to cancel')
  a.s('remove', c.id)
  await until(() => !a.find(c) && !c.find(a), 'cancel request')
  a.s('add', b.id)
  await until(
    () => a.find(b)?.kind === 'sent' && b.find(a)?.kind === 'received',
    'pending',
  )
  assert.equal(a.find(b).status, undefined)
  a.s('accept', b.id)
  await until(
    () => a.notice?.message.includes('unavailable'),
    'sender cannot self-approve',
  )
  b.s('remove', a.id)
  await until(() => !a.find(b) && !b.find(a), 'decline')
  b.close()
  await wait(350)
  a.s('add', b.id)
  await until(() => a.find(b)?.kind === 'sent', 'offline request')
  const other = await profile(bKey, 'Pilot B')
  assert.equal(b.id, other.id)
  await until(() => other.find(a)?.kind === 'received', 'persisted request')
  other.s('accept', a.id)
  await until(
    () => a.find(b)?.status === 'Online' && other.find(a)?.status === 'Online',
    'online friends',
  )
  assert.equal(other.find(a).alien, 8)
  assert.equal(a.find(other).alien, 6)
  const duplicate = await profile(bKey, 'Pilot B', null)
  assert.equal(duplicate.find(a).alien, 0)
  other.close()
  await wait(450)
  assert.equal(a.find(b).status, 'Online')
  duplicate.close()
  await until(() => a.find(b)?.status === 'Offline', 'last connection closed')
  const room = crypto.randomUUID().slice(0, 6).toUpperCase()
  const r = await open(
    '/room/' + room + '?create=1&arena=2&v=' + protocol,
    aKey,
  )
  await until(() => r.room, 'room created')
  a.status('In lobby')
  r.s('invite', b.id)
  await until(
    () => r.inviteResult?.message === 'Friend unavailable',
    'offline refused',
  )
  await wait(900)
  const z = await profile(bKey, 'Pilot B')
  await until(
    () => a.find(b)?.status === 'Online' && z.find(a)?.kind === 'friend',
    'restored friends',
  )
  console.log(
    'PASS friend code, pending privacy, reject, approve, offline requests, multiple tabs and presence',
  )
  z.status('Playing')
  await until(
    () => a.find(b)?.status === 'Playing' && z.find(a)?.status === 'In lobby',
    'busy',
  )
  r.s('invite', c.id)
  await until(
    () => r.inviteResult?.message === 'Add this friend first',
    'non-friend refused',
  )
  assert.equal(c.invite, undefined)
  await wait(900)
  r.s('invite', z.id)
  await until(
    () => r.inviteResult?.message === 'Friend unavailable',
    'busy refused',
  )
  assert.equal(z.invite, undefined)
  z.status('Online')
  await until(() => a.find(z)?.status === 'Online', 'ready')
  await wait(900)
  r.s('invite', z.id)
  await until(
    () => z.invite && r.inviteResult?.message === '',
    'invite received',
  )
  assert.equal(z.invite.code, room)
  assert.equal(z.invite.arena, 2)
  assert.equal(z.invite.ttl, 45000)
  assert.equal(z.invite.from, a.id)
  const guest = await open('/room/' + z.invite.code + '?v=' + protocol, bKey)
  await until(
    () => guest.room && r.room.players.filter(Boolean).length === 2,
    'join',
  )
  r.s('start')
  await until(() => guest.frame && r.frame, 'connected in match')
  r.s('invite', z.id)
  await until(
    () => r.inviteResult?.message === 'Room unavailable',
    'no mid-game invites',
  )
  a.s('remove', b.id)
  await until(() => !z.find(a) && !a.find(b), 'unfriend')
  console.log(
    'PASS friend-only invites, busy rejection, private room join, match start and unfriend',
  )
} finally {
  for (const ws of sockets) if (ws.readyState === 1) ws.close()
}
