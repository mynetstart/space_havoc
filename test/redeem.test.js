import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { packs, ringgit, cleanCode, isCode } from '../public/packs.js'
import { rewards, findReward } from '../codes.js'

const hash = (code) => createHash('sha256').update(code).digest('hex')

test('each pack gives one currency and larger packs are better value', () => {
  for (const kind of ['coins', 'gems']) {
    const list = packs.filter((pack) => pack[kind])
    assert.equal(list.length, 3)
    for (const [i, pack] of list.entries()) {
      assert.ok(!(pack.coins && pack.gems))
      if (!i) continue
      const last = list[i - 1]
      assert.ok(pack.price > last.price)
      assert.ok(pack[kind] / pack.price > last[kind] / last.price)
    }
  }
  assert.equal(ringgit(4.9), 'RM 4.90')
})
test('codes accept dashes, spaces and small letters', async () => {
  assert.equal(cleanCode(' test-code 2345 '), 'TESTCODE2345')
  assert.ok(isCode('TESTCODE2345'))
  assert.ok(!isCode('TESTCODE234'))
  const list = [{ hash: hash('TESTCODE2345'), coins: 1, gems: 2 }]
  assert.equal(await findReward('test-code-2345', list), list[0])
  for (const bad of ['TEST-CODE-2346', '', null, {}, 'A'.repeat(500)])
    assert.equal(await findReward(bad, list), undefined)
})
test('the public source holds two distinct rewards and no plain codes', () => {
  assert.deepEqual(
    rewards.map(({ coins, gems }) => [coins, gems]),
    [
      [20000, 200],
      [5000, 100],
    ],
  )
  assert.equal(new Set(rewards.map((r) => r.hash)).size, rewards.length)
  for (const r of rewards) {
    assert.match(r.hash, /^[a-f0-9]{64}$/)
    assert.deepEqual(Object.keys(r).sort(), ['coins', 'gems', 'hash'])
  }
})
