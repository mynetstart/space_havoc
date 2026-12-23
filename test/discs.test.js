import assert from 'node:assert/strict'
import test from 'node:test'
import {
  remixes,
  firstRemix,
  discCosts,
  discId,
  isRemix,
  isLocked,
  plasmaOf,
  discName,
  equip,
} from '../public/discs.js'

test('profile and room IDs preserve every Plasma disc and add six coin-only Remixes', () => {
  assert.equal(firstRemix, 7)
  assert.deepEqual(
    discCosts.slice(0, firstRemix),
    [0, 750, -60, -90, 500, 850, -100],
  )
  assert.equal(discCosts.length, firstRemix + remixes.length)
  assert.equal(remixes.length, 6)
  assert.deepEqual(
    discCosts.slice(firstRemix),
    [4500, 5500, 6500, 7500, 9000, 12000],
  )
  for (const [i, cost] of discCosts.entries()) {
    assert.equal(discId(String(i)), i)
    assert.equal(isRemix(i), i >= firstRemix)
    if (isRemix(i)) assert.ok(cost > discCosts[plasmaOf(i)])
  }
  for (const invalid of [-1, 13, 100, 1.4, '12x', null, undefined])
    assert.equal(discId(invalid), 0)
})
test('preview balance is untouched when short, then a purchase charges exactly once', () => {
  const player = { skin: 1, coins: 4499, gems: 50, owned: ['d0', 'd1'] }
  const before = structuredClone(player)
  const buy = (i) => equip(player, 'skin', 'd' + i, i, discCosts[i])
  assert.equal(buy(7), false)
  assert.deepEqual(player, before)
  player.coins++
  assert.equal(buy(7), true)
  assert.deepEqual(player, {
    skin: 7,
    coins: 0,
    gems: 50,
    owned: ['d0', 'd1', 'd7'],
  })
  assert.equal(buy(1), true)
  assert.equal(buy(7), true)
  assert.equal(player.skin, 7)
  assert.equal(player.coins, 0)
  assert.equal(player.owned.length, 3)
})
test('each Remix needs the Plasma disc of the same design', () => {
  for (let base = 1; base < firstRemix; base++) {
    const remix = base + remixes.length
    assert.equal(plasmaOf(remix), base)
    const design = remixes[base - 1].name
    assert.equal(discName(base), design + ' Plasma')
    assert.equal(discName(remix), design + ' Remix')
    // Every other Plasma disc and a full wallet are not enough.
    const others = discCosts.map((_, i) => 'd' + i).slice(0, firstRemix)
    const p = {
      owned: others.filter((key) => key !== 'd' + base),
      skin: 0,
      coins: 1e6,
      gems: 1e6,
    }
    const before = structuredClone(p)
    assert.ok(isLocked(p, remix))
    assert.equal(equip(p, 'skin', 'd' + remix, remix, discCosts[remix]), false)
    assert.deepEqual(p, before)
    p.owned.push('d' + base)
    assert.ok(!isLocked(p, remix))
    assert.ok(equip(p, 'skin', 'd' + remix, remix, discCosts[remix]))
    assert.equal(p.coins, 1e6 - discCosts[remix])
    assert.ok(p.owned.includes('d' + base))
  }
  assert.equal(discName(0), 'Starter')
})
test('a Remix bought before the rule stays usable', () => {
  const p = { owned: ['d0', 'd12'], skin: 0, coins: 0, gems: 0 }
  assert.ok(!isLocked(p, 12))
  assert.ok(equip(p, 'skin', 'd12', 12, discCosts[12]))
  assert.equal(p.skin, 12)
})
test('owning the Remix never grants its gem counterpart and vice versa', () => {
  const p = { owned: ['d0'], skin: 0, coins: 12000, gems: 100 }
  assert.ok(equip(p, 'skin', 'd6', 6, discCosts[6]))
  assert.deepEqual(p, { owned: ['d0', 'd6'], skin: 6, coins: 12000, gems: 0 })
  assert.ok(equip(p, 'skin', 'd12', 12, discCosts[12]))
  assert.deepEqual(p, {
    owned: ['d0', 'd6', 'd12'],
    skin: 12,
    coins: 0,
    gems: 0,
  })
})
