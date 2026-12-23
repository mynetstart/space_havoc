import {
  discCosts,
  firstRemix,
  discId,
  balanceFor,
  price,
  equip,
  amount,
} from './discs.js'
import { createDiscShop } from './disc-shop.js'
import { createFriends } from './social.js'
import {
  names,
  colors,
  arenas,
  empty,
  regulation,
  roundLimit,
  closeTime,
  safeRadius,
  arenaScale,
  dashTime,
} from './game.js'
import {
  sky,
  c,
  box,
  at,
  alien,
  logo,
  disc,
  podium,
  floor,
  battlefield,
  text,
  star,
  hangar,
  aimAngle,
  pickupInfo,
  makeView,
  oval,
} from './art.js'

const ui = document.querySelector('#ui')
let focus = 0
function spectateNext() {
  for (let n = 1; n <= g.ps.length; n++) {
    const next = (focus + n) % g.ps.length
    if (g.ps[next].alive) {
      focus = next
      break
    }
  }
}
const lime = '#baff32',
  cyan = '#25edff',
  gold = '#ffcb38',
  pink = '#ff4ec8'
const saveKey = 'space-havoc-1'
let user = {
  name: '',
  alien: 0,
  skin: 0,
  emoji: 0,
  coins: 2450,
  gems: 120,
  owned: ['a0', 'a1', 'a2', 'a3', 'd0', 'e0'],
  sound: true,
  motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
}
try {
  Object.assign(user, JSON.parse(localStorage.getItem(saveKey)))
} catch {}
user.skin = discId(user.skin)
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(user))
  } catch {}
}
const icons = {
  play: '<path d="M7 3L22 12 7 21Z" fill="currentColor"/>',
  friends:
    '<circle cx="8" cy="8" r="4"/><path d="M1 21v-2a7 6 0 0 1 14 0v2M16 4a4 4 0 0 1 0 8M18 15q5 0 5 6"/>',
  aliens:
    '<path d="M7 5L4 1M17 5l3-4M2 12Q2 5 12 5T22 12Q22 20 12 22T2 12Z"/><path d="M6 11l3 3m9-3-3 3M11 18h2"/>',
  shop: '<path d="M4 7h16l2 15H2ZM8 10V6a4 4 0 0 1 8 0v4"/>',
  settings:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/>',
  throw:
    '<ellipse cx="12" cy="12" rx="11" ry="6" transform="rotate(-25 12 12)"/><ellipse cx="12" cy="12" rx="5" ry="2.5" transform="rotate(-25 12 12)"/>',
  dash: '<path d="M4 4l8 8-8 8M13 4l8 8-8 8"/>',
}
function icon(b, name) {
  b.insertAdjacentHTML(
    'afterbegin',
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      icons[name] +
      '</svg>',
  )
  return b
}
let audio
function beep(hz = 510, len = 0.09) {
  if (!user.sound) return
  try {
    audio ??= new AudioContext()
    const osc = audio.createOscillator(),
      vol = audio.createGain()
    osc.connect(vol)
    vol.connect(audio.destination)
    osc.frequency.value = hz
    osc.frequency.exponentialRampToValueAtTime(
      hz * 1.5,
      audio.currentTime + len,
    )
    vol.gain.setValueAtTime(0.05, audio.currentTime)
    vol.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + len)
    osc.start()
    osc.stop(audio.currentTime + len)
  } catch {}
}
function cue(type, point) {
  const tones = {
    throw: [225, 0.1],
    power: [790, 0.28],
    catch: [610, 0.095],
    hit: point ? [880, 0.23] : [95, 0.3],
    dash: [145, 0.19],
    spark: [380, 0.07],
    stun: [104, 0.17],
    block: [470, 0.2],
    clash: [540, 0.12],
    dodge: [980, 0.14],
  }
  if (tones[type]) beep(...tones[type])
}
let page,
  prev = 'home',
  arena = 0,
  pick = user.alien,
  tab = 1,
  item = user.skin || firstRemix,
  mode = 'quick',
  g,
  me = 0
let socket,
  room,
  code = '',
  view = makeView(),
  queueEnd = 0,
  queueDuration = 6000,
  entered = 0,
  paused = false,
  ranking,
  reward = 0
let last = 0,
  notice = '',
  until = 0,
  latest,
  received = 0
let move = empty(),
  keys = {},
  touchFire = false,
  clickFire = false,
  pressUntil = 0
const discShop = createDiscShop({
  user,
  button,
  el,
  beep,
  choose(id, testing) {
    item = id
    show(testing ? 'testThrow' : 'shop')
  },
})
const emoji = ['♥', '★', '!']
const costs = [[0, 0, 0, 0, 900, -75], discCosts, [0, 250, 300]]
const fields = ['alien', 'skin', 'emoji']
const playerName = () => user.name || names[user.alien]
function toast(s) {
  notice = s
  until = performance.now() / 1000 + 2.4
}
function el(tag, label, x, y, w, h, cls = '', size = 30) {
  const b = document.createElement(tag)
  b.className = cls
  b.textContent = label
  Object.assign(b.style, {
    left: x / 12.8 + '%',
    top: y / 7.2 + '%',
    width: w / 12.8 + '%',
    height: h / 7.2 + '%',
    fontSize: size / 12.8 + 'cqw',
  })
  ui.append(b)
  return b
}
function button(label, x, y, w, h, action, cls = '', size = 30) {
  const b = el('button', label, x, y, w, h, cls, size)
  b.onclick = () => {
    beep()
    action()
  }
  return b
}
const back = (fn) => button('←', 23, 21, 104, 73, fn, '', 49)
function tile(label, x, y, w, h, active, fn) {
  const b = button('', x, y, w, h, fn, 'tile' + (active ? ' selected' : ''))
  b.setAttribute('aria-label', label)
  if (active) b.innerHTML = '<i>✓</i>'
  return b
}
function field(value, placeholder, x, y, w, maxLength) {
  const input = el('input', '', x, y, w, 73)
  Object.assign(input, { value, placeholder, maxLength, autocomplete: 'off' })
  input.setAttribute('aria-label', placeholder)
  return input
}
function counters() {
  for (const [x, n, icon, col] of [
    [902, user.coins, '●', gold],
    [1093, user.gems, '◆', cyan],
  ]) {
    const b = el('div', '', x, 25, 165, 59, 'chip', 28)
    const span = document.createElement('span')
    span.className = icon === '●' ? 'coin' : 'gem'
    span.style.color = col
    span.textContent = icon === '●' ? '★' : ''
    b.append(span, Number(n).toLocaleString('en-US'))
  }
}
// The model viewer is local to selection and never sends movement packets.
let turn = 0,
  dragId = null,
  returnAfter = 0
function turntable() {
  const area = el('div', '', 409, 130, 446, 471, 'turntable')
  area.setAttribute('role', 'slider')
  area.setAttribute('aria-label', 'Turn alien')
  area.setAttribute('aria-valuemin', '-36')
  area.setAttribute('aria-valuemax', '36')
  area.tabIndex = 0
  let anchor, initial
  const set = (angle) => {
    turn = Math.min(Math.PI / 5, Math.max(-Math.PI / 5, angle))
    area.setAttribute('aria-valuenow', Math.round((turn * 180) / Math.PI))
    returnAfter = performance.now() + 1300
  }
  set(0)
  returnAfter = 0
  dragId = null
  area.onpointerdown = (e) => {
    if (dragId !== null) return
    area.setPointerCapture(e.pointerId)
    dragId = e.pointerId
    anchor = e.clientX
    initial = turn
  }
  area.onpointermove = (e) => {
    if (dragId === e.pointerId)
      set(
        initial +
          ((e.clientX - anchor) / area.getBoundingClientRect().width) * 3,
      )
  }
  area.onlostpointercapture = () => {
    dragId = null
    set(turn)
  }
  area.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      set(turn + (e.key === 'ArrowLeft' ? -0.2 : 0.2))
    }
  }
}
function reset() {
  keys = {}
  touchFire = clickFire = false
  pressUntil = 0
  move = empty()
}
let autoInvite
const social = createFriends({
  button,
  field,
  back,
  beep,
  user,
  playerName,
  openRoom(join) {
    mode = join ? 'join' : 'create'
    prev = 'mode'
    pick = user.alien
    show('aliens')
  },
  invite(id) {
    if (page === 'invite') sendInvite(id)
    else {
      mode = 'create'
      autoInvite = id
      code = crypto.randomUUID().slice(0, 6).toUpperCase()
      connect(true)
    }
  },
  join(roomCode) {
    mode = 'join'
    code = roomCode
    connect(false)
  },
  toLobby: () => show('lobby'),
})
function sendInvite(to) {
  if (socket?.readyState !== WebSocket.OPEN || room.players.every(Boolean))
    return social.message('Room unavailable')
  socket.send(JSON.stringify({ type: 'invite', to }))
}
function home() {
  autoInvite = null
  const old = socket
  socket = room = null
  old?.close()
  me = 0
  mode = 'quick'
  paused = false
  g = null
  show('home')
}
function show(s) {
  if (page === 'shop') until = 0
  if (page !== s) {
    entered = performance.now() / 1000
    if (user.motion && s !== 'battle')
      ui.animate(
        [
          { opacity: 0.4, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 180, easing: 'ease-out' },
      )
  }
  page = s
  document.body.dataset.page = s
  document.body.classList.toggle('reduced', !user.motion)
  ui.replaceChildren()
  reset()
  if (s === 'home') {
    counters()
    const tag = button(
      playerName(),
      26,
      24,
      237,
      61,
      () => show('settings'),
      'profile',
      playerName().length > 9 ? 20 : 25,
    )
    tag.style.setProperty('--pilot', colors[user.alien])
    icon(
      button('QUICK PLAY', 401, 480, 478, 95, quickPlay, 'lime quick', 48),
      'play',
    )
    icon(
      button('Friends', 150, 609, 232, 78, () => show('mode'), 'nav', 29),
      'friends',
    )
    icon(
      button(
        'Aliens',
        400,
        609,
        226,
        78,
        () => {
          prev = 'home'
          pick = user.alien
          show('aliens')
        },
        'nav',
        29,
      ),
      'aliens',
    )
    icon(
      button('Shop', 645, 609, 211, 78, () => show('shop'), 'nav', 29),
      'shop',
    )
    icon(
      button('Settings', 875, 609, 255, 78, () => show('settings'), 'nav', 29),
      'settings',
    )
  } else if (s === 'settings') {
    back(home)
    const input = field(user.name, 'Player name', 440, 210, 400, 12)
    const sound = button(
      'Sound ' + (user.sound ? 'ON' : 'OFF'),
      331,
      315,
      292,
      68,
      () => {
        user.sound = !user.sound
        sound.textContent = 'Sound ' + (user.sound ? 'ON' : 'OFF')
        save()
      },
      '',
      26,
    )
    const motion = button(
      'Effects ' + (user.motion ? 'Full' : 'Low'),
      649,
      315,
      300,
      68,
      () => {
        user.motion = !user.motion
        motion.textContent = 'Effects ' + (user.motion ? 'Full' : 'Low')
        document.body.classList.toggle('reduced', !user.motion)
        save()
      },
      '',
      26,
    )
    const submit = () => {
      user.name = input.value.replace(/[^A-Za-z0-9 _-]/g, '').trim()
      save()
      home()
    }
    button('Save', 475, 564, 330, 85, submit, 'lime', 38)
    input.onkeydown = (e) => {
      if (e.key === 'Enter') submit()
    }
  } else if (s === 'mode') {
    back(home)
  } else if (s === 'aliens') {
    back(() => show(prev))
    turntable()
    for (let i = 0; i < 6; i++) {
      const owned = user.owned.includes('a' + i)
      tile(
        names[i],
        39 + (i % 2) * 180,
        135 + Math.floor(i / 2) * 178,
        163,
        159,
        i === pick,
        () => {
          if (owned) {
            pick = i
            show('aliens')
          } else {
            tab = 0
            item = i
            show('shop')
          }
        },
      )
    }
    button(
      prev === 'home' ? 'Select' : 'READY',
      878,
      434,
      340,
      98,
      () => {
        user.alien = pick
        save()
        if (prev === 'home') home()
        else show(mode === 'join' ? 'join' : 'arena')
      },
      'lime',
      46,
    )
  } else if (s === 'arena') {
    back(() => show('aliens'))
    arenas.forEach((a, i) =>
      tile(a, 60 + i * 295, 145, 276, 355, arena === i, () => {
        arena = i
        show('arena')
      }),
    )
    button('Random', 259, 563, 299, 93, () => {
      arena = (arena + 1 + Math.floor(Math.random() * 3)) % 4
      show('arena')
    })
    button(
      'Create Room',
      600,
      563,
      408,
      93,
      () => {
        code = crypto.randomUUID().slice(0, 6).toUpperCase()
        connect(true)
      },
      'lime',
      40,
    )
  } else if (s === 'join') {
    back(() => show('aliens'))
    const input = field(code, 'Room code', 442, 273, 396, 6)
    input.style.textTransform = 'uppercase'
    const submit = () => {
      code = input.value.toUpperCase().trim()
      if (/^[A-Z0-9]{6}$/.test(code)) connect(false)
      else toast('Enter a six-character code')
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter') submit()
    }
    button('Join Room', 442, 390, 396, 85, submit, 'lime', 38)
  } else if (s === 'connecting' || s === 'lobby') {
    back(home)
    if (s === 'lobby') {
      button(
        'Copy link',
        900,
        44,
        198,
        57,
        async () => {
          try {
            await navigator.clipboard.writeText(
              location.origin + '/?room=' + code,
            )
            toast('Room link copied')
          } catch {
            toast('Share the code  ' + code)
          }
        },
        '',
        24,
      )
      if (!room.players.every(Boolean))
        icon(
          button('Invite', 283, 557, 297, 96, () => show('invite'), 'aqua', 34),
          'friends',
        )
      if (me === room.host)
        button(
          '▶  START',
          room.players.every(Boolean) ? 443 : 610,
          557,
          394,
          98,
          startRoom,
          'lime',
          46,
        )
    }
  } else if (s === 'search') {
    button('Cancel', 503, 609, 274, 72, home, '', 28)
  } else if (s === 'shop') {
    back(home)
    counters()
    ;['Aliens', 'Disc Skins', 'Emotes'].forEach((label, i) => {
      button(
        label,
        165 + i * 231,
        23,
        218,
        66,
        () => {
          tab = i
          item = i === 1 ? user.skin || firstRemix : 0
          show('shop')
        },
        tab === i ? 'aqua' : '',
        28,
      )
    })
    if (tab === 1) discShop.controls(item, false)
    else
      costs[tab].forEach((_, i) => {
        tile(
          (tab === 0 ? names : emoji)[i],
          537 + (i % 3) * 238,
          146 + Math.floor(i / 3) * 214,
          220,
          196,
          i === item,
          () => {
            item = i
            show('shop')
          },
        )
      })
    const key = 'ade'[tab] + item,
      fieldName = fields[tab],
      cost = costs[tab][item],
      currency = balanceFor(cost)
    const owned = user.owned.includes(key),
      equipped = user[fieldName] === item
    button(
      equipped ? 'Equipped' : owned ? 'Equip' : 'Buy  ' + price(cost),
      65,
      tab === 1 ? 601 : 564,
      396,
      tab === 1 ? 81 : 92,
      () => {
        if (!equip(user, fieldName, key, item, cost)) {
          return toast(
            amount(Math.abs(cost) - user[currency]) +
              ' more ' +
              currency +
              ' needed',
          )
        }
        save()
        show('shop')
      },
      'lime',
      tab === 1 ? 32 : 38,
    )
  } else if (s === 'testThrow') {
    discShop.controls(item, true)
  } else if (s === 'battle') {
    social.screen(s)
    if (paused) {
      button('Resume', 464, 298, 352, 85, pause, 'lime', 38)
      button('Main Menu', 464, 406, 352, 80, home)
      return
    }
    if (g.breakTime) return
    if (!g.ps[me].alive) {
      button('Ⅱ', 1164, 22, 89, 68, pause, '', 33)
      if (g.ps.filter((p) => p.alive).length > 1)
        button('Next  ›', 818, 604, 182, 76, spectateNext, '', 28).id = 'watch'
      return
    }
    controls()
  } else if (s === 'results') {
    if (mode === 'quick')
      icon(
        button('Play Again', 278, 608, 349, 84, quickPlay, 'lime', 33),
        'play',
      )
    else if (me === room.host)
      button('↻  Rematch', 278, 608, 349, 84, startRoom, 'lime', 35)
    else el('div', 'Waiting for host', 278, 608, 349, 84, 'chip', 26)
    button('Main Menu', 653, 608, 349, 84, home)
  }
  if (s !== 'battle') social.screen(s)
}
function quickPlay() {
  mode = 'quick'
  me = 0
  room = null
  g = null
  connect(false)
}
function connect(create) {
  show('connecting')
  const params = new URLSearchParams({
    name: user.name,
    alien: user.alien,
    skin: user.skin,
    emoji: user.emoji,
    arena,
  })
  if (create) params.set('create', '1')
  const ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') +
      location.host +
      (mode === 'quick' ? '/quick' : '/room/' + code) +
      '?' +
      params,
  )
  socket = ws
  const timeout = setTimeout(() => {
    if (socket === ws && page === 'connecting') {
      home()
      toast('Room connection timed out')
    }
  }, 11000)
  ws.onmessage = (e) => {
    if (ws !== socket) return
    clearTimeout(timeout)
    const m = JSON.parse(e.data)
    if (m.error) {
      home()
      toast(m.error)
      return
    }
    if (m.type === 'inviteResult') {
      social.result(m)
      return
    }
    if (m.type === 'room') {
      room = m
      me = m.id
      arena = m.arena
      if (page !== 'battle') {
        if (m.quick) {
          queueEnd = performance.now() + m.wait
          if (page !== 'search') show('search')
        } else {
          show(page === 'results' ? 'results' : 'lobby')
          if (autoInvite) {
            sendInvite(autoInvite)
            autoInvite = null
          }
        }
      }
    }
    if (m.type === 'frame') {
      if (page !== 'battle') begin(m.state)
      latest = m.state
      received = performance.now() / 1000
      const old = g
      g = m.state
      for (const [i, p] of g.ps.entries()) {
        const q = old.ps[i]
        const warp = Math.hypot(p.x - q.x, p.y - q.y) > 124
        p.fromX = warp ? p.x : q.x
        p.fromY = warp ? p.y : q.y
        if (p.disc && q.disc && p.disc.age > q.disc.age) {
          p.disc.fromX = q.disc.x
          p.disc.fromY = q.disc.y
        }
      }
      if (g.over) {
        finish()
        return
      }
      const nextRound = g.round !== old.round
      const dropped = old.ps[me].alive && !g.ps[me].alive
      const ended = g.breakTime && !old.breakTime
      if (nextRound) {
        view = makeView()
        focus = me
        beep(360, 0.18)
      }
      if (g.ps[me].alive) focus = me
      else if (!g.ps[focus].alive) spectateNext()
      if (ended) beep(g.winner === me ? 855 : 320, 0.3)
      if (nextRound || dropped || ended) show('battle')
    }
  }
  ws.onclose = () => {
    clearTimeout(timeout)
    if (ws === socket) {
      home()
      toast('Room closed. Check your connection.')
    }
  }
}
function startRoom() {
  socket.send('{"type":"start"}')
}
function begin(state) {
  focus = me
  g = state
  latest = null
  paused = false
  view = makeView()
  show('battle')
  beep(290, 0.2)
}
function pause() {
  paused = !paused
  show('battle')
  if (socket) transmit()
}
function finish() {
  if (mode === 'quick') {
    const finished = socket
    socket = null
    finished?.close()
  }
  ranking = g.ps.slice().sort((a, b) => b.score - a.score)
  reward = ranking[0].score === g.ps[me].score ? 120 : 30 + g.ps[me].score * 10
  user.coins += reward
  save()
  paused = false
  show('results')
  beep(650, 0.5)
}

function controls() {
  button('Ⅱ', 1164, 22, 89, 68, pause, '', 33)
  const stick = el('div', '', 25, 506, 186, 186)
  stick.id = 'stick'
  stick.innerHTML = '<span></span>'
  function steer(e) {
    const r = stick.getBoundingClientRect()
    const x = (e.clientX - r.left - r.width / 2) / (r.width * 0.29),
      y = (e.clientY - r.top - r.height / 2) / (r.height * 0.29)
    const norm = Math.max(1, Math.hypot(x, y))
    move.x = x / norm
    move.y = y / norm
    stick.firstChild.style.transform =
      'translate(' + move.x * 58 + '%,' + move.y * 58 + '%)'
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    steer(e)
  }
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) steer(e)
  }
  stick.onlostpointercapture = () => {
    move.x = move.y = 0
    stick.firstChild.style.transform = 'none'
  }
  const fire = button('Throw', 1081, 519, 176, 176, () => {}, 'aqua round', 32)
  fire.id = 'fire'
  icon(fire, 'throw')
  fire.onpointerdown = (e) => {
    fire.setPointerCapture(e.pointerId)
    touchFire = true
    pressUntil = performance.now() + 155
  }
  fire.onlostpointercapture = () => (touchFire = false)
  const dash = button(
    'Dash',
    940,
    565,
    119,
    119,
    () => {
      move.dash = true
    },
    'round',
    26,
  )
  dash.id = 'dash'
  icon(dash, 'dash')
  button(
    emoji[user.emoji],
    1164,
    132,
    80,
    76,
    () => {
      move.emote = true
    },
    'round',
    35,
  )
}
window.addEventListener('keydown', (e) => {
  if (page === 'testThrow' && e.code === 'Escape') return show('shop')
  if (page !== 'battle') return
  if (e.code === 'Escape' && !e.repeat) {
    pause()
    return
  }
  if (paused) return
  if (g.breakTime || !g.ps[me].alive) {
    if (!g.breakTime && e.code === 'Space' && !e.repeat) {
      e.preventDefault()
      spectateNext()
    }
    return
  }
  e.preventDefault()
  keys[e.code] = true
  if (!e.repeat) {
    if (e.code.startsWith('Shift')) move.dash = true
    if (e.code === 'KeyE') move.emote = true
    if (e.code === 'Space') pressUntil = performance.now() + 155
  }
})
window.addEventListener('keyup', (e) => {
  keys[e.code] = false
})
let targetX = 0,
  targetY = 0
function aim(e) {
  const r = ui.getBoundingClientRect()
  targetX = ((e.clientX - r.left) / r.width) * 1280
  targetY = ((e.clientY - r.top) / r.height) * 720
  move.angle = aimAngle(view, g.ps[me], targetX, targetY)
}
ui.onpointerdown = (e) => {
  if (
    page !== 'battle' ||
    paused ||
    e.target !== ui ||
    !g.ps[me].alive ||
    g.breakTime
  )
    return
  aim(e)
  clickFire = true
  pressUntil = performance.now() + 150
  ui.setPointerCapture(e.pointerId)
}
ui.onpointermove = (e) => {
  if (clickFire && ui.hasPointerCapture(e.pointerId) && page === 'battle')
    aim(e)
}
ui.onlostpointercapture = (e) => {
  if (e.target === ui) clickFire = false
}
window.onblur = () => {
  reset()
  if (page === 'battle') transmit()
}
function input() {
  const held = (a, b) => (keys[a] || keys[b] ? 1 : 0)
  const x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  const y = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  const tap = performance.now() < pressUntil
  if (clickFire) move.angle = aimAngle(view, g.ps[me], targetX, targetY)
  else if (!tap) move.angle = undefined
  const u = {
    ...move,
    x: x || move.x,
    y: y || move.y,
    fire: !!(tap || keys.Space || touchFire || clickFire),
  }
  move.dash = move.emote = false
  return u
}
// Send changed controls on the next animation frame, up to 40 Hz.
// A periodic refresh keeps the server's stale-input timeout independent of FPS.
let sentAt = -Infinity,
  lastInput = ''
function transmit(force = true) {
  if (socket?.readyState !== 1) return
  const now = performance.now()
  if (!force && now - sentAt < 25) return
  const u = input()
  const message = JSON.stringify({ type: 'move', ...u }, (_, v) =>
    typeof v === 'number' ? Math.round(v * 1000) / 1000 : v,
  )
  if (
    !force &&
    message === lastInput &&
    !u.dash &&
    !u.emote &&
    now - sentAt < 250
  )
    return
  socket.send(message)
  sentAt = now
  lastInput = message
}
function renderBattle(t, elapsed) {
  if (!paused && g.ps[me].alive && !g.breakTime) transmit(false)
  let scene = g
  if (socket && latest) {
    const f = Math.min(1, Math.max(0, (t - received) * 15))
    scene = {
      ...g,
      ps: g.ps.map((p) => ({
        ...p,
        x: p.fromX + (p.x - p.fromX) * f,
        y: p.fromY + (p.y - p.fromY) * f,
        disc:
          p.disc?.fromX == null
            ? p.disc
            : {
                ...p.disc,
                x: p.disc.fromX + (p.disc.x - p.disc.fromX) * f,
                y: p.disc.fromY + (p.disc.y - p.disc.fromY) * f,
              },
      })),
    }
  }
  battlefield(scene, me, t, elapsed, view, user.motion, cue, focus)
  const extra = g.round > regulation
  const alive = g.ps.filter((p) => p.alive).length
  const meAlive = g.ps[me].alive
  const secs = Math.max(0, Math.ceil(roundLimit(g.round) - Math.max(g.t, 0)))
  const label = extra
    ? 'TIEBREAK ' + (g.round - regulation)
    : 'ROUND ' + g.round + ' / ' + regulation
  const roundColor = extra ? gold : cyan
  const closing = secs <= closeTime
  box(359, 7, 562, 69, 30, '#0b1036f5', roundColor, 3)
  g.ps.forEach((p, i) => {
    const x = 410 + i * 134
    c.save()
    c.globalAlpha = p.alive ? 1 : 0.4
    alien(p.alien, x, 44, 0.37, 0, t, true)
    c.restore()
    if (!p.alive) text('×', x, 42, 39, '#ff6595', navyColor, 4)
    text(p.score, x + 64, 41, 37, p.alive && i === me ? lime : '#fff')
    if (i === me) box(x - 18, 68, 94, 5, 3, lime)
    if (i < 3) box(x + 99, 24, 2, 33, 1, '#ffffff36')
  })
  box(419, 75, 442, 43, 21, '#0c1038ef', roundColor, 2)
  text(label, 515, 96, 21, roundColor)
  text(
    '0:' + String(secs).padStart(2, '0'),
    648,
    96,
    24,
    closing ? '#ffad5a' : '#fff',
  )
  text(alive + ' LEFT', 782, 96, 21, lime)
  if (!paused && g.breakTime) {
    const champion = g.champion >= 0
    const idx = champion ? g.champion : g.winner
    const decide = g.round >= regulation && !champion
    const tint = champion ? gold : roundColor
    box(0, 0, 1280, 720, 0, '#090b2b99')
    box(308, 187, 664, 342, 48, '#111339f5', tint, 4)
    for (let j = 0; j < 8; j++) {
      const d = j % 2 ? 1 : -1
      star(
        640 + d * (104 + Math.floor(j / 2) * 42),
        336 + Math.cos(t * 3 + j) * 51,
        6 + (j % 4) * 2,
        j % 2 ? tint : gold,
      )
    }
    text(
      champion
        ? 'CHAMPION'
        : g.winner < 0
          ? 'ROUND DRAW'
          : 'ROUND ' + g.round + ' WINNER',
      640,
      236,
      39,
      tint,
    )
    if (idx >= 0) {
      alien(g.ps[idx].alien, 640, 339 + Math.sin(t * 6) * 4, 0.78, 1, t)
      text(
        g.ps[idx].name + (idx === me ? '  (YOU)' : ''),
        640,
        451,
        33,
        colors[g.ps[idx].alien],
      )
    } else {
      text('No survivors!', 640, 338, 48, gold)
      text('No point awarded', 640, 411, 26)
    }
    const next = champion
      ? 'Final standings'
      : decide
        ? 'Tiebreak'
        : 'Round ' + (g.round + 1)
    text(next + ' in ' + Math.ceil(g.breakTime) + 's', 640, 494, 22)
  } else if (!paused && g.t < 0) {
    box(355, 190, 570, 64, 30, '#0b0d32eb', roundColor, 2)
    box(324, 402, 632, 53, 23, '#090c2de8', '#9174ec', 2)
    const pulse = -g.t % 1
    oval(640, 332, 62, 62, '#0d0b37f0', '#625698', 4)
    c.beginPath()
    c.arc(640, 332, 62, -Math.PI / 2, Math.PI * (pulse * 2 - 0.5))
    c.strokeStyle = gold
    c.lineWidth = 7
    c.stroke()
    text(
      (extra ? 'TIEBREAK' : 'ROUND ' + g.round) +
        '  •  ' +
        arenas[g.arena].toUpperCase(),
      640,
      223,
      28,
      roundColor,
    )
    text(
      Math.ceil(-g.t),
      640,
      334,
      79 + (user.motion ? Math.sin(pulse * Math.PI) * 16 : 0),
      gold,
    )
    text(
      !meAlive
        ? 'Spectating the tied leaders'
        : extra
          ? 'Last survivor wins the match'
          : 'One life. Last survivor wins the round.',
      640,
      430,
      25,
    )
  } else if (!paused) {
    if (g.t < 0.48) text('GO!', 640, 310, 90, lime)
    if (closing) {
      const p = g.ps[focus]
      const danger =
        safeRadius(g) - Math.hypot(p.x - g.center.x, p.y - g.center.y) < 180
      box(459, 132, 362, 40, 20, '#410b33ef', '#ff557e', 2)
      text(
        danger ? 'MOVE INSIDE THE RING' : 'ZONE CLOSING',
        640,
        152,
        22,
        '#ffdf79',
      )
    }
    if (!meAlive) {
      box(280, 604, 514, 76, 29, '#090e32ef', colors[g.ps[focus].alien], 3)
      text(
        extra ? 'SPECTATING  •  TIEBREAK' : 'KNOCKED OUT  •  SPECTATING',
        537,
        626,
        20,
        cyan,
      )
      text(g.ps[focus].name, 537, 657, 30)
    }
  }
  if (paused) {
    box(0, 0, 1280, 720, 0, '#04062bc9')
    text('MATCH IN PROGRESS', 640, 198, 59)
    if (socket)
      text('The round continues while this menu is open.', 640, 541, 22)
  } else if (meAlive && !g.breakTime) {
    const p = g.ps[me]
    document
      .querySelector('#dash')
      .style.setProperty('--ready', (1 - p.dash / dashTime) * 100 + '%')
    document
      .querySelector('#fire')
      .classList.toggle('busy', !!p.disc || p.cool > 0)
    const active = [
      ['boost', p.power],
      ['mega', p.mega],
      ['guard', p.guard],
    ].filter(([, left]) => left > 0)
    active.forEach(([kind, left], i) => {
      const { label, color } = pickupInfo[kind]
      const x = 640 + (i - (active.length - 1) / 2) * 190
      box(x - 88, 661, 176, 36, 17, '#090e32d9', color, 2)
      text(
        kind === 'guard' ? label : label + '  ' + Math.ceil(left),
        x,
        680,
        21,
        color,
      )
    })
    if (socket && t - received > 2)
      text('Waiting for server…', 640, 264, 32, gold)
  }
}
function draw(time) {
  const t = time / 1000,
    elapsed = Math.min(t - last || 0, 0.15)
  last = t
  sky(t, page === 'battle' ? view : null, page === 'home', user.motion)
  const wave = Math.sin(t * 2) * (user.motion ? 7 : 2)
  const card = (x, y, w, h, color, active = false) => {
    const gloss = c.createLinearGradient(x, y, x + w * 0.4, y + h)
    gloss.addColorStop(0, active ? color + '85' : '#483d92ed')
    gloss.addColorStop(0.21, '#201951f7')
    gloss.addColorStop(1, '#0f1035fa')
    box(x, y + 7, w, h, 27, '#060822')
    box(x, y, w, h, 27, gloss, color + 'a0', 2)
    box(x + 18, y + h - 9, w - 36, 3, 2, color + '32')
  }
  const title = (label) => {
    text(label, 640, 60, 51, '#7357d8', '#150d41', 11)
    text(label, 640, 55, 51, '#fff', '#352270', 5)
    for (const d of [-1, 1])
      star(640 + d * (label.length * 19 + 44), 55, 11, cyan)
  }
  if (page === 'home') {
    hangar(t, user.alien, user.skin, user.motion)
    oval(57, 55, 30, 30, '#1e1d4f', colors[user.alien], 3)
    alien(user.alien, 57, 59, 0.31, 0, t, true)
  } else if (page === 'settings') {
    title('SETTINGS')
    card(270, 109, 740, 553, '#937eff')
    box(316, 414, 648, 113, 22, '#080d31d9', '#6755af', 2)
    text('Player name', 640, 166, 29, cyan)
    const touch = navigator.maxTouchPoints > 0
    text(
      touch
        ? 'Drag to move     •     Tap Throw to aim'
        : 'Move  WASD / arrows     •     Throw  Space / click',
      640,
      449,
      23,
    )
    text(
      touch
        ? 'Dash to dodge     •     Tap ♥ to emote'
        : 'Dash  Shift     •     Emote  E     •     Menu  Esc',
      640,
      492,
      25,
      cyan,
    )
  } else if (page === 'mode' || page === 'invite') {
    social.draw(t, wave, code)
  } else if (page === 'aliens') {
    title('CHOOSE YOUR ALIEN')
    names.forEach((n, i) => {
      const x = 39 + (i % 2) * 180,
        y = 135 + Math.floor(i / 2) * 178
      card(x, y, 163, 159, colors[i], pick === i)
      const owned = user.owned.includes('a' + i)
      alien(i, x + 82, y + 90, i === pick ? 0.91 : 0.84, 0, t, true)
      if (!owned) {
        box(x + 2, y + 2, 159, 155, 25, '#080a30a8')
        box(x + 25, y + 92, 113, 39, 17, '#21103df7', gold, 2)
        text('SHOP', x + 82, y + 111, 21, gold)
      }
    })
    podium(632, 523, 0.57)
    if (dragId === null && time > returnAfter) {
      const idle = user.motion ? 0.39 * Math.sin(t * 1.1) : 0
      turn += (idle - turn) * Math.min(1, elapsed * 5)
    }
    const yaw = turn
    text('‹   Drag to turn   ›', 632, 630, 21, '#c9d6ff')
    alien(pick, 632, 358 + wave, 1.57, 0.32, t, false, { yaw, cast: 0.4 })
    disc(768 + yaw * 25, 397 + wave, 0.76, user.skin, t)
    card(865, 162, 376, 387, colors[pick])
    box(973, 195, 155, 4, 2, colors[pick])
    text(names[pick].toUpperCase(), 1050, 273, 69, colors[pick], navyColor, 10)
    text(
      [
        'Catch me if you can!',
        'One eye on the prize!',
        'Born to shine!',
        'Triple trouble!',
        'Hear me roar!',
        'Moonshot!',
      ][pick],
      1050,
      353,
      26,
    )
  } else if (page === 'arena') {
    title('CHOOSE YOUR ARENA')
    arenas.forEach((a, i) => {
      const x = 60 + i * 295
      const accent = ['#22e4ff', '#ffb020', '#e48aff', '#55ffab'][i]
      card(x, 145, 276, 355, accent, arena === i)
      text('0' + (i + 1), x + 48, 184, 22, accent)
      box(x + 76, 182, 124, 3, 1.5, accent + '66')
      at(
        x + 138,
        302 + (i === arena ? wave * 0.6 : 0),
        0.197 / arenaScale,
        -0.08,
        () => {
          c.scale(1, 0.995)
          floor(i, 3.55 + Math.sin(t) * 0.24)
        },
      )
      text(a, x + 138, 433, 27)
      text(
        ['Laser sweep', 'Meteor strikes', 'Gravity well', 'Tractor beam'][i],
        x + 138,
        469,
        20,
        accent,
      )
    })
  } else if (page === 'join') {
    title('JOIN ROOM')
    card(339, 134, 602, 398, '#9e84ff')
    alien(1, 237, 368 + wave, 1.09, 0.91, t)
    alien(2, 1046, 368 - wave, 1.09, 0.91, t)
    text('Enter the code from your host', 640, 206, 30)
  } else if (page === 'connecting') {
    logo(640, 290, 1.25)
    text('Connecting…', 640, 500, 37)
  } else if (page === 'search') {
    const left = Math.max(0, queueEnd - time),
      count = room.players.filter(Boolean).length
    title('QUICK PLAY')
    box(338, 104, 604, 59, 27, '#0d0e32d9', '#5f56c5', 2)
    text(
      arenas[room.arena] + '   •   ' + count + ' / 4 players',
      640,
      137,
      30,
      cyan,
    )
    room.players.forEach((p, i) => {
      const x = 226 + i * 276,
        col = p ? colors[p.alien] : '#8976ec'
      box(
        x - 120,
        187,
        240,
        248,
        29,
        p ? '#14134cdc' : '#0c1036cd',
        col,
        p ? 4 : 2,
      )
      if (p) {
        podium(x, 361, 0.222, col)
        alien(p.alien, x, 285 + wave * 0.42, 0.747, 0.43, t + i)
        text(i === me ? 'YOU' : p.name, x, 399, 23, i === me ? lime : '#fff')
      } else {
        for (let j = 0; j < 3; j++) {
          const r = (t * 0.8 + j / 3) % 1
          c.globalAlpha = 1 - r
          oval(x, 292, 16 + r * 63, 16 + r * 63, null, col, 4)
        }
        c.globalAlpha = 1
        text('?', x, 291, 50, '#caaaff')
        text('Searching…', x, 399, 22, '#c9caff')
      }
    })
    text(
      count === 4 || left <= 0
        ? 'Starting match…'
        : 'Match starts in ' + Math.ceil(left / 1000) + 's',
      640,
      500,
      32,
      gold,
    )
    box(315, 544, 650, 22, 11, '#0c0c35', cyan, 3)
    box(320, 549, Math.max(12, 640 * (1 - left / queueDuration)), 12, 6, cyan)
  } else if (page === 'lobby') {
    text('ROOM  ' + code, 607, 78, 58, lime)
    text(arenas[arena], 640, 159, 33)
    room.players.forEach((p, i) => {
      const x = 232 + i * 272
      box(
        x - 124,
        214,
        248,
        291,
        29,
        '#141441ee',
        i === me ? lime : '#815be5',
        4,
      )
      if (p) {
        podium(x, 396, 0.224, colors[p.alien])
        alien(p.alien, x, 309 + wave * 0.6, 0.793, 0.4, t)
      } else text('?', x, 330, 49, '#ab9bdb')
      text(p?.name || 'Open slot', x, 438, 23)
      text(
        (i === me ? 'YOU  ' : '') + (i === room.host ? 'HOST' : ''),
        x,
        477,
        18,
        lime,
      )
    })
    if (me !== room.host)
      text(
        'Waiting for host…',
        room.players.every(Boolean) ? 640 : 810,
        604,
        31,
        cyan,
      )
  } else if (page === 'testThrow' || (page === 'shop' && tab === 1)) {
    discShop.draw(elapsed)
  } else if (page === 'shop') {
    const label = tab === 0 ? names : emoji
    text(label[item], 260, 183, 46, gold)
    podium(263, 475, 0.51, gold)
    const render = (i, x, y, s) => {
      if (tab === 0) alien(i, x, y, s * 0.6, 0.3, t)
      else text(emoji[i], x, y, 73 * s, pink)
    }
    render(item, 260, 342 + wave, tab === 0 ? 1.97 : 2.35)
    costs[tab].forEach((n, i) => {
      const x = 537 + (i % 3) * 238,
        y = 146 + Math.floor(i / 3) * 214
      card(x, y, 220, 196, '#9889ff', i === item)
      render(i, x + 110, y + 78, 0.98)
      text(
        user[fields[tab]] === i
          ? 'Equipped'
          : user.owned.includes('ade'[tab] + i)
            ? 'Owned'
            : price(n),
        x + 110,
        y + 160,
        24,
        n < 0 ? cyan : gold,
      )
    })
  } else if (page === 'battle') {
    renderBattle(t, elapsed)
  } else if (page === 'results') {
    for (let i = 0; i < 82; i++)
      star(
        (i * 137) % 1280,
        (i * 325 + t * 90) % 730,
        4 + (i % 7),
        colors[i % 4],
      )
    text(
      g.champion === me ? 'VICTORY!' : 'MATCH RESULTS',
      640,
      51,
      62,
      gold,
      '#691854',
      10,
    )
    podium(640, 256, 0.37, gold)
    text(g.round + ' ROUNDS', 287, 259, 22, cyan)
    text('ROUND WINS', 974, 259, 22, cyan)
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        star(
          640 + s * (166 + i * 59),
          180 + 45 * Math.sin(i * 2 + t),
          14 + 5 * Math.sin(i + t * 4),
          gold,
        )
    alien(ranking[0].alien, 640, 177 + wave, 0.775, 1, t)
    ranking.forEach((p, i) => {
      const slide = user.motion
        ? 1 - Math.min(1, Math.max(0, (t - entered - i * 0.065) * 4))
        : 0
      const y = 325 + i * 54
      c.save()
      c.translate(-280 * slide * slide, 0)
      c.globalAlpha = 1 - slide
      box(
        316,
        y - 24,
        648,
        48,
        22,
        i ? '#0b0f39ef' : '#703b0c',
        i ? '#8154df' : gold,
        2,
      )
      text(
        i && p.score === ranking[i - 1].score
          ? ranking.findIndex((q) => q.score === p.score) + 1
          : i + 1,
        367,
        y,
        29,
      )
      alien(p.alien, 440, y + 4, 0.33, 0, t, true)
      text(
        p.name + (p === g.ps[me] ? '  (you)' : ''),
        612,
        y,
        p.name.length > 9 ? 19 : 23,
        p === g.ps[me] ? lime : '#fff',
      )
      text(p.kos + ' KO', 810, y, 19, '#ffc864')
      text(p.score, 911, y, 28)
      c.restore()
    })
    text('●  Coins earned   +' + reward, 640, 556, 32, gold)
  }
  if (until > t) {
    box(344, 114, 592, 56, 25, '#151044fa', cyan, 2)
    text(notice, 640, 142, 24)
  }
  requestAnimationFrame(draw)
}
const navyColor = '#0a1136'
const invite = new URLSearchParams(location.search).get('room')
if (invite && /^[A-Z0-9]{6}$/.test(invite)) {
  code = invite
  mode = 'join'
  prev = 'mode'
  show('aliens')
  history.replaceState({}, '', '/')
} else home()
social.start()
requestAnimationFrame(draw)
