import {
  discCosts,
  firstRemix,
  discId,
  balanceFor,
  amount,
  equip,
  isRemix,
  isLocked,
  plasmaOf,
  discName,
} from './discs.js'
import { createDiscShop, shopCard, shopTitle } from './disc-shop.js'
import { createTopUp } from './top-up.js'
import { createFriends } from './social.js'
import { sceneTime } from './slice.js'
import { createNet, protocol } from './net.js'
import { side, columns, stand, shelf } from './layout.js'
import {
  canFill,
  fill,
  leaveFill,
  canInstall,
  install,
  watchInstall,
  catchBack,
  onBack,
} from './phone.js'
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
  nextArena,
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
  beginFrame,
  pace,
  prepare,
  text,
  star,
  hangar,
  aimAngle,
  pickupInfo,
  makeView,
  oval,
  shade,
  coin,
  gem,
  emote,
  tag,
  textWidth,
  fit,
  measure,
} from './art.js'

const ui = document.querySelector('#ui')
let focus = 0
// When the followed player was knocked out. The camera stays for the scene.
let fallen = 0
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
  coins: 0,
  gems: 0,
  owned: ['a0', 'a1', 'a2', 'a3', 'd0', 'e0'],
  sound: true,
  full: true,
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
// Another open tab may earn, spend or redeem. Without this, the next save
// here would put the old balance back.
window.addEventListener('storage', (e) => {
  if (e.key !== saveKey || !e.newValue) return
  const { coins, gems, owned, claim } = JSON.parse(e.newValue)
  Object.assign(user, { coins, gems, owned, claim })
})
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
  back: '<path d="M20 12H5M11 5l-7 7 7 7" stroke-width="3.4"/>',
  next: '<path d="M8 4l8 8-8 8" stroke-width="3.4"/>',
  previous: '<path d="M16 4l-8 8 8 8" stroke-width="3.4"/>',
  close: '<path d="M5 5l14 14M19 5L5 19" stroke-width="3.6"/>',
  plus: '<path d="M12 4v16M4 12h16" stroke-width="3.6"/>',
  pause:
    '<rect x="5" y="3.5" width="5" height="17" rx="1.6" fill="currentColor" stroke="none"/><rect x="14" y="3.5" width="5" height="17" rx="1.6" fill="currentColor" stroke="none"/>',
  again: '<path d="M20 12a8 8 0 1 1-2.6-5.9M20.5 2.5V8H15" stroke-width="3"/>',
  shuffle:
    '<path d="M2 6h4l11 12h4M2 18h4l3-3.4M14 9.2l3-3.2h4M18.5 3l3 3-3 3M18.5 15l3 3-3 3"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M16 4.5A2.5 2.5 0 0 0 13.5 3h-8A2.5 2.5 0 0 0 3 5.5v8A2.5 2.5 0 0 0 4.5 16"/>',
  edit: '<path d="M4 20l1-5L16 4l4 4L9 19Z"/>',
  sound: '<path d="M3 9v6h4l6 5V4L7 9ZM17 8.5q3 3.5 0 7M20 5.5q5 6.5 0 13"/>',
  effects:
    '<path d="M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM19 15l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z"/>',
  full: '<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6" stroke-width="3"/>',
  install: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16" stroke-width="3"/>',
  exit: '<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M16 7l5 5-5 5M21 12H9"/>',
  emote0:
    '<path d="M12 21C1 13 2 4 8 4q3 0 4 3 1-3 4-3c6 0 7 9-4 17Z" fill="currentColor"/>',
  emote1:
    '<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8Z" fill="currentColor"/>',
  emote2: '<path d="M12 3v10M12 20v.1" stroke-width="5"/>',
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
function beep(hz = 510, len = 0.09, wait = 0) {
  if (!user.sound) return
  try {
    audio ??= new AudioContext()
    const osc = audio.createOscillator(),
      vol = audio.createGain()
    osc.connect(vol)
    vol.connect(audio.destination)
    const start = audio.currentTime + wait
    osc.frequency.setValueAtTime(hz, start)
    osc.frequency.exponentialRampToValueAtTime(hz * 1.5, start + len)
    vol.gain.setValueAtTime(0.05, start)
    vol.gain.exponentialRampToValueAtTime(0.0001, start + len)
    osc.start(start)
    osc.stop(start + len)
  } catch {}
}
// Filtered noise: a swish for the blade and a splat for the goo.
let hiss
function noise(from, to, len, level, wait = 0) {
  if (!user.sound) return
  try {
    audio ??= new AudioContext()
    if (!hiss) {
      hiss = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate)
      const data = hiss.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const source = audio.createBufferSource(),
      band = audio.createBiquadFilter(),
      vol = audio.createGain(),
      start = audio.currentTime + wait
    source.buffer = hiss
    source.connect(band)
    band.connect(vol)
    vol.connect(audio.destination)
    band.type = 'bandpass'
    band.frequency.setValueAtTime(from, start)
    band.frequency.exponentialRampToValueAtTime(to, start + len)
    vol.gain.setValueAtTime(level, start)
    vol.gain.exponentialRampToValueAtTime(0.0001, start + len)
    source.start(start)
    source.stop(start + len)
  } catch {}
}
function cue(type, point) {
  if (type === 'slice') {
    noise(6800, 1500, 0.13, 0.2)
    noise(1100, 210, 0.3, 0.34, 0.1)
    noise(700, 160, 0.2, 0.22, 0.8)
    return
  }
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
  item = user.skin || 1,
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
  net,
  seen,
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
  choose(id) {
    item = id
    show('shop')
  },
})
const topUp = createTopUp({
  user,
  save,
  button,
  field,
  tile,
  toast: (s) => toast(s),
  reload(message, success) {
    if (page === 'home' || page === 'shop') show(page)
    toast(message)
    if (success) beep(880, 0.3)
  },
})
const topUpTab = 3
function openTopUp() {
  tab = topUpTab
  show('shop')
}
const emoteNames = ['Heart', 'Star', 'Hey!']
const costs = [[0, 0, 0, 0, 900, -75], discCosts, [0, 250, 300]]
const fields = ['alien', 'skin', 'emoji']
const playerName = () => user.name || names[user.alien]
const toast = (s) => social.message(s)
// Touch gets a joystick and larger buttons.
const touch = window.matchMedia('(any-pointer: coarse)').matches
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
// The first tap fills the screen, and so does every match. Someone who leaves
// full screen in between keeps the browser's bars until then.
let filled = false
function fillScreen() {
  filled = true
  if (user.full) fill()
}
function button(label, x, y, w, h, action, cls = '', size = 30) {
  const b = el('button', label, x, y, w, h, cls, size)
  b.onclick = () => {
    beep()
    if (!filled) fillScreen()
    action()
  }
  return b
}
function iconButton(name, label, x, y, w, h, action, cls = '', size = 34) {
  const b = icon(button('', x, y, w, h, action, 'icon-only ' + cls, size), name)
  b.setAttribute('aria-label', label)
  return b
}
const back = (fn) =>
  iconButton('back', 'Back', 23 - side.left, 14, 98, 84, fn, '', 40)
function toggle(name, label, x, y, w, on, change) {
  const b = icon(button(label, x, y, w, 84, flip, 'switch', 30), name)
  b.setAttribute('role', 'switch')
  b.setAttribute('aria-checked', on)
  function flip() {
    on = !on
    b.setAttribute('aria-checked', on)
    change(on)
    save()
  }
  return b
}
function soundToggle(x, y, w) {
  return toggle('sound', 'Sound', x, y, w, user.sound, (on) => {
    user.sound = on
  })
}
function money(cost, size) {
  const span = document.createElement('span')
  span.className = cost < 0 ? 'gem' : 'coin'
  span.style.fontSize = size + 'em'
  return span
}
function tile(label, x, y, w, h, active, fn) {
  const b = button('', x, y, w, h, fn, 'tile')
  b.setAttribute('aria-label', label)
  b.setAttribute('aria-pressed', active)
  return b
}
function field(value, placeholder, x, y, w, maxLength) {
  const input = el('input', '', x, y, w, 84)
  Object.assign(input, { value, placeholder, maxLength, autocomplete: 'off' })
  input.setAttribute('aria-label', placeholder)
  return input
}
function counters() {
  const extra = Math.min(34, side.right / 4)
  for (const [x, w, n, cost] of [
    [893 - extra * 2, 188, user.coins, 1],
    [1092 - extra, 165, user.gems, -1],
  ]) {
    const total = Number(n).toLocaleString('en-US')
    const short =
      n < 1e5
        ? total
        : n < 1e6
          ? Math.floor(n / 1e3) + 'K'
          : Math.floor(n / 1e5) / 10 + 'M'
    const b = icon(
      button(
        '',
        x + side.right,
        14,
        w + extra,
        84,
        openTopUp,
        'chip',
        fit(short, 31, w - 100 + extra),
      ),
      'plus',
    )
    b.setAttribute(
      'aria-label',
      total + (cost < 0 ? ' diamonds' : ' coins') + ', get more',
    )
    b.prepend(money(cost, 1), short)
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
  icon,
  iconButton,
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
// Aliens, discs and emotes: a grid to choose from and one button to buy.
function shelves() {
  if (tab === 1) discShop.controls(item)
  else
    costs[tab].forEach((_, i) => {
      tile(
        (tab === 0 ? names : emoteNames)[i],
        ...shelf(i, tab === 2 ? 224 : 126),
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
  const discs = tab === 1
  const { left, width } = stand()
  if (discs && isLocked(user, item)) {
    const label = 'Get ' + discName(plasmaOf(item)) + ' first'
    button(
      label,
      left,
      578,
      width,
      86,
      () => {
        item = plasmaOf(item)
        show('shop')
      },
      'aqua',
      fit(label, 34, 340),
    )
    return
  }
  const short = owned ? 0 : Math.abs(cost) - user[currency]
  const upgrade = discs && isRemix(item)
  const buy = button(
    equipped
      ? 'Equipped'
      : owned
        ? 'Equip'
        : short > 0
          ? 'Need'
          : upgrade
            ? 'Upgrade'
            : 'Buy',
    left,
    578,
    width,
    86,
    () => {
      if (!equip(user, fieldName, key, item, cost)) {
        openTopUp()
        return toast(
          'You need ' +
            amount(short) +
            ' more ' +
            (cost < 0 ? 'diamonds' : 'coins'),
        )
      }
      save()
      show('shop')
      if (discs && !owned && item && !upgrade)
        toast(discName(item + firstRemix - 1) + ' unlocked')
    },
    equipped ? 'aqua' : short > 0 ? 'poor' : 'lime',
    38,
  )
  if (!owned) {
    buy.append(money(cost, 0.95))
    buy.append(short > 0 ? amount(short) + ' more' : amount(cost))
  }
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
  if (page === 'shop' && s !== 'shop') {
    social.message('')
    topUp.leave()
  }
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
  if (s !== 'home') catchBack()
  document.body.dataset.page = s
  document.body.classList.toggle('reduced', !user.motion)
  ui.replaceChildren()
  reset()
  if (s === 'home') {
    counters()
    const pilot = button(
      playerName(),
      26 - side.left,
      14,
      294,
      84,
      () => show('settings'),
      'profile',
      fit(playerName(), 32, 150),
    )
    pilot.style.setProperty('--pilot', colors[user.alien])
    pilot.setAttribute('aria-label', playerName() + ', edit profile')
    icon(pilot, 'edit')
    pilot.append(pilot.firstChild)
    icon(
      button('QUICK PLAY', 420, 476, 440, 108, quickPlay, 'lime quick', 58),
      'play',
    )
    ;[
      ['Friends', '#66eeff', () => show('mode')],
      [
        'Aliens',
        '#ff8fe6',
        () => {
          prev = 'home'
          pick = user.alien
          show('aliens')
        },
      ],
      ['Shop', '#ffd66a', () => show('shop')],
      ['Settings', '#d3b8ff', () => show('settings')],
    ].forEach(([label, tint, action], i) => {
      const b = button(label, 150 + i * 248, 602, 236, 90, action, 'nav', 33)
      b.style.setProperty('--tint', tint)
      icon(b, label.toLowerCase())
    })
  } else if (s === 'settings') {
    back(home)
    const { extras, top } = settings()
    const input = field(user.name, 'Player name', 440, top + 66, 400, 12)
    soundToggle(316, top + 172, 316)
    toggle('effects', 'Effects', 648, top + 172, 316, user.motion, (on) => {
      user.motion = on
      document.body.classList.toggle('reduced', !on)
    })
    extras.forEach((add, i) =>
      add(316 + i * 332, top + 272, extras.length > 1 ? 316 : 648),
    )
    const submit = () => {
      user.name = input.value.replace(/[^A-Za-z0-9 _-]/g, '').trim()
      save()
      home()
    }
    button(
      'Save',
      490,
      top + (extras.length ? 382 : 282),
      300,
      90,
      submit,
      'lime',
      40,
    )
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
      tile(names[i], ...cell(i), i === pick, () => {
        if (owned) {
          pick = i
          show('aliens')
        } else {
          tab = 0
          item = i
          show('shop')
        }
      })
    }
    button(
      prev === 'home' ? 'Select' : 'Ready',
      about().x + 24,
      434,
      about().w - 48,
      92,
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
    columns(4, 60, 1221, 19).forEach(({ x, w }, i) =>
      tile(arenas[i], x, 145, w, 355, arena === i, () => {
        arena = i
        show('arena')
      }),
    )
    icon(
      button(
        'Random',
        306,
        556,
        260,
        88,
        () => {
          arena = (arena + 1 + Math.floor(Math.random() * 3)) % 4
          show('arena')
        },
        '',
        34,
      ),
      'shuffle',
    )
    button(
      'Create Room',
      586,
      556,
      388,
      88,
      () => {
        code = crypto.randomUUID().slice(0, 6).toUpperCase()
        connect(true)
      },
      'lime',
      40,
    )
  } else if (s === 'join') {
    back(() => show('aliens'))
    const input = field(code, 'Room code', 442, 272, 396, 6)
    input.classList.add('code-input')
    input.style.fontSize = '3.4cqw'
    const submit = () => {
      code = input.value.toUpperCase().trim()
      if (/^[A-Z0-9]{6}$/.test(code)) connect(false)
      else toast('Enter a six-character code')
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter') submit()
    }
    button('Join Room', 442, 386, 396, 88, submit, 'lime', 40)
  } else if (s === 'connecting' || s === 'lobby') {
    back(home)
    if (s === 'lobby') {
      icon(
        button(
          'Copy link',
          862,
          31,
          206,
          84,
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
          29,
        ),
        'copy',
      )
      const seats = columns(4, 108, 1172, 24)
      room.players.forEach((p, i) => {
        if (p) return
        const b = button(
          'Invite friend',
          seats[i].x,
          200,
          seats[i].w,
          305,
          () => show('invite'),
          'slot',
          28,
        )
        icon(b, 'plus')
      })
      if (me === room.host)
        icon(button('Start', 460, 546, 360, 96, startRoom, 'lime', 50), 'play')
    }
  } else if (s === 'search') {
    button('Cancel', 510, 602, 260, 86, home, '', 34)
  } else if (s === 'shop') {
    back(home)
    counters()
    const tabs = columns(4, 133, 883 - Math.min(68, side.right / 2), 8)
    ;['Aliens', 'Disc Skins', 'Emotes', 'Top Up'].forEach((label, i) => {
      button(
        label,
        tabs[i].x,
        14,
        tabs[i].w,
        84,
        () => {
          tab = i
          item = i === 1 ? user.skin || 1 : 0
          show('shop')
        },
        tab === i ? 'aqua' : '',
        tabs[i].w > 200 ? 32 : 29,
      )
    })
    if (tab === topUpTab) topUp.controls()
    else shelves()
  } else if (s === 'battle') {
    social.screen(s)
    if (paused) {
      icon(button('Resume', 460, 284, 360, 88, pause, 'lime', 40), 'play')
      soundToggle(460, 386, 360)
      icon(button('Leave match', 460, 484, 360, 84, home, '', 32), 'exit')
      return
    }
    if (g.breakTime) return
    if (!g.ps[me].alive) {
      pauseButton()
      if (g.ps.filter((p) => p.alive).length > 1) {
        const b = button('Next', 818, 600, 180, 86, spectateNext, 'aqua', 34)
        b.id = 'watch'
        icon(b, 'next')
        b.append(b.firstChild)
      }
      return
    }
    controls()
  } else if (s === 'results') {
    const { x, w } = standings()
    const again = [x, 594, w * 0.53, 92]
    if (mode === 'quick')
      icon(button('Play Again', ...again, quickPlay, 'lime', 38), 'play')
    else if (me === room.host)
      icon(button('Rematch', ...again, startRoom, 'lime', 38), 'again')
    else el('div', 'Waiting for host', ...again, 'chip', 26)
    button('Main Menu', x + w * 0.55, 594, w * 0.45, 92, home, '', 36)
  }
  if (s !== 'battle') social.screen(s)
}
// Places that the buttons above and the art below share.
function cell(i) {
  const w = 163 + side.left * 0.25
  return [
    39 - side.left + (i % 2) * (w + 17),
    135 + Math.floor(i / 2) * 178,
    w,
    159,
  ]
}
const about = () => ({ x: 865 + side.right * 0.6, w: 376 + side.right * 0.4 })
const standings = () => ({
  x: 598 - side.left * 0.3,
  w: 632 + side.left * 0.3 + side.right,
})
function settings() {
  const extras = []
  if (canFill)
    extras.push((x, y, w) =>
      toggle('full', 'Full screen', x, y, w, user.full, (on) => {
        user.full = on
        on ? fill() : leaveFill()
      }),
    )
  if (canInstall())
    extras.push((x, y, w) =>
      icon(
        button('Install app', x, y, w, 84, () => install(toast), '', 30),
        'install',
      ),
    )
  return { extras, top: extras.length ? 134 : 180 }
}
function quickPlay() {
  mode = 'quick'
  me = 0
  room = null
  g = null
  connect(false)
}
function connect(create) {
  fillScreen()
  show('connecting')
  const params = new URLSearchParams({
    name: user.name,
    alien: user.alien,
    skin: user.skin,
    emoji: user.emoji,
    arena,
    v: protocol,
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
      received = performance.now() / 1000
      if (page !== 'battle') net = createNet(me, follow)
      net.receive(m, received)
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
// Runs for every frame of the match at the time it is due on screen.
function follow(state) {
  if (page !== 'battle') begin(state)
  const old = g
  g = state
  if (g.over) {
    finish()
    return
  }
  const now = performance.now() / 1000
  const nextRound = g.round !== old.round
  const dropped = old.ps[me].alive && !g.ps[me].alive
  const ended = g.breakTime && !old.breakTime
  if (nextRound) {
    view = makeView()
    focus = me
    lastInput = ''
    beep(360, 0.18)
  }
  if (old.ps[focus].alive && !g.ps[focus].alive) fallen = now
  if (g.ps[me].alive) focus = me
  else if (!g.ps[focus].alive && now - fallen > sceneTime) spectateNext()
  if (ended) beep(g.winner === me ? 855 : 320, 0.3, sceneTime)
  if (nextRound || dropped || ended) show('battle')
}
function startRoom() {
  socket.send('{"type":"start"}')
}
function begin(state) {
  focus = me
  g = seen = state
  lastInput = ''
  paused = false
  view = makeView()
  show('battle')
  beep(290, 0.2)
}
function pause() {
  paused = !paused
  show('battle')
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

const pauseButton = () =>
  iconButton('pause', 'Menu', 1165 + side.right, 14, 92, 84, pause, '', 38)
function controls() {
  pauseButton()
  if (touch) joystick()
  const fire = button(
    'Throw',
    ...(touch
      ? [1081 + side.right * 0.92, 519, 176, 176]
      : [1112 + side.right * 0.92, 542, 138, 138]),
    () => {},
    'aqua round',
    touch ? 36 : 28,
  )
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
    ...(touch
      ? [935 + side.right * 0.92, 565, 124, 124]
      : [996 + side.right * 0.92, 574, 100, 100]),
    () => {
      move.dash = true
    },
    'round',
    touch ? 28 : 24,
  )
  dash.id = 'dash'
  icon(dash, 'dash')
  iconButton(
    'emote' + user.emoji,
    'Emote',
    1169 + side.right,
    108,
    84,
    84,
    () => {
      move.emote = true
    },
    'round',
    36,
  )
}
function joystick() {
  // A little inside the edge, where phones look for their back gesture.
  const stick = el('div', '', 25 - side.left * 0.88, 500, 194, 194)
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
}
window.addEventListener('keydown', (e) => {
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
  move.angle = aimAngle(view, seen.ps[me], targetX, targetY)
}
const art = document.querySelector('#art')
// The canvas is wider than the layout on some screens and is aimable as well.
ui.onpointerdown = art.onpointerdown = (e) => {
  if (
    page !== 'battle' ||
    paused ||
    e.target !== e.currentTarget ||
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
  // Animation stops in the background, so let go of the controls now.
  if (page === 'battle' && socket && net) send(net.tick, empty())
}
function input() {
  const held = (a, b) => (keys[a] || keys[b] ? 1 : 0)
  const x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  const y = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  const tap = performance.now() < pressUntil
  if (clickFire) move.angle = aimAngle(view, seen.ps[me], targetX, targetY)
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
const read = () =>
  paused || g.breakTime || !g.ps[me].alive ? empty() : input()
// Send controls when they change. A periodic refresh keeps the server from
// treating a held key as a lost connection.
let sentAt = -Infinity,
  lastInput = ''
function send(n, u) {
  if (socket?.readyState !== 1) return false
  const now = performance.now()
  const controls = JSON.stringify(u, (_, v) =>
    typeof v === 'number' ? Math.round(v * 1000) / 1000 : v,
  )
  const news = controls !== lastInput || u.dash || u.emote
  if (!news && now - sentAt < 250) return false
  const label = news ? { n } : { n, same: true }
  socket.send(
    JSON.stringify({ type: 'move', ...label, ...JSON.parse(controls) }),
  )
  sentAt = now
  lastInput = controls
  return news
}
// Two fighters on each side of the clock, with the round underneath.
function hud({ label, roundColor, secs, closing, alive, t }) {
  box(486, 66, 308, 50, 18, '#0b0d33e6', '#5d58c4', 3)
  box(318, 8, 644, 72, 26, '#0b0d33f2', '#5d58c4', 3)
  g.ps.forEach((p, i) => {
    const x = 327 + i * 126 + (i > 1 ? 122 : 0)
    if (i === me) {
      box(x, 15, 126, 58, 20, colors[p.alien] + '3d', colors[p.alien], 2.5)
    }
    c.save()
    c.globalAlpha = p.alive ? 1 : 0.35
    alien(p.alien, x + 41, 46, 0.4, 0, t, true)
    text(p.score, x + 95, 46, 38, '#fff')
    c.restore()
    if (!p.alive) text('×', x + 41, 43, 46, '#ff6595', navyColor, 5)
  })
  const hurry = secs <= 10 && user.motion ? 1 + 0.07 * Math.sin(t * 12) : 1
  box(584, 2, 112, 84, 24, closing ? '#5b1238' : '#241b6b', roundColor, 3)
  at(640, 47, hurry, 0, () =>
    text(secs, 0, 0, 52, closing ? '#ffb765' : '#fff'),
  )
  text(label, 502, 100, 22, roundColor, null, 0, 'left')
  text(alive + ' left', 778, 100, 22, lime, null, 0, 'right')
}
function renderBattle(t, elapsed) {
  const live = socket && net
  if (live) {
    net.advance(t, elapsed, read, send)
    if (page !== 'battle') return
  }
  seen = live ? net.scene() : g
  battlefield(seen, me, t, elapsed, view, user.motion, cue, focus)
  const extra = g.round > regulation
  const alive = g.ps.filter((p) => p.alive).length
  const meAlive = g.ps[me].alive
  const secs = Math.max(0, Math.ceil(roundLimit(g.round) - Math.max(g.t, 0)))
  const label = extra
    ? 'TIEBREAK ' + (g.round - regulation)
    : 'ROUND ' + g.round + ' / ' + regulation
  const roundColor = extra ? gold : cyan
  const closing = secs <= closeTime
  hud({ label, roundColor, secs, closing, alive, t })
  // Let the last cut play out before the banner covers it.
  const cutting = view.runners.some((r) => r.slice?.age < sceneTime)
  if (!paused && g.breakTime && !cutting) {
    const champion = g.champion >= 0
    const idx = champion ? g.champion : g.winner
    const decide = g.round >= regulation && !champion
    const tint = champion ? gold : roundColor
    shade('#090b2b99')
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
    const map = arenas[nextArena(g)]
    const next = champion
      ? 'Final standings'
      : (decide ? 'Tiebreak' : 'Round ' + (g.round + 1)) + '  •  ' + map
    text(next + ' in ' + Math.ceil(g.breakTime) + 's', 640, 494, 22)
  } else if (!paused && g.breakTime) {
    // Nothing covers the scene.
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
      const p = g.ps[me]
      const danger =
        meAlive &&
        safeRadius(g) - Math.hypot(p.x - g.center.x, p.y - g.center.y) < 180
      const warn = danger ? 'Get inside the ring!' : 'Zone closing'
      const w = textWidth(warn, 26) + 56
      box(640 - w / 2, 128, w, 44, 22, '#4d0c37f2', '#ff557e', 3)
      text(warn, 640, 151, 26, danger ? '#fff' : '#ffdf79')
    }
    if (!meAlive && g.ps[focus].alive) {
      box(280, 600, 514, 82, 29, '#090e32ef', colors[g.ps[focus].alien], 3)
      text(
        extra ? 'Tiebreak  •  Spectating' : 'Knocked out  •  Spectating',
        537,
        623,
        23,
        cyan,
      )
      text(g.ps[focus].name, 537, 657, 30)
    }
  }
  if (paused) {
    shade('#04062bc9')
    box(416, 138, 448, 460, 40, '#17124af5', '#5d58c4', 3)
    text('MENU', 640, 196, 50)
    text('The match keeps going', 640, 246, 22, cyan, null)
  } else if (meAlive && !g.breakTime) {
    const p = (live && net.mine) || g.ps[me]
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
      const x = 640 + (i - (active.length - 1) / 2) * 196
      box(x - 92, 654, 184, 42, 20, '#0b0d33e6', color, 3)
      text(
        kind === 'guard' ? label : label + '  ' + Math.ceil(left),
        x,
        676,
        24,
        color,
      )
    })
    if (socket && t - received > 2)
      text('Waiting for server…', 640, 264, 32, gold)
  }
}
function draw(time) {
  // Ask for the next frame first, so one failed frame cannot stop the game.
  requestAnimationFrame(draw)
  pace(time / 1000 - last)
  if (!beginFrame()) return
  const t = time / 1000,
    elapsed = Math.min(t - last || 0, 0.15)
  last = t
  sky(t, page === 'battle' ? view : null, page === 'home', user.motion)
  const wave = Math.sin(t * 2) * (user.motion ? 7 : 2)
  const card = (x, y, w, h, color, active = false) => {
    const face = c.createLinearGradient(0, y, 0, y + h)
    face.addColorStop(0, active ? '#51419c' : '#372b80')
    face.addColorStop(0.45, '#1f185a')
    face.addColorStop(1, '#141042')
    box(x, y + 7, w, h, 28, '#07061f')
    box(x, y, w, h, 28, face, active ? lime : '#5d58c4', active ? 4 : 3)
    box(x + 26, y + 5, w - 52, 3, 1.5, color + (active ? 'aa' : '66'))
  }
  const title = (label) => {
    text(label, 640, 63, 54, '#6a4fd6', '#150d41', 12)
    text(label, 640, 57, 54, '#fff', '#2a1a68', 7)
    const half = textWidth(label, 54) / 2 + 38
    for (const d of [-1, 1]) star(640 + d * half, 57, 12, cyan)
  }
  if (page === 'home') {
    hangar(t, user.alien, user.skin, user.motion)
    const x = 68 - side.left
    oval(x, 56, 40, 40, '#1e1d4f', colors[user.alien], 3)
    alien(user.alien, x, 61, 0.41, 0, t, true)
  } else if (page === 'settings') {
    title('SETTINGS')
    const { extras, top } = settings()
    card(270, top - 20, 740, extras.length ? 526 : 426, '#937eff')
    text('Player name', 640, top + 30, 28, cyan)
  } else if (page === 'mode' || page === 'invite') {
    social.draw(t, wave, code)
  } else if (page === 'aliens') {
    title('CHOOSE YOUR ALIEN')
    names.forEach((n, i) => {
      const [x, y, w, h] = cell(i),
        mid = x + w / 2,
        cost = costs[0][i]
      const owned = user.owned.includes('a' + i)
      card(x, y, w, h, colors[i], pick === i)
      c.save()
      c.globalAlpha = owned ? 1 : 0.45
      alien(i, mid, y + 72, i === pick ? 0.8 : 0.74, 0, t, true)
      c.restore()
      if (owned) text(n, mid, y + 134, 26, pick === i ? lime : '#fff')
      else {
        const label = amount(cost),
          half = (textWidth(label, 23) + 30) / 2
        box(mid - half - 14, y + 115, half * 2 + 28, 36, 18, navyColor)
        ;(cost < 0 ? gem : coin)(mid - half + 11, y + 133)
        text(label, mid + 14, y + 134, 23, cost < 0 ? cyan : gold, null)
      }
      if (user.alien === i && pick !== i) tag('IN USE', x + w - 42, y + 5, cyan)
    })
    podium(632, 523, 0.53)
    if (dragId === null && time > returnAfter) {
      const idle = user.motion ? 0.39 * Math.sin(t * 1.1) : 0
      turn += (idle - turn) * Math.min(1, elapsed * 5)
    }
    const yaw = turn
    text('Drag to turn', 632, 632, 23, '#c9d6ff')
    for (const d of [-1, 1]) {
      c.beginPath()
      c.moveTo(632 + d * 84, 625)
      c.lineTo(632 + d * 91, 632)
      c.lineTo(632 + d * 84, 639)
      c.lineWidth = 3
      c.strokeStyle = '#c9d6ff'
      c.stroke()
    }
    alien(pick, 632, 358 + wave, 1.57, 0.32, t, false, { yaw, cast: 0.4 })
    disc(768 + yaw * 25, 397 + wave, 0.76, user.skin, t)
    const { x: from, w: wide } = about(),
      mid = from + wide / 2
    card(from, 162, wide, 387, colors[pick])
    text(pick + 1 + ' of 6', mid, 202, 23, '#b8b2f5', null)
    text(names[pick].toUpperCase(), mid, 270, 78, colors[pick], navyColor, 12)
    text(
      [
        'Catch me if you can!',
        'One eye on the prize!',
        'Born to shine!',
        'Triple trouble!',
        'Hear me roar!',
        'Moonshot!',
      ][pick],
      mid,
      342,
      29,
    )
    text('Every alien plays the same', mid, 391, 23, '#b8b2f5', null)
  } else if (page === 'arena') {
    title('PICK THE FIRST ARENA')
    text('Every round moves to another arena', 640, 529, 23, '#d6d2ff')
    columns(4, 60, 1221, 19).forEach(({ x, w }, i) => {
      const mid = x + w / 2
      const accent = ['#22e4ff', '#ffb020', '#e48aff', '#55ffab'][i]
      card(x, 145, w, 355, accent, arena === i)
      at(
        mid,
        278 + (i === arena ? wave * 0.6 : 0),
        (0.203 / arenaScale) * Math.min(1.16, w / 276),
        -0.08,
        () => {
          c.scale(1, 0.995)
          floor(i, 3.55 + Math.sin(t) * 0.24)
        },
      )
      text(arenas[i], mid, 414, 32)
      tag(
        ['Laser sweep', 'Meteor strikes', 'Gravity well', 'Tractor beam'][i],
        mid,
        459,
        accent,
      )
    })
  } else if (page === 'join') {
    title('JOIN ROOM')
    card(339, 134, 602, 398, '#9e84ff')
    alien(1, 237, 368 + wave, 1.09, 0.91, t)
    alien(2, 1046, 368 - wave, 1.09, 0.91, t)
    text('Enter the code from your host', 640, 212, 32)
  } else if (page === 'connecting') {
    logo(640, 290, 1.25)
    text('Connecting', 640, 512, 38)
    for (let i = 0; i < 3; i++) {
      const hop = user.motion ? Math.max(0, Math.sin(t * 6 - i * 0.8)) : 0
      oval(612 + i * 28, 566 - hop * 12, 7, 7, [cyan, pink, lime][i])
    }
  } else if (page === 'search') {
    prepare(arena)
    const left = Math.max(0, queueEnd - time),
      count = room.players.filter(Boolean).length
    title('QUICK PLAY')
    box(400, 104, 480, 54, 27, '#0b0d33e6', '#5d58c4', 3)
    text(arenas[room.arena], 424, 132, 28, cyan, navyColor, 5, 'left')
    text(count + ' of 4 players', 856, 132, 24, '#fff', null, 0, 'right')
    const seats = columns(4, 106, 1174, 36)
    room.players.forEach((p, i) => {
      const seat = seats[i],
        x = seat.x + seat.w / 2,
        col = p ? colors[p.alien] : '#8976ec'
      box(
        seat.x,
        187,
        seat.w,
        248,
        29,
        p ? '#241b6be6' : '#0c1036b8',
        p ? col : '#4d47a0',
        p ? 4 : 3,
      )
      if (p) {
        podium(x, 361, 0.222, col)
        alien(p.alien, x, 285 + wave * 0.42, 0.747, 0.43, t + i)
        text(
          i === me ? 'You' : p.name,
          x,
          403,
          fit(p.name, 27, 204),
          i === me ? lime : '#fff',
        )
      } else {
        for (let j = 0; j < 3; j++) {
          const r = (t * 0.8 + j / 3) % 1
          c.globalAlpha = 1 - r
          oval(x, 292, 16 + r * 63, 16 + r * 63, null, col, 4)
        }
        c.globalAlpha = 1
        text('?', x, 293, 54, '#caaaff')
        text('Searching', x, 403, 23, '#b8b2f5', null)
      }
    })
    text(
      count === 4 || left <= 0
        ? 'Starting match…'
        : 'Match starts in ' + Math.ceil(left / 1000),
      640,
      488,
      36,
      gold,
    )
    text('Bots fill any empty spots', 640, 528, 23, '#d6d2ff')
    box(340, 556, 600, 24, 12, '#0a0c30', '#5d58c4', 3)
    box(345, 561, Math.max(14, 590 * (1 - left / queueDuration)), 14, 7, lime)
  } else if (page === 'lobby') {
    prepare(arena)
    text('Room code', 214, 73, 26, '#d6d2ff', navyColor, 5, 'left')
    ;[...code].forEach((letter, i) => {
      box(366 + i * 80, 38, 68, 70, 16, '#0a0c30', '#6c62d8', 3)
      text(letter, 400 + i * 80, 75, 46, lime, null)
    })
    text(arenas[arena], 640, 158, 34)
    const seats = columns(4, 108, 1172, 24)
    room.players.forEach((p, i) => {
      if (!p) return
      const seat = seats[i],
        x = seat.x + seat.w / 2
      box(
        seat.x,
        200,
        seat.w,
        305,
        30,
        '#241b6be6',
        i === me ? lime : colors[p.alien],
        4,
      )
      podium(x, 388, 0.224, colors[p.alien])
      alien(p.alien, x, 301 + wave * 0.6, 0.793, 0.4, t)
      text(p.name, x, 437, fit(p.name, 30, 218))
      const roles = []
      if (i === me) roles.push(['You', lime])
      if (i === room.host) roles.push(['Host', gold])
      const shift = (roles.length - 1) * 38
      roles.forEach(([label, color], n) =>
        tag(label, x - shift + n * 76, 476, color),
      )
    })
    if (me !== room.host)
      text('Waiting for the host to start', 640, 590, 32, cyan)
    else if (!room.players.every(Boolean))
      text('Bots fill any empty spots', 640, 672, 23, '#d6d2ff')
  } else if (page === 'shop' && tab === topUpTab) {
    topUp.draw(t)
  } else if (page === 'shop' && tab === 1) {
    discShop.draw(elapsed)
  } else if (page === 'shop') {
    const label = (tab === 0 ? names : emoteNames)[item]
    const tints = tab === 0 ? colors : [pink, gold, cyan]
    const { x: middle } = stand()
    podium(middle, 478, 0.495, tints[item])
    if (tab === 0) alien(item, middle, 350 + wave, 1.16, 0.3, t)
    else {
      alien(user.alien, middle - 33, 372 + wave, 0.98, 0.6, t)
      at(middle + 109, 236, 1, 0.05 * Math.sin(t * 3), () => {
        for (const [color, line] of [
          ['#fff', navyColor],
          ['#fff', null],
        ]) {
          c.beginPath()
          c.moveTo(-34, 40)
          c.lineTo(-56, 84)
          c.lineTo(2, 50)
          c.closePath()
          c.fillStyle = color
          if (line) {
            c.strokeStyle = line
            c.lineWidth = 8
            c.lineJoin = 'round'
            c.stroke()
          }
          c.fill()
          box(-64, -56, 128, 112, 38, '#fff', line, 4)
        }
        emote(item, 0, 0, 1.25)
      })
    }
    shopTitle(label, middle, 135, 40, tints[item], '#3a1c86')
    costs[tab].forEach((cost, i) => {
      shopCard(
        {
          place: shelf(i, tab === 2 ? 224 : 126),
          name: (tab === 0 ? names : emoteNames)[i],
          tone: tints[i],
          edge: '#ffffff',
          active: i === item,
          cost,
          owned: user.owned.includes('ae'[tab / 2] + i),
          equipped: user[fields[tab]] === i,
        },
        (cx, cy) =>
          tab === 0
            ? alien(i, cx, cy + 9, 0.74, 0, t, true)
            : emote(i, cx, cy, 1.35),
        { time: t, seed: i },
      )
    })
    if (tab === 2) {
      const [x, , w] = shelf(1)
      text('Show it off during a match', x + w / 2, 478, 25, '#d6d2ff')
    }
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
      58,
      66,
      gold,
      '#691854',
      12,
    )
    const top = ranking[0]
    const { x: from, w: wide } = standings(),
      end = from + wide,
      left = 318 - side.left * 0.6
    podium(left, 520, 0.6, gold)
    alien(top.alien, left, 372 + wave, 1.3, 1, t)
    tag('CHAMPION', left, 174, gold, navyColor, 24)
    text(top.name, left, 626, fit(top.name, 44, 420), colors[top.alien])
    card(from, 114, wide, 458, gold)
    text('Player', from + 148, 152, 23, '#b8b2f5', null, 0, 'left')
    text('KOs', end - 180, 152, 23, '#b8b2f5', null)
    text('Wins', end - 80, 152, 23, '#b8b2f5', null)
    ranking.forEach((p, i) => {
      const slide = user.motion
        ? 1 - Math.min(1, Math.max(0, (t - entered - i * 0.065) * 4))
        : 0
      const y = 213 + i * 78,
        mine = p === g.ps[me]
      c.save()
      c.translate(280 * slide * slide, 0)
      c.globalAlpha = 1 - slide
      box(
        from + 20,
        y - 34,
        wide - 40,
        68,
        22,
        i ? '#0d0f3a' : '#8a4a0b',
        mine ? lime : i ? '#453f96' : gold,
        mine ? 3.5 : 2.5,
      )
      const place =
        i && p.score === ranking[i - 1].score
          ? ranking.findIndex((q) => q.score === p.score) + 1
          : i + 1
      text(place, from + 45, y + 1, 32, i ? '#b8b2f5' : gold)
      alien(p.alien, from + 102, y + 5, 0.4, 0, t, true)
      const size = fit(p.name, 30, wide - (mine ? 434 : 368))
      text(p.name, from + 148, y + 1, size, '#fff', navyColor, 5, 'left')
      if (mine) tag('You', from + 148 + textWidth(p.name, size) + 42, y, lime)
      text(p.kos, end - 180, y + 1, 30, '#ffc864')
      text(p.score, end - 80, y + 1, 36)
      c.restore()
    })
    const earned = '+' + reward
    const line = textWidth('Coins earned', 26) + textWidth(earned, 36) + 52,
      mid = from + wide / 2
    text('Coins earned', mid - line / 2, 531, 26, '#fff', null, 0, 'left')
    coin(mid + line / 2 - textWidth(earned, 36) - 24, 531, 1.4)
    text(earned, mid + line / 2, 532, 36, gold, navyColor, 5, 'right')
  }
}
const navyColor = '#0a1136'
// Follow the screen when a phone turns or fills it. Typing is not interrupted:
// a keyboard may change the size as well.
function relayout() {
  if (document.activeElement?.tagName === 'INPUT') {
    document.activeElement.addEventListener(
      'blur',
      () => setTimeout(relayout, 400),
      { once: true },
    )
    return
  }
  if (!measure()) return
  const typed = ui.querySelector('input')?.value
  show(page)
  if (typed) ui.querySelector('input').value = typed
}
window.addEventListener('resize', relayout)
window.addEventListener('orientationchange', relayout)
watchInstall(() => page === 'settings' && show(page))
onBack(() => {
  if (page === 'home') return
  if (page === 'battle' && !paused) pause()
  else (ui.querySelector('[aria-label=Back]') || { click: home }).click()
})
// A long press must not open a menu over the controls.
document.querySelector('#stage').addEventListener('contextmenu', (e) => {
  if (e.target.tagName !== 'INPUT') e.preventDefault()
})
const sideways = document.querySelector('#turn')
sideways.onclick = fill
if (canFill) sideways.firstElementChild.textContent = 'Tap to play sideways'
const invite = new URLSearchParams(location.search).get('room')
if (invite && /^[A-Z0-9]{6}$/.test(invite)) {
  code = invite
  mode = 'join'
  prev = 'mode'
  history.replaceState({}, '', '/')
  show('aliens')
} else home()
social.start()
// Labels are sized to fit, so measure them again once the font is here.
document.fonts.load('40px "Lilita One"').then(
  () => page === 'home' && show('home'),
  () => {},
)
requestAnimationFrame(draw)
