import { game, step, dt, names, colors, arenas, empty } from './game.js'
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
} from './art.js'

const ui = document.querySelector('#ui')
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
}
try {
  Object.assign(user, JSON.parse(localStorage.getItem(saveKey)))
} catch {}
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(user))
  } catch {}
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
let page,
  prev = 'home',
  arena = 0,
  pick = user.alien,
  tab = 1,
  item = 1,
  mode = 'solo',
  g,
  me = 0
let socket,
  room,
  code = '',
  trails = [],
  paused = false,
  ranking,
  reward = 0
let acc = 0,
  last = 0,
  notice = '',
  until = 0,
  latest,
  received = 0
let move = empty(),
  keys = {},
  touchFire = false,
  clickFire = false,
  pressUntil = 0
const skinNames = [
  'Plasma',
  'Solar Flare',
  'Ice Cap',
  'Star Pop',
  'Volt',
  'Inferno',
  'Royal',
]
const emoji = ['♥', '★', '!']
const costs = [
  [0, 0, 0, 0, 900, -75],
  [0, 750, -60, -90, 500, 850, -100],
  [0, 250, 300],
]
const fields = ['alien', 'skin', 'emoji']
const price = (n) => (n < 0 ? '◆ ' + -n : '● ' + n)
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
    span.style.color = col
    span.textContent = icon
    b.append(span, Number(n).toLocaleString('en-US'))
  }
}
function reset() {
  keys = {}
  touchFire = clickFire = false
  pressUntil = 0
  move = empty()
}
function home() {
  const old = socket
  socket = room = null
  old?.close()
  me = 0
  mode = 'solo'
  paused = false
  g = null
  show('home')
}
function show(s) {
  page = s
  ui.replaceChildren()
  reset()
  if (s === 'home') {
    counters()
    button(
      '◉  ' + playerName(),
      24,
      25,
      245,
      59,
      () => show('settings'),
      '',
      25,
    )
    button('▶  PLAY', 406, 453, 468, 120, () => show('mode'), 'lime', 68)
    button('Aliens', 210, 608, 270, 78, () => {
      prev = 'home'
      pick = user.alien
      show('aliens')
    })
    button('Shop', 505, 608, 270, 78, () => show('shop'))
    button('Settings', 800, 608, 270, 78, () => show('settings'))
  } else if (s === 'settings') {
    back(home)
    const input = field(user.name, 'Player name', 440, 210, 400, 12)
    const sound = button(
      'Sound  ' + (user.sound ? 'ON' : 'OFF'),
      440,
      314,
      400,
      70,
      () => {
        user.sound = !user.sound
        sound.textContent = 'Sound  ' + (user.sound ? 'ON' : 'OFF')
        save()
      },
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
    for (const [i, label] of [
      'Solo vs Bots',
      'Create Room',
      'Join Room',
    ].entries()) {
      button(
        label,
        125 + i * 355,
        415,
        320,
        85,
        () => {
          mode = ['solo', 'create', 'join'][i]
          prev = 'mode'
          pick = user.alien
          show('aliens')
        },
        i === 0 ? 'lime' : '',
        33,
      )
    }
  } else if (s === 'aliens') {
    back(() => show(prev))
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
      mode === 'solo' ? '▶  START' : 'Create Room',
      600,
      563,
      408,
      93,
      () => {
        if (mode === 'solo') begin(game(arena, [user]))
        else {
          code = crypto.randomUUID().slice(0, 6).toUpperCase()
          connect(true)
        }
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
      if (me === room.host)
        button('▶  START', 443, 557, 394, 98, startRoom, 'lime', 46)
    }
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
          item = i === 1 ? 1 : 0
          show('shop')
        },
        tab === i ? 'aqua' : '',
        28,
      )
    })
    if (tab === 1)
      button(
        'Original disc',
        747,
        594,
        283,
        67,
        () => {
          item = 0
          show('shop')
        },
        item === 0 ? 'aqua' : '',
        26,
      )
    costs[tab].forEach((n, i) => {
      const j = tab === 1 ? i - 1 : i
      if (j < 0) return
      const b = tile(
        [names, skinNames, emoji][tab][i],
        537 + (j % 3) * 238,
        146 + Math.floor(j / 3) * 214,
        220,
        196,
        i === item,
        () => {
          item = i
          show('shop')
        },
      )
      if (tab === 1 && i === 3) b.innerHTML += '<b>NEW</b>'
    })
    const key = 'ade'[tab] + item,
      fieldName = fields[tab],
      cost = costs[tab][item],
      currency = cost < 0 ? 'gems' : 'coins'
    const owned = user.owned.includes(key),
      equipped = user[fieldName] === item
    button(
      equipped ? 'Equipped' : owned ? 'Equip' : 'Buy  ' + price(cost),
      65,
      564,
      396,
      92,
      () => {
        if (!owned) {
          if (user[currency] < Math.abs(cost))
            return toast('Not enough ' + currency)
          user[currency] -= Math.abs(cost)
          user.owned.push(key)
        }
        user[fieldName] = item
        save()
        show('shop')
      },
      'lime',
      38,
    )
  } else if (s === 'battle') {
    if (paused) {
      button('Resume', 464, 298, 352, 85, pause, 'lime', 38)
      button('Main Menu', 464, 406, 352, 80, home)
      return
    }
    controls()
  } else if (s === 'results') {
    if (!socket || me === room.host)
      button(
        '↻  Rematch',
        278,
        608,
        349,
        84,
        () => (socket ? startRoom() : begin(game(arena, [user]))),
        'lime',
        35,
      )
    else el('div', 'Waiting for host', 278, 608, 349, 84, 'chip', 26)
    button('Main Menu', 653, 608, 349, 84, home)
  }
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
      '/room/' +
      code +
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
    if (m.type === 'room') {
      room = m
      me = m.id
      arena = m.arena
      if (page !== 'battle') show(page === 'results' ? 'results' : 'lobby')
    }
    if (m.type === 'frame') {
      if (page !== 'battle') begin(m.state)
      latest = m.state
      received = performance.now() / 1000
      const old = g
      g = m.state
      for (const [i, p] of g.ps.entries()) {
        const q = old.ps[i]
        p.fromX = q.x
        p.fromY = q.y
      }
      if (g.over) finish()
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
  g = state
  latest = null
  paused = false
  acc = 0
  trails = [[], [], [], []]
  show('battle')
  beep(290, 0.2)
}
function pause() {
  paused = !paused
  show('battle')
  if (socket) transmit()
}
function finish() {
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
  fire.innerHTML = '<strong>◉</strong>Throw'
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
  if (page !== 'battle') return
  if (e.code === 'Escape' && !e.repeat) {
    pause()
    return
  }
  if (paused) return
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
function aim(e) {
  const r = ui.getBoundingClientRect(),
    p = g.ps[me]
  move.angle = Math.atan2(
    (((e.clientY - r.top) / r.height) * 720 - 391) / 1.058 - p.y,
    (((e.clientX - r.left) / r.width) * 1280 - 640) / 1.15 - p.x,
  )
}
ui.onpointerdown = (e) => {
  if (page !== 'battle' || paused || e.target !== ui) return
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
  if (page === 'battle' && !paused && !socket) pause()
}
function input() {
  const held = (a, b) => (keys[a] || keys[b] ? 1 : 0)
  const x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  const y = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  const tap = performance.now() < pressUntil
  if (!clickFire && !tap) move.angle = undefined
  const u = {
    ...move,
    x: x || move.x,
    y: y || move.y,
    fire: !!(tap || keys.Space || touchFire || clickFire),
  }
  move.dash = move.emote = false
  return u
}
function transmit() {
  if (socket?.readyState === 1)
    socket.send(JSON.stringify({ type: 'move', ...input() }))
}
setInterval(() => {
  if (socket && page === 'battle' && !paused) transmit()
}, 50)
function renderBattle(t, elapsed) {
  if (!socket && !paused) {
    acc += elapsed
    while (acc >= dt) {
      step(g, [input()])
      acc -= dt
    }
    if (g.over) {
      finish()
      return
    }
  }
  let scene = g
  if (socket && latest) {
    const f = Math.min(1, Math.max(0, (t - received) * 15))
    scene = {
      ...g,
      ps: g.ps.map((p) => ({
        ...p,
        x: p.fromX + (p.x - p.fromX) * f,
        y: p.fromY + (p.y - p.fromY) * f,
      })),
    }
  }
  battlefield(scene, me, t, trails)
  box(371, 7, 538, 69, 33, '#0c1038ee', cyan, 3)
  g.ps.forEach((p, i) => {
    alien(p.alien, 430 + i * 128, 44, 0.376, 0, t, true)
    text(p.score, 486 + i * 128, 42, 38, i === me ? lime : '#fff')
  })
  const secs = Math.ceil(90 - Math.max(g.t, 0))
  box(505, 73, 270, 36, 18, '#0c1038ee', cyan, 2)
  text(
    'FIRST TO 5    ' +
      Math.floor(secs / 60) +
      ':' +
      String(secs % 60).padStart(2, '0'),
    640,
    90,
    22,
  )
  if (g.t < 0) {
    text(Math.ceil(-g.t), 640, 326, 100, gold)
    text('Catch your disc to throw again faster!', 640, 431, 28)
  }
  if (paused) {
    box(0, 0, 1280, 720, 0, '#04062bc9')
    text(socket ? 'MATCH IN PROGRESS' : 'PAUSED', 640, 198, 59)
    if (socket)
      text('The round continues while this menu is open.', 640, 541, 22)
  } else {
    const p = g.ps[me]
    document
      .querySelector('#dash')
      .style.setProperty('--ready', (1 - p.dash / 2.6) * 100 + '%')
    document
      .querySelector('#fire')
      .classList.toggle('busy', !!p.disc || p.cool > 0)
    if (p.power) text('BOOST  ' + Math.ceil(p.power), 640, 679, 24, lime)
    if (socket && t - received > 2)
      text('Waiting for server…', 640, 264, 32, gold)
  }
}
function draw(time) {
  const t = time / 1000,
    elapsed = Math.min(t - last || 0, 0.15)
  last = t
  sky(t)
  const wave = Math.sin(t * 2) * 7
  const title = (label) => text(label, 640, 57, 53, '#fff', '#371872', 10)
  if (page === 'home') {
    podium(640, 456, 1.33)
    alien(0, 339, 321 + wave, 1.32, 0.66, t)
    alien(2, 941, 321 - wave, 1.32, 0.65, t + 1)
    alien(1, 640, 319 - wave, 1.03, 1, t)
    disc(193, 312 + wave, 1.09, user.skin, t, 0.23)
    disc(1088, 301 - wave, 1.03, 3, t, -0.35)
    logo(640, 100, 0.93)
  } else if (page === 'settings') {
    title('SETTINGS')
    text('Player name', 640, 166, 31, cyan)
    text('Move  WASD / arrows     •     Throw  Space / click', 640, 449, 27)
    text(
      'Dash  Shift     •     Emote  E     •     Menu  Esc',
      640,
      492,
      25,
      cyan,
    )
  } else if (page === 'mode') {
    title('PLAY')
    ;[0, 1, 2].forEach((i) => {
      podium(285 + 355 * i, 355, 0.35, colors[i])
      alien(i, 285 + 355 * i, 243 + wave, 1.06, 0.65, t + i)
      text(
        ['Play against 3 bots', 'Invite up to 3 friends', 'Enter a room code'][
          i
        ],
        285 + i * 355,
        544,
        22,
      )
    })
    text(
      'First to 5 points wins  •  Empty slots fill with bots',
      640,
      642,
      26,
      cyan,
    )
  } else if (page === 'aliens') {
    title('CHOOSE YOUR ALIEN')
    names.forEach((n, i) => {
      const x = 39 + (i % 2) * 180,
        y = 135 + Math.floor(i / 2) * 178
      box(x, y, 163, 159, 28, '#130e45ee')
      const owned = user.owned.includes('a' + i)
      c.globalAlpha = owned ? 1 : 0.26
      alien(i, x + 82, y + 91, 0.91, 0, t, true)
      c.globalAlpha = 1
      if (!owned) text('SHOP', x + 82, y + 83, 29, gold)
    })
    podium(632, 523, 0.57)
    alien(pick, 632, 358 + wave, 1.63, 0.32, t)
    disc(776, 407, 0.74, user.skin, t)
    text(names[pick].toUpperCase(), 1050, 270, 76, colors[pick], navyColor, 10)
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
      box(x, 145, 276, 355, 28, '#130e45eb')
      at(x + 138, 286, 0.305, 0, () => {
        c.scale(1, 1.27)
        floor(i, 3.55 + Math.sin(t) * 0.24)
      })
      text(a, x + 138, 444, 28)
      text(
        ['Laser sweep', 'Meteor strikes', 'Gravity well', 'Tractor beam'][i],
        x + 138,
        476,
        18,
        cyan,
      )
    })
  } else if (page === 'join') {
    title('JOIN ROOM')
    text('Enter the code from your host', 640, 206, 30)
  } else if (page === 'connecting') {
    logo(640, 290, 1.25)
    text('Connecting…', 640, 500, 37)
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
      if (p) alien(p.alien, x, 324 + wave, 0.82, 0.4, t)
      else text('BOT', x, 330, 43, '#ab9bdb')
      text(p?.name || 'Open slot', x, 438, 23)
      text(
        (i === me ? 'YOU  ' : '') + (i === room.host ? 'HOST' : ''),
        x,
        477,
        18,
        lime,
      )
    })
    if (me !== room.host) text('Waiting for host to start…', 640, 594, 32, cyan)
  } else if (page === 'shop') {
    const label = [names, skinNames, emoji][tab]
    text(label[item], 260, 191, 51, gold)
    podium(263, 475, 0.51, gold)
    const render = (i, x, y, s) => {
      if (tab === 0) alien(i, x, y, s * 0.6, 0.3, t)
      else if (tab === 1) disc(x, y, s, i, t, -0.35)
      else text(emoji[i], x, y, 73 * s, pink)
    }
    render(item, 260, 342 + wave, tab === 0 ? 1.97 : 2.35)
    costs[tab].forEach((n, i) => {
      const j = tab === 1 ? i - 1 : i
      if (j < 0) return
      const x = 537 + (j % 3) * 238,
        y = 146 + Math.floor(j / 3) * 214
      box(x, y, 220, 196, 25, '#120d43eb')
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
      ranking[0].score === ranking[1].score
        ? 'DRAW'
        : ranking[0].score === g.ps[me].score
          ? 'VICTORY!'
          : 'MATCH RESULTS',
      640,
      51,
      62,
      gold,
      '#691854',
      10,
    )
    podium(640, 265, 0.39, gold)
    alien(ranking[0].alien, 640, 181 + wave, 0.84, 1, t)
    ranking.forEach((p, i) => {
      const y = 325 + i * 54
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
        636,
        y,
        25,
        p === g.ps[me] ? lime : '#fff',
      )
      text(p.score, 911, y, 28)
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
requestAnimationFrame(draw)
