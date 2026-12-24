// Names and characters for the bots that fill empty seats. This stays on the
// server, so the page does not carry the list.
import { names } from './public/game.js'

const list = (text) => text.split(',').map((name) => name.trim())
const people = list(`
  Aiman, Amir, Danish, Haziq, Hakim, Irfan, Faris, Luqman, Syafiq, Zul, Afiq,
  Izzat, Naim, Syahmi, Arif, Ikmal, Adam, Harith, Rayyan, Zikri, Aina, Alya,
  Nadia, Sofea, Balqis, Hana, Iman, Izzah, Farah, Mira, Qistina, Liyana, Dina,
  Puteri, Amani, Wei Jie, Mei Ling, Jun Hao, Kai, Xin Yi, Jia Hui, Zhi Wei,
  Shan, Kelvin, Jason, Vivian, Ryan, Chloe, Ivan, Marcus, Kavin, Arjun, Priya,
  Dinesh, Thivya, Ravi, Kumaran, Nisha, Suresh, Divya, Alex, Ben, Leo, Maya,
  Sam, Noah, Mia, Lucas, Emma, Diego, Kenji, Yuki, Bagas, Putri, Rizky,
  Somchai, Linh, Marco, Ella, Tom`)
const nicks = list(`
  ayamgepuk, tehtarik, milo ais, rotibakar, kucing oren, budak pening,
  lagi sikit, mokmok, sleepycat, lagking, potato, mango, bubbles, nightowl,
  chillguy, speedy, boba, pakcik, abang long, kakak, tikus, nugget, ramen,
  pixel, cendol, sambal, kerepek, onde onde, satay, no sleep, one shot,
  lone wolf, jom main, sikit je, tapau, laparnya, panda, turtle, waffle`)
const numbers = list(
  '1, 2, 3, 7, 9, 01, 03, 05, 07, 08, 10, 11, 12, 21, 23, 99',
)

const any = (from) => from[Math.floor(Math.random() * from.length)]
const joined = (name) => name.replace(' ', '')
// People do not all write their name the same way.
const styles = [
  () => any(people),
  () => any(people),
  () => any(people).toLowerCase(),
  () => joined(any(people)) + any(numbers),
  () => joined(any(people)).toLowerCase() + any(numbers),
  () => joined(any(people)) + '_' + any(numbers),
  () => 'x' + joined(any(people)),
  () => joined(any(people)).toUpperCase(),
  () => any(nicks),
  () => any(nicks),
  () => joined(any(nicks)) + any(numbers),
]

// Sofea, xSofea and sofea07 together would look odd.
const root = (name) => name.toLowerCase().replace(/^x|[^a-z]/g, '')

// One bot for every empty seat. Names follow the same rules as a player's own
// name, and nobody in the match shares a name or a character.
export function rivals(players) {
  const seats = players.filter(Boolean)
  const taken = new Set(seats.map((p) => root(p.name)))
  const free = names
    .map((_, i) => i)
    .filter((i) => !seats.some((p) => p.alien === i))
  return players.map((player) => {
    if (player) return null
    let name
    do name = any(styles)()
    while (name.length > 12 || taken.has(root(name)))
    taken.add(root(name))
    const [alien] = free.splice(Math.floor(Math.random() * free.length), 1)
    return { name, alien }
  })
}
