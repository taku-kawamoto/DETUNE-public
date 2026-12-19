import { randomUUID, createHash } from 'node:crypto'
import { isAbsolute } from 'node:path'

const action = 'detune-join'
const pending = new WeakMap()
const check = condition => {
  if (!condition) throw new Error('World ID verification rejected')
}
function field(value) {
  check(typeof value === 'string' && /^(?:0x[\da-fA-F]{1,64}|\d{1,78})$/.test(value))
  const n = BigInt(value)
  check(n < 2n**256n)
  return n
}

async function consume(path, scope, nullifier) {
  const {DatabaseSync} = await import('node:sqlite')
  const db = new DatabaseSync(path)
  try {
    db.exec('CREATE TABLE IF NOT EXISTS consumed (digest TEXT PRIMARY KEY)')
    const digest = createHash('sha256').update(JSON.stringify([...scope, String(nullifier)])).digest('hex')
    check(db.prepare('INSERT OR IGNORE INTO consumed VALUES (?)').run(digest).changes === 1)
  } finally { db.close() }
}

export async function world(path, body, session) {
  const {NODE_ENV, WORLD_ENV:environment, WORLD_APP_ID:app_id, WORLD_RP_ID:rp_id,
    WORLD_SIGNING_KEY:signingKeyHex, WORLD_DB:db} = process.env
  if (path === '/world/simulate') {
    check([undefined, 'development', 'test'].includes(NODE_ENV) && environment === undefined)
    session.proof = 'simulated'
    return {proof:session.proof}
  }
  check(environment === 'production' || (environment === 'staging' && NODE_ENV !== 'production'))
  check(/^app_[a-zA-Z0-9_-]+$/.test(app_id) && /^rp_[a-zA-Z0-9_-]+$/.test(rp_id)
    && signingKeyHex && db && isAbsolute(db))
  if (path === '/world/request') {
    try {
      const {signRequest, hashSignal} = await import('./world-pkg/sdk.mjs')
      const {nonce, sig, createdAt, expiresAt} = signRequest({signingKeyHex, action})
      const signal = randomUUID()
      pending.set(session, {nonce, expiresAt, hash:hashSignal(signal), environment, rp_id, app_id})
      return {app_id, environment, action, signal, allow_legacy_proofs:false,
        rp_context:{rp_id, nonce, created_at:createdAt, expires_at:expiresAt, signature:sig}}
    } catch { throw new Error('World ID signing unavailable') }
  }
  check(path === '/world/verify')
  const p = pending.get(session)
  pending.delete(session)
  check(p && p.environment === environment && p.rp_id === rp_id && p.app_id === app_id
    && p.expiresAt * 1000 > Date.now() && body?.nonce === p.nonce)
  check(body.environment === environment && body.action === action && body.protocol_version === '4.0'
    && Array.isArray(body.responses) && body.responses.length === 1)
  // Only accept the requested uniqueness shape. Never forward app content.
  check(Object.keys(body).every(k => ['protocol_version','nonce','action','environment','responses','integrity_bundle'].includes(k)))
  if ('integrity_bundle' in body) {
    const i = body.integrity_bundle
    check(i && Object.keys(i).every(k => ['version','signature_format','timestamp','signature','jwt'].includes(k))
      && Number.isSafeInteger(i.version) && Number.isSafeInteger(i.timestamp)
      && ['apple_app_attest','android_keystore'].includes(i.signature_format)
      && typeof i.signature === 'string' && /^(?:0x)?[0-9a-fA-F]+$/.test(i.signature)
      && typeof i.jwt === 'string' && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(i.jwt))
  }
  const r = body.responses[0]
  check(r?.identifier === 'proof_of_human' && r.issuer_schema_id === 1
    && Object.keys(r).every(k => ['identifier','issuer_schema_id','proof','nullifier','signal_hash','expires_at_min'].includes(k))
    && Number.isSafeInteger(r.expires_at_min) && Array.isArray(r.proof) && r.proof.length === 5
    && field(r.signal_hash) === field(p.hash))
  r.proof.forEach(field)
  const n = field(r.nullifier)
  try {
    const response = await fetch('https://developer.world.org/api/v4/verify/' + rp_id, {
      method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body),
      redirect:'error', signal:AbortSignal.timeout(10000)
    })
    check(response.ok)
    const v = await response.json()
    check(v?.success === true && v.environment === environment && v.action === action
      && v.results?.length === 1 && v.results[0]?.success === true
      && v.results[0].identifier === r.identifier && field(v.results[0].nullifier ?? v.nullifier) === n
      && (v.nullifier === undefined || field(v.nullifier) === n)
      && p.expiresAt * 1000 > Date.now())
    await consume(db, [environment, rp_id, action], n)
  } catch { throw new Error('World ID verification failed or already used') }
  session.proof = environment
  return {proof:environment}
}
