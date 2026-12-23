import { cleanCode, isCode } from './public/packs.js'

// This repository is public, so only the SHA-256 of each code is listed here.
// Codes must stay long and random. See README for how to add one.
export const rewards = [
  {
    hash: 'a16a171a5a08cc6a37df31c4f0487af54c84125045d4cfd72a9037504829a378',
    coins: 20000,
    gems: 200,
  },
  {
    hash: '6f8f9476b14b0f5d922be92a20f8d5268ec4a9e85fd31e491f09565652a019f0',
    coins: 5000,
    gems: 100,
  },
]
export async function findReward(value, list = rewards) {
  const code = cleanCode(value)
  if (!isCode(code)) return
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(code),
  )
  const hash = Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  return list.find((reward) => reward.hash === hash)
}
