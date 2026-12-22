import { DurableObject } from 'cloudflare:workers'
import { game, step, dt, empty, clamp, names } from './public/game.js'

export default {
  fetch(req, env) {
    const url = new URL(req.url)
    if (!url.pathname.startsWith('/room/')) return env.ASSETS.fetch(req)
    const code = url.pathname.slice(6)
    if (!/^[A-Z0-9]{6}$/.test(code))
      return new Response('Invalid room', { status: 400 })
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('WebSocket required', { status: 426 })
    if (req.headers.get('Origin') !== url.origin)
      return new Response('Invalid origin', { status: 403 })
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req)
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

  fetch(req) {
    const opt = new URL(req.url).searchParams
    const creating = opt.has('create')
    const pair = new WebSocketPair()
    const sock = pair[1]
    sock.accept()
    const response = new Response(null, { status: 101, webSocket: pair[0] })
    const refuse = (error) => {
      sock.send(JSON.stringify({ error }))
      sock.close(1000, 'Unavailable')
      return response
    }
    if (creating && this.members.size) return refuse('Code already taken')
    if (!creating && !this.members.size) return refuse('Room not found')
    if (this.match && !this.match.over) return refuse('Match in progress')
    if (this.members.size >= 4) return refuse('Room full')
    const id = [0, 1, 2, 3].find((i) => !this.members.has(i))
    if (creating) {
      this.host = id
      this.arena = choice(opt.get('arena'), 4)
    }
    let alien = choice(opt.get('alien'), 6)
    while ([...this.members.values()].some((m) => m.player.alien === alien))
      alien = (alien + 1) % 6
    const name =
      (opt.get('name') || '')
        .replace(/[^A-Za-z0-9 _-]/g, '')
        .trim()
        .slice(0, 12) || names[alien]
    const player = {
      name,
      alien,
      skin: choice(opt.get('skin'), 7),
      emoji: choice(opt.get('emoji'), 3),
    }
    const member = { sock, player, requests: 0, since: Date.now() }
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
      if (m.type === 'start' && id === this.host && !this.timer) this.start()
      if (m.type === 'move' && this.timer) {
        const u = this.inputs[id]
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
    if (!this.timer) this.expiry()
    return response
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
            host: this.host,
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
    clearTimeout(this.idle)
    this.match = game(this.arena, this.roster())
    this.inputs = [empty(), empty(), empty(), empty()]
    let last = Date.now(),
      acc = 0,
      frame = 0
    this.timer = setInterval(() => {
      const now = Date.now()
      acc += Math.min(250, now - last) / 1000
      last = now
      while (acc >= dt) {
        step(this.match, this.inputs)
        acc -= dt
      }
      if (frame++ % 2 === 0 || this.match.over) {
        const msg = JSON.stringify(
          { type: 'frame', state: this.match },
          (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v),
        )
        for (const m of this.members.values()) {
          try {
            m.sock.send(msg)
          } catch {}
        }
      }
      if (this.match.over) {
        clearInterval(this.timer)
        this.timer = null
        this.expiry()
      }
    }, 33)
  }
}
