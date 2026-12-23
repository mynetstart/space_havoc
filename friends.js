import { names } from './public/game.js'
import { DurableObject } from 'cloudflare:workers'

const codePattern = /^[A-HJ-NP-Z2-9]{8}$/
function friendCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(
    crypto.getRandomValues(new Uint8Array(8)),
    (n) => alphabet[n % 32],
  ).join('')
}

// Public friend codes never authorize changes to a profile.
function cookie(req) {
  return req.headers
    .get('Cookie')
    ?.match(/(?:^|; *)havocPilot=([a-f0-9]{64})(?:;|$)/)?.[1]
}
export function session(req) {
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (!cookie(req)) {
    const key = (crypto.randomUUID() + crypto.randomUUID()).replaceAll('-', '')
    const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : ''
    headers.set(
      'Set-Cookie',
      'havocPilot=' +
        key +
        '; HttpOnly; SameSite=Strict; Max-Age=31536000; Path=/' +
        secure,
    )
  }
  return new Response(null, { status: 204, headers })
}
export async function identity(req) {
  const key = cookie(req)
  if (!key) return null
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(key),
  )
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
}
export const hub = (env) =>
  env.FRIENDS.get(env.FRIENDS.idFromName('friends-v1'))

// Use hibernating connections so an idle Friends menu needs no polling loop.
export class Friends extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS pilots (
        id TEXT PRIMARY KEY, credential TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL DEFAULT 'Pilot', alien INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS links (
        sender TEXT NOT NULL, recipient TEXT NOT NULL, accepted INTEGER DEFAULT 0,
        PRIMARY KEY (sender, recipient)
      );
      CREATE INDEX IF NOT EXISTS inbox ON links(recipient);
      CREATE TABLE IF NOT EXISTS redemptions (
        credential TEXT NOT NULL, code TEXT NOT NULL, claim TEXT NOT NULL,
        PRIMARY KEY (credential, code)
      );
    `)
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair('ping', 'pong'),
    )
  }
  query(sql, ...args) {
    return this.sql.exec(sql, ...args).toArray()
  }
  pilot(key) {
    return this.query(
      'SELECT id, name, alien FROM pilots WHERE credential=?',
      key,
    )[0]
  }
  async fetch(req) {
    const key = await identity(req)
    if (!key) return new Response('Session required', { status: 401 })
    let id = this.pilot(key)?.id
    if (!id) {
      do {
        id = friendCode()
      } while (this.query('SELECT 1 FROM pilots WHERE id=?', id).length)
      this.sql.exec('INSERT INTO pilots(id,credential) VALUES(?,?)', id, key)
    }
    const pair = new WebSocketPair()
    const ws = pair[1]
    this.ctx.acceptWebSocket(ws, [id])
    ws.serializeAttachment({ id, status: '', count: 0, since: Date.now() })
    return new Response(null, { status: 101, webSocket: pair[0] })
  }
  sockets(id) {
    return this.ctx
      .getWebSockets(id)
      .filter((ws) => ws.readyState === 1 && ws.deserializeAttachment()?.status)
  }
  status(id) {
    const states = this.sockets(id).map(
      (ws) => ws.deserializeAttachment().status,
    )
    return (
      ['Playing', 'In lobby', 'Online'].find((s) => states.includes(s)) ||
      'Offline'
    )
  }
  send(ws, msg) {
    try {
      ws.send(JSON.stringify(msg))
      return true
    } catch {
      return false
    }
  }
  links(id) {
    return this.query(
      `SELECT p.id, p.name, p.alien, l.accepted, l.sender
      FROM links l JOIN pilots p ON p.id=CASE WHEN l.sender=? THEN l.recipient ELSE l.sender END
      WHERE l.sender=? OR l.recipient=?`,
      id,
      id,
      id,
    )
  }
  refresh(id) {
    const sockets = this.sockets(id)
    if (!sockets.length) return
    const list = this.links(id).map(
      ({ id: other, name, alien, accepted, sender }) => ({
        id: other,
        name,
        alien,
        kind: accepted ? 'friend' : sender === id ? 'sent' : 'received',
        status: accepted ? this.status(other) : undefined,
      }),
    )
    // A tab open before this release still only has the first six portraits.
    for (const ws of sockets) {
      const count = ws.deserializeAttachment().roster ?? 6
      const contacts =
        count >= names.length
          ? list
          : list.map((p) => (p.alien < count ? p : { ...p, alien: 0 }))
      this.send(ws, { type: 'contacts', id, list: contacts })
    }
  }
  notify(id, profileChanged = false) {
    for (const link of this.links(id))
      if (profileChanged || link.accepted) this.refresh(link.id)
  }
  webSocketClose(ws) {
    const info = ws.deserializeAttachment()
    ws.serializeAttachment(null)
    if (info?.status) this.notify(info.id)
  }
  webSocketError(ws) {
    this.webSocketClose(ws)
  }
  webSocketMessage(ws, raw) {
    const info = ws.deserializeAttachment()
    if (!info || typeof raw !== 'string' || raw.length > 256) return
    let msg
    try {
      msg = JSON.parse(raw)
    } catch {
      return
    }
    if (!msg || typeof msg !== 'object') return
    const { id } = info
    const tell = (message) => this.send(ws, { type: 'notice', message })
    if (Date.now() - info.since > 10000) {
      info.since = Date.now()
      info.count = 0
    }
    info.count++
    ws.serializeAttachment(info)
    if (info.count > 35) {
      if (info.count === 36) tell('Please wait a few seconds')
      return
    }
    if (msg.type === 'profile') {
      const name =
        String(msg.name || '')
          .replace(/[^A-Za-z0-9 _-]/g, '')
          .trim()
          .slice(0, 12) || 'Pilot'
      const alien =
        Number.isInteger(msg.alien) &&
        msg.alien >= 0 &&
        msg.alien < names.length
          ? msg.alien
          : 0
      const status = ['Playing', 'In lobby'].includes(msg.status)
        ? msg.status
        : 'Online'
      const changed =
        this.sql.exec(
          'UPDATE pilots SET name=?,alien=? WHERE id=? AND (name<>? OR alien<>?)',
          name,
          alien,
          id,
          name,
          alien,
        ).rowsWritten > 0
      info.roster = Number.isInteger(msg.roster)
        ? Math.min(msg.roster, names.length)
        : 6
      const previous = info.status
      info.status = status
      ws.serializeAttachment(info)
      this.refresh(id)
      if (changed || previous !== status) this.notify(id, changed)
      return
    }
    const to = msg.to
    if (!info.status || typeof to !== 'string' || !codePattern.test(to))
      return tell('Check the friend code')
    if (to === id) return tell('That is your own code')
    const links = this.links(id)
    const link = links.find((p) => p.id === to)
    if (msg.type === 'add') {
      if (link?.accepted) return tell('Already friends')
      if (link)
        return tell(
          link.sender === id ? 'Request already sent' : 'Check your requests',
        )
      if (!this.query('SELECT 1 FROM pilots WHERE id=?', to).length)
        return tell('Friend code not found')
      const peers = this.links(to)
      if (
        links.filter((p) => !p.accepted && p.sender === id).length >= 20 ||
        peers.filter((p) => !p.accepted && p.sender !== to).length >= 20
      )
        return tell('Too many pending requests')
      this.sql.exec('INSERT INTO links(sender, recipient) VALUES(?,?)', id, to)
      tell('Friend request sent')
    } else if (
      msg.type === 'accept' &&
      link &&
      !link.accepted &&
      link.sender === to
    ) {
      if (
        [links, this.links(to)].some(
          (items) => items.filter((p) => p.accepted).length >= 60,
        )
      )
        return tell('Friend list full')
      this.sql.exec(
        'UPDATE links SET accepted=1 WHERE sender=? AND recipient=?',
        to,
        id,
      )
      tell('Friend added')
    } else if (msg.type === 'remove' && link) {
      this.sql.exec(
        'DELETE FROM links WHERE sender=? AND recipient=?',
        link.sender,
        link.sender === to ? id : to,
      )
      tell(
        link.accepted
          ? 'Friend removed'
          : link.sender === id
            ? 'Request cancelled'
            : 'Request declined',
      )
    } else return tell('Request unavailable')
    this.refresh(id)
    this.refresh(to)
  }

  // Called only by the Worker. The first claim wins, and repeating that same
  // claim is accepted so a player whose connection dropped can ask again.
  claim(key, code, claim) {
    this.sql.exec(
      'INSERT OR IGNORE INTO redemptions(credential, code, claim) VALUES(?,?,?)',
      key,
      code,
      claim,
    )
    return (
      this.query(
        'SELECT claim FROM redemptions WHERE credential=? AND code=?',
        key,
        code,
      )[0].claim === claim
    )
  }

  // Called only by the private room that owns the sender's live game socket.
  invite(key, to, code, arena) {
    const from = key && this.pilot(key)
    if (!from || !this.links(from.id).some((p) => p.id === to && p.accepted))
      return 'Add this friend first'
    if (this.status(to) !== 'Online') return 'Friend unavailable'
    const invite = {
      type: 'invite',
      from: from.id,
      name: from.name,
      code,
      arena,
      ttl: 45000,
    }
    const delivered = this.sockets(to).map((ws) => this.send(ws, invite))
    return delivered.some(Boolean) ? '' : 'Friend offline'
  }
}
