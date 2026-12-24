import { DurableObject } from 'cloudflare:workers'
import { discId } from './public/discs.js'
import { session, hub, identity } from './friends.js'
import { redeem } from './redeem.js'
import { rivals } from './rivals.js'
export { Friends } from './friends.js'
import { game, step, dt, empty, clamp, names } from './public/game.js'
import { pack, hear, count, labels, keep, protocol } from './public/net.js'

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    const quick = url.pathname === '/quick'
    const friends = url.pathname === '/friends'
    const post = { '/friends/session': session, '/redeem': redeem }[
      url.pathname
    ]
    if (post) {
      if (req.method !== 'POST' || req.headers.get('Origin') !== url.origin)
        return new Response('Invalid request', { status: 403 })
      return post(req, env)
    }
    if (!friends && !quick && !url.pathname.startsWith('/room/'))
      return env.ASSETS.fetch(req)
    const code = url.pathname.slice(6)
    if (!friends && !quick && !/^[A-Z0-9]{6}$/.test(code))
      return new Response('Invalid room', { status: 400 })
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('WebSocket required', { status: 426 })
    if (req.headers.get('Origin') !== url.origin)
      return new Response('Invalid origin', { status: 403 })
    if (friends) return hub(env).fetch(req)
    const room = (key) => env.ROOMS.get(env.ROOMS.idFromName(key))
    if (!quick) return room(code).fetch(req)
    // Only the pool pointer is shared. Each match runs on a separate object.
    const pool = room('quick:pool')
    let last = null
    for (let i = 0; i < 5; i++) {
      last = await pool.findGame(last)
      const res = await room(last).fetch(req.clone())
      if (res.status !== 409) return res
      await res.body?.cancel()
    }
    return new Response('Please try again', { status: 503 })
  },
}

function choice(s, max) {
  const n = Number(s)
  return Number.isInteger(n) && n >= 0 && n < max ? n : 0
}
export class ArenaRoom extends DurableObject {
  members = new Map()
  inputs = []
  match = null
  host = 0
  arena = 0
  timer = null
  idle = null

  // RPC used internally by the Worker. Simultaneous retries must rotate the
  // old room only once, or players joining together would get split up.
  findGame(previous) {
    if (!this.openRoom || this.openRoom === previous) {
      this.openRoom = 'quick:' + crypto.randomUUID()
    }
    return this.openRoom
  }

  fetch(req) {
    const quick = new URL(req.url).pathname === '/quick'
    if (
      quick &&
      (this.match ||
        this.members.size >= 4 ||
        (this.deadline && Date.now() >= this.deadline))
    )
      return new Response(null, { status: 409 })
    const opt = new URL(req.url).searchParams
    const creating = quick ? this.members.size === 0 : opt.has('create')
    const pair = new WebSocketPair()
    const sock = pair[1]
    sock.accept()
    const response = new Response(null, { status: 101, webSocket: pair[0] })
    const refuse = (error) => {
      sock.send(JSON.stringify({ error }))
      sock.close(1000, 'Unavailable')
      return response
    }
    if (opt.get('v') !== String(protocol))
      return refuse('Refresh the page to update')
    if (creating && this.members.size) return refuse('Code already taken')
    if (!creating && !this.members.size) return refuse('Room not found')
    if (this.match && !this.match.over) return refuse('Match in progress')
    if (this.members.size >= 4) return refuse('Room full')
    const id = [0, 1, 2, 3].find((i) => !this.members.has(i))
    if (creating) {
      this.host = id
      this.quick = quick
      this.arena = quick
        ? Math.floor(Math.random() * 4)
        : choice(opt.get('arena'), 4)
      if (quick) {
        this.deadline = Date.now() + 6000
        this.countdown = setTimeout(() => {
          if (this.members.size && !this.match) this.start()
        }, 6000)
      }
    }
    let alien = choice(opt.get('alien'), names.length)
    while ([...this.members.values()].some((m) => m.player.alien === alien))
      alien = (alien + 1) % names.length
    const name =
      (opt.get('name') || '')
        .replace(/[^A-Za-z0-9 _-]/g, '')
        .trim()
        .slice(0, 12) || names[alien]
    const player = {
      name,
      alien,
      skin: discId(opt.get('skin')),
      emoji: choice(opt.get('emoji'), 3),
    }
    const member = { sock, player, requests: 0, since: Date.now() }
    if (!quick) member.credential = identity(req)
    this.members.set(id, member)
    this.inputs[id] = empty()
    sock.addEventListener('message', (e) => {
      if (this.members.get(id) !== member) return
      if (Date.now() - member.since > 1000) {
        member.since = Date.now()
        member.requests = 0
      }
      if (
        ++member.requests > 65 ||
        typeof e.data !== 'string' ||
        e.data.length > 256
      )
        return
      let m
      try {
        m = JSON.parse(e.data)
      } catch {
        return
      }
      if (!m || typeof m !== 'object') return
      if (!quick && m.type === 'invite' && typeof m.to === 'string') {
        this.inviteFriend(id, member, m.to, new URL(req.url).pathname.slice(6))
        return
      }
      if (!quick && m.type === 'start' && id === this.host && !this.timer)
        this.start()
      if (m.type === 'move' && this.timer) {
        const u = this.inputs[id]
        hear(u, m)
        if (!this.match.ps[id].alive || this.match.breakTime) return
        u.updated = Date.now()
        u.x = Number.isFinite(m.x) ? clamp(m.x, -1, 1) : 0
        u.y = Number.isFinite(m.y) ? clamp(m.y, -1, 1) : 0
        u.fire = !!m.fire
        u.dash ||= !!m.dash
        u.emote ||= !!m.emote
        u.angle = Number.isFinite(m.angle)
          ? clamp(m.angle, -Math.PI, Math.PI)
          : undefined
      }
    })
    const leave = () => {
      if (this.members.get(id) !== member) return
      this.members.delete(id)
      if (this.match && !this.match.over) this.match.ps[id].bot = true
      if (!this.members.size) {
        clearInterval(this.timer)
        clearTimeout(this.idle)
        clearTimeout(this.countdown)
        this.deadline = 0
        this.match = this.timer = null
      } else {
        if (this.host === id) this.host = this.members.keys().next().value
        this.lobby()
      }
    }
    sock.addEventListener('close', () => {
      leave()
      try {
        sock.close()
      } catch {}
    })
    sock.addEventListener('error', leave)
    this.lobby()
    if (quick) {
      if (this.members.size === 4) this.start()
    } else if (!this.timer) this.expiry()
    return response
  }
  async inviteFriend(id, member, to, code) {
    const result = (message) => {
      try {
        member.sock.send(JSON.stringify({ type: 'inviteResult', to, message }))
      } catch {}
    }
    if (this.timer || this.members.size >= 4) return result('Room unavailable')
    if (member.nextInvite > Date.now()) return result('Wait a moment')
    if (member.invited?.get(to) > Date.now()) return result('Already invited')
    member.nextInvite = Date.now() + 800
    try {
      const key = await member.credential
      if (this.members.get(id) !== member || this.timer) return
      const message = await hub(this.env).invite(key, to, code, this.arena)
      if (!message) {
        member.invited ??= new Map()
        member.invited.set(to, Date.now() + 15000)
        if (!this.timer && this.members.size) this.expiry()
      }
      result(message)
    } catch {
      result('Could not send invite')
    }
  }
  roster() {
    return [0, 1, 2, 3].map((i) => this.members.get(i)?.player ?? null)
  }
  lobby() {
    for (const [id, m] of this.members) {
      try {
        m.sock.send(
          JSON.stringify({
            type: 'room',
            id,
            host: this.quick ? null : this.host,
            quick: this.quick,
            wait: this.quick ? Math.max(0, this.deadline - Date.now()) : 0,
            players: this.roster(),
            arena: this.arena,
          }),
        )
      } catch {}
    }
  }
  expiry() {
    clearTimeout(this.idle)
    this.idle = setTimeout(() => {
      for (const m of this.members.values()) m.sock.close(1000, 'Room expired')
    }, 180000)
  }
  start() {
    clearTimeout(this.countdown)
    clearTimeout(this.idle)
    const players = this.roster()
    this.match = game(this.arena, players, rivals(players))
    this.inputs = [empty(), empty(), empty(), empty()]
    let last = Date.now(),
      acc = 0,
      tick = 0
    this.timer = setInterval(() => {
      const now = Date.now()
      acc += Math.min(250, now - last) / 1000
      last = now
      // Drop stuck controls after a backgrounded tab stops sending input.
      for (const u of this.inputs) {
        if (u.updated && now - u.updated > 700)
          Object.assign(u, empty(), {
            angle: undefined,
            emote: false,
            updated: 0,
          })
      }
      const before = tick
      while (acc >= dt) {
        const round = this.match.round
        step(this.match, this.inputs)
        this.inputs.forEach(count)
        if (round !== this.match.round)
          this.inputs = this.inputs.map((u) => ({ ...empty(), ...keep(u) }))
        acc -= dt
        tick++
      }
      if (tick > before) {
        const acks = JSON.stringify(labels(this.inputs))
        const msg = `{"type":"frame","at":${tick},"acks":${acks},"state":${pack(this.match)}}`
        for (const m of this.members.values()) {
          try {
            m.sock.send(msg)
          } catch {}
        }
      }
      if (this.match.over) {
        clearInterval(this.timer)
        this.timer = null
        if (this.quick) {
          for (const m of this.members.values())
            m.sock.close(1000, 'Round complete')
        } else this.expiry()
      }
    }, 33)
  }
}
