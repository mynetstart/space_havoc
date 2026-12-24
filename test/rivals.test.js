import test from 'node:test'
import assert from 'node:assert/strict'
import { rivals } from '../rivals.js'
import { game, names, placings, rewards } from '../public/game.js'
import { readFileSync } from 'node:fs'

test('bots get names that a player could have typed, without repeats', () => {
  const seen = new Set()
  const aliens = new Set()
  for (let i = 0; i < 4000; i++) {
    const me = { name: 'Aiman', alien: i % names.length }
    const crew = rivals([me, null, null, null])
    assert.equal(crew[0], null)
    const all = [me, ...crew.slice(1)]
    for (const { name, alien } of crew.slice(1)) {
      assert.match(name, /^[A-Za-z0-9][A-Za-z0-9 _-]{0,10}[A-Za-z0-9]$/)
      assert.ok(!names.includes(name), name)
      assert.ok(!/bot|cpu|player/i.test(name), name)
      seen.add(name)
      aliens.add(alien)
    }
    const same = (p) => p.name.toLowerCase().replace(/^x|[^a-z]/g, '')
    assert.equal(new Set(all.map(same)).size, 4)
    assert.equal(new Set(all.map((p) => p.alien)).size, 4)
  }
  assert.ok(seen.size > 1000)
  assert.equal(aliens.size, names.length)
})
test('bots take only the empty seats of a match', () => {
  const players = [null, { name: 'Ali', alien: 3, skin: 2 }, null, null]
  const crew = rivals(players)
  const { ps } = game(0, players, crew)
  assert.deepEqual(
    ps.map((p) => p.bot),
    [true, false, true, true],
  )
  assert.equal(ps[1].name, 'Ali')
  assert.equal(ps[1].skin, 2)
  for (const i of [0, 2, 3]) {
    assert.equal(ps[i].name, crew[i].name)
    assert.equal(ps[i].alien, crew[i].alien)
  }
})
test('the page never loads the list of bot names', () => {
  for (const file of ['app', 'game', 'net', 'social'])
    assert.ok(
      !readFileSync(
        new URL('../public/' + file + '.js', import.meta.url),
        'utf8',
      ).includes('rivals.js'),
    )
})
const places = (...list) =>
  placings(list.map(([score, kos], id) => ({ id, score, kos }))).map((r) => [
    r.player.id,
    r.place,
  ])
test('places follow wins, then knockouts, and level players share one', () => {
  assert.deepEqual(rewards, [30, 15, 10, 5])
  assert.deepEqual(places([0, 1], [3, 5], [0, 3], [0, 0]), [
    [1, 1],
    [2, 2],
    [0, 3],
    [3, 4],
  ])
  // Knockouts never lift anyone above a player with more wins.
  assert.deepEqual(places([1, 0], [2, 0], [0, 9], [0, 9]), [
    [1, 1],
    [0, 2],
    [2, 3],
    [3, 3],
  ])
})
