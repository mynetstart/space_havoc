import { findReward } from './codes.js'
import { hub, identity } from './friends.js'

export async function redeem(req, env) {
  const reply = (status, body) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
  const key = await identity(req)
  if (!key) return reply(401, { error: 'Session required' })
  if (Number(req.headers.get('Content-Length')) > 256)
    return reply(413, { error: 'Invalid request' })
  const body = await req.json().catch(() => null)
  if (!/^[a-f0-9]{24}$/.test(body?.claim))
    return reply(400, { error: 'Invalid request' })
  const reward = await findReward(body.code ?? '')
  if (!reward) return reply(404, { error: 'Code not found' })
  const { hash, coins, gems } = reward
  if (!(await hub(env).claim(key, hash, body.claim)))
    return reply(409, { error: 'You already used this code' })
  return reply(200, { coins, gems })
}
