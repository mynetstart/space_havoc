import { tr } from './ui-copy.js'
import { loot } from './loot.js'
import { c, at, text, textWidth, box, oval, star, coin, gem } from './art.js'
import { amount } from './discs.js'
import { glow } from './forge.js'
import { side, columns } from './layout.js'
import { packs, ringgit, cleanCode, isCode } from './packs.js'

const gold = '#ffd946',
  aqua = '#41f2ff',
  soft = '#d6d2ff'
const place = (i) => {
  const { x, w } = columns(3, 500 + side.left * 0.48, 1252, 18)[i % 3]
  return [x, 124 + Math.floor(i / 3) * 232, w, 214]
}
// The card with the code field, next to the packs.
const card = () => ({ x: 30 - side.left, w: 440 + side.left * 0.48 })
const label = (pack) =>
  pack.coins
    ? amount(pack.coins) + ' ' + tr('coins')
    : amount(pack.gems) + ' ' + tr('diamonds')
const art = (i) => (i < 3 ? 'coins' : 'gems') + (1 + (i % 3))
function gradient(y, h, stops) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
function packCard(i, pack, t, hover) {
  const [left, top, w, h] = place(i)
  const goldPack = !!pack.coins
  const tone = goldPack ? '#ffcc50' : '#5aeaff'
  const bright = goldPack ? '#fff4ba' : '#cbfcff'
  const edge = goldPack ? '#b5743a' : '#267bbe'
  const mid = w * 0.5
  at(left, top - (hover ? 3 : 0), 1, 0, () => {
    box(0, 5, w, h, 23, '#050a25')
    box(
      0,
      0,
      w,
      h,
      23,
      gradient(
        0,
        h,
        goldPack
          ? ['#422755', '#341e43', '#130f31']
          : ['#193c77', '#142558', '#100f31'],
      ),
      gradient(0, h, [hover ? bright : tone, edge, '#414a94']),
      hover ? 4 : 2,
    )
    c.save()
    c.clip()
    glow(
      c,
      mid,
      78,
      w * 0.6,
      goldPack ? '#ff9e23' : '#16beff',
      hover ? 0.6 : 0.4,
    )
    for (let j = 0; j < 7; j++) {
      star(
        14 + ((j * 59 + i * 31) % (w - 28)),
        17 + ((j * 47 + i * 19) % 85),
        3 + 2 * Math.sin(t * 3 + j),
        bright,
      )
    }
    box(0, 165, w, h - 165, 0, '#070d2ac9')
    box(14, 165, w - 28, 1.5, 0, tone + '70')
    c.restore()
    // Small upper bevel and matching reflections in each display case.
    box(22, 1.5, w - 44, 2, 1, bright + '53')
    const extent = 103 + (i % 3) * 5
    oval(mid, 114, 59, 7, '#04052266')
    oval(mid, 113, 49, 3, tone + '42')
    loot(c, art(i), mid, 66 + Math.sin(t * 2.2 + i) * 1.8, extent + 12, extent)
    text(amount(pack.coins || pack.gems), mid, 143, 36, '#fff', '#090e32', 5)
    text(ringgit(pack.price), mid, 190, 25, tone, null)
    if (pack.best) {
      const label = tr('BEST')
      const width = textWidth(label, 18) + 27
      box(
        w - width - 4,
        -6,
        width,
        27,
        9,
        gradient(-6, 30, ['#ff71bc', '#de1966']),
        '#ffbcdf',
        1.5,
      )
      text(label, w - 4 - width / 2, 8, 18, '#fff', null)
    }
  })
}

export function createTopUp({
  user,
  save,
  button,
  field,
  tile,
  toast,
  play,
  reload,
  inspect,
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
    if (!isCode(code)) {
      input.setAttribute('aria-invalid', 'true')
      play('error')
      input.focus()
      return toast(tr('Enter the 12-character code'))
    }
    input.blur()
    busy = true
    submit.disabled = true
    submit.textContent = tr('Checking')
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
          '+' +
          amount(coins) +
          ' ' +
          tr('coins') +
          ' ' +
          tr('and') +
          ' +' +
          amount(gems) +
          ' ' +
          tr('diamonds')
      }
    } catch {
      message = tr('No connection. Try the code again')
    }
    busy = false
    reload(message, success)
  }
  function controls() {
    cards = packs.map((pack, i) =>
      tile(
        label(pack) + ' ' + tr('for') + ' ' + ringgit(pack.price),
        ...place(i),
        false,
        () => inspect(art(i), label(pack), ringgit(pack.price), !!pack.coins),
      ),
    )
    const { x, w } = card()
    input = field('', tr('Redeem code'), x + 30, 404, w - 60, 20)
    input.className = 'redeem-input'
    input.placeholder = 'XXXX  XXXX  XXXX'
    input.spellcheck = false
    input.onkeydown = (e) => {
      if (e.key === 'Enter') send()
    }
    submit = button(tr('Redeem'), x + 30, 506, w - 60, 88, send, 'lime', 38)
    if (busy) {
      submit.disabled = true
      submit.textContent = tr('Checking')
    }
  }
  function gift(t, mid) {
    const wave = user.motion ? Math.sin(t * 2.2) : 0
    glow(c, mid, 215, 204, won ? gold : '#b566ff', 0.51)
    oval(mid, 303, 94, 11, '#0705268f')
    at(mid, 220 + wave * 3, 1, wave * 0.03, () => {
      loot(c, 'chest', 0, 0, 196, 178)
    })
    const age = (performance.now() - wonAt) / 1000
    for (let i = 0; i < 12; i++) {
      const burst = won && user.motion ? Math.max(0, 1 - age) * 50 : 0
      const a = i * 0.524 + 0.2,
        r = 104 + (i % 3) * 13 - burst
      const size = (won ? 9 : 5) + (user.motion ? 2 * Math.sin(t * 3 + i) : 0)
      star(
        mid + Math.cos(a) * r * 1.25,
        216 + Math.sin(a) * r * 0.74,
        size,
        [gold, aqua, '#ff8fe6'][i % 3],
      )
    }
  }
  function draw(t) {
    const { x: left, w: wide } = card(),
      mid = left + wide / 2
    box(left, 129, wide, 556, 30, '#06072a')
    box(
      left,
      124,
      wide,
      556,
      30,
      gradient(124, 556, ['#412176', '#161541', '#101338']),
      gradient(124, 556, ['#e7adff', '#9c72e6', '#6255bd']),
      2.6,
    )
    gift(t, mid)
    if (won) {
      const parts = [
        ['+' + amount(won.coins), gold, coin],
        ['+' + amount(won.gems), aqua, gem],
      ]
      const widths = parts.map(([value]) => textWidth(value, 32) + 36)
      let x = mid - (widths[0] + widths[1] + 26) / 2
      parts.forEach(([value, color, draw], i) => {
        draw(x + 13, 341, 1.2)
        text(value, x + 34, 342, 32, color, '#0b0930', 5, 'left')
        x += widths[i] + 26
      })
      text(tr('Added to your balance'), mid, 379, 22, soft, null)
    } else {
      text(tr('Redeem code'), mid, 337, 38)
      text(tr('Got a code? Enter it here'), mid, 379, 22, soft, null)
    }
    text(tr('Each code works once per player'), mid, 640, 22, soft, null)
    packs.forEach((pack, i) =>
      packCard(
        i,
        pack,
        t,
        cards[i]?.matches(':hover') || cards[i]?.matches(':focus-visible'),
      ),
    )
    const [x, , w] = place(1)
    const width = w * 3 + 36,
      midPacks = x + w / 2
    box(midPacks - width / 2, 586, width, 94, 22, '#0a1034ea', '#3b4b8b', 2)
    text(tr('Buying with RM opens soon'), midPacks, 614, 26, '#dfe6ff', null)
    text(
      tr('Until then, win matches or redeem a code'),
      midPacks,
      650,
      22,
      soft,
      null,
    )
  }
  return {
    controls,
    draw,
    leave() {
      won = null
    },
  }
}
