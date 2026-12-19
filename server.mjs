import { scene, initial, sampleKey, sample } from './samples.mjs'
const samples = new Map()
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { world } from './world.mjs'
import { seed, runDemo } from './core.mjs'
const files = new Map(
  Object.entries({
    '/': 'index.html',
    '/en.js': 'en.js',
    '/app.js': 'app.js',
    '/app.css': 'app.css',
    '/meadow.webp': 'meadow.webp',
    '/world-client.js': 'world-client.js',
    '/idkit.global.js':
      'world-pkg/node_modules/@worldcoin/idkit-core/dist/idkit.global.js',
  }),
)
const sessions = new Map()
const port = Number(process.env.PORT || 3141)
const local = !process.env.WORLD_ENV && process.env.NODE_ENV !== 'production'
const mode =
  process.env.NODE_ENV === 'production'
    ? 'production'
    : process.env.WORLD_ENV || 'simulated'
createServer(async (req, res) => {
  const send = (x) => res.end(JSON.stringify(x))
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Type', 'application/json')
  try {
    const route = req.url.split('?')[0]
    const name = local && scene(route)
    const path = name && route.startsWith('/check/') ? '/' : req.url

    if (!['localhost:' + port, '127.0.0.1:' + port].includes(req.headers.host))
      throw Error('Local only')
    if (name && path !== '/' && req.method === 'GET') return send(initial(name))
    if (req.method === 'GET' && files.has(path)) {
      const data = await readFile(new URL(files.get(path), import.meta.url))
      if (path === '/meadow.webp') {
        res.setHeader('Content-Type', 'image/webp')
        return res.end(data)
      }
      res.setHeader(
        'Content-Type',
        (path === '/'
          ? 'text/html'
          : path.endsWith('js')
            ? 'text/javascript'
            : 'text/css') + '; charset=utf-8',
      )
      return res.end(data)
    }
    if (
      req.method !== 'POST' ||
      req.headers.origin !== 'http://' + req.headers.host ||
      req.headers['content-type'] !== 'application/json'
    )
      throw Error('Invalid request')
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 65536) throw Error('Too large')
    }
    const b = JSON.parse(raw)
    if (name && path !== '/') {
      const key = sampleKey(name, b.token)
      const { data, result } = sample(name, samples.get(key), b)
      if (b.op) {
        if (!samples.has(key))
          setTimeout(() => samples.delete(key), 3600000).unref()
        samples.set(key, data)
      }
      return send(result)
    }
    let sid = req.headers.cookie?.match(/(?:^|; )detune=([a-f0-9-]+)/)?.[1]
    if (!sessions.has(sid)) {
      sid = crypto.randomUUID()
      sessions.set(sid, { data: seed() })
      res.setHeader(
        'Set-Cookie',
        'detune=' + sid + '; Path=/; SameSite=Strict; HttpOnly',
      )
    }
    const session = sessions.get(sid)
    if (path.startsWith('/world/')) return send(await world(path, b, session))
    if (path !== '/api') throw Error('Invalid path')
    const allowed =
      session.proof === mode &&
      ['production', 'staging', 'simulated'].includes(mode) &&
      (mode !== 'simulated' || local)
    if (b.op) {
      if (!allowed) throw Error('先に本人確認のステップを完了してください')
    }
    send({
      mode,
      local,
      proof: allowed ? mode : null,
      ...(allowed ? runDemo(session.data, b) : {}),
    })
  } catch (e) {
    res.statusCode = 400
    send({
      error:
        e.code || e instanceof TypeError ? 'Request unavailable' : e.message,
    })
  }
}).listen(port, '127.0.0.1', () =>
  console.log('DETUNE http://127.0.0.1:' + port),
)
