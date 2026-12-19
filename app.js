import translations from './en.js'
let english = false
try {
  english = localStorage.getItem('detune-language') === 'en'
} catch {}
const tr = (key) =>
  english && Object.hasOwn(translations, key) ? translations[key] : key
const revision = (n) => (english ? `v${n}` : `第${n}版`)
function updateHeader() {
  document.documentElement.lang = english ? 'en' : 'ja'
  document.querySelector('#mode').textContent = english
    ? 'TEST MARKET / Fictional data only'
    : 'TEST MARKET　/　架空データ限定'
  for (const button of document.querySelectorAll('[data-language]')) {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.language === document.documentElement.lang),
    )
  }
}
// Only patch display text and accessible labels. Keep the live form controls,
// consent, disclosure state, current scenario and original API values intact.
function translateTree(node, source) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (node.data !== source.data) node.data = source.data
    return
  }
  if (node.matches('textarea,input,select,button,label,div,nav')) {
    for (const attr of ['aria-label', 'placeholder'])
      if (source.hasAttribute(attr))
        node.setAttribute(attr, source.getAttribute(attr))
  }
  if (node.matches('textarea,[role=alert]')) return
  node.childNodes.forEach((child, i) =>
    translateTree(child, source.childNodes[i]),
  )
}
let opening
updateHeader()
for (const button of document.querySelectorAll('[data-language]')) {
  button.onclick = () => {
    if (main.inert) return
    english = button.dataset.language === 'en'
    updateHeader()
    try {
      localStorage.setItem('detune-language', document.documentElement.lang)
    } catch {}
    if (state) {
      const next = document.createElement('main')
      next.innerHTML = markup(opening)
      translateTree(main, next)
    }
    for (const alert of document.querySelectorAll('[role=alert]')) {
      if (alert.textContent && alert.dataset.message)
        alert.textContent = tr(alert.dataset.message)
    }
  }
}

import { verifyWorld } from './world-client.js'
const main = document.querySelector('main'),
  alertBox = document.querySelector('[role=alert]')
let state,
  tab = 'mine',
  timer
const labels = {
  get text() {
    return tr('本文')
  },
  intent: 'Intent',
  get kind() {
    return tr('種類')
  },
}
// Only show the time of a post observed in this tab. Never invent fixture times.
const posted = new Map()
function dock() {
  if (step) return ''
  const links = [
    ['mine', tr('無料投稿'), 'M3 10L12 3L21 10V21H15V14H9V21H3Z'],
    ['ports', 'Ports', 'M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0M16 16l6 6'],
    ['write', english ? 'Post' : '投稿', 'M12 4V20M4 12H20'],
    ['offers', tr('販売・交換'), 'M3 8H21L16 3M21 16H3L8 21'],
    [
      'profile',
      english ? 'Me' : '自分',
      'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
    ],
  ]
  const active = tab === 'buyer' ? 'offers' : tab === 'timeline' ? 'mine' : tab
  return `<nav class="dock" aria-label="${english ? 'Main navigation' : 'メインメニュー'}">${links.map(([id, label, path]) => `<button type="button" data-op="jump" data-id="${id}" ${active === id ? 'aria-current="page"' : ''}><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${path}"/></svg>${label}</button>`).join('')}</nav>`
}
const role = () =>
  ['buyer', 'timeline', 'ports'].includes(tab) ? tab : 'seller'
const esc = (x) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const btn = (op, title, style = '', id = '') =>
  `<button type="button" class="${style}" data-op="${op}" data-id="${id}">${title}</button>`
const submit = (title) => `<button class="go">${title}</button>`
const price = (n) =>
  `<label>${tr('価格（TEST）')}<input type="number" name="price" min="1" max="1000" value="${n}" required></label>`
function notice(text) {
  clearTimeout(timer)
  alertBox.dataset.message = text
  alertBox.textContent = tr(text)
  timer = setTimeout(() => (alertBox.textContent = ''), 4500)
}
async function post(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok) throw Error(data.error)
  return data
}
function welcome() {
  return `<section class="hero"><small>01　/　WORLD ID</small>
 <h1>${tr('情報の価値を、投稿ごとに交換できるSNS')}</h1><p>${tr('普通の投稿はずっと無料です。小さなフリマのように、知識・経験・回答から選んだ部分だけを別のオファーに。双方が条件に同意したときだけ交換します。')}</p>
 ${state.local ? btn('simulate', tr('模擬確認で始める　→')) : btn('verify', tr('World ID で確認する'))}</section>
 <section><h3>${state.local ? tr('本人確認はシミュレーションです') : 'World ID · ' + esc(state.mode)}</h3>${tr('確認しても投稿は共有されません。商品化には別途同意が必要です。実在の個人情報は入力しないでください。')}</section>`
}
let practice, step
function scenes() {
  return {
    cafe: [
      'mine',
      '1',
      tr('カフェの回答比較'),
      tr('2人の回答を比べ、選ばずに 0 TEST で終了できます。'),
    ],
    buyer: [
      'buyer',
      '2',
      tr('買い手の対案'),
      tr('Intent を外し、120 TEST を 90 TEST に変えてみましょう。'),
    ],
    seller: [
      'offers',
      '2',
      tr('売り手の確認'),
      tr(
        '買い手から売り手に切り替わりました。本文だけで 90 TEST という対案を確認します。',
      ),
    ],
    ports: [
      'buyer',
      '3',
      tr('Ports の物々交換'),
      tr('Yui に渡す本を「青」に書き換えて交換を提案できます。'),
    ],
  }
}
const direct = /^\/check\/(buyer|seller|ports|cafe)$/.exec(
  location.pathname,
)?.[1]
const token = direct && crypto.randomUUID()
if (direct) [tab, step] = scenes()[direct]
function checkpoint(first) {
  const [, , title, hint] = scenes()[direct]
  return `<div class="row"><b>${title}</b><a href="/">${tr('通常デモへ')}</a></div>
 <small>${tr('架空の練習専用 · 再読込で別の練習を開きます')}</small>
 ${first ? `<p class="story">${hint}</p>` : ''}
 ${direct === 'cafe' ? requestPanel() : market()}
 <p><a href="/check/${direct}">${tr('同じ場面を新しく開く')}</a></p>`
}
function guide() {
  const titles = [
    tr('カフェを依頼'),
    tr('無料投稿から販売'),
    tr('Ports で交換'),
  ]
  if (!step)
    return `<details class="cases"><summary>${tr('3つのケースを試す')}</summary>
    ${
      state.local
        ? `<p>${tr('画面を直接開く（別の練習）')}</p><div class="actions">${Object.entries(
            scenes(),
          )
            .map(([key, [, , title]]) => `<a href="/check/${key}">${title}</a>`)
            .join('')}</div>`
        : ''
    }
    <p>${tr('架空の取引を一人で体験できます。途中で役を交代し、相手の画面も操作します。')}</p>
    <div class="actions">${titles.map((t, i) => btn('case', i + 1 + ' · ' + t, i === 0 ? 'go' : '', String(i + 1))).join('')}</div></details>`
  const q = state.request
  const hint =
    step === '1'
      ? !q.status
        ? tr(
            'あなたは依頼者です。土曜の朝に読書できるカフェを、架空の2人に聞いてみましょう。',
          )
        : q.status === 'open'
          ? tr(
              '2人が回答しました。依頼者のあなたが、詳しい案内を買うか決めます。',
            )
          : ''
      : step === '2' && tab === 'mine'
        ? state.posts[0].shared
          ? tr(
              '無料の投稿を共有しました。次は「オファーを作成」で、売り手として本文と Intent を選び、販売に同意します。',
            )
          : tr(
              'あなたは売り手です。カフェでの体験を無料で共有しましょう。販売する内容は、その後で選べます。',
            )
        : step === '3' && tab === 'ports'
          ? tr(
              'あなたは買い手です。地域の工芸で Yui が出品した本を探し、自分の本との交換を提案しましょう。',
            )
          : ''
  return `<div class="row"><b>${step} / 3　${titles[step - 1]}</b>${btn('leave', tr('練習を終了'), 'link')}</div>${hint ? `<p class="story">${hint}</p>` : ''}`
}
function finish() {
  if (!step) return ''
  const done =
    step === '1'
      ? ['closed', 'paid'].includes(state.request?.status)
      : state.offer?.status === 'sold'
  if (!done) return ''
  return `<div class="intent">${step === '3' ? tr('分かりやすかった点と、手が止まったところはどこですか？') : btn('case', step === '1' ? tr('次は無料投稿から販売を試す') : tr('次は Ports で交換を試す'), 'go', String(Number(step) + 1))}</div>`
}
function requestPanel() {
  const q = state.request
  return `<details id="request" ${step === '1' ? 'open' : ''}><summary>${tr('依頼を試す · カフェ探し')}</summary>
    <p>${esc(tr(q.prompt))}</p><small>${tr('架空の回答者・店舗のみ。依頼専用残高')} ${q.balance} TEST</small>
    ${
      q.status === 'open'
        ? `<p>${tr('比較は無料です。1件だけ選ぶと、店名と道順が届きます。選ばなければ支払いはありません。')}</p>
    <form data-form="decline"><button>${tr('選ばずに終了（0 TEST）')}</button></form>
    ${q.answers
      .map(
        (a) => `<form data-form="reward" data-answer="${a.id}" class="intent">
      <h3>${esc(tr(a.name))} · ${revision(a.revision)} · ${a.price} TEST</h3>
      <p>${tr('無料の回答')}　${esc(tr(a.preview))}</p>
      <label><input type="checkbox" required name="consent"> ${tr('この条件で架空の店名と道順を購入する')}</label>
      ${submit(english ? `Pay ${esc(tr(a.name))} ${a.price} TEST` : esc(tr(a.name)) + 'に ' + a.price + ' TEST を支払う')}
    </form>`,
      )
      .join('')}
`
        : `
    ${q.status === 'paid' ? `<div class="intent"><h3>${english ? `Paid ${tr(q.answers[0].name)} ${q.answers[0].price} TEST` : `${esc(q.answers[0].name)}に ${q.answers[0].price} TEST 支払い済み`}</h3>${esc(english ? (q.answers[0].textEn ?? q.answers[0].text) : q.answers[0].text)}</div>` : q.status === 'closed' ? `<p>${tr('支払いなしで終了しました。')}</p>` : ''}
    ${step && q.status ? '' : `<form data-form="ask"><label><input type="checkbox" name="consent" required> ${tr('この例文を模擬回答者に共有する')}</label>${submit(tr('依頼して回答を見る'))}</form>`}`
    }
    </details>`
}

function compose(id = '') {
  return `<form data-form="post" data-id="${id}"><textarea aria-label="${id ? tr('返信') : tr('新規投稿')}" name="text" maxlength="500" required placeholder="${id ? tr('返信を書く') : tr('今日、気づいたことは？　#話題')}"></textarea><div class="row">${id ? '' : `<select name="kind" aria-label="${tr('種類')}"><option value="投稿">${tr('投稿')}</option><option value="体験">${tr('体験')}</option><option value="レビュー">${tr('レビュー')}</option></select>`}<small>${tr('自分のみ')}</small>${submit(id ? tr('返信を保存') : tr('非公開で投稿'))}</div></form>`
}
function listing(p) {
  return `<details><summary>${tr('＋ オファーを作成')}</summary>
 <form data-form="offer" data-id="${p.id}"><p>${tr('元の投稿は無料のままです。本文も売る場合は、購入後に届く内容に体験の詳細を追記できます。')}${step === '2' ? tr('練習用に、席の感想を本文に追記してあります。') : ''}</p>
 <label>${tr('無料プレビュー')}<input name="preview" maxlength="140" required ${step === '2' ? 'value="カフェで静かに作業できる席のニーズ"' : ''} placeholder="${tr('例　作業用カフェの座席ニーズ')}"></label>
 <label ${step === '2' ? 'hidden' : ''}>${tr('取引方法')}　<select name="method"><option value="price">${tr('販売（TEST）')}</option><option value="exchange">${tr('物々交換（模擬）')}</option></select></label>
 <div hidden data-swap><p class="hint">${tr('条件は相手に表示されます。架空の品やコンテンツだけを記入してください。住所不要・発送なし。投稿の納品は任意です。')}</p>
 <label>${tr('出品者が提供')}<input name="give" disabled required maxlength="140" placeholder="${tr('架空本「海」1冊')}"></label>
 <label>${tr('相手が提供')}<input name="receive" disabled required maxlength="140" placeholder="${tr('架空本「空」1冊')}"></label></div>
 <b>${tr('納品する投稿項目だけを選び、不要な情報を伏せてください')}</b>
 ${Object.keys(labels)
   .map(
     (k) =>
       `<label><input type="checkbox" name="keys" value="${k}"> ${english ? `Include ${labels[k]}` : `${labels[k]}を含める`}</label><input aria-label="${english ? `Deliver ${labels[k]}` : `納品する${labels[k]}`}" name="${k}" maxlength="2000" value="${esc(p[k])}${step === '2' && k === 'text' ? ' 午前中は奥の席が静かで、通話席との仕切りがあると助かります。' : ''}">`,
   )
   .join('')}
 ${price(120)}<label><input type="checkbox" name="consent" required> ${tr('選択した内容の商品化と模擬購入者への納品に同意します')}</label>
 ${submit(tr('オファーを出品'))}</form></details>`
}
function linkedOffer(p) {
  const offer = state.offer
  if (!p.shared || offer?.postId !== p.id || offer.status === 'revoked')
    return ''
  const status = {
    offered: tr('出品中'),
    countered: tr('対案あり'),
    approved: tr('承認済み'),
    sold: tr('模擬取引完了'),
  }[offer.status]
  return `<button type="button" class="linked-offer" data-op="tab" data-id="offers"><b>${offer.exchange ? tr('物々交換') : `${offer.price} TEST`} · ${status}</b><span>${esc(offer.preview)} →</span></button>`
}
function card(p) {
  if (step === '2')
    return `<article><div class="who"><b>${tr('売り手')} · ${esc(state.name)}</b><span class="pill green">${tr('無料 · ')}${tr(p.kind)}</span><small>${p.shared ? tr('共有中') : tr('自分のみ')}</small></div>
    <p>${esc(tr(p.text))}</p>${p.shared ? listing(p) + btn('hide', tr('共有を停止'), 'remove', p.id) : btn('share', tr('無料フィードに共有'), 'go', p.id)}</article>`
  const own = tab === 'mine'
  const clock = posted.get(p.id)
  const preview = own ? linkedOffer(p) : ''
  return `<article data-tags="${esc(p.tags.join(' '))}" class="entry ${p.parent ? 'reply' : ''}"><div class="who"><span class="avatar">${esc((state.name || p.name)[0])}</span><b>${esc(state.name || p.name)}</b>${clock ? `<time>${clock}</time>` : ''}<span class="pill green">${tr('無料 · ')}${tr(p.kind)}</span><small>${p.shared || !own ? tr('共有中') : tr('自分のみ')}</small></div>
 <p>${esc(p.text)}</p>${preview}${
   own
     ? `<details><summary>Intent</summary><div class="graph"><span><small>${tr('出典')}</small>${tr(p.kind)}</span><span><small>${tr('手がかり')}</small>${esc(p.evidence)}</span><span><small>${tr('意図')}</small>${esc(p.intent)}</span></div><small>${tr('端末とローカルサーバー内で推定。手がかりは自分だけに表示されます。')}</small></details>
 <div class="actions">${p.parent ? '' : btn('reply', tr('返信'), '', p.id)}${btn('edit', tr('編集'), '', p.id)}${p.shared ? btn('hide', tr('共有を停止'), 'remove', p.id) : btn('share', tr('無料フィードに共有'), 'go', p.id)}</div>
 <div hidden id="reply-${p.id}">${compose(p.id)}</div>
 <form hidden data-form="edit" id="edit-${p.id}" data-id="${p.id}"><label>${tr('本文')}<textarea name="text" required maxlength="500">${esc(p.text)}</textarea></label><label>Intent<input name="intent" maxlength="100" required value="${esc(p.intent)}"></label>
 <p class="hint">${tr('保存すると非公開に戻り、関連オファーを撤回します。')}</p>${submit(tr('編集を保存'))}</form>
 ${p.shared && !preview ? listing(p) : ''}`
     : ''
 }</article>`
}
function ports() {
  return (
    (step ? '' : btn('tab', tr('← 投稿に戻る'), 'link', 'mine')) +
    `<h2>Ports</h2><p>${tr('本人が公開した経験や専門分野から探せます。')}</p>` +
    state.groups
      .filter((g) => !step || g.members.some((m) => m.preview))
      .map(
        (g) =>
          `<section><h3>${tr(g.title)}</h3>${g.members
            .filter((m) => !step || m.preview)
            .map(
              (m) =>
                `<div class="row"><b>${esc(m.name)}</b>${m.preview ? btn('tab', tr('オファー · ') + esc(step ? tr(m.preview) : m.preview), 'link', 'buyer') : ''}</div>`,
            )
            .join('')}</section>`,
      )
      .join('')
  )
}
function feed() {
  if (step === '2' && tab === 'mine') return card(state.posts[0])
  const posts = state.posts
  const tags = [...new Set(posts.flatMap((p) => p.tags))]
  return (
    (tab === 'mine'
      ? `<section class="composer">${compose()}${requestPanel()}</section><div class="row"><b>${tr('マイフィード')}</b>${btn('tab', tr('共有中のみ'), 'link', 'timeline')}</div>`
      : btn('tab', tr('← すべての投稿'), 'link', 'mine') +
        `<h2>${tr('無料フィード')}</h2><p>${tr('このデモ内で共有した本文だけを表示します。')}</p>`) +
    (tags.length
      ? `<select aria-label="${tr('話題で絞り込み')}" id="topics"><option value="">${tr('すべての話題')}</option>${tags.map((t) => `<option>${esc(t)}</option>`).join('')}</select>`
      : '') +
    `<div class="thread">` +
    (posts.length
      ? posts
          .filter((p) => !p.parent)
          .map(
            (p) =>
              card(p) +
              posts
                .filter((q) => q.parent === p.id)
                .map(card)
                .join(''),
          )
          .join('')
      : `<section>${tr('共有された投稿はありません。')}</section>`) +
    '</div>' +
    (tab === 'mine'
      ? `<section class="account"><details class="profile"><summary>${esc(state.name)}　/　${tr('プロフィール')}</summary><form data-form="profile"><input aria-label="${tr('名前')}" name="name" maxlength="30" value="${esc(state.name)}" required><input name="bio" aria-label="${tr('自己紹介')}" value="${esc(state.bio)}" maxlength="100" required>${submit(tr('プロフィールを保存'))}</form><form data-form="ports"><b>${tr('Ports への参加（任意）')}</b><p class="hint">${tr('名前と選んだ分野、出品中のオファーをデモ内で公開。すべて外すと退会します。')}</p>${state.choices.map((x, i) => `<label><input type="checkbox" name="ports" value="${x}" ${state.ports.includes(x) ? 'checked' : ''}> ${tr(x)}</label>`).join('')}${submit(tr('Ports の公開を更新'))}</form></details></section>`
      : '')
  )
}
function market() {
  const o = state.offer,
    buyer = tab === 'buyer',
    swap = o?.exchange
  const status = o?.status
  const live = o && status !== 'revoked'
  const sending = buyer && status === 'offered'
  const label = {
    offered: tr('出品中'),
    countered: tr('対案あり'),
    approved: tr('承認済み'),
    sold: tr('模擬取引完了'),
    revoked: tr('撤回済み'),
  }
  const handoff = buyer
    ? status === 'countered'
    : status === 'approved' || status === 'offered'
  const switchRole = (primary = false) =>
    btn(
      'tab',
      primary
        ? buyer
          ? tr('売り手に切り替えて提案を見る')
          : status === 'approved'
            ? tr('買い手に切り替えて最終確認へ')
            : tr('買い手に切り替えて条件を見る')
        : buyer
          ? tr('売り手に切り替える')
          : tr('買い手に切り替える'),
      primary ? 'go' : 'link',
      buyer ? 'offers' : 'buyer',
    )
  const approveLabel = swap
    ? english
      ? `Approve swap v${o?.revision}`
      : `第${o?.revision}版の交換条件を承認`
    : english
      ? `Approve v${o?.revision} for ${o?.price} TEST`
      : `第${o?.revision}版を ${o?.price} TEST で承認`
  const action = handoff
    ? switchRole(true)
    : buyer && status === 'approved'
      ? btn(
          'buy',
          swap
            ? english
              ? `Agree to v${o.revision} and simulate swap`
              : `第${o.revision}版に同意して模擬交換`
            : english
              ? `Buy for ${o.price} TEST and receive content`
              : `${o.price} TEST で購入して受け取る`,
          'go',
        )
      : !buyer && status === 'countered'
        ? btn('approve', approveLabel, 'go')
        : ''
  const approveButton = btn('approve', approveLabel, 'link')
  const previous = o?.previous
  const changes = []
  if (previous) {
    if (swap && previous.receive !== swap.receive)
      changes.push(
        english
          ? `swap ${esc(step === '3' ? tr(previous.receive) : previous.receive)} for ${esc(swap.receive)} instead`
          : `交換に出す品を ${esc(step === '3' ? tr(previous.receive) : previous.receive)} から ${esc(swap.receive)} に変更`,
      )
    if (!swap && previous.price !== o.price)
      changes.push(`${previous.price} → ${o.price} TEST`)
    const removed = previous.keys.filter((k) => !o.keys.includes(k))
    if (removed.length)
      changes.push(
        english
          ? `remove ${removed.map((k) => labels[k]).join(', ')}`
          : `${removed.map((k) => labels[k]).join(english ? ', ' : '・')}を対象から外す`,
      )
  }
  const scope = o?.keys?.map((k) => labels[k]).join(english ? ', ' : '・')
  const terms = swap
    ? english
      ? `${esc(step === '3' ? tr(swap.give) : swap.give)} for ${esc(swap.receive)}`
      : `${esc(step === '3' ? tr(swap.give) : swap.give)} と ${esc(swap.receive)} の交換`
    : `${scope}を ${o?.price} TEST で販売`
  const proposal = changes.length
    ? english
      ? `The buyer proposed these changes — ${changes.join(', ')}. `
      : `買い手が「${changes.join('、')}」と提案しました。`
    : ''
  const story = {
    offered: `${swap ? tr('売り手が本の交換を提案しました。') : english ? `The seller listed ${scope} for ${o?.price} TEST. ` : `売り手が${scope}を ${o?.price} TEST で出品しました。`}${buyer ? tr('いまは買い手です。希望する条件を売り手に伝えましょう。') : tr('次は買い手が条件を検討します。')}`,
    countered: `${proposal || tr('買い手が対案を送りました。')}${tr('次は売り手が返事をします。')}`,
    approved: `${english ? `The seller approved v${o?.revision}. ` : `売り手が第${o?.revision}版を承認しました。`}${swap ? tr('次は買い手が交換する品を確認し、同意します。') : english ? `The buyer can now purchase ${scope} for ${o?.price} TEST.` : `次は買い手が ${o?.price} TEST で${scope}を購入する番です。`}`,
    sold: swap
      ? english
        ? `Both sides agreed to exchange ${terms}. Simulated swap complete.`
        : `双方が「${terms}」に同意しました。模擬交換は完了です。`
      : english
        ? `The buyer paid ${o?.price} TEST and received ${scope}. The original post stays free.`
        : `買い手が ${o?.price} TEST を支払い、${scope}を受け取りました。無料投稿はそのままです。`,
  }[status]
  const tip = handoff
    ? buyer
      ? tr('売り手の画面で対案を確認できます。')
      : status === 'approved'
        ? tr('買い手の画面で確定するまで、取引は成立しません。')
        : tr('買い手の画面で、別の条件を提案できます。')
    : status === 'countered'
      ? tr('この内容を承認すると、買い手の最終確認に進みます。')
      : status === 'approved'
        ? swap
          ? tr('同意すると模擬交換が成立します。')
          : tr('購入すると TEST 残高から引かれ、納品内容が表示されます。')
        : ''

  const band = `<div class="role-band ${buyer ? 'as-buyer' : 'as-seller'}" tabindex="-1" role="region" aria-label="${tr('現在の役割と取引状態')}">
    <b>${tr('いまは')}${buyer ? tr('買い手') : tr('売り手')}</b><span>${live ? `${swap ? tr('物々交換') : tr('販売')} · ${revision(o.revision)}` : ''}</span>
    <b>${label[status] || tr('出品なし')}</b></div>`
  if (!live)
    return (
      band +
      `<section><p>${o ? tr('撤回済み。購入者からのアクセスを停止しました。') : buyer ? tr('購入できるオファーはありません。') : tr('投稿を無料フィードに共有し、「オファーを作成」を開いてください。')}</p>${direct ? '' : step ? btn('case', tr('このケースをやり直す'), 'go', step) : switchRole()}</section>`
    )
  const counter = `<form data-form="counter" novalidate>
    <h3>${swap ? tr('交換の対案') : tr('価格・納品項目の対案')}</h3>
    <p>${swap ? tr('「代わりに提供するもの」を書き換えてください。例は「架空本『青』1冊」です。') : step === '2' && o.keys.includes('text') && o.keys.includes('intent') ? tr('本文だけが必要な買い手です。Intent のチェックを外し、希望価格を入力しましょう。') : tr('買いたい項目と希望価格を売り手に提案します。')}${tr('送信時の支払いはありません。')}</p>
    ${o.keys.map((k) => `<label><input type="checkbox" name="keys" value="${k}" checked> ${labels[k]}</label>`).join('')}
    ${swap ? `<label>${tr('代わりに提供するもの')}<input required maxlength="140" name="receive" value="${esc(swap.receive)}"></label>` : price(o.price)}
    <p id="counter-error" role="alert"></p>
    <div class="deal-next"><span>${tr('送信後は売り手が内容を確認します。')}</span>${submit(tr('売り手に対案を送る'))}</div>
  </form>`
  return (
    band +
    `<section class="deal"><p class="story" role="status">${story}</p>
    ${swap ? `<h3>${tr('売り手が提供')}</h3><p>${esc(step === '3' ? tr(swap.give) : swap.give)}</p><h3>${tr('買い手が提供')}</h3><p>${esc(step === '3' && !previous ? tr(swap.receive) : swap.receive)}</p>` : `<div class="row"><div class="price">${o.price} TEST</div><small>${buyer ? tr('残高') : tr('売上')}　${state.balance} TEST</small></div>`}
    <div class="intent"><b>${tr('無料プレビュー')}</b>${esc(direct || step === '3' ? tr(o.preview) : o.preview)}</div>
    ${o.keys.length ? `<h3>${status === 'sold' ? tr('納品済みの内容') : buyer ? tr('取引成立後に届く項目') : tr('納品する内容')}</h3>` : ''}${o.keys.map((k) => `<p><b>${labels[k]}</b>　${esc((english ? (state.fieldsEn?.[k] ?? o.fields[k]) : o.fields[k]) ?? tr('購入後に表示'))}</p>`).join('')}
    ${sending ? counter : `<div class="deal-next"><span>${tip}</span>${action}</div>`}
    ${buyer && status === 'countered' ? `<details><summary>${tr('対案を修正する')}</summary>${counter}</details>` : ''}
    <div class="actions">${handoff ? '' : switchRole()}${!buyer && status === 'offered' ? approveButton : ''}
    ${buyer ? '' : btn('revoke', tr('同意を撤回'), 'remove')}</div>
    </section><p class="hint">${swap ? tr('模擬交換では TEST の移動も発送もありません。') : tr('TEST は架空の単位です。')}${tr('撤回すると以降の閲覧と購入が停止します。')}</p>`
  )
}
function counterError(form, message) {
  const field = form.elements.receive || form.elements.price
  form.querySelector('#counter-error').dataset.message = message
  form.querySelector('#counter-error').textContent = tr(message)
  field.setAttribute('aria-invalid', 'true')
  field.setAttribute('aria-describedby', 'counter-error')
  field.focus()
  field.select()
}

function markup(first) {
  return direct
    ? checkpoint(first)
    : !state.proof
      ? welcome()
      : `<div class="row"><small>WORLD ID　/　${state.proof === 'simulated' ? tr('模擬確認') : esc(state.proof)}</small><small>${tr('役割切替デモ · 実決済なし')}</small></div>${dock()}${guide()}${step === '1' ? requestPanel() : ['mine', 'timeline'].includes(tab) ? feed() : tab === 'ports' ? ports() : market()}${finish()}`
}
async function render(body = {}) {
  const first = !state
  main.inert = true
  try {
    if (direct) {
      const path = '/sample/' + direct
      if (first) {
        const res = await fetch(path)
        if (!res.ok) throw Error(tr('確認画面を開けませんでした。'))
        state = await res.json()
      } else state = await post(path, { ...body, role: role(), token })
    } else state = await post('/api', { ...body, role: role(), practice })
  } finally {
    main.inert = false
  }
  if (body.op === 'post' && state.posts?.length)
    posted.set(state.posts[0].id, new Date().toTimeString().slice(0, 5))
  opening = first
  main.innerHTML = markup(first)
  const band = main.querySelector('.role-band')
  if (band && !(direct && first)) {
    band.focus({ preventScroll: true })
    band.scrollIntoView({ block: 'start' })
  }
}
main.oninput = (e) => {
  const form = e.target.form
  if (form?.dataset.form !== 'counter') return
  const field = form.elements.receive || form.elements.price
  field.removeAttribute('aria-invalid')
  field.removeAttribute('aria-describedby')
  form.querySelector('#counter-error').textContent = ''
}
main.onchange = (e) => {
  if (e.target.name === 'method') {
    const f = e.target.form,
      swap = e.target.value === 'exchange'
    f.querySelector('[data-swap]').hidden = !swap
    f.elements.give.disabled = f.elements.receive.disabled = !swap
    f.elements.price.disabled = f.elements.price.closest('label').hidden = swap
    f.elements.consent.checked = false
  }
  if (e.target.id === 'topics')
    for (const a of main.querySelectorAll('article'))
      a.hidden =
        !!e.target.value && !a.dataset.tags.split(' ').includes(e.target.value)
}
main.onclick = async (e) => {
  const b = e.target.closest('[data-op]')
  if (!b) return
  const { op, id } = b.dataset
  try {
    if (op === 'jump') {
      const target = ['write', 'profile'].includes(id) ? 'mine' : id
      if (tab !== target) {
        tab = target
        await render()
      }
      if (id === 'write') {
        const draft = main.querySelector('.composer textarea')
        draft.focus()
        draft.scrollIntoView({ block: 'center' })
      } else if (id === 'profile') {
        const profile = main.querySelector('.profile')
        profile.open = true
        profile.querySelector('summary').focus()
        profile.scrollIntoView({ block: 'start' })
      } else if (id !== 'offers') {
        scrollTo(0, 0)
        main
          .querySelector('.dock [aria-current]')
          ?.focus({ preventScroll: true })
      }
      return
    }
    if (['edit', 'reply'].includes(op)) {
      const f = document.getElementById(op + '-' + id)
      f.hidden = !f.hidden
      if (!f.hidden) f.querySelector('textarea')?.focus()
      return
    }
    if (op === 'case') {
      const result = await post('/api', { op: 'startCase', id, role: 'seller' })
      practice = result.practice
      step = id
      tab = id === '3' ? 'ports' : 'mine'
      await render()
      scrollTo(0, 0)
      return
    }
    if (op === 'leave') {
      practice = step = undefined
      tab = 'mine'
      await render()
      return
    }
    if (op === 'simulate') await post('/world/simulate', {})
    else if (op === 'verify') await verifyWorld(post)
    else if (op === 'tab') {
      tab = id
      main.replaceChildren()
    } else {
      await render({ op, id, revision: state.offer?.revision })
      if (step === '2' && op === 'share')
        main
          .querySelector('form[data-form=offer]')
          ?.parentElement.querySelector('summary')
          .focus()
      return
    }
    await render()
  } catch (e) {
    notice(e.message)
  }
}
main.onsubmit = async (e) => {
  e.preventDefault()
  const form = e.target,
    d = new FormData(form),
    { form: op, id } = form.dataset,
    keys = d.getAll('keys')
  let body = { op, id, ...Object.fromEntries(d) }
  const requestAction = ['ask', 'reward', 'decline'].includes(op)
  if (requestAction) {
    const q = state.request
    const a = q.answers?.find((x) => x.id === form.dataset.answer)
    body = {
      op,
      requestId: q.id,
      answerId: a?.id,
      price: a?.price,
      revision: a?.revision,
      consent: d.has('consent'),
    }
  }
  if (op === 'ports') body.ports = d.getAll('ports')
  if (op === 'offer')
    body = {
      op,
      postId: id,
      preview: d.get('preview'),
      price: +d.get('price'),
      consent: d.has('consent'),
      fields: Object.fromEntries(keys.map((k) => [k, d.get(k)])),
    }
  if (op === 'counter')
    body = { op, revision: state.offer.revision, keys, price: +d.get('price') }
  if ((op === 'offer' || op === 'counter') && d.has('receive')) {
    delete body.price
    body.exchange = {
      give: op === 'offer' ? d.get('give') : state.offer.exchange.give,
      receive: d.get('receive'),
    }
  }
  if (op === 'post') body.kind ||= '投稿'
  if (op === 'counter') {
    if (!body.exchange && !keys.length) {
      const field = form.querySelector('[name=keys]')
      form.querySelector('#counter-error').dataset.message =
        '納品項目を1つ以上選んでください。'
      form.querySelector('#counter-error').textContent =
        tr('納品項目を1つ以上選んでください。')
      field.focus()
      return
    }
    if (body.exchange && !body.exchange.receive.trim())
      return counterError(form, '代わりに提供するものを入力してください。')
    if (!form.reportValidity()) return
  }
  try {
    await render(body)
    if (requestAction) {
      const panel = document.querySelector('#request')
      panel.open = true
      panel.scrollIntoView({ block: 'start' })
      panel.querySelector('summary').focus({ preventScroll: true })
    }
    if (op === 'offer') {
      tab = 'offers'
      await render()
    }
    if (op === 'post') scrollTo(0, 0)
  } catch (e) {
    if (op === 'counter') return counterError(form, e.message)
    notice(e.message)
  }
}
render().catch((e) => notice(e.message))
