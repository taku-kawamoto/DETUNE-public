import { requestView, requestChange } from './requests.mjs'
import { act, view } from './market.mjs'
const choices = ['夜勤経験', '経理・簿記', '地域の工芸']
const tags = (text) => [...new Set(text.match(/#[\p{L}\p{N}_]+/gu) || [])]
const rules = [
  [/静か|静音|音が|quiet/i, '静かな環境がほしい'],
  [/時間|待ち|早く|faster/i, '待ち時間を減らしたい'],
  [/価格|高い|安く|price/i, '費用を抑えたい'],
  [/軽い|軽く|持ち運|lightweight/i, '持ち運びを楽にしたい'],
]
export function analyze(text) {
  for (const [pattern, intent] of rules) {
    const match = text.match(pattern)
    if (match) return { evidence: match[0], intent }
  }
  return {
    evidence: text.slice(0, 12),
    intent: '要確認・意図を入力してください',
  }
}
function clean(v, max = 500) {
  if (typeof v !== 'string' || !v.trim() || v.length > max)
    throw Error('入力内容を確認してください')
  return v.trim()
}
function post(text, kind, parent = null) {
  return {
    type: 'free',
    tags: tags(text),
    id: crypto.randomUUID(),
    kind,
    text,
    parent,
    shared: false,
    ...analyze(text),
  }
}
export function seed() {
  return {
    ports: [],
    name: 'Mina',
    bio: '街歩きと、小さな喫茶店。',
    posts: [
      post('カフェで作業するとき、静かな席を予約できたらいいな。', '体験'),
      post(
        '折りたたみ傘を試した。もう少し軽いと毎日持っていけそう。',
        'レビュー',
      ),
    ],
  }
}
export function display(s, role) {
  if (role === 'ports') {
    const offer = view(s, 'buyer').offer
    const profiles = [
      { name: 'Aoi', ports: ['地域の工芸'] },
      { name: 'Ren', ports: ['夜勤経験'] },
      { name: s.name, ports: s.ports },
    ]
    return {
      groups: choices
        .map((title) => ({
          title,
          members: profiles
            .filter((p) => p.ports.includes(title))
            .map((p) => ({
              name: p.name,
              preview:
                p === profiles.at(-1) && offer && offer.status !== 'sold'
                  ? offer.preview
                  : null,
            })),
        }))
        .filter((g) => g.members.length),
    }
  }
  if (role === 'timeline')
    return {
      posts: s.posts
        .filter((p) => p.shared)
        .map(({ id, text, kind, parent }) => ({
          type: 'free',
          tags: tags(text),
          id,
          text,
          kind,
          parent: s.posts.some((p) => p.id === parent && p.shared)
            ? parent
            : null,
          name: s.name,
        })),
    }
  if (role === 'buyer') return view(s, role)
  if (role !== 'seller') throw Error('権限がありません')
  return {
    choices,
    request: requestView(s),
    ports: s.ports,
    name: s.name,
    bio: s.bio,
    posts: s.posts,
    ...view(s, role),
  }
}
export function change(s, role, b) {
  if (role === 'seller') {
    if (['ask', 'decline', 'reward'].includes(b.op)) return requestChange(s, b)
    if (b.op === 'ports') {
      if (!Array.isArray(b.ports) || !b.ports.every((x) => choices.includes(x)))
        throw Error('無効な Port')
      s.ports = [...new Set(b.ports)]
      return
    }
    if (b.op === 'profile') {
      const name = clean(b.name, 30),
        bio = clean(b.bio, 100)
      Object.assign(s, { name, bio })
      return
    }
    const p = s.posts.find((x) => x.id === b.id)
    if (b.op === 'post') {
      if (!['投稿', '体験', 'レビュー'].includes(b.kind))
        throw Error('種類を選択してください')
      if (b.id && (!p || p.parent)) throw Error('返信先が無効です')
      s.posts.unshift(post(clean(b.text), p ? '返信' : b.kind, p?.id))
      return
    }
    if (p && ['edit', 'share', 'hide'].includes(b.op)) {
      if (b.op === 'share') {
        p.shared = true
        return
      }
      const text = b.op === 'edit' ? clean(b.text) : p.text
      const intent = b.op === 'edit' ? clean(b.intent, 100) : p.intent
      if (s.offer?.postId === p.id && s.offer.status !== 'revoked')
        act(s, role, { op: 'revoke', revision: s.offer.revision })
      Object.assign(p, {
        tags: tags(text),
        text,
        intent,
        shared: false,
        evidence: analyze(text).evidence,
      })
      return
    }
  }
  if (!['buyer', 'seller'].includes(role)) throw Error('閲覧専用です')
  act(s, role, b)
}

// One disposable practice space per authenticated session. Never replace the feed.
export function runDemo(root, body) {
  const { role, practice, op } = body
  if (op === 'startCase') {
    if (role !== 'seller' || !['1', '2', '3'].includes(body.id))
      throw Error('無効なケースです')
    const data = seed()
    if (body.id === '3') {
      data.name = 'Yui'
      data.ports = ['地域の工芸']
      const book = post('架空の工芸書を交換したいです。', '投稿')
      book.shared = true
      data.posts = [book]
      act(data, 'seller', {
        op: 'offer',
        postId: book.id,
        consent: true,
        preview: '工芸書を交換します',
        fields: {},
        exchange: {
          give: '架空本「手しごと」1冊',
          receive: '架空本「色の図鑑」1冊',
        },
      })
    }
    root.practice = { id: crypto.randomUUID(), data }
    return { practice: root.practice.id }
  }
  if (practice !== undefined && (!practice || practice !== root.practice?.id))
    throw Error('練習を開き直してください')
  const state = practice ? root.practice.data : root
  if (op) change(state, role, body)
  return display(state, role)
}
