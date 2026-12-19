import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {world} from './world.mjs'

test('demo is explicit, cannot publish, and cannot unlock production', async t => {
  const session = {}
  t.mock.property(process,'env',{NODE_ENV:'test'})
  assert.deepEqual(await world('/world/simulate',{},session),{proof:'simulated'})
  assert.deepEqual(session,{proof:'simulated'})
  process.env.NODE_ENV = 'production'
  for (const path of ['/world/simulate','/world/request','/world/verify']) {
    await assert.rejects(world(path,{proof:'production'},{}))
  }
  process.env.WORLD_ENV = 'staging'
  await assert.rejects(world('/world/request',{},{}))
  process.env.WORLD_ENV = 'production'
  await assert.rejects(world('/world/request',{},{}))
})

const sdk = existsSync(new URL('./world-pkg/node_modules/@worldcoin/idkit-core', import.meta.url))
test('real RP signing with synthetic key, mocked verifier, session binding and replay rejection',
  {skip:sdk ? false : 'npm ci --prefix world-pkg'}, async t => {
  const {hashSignal} = await import('./world-pkg/sdk.mjs')
  const dir = mkdtempSync(tmpdir()+'/detune-')
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  t.mock.property(process,'env',{WORLD_ENV:'staging',WORLD_APP_ID:'app_test',WORLD_RP_ID:'rp_test',
    WORLD_SIGNING_KEY:'0x'+randomBytes(32).toString('hex'), WORLD_DB:dir+'/test.db'})
  let override = {}
  const fake = t.mock.method(globalThis,'fetch',async (url,options) => {
    assert.equal(url,'https://developer.world.org/api/v4/verify/rp_test')
    assert.equal(JSON.parse(options.body).action,'detune-join')
    return Response.json({environment:'staging',success:true,action:'detune-join',
      results:[{identifier:'proof_of_human',success:true,nullifier:'0xa'}],...override})
  })
  const s = {}
  const request = async () => {
    const c = await world('/world/request',{},s)
    assert.ok(!JSON.stringify(c).includes(process.env.WORLD_SIGNING_KEY))
    assert.match(c.rp_context.signature,/^0x[0-9a-f]{130}$/)
    return {nonce:c.rp_context.nonce,action:c.action,environment:c.environment,protocol_version:'4.0',
      responses:[{identifier:'proof_of_human',issuer_schema_id:1,signal_hash:hashSignal(c.signal),
        proof:Array(5).fill('0x01'),nullifier:'0x0A',expires_at_min:1788302888}]}
  }
  const verify = body => world('/world/verify',body,s)
  await assert.rejects(world('/world/simulate',{},s))
  await assert.rejects(world('/world/verify',await request(),{}))
  for(const change of [{action:'other'},{environment:'production'},{privateDraft:'secret'},{nonce:'x'}])
    await assert.rejects(verify({...await request(),...change}))
  const wrong = await request()
  wrong.responses[0].signal_hash = '0x00'
  await assert.rejects(verify(wrong))
  assert.equal(fake.mock.callCount(),0)
  for (override of [{success:false},{environment:'production'},{nullifier:'0xff'},{results:[]}])
    await assert.rejects(verify(await request()))
  assert.deepEqual(s,{})
  override = {}
  const body = await request()
  assert.deepEqual(await verify(body),{proof:'staging'})
  await assert.rejects(verify(body))
  await assert.rejects(verify(await request()),/already used/)
})
