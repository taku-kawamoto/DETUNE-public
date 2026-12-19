import test from 'node:test'
import assert from 'node:assert/strict'
import { seed, change, display } from './core.mjs'
const ask = { op: 'ask', consent: true }
function choose(s, index = 1) {
  const { id, answers } = display(s, 'seller').request
  const a = answers[index]
  return {
    op: 'reward',
    requestId: id,
    answerId: a.id,
    consent: true,
    revision: a.revision,
    price: a.price,
  }
}
test('requests require opt-in; free previews, decline and closed requests leak no details', () => {
  const s = seed()
  assert.throws(() => change(s, 'seller', { ...ask, consent: false }))
  change(s, 'seller', ask)
  const b = choose(s)
  assert.doesNotMatch(
    JSON.stringify(display(s, 'seller').request),
    /月のしおり|雲の庭/,
  )
  for (const role of ['buyer', 'timeline', 'ports']) {
    assert.throws(() => change(s, role, b))
    assert.ok(!display(s, role).request)
  }
  change(s, 'seller', { op: 'decline', requestId: b.requestId })
  assert.throws(() => change(s, 'seller', b))
  assert.equal(display(s, 'seller').request.balance, 1000)
  assert.deepEqual(display(s, 'seller').request.answers, [])
})
test('only selected recipient credited once, exact consent and session required', () => {
  const s = seed(),
    other = seed()
  for (const x of [s, other]) change(x, 'seller', ask)
  const b = choose(s),
    first = choose(s, 0)
  for (const patch of [
    { consent: false },
    { revision: 2 },
    { price: 1 },
    { recipient: first.answerId },
    { answerId: choose(other).answerId },
  ]) {
    assert.throws(() => change(s, 'seller', { ...b, ...patch }))
  }
  assert.throws(() => change(other, 'seller', b))
  assert.equal(s.requestSpent, undefined)
  change(s, 'seller', b)
  assert.deepEqual(s.requestCredits, { [b.answerId]: 30 })
  assert.equal(display(s, 'seller').request.balance, 970)
  assert.equal(display(s, 'seller').balance, 0)
  assert.equal(display(s, 'buyer').balance, 1000)
  const result = JSON.stringify(display(s, 'seller').request)
  assert.match(result, /雲の庭/)
  assert.doesNotMatch(result, /月のしおり|ナギ/)
  for (const item of [b, first]) assert.throws(() => change(s, 'seller', item))
  assert.equal(s.requestSpent, 30)
})
