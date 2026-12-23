import { c, at, text, textWidth, box, oval, star, coin, gem } from './art.js'
import { shopCard } from './disc-shop.js'
import { amount } from './discs.js'
import { glow } from './forge.js'
import { packs, ringgit, cleanCode, isCode } from './packs.js'

const gold = '#ffd946',
  aqua = '#41f2ff',
  soft = '#d6d2ff'
const place = (i) => [537 + (i % 3) * 238, 118 + Math.floor(i / 3) * 216]
const label = (pack) =>
  pack.coins ? amount(pack.coins) + ' coins' : amount(pack.gems) + ' diamonds'
// Positions from back to front, one list for each pack size.
const piles = [
  [
    [-17, 9],
    [17, 9],
    [0, -9],
  ],
  [
    [-33, 14],
    [0, 16],
    [33, 14],
    [-17, -4],
    [17, -4],
    [0, -23],
  ],
  [
    [-48, 17],
    [-16, 20],
    [16, 20],
    [48, 17],
    [-32, 0],
    [0, 2],
    [32, 0],
    [-16, -18],
    [16, -18],
    [0, -36],
  ],
]

export function createTopUp({
  user,
  save,
  button,
  field,
  tile,
  toast,
  reload,
}) {
  let cards = [],
    input,
    submit,
    busy = false,
    won = null,
    wonAt = 0

  // The claim ID stays in the save until the server answers. If the reply is
  // lost, trying again returns the same reward instead of "already used".
  async function redeem(code) {
    if (user.claim?.code !== code)
      user.claim = {
        code,
        id: Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) =>
          n.toString(16).padStart(2, '0'),
        ).join(''),
      }
    const claim = user.claim.id
    save()
    const post = (path, body) =>
      fetch(path, {
        method: 'POST',
        body,
        signal: AbortSignal.timeout?.(12000),
      })
    // The session cookie identifies this player and may not exist yet.
    await post('/friends/session')
    const res = await post('/redeem', JSON.stringify({ code, claim }))
    const result = await res.json()
    if (res.ok) {
      user.coins += result.coins
      user.gems += result.gems
    } else if (![404, 409].includes(res.status)) throw Error(result.error)
    delete user.claim
    save()
    return result
  }
  async function send() {
    if (busy) return
    const code = cleanCode(input.value)
    if (!isCode(code)) return toast('Enter the 12-character code')
    input.blur()
    busy = true
    submit.disabled = true
    submit.textContent = 'Checking'
    let message,
      success = false
    try {
      const { coins, gems, error } = await redeem(code)
      if (error) message = error
      else {
        success = true
        won = { coins, gems }
        wonAt = performance.now()
        message =
          '+' + amount(coins) + ' coins and +' + amount(gems) + ' diamonds'
      }
    } catch {
      message = 'No connection. Try the code again'
    }
    busy = false
    reload(message, success)
  }
  function controls() {
    cards = packs.map((pack, i) =>
      tile(
        label(pack) + ' for ' + ringgit(pack.price),
        ...place(i),
        215,
        205,
        false,
        () => toast('Buying with RM opens soon'),
      ),
    )
    input = field('', 'Redeem code', 79, 412, 356, 20)
    input.className = 'redeem-input'
    input.spellcheck = false
    input.onkeydown = (e) => {
      if (e.key === 'Enter') send()
    }
    submit = button('Redeem', 79, 502, 356, 84, send, 'lime', 38)
    if (busy) {
      submit.disabled = true
      submit.textContent = 'Checking'
    }
  }
  function gift(t) {
    const wave = user.motion ? Math.sin(t * 2.2) : 0
    glow(c, 257, 222, 150, won ? gold : '#ff4ec8', 0.36)
    oval(257, 288, 78, 11, '#07061f99')
    at(257, 226 + wave * 3, 1, wave * 0.025, () => {
      box(-60, -14, 120, 72, 12, '#7a3df0', '#0b0930', 5)
      box(-60, 32, 120, 26, 12, '#5a23c9')
      box(-13, -14, 26, 72, 0, gold)
      box(-70, -38, 140, 32, 10, '#9a62ff', '#0b0930', 5)
      box(-62, -34, 124, 6, 3, '#d3b8ff')
      box(-14, -38, 28, 32, 0, '#ffe98a')
      for (const side of [-1, 1]) {
        c.save()
        c.rotate(side * 0.5)
        oval(side * 21, -52, 24, 13, gold, '#0b0930', 5)
        oval(side * 22, -52, 11, 5, '#d8860f')
        c.restore()
      }
      oval(0, -44, 11, 10, '#ffe98a', '#0b0930', 4)
    })
    const age = (performance.now() - wonAt) / 1000
    for (let i = 0; i < 12; i++) {
      const burst = won && user.motion ? Math.max(0, 1 - age) * 50 : 0
      const a = i * 0.524 + 0.2,
        r = 104 + (i % 3) * 13 - burst
      const size = (won ? 9 : 5) + (user.motion ? 2 * Math.sin(t * 3 + i) : 0)
      star(
        257 + Math.cos(a) * r * 1.25,
        216 + Math.sin(a) * r * 0.74,
        size,
        [gold, aqua, '#ff8fe6'][i % 3],
      )
    }
  }
  function draw(t) {
    box(49, 125, 416, 562, 38, '#07061f')
    box(49, 118, 416, 562, 38, '#1a1450f5', '#5d58c4', 3)
    gift(t)
    if (won) {
      const parts = [
        ['+' + amount(won.coins), gold, coin],
        ['+' + amount(won.gems), aqua, gem],
      ]
      const widths = parts.map(([value]) => textWidth(value, 32) + 36)
      let x = 257 - (widths[0] + widths[1] + 26) / 2
      parts.forEach(([value, color, draw], i) => {
        draw(x + 13, 341, 1.2)
        text(value, x + 34, 342, 32, color, '#0b0930', 5, 'left')
        x += widths[i] + 26
      })
      text('Added to your balance', 257, 381, 21, soft, null)
    } else {
      text('Redeem code', 257, 339, 38)
      text('Got a code? Enter it here', 257, 381, 21, soft, null)
    }
    text('Each code works once per player', 257, 636, 20, soft, null)
    packs.forEach((pack, i) => {
      const [x, y] = place(i),
        size = i % 3
      const draw = pack.coins ? coin : gem
      shopCard(
        {
          x,
          y,
          name: amount(pack.coins || pack.gems),
          tone: pack.coins ? '#ffab16' : '#1edefb',
          edge: '#ffffff',
          hover: cards[i]?.matches(':hover'),
          price: ringgit(pack.price),
        },
        (cx, cy) =>
          piles[size].forEach(([dx, dy]) =>
            draw(cx + dx, cy + dy + 2, size ? 1.55 : 1.9),
          ),
        { time: t, seed: i, badge: pack.best && 'BEST' },
      )
    })
    text('Buying with RM opens soon', 883, 594, 28, gold)
    text('Until then, win matches or redeem a code', 883, 632, 21, soft, null)
  }
  return {
    controls,
    draw,
    leave() {
      won = null
    },
  }
}
