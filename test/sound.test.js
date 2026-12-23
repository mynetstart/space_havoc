import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { effect, effectNames, effectRate } from '../public/effects.js'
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
import { kinds } from '../public/game.js'

const top = (data) => data.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
test('every effect is clean: audible, never clipped, and silent at the end', () => {
  for (const name of effectNames) {
    const [data] = effect(name)
    assert.ok(data.every(Number.isFinite), name)
    assert.ok(top(data) > 0.1 && top(data) <= 0.85, name)
    assert.ok(Math.abs(data.at(-1)) < 0.001, name)
    assert.ok(data.length < effectRate * 4, name)
  }
})
test('the game only asks for sounds that exist', () => {
  const app = ['app', 'social', 'top-up']
    .map((f) => readFileSync(new URL(`../public/${f}.js`, import.meta.url)))
    .join('')
  const used = [
    ...app.matchAll(/\b(?:play|hear|there)\(\s*(?:[^'()]*\? )?'(\w+)'/g),
  ].map((m) => m[1])
  assert.ok(used.length > 25)
  // Match events play the sound with their own name.
  const events = ['catch', 'dash', 'spark', 'stun', 'block', 'clash', 'dodge']
  for (const name of [...used, ...events, ...kinds])
    assert.ok(effectNames.includes(name), name)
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
