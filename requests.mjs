import { act, view } from './market.mjs'

// A fixed exercise, isolated from the owner's posts and ordinary offer ledger.
const prompt = '土曜の朝、駅から歩いて行ける静かなカフェを教えてください。'
const fixtures = [
  [
    'ナギ',
    '駅の東側、朝8時から。読書用の一人席があります。',
    '架空店「月のしおり」。東口から徒歩3分。朝8時台の奥の読書席がおすすめです。',
    20,
  ],
  [
    'ソラ',
    '西側の公園沿い。朝9時から中庭に面した席が使えます。',
    '架空店「雲の庭」。西口から徒歩5分。朝9時の開店直後は中庭側の席が静かです。',
    30,
  ],
]

function check(ok) {
  if (!ok) throw Error('依頼と回答の条件を確認してください')
}
function answer(requestId, [name, preview, text, price]) {
  const id = crypto.randomUUID()
  const data = { posts: [{ id: requestId + '/' + id, shared: true, text }] }
  // Fixtures act as consenting simulated responders, never as the requester.
  act(data, 'seller', {
    op: 'offer',
    postId: data.posts[0].id,
    preview,
    fields: { text },
    price,
    consent: true,
  })
  act(data, 'seller', { op: 'approve', revision: data.offer.revision })
  return { id, name, data }
}
// Localize only the fictional answer already released to the requester.
const directions = {
  '架空店「月のしおり」。東口から徒歩3分。朝8時台の奥の読書席がおすすめです。':
    'Moon Bookmark (fictional). Walk three minutes from the east exit. Try the reading nook in the back between 8 and 9 am.',
  '架空店「雲の庭」。西口から徒歩5分。朝9時の開店直後は中庭側の席が静かです。':
    'Cloud Garden (fictional). Walk five minutes from the west exit. The courtyard is quiet just after opening at 9 am.',
}
export function requestView(s) {
  const q = s.request
  const base = { prompt, balance: 1000 - (s.requestSpent ?? 0) }
  if (!q) return base
  const visible = q.answers.filter(
    (a) => q.status === 'open' || q.selected === a.id,
  )
  return {
    ...base,
    id: q.id,
    status: q.status,
    answers: visible.map(({ id, name, data }) => {
      const { offer } = view(data, 'buyer')
      return {
        id,
        name,
        preview: offer.preview,
        price: offer.price,
        revision: offer.revision,
        text: offer.fields.text,
        ...(offer.fields.text ? { textEn: directions[offer.fields.text] } : {}),
      }
    }),
  }
}
export function requestChange(s, b) {
  const q = s.request
  if (b.op === 'ask') {
    check(q?.status !== 'open' && b.consent === true)
    const id = crypto.randomUUID()
    s.request = {
      id,
      status: 'open',
      answers: fixtures.map((x) => answer(id, x)),
    }
    return
  }
  check(q?.status === 'open' && q.id === b.requestId)
  if (b.op === 'decline') {
    s.request = { id: q.id, status: 'closed', answers: [] }
    return
  }
  const chosen = q.answers.find((a) => a.id === b.answerId)
  check(b.op === 'reward' && chosen && b.consent === true)
  const { data, id } = chosen
  check(data.offer.postId === q.id + '/' + id && b.price === data.offer.price)
  check(!Object.hasOwn(b, 'recipient') && !Object.hasOwn(b, 'payee'))
  const purchase = { ...data, spent: s.requestSpent ?? 0 }
  act(purchase, 'buyer', { op: 'buy', revision: b.revision })
  s.requestSpent = purchase.spent
  s.requestCredits ??= {}
  s.requestCredits[id] = purchase.offer.price
  s.request = {
    id: q.id,
    status: 'paid',
    selected: id,
    answers: [{ ...chosen, data: purchase }],
  }
}
