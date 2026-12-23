// IDs 0–6 are already used in saves and room snapshots. Keep the order stable.
export const remixes = [
  {
    name: 'Solar Flare',
    tone: '#ff941e',
    flare: '#ffe678',
    deep: '#d43412',
    edge: '#fff3be',
    trail: 'Solar wind',
  },
  {
    name: 'Ice Cap',
    tone: '#28cfff',
    flare: '#b5ffff',
    deep: '#2651ee',
    edge: '#e5ffff',
    trail: 'Frost crystals',
  },
  {
    name: 'Star Pop',
    tone: '#ff43bd',
    flare: '#ffb8fb',
    deep: '#9d1adb',
    edge: '#fff4fd',
    trail: 'Stardust',
  },
  {
    name: 'Volt',
    tone: '#93ff2e',
    flare: '#e7ff51',
    deep: '#00935b',
    edge: '#edffcc',
    trail: 'Chain lightning',
  },
  {
    name: 'Inferno',
    tone: '#ff3738',
    flare: '#ffad24',
    deep: '#b30041',
    edge: '#ffe6bd',
    trail: 'Magma sparks',
  },
  {
    name: 'Royal',
    tone: '#ad67ff',
    flare: '#f1aeff',
    deep: '#5612d5',
    edge: '#ffdf77',
    trail: 'Prism dust',
  },
]

// ID 0 is the free Starter disc, 1–6 are Plasma and 7–12 are Remix.
const plasma = [0, 750, -60, -90, 500, 850, -100]
export const firstRemix = plasma.length
export const discCosts = [...plasma, 4500, 5500, 6500, 7500, 9000, 12000]
export const isRemix = (id) => id >= firstRemix && id < discCosts.length
// Each Remix is an upgrade of the Plasma disc with the same design.
export const plasmaOf = (id) => (isRemix(id) ? id - remixes.length : 0)
export const isLocked = (user, id) =>
  isRemix(id) &&
  !user.owned.includes('d' + id) &&
  !user.owned.includes('d' + plasmaOf(id))
export const discName = (id) =>
  id === 0
    ? 'Starter'
    : remixes[(id - 1) % remixes.length].name +
      (isRemix(id) ? ' Remix' : ' Plasma')
export function discId(value) {
  const id = Number(value)
  return Number.isInteger(id) && id >= 0 && id < discCosts.length ? id : 0
}
export const balanceFor = (cost) => (cost < 0 ? 'gems' : 'coins')
export const amount = (value) => Math.abs(value).toLocaleString('en-US')
export const price = (cost) => (cost < 0 ? '◆ ' : '● ') + amount(cost)

// Ownership remains local, just like the original shop. A preview never
// calls this path. Each click checks the current balance and ownership.
export function equip(user, field, key, id, cost) {
  if (!user.owned.includes(key)) {
    if (field === 'skin' && isLocked(user, id)) return false
    const currency = balanceFor(cost)
    if (!(user[currency] >= Math.abs(cost))) return false
    user[currency] -= Math.abs(cost)
    user.owned.push(key)
  }
  user[field] = id
  return true
}
