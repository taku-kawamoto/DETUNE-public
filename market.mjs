// One seller and one buyer per sandbox. The server supplies the role.
import { createHash } from 'node:crypto'

const allowed = ['text', 'intent', 'kind']
const credits = 1000

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function terms(offer) {
  return createHash('sha256')
    .update(
      JSON.stringify([
        offer.postId,
        offer.revision,
        offer.price,
        offer.exchange,
        offer.preview,
        offer.fields,
      ]),
    )
    .digest('hex')
}

function live(state, offer) {
  return (
    offer &&
    offer.status !== 'revoked' &&
    state.posts.some((post) => post.id === offer.postId && post.shared === true)
  )
}

function validatePrice(price) {
  check(
    Number.isInteger(price) && price >= 1 && price <= credits,
    '価格には1〜1000の整数を入力してください',
  )
}

function consideration(body, current) {
  if (current)
    check(
      !!current.exchange === (body.exchange !== undefined),
      '取引方法は変更できません',
    )
  if (body.exchange === undefined) {
    validatePrice(body.price)
    return { price: body.price }
  }
  check(body.price === undefined, '交換には価格を指定できません')
  const { give, receive } = body.exchange ?? {}
  check(
    [give, receive].every(
      (v) => typeof v === 'string' && v.trim() && v.length <= 140,
    ),
    '双方の提供内容を各140文字以内で入力してください',
  )
  check(
    !current || current.exchange.give === give.trim(),
    '出品者の提供内容は変更できません',
  )
  return { exchange: { give: give.trim(), receive: receive.trim() } }
}

function select(keys, values, optional = false) {
  check(
    Array.isArray(keys) &&
      (optional || keys.length > 0) &&
      keys.length <= allowed.length &&
      new Set(keys).size === keys.length,
    '項目を重複なく1つ以上選んでください',
  )
  const fields = {}
  for (const key of keys) {
    check(
      allowed.includes(key) && Object.hasOwn(values, key),
      '対象外の項目です',
    )
    const value = values[key]
    check(
      typeof value === 'string' && value.trim() && value.length <= 2000,
      '各項目は1〜2000文字で入力してください',
    )
    fields[key] = value
  }
  return fields
}

export function act(state, role, body) {
  const { op, price } = body
  const current = state.offer
  if (op === 'offer') {
    check(
      role === 'seller' && body.consent === true,
      '販売者による商品化への同意が必要です',
    )
    check(
      !current || ['revoked', 'sold'].includes(current.status),
      '先に現在の出品を取り消してください',
    )
    const post = state.posts.find((p) => p.id === body.postId)
    check(post && post.shared === true, '共有済みの投稿を選んでください')
    const payment = consideration(body)
    check(
      typeof body.preview === 'string' &&
        body.preview.trim() &&
        body.preview.length <= 140,
      '無料プレビューを1〜140文字で入力してください',
    )
    check(
      body.fields &&
        typeof body.fields === 'object' &&
        !Array.isArray(body.fields),
      '出品する項目を選んでください',
    )
    const fields = select(
      Object.keys(body.fields),
      body.fields,
      !!payment.exchange,
    )
    check(
      Object.keys(fields).every(
        (k) => typeof post[k] === 'string' && post[k].trim(),
      ),
      '元の投稿に該当する項目がありません',
    )
    state.offer = {
      postId: post.id,
      revision: (current?.revision ?? 0) + 1,
      fields,
      ...payment,
      preview: body.preview,
      status: 'offered',
    }
    return
  }

  check(
    current && current.revision === body.revision,
    '取引条件が更新されました。再読み込みしてください',
  )
  const { postId, revision, status } = current
  if (op === 'revoke') {
    check(role === 'seller' && status !== 'revoked', 'この出品は取り消せません')
    state.offer = { postId, revision, status: 'revoked', fields: {}, price: 0 }
    return
  }
  check(live(state, current), 'この出品は利用できません')
  switch (op) {
    case 'counter': {
      check(
        role === 'buyer' && ['offered', 'countered'].includes(status),
        'この出品には対案を出せません',
      )
      const payment = consideration(body, current)
      const fields = select(body.keys, current.fields, !!payment.exchange)
      if (
        payment.exchange?.receive === current.exchange?.receive &&
        price === current.price &&
        body.keys.length === Object.keys(current.fields).length
      ) {
        const message = current.exchange
          ? '現在と同じ交換条件です。提供するものを書き換えてください。例「架空本『森』1冊」'
          : '現在と同じ条件です。価格を変えるか、納品項目を減らしてください。'
        throw Object.assign(new Error(message), { reason: 'unchanged-counter' })
      }
      state.offer = {
        postId,
        revision: revision + 1,
        // Only terms already visible in the preview. No content or owner evidence.
        previous: {
          keys: allowed.filter((k) => Object.hasOwn(current.fields, k)),
          ...(current.exchange
            ? { receive: current.exchange.receive }
            : { price: current.price }),
        },
        fields,
        ...payment,
        preview: current.preview,
        status: 'countered',
      }
      return
    }
    case 'approve':
      check(
        role === 'seller' && ['offered', 'countered'].includes(status),
        'この条件を承認できません',
      )
      state.offer = { ...current, approval: terms(current), status: 'approved' }
      return
    case 'buy': {
      check(
        role === 'buyer' &&
          status === 'approved' &&
          current.approval === terms(current),
        '購入には現在の条件に対する販売者の承認が必要です',
      )
      if (current.exchange) {
        state.offer = {
          ...current,
          status: 'sold',
          buyerApproval: terms(current),
        }
        return
      }
      const spent = state.spent ?? 0
      check(spent + current.price <= credits, 'テスト用の残高が不足しています')
      state.spent = spent + current.price
      state.offer = { ...current, status: 'sold' }
      return
    }
    default:
      throw new Error('取引操作が無効です')
  }
}

export function view(state, role) {
  check(['seller', 'buyer'].includes(role), '権限がありません')
  const seller = role === 'seller'
  const spent = state.spent ?? 0
  const result = { balance: seller ? spent : credits - spent, offer: null }
  if (seller ? state.offer : live(state, state.offer)) {
    const { revision, status, fields, price, postId } = state.offer
    const selected = allowed.filter((k) => Object.hasOwn(fields, k))
    result.offer = { revision, status, fields: {}, price }
    if (status !== 'revoked') {
      if (state.offer.exchange) {
        delete result.offer.price
        result.offer.exchange = { ...state.offer.exchange }
      }
      if (state.offer.previous)
        result.offer.previous = structuredClone(state.offer.previous)
      result.offer.preview = state.offer.preview
      result.offer.keys = selected
      if (seller || status === 'sold')
        result.offer.fields = select(selected, fields, !!state.offer.exchange)
    }
    if (seller) result.offer.postId = postId
  }
  return result
}
