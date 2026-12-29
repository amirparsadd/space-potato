import test from 'node:test'
import assert from 'node:assert/strict'
import { chapters, storyAt, finale } from '../src/story.js'

test('each chapter unlocks at its target and counts down to the next', () => {
  assert.equal(storyAt(0).remaining,1)
  for (const [i,[target]] of chapters.entries()) {
    assert.equal(storyAt(target).index,i)
    if (!i) continue
    const before = storyAt(target-1)
    assert.equal(before.index,i-1)
    assert.equal(before.remaining,1)
    assert.equal(before.next,target)
  }
  assert.equal(finale,10000)
  assert.equal(storyAt(10001).next,12500)
  assert.equal(chapters.at(-1)[0],10e9)
})
