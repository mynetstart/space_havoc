// Usage: REDEEM_CODES="CODE-ONE,CODE-TWO" node test/redeem.mjs [origin]
// The codes are not stored in this public repository, so pass them in.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'

const origin = new URL(process.argv[2] || 'http://127.0.0.1:8787').origin
const codes = (process.env.REDEEM_CODES || '').split(',').filter(Boolean)
const claim = () => randomBytes(12).toString('hex')
async function session() {
  const res = await fetch(origin + '/friends/session', {
    method: 'POST',
    headers: { Origin: origin },
  })
  assert.equal(res.status, 204)
  return res.headers.get('set-cookie').split(';')[0]
}
async function redeem(Cookie, code, id = claim(), headers = {}) {
  const res = await fetch(origin + '/redeem', {
    method: 'POST',
    headers: { Origin: origin, ...(Cookie && { Cookie }), ...headers },
    body: JSON.stringify({ code, claim: id }),
  })
  const body = await res.text()
  return { status: res.status, body: body[0] === '{' ? JSON.parse(body) : body }
}
const [a, b] = [await session(), await session()]
assert.equal((await fetch(origin + '/redeem')).status, 403)
assert.equal(
  (await redeem(a, 'AAAA-AAAA-AAAA', claim(), { Origin: 'https://x.test' }))
    .status,
  403,
)
assert.equal((await redeem('', 'AAAA-AAAA-AAAA')).status, 401)
assert.equal((await redeem(a, 'AAAA-AAAA-AAAA', 'short')).status, 400)
assert.equal((await redeem(a, 'AAAA-AAAA-AAAA')).status, 404)
assert.equal((await redeem(a, null)).status, 404)
console.log('PASS origin, session, claim format and unknown codes')

if (!codes.length) console.log('SKIP rewards: set REDEEM_CODES to test them')
for (const code of codes) {
  // Pressing twice, or using two tabs, must not pay out twice.
  const ids = [claim(), claim(), claim()]
  const all = await Promise.all(ids.map((id) => redeem(a, code, id)))
  assert.deepEqual(all.map((r) => r.status).sort(), [200, 409, 409])
  const won = all.findIndex((r) => r.status === 200)
  const { body } = all[won]
  assert.ok(body.coins > 0 && body.gems > 0)
  // A lost reply can be fetched again with the same claim, and only with it.
  assert.deepEqual(await redeem(a, code, ids[won]), { status: 200, body })
  assert.equal((await redeem(a, code.toLowerCase())).status, 409)
  // Another player can still use the code.
  assert.deepEqual(await redeem(b, code), { status: 200, body })
  assert.equal((await redeem(b, code)).status, 409)
  console.log('PASS one reward per player:', body)
}
