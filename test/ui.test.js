import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { tr, setLanguage, language } from '../public/ui-copy.js'

test('language changes are live and the interface falls back to English', () => {
  setLanguage('ms')
  assert.equal(language, 'ms')
  assert.equal(tr('QUICK PLAY'), 'MAIN PANTAS')
  assert.equal(tr('Room full'), 'Bilik penuh')
  assert.equal(tr('You already used this code'), 'Anda sudah tebus kod ini')
  assert.equal(tr('Solar Flare Remix'), 'Solar Flare Remix')
  assert.equal(tr('unknown'), 'unknown')
  setLanguage('en')
  assert.equal(tr('QUICK PLAY'), 'QUICK PLAY')
  assert.equal(tr('Room full'), 'Room full')
})

test('only the surrounding phrase changes when a player or item has a translated name', () => {
  setLanguage('ms')
  assert.equal(tr('{name} invited you', { name: 'Shop' }), 'Shop jemput anda')
  assert.equal(tr('Buy {item}?', { item: 'Royal Remix' }), 'Beli Royal Remix?')
  assert.equal(tr('ROUND {n} WINNER', { n: 4 }), 'PEMENANG PUSINGAN 4')
  assert.equal(tr('{n} left', { n: 0 }), 'Tinggal 0')
  setLanguage('en')
  assert.equal(tr('Match starts in {n}', { n: 5 }), 'Starting in 5s')
})

test('every phrase on screen has a Malay version', () => {
  const folder = new URL('../public/', import.meta.url)
  const phrases = new Set()
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.js')))
    for (const [, phrase] of readFileSync(
      new URL(file, folder),
      'utf8',
    ).matchAll(/\btr\(\s*'([^']+)'/g))
      phrases.add(phrase)
  assert.ok(phrases.size > 100)
  setLanguage('ms')
  const same = [...phrases].filter((phrase) => tr(phrase) === phrase)
  setLanguage('en')
  // The word is the same in both languages.
  assert.deepEqual(same.sort(), ['MENU', 'Menu'])
})
