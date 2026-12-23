import { tr } from './ui-copy.js'
import { panel as frame, title, stageLights } from './ui-art.js'
import {
  c,
  alien,
  podium,
  box,
  oval,
  text,
  textWidth,
  fit,
  star,
  disc,
  portrait,
} from './art.js'
import { colors, arenas } from './game.js'
import { side } from './layout.js'

const cyan = '#22e4ff',
  lime = '#afff38',
  gold = '#ffcb43',
  pink = '#ff57ca'
const availability = ['Online', 'In lobby', 'Playing', 'Offline']
const color = [lime, cyan, gold, '#aba8db']
const pretty = (id) => id.slice(0, 4) + ' ' + id.slice(4)
const onList = (page) => page === 'mode' || page === 'invite'
const socialCode = () => tr('Friend code')

// The player's own card is on the left and the list fills the rest.
const own = () => 49 - side.left
const panel = () => ({
  x: 489 - side.left,
  w: 739 + side.left + side.right,
  end: 1228 + side.right,
})
const rowHeight = 108
const row = (i) => 277 + i * rowHeight

export function createFriends({
  button,
  icon,
  iconButton,
  field,
  back,
  play,
  user,
  playerName,
  openRoom,
  invite,
  join,
  toLobby,
}) {
  const stage = document.querySelector('#stage')
  const ui = document.querySelector('#ui')
  let ws, retry, timeout, heartbeat, pongTimer, lastProfile, page, badge, input
  let connected = false,
    closed = false,
    attempts = 0,
    self = '',
    contacts = [],
    pending = []
  let requests = false,
    offset = 0,
    confirmId,
    visible = [],
    invited = new Map()
  const count = () => contacts.filter((p) => p.kind === 'received').length
  const ready = () => connected && ws?.readyState === WebSocket.OPEN
  const status = () =>
    ['battle', 'connecting', 'search', 'results'].includes(page)
      ? 'Playing'
      : ['lobby', 'invite'].includes(page)
        ? 'In lobby'
        : 'Online'
  const feedback = document.createElement('div')
  feedback.id = 'feedback'
  feedback.setAttribute('role', 'status')
  stage.append(feedback)
  let hide
  function message(label) {
    clearTimeout(hide)
    feedback.textContent = tr(label)
    hide = setTimeout(() => (feedback.textContent = ''), 2450)
  }
  function send(type, to) {
    if (!ready()) return message(tr('Reconnecting to friends…'))
    ws.send(JSON.stringify({ type, to }))
  }
  function profile() {
    if (ws?.readyState !== WebSocket.OPEN) return
    const body = JSON.stringify({
      type: 'profile',
      roster: colors.length,
      name: playerName(),
      alien: user.alien,
      status: status(),
    })
    if (body !== lastProfile) ws.send(body)
    lastProfile = body
  }
  function notify() {
    if (!badge?.isConnected) return
    const online = contacts.filter((p) => p.status === 'Online').length
    badge.hidden = !ready() || (!count() && !online)
    badge.classList.toggle('online', !count())
    badge.textContent = count() || online
  }
  function receive(m) {
    if (m.type === 'contacts') {
      const wasReady = connected
      const old = contacts
      contacts = m.list
      self = m.id
      connected = true
      attempts = 0
      if (wasReady && status() === 'Online') {
        const added = contacts.find(
          (p) =>
            p.kind === 'friend' &&
            old.some((q) => q.id === p.id && q.kind === 'sent'),
        )
        const asked = contacts.find(
          (p) => p.kind === 'received' && !old.some((q) => q.id === p.id),
        )
        if (added)
          message(tr('{name} accepted your request', { name: added.name }))
        if (asked) {
          play('notice')
          message(tr('Friend request from {name}', { name: asked.name }))
        }
      }
      if (requests && contacts.every((p) => p.kind === 'friend'))
        requests = false
      pending = pending.filter((m) =>
        contacts.some((p) => p.id === m.from && p.status === 'In lobby'),
      )
      refresh()
      popup()
    } else if (m.type === 'notice') {
      if (m.message === 'Friend request sent') {
        if (input) input.value = ''
        requests = true
        offset = 0
      }
      message(m.message)
    } else if (m.type === 'invite' && status() === 'Online') {
      if (!contacts.some((p) => p.id === m.from && p.kind === 'friend')) return
      pending = pending.filter((p) => p.from !== m.from)
      pending.push({ ...m, expires: Date.now() + m.ttl })
      play('notice')
      popup()
    }
  }
  function ping() {
    if (ws?.readyState !== WebSocket.OPEN || pongTimer) return
    ws.send('ping')
    pongTimer = setTimeout(() => ws?.close(), 12000)
  }
  function offline() {
    clearInterval(heartbeat)
    clearTimeout(timeout)
    clearTimeout(pongTimer)
    pongTimer = null
    connected = false
    lastProfile = null
    ws = null
    pending = []
    refresh()
    popup()
    if (!closed)
      retry = setTimeout(start, Math.min(30000, 1200 * 2 ** attempts++))
  }
  async function start() {
    if (closed || ws) return
    clearTimeout(retry)
    try {
      const r = await fetch('/friends/session', {
        method: 'POST',
        signal: AbortSignal.timeout?.(12000),
      })
      if (!r.ok) throw Error()
      if (closed || ws) return
      ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/friends')
      timeout = setTimeout(() => ws?.close(), 12000)
      ws.onopen = () => {
        profile()
        heartbeat = setInterval(ping, 45000)
      }
      ws.onmessage = (e) => {
        if (e.data === 'pong') {
          clearTimeout(pongTimer)
          pongTimer = null
          return
        }
        clearTimeout(timeout)
        receive(JSON.parse(e.data))
      }
      ws.onclose = offline
    } catch {
      offline()
    }
  }
  window.addEventListener('pagehide', () => {
    closed = true
    clearTimeout(retry)
    ws?.close()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      closed = false
      start()
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) ping()
  })
  let expire
  function popup() {
    clearTimeout(expire)
    stage.querySelector('#invitation')?.remove()
    if (status() !== 'Online') pending = []
    pending = pending.filter((m) => m.expires > Date.now())
    const m = pending[0]
    if (!m) return
    const banner = document.createElement('div')
    banner.id = 'invitation'
    banner.setAttribute('aria-live', 'polite')
    banner.setAttribute('role', 'region')
    banner.setAttribute('aria-label', tr('Room invitation'))
    const label = document.createElement('div')
    label.textContent = tr('{name} invited you', { name: m.name })
    const details = document.createElement('span')
    details.textContent = arenas[m.arena]
    label.append(details)
    const sender = contacts.find((p) => p.id === m.from)
    if (sender) banner.append(portrait(sender.alien))
    banner.append(label)
    banner.style.setProperty('--left', m.expires - Date.now() + 'ms')
    for (const action of ['Join', 'Decline']) {
      const b = document.createElement('button')
      if (action === 'Join') b.className = 'lime'
      b.textContent = tr(action)
      b.onclick = () => {
        play(action === 'Join' ? 'tap' : 'back')
        pending.shift()
        if (action === 'Join' && m.expires > Date.now()) join(m.code)
        popup()
      }
      banner.append(b)
    }
    stage.append(banner)
    expire = setTimeout(popup, m.expires - Date.now() + 30)
  }
  function screen(next) {
    if (page !== next) {
      requests = next === 'mode' && count() > 0
      offset = 0
      confirmId = null
      if (next === 'home' || next === 'battle') invited.clear()
      if (next === 'battle') feedback.textContent = ''
    }
    page = next
    profile()
    popup()
    if (page === 'home') {
      badge = document.createElement('span')
      badge.className = 'friend-badge'
      badge.setAttribute('aria-hidden', 'true')
      ui.querySelector('.nav').append(badge)
      notify()
    }
    if (!onList(page)) return
    if (page === 'invite') {
      back(toLobby)
      button(tr('Back to room'), own() + 29, 566, 338, 92, toLobby, 'aqua', 36)
    } else {
      const x = own() + 29
      button(
        tr('Create Room'),
        x,
        464,
        338,
        92,
        () => openRoom(false),
        'lime',
        38,
      )
      button(tr('Join Room'), x, 570, 338, 88, () => openRoom(true), '', 36)
    }
    const { x, w, end } = panel()
    input = field('', socialCode(), x + 32, 577, w - 372, 12)
    input.className = 'friend-input'
    input.spellcheck = false
    const submit = () => {
      const id = input.value.toUpperCase().replace(/[\s-]/g, '')
      if (!/^[A-HJ-NP-Z2-9]{8}$/.test(id)) {
        input.setAttribute('aria-invalid', 'true')
        play('error')
        input.focus()
        return message(tr('Enter an 8-character friend code'))
      }
      input.blur()
      send('add', id)
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter') submit()
    }
    const add = button(
      tr('Add friend'),
      end - 320,
      577,
      288,
      86,
      submit,
      'aqua',
      30,
    )
    icon(add, 'plus')
    refresh()
  }
  function result(m) {
    if (m.message) return message(m.message)
    invited.set(m.to, Date.now() + 15000)
    message(
      tr('Invite sent to {name}', {
        name: contacts.find((p) => p.id === m.to)?.name || tr('friend'),
      }),
    )
    refresh()
    setTimeout(refresh, 15100)
  }
  function refresh() {
    notify()
    if (!onList(page)) return
    ui.querySelectorAll('.contact').forEach((n) => n.remove())
    const control = (...args) => {
      const b = button(...args)
      b.classList.add('contact')
      return b
    }
    const copy = control(
      ready() ? pretty(self) : tr('Connecting…'),
      own() + 29,
      358,
      338,
      86,
      async () => {
        if (!ready()) return message(tr('Reconnecting to friends…'))
        try {
          await navigator.clipboard.writeText(self)
          message(tr('Friend code copied'))
        } catch {
          message(tr('Your code is') + ' ' + pretty(self))
        }
      },
      'friend-copy',
      ready() ? 36 : 26,
    )
    copy.setAttribute('aria-label', tr('Copy friend code'))
    if (ready()) {
      icon(copy, 'copy')
      copy.append(copy.firstChild)
    }
    const friends = contacts.filter((p) => p.kind === 'friend')
    const others = contacts.filter((p) => p.kind !== 'friend')
    const list = requests
      ? others.sort((a, b) => a.kind.localeCompare(b.kind))
      : friends.sort(
          (a, b) =>
            availability.indexOf(a.status) - availability.indexOf(b.status) ||
            a.name.localeCompare(b.name),
        )
    if (offset >= list.length)
      offset = Math.max(0, Math.floor((list.length - 1) / 3) * 3)
    const change = (value) => {
      requests = value
      offset = 0
      confirmId = null
      refresh()
    }
    const { x, end } = panel()
    control(
      tr('Friends') + '  ' + friends.length,
      x + 32,
      127,
      226,
      84,
      () => change(false),
      requests ? 'segment' : 'segment aqua',
      30,
    )
    control(
      tr('Requests') + '  ' + others.length,
      x + 270,
      127,
      244,
      84,
      () => change(true),
      requests ? 'segment aqua' : 'segment',
      30,
    )
    if (list.length > 3) {
      for (const [i, dir] of [-1, 1].entries()) {
        const b = iconButton(
          dir < 0 ? 'previous' : 'next',
          dir < 0 ? tr('Previous page') : tr('Next page'),
          end - 212 + i * 92,
          127,
          84,
          84,
          () => {
            offset += 3 * dir
            refresh()
          },
          'contact',
          32,
        )
        b.disabled = dir < 0 ? !offset : offset + 3 >= list.length
      }
    }
    visible = ready() ? list.slice(offset, offset + 3) : []
    visible.forEach((p, i) => {
      const y = row(i) - 42
      if (p.kind === 'received') {
        control(
          tr('Accept'),
          end - 351,
          y,
          158,
          84,
          () => send('accept', p.id),
          'lime',
          31,
        )
        control(
          tr('Decline'),
          end - 185,
          y,
          146,
          84,
          () => send('remove', p.id),
          '',
          28,
        )
      } else if (p.kind === 'sent') {
        control(
          tr('Cancel'),
          end - 229,
          y,
          190,
          84,
          () => send('remove', p.id),
          '',
          30,
        )
      } else if (confirmId === p.id) {
        control(
          tr('Remove'),
          end - 351,
          y,
          168,
          84,
          () => {
            confirmId = null
            send('remove', p.id)
          },
          'remove',
          30,
        )
        control(
          tr('Keep'),
          end - 175,
          y,
          136,
          84,
          () => {
            confirmId = null
            refresh()
          },
          '',
          30,
        )
      } else {
        if (p.status === 'Online') {
          const waiting = invited.get(p.id) > Date.now()
          const btn = control(
            waiting ? tr('Sent') : tr('Invite'),
            end - 317,
            y,
            182,
            84,
            () => invite(p.id),
            waiting ? '' : 'lime',
            34,
          )
          btn.disabled = waiting
        }
        iconButton(
          'close',
          tr('Remove') + ' ' + p.name,
          end - 123,
          y,
          84,
          84,
          () => {
            confirmId = p.id
            refresh()
          },
          'contact',
          30,
        )
      }
    })
  }
  function draw(t, wave, roomCode) {
    const heading = page === 'invite' ? tr('INVITE FRIENDS') : tr('FRIENDS')
    title(heading)
    const net = ready() ? lime : gold
    const online = contacts.filter(
      (p) => p.kind === 'friend' && p.status !== 'Offline',
    ).length
    const label = ready() ? online + ' ' + tr('online') : tr('Connecting')
    const { x: left, w: wide, end } = panel(),
      card = own(),
      me = card + 198,
      mid = left + wide / 2
    const w = textWidth(label, 23) + 62
    box(end - w, 28, w, 54, 27, '#0b0d33e6', '#5d58c4', 3)
    oval(end - w + 26, 55, 7, 7, net)
    text(label, end - w + 43, 56, 23, net, null, 0, 'left')
    frame(card, 111, 396, 575, colors[user.alien])
    frame(left, 111, wide, 575, cyan)
    stageLights(me, 198, colors[user.alien], user.motion ? t : 0, 0.48)
    box(left + 32, 551, wide - 64, 2, 1, '#455787')
    podium(me, 248, 0.2, colors[user.alien])
    alien(user.alien, me, 190 + wave * 0.4, 0.61, 0.6, t)
    text(playerName(), me, 299, fit(playerName(), 32, 340), colors[user.alien])
    text(tr('Your friend code'), me, 337, 23, '#c9c4ff', null)
    if (page === 'invite') {
      text(tr('Room code'), me, 482, 23, '#c9c4ff', null)
      text(roomCode, me, 521, 42, lime)
    }
    if (!visible.length) {
      for (const d of [-1, 1]) {
        alien(
          d < 0 ? 1 : 2,
          mid + 2 + 100 * d,
          312 + d * wave,
          0.65,
          0.95,
          t + d,
        )
        star(mid + 179 * d, 296 - d * wave, 10, gold)
        star(mid + 144 * d, 364 + d * wave, 6, cyan)
      }
      disc(mid + 3, 316 + wave, 0.51, 0, t)
      text(
        !ready()
          ? tr('Connecting…')
          : requests
            ? tr('No requests yet')
            : tr('Play together'),
        mid,
        434,
        38,
      )
      text(
        !ready()
          ? attempts > 1
            ? tr('Check your connection and allow cookies')
            : tr('Checking your connection')
          : requests
            ? tr('New requests will appear here')
            : tr('Enter a friend code below to get started'),
        mid,
        482,
        24,
        cyan,
      )
    }
    visible.forEach((p, i) => {
      const y = row(i)
      const tint =
        p.kind === 'friend'
          ? color[availability.indexOf(p.status)]
          : p.kind === 'received'
            ? pink
            : gold
      box(left + 32, y - 49, wide - 64, 98, 26, '#0a1337dd', '#34467b', 2.5)
      oval(left + 88, y, 37, 37, '#0c133c', colors[p.alien], 3)
      alien(p.alien, left + 88, y + 5, 0.46, 0, t, true)
      text(
        p.name,
        left + 145,
        y - 16,
        fit(p.name, 31, wide - 509),
        '#fff',
        '#0b0930',
        5,
        'left',
      )
      const detail =
        confirmId === p.id
          ? tr('Remove this friend?')
          : p.kind === 'friend'
            ? p.status
            : p.kind === 'received'
              ? tr('Wants to be friends')
              : tr('Request sent')
      oval(left + 152, y + 20, 6, 6, tint)
      text(
        tr(detail),
        left + 166,
        y + 21,
        fit(tr(detail), 23, wide - 526),
        tint,
        null,
        0,
        'left',
      )
    })
    if (visible.length && visible.length < 3 && !requests) {
      const y = row(visible.length)
      text(
        tr('Enter a friend code below to get started'),
        mid,
        y,
        23,
        '#b3c9f2',
        null,
      )
    }
  }
  return { start, screen, result, draw, message }
}
