import snapshots from './snapshots.mjs'
import { change, display } from './core.mjs'
export function scene(path) {
  return /^\/(?:check|sample)\/(buyer|seller|cafe|ports)$/.exec(path)?.[1]
}
export function initial(name) {
  return project(
    name,
    snapshots[name],
    ['buyer', 'ports'].includes(name) ? 'buyer' : 'seller',
  )
}
// Only these fixed, read-only fixture fields have an English rendering.
const copy = {
  静かな環境がほしい: 'I want a quiet environment',
  'カフェで作業するとき、静かな席を予約できたらいいな。 奥の一人席なら集中できました。':
    'I wish I could book a quiet seat when I work at a café. I could concentrate in the single seat at the back.',
}
function project(name, data, role) {
  const { request, offer, balance } = display(data, role)
  if (name === 'cafe') return { request }
  const fieldsEn = Object.fromEntries(
    Object.entries(offer?.fields ?? {}).map(([key, value]) => [
      key,
      copy[value],
    ]),
  )
  return { offer, balance, fieldsEn }
}
export function sampleKey(name, token) {
  if (typeof token !== 'string' || !/^[a-f0-9-]{36}$/.test(token))
    throw Error('Invalid sample')
  return 'sample|' + name + '|' + token
}
export function sample(name, previous, body) {
  const { op, role } = body
  const cafe = name === 'cafe'
  if (
    !(cafe ? ['seller'] : ['buyer', 'seller']).includes(role) ||
    (op &&
      !(
        cafe ? ['reward', 'decline'] : ['counter', 'approve', 'buy', 'revoke']
      ).includes(op))
  )
    throw Error('Invalid sample action')
  const data = structuredClone(previous ?? snapshots[name])
  if (op) change(data, role, body)
  return { data, result: project(name, data, role) }
}
