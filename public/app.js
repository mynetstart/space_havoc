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
import { previewMotion } from './motion.js'
import { sceneTime } from './slice.js'
import { createNet, protocol } from './net.js'
import {
  side,
  columns,
  stand,
  shelf,
  alienCell as cell,
  alienShelf,
} from './layout.js'
import {
  canFill,
  canBuzz,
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
  hazard,
  strikes,
  clamp,
} from './game.js'
import { createSound } from './sound.js'
import { createBuzz } from './buzz.js'
import {
  sky,
  c,
  box,
  at,
  alien,
  logo,
  podium,
  portrait,
  dropStills,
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

import { language, setLanguage, tr } from './ui-copy.js'
import {
  panel as card,
  title,
  stageLights,
  runway,
  winner,
  rotateScene,
  scoreStrip,
} from './ui-art.js'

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
  music: true,
  vibrate: true,
  full: true,
  motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
}
try {
  const saved = JSON.parse(localStorage.getItem(saveKey))
  // Music is newer than the sound switch. Stay silent for quiet players.
  if (saved?.sound === false) user.music = false
  Object.assign(user, saved)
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
  lock: '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/>',
  check: '<path d="M3 12l6 6L21 5" stroke-width="4"/>',
  play: '<path d="M7 3L22 12 7 21Z" fill="currentColor"/>',
  friends:
    '<g stroke="#08183c" stroke-width="1.25"><path fill="#178ade" d="M16 13Q23 13 23 20Q23 22 17 22H9Z"/><circle fill="#33d5ff" cx="17" cy="8" r="4.5"/><path fill="#5bf6ff" d="M1 20Q1 13 9 13T17 20Q17 22 9 22T1 20Z"/><circle fill="#87ffff" cx="9" cy="7.6" r="5.5"/><path d="M6 6q1-2 3-2" stroke="#fff" /></g>',
  aliens:
    '<g stroke="#210e46" stroke-width="1.25"><path d="M8 7 5 2M16 7l3-5" stroke="#ff80dc" stroke-width="2.4"/><circle fill="#ffe2fd" cx="5" cy="2.6" r="2"/><circle fill="#ffe2fd" cx="19" cy="2.6" r="2"/><path fill="#ff5ac4" d="M1 14Q1 5 12 5T23 14Q22 22 12 22T1 14Z"/><ellipse cx="8" cy="13" rx="2.9" ry="3.7" fill="#fff"/><ellipse cx="16" cy="13" rx="2.9" ry="3.7" fill="#fff"/><path d="M8 13v1m8-1v1m-5 4q1 1 2 0" stroke-width="2"/></g>',
  shop: '<g stroke="#321341" stroke-width="1.3"><path fill="#ff912c" d="M3 7h17l2 15H2Z"/><path fill="#ffd344" d="M4 7h14l1 14H3Z"/><path stroke="#ffde8c" stroke-width="2.4" d="M7 9V6a4 4 0 0 1 8 0v3"/><path stroke="none" fill="#fff9d8" d="m11 10 1.7 3 3.3.4-2.6 2.3.7 3.5-3-1.7-3 1.7.6-3.5L6 13.4l3.5-.4Z"/></g>',
  settings:
    '<g stroke="#1b1643" stroke-width="1.25"><path fill="#c0b6ff" d="M9 1h6l.6 3 2 .9 2.9-.9 2.5 5-2.2 2v2l2.2 2-2.5 5-3-.9-2 .9-.5 3H9l-.6-3-2-.9-3 .9L1 15l2.2-2v-2L1 9l2.5-5 3 .9 2-.9Z"/><circle fill="#7463d5" cx="12" cy="12" r="5.5"/><circle fill="#f3f5ff" cx="12" cy="12" r="3.5"/></g>',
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
  vibrate:
    '<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4.5 8v8M1.5 10v4M19.5 8v8M22.5 10v4"/>',
  music:
    '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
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
const sound = createSound(user)
const buzz = createBuzz(() => canBuzz && user.vibrate)
// For what happens to the player: heard, and felt on phones that can.
function feel(name, options) {
  sound.play(name, options)
  buzz(name, options?.wait)
}
// Something at a place in the arena is heard from that side, and quieter
// from far away. The player's own sounds are always clear.
function place(x, y, own = false) {
  const dx = ((x - view.x) * view.zoom) / 640,
    dy = ((y - view.y) * view.zoom) / 360
  return {
    gain: own ? 1 : clamp(1.05 - Math.hypot(dx, dy) * 0.55, 0.1, 0.7),
    pan: clamp(dx * 0.7, -0.8, 0.8),
  }
}
function cue(e) {
  const mine = e.by === me,
    own = e.who === me || mine
  const { gain, pan } = place(e.x, e.y, own)
  const hear = (name, level = 1, more) =>
    sound.play(name, { gain: gain * level, pan, ...more })
  if (e.type === 'hit') {
    const loud = own ? 1 : Math.max(1, 0.4 / gain)
    hear(e.by < 0 ? 'zap' : 'slice', loud)
    // Every alien has its own voice.
    hear('yelp' + g.ps[e.who].alien, loud * 0.8, { wait: 0.06 })
    if (e.who === me) hear('doomed', 1, { wait: 0.45 })
    else if (mine) hear('score', 1, { wait: 0.35 })
    if (own) {
      sound.duck(0.7)
      buzz(mine ? 'slice' : 'doomed')
    }
    return
  }
  if (own) buzz(e.type === 'power' ? e.kind : e.type)
  if (e.type === 'power') hear(e.kind, own ? 1 : 0.5)
  else if (e.type === 'throw')
    hear('throw', own ? 1 : 0.7, { rate: g.ps[e.who].mega ? 0.72 : 1 })
  else hear(e.type, own ? 1 : 0.7)
}
// Sounds that follow the clock and the arena instead of an event.
let heard = {}
const newRound = () => {
  heard = { emotes: g.ps.map(() => 0), pickups: g.pickups, count: 0 }
  sound.battle('round ' + g.round, g.arena, Math.max(0, -g.t))
  sound.play('start')
}
function inDanger() {
  const p = g.ps[me]
  return (
    p.alive &&
    safeRadius(g) - Math.hypot(p.x - g.center.x, p.y - g.center.y) < 180
  )
}
function listen(secs) {
  sound.calm(paused ? 0.35 : g.breakTime ? 0.3 : g.ps[me].alive ? 1 : 0.65)
  if (g.breakTime) return
  const count = g.t < 0 ? Math.ceil(-g.t) : 0
  if (count !== heard.count) feel(count ? 'tick' : 'go')
  heard.count = count
  if (count) return
  const once = (name, now, action) => {
    if (now && !heard[name]) action()
    heard[name] = now
  }
  const there = (name, x, y, level = 1) => {
    const { gain, pan } = place(x, y)
    sound.play(name, { gain: gain * level, pan })
  }
  once('closing', secs <= closeTime, () => {
    feel('alarm')
    sound.rush()
  })
  if (secs <= 5) once('second' + secs, secs > 0, () => feel('clock'))
  const now = performance.now()
  if (secs <= closeTime && inDanger() && now > (heard.warned || 0)) {
    heard.warned = now + 480
    feel('warn', { gain: 0.8 })
  }
  const h = hazard(g.arena, g.t)
  if (g.arena === 1) {
    const next = hazard(1, g.t + 0.8)
    once('falling', next.active, () =>
      strikes(1, next).forEach((s) => there('fall', s.x, s.y)),
    )
    once('landed', h.active, () =>
      strikes(1, h).forEach((s) => {
        there('impact', s.x, s.y, 1.3)
        const p = g.ps[me]
        if (p.alive && Math.hypot(p.x - s.x, p.y - s.y) < 420) buzz('impact')
      }),
    )
  } else if (g.arena !== 2)
    once('hazard', h.active, () =>
      g.arena ? there('beam', h.x, h.y) : sound.play('laser', { gain: 0.8 }),
    )
  for (const k of g.pickups)
    if (!heard.pickups.some((o) => o.x === k.x && o.y === k.y))
      there('spawn', k.x, k.y)
  heard.pickups = g.pickups
  g.ps.forEach((p, i) => {
    if (p.emote > heard.emotes[i]) {
      const { gain, pan } = place(p.x, p.y, i === me)
      sound.play('emote' + p.alien, { gain, pan })
    }
    heard.emotes[i] = p.emote
  })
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
  play: feel,
  inspect: inspectPack,
  reload(message, success) {
    if (page === 'home' || page === 'shop') show(page)
    toast(message)
    feel(success ? 'reward' : 'error')
  },
})
const topUpTab = 3
function openTopUp() {
  tab = topUpTab
  show('shop')
}
const reactions = () => [tr('Heart'), tr('Star'), tr('Hey!')]
const costs = [
  [0, 0, 0, 0, 900, -75, 2500, 5000, -200],
  discCosts,
  [0, 250, 300],
]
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
  if (cls.includes('segment'))
    b.setAttribute('aria-pressed', String(cls.includes('aqua')))
  b.onclick = () => {
    // The round buttons of a match have sounds of their own.
    if (!cls.includes('round')) feel(cls.includes('back') ? 'back' : 'tap')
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
  iconButton('back', tr('Back'), 23 - side.left, 14, 98, 84, fn, 'back', 40)
function toggle(name, label, x, y, w, on, change) {
  const b = icon(
    button(label, x, y, w, 84, flip, 'switch', w < 280 ? 23 : 30),
    name,
  )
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
  return toggle('sound', tr('Sound'), x, y, w, user.sound, (on) => {
    user.sound = on
    sound.refresh()
    sound.play('tap')
  })
}
function musicToggle(x, y, w) {
  return toggle('music', tr('Music'), x, y, w, user.music, (on) => {
    user.music = on
    sound.refresh()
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
  input.oninput = () => input.removeAttribute('aria-invalid')
  input.spellcheck = false
  input.enterKeyHint = 'done'
  if (placeholder !== tr('Player name')) {
    input.autocapitalize = 'characters'
    input.addEventListener('paste', (e) => {
      const raw = e.clipboardData?.getData('text')
      if (!raw) return
      const text = raw.trim().replace(/[\s-]/g, '').toUpperCase()
      if (!text || text.length > maxLength) return
      e.preventDefault()
      input.value = text
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }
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
        fit(short, 31, w - 102 + extra),
      ),
      'plus',
    )
    b.setAttribute(
      'aria-label',
      total + ' ' + tr(cost < 0 ? 'diamonds' : 'coins') + ', ' + tr('Get more'),
    )
    if (compact.matches && page === 'home')
      b.style.setProperty('--size', fit(short, 52, 133) / 12.8 + 'cqw')
    b.dataset.money = cost < 0 ? 'gems' : 'coins'
    b.prepend(money(cost, 1.25), short)
  }
}
// The model viewer is local to selection and never sends movement packets.
let turn = 0,
  dragId = null,
  returnAfter = 0
// A short running cycle lets players inspect the gait before unlocking.
let previewStart = 0
function preview(id, t) {
  const moving = user.motion && (page !== 'aliens' || dragId === null)
  return previewMotion(id, t - previewStart, moving)
}
function turntable() {
  const area = el('div', '', 450, 130, 408, 471, 'turntable')
  area.setAttribute('role', 'slider')
  area.setAttribute('aria-label', tr('Turn alien'))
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
  play: feel,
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
    return social.message(tr('Room unavailable'))
  socket.send(JSON.stringify({ type: 'invite', to }))
}
// Aliens, discs and emotes: a grid to choose from and one button to buy.
function shelves() {
  if (tab === 1) discShop.controls(item)
  else
    costs[tab].forEach((_, i) => {
      tile(
        (tab === 0 ? names : reactions())[i],
        ...(tab === 0 ? alienShelf(i) : shelf(i, 224)),
        i === item,
        () => {
          previewStart = performance.now() / 1000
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
    const label = tr('Get {item} first', { item: discName(plasmaOf(item)) })
    const locked = button(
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
      fit(label, 34, width - 84),
    )
    icon(locked, 'lock')
    return
  }
  const short = owned ? 0 : Math.abs(cost) - user[currency]
  const upgrade = discs && isRemix(item)
  const selected = item
  const name = discs
    ? discName(selected)
    : (tab === 0 ? names : reactions())[selected]
  const action = upgrade ? tr('Upgrade') : tr('Buy')
  const goTopUp = () => {
    const missing = amount(Math.abs(cost) - user[currency])
    feel('error', { wait: 0.06 })
    openTopUp()
    toast(
      tr('You need {amount} more {currency}.', {
        amount: missing,
        currency: tr(currency),
      }),
    )
  }
  const execute = () => {
    if (!equip(user, fieldName, key, selected, cost)) {
      if (Math.abs(cost) > user[currency]) goTopUp()
      else show('shop')
      return
    }
    if (shopOrigin === 'aliens' && fieldName === 'alien') pick = selected
    save()
    feel(owned ? 'equip' : 'buy')
    show('shop')
    if (discs && !owned && selected && !upgrade)
      toast(
        tr('Unlocked {item}', { item: discName(selected + firstRemix - 1) }),
      )
  }
  const buy = button(
    equipped
      ? tr('Equipped')
      : owned
        ? tr('Equip')
        : short > 0
          ? tr('Need')
          : action,
    left,
    578,
    width,
    86,
    () => {
      if (owned || user.owned.includes(key)) return execute()
      if (user[currency] < Math.abs(cost)) return goTopUp()
      confirmChoice(
        tr('Buy {item}?', { item: name }),
        tr('Balance after purchase') +
          '  ·  ' +
          amount(user[currency] - Math.abs(cost)) +
          ' ' +
          tr(currency),
        action,
        execute,
        cost,
      )
    },
    equipped ? 'worn' : short > 0 ? 'aqua' : 'lime',
    short > 0 || upgrade ? 35 : 38,
  )
  if (equipped) {
    buy.disabled = true
    icon(buy, 'check')
  }
  if (!owned)
    buy.append(
      money(cost, 0.95),
      short > 0 ? tr('{amount} more', { amount: amount(short) }) : amount(cost),
    )
}
const decision = document.querySelector('#decision')
function confirmChoice(question, detail, action, execute, cost) {
  const { yes, cancel } = dialogHeader(
    question,
    detail,
    cost ? (cost < 0 ? 'diamond' : 'coin') : null,
  )
  yes.textContent = action
  yes.className = cost ? 'lime' : 'remove'
  if (cost) yes.append(money(cost, 1), amount(cost))
  yes.onclick = () => {
    decision.close()
    execute()
  }
  decision.showModal()
  cancel.focus({ preventScroll: true })
}
function dialogHeader(question, detail, asset, accent) {
  const [cancel, yes] = decision.querySelectorAll('button')
  yes.disabled = false
  const emblem = decision.querySelector('header')
  emblem.replaceChildren()
  decision.className = asset ? 'illustrated' : ''
  decision.classList.toggle('identity', asset === 'profile')
  decision.style.setProperty(
    '--tint',
    accent ?? (asset === 'diamond' ? '#39deff' : '#ffce55'),
  )
  decision.querySelector('.edit-name').hidden = true
  if (asset) {
    const picture = asset === 'profile' ? portrait(user.alien) : new Image()
    if (asset !== 'profile') picture.src = '/loot/' + asset + '.webp'
    picture.alt = ''
    emblem.append(picture)
  }
  decision.querySelector('h2').textContent = question
  decision.querySelector('p').textContent = detail
  cancel.textContent = tr('Cancel')
  cancel.onclick = () => {
    feel('back')
    decision.close()
  }
  return { yes, cancel }
}
function inspectPack(asset, title, price, coins) {
  const { yes, cancel } = dialogHeader(
    title,
    price + '  ·  ' + tr('Buying with RM opens soon'),
    asset,
    coins ? '#ffce55' : '#39deff',
  )
  cancel.textContent = tr('Back')
  yes.className = 'aqua'
  yes.textContent = tr('Redeem code')
  yes.onclick = () => {
    decision.close()
    ui.querySelector('.redeem-input')?.focus()
  }
  decision.showModal()
  cancel.focus({ preventScroll: true })
}
const validName = (value) => !/[^A-Za-z0-9 _-]/.test(value)
function editProfile() {
  const { yes } = dialogHeader(
    tr('Edit profile'),
    tr('Player name'),
    'profile',
    colors[user.alien],
  )
  const area = decision.querySelector('.edit-name')
  const field = area.querySelector('input'),
    status = area.querySelector('small')
  area.hidden = false
  field.value = user.name
  field.placeholder = names[user.alien]
  field.setAttribute('aria-label', tr('Player name'))
  field.oninput = () => {
    const ok = validName(field.value)
    field.setAttribute('aria-invalid', String(!ok))
    status.textContent = ok
      ? field.value.length + ' / 12'
      : tr('Use letters A–Z, numbers, spaces, - or _.')
    yes.disabled = !ok
  }
  field.oninput()
  field.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) yes.click()
  }
  yes.className = 'lime'
  yes.textContent = tr('Save')
  yes.onclick = () => {
    user.name = field.value.trim()
    save()
    decision.close()
    home()
  }
  decision.showModal()
  field.focus({ preventScroll: true })
  field.select()
}
let shopOrigin = 'home'
let pageMotion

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
  const typedName =
    page === 'settings' && s === 'settings'
      ? ui.querySelector('input')?.value
      : undefined
  if (page === 'settings') social.message('')
  if (s === 'shop' && page !== 'shop')
    shopOrigin = page === 'aliens' ? 'aliens' : 'home'
  if (decision.open && (s !== page || (s === 'battle' && !paused)))
    decision.close()
  if (page === 'shop' && s !== 'shop') {
    social.message('')
    topUp.leave()
  }
  if (page !== s) {
    entered = performance.now() / 1000
    previewStart = entered
    pageMotion?.cancel()
    if (user.motion && s !== 'battle') {
      pageMotion = ui.animate(
        [
          { opacity: 0.18, transform: 'translateY(2%)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 230, easing: 'cubic-bezier(.18,.78,.28,1)' },
      )
    }
  }
  page = s
  if (s !== 'home') catchBack()
  // The results have their own fanfare before the music.
  if (s !== 'battle' && s !== 'results') sound.menu()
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
      editProfile,
      'profile',
      Math.max(22, fit(playerName(), 33, 139)),
    )
    pilot.style.setProperty('--pilot', colors[user.alien])
    pilot.setAttribute('aria-label', playerName() + ', ' + tr('Edit profile'))
    icon(pilot, 'edit')
    pilot.append(pilot.firstChild)
    const frame = document.createElement('span')
    frame.className = 'medallion'
    frame.append(portrait(user.alien))
    const handle = document.createElement('span')
    handle.className = 'handle'
    handle.append(pilot.firstChild)
    pilot.prepend(handle)
    if (
      user.name &&
      playerName().toLowerCase() !== names[user.alien].toLowerCase()
    ) {
      const nameplate = document.createElement('span')
      nameplate.className = 'callsign'
      const species = document.createElement('small')
      species.textContent = names[user.alien]
      nameplate.append(handle, species)
      pilot.prepend(nameplate)
    }
    pilot.prepend(frame)
    if (compact.matches) {
      pilot.style.setProperty(
        '--size',
        Math.max(37, fit(playerName(), 52, 255)) / 12.8 + 'cqw',
      )
    }
    icon(
      button(tr('QUICK PLAY'), 396, 475, 488, 108, quickPlay, 'lime quick', 57),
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
      const b = button(
        tr(label),
        113 + i * 267,
        604,
        253,
        88,
        action,
        'nav',
        32,
      )
      b.style.setProperty('--tint', tint)
      icon(b, label.toLowerCase())
      b.dataset.nav = label.toLowerCase()
    })
  } else if (s === 'settings') {
    back(home)
    const extras = settings()
    const input = field(
      typedName ?? user.name,
      tr('Player name'),
      167,
      457,
      360,
      12,
    )
    const selectLanguage = (value) => {
      if (value === language) return
      setLanguage(value)
      updateLanguage()
      show('settings')
      ui.querySelector('[lang="' + value + '"]')?.focus({ preventScroll: true })
    }
    for (const [i, value] of ['en', 'ms'].entries()) {
      const buttonLang = button(
        i ? 'Bahasa Melayu' : 'English',
        623 + i * 251,
        234,
        241,
        84,
        () => selectLanguage(value),
        language === value ? 'segment aqua' : 'segment',
        29,
      )
      buttonLang.lang = value
    }
    soundToggle(623, 345, 241)
    musicToggle(874, 345, 241)
    const row = canBuzz ? 241 : 492
    toggle('effects', tr('Effects'), 623, 442, row, user.motion, (on) => {
      user.motion = on
      document.body.classList.toggle('reduced', !on)
    })
    if (canBuzz)
      toggle('vibrate', tr('Vibrate'), 874, 442, row, user.vibrate, (on) => {
        user.vibrate = on
        buzz('go')
      })
    extras.forEach((add, i) =>
      add(623 + i * 251, 539, extras.length > 1 ? 241 : 492),
    )
    const submit = () => {
      if (!validName(input.value)) {
        input.setAttribute('aria-invalid', 'true')
        feel('error')
        input.focus()
        return toast(tr('Use letters A–Z, numbers, spaces, - or _.'))
      }
      user.name = input.value.trim()
      save()
      home()
    }
    button(tr('Save'), 167, 556, 360, 88, submit, 'lime', 40)
    input.onkeydown = (e) => {
      if (e.key === 'Enter') submit()
    }
  } else if (s === 'mode') {
    back(home)
  } else if (s === 'aliens') {
    back(() => show(prev))
    turntable()
    names.forEach((name, i) => {
      tile(name, ...cell(i), i === pick, () => {
        previewStart = performance.now() / 1000
        pick = i
        show('aliens')
      })
    })
    const owned = user.owned.includes('a' + pick)
    button(
      !owned
        ? tr('View in shop')
        : prev === 'home'
          ? tr('Select')
          : tr('Ready'),
      about().x + 24,
      434,
      about().w - 48,
      92,
      () => {
        if (!user.owned.includes('a' + pick)) {
          tab = 0
          item = pick
          show('shop')
          return
        }
        user.alien = pick
        save()
        if (prev === 'home') home()
        else show(mode === 'join' ? 'join' : 'arena')
      },
      owned ? 'lime' : 'aqua',
      owned ? 46 : 34,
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
        tr('Random'),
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
      tr('Create Room'),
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
    const input = field(code, tr('Room code'), 442, 272, 396, 6)
    input.classList.add('code-input')
    input.style.fontSize = '3.4cqw'
    const submit = () => {
      code = input.value.toUpperCase().trim()
      if (/^[A-Z0-9]{6}$/.test(code)) connect(false)
      else {
        input.setAttribute('aria-invalid', 'true')
        feel('error')
        input.focus()
        toast(tr('Enter a six-character code'))
      }
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter') submit()
    }
    button(tr('Join Room'), 442, 386, 396, 88, submit, 'lime', 40)
  } else if (s === 'connecting' || s === 'lobby') {
    back(home)
    if (s === 'lobby') {
      icon(
        button(
          tr('Copy link'),
          875,
          31,
          253,
          84,
          async () => {
            try {
              await navigator.clipboard.writeText(
                location.origin + '/?room=' + code,
              )
              toast(tr('Room link copied'))
            } catch {
              toast(tr('Share this code') + '  ' + code)
            }
          },
          '',
          28,
        ),
        'copy',
      )
      const seats = columns(4, 108, 1172, 24)
      room.players.forEach((p, i) => {
        if (p) return
        const b = button(
          tr('Invite friend'),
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
        icon(
          button(tr('Start'), 460, 546, 360, 96, startRoom, 'lime', 50),
          'play',
        )
    }
  } else if (s === 'search') {
    button(tr('Cancel'), 510, 602, 260, 86, home, '', 34)
  } else if (s === 'shop') {
    back(() => (shopOrigin === 'aliens' ? show('aliens') : home()))
    counters()
    const tabs = columns(4, 133, 883 - Math.min(68, side.right / 2), 8)
    ;['Aliens', 'Disc Skins', 'Emotes', 'Top Up'].forEach((label, i) => {
      button(
        tr(label),
        tabs[i].x,
        14,
        tabs[i].w,
        84,
        () => {
          tab = i
          item = i === 1 ? user.skin || 1 : i === 0 ? user.alien : 0
          show('shop')
        },
        tab === i ? 'segment aqua' : 'segment',
        fit(tr(label), tabs[i].w > 200 ? 32 : 29, tabs[i].w - 24),
      )
    })
    if (tab === topUpTab) topUp.controls()
    else shelves()
  } else if (s === 'battle') {
    social.screen(s)
    if (paused) {
      icon(button(tr('Resume'), 460, 232, 360, 88, pause, 'lime', 40), 'play')
      soundToggle(460, 336, 360)
      musicToggle(460, 432, 360)
      icon(
        button(tr('Leave match'), 460, 532, 360, 84, requestExit, 'exit', 32),
        'exit',
      )
      return
    }
    if (g.breakTime) return
    if (!g.ps[me].alive) {
      pauseButton()
      if (g.ps.filter((p) => p.alive).length > 1) {
        const b = button(
          tr('Next'),
          809,
          600,
          218,
          86,
          spectateNext,
          'aqua',
          language === 'ms' ? 26 : 34,
        )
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
      icon(button(tr('Play Again'), ...again, quickPlay, 'lime', 38), 'play')
    else if (me === room.host)
      icon(button(tr('Rematch'), ...again, startRoom, 'lime', 38), 'again')
    else el('div', tr('Waiting for host'), ...again, 'chip', 26)
    button(tr('Main Menu'), x + w * 0.55, 594, w * 0.45, 92, home, '', 36)
  }
  if (
    compact.matches &&
    document.fullscreenEnabled &&
    !document.fullscreenElement &&
    s !== 'battle'
  ) {
    const expand = button(
      tr('Full screen'),
      0,
      0,
      0,
      0,
      () => {
        document.documentElement.requestFullscreen().catch(() => {})
      },
      'expand',
    )
    icon(expand, 'full')
  }
  if (s !== 'battle') social.screen(s)
}
// Places that the buttons above and the art below share.
const about = () => ({ x: 865 + side.right * 0.6, w: 376 + side.right * 0.4 })
const standings = () => ({
  x: 598 - side.left * 0.3,
  w: 632 + side.left * 0.3 + side.right,
})
function settings() {
  const extras = []
  if (canFill)
    extras.push((x, y, w) =>
      toggle('full', tr('Full screen'), x, y, w, user.full, (on) => {
        user.full = on
        on ? fill() : leaveFill()
      }),
    )
  if (canInstall())
    extras.push((x, y, w) =>
      icon(
        button(
          tr('Install app'),
          x,
          y,
          w,
          84,
          () => install(toast),
          '',
          w < 280 ? 22 : 30,
        ),
        'install',
      ),
    )
  return extras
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
  sound.expect()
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
      toast(tr('Room connection timed out'))
    }
  }, 11000)
  ws.onmessage = (e) => {
    if (ws !== socket) return
    clearTimeout(timeout)
    const m = JSON.parse(e.data)
    if (m.error) {
      home()
      sound.play('error')
      toast(m.error)
      return
    }
    if (m.type === 'inviteResult') {
      social.result(m)
      return
    }
    if (m.type === 'room') {
      const before = room?.players.filter(Boolean).length,
        here = m.players.filter(Boolean).length
      if (before && here > before && page !== 'battle')
        feel('join', { rate: 0.9 + here * 0.09 })
      room = m
      me = m.id
      arena = m.arena
      if (page !== 'battle') {
        sound.expect(arena)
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
      toast(tr('Room closed. Check your connection.'))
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
    newRound()
  }
  if (old.ps[focus].alive && !g.ps[focus].alive) fallen = now
  if (g.ps[me].alive) focus = me
  else if (!g.ps[focus].alive && now - fallen > sceneTime) spectateNext()
  if (ended) {
    feel(g.winner === me ? 'roundWin' : 'roundLose', { wait: sceneTime })
    if (g.champion < 0) sound.expect(nextArena(g))
  }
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
  dropStills()
  show('battle')
  newRound()
}
function requestExit() {
  confirmChoice(
    tr('Leave this match?'),
    tr('You won’t be able to rejoin this match.'),
    tr('Leave match'),
    home,
  )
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
  const won = g.champion === me
  feel(won ? 'victory' : 'defeat')
  sound.play('coins', { wait: won ? 2.4 : 1.9, gain: 0.8 })
  sound.menu(won ? 3.1 : 2.6)
}

const pauseButton = () =>
  iconButton('pause', tr('Menu'), 1165 + side.right, 14, 92, 84, pause, '', 38)
function controls() {
  pauseButton()
  if (touch) joystick()
  const fire = button(
    tr('Throw'),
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
    tr('Dash'),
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
    tr('Emote'),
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
  if (decision.open) return
  if (page !== 'battle' && e.code === 'Escape' && !e.repeat) {
    if (document.activeElement?.tagName === 'INPUT')
      document.activeElement.blur()
    else if (page === 'search' || page === 'results') home()
    else ui.querySelector('.back')?.click()
    return
  }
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
    ? tr('TIEBREAK') + ' ' + (g.round - regulation)
    : tr('ROUND') + ' ' + g.round + ' / ' + regulation
  const roundColor = extra ? gold : cyan
  const closing = secs <= closeTime
  listen(secs)
  scoreStrip(
    g,
    me,
    label,
    roundColor,
    secs,
    closing,
    alive,
    t,
    user.motion,
    colors,
    roundLimit(g.round),
  )
  // Let the last cut play out before the banner covers it.
  const cutting = view.runners.some((r) => r.slice?.age < sceneTime)
  if (!paused && g.breakTime && !cutting) {
    const champion = g.champion >= 0
    const idx = champion ? g.champion : g.winner
    const decide = g.round >= regulation && !champion
    const tint = champion ? gold : roundColor
    shade('#090b2b99')
    card(308, 178, 664, 366, tint)
    box(350, 479, 580, 42, 19, '#080e29')
    stageLights(640, 345, tint, user.motion ? t : 0, 0.59)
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
        ? tr('CHAMPION')
        : g.winner < 0
          ? tr('ROUND DRAW')
          : tr('ROUND {n} WINNER', { n: g.round }),
      640,
      236,
      39,
      tint,
    )
    if (idx >= 0) {
      alien(g.ps[idx].alien, 640, 339 + Math.sin(t * 6) * 4, 0.78, 1, t)
      text(
        g.ps[idx].name + (idx === me ? '  (' + tr('YOU') + ')' : ''),
        640,
        451,
        33,
        colors[g.ps[idx].alien],
      )
    } else {
      text(tr('No survivors!'), 640, 338, 48, gold)
      text(tr('No point awarded'), 640, 411, 26)
    }
    const map = arenas[nextArena(g)]
    const next = champion
      ? tr('Final standings')
      : (decide ? tr('Tiebreak') : tr('Round') + ' ' + (g.round + 1)) +
        '  •  ' +
        map
    text(next + '   ·   ' + Math.ceil(g.breakTime) + 's', 640, 494, 22)
  } else if (!paused && g.breakTime) {
    // Nothing covers the scene.
  } else if (!paused && g.t < 0) {
    box(331, 185, 618, 72, 23, '#0a1032f7', roundColor, 3)
    box(541, 253, 198, 4, 2, roundColor)
    box(324, 402, 632, 53, 23, '#090c2de8', '#9174ec', 2)
    const pulse = -g.t % 1
    oval(640, 332, 68, 68, '#10153be6', '#080d2d', 5)
    oval(640, 332, 60, 60, '#222552', '#5068a7', 4)
    c.beginPath()
    c.arc(640, 332, 62, -Math.PI / 2, Math.PI * (pulse * 2 - 0.5))
    c.strokeStyle = gold
    c.lineWidth = 7
    c.stroke()
    text(
      (extra ? tr('TIEBREAK') : tr('ROUND') + ' ' + g.round) +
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
        ? tr('Spectating the tied leaders')
        : extra
          ? tr('Last survivor wins the match')
          : tr('One life. Last survivor wins the round.'),
      640,
      430,
      25,
    )
  } else if (!paused) {
    if (g.t < 0.48) text(tr('GO!'), 640, 310, 90, lime)
    if (closing) {
      const danger = inDanger()
      const warn = danger ? tr('Get inside the ring!') : tr('Zone closing')
      const w = textWidth(warn, 26) + 56
      box(640 - w / 2, 128, w, 44, 22, '#4d0c37f2', '#ff557e', 3)
      text(warn, 640, 151, 26, danger ? '#fff' : '#ffdf79')
    }
    if (!meAlive && g.ps[focus].alive) {
      box(280, 600, 514, 82, 29, '#090e32ef', colors[g.ps[focus].alien], 3)
      text(
        extra
          ? tr('Tiebreak  •  Spectating')
          : tr('Knocked out  •  Spectating'),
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
    card(410, 84, 460, 560, cyan)
    text(tr('MENU'), 640, 146, 46)
    text(tr('The match keeps going'), 640, 196, 22, cyan, null)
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
        kind === 'guard' ? tr(label) : tr(label) + '  ' + Math.ceil(left),
        x,
        676,
        24,
        color,
      )
    })
    if (socket && t - received > 2)
      text(tr('Waiting for server…'), 640, 264, 32, gold)
  }
}
function draw(time) {
  // Ask for the next frame first, so one failed frame cannot stop the game.
  requestAnimationFrame(draw)
  pace(time / 1000 - last)
  if (!beginFrame()) return
  const now = time / 1000,
    elapsed = Math.min(now - last || 0, 0.15)
  last = now
  const t = user.motion || page === 'battle' ? now : 0
  sky(t, page === 'battle' ? view : null, page === 'home', user.motion)
  const wave = user.motion ? Math.sin(t * 2) * 7 : 0
  if (compact.matches && page === 'home') {
    rotateScene(user.alien, user.skin, t, true)
    return
  }
  if (upright.matches && page !== 'battle') {
    rotateScene(user.alien, user.skin, user.motion ? t : 0)
    return
  }
  const anim =
    page !== 'battle' && user.motion
      ? Math.min(1, Math.max(0, 1 - (now - entered) / 0.23))
      : 0
  if (anim > 0) c.translate(0, 14 * anim ** 3)
  if (page !== 'battle' && page !== 'home') shade('#060d283b')

  if (page === 'home') {
    hangar(t, user.alien, user.skin, user.motion)
    runway(user.motion ? t : 0)
  } else if (page === 'settings') {
    title(tr('SETTINGS'))
    const tone = colors[user.alien]
    card(134, 128, 426, 540, tone)
    stageLights(347, 283, tone, user.motion ? t : 0, 0.69)
    podium(347, 364, 0.295, tone)
    alien(user.alien, 347, 271 + wave * 0.48, 0.917, 0.25, t)
    text(tr('Player name'), 347, 423, 27, cyan)
    card(590, 139, 558, canFill || canInstall() ? 529 : 427, cyan)
    text(tr('Language'), 624, 193, 30, '#fff', null, 0, 'left')
  } else if (page === 'mode' || page === 'invite') {
    social.draw(t, wave, code)
  } else if (page === 'aliens') {
    title(tr('CHOOSE YOUR ALIEN'))
    names.forEach((n, i) => {
      const [x, y, w, h] = cell(i),
        mid = x + w / 2,
        cost = costs[0][i]
      const owned = user.owned.includes('a' + i)
      card(x, y, w, h, colors[i], pick === i)
      const selected = pick === i
      alien(i, mid, y + 62, selected ? 0.655 : 0.61, 0, t, true)
      text(n, mid, y + (owned ? 132 : 110), 25, selected ? lime : '#fff')
      if (!owned) {
        const label = amount(cost)
        const half = (textWidth(label, 22) + 29) / 2
        box(mid - half - 10, y + 128, half * 2 + 20, 33, 16, navyColor)
        ;(cost < 0 ? gem : coin)(mid - half + 11, y + 144, 0.96)
        text(label, mid + 14, y + 145, 22, cost < 0 ? cyan : gold, null)
      }
      if (user.alien === i && !selected)
        tag(tr('IN USE'), mid, y + 4, cyan, navyColor, 18)
    })
    stageLights(653, 358, colors[pick], user.motion ? t : 0, 0.98)
    podium(653, 523, 0.48, colors[pick])
    if (dragId === null && time > returnAfter) {
      const idle = user.motion ? 0.39 * Math.sin(t * 1.1) : 0
      turn += (idle - turn) * Math.min(1, elapsed * 5)
    }
    const yaw = turn
    text(tr('Drag to turn'), 653, 632, 23, '#c9d6ff')
    for (const d of [-1, 1]) {
      c.beginPath()
      c.moveTo(653 + d * 111, 625)
      c.lineTo(653 + d * 119, 632)
      c.lineTo(653 + d * 111, 639)
      c.lineWidth = 3
      c.strokeStyle = '#c9d6ff'
      c.stroke()
    }
    alien(pick, 653, 367, 1.46, 0.28, t, false, {
      yaw,
      skin: user.skin,
      radius: 40,
      ...preview(pick, t),
    })
    const { x: from, w: wide } = about(),
      mid = from + wide / 2
    card(from, 162, wide, 387, colors[pick])
    text(
      String(pick + 1).padStart(2, '0') +
        '  /  ' +
        String(names.length).padStart(2, '0'),
      mid,
      202,
      23,
      '#b8b2f5',
      null,
    )
    text(names[pick].toUpperCase(), mid, 270, 78, colors[pick], navyColor, 12)
    text(
      [
        tr('Catch me if you can!'),
        tr('One eye on the prize!'),
        tr('Born to shine!'),
        tr('Triple trouble!'),
        tr('Hear me roar!'),
        tr('Moonshot!'),
        tr('Go with the flow!'),
        tr('Born in a volcano!'),
        tr('Catch a falling star!'),
      ][pick],
      mid,
      342,
      26,
    )
    text(tr('Every alien plays the same'), mid, 391, 23, '#b8b2f5', null)
  } else if (page === 'arena') {
    title(tr('PICK THE FIRST ARENA'))
    text(tr('Every round moves to another arena'), 640, 529, 23, '#d6d2ff')
    columns(4, 60, 1221, 19).forEach(({ x, w }, i) => {
      const mid = x + w / 2
      const accent = ['#22e4ff', '#ffb020', '#e48aff', '#55ffab'][i]
      card(x, 145, w, 355, accent, arena === i)
      tag('0' + (i + 1), x + 42, 180, arena === i ? lime : accent)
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
        [
          tr('Laser sweep'),
          tr('Meteor strikes'),
          tr('Gravity well'),
          tr('Tractor beam'),
        ][i],
        mid,
        459,
        accent,
      )
    })
  } else if (page === 'join') {
    title(tr('JOIN ROOM'))
    card(339, 134, 602, 398, '#9e84ff')
    alien(1, 237, 368 + wave, 1.09, 0.91, t)
    alien(2, 1046, 368 - wave, 1.09, 0.91, t)
    text(tr('Enter the code from your host'), 640, 212, 32)
  } else if (page === 'connecting') {
    logo(640, 290, 1.25)
    text(tr('Connecting'), 640, 512, 38)
    for (let i = 0; i < 3; i++) {
      const hop = user.motion ? Math.max(0, Math.sin(t * 6 - i * 0.8)) : 0
      oval(612 + i * 28, 566 - hop * 12, 7, 7, [cyan, pink, lime][i])
    }
  } else if (page === 'search') {
    prepare(arena)
    const left = Math.max(0, queueEnd - time),
      count = room.players.filter(Boolean).length
    title(tr('QUICK PLAY'))
    box(400, 104, 480, 54, 27, '#0b0d33e6', '#5d58c4', 3)
    text(arenas[room.arena], 424, 132, 28, cyan, navyColor, 5, 'left')
    text(
      count + ' / 4 ' + tr('players'),
      856,
      132,
      24,
      '#fff',
      null,
      0,
      'right',
    )
    const seats = columns(4, 106, 1174, 36)
    room.players.forEach((p, i) => {
      const seat = seats[i],
        x = seat.x + seat.w / 2,
        col = p ? colors[p.alien] : '#8976ec'
      if (p) card(seat.x, 187, seat.w, 248, col, i === me)
      else box(seat.x, 187, seat.w, 248, 26, '#080e2dc9', '#5067ac', 2)
      if (p) {
        podium(x, 361, 0.222, col)
        alien(p.alien, x, 285 + wave * 0.42, 0.747, 0.43, t + i)
        text(
          i === me ? tr('You') : p.name,
          x,
          403,
          fit(p.name, 27, 204),
          i === me ? lime : '#fff',
        )
      } else {
        for (let j = 0; j < 3; j++) {
          const r = ((user.motion ? t * 0.8 : 0) + j / 3) % 1
          c.globalAlpha = 1 - r
          oval(x, 292, 16 + r * 63, 16 + r * 63, null, col, 4)
        }
        c.globalAlpha = 1
        text('?', x, 293, 54, '#caaaff')
        text(tr('Searching'), x, 403, 23, '#b8b2f5', null)
      }
    })
    text(
      count === 4 || left <= 0
        ? tr('Starting match…')
        : tr('Match starts in {n}', { n: Math.ceil(left / 1000) }),
      640,
      488,
      36,
      gold,
    )
    text(tr('Catch your disc to throw again faster.'), 640, 528, 23, '#d6d2ff')
    box(340, 556, 600, 24, 12, '#0a0c30', '#5d58c4', 3)
    box(345, 561, Math.max(14, 590 * (1 - left / queueDuration)), 14, 7, lime)
  } else if (page === 'lobby') {
    prepare(arena)
    text(tr('Room code'), 214, 73, 26, '#d6d2ff', navyColor, 5, 'left')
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
      card(seat.x, 200, seat.w, 305, colors[p.alien], i === me)
      podium(x, 388, 0.224, colors[p.alien])
      alien(p.alien, x, 301 + wave * 0.6, 0.793, 0.4, t)
      text(p.name, x, 437, fit(p.name, 30, 218))
      const roles = []
      if (i === me) roles.push([tr('You'), lime])
      if (i === room.host) roles.push([tr('Host'), gold])
      const shift = (roles.length - 1) * 47
      roles.forEach(([label, color], n) =>
        tag(label, x - shift + n * 94, 476, color),
      )
    })
    if (me !== room.host)
      text(tr('Waiting for the host to start'), 640, 590, 32, cyan)
    else if (
      !room.players.every(Boolean) &&
      !document.getElementById('feedback').textContent
    )
      text(tr('Share the link to invite friends'), 640, 672, 23, '#d6d2ff')
  } else if (page === 'shop' && tab === topUpTab) {
    topUp.draw(t)
  } else if (page === 'shop' && tab === 1) {
    discShop.draw(elapsed)
  } else if (page === 'shop') {
    const label = (tab === 0 ? names : reactions())[item]
    const tints = tab === 0 ? colors : [pink, gold, cyan]
    const { x: middle } = stand()
    stageLights(middle, 349, tints[item], user.motion ? t : 0, 0.96)
    podium(middle, 478, 0.495, tints[item])
    if (tab === 0)
      alien(item, middle, 348, 1.23, 0.28, t, false, {
        skin: user.skin,
        radius: 43,
        ...preview(item, t),
      })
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
          place: tab === 0 ? alienShelf(i) : shelf(i, 224),
          name: (tab === 0 ? names : reactions())[i],
          tone: tints[i],
          edge: '#ffffff',
          active: i === item,
          cost,
          owned: user.owned.includes('ae'[tab / 2] + i),
          equipped: user[fields[tab]] === i,
        },
        (cx, cy) =>
          tab === 0
            ? alien(i, cx, cy + 6, 0.65, 0, t, true)
            : emote(i, cx, cy, 1.35),
        { time: t, seed: i, badge: tab === 0 && i >= 6 && tr('NEW') },
      )
    })
    if (tab === 2) {
      const [x, , w] = shelf(1)
      text(tr('Show it off during a match'), x + w / 2, 478, 25, '#d6d2ff')
    }
  } else if (page === 'battle') {
    renderBattle(t, elapsed)
  } else if (page === 'results') {
    title(g.champion === me ? tr('VICTORY!') : tr('MATCH RESULTS'), gold)
    const top = ranking[0]
    const { x: from, w: wide } = standings(),
      end = from + wide,
      left = 318 - side.left * 0.6
    winner(left, user.motion ? t : 0, top, user.motion ? t - entered : 1)
    card(from, 114, wide, 458, gold)
    text(tr('Player'), from + 148, 152, 23, '#b8b2f5', null, 0, 'left')
    text('KOs', end - 180, 152, 23, '#b8b2f5', null)
    text(tr('Wins'), end - 80, 152, 23, '#b8b2f5', null)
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
        i ? (mine ? '#223344' : '#0a1336') : '#60372a',
        mine ? lime : i ? '#453f96' : gold,
        mine ? 3.5 : 2.5,
      )
      const place =
        i && p.score === ranking[i - 1].score
          ? ranking.findIndex((q) => q.score === p.score) + 1
          : i + 1
      const medal = [gold, '#cfdeff', '#ffaf8a', '#9999bf'][place - 1]
      oval(from + 50, y, 20, 20, medal, navyColor, 2)
      text(place, from + 50, y + 1, 26, navyColor, null)
      alien(p.alien, from + 108, y + 5, 0.365, 0, t, true)
      const size = fit(p.name, 30, wide - (mine ? 434 : 368))
      text(p.name, from + 148, y + 1, size, '#fff', navyColor, 5, 'left')
      if (mine) {
        const you = tr('You')
        const end = from + 148 + textWidth(p.name, size)
        tag(you, end + 23 + textWidth(you, 22) / 2, y, lime)
      }
      text(p.kos, end - 180, y + 1, 30, '#ffc864')
      text(p.score, end - 80, y + 1, 36)
      c.restore()
    })
    box(from + 20, 491, wide - 40, 65, 20, '#080e29a6')
    const earned = '+' + reward
    const position = ranking.findIndex((p) => p.score === g.ps[me].score) + 1
    text(tr('Your place'), from + 44, 525, 23, '#d7e7ff', null, 0, 'left')
    text('#' + position, from + wide * 0.4, 525, 34, lime)
    box(from + wide * 0.48, 506, 2, 36, 1, '#384c81')
    text(
      tr('Coins earned'),
      from + wide * 0.51,
      525,
      fit(tr('Coins earned'), 23, wide * 0.49 - 166),
      '#d7e7ff',
      null,
      0,
      'left',
    )
    coin(end - 52 - textWidth(earned, 34), 524, 1.23)
    text(earned, end - 35, 525, 34, gold, navyColor, 5, 'right')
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
  if (typed != null && ui.querySelector('input'))
    ui.querySelector('input').value = typed
}
window.addEventListener('resize', relayout)
window.addEventListener('orientationchange', relayout)
watchInstall(() => page === 'settings' && show(page))
onBack(() => {
  if (decision.open) {
    decision.close()
    catchBack()
    return
  }
  if (page === 'home') return
  if (page === 'battle') {
    pause()
    return
  }
  const back = ui.querySelector('.back')
  if (back) back.click()
  else home()
})
// A long press must not open a menu over the controls.
document.querySelector('#stage').addEventListener('contextmenu', (e) => {
  if (e.target.tagName !== 'INPUT') e.preventDefault()
})
const upright = window.matchMedia(
  '(orientation: portrait) and (max-width: 600px) and (pointer: coarse)',
)
// A narrow desktop window can be taller than a phone. Keep the menu playable.
const compact = window.matchMedia(
  '(max-aspect-ratio: 7/10) and (max-width: 820px) and (not (pointer: coarse))',
)
compact.addEventListener('change', () => {
  if (page !== 'home' && page !== 'battle') {
    const input = ui.querySelector('input')
    const typed = input?.value
    show(page)
    if (typed != null && ui.querySelector('input'))
      ui.querySelector('input').value = typed
  } else if (page === 'home') show(page)
})
const sideways = document.querySelector('#turn')
sideways.onclick = fill
function updateLanguage() {
  document.documentElement.lang = language
  sideways.querySelector('strong').textContent = tr('Turn your phone sideways')
  sideways.querySelector('span').textContent = tr(
    'Play in landscape for a full view of the arena.',
  )
  const launch = sideways.querySelector('button')
  launch.hidden = !canFill
  launch.textContent = tr('Play in landscape')
}
updateLanguage()
const invite = new URLSearchParams(location.search).get('room')
if (invite && /^[A-Z0-9]{6}$/.test(invite)) {
  code = invite
  mode = 'join'
  prev = 'mode'
  history.replaceState({}, '', '/')
  show('aliens')
} else home()
social.start()
// Ready before the first tap, but after the first picture.
setTimeout(sound.prepare, 1200)
// Labels are sized to fit, so measure them again once the font is here.
document.fonts.load('40px "Lilita One"').then(
  () => page === 'home' && show('home'),
  () => {},
)
requestAnimationFrame(draw)
