import test from 'node:test'
import assert from 'node:assert/strict'
import { side, columns, shelf, stand } from '../public/layout.js'

const screens = [
  [0, 0],
  [139, 139],
  [52, 52],
  [139, 40],
  [220, 220],
]
test('columns fill the screen without touching', () => {
  for (const [left, right] of screens) {
    Object.assign(side, { left, right })
    const list = columns(4, 60, 1221, 19)
    assert.equal(list[0].x, 60 - left)
    assert.ok(Math.abs(list[3].x + list[3].w - 1221 - right) < 1e-6)
    for (let i = 1; i < 4; i++)
      assert.ok(Math.abs(list[i].x - list[i - 1].x - list[i - 1].w - 19) < 1e-6)
  }
})
test('the shop stand stays clear of the shelves and the edge', () => {
  for (const [left, right] of screens) {
    Object.assign(side, { left, right })
    const { x, left: from, width } = stand()
    assert.ok(Math.abs(from + width / 2 - x) < 1e-6)
    assert.ok(from >= 40 - left)
    assert.ok(shelf(0)[0] - from - width > 40)
    const [last, , w] = shelf(5)
    assert.ok(last + w <= 1228 + right + 1e-6 && w >= 210)
  }
})
