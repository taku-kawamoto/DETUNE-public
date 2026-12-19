// Build from the repository root. Only dist/ belongs on a static host.
import {build} from 'esbuild'
import {mkdirSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read = path => readFileSync(path, 'utf8')
const prefix = process.argv[2] ?? ''
assert.ok(['', '/DETUNE-public'].includes(prefix))
let ui = read('app.js')
function replaceOnce(pattern, replacement) {
  const next = ui.replace(pattern, replacement)
  assert.notEqual(next, ui, 'Review static adapter after UI changes')
  ui = next
}
replaceOnce("import { verifyWorld } from './world-client.js'", "import { post, openScene } from './static/session.js'")
replaceOnce(/async function post\(path, body\) \{[\s\S]*?\n\}/, '')
replaceOnce(/const res = await fetch\(path\)[\s\S]*?state = await res.json\(\)/, 'state = openScene(direct)')
replaceOnce("else if (op === 'verify') await verifyWorld(post)", '')
replaceOnce('location.pathname,', "location.pathname.replace(/\\/$/, ''),")
if (prefix) {
  replaceOnce('location.pathname.replace', 'location.pathname.slice(' + prefix.length + ').replace')
  ui = ui.replaceAll('href="/', 'href="' + prefix + '/')
}
replaceOnce('function markup(first) {', `function markup(first) {
  return '<p class="hint">' + (english
    ? 'Fictional data only. This demo runs in your browser. Reloading clears your entries.'
    : '架空のデータ専用です。入力はブラウザ内だけで処理し、再読み込みで消えます。') + '</p>' + screenContent(first)
}
function screenContent(first) {`)
const notice = read('static/node_modules/@noble/hashes/LICENSE')
const result = await build({
  stdin:{contents:ui, resolveDir:process.cwd(), sourcefile:'app.js'},
  write:false, bundle:true, minify:true, format:'esm', target:'es2022',
  alias:{'node:crypto':'./static/hash.mjs'},
  banner:{js:'/*! @noble/hashes\n'+notice+'\n*/'},
})
const js=result.outputFiles[0].text
assert.doesNotMatch(js,/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|\/world\/verify|idkit\.global/)
const html=read('index.html').replaceAll('="/', '="'+prefix+'/').replace('<meta charset="utf-8" />',`<meta charset="utf-8" />
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'">`)
mkdirSync('dist')
copyFileSync('meadow.webp','dist/meadow.webp')
writeFileSync('dist/app.css',read('app.css').replace("url('/meadow.webp')", "url('"+prefix+"/meadow.webp')"))
writeFileSync('dist/app.js',js)
writeFileSync('dist/index.html',html)
for (const name of ['buyer','seller','cafe','ports']) {
  const dir = 'dist/check/'+name
  mkdirSync(dir,{recursive:true})
  writeFileSync(dir+'/index.html',html)
}
