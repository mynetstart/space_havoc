import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { clips, file } from '../public/clips.js'
import { patterns } from '../public/buzz.js'
import {
  tune,
  menuTune,
  leadTunes,
  menuHarmony,
  battleHarmony,
  battleLoop,
  musicRate,
} from '../public/tunes.js'
import { notes, hz } from '../public/synth.js'
import { kinds, names } from '../public/game.js'

const at = (path) => new URL('../public/' + path, import.meta.url)
const top = (data) => data.reduce((max, v) => Math.max(max, Math.abs(v)), 0)

test('the list of recordings belongs to the file that is served', () => {
  const data = readFileSync(at(file.slice(1)))
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 10)
  assert.equal(file, `/sounds/${hash}.mp3`)
  assert.ok(data.length < 900000)
  assert.equal(readdirSync(at('sounds')).filter((f) => /mp3/.test(f)).length, 1)
  assert.ok(existsSync(at('sounds/credits.txt')))
})
test('recordings follow each other without overlap', () => {
  let end = 0.05
  for (const [name, takes] of Object.entries(clips))
    for (const [start, length] of takes) {
      assert.ok(start >= end && length > 0.1 && length < 3.5, name)
      end = start + length
    }
})
test('sounds that repeat in a match have several recordings', () => {
  for (const name of ['throw', 'catch', 'spark', 'slice'])
    assert.ok(clips[name].length >= 4, name)
  for (const name of ['dash', 'clash', 'block', 'stun', 'impact', 'tap'])
    assert.ok(clips[name].length >= 3, name)
})
test('the game only asks for sounds that exist', () => {
  const app = ['app', 'social', 'top-up']
    .map((f) => readFileSync(at(f + '.js')))
    .join('')
  const used = [
    ...app.matchAll(
      /\b(?:play|hear|there|feel)\(\s*(?:[^'()]*\? )?'(\w+)'(?: : '(\w+)')?/g,
    ),
  ]
    .flatMap((m) => [m[1], m[2]])
    .filter((name) => name && !['yelp', 'emote'].includes(name))
  assert.ok(used.length > 25)
  // Match events play the sound with their own name, and aliens have voices.
  const events = ['catch', 'dash', 'spark', 'stun', 'block', 'clash', 'dodge']
  const cast = names.flatMap((_, i) => ['yelp' + i, 'emote' + i])
  for (const name of [...used, ...events, ...kinds, ...cast])
    assert.ok(clips[name], name)
})
test('vibration is short and belongs to a sound', () => {
  for (const [name, pattern] of Object.entries(patterns)) {
    assert.ok(clips[name], name)
    assert.equal(pattern.length % 2, 1, name)
    const on = pattern.filter((_, i) => i % 2 === 0)
    assert.ok(Math.min(...on) >= 10 && Math.max(...on) <= 320, name)
  }
  // Things that happen every second must stay light.
  for (const name of ['throw', 'catch', 'dash', 'spark', 'tap'])
    assert.ok(patterns[name].length === 1 && patterns[name][0] < 30, name)
})
test('the parts of a battle have the same length and loop without a click', () => {
  for (const name of ['band', 'rush', 'lead0', 'lead2']) {
    const [data] = tune(name)
    assert.equal(data.length, Math.round(battleLoop * musicRate), name)
    assert.ok(data.every(Number.isFinite) && top(data) < 0.93, name)
    assert.ok(Math.abs(data[0] - data.at(-1)) < 0.05, name)
  }
})
test('melodies fill their bars and fit the chords below them', () => {
  const step = (f) => ((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12
  for (const [melody, harmony] of [
    [menuTune, menuHarmony],
    ...leadTunes.map((melody) => [melody, battleHarmony]),
  ])
    melody.forEach((line, bar) => {
      const list = notes(line)
      assert.equal(list.total, 16, line)
      const chord = harmony[bar].map((n) => step(hz(n)))
      for (const n of list)
        if (n.len > 3 && !chord.includes(step(n.f)))
          assert.ok(!chord.includes((step(n.f) + 11) % 12), `${line} clashes`)
    })
})
