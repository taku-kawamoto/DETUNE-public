import test from 'node:test'
import assert from 'node:assert/strict'
import { seed, change, display, analyze } from './core.mjs'
test('topic tags and intent evidence never enroll a profile', () => {
  const s = seed()
  change(s, 'seller', {
    op: 'post',
    text: '静かな #夜勤経験 #簿記',
    kind: '投稿',
  })
  assert.deepEqual(s.posts[0].tags, ['#夜勤経験', '#簿記'])
  assert.equal(analyze(s.posts[0].text).evidence, '静か')
  assert.doesNotMatch(JSON.stringify(display(s, 'ports')), /Mina|静か|簿記/)
  assert.throws(() => change(s, 'seller', { op: 'ports', ports: ['unknown'] }))
})
test('multiple explicit memberships, preview only while visible, withdrawal', () => {
  const s = seed(),
    p = s.posts[0],
    op = (b) => change(s, 'seller', b)
  const profiles = () =>
    display(s, 'ports')
      .groups.flatMap((g) => g.members)
      .filter((m) => m.name === s.name)
  op({ op: 'ports', ports: ['夜勤経験', '経理・簿記'] })
  assert.equal(profiles().length, 2)
  op({ op: 'share', id: p.id })
  op({
    op: 'offer',
    postId: p.id,
    preview: 'sample',
    fields: { text: 'redacted' },
    price: 100,
    consent: true,
  })
  assert.deepEqual(profiles()[0], { name: 'Mina', preview: 'sample' })
  op({ op: 'edit', id: p.id, text: 'new', intent: 'new' })
  assert.equal(profiles()[0].preview, null)
  assert.equal(display(s, 'buyer').offer, null)
  op({ op: 'ports', ports: [] })
  assert.deepEqual(profiles(), [])
})
