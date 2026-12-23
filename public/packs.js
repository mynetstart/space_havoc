// Top-up packs. Prices are in Malaysian ringgit and are only shown for now,
// because buying is not connected to a payment provider yet.
export const packs = [
  { coins: 5000, price: 4.9 },
  { coins: 12000, price: 9.9 },
  { coins: 30000, price: 19.9, best: true },
  { gems: 100, price: 4.9 },
  { gems: 250, price: 9.9 },
  { gems: 600, price: 19.9, best: true },
]
export const ringgit = (price) => 'RM ' + price.toFixed(2)
// Players may type a code with spaces, dashes or small letters.
export const cleanCode = (value) =>
  String(value)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
export const isCode = (code) => /^[A-Z0-9]{12}$/.test(code)
