import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, view } from './market.mjs'

function fixture() {
  const state = {
    posts: [
      {
        id: 'abc',
        kind: 'review',
        shared: true,
        text: 'raw post',
        intent: 'raw intent',
        evidence: 'hidden',
      },
      { id: 'def', kind: 'reply', shared: false, text: 'draft' },
    ],
  }
  const offer = {
    op: 'offer',
    postId: 'abc',
    preview: 'free sample',
    fields: { text: 'edited', intent: 'summary' },
    price: 90,
    consent: true,
  }
  const seller = (body) => act(state, 'seller', body)
  const buyer = (body) => act(state, 'buyer', body)
  const deny = (action, body) => {
    const before = structuredClone(state)
    assert.throws(() => action(body))
    assert.deepEqual(state, before)
  }
  return { state, offer, seller, buyer, deny }
}

test('timeline alone grants no commercial access, private drafts cannot be sold', () => {
  const { state, offer, seller, buyer, deny } = fixture()
  assert.deepEqual(view(state, 'buyer'), { balance: 1000, offer: null })
  deny(buyer, offer)
  for (const consent of [false, undefined, 'true', 1])
    deny(seller, { ...offer, consent })
  deny(seller, { ...offer, postId: 'def', fields: { text: 'draft' } })
  for (const fields of [
    {},
    { text: ' ' },
    { intent: {} },
    { evidence: 'hidden' },
    { kind: 12 },
    { constructor: 'x' },
  ])
    deny(seller, { ...offer, fields })
  for (const price of [0, -2, NaN, 1.2, '8', 1001])
    deny(seller, { ...offer, price })
  seller(offer)
  deny(seller, offer)
  assert.deepEqual(view(state, 'buyer'), {
    balance: 1000,
    offer: {
      revision: 1,
      status: 'offered',
      preview: 'free sample',
      keys: ['text', 'intent'],
      fields: {},
      price: 90,
    },
  })
  offer.fields.text = 'changed'
  view(state, 'buyer').offer.fields.text = 'changed'
  assert.equal(state.offer.fields.text, 'edited')
})

test('counter may only narrow scope, requires exact seller approval and settles once', () => {
  const { state, offer, seller, buyer, deny } = fixture()
  seller(offer)
  const counter = { op: 'counter', revision: 1, price: 60, keys: ['intent'] }
  deny(seller, counter)
  for (const keys of [[], ['kind'], ['intent', 'intent'], ['text', 'evidence']])
    deny(buyer, { ...counter, keys })
  buyer({ ...counter, preview: 'injected' })
  assert.deepEqual(view(state, 'buyer').offer, {
    revision: 2,
    status: 'countered',
    preview: 'free sample',
    keys: ['intent'],
    fields: {},
    price: 60,
    previous: { price: 90, keys: ['text', 'intent'] },
  })
  deny(buyer, counter)
  deny(buyer, { ...counter, revision: 2, keys: ['text'], price: 40 })
  deny(seller, { op: 'approve', revision: 1 })
  const approve = { op: 'approve', revision: 2 }
  const buy = { op: 'buy', revision: 2 }
  deny(buyer, approve)
  deny(buyer, buy)
  seller(approve)
  assert.deepEqual(view(state, 'buyer').offer.fields, {})
  assert.deepEqual(view(state, 'seller').offer.fields, { intent: 'summary' })
  state.offer.preview = 'tampered'
  deny(buyer, buy)
  state.offer.preview = offer.preview
  deny(seller, buy)
  deny(buyer, { ...counter, revision: 2, price: 5 })
  deny(buyer, { ...buy, revision: 1 })
  state.offer.price = 80
  deny(buyer, buy)
  state.offer.price = 60
  state.offer.fields.intent = 'tampered'
  deny(buyer, buy)
  state.offer.fields.intent = 'summary'
  buyer(buy)
  deny(buyer, buy)
  assert.equal(view(state, 'seller').balance, 60)
  assert.equal(view(state, 'buyer').balance, 940)
  assert.equal(view(state, 'buyer').offer.status, 'sold')
  assert.deepEqual(view(state, 'buyer').offer.fields, { intent: 'summary' })
  seller({ op: 'revoke', revision: 2 })
  assert.equal(view(state, 'buyer').offer, null)
  assert.equal(view(state, 'seller').balance, 60)
  seller({ ...offer, price: 950 })
  seller({ ...approve, revision: 3 })
  deny(buyer, { ...buy, revision: 3 })
})

test('revocation hides the payload, invalidates sales and cannot revive a stale approval', () => {
  const { state, offer, seller, buyer, deny } = fixture()
  seller(offer)
  seller({ op: 'approve', revision: 1 })
  const revoke = { op: 'revoke', revision: 1 }
  deny(buyer, revoke)
  state.posts[0].shared = false
  assert.equal(view(state, 'buyer').offer, null)
  deny(buyer, { op: 'buy', revision: 1 })
  seller(revoke)
  state.posts[0].shared = true
  assert.equal(view(state, 'buyer').offer, null)
  deny(buyer, { op: 'buy', revision: 1 })
  seller(offer)
  assert.equal(state.offer.revision, 2)
  deny(seller, revoke)
  deny(buyer, { op: 'buy', revision: 1 })
  deny(buyer, { op: 'buy', revision: 2 })
})

test('seller supplies a bounded preview independent of paid fields; revocation removes both', () => {
  const { state, offer, seller, deny } = fixture()
  for (const preview of [null, undefined, '', ' ', {}, 'a'.repeat(141)])
    deny(seller, { ...offer, preview })
  const preview = 'あ'.repeat(140)
  seller({ ...offer, preview })
  assert.equal(view(state, 'buyer').offer.preview, preview)
  assert.deepEqual(view(state, 'buyer').offer.fields, {})
  assert.deepEqual(view(state, 'seller').offer.fields, offer.fields)
  seller({ op: 'revoke', revision: 1 })
  assert.equal(view(state, 'buyer').offer, null)
  assert.deepEqual(view(state, 'seller').offer, {
    postId: 'abc',
    revision: 1,
    status: 'revoked',
    fields: {},
    price: 0,
  })
})

test('book swap binds both descriptions and revision, no price or credits', () => {
  const { state, offer, seller, buyer, deny } = fixture()
  const exchange = { give: '架空本「海」1冊', receive: '架空本「空」1冊' }
  deny(seller, { ...offer, exchange })
  delete offer.price
  deny(seller, { ...offer, exchange: { ...exchange, receive: ' ' } })
  seller({ ...offer, exchange, fields: {} })
  const counter = {
    op: 'counter',
    keys: [],
    revision: 1,
    exchange: { ...exchange, receive: '架空本「森」1冊' },
  }
  deny(buyer, { ...counter, exchange: { ...exchange, give: 'changed' } })
  buyer(counter)
  assert.equal('price' in view(state, 'buyer').offer, false)
  deny(seller, { op: 'approve', revision: 1 })
  deny(buyer, { op: 'buy', revision: 2 })
  seller({ op: 'approve', revision: 2 })
  deny(buyer, { op: 'buy', revision: 1 })
  state.offer.exchange.receive = 'changed'
  deny(buyer, { op: 'buy', revision: 2 })
  state.offer.exchange.receive = counter.exchange.receive
  buyer({ op: 'buy', revision: 2 })
  assert.equal(state.offer.buyerApproval, state.offer.approval)
  assert.equal(view(state, 'buyer').balance, 1000)
  assert.equal(view(state, 'seller').balance, 0)
  deny(buyer, { op: 'buy', revision: 2 })
})

test('A second counter exposes only the last visible terms without removed content', () => {
  const { state, offer, seller, buyer } = fixture()
  seller(offer)
  buyer({ op: 'counter', revision: 1, keys: ['text'], price: 75 })
  buyer({ op: 'counter', revision: 2, keys: ['text'], price: 66 })
  const shown = view(state, 'buyer').offer
  assert.deepEqual(shown.previous, { price: 75, keys: ['text'] })
  assert.doesNotMatch(
    JSON.stringify(shown),
    /raw post|raw intent|summary|edited|evidence/,
  )
  seller({ op: 'revoke', revision: 3 })
  assert.equal(view(state, 'buyer').offer, null)
})
