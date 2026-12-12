#!/usr/bin/env node
// Drives a tldraw Desktop canvas for a meme deck. Needs tldraw Desktop open with the deck file.
//   node run.mjs init   <deck.json> "<.tldraw file name>"   create deck.json + slides/ next to it
//   node run.mjs build  <deck.json> <key|all>                rebuild slide(s) from slides/<key>.js, then layout
//   node run.mjs layout <deck.json>                          order, number, park, arrow the frames
//   node run.mjs check  <deck.json>                          lints: hidden memes, overlaps, overflow
//   node run.mjs export <deck.json> [outDir]                 one PNG per slide (+ contact sheet HTML)
//   node run.mjs shot   <deck.json> <key>                    screenshot one slide, print the file path
//   node run.mjs exec   <deck.json> <file.js>                run raw editor code (deck-lib loaded)
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const LIB = fs.readFileSync(path.join(HERE, 'deck-lib.js'), 'utf8')
const [cmd, deckPath, arg] = process.argv.slice(2)
const die = (m) => { console.error(m); process.exit(1) }
if (!cmd || !deckPath) die('usage: node run.mjs <init|build|layout|check|export|shot|exec> <deck.json> [arg]')

// ---- tldraw server ----
const serverJson = process.env.TLDRAW_SERVER_JSON ?? (process.platform === 'darwin'
	? path.join(os.homedir(), 'Library/Application Support/tldraw/server.json')
	: process.platform === 'win32' ? path.join(process.env.APPDATA ?? '', 'tldraw/server.json')
	: path.join(os.homedir(), '.config/tldraw/server.json'))
async function call(p, body) {
	if (!fs.existsSync(serverJson)) die(`tldraw Desktop is not running (no ${serverJson}). Open the app and the deck file.`)
	const { port, token } = JSON.parse(fs.readFileSync(serverJson, 'utf8'))
	const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'text/plain' }, body })
	const j = await r.json().catch(() => ({ success: false, error: `HTTP ${r.status}` }))
	if (!j.success) die('tldraw error: ' + (j.error ?? JSON.stringify(j)).slice(0, 2000))
	return j.result
}
async function findDoc(name) {
	const docs = await call('/api/search', 'return await api.getDocs()')
	const matches = docs.filter(doc => doc.id === name || doc.name === name || doc.filePath === name || (doc.filePath && path.basename(doc.filePath) === name))
	if (matches.length !== 1) die(`Open exactly one tldraw file matching "${name}", or set doc to its ID.`)
	return matches[0]
}

// Resolve local images and pass their bytes to the editor's asset importer.
function inlineImages(code, deckDir) {
	return code.replace(/IMG\(\s*['"]([^'"]+)['"]\s*\)/g, (_, f) => {
		const p = [path.resolve(deckDir, f), path.resolve(deckDir, 'assets', f)].find(fs.existsSync)
		if (!p) die(`image not found: ${f} (looked in the deck folder and its assets/)`)
		const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' }[path.extname(p).toLowerCase()]
		if (!mime) die(`use PNG or JPEG: ${f}`)
		return JSON.stringify({ data: fs.readFileSync(p).toString('base64'), mime })
	})
}

// ---- commands ----
if (cmd === 'init') {
	if (fs.existsSync(deckPath)) die(`${deckPath} already exists`)
	fs.mkdirSync(path.join(path.dirname(deckPath), 'slides'), { recursive: true })
	fs.writeFileSync(deckPath, JSON.stringify({ doc: arg ?? 'My talk.tldraw', order: [], parked: [] }, null, '\t') + '\n')
	console.log(`created ${deckPath}. Add slides/<key>.js files and list their keys in "order".`)
	process.exit(0)
}
const deck = JSON.parse(fs.readFileSync(deckPath, 'utf8'))
const deckDir = path.dirname(path.resolve(deckPath))
const validKey = key => typeof key === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(key)
deck.parked ??= []
if (typeof deck.doc !== 'string' || !deck.doc || ![deck.order, deck.parked].every(keys => Array.isArray(keys) && keys.every(validKey))) {
	die('Use a document name and arrays of lowercase slide keys in deck.json.')
}
const keysInDeck = [...deck.order, ...deck.parked]
if (new Set(keysInDeck).size !== keysInDeck.length) die('Each slide key can appear only once in deck.json.')
if (cmd === 'shot' && !keysInDeck.includes(arg)) die('Use a slide key from order or parked.')
if (cmd === 'build' && arg !== 'all' && !keysInDeck.includes(arg)) die('Use all or a slide key from order or parked.')
const doc = await findDoc(deck.doc)
const D = doc.id
const mutating = ['build', 'layout', 'exec'].includes(cmd)
if (mutating && (doc.ownership !== 'local' || !doc.filePath)) die('Open a saved local tldraw document for deck edits.')
const exec = (body) => call(`/api/doc/${D}/exec`, LIB + '\nconst __r = await (async () => {\n' + body + '\n})()\n' + (mutating ? 'await helpers.saveDoc()\n' : '') + 'return __r')

const layoutCode = () => `
const page = editor.getCurrentPageId(), GX = W + 480, GY = H + 560
const title = (f) => f.meta?.title ?? f.props.name.replace(/^(PARKED · |\\d+ · )+/, '')
const frame = (k) => editor.getShape(createShapeId('frame-' + k))
const order = ${JSON.stringify(deck.order)}.filter(frame), parked = ${JSON.stringify(deck.parked ?? [])}.filter(frame)
const ids = order.map(k => createShapeId('frame-' + k))
editor.reparentShapes([...ids, ...parked.map(k => createShapeId('frame-' + k))].filter(id => editor.getShape(id).parentId !== page), page)
parked.forEach((k, i) => { const f = frame(k); editor.updateShape({ id: f.id, type: 'frame', x: i * (W + 200), y: -2 * GY, props: { name: 'PARKED · ' + title(f) } }) })
order.forEach((k, i) => { const row = Math.floor(i / 8), col = row % 2 ? 7 - (i % 8) : i % 8, f = frame(k)
	editor.updateShape({ id: f.id, type: 'frame', x: col * GX, y: row * GY, props: { name: i + ' · ' + title(f) } }) })
editor.deleteShapes(editor.getCurrentPageShapes().filter(s => s.type === 'arrow' && s.meta?.memeDeckConnector).map(s => s.id))
for (let i = 0; i < ids.length - 1; i++) {
	const id = helpers.createArrowBetweenShapes(ids[i], ids[i + 1], { color: 'grey' })
	editor.updateShape({ id, type: 'arrow', meta: { memeDeckConnector: true } })
}
return { slides: order.length, parked: parked.length, missing: ${JSON.stringify(keysInDeck)}.filter(k => !frame(k)) }`

if (cmd === 'build') {
	const keys = arg === 'all' ? deck.order : [arg]
	for (const k of keys) {
		const f = path.join(deckDir, 'slides', k + '.js')
		if (!fs.existsSync(f)) die(`missing ${f}`)
		await exec(inlineImages(fs.readFileSync(f, 'utf8'), deckDir))
		console.log('built', k)
	}
	console.log(JSON.stringify(await exec(layoutCode())))
} else if (cmd === 'layout') {
	console.log(JSON.stringify(await exec(layoutCode())))
} else if (cmd === 'check') {
	const r = await exec(`
const out = [], B = (s) => editor.getShapePageBounds(s.id), hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
for (const k of ${JSON.stringify(deck.order)}) { const F = editor.getShape(createShapeId('frame-' + k)); if (!F) { out.push(k + ': frame missing'); continue }
	const kids = editor.getSortedChildIdsForParent(F.id).map(id => editor.getShape(id)), fb = B(F)
	kids.forEach((s, i) => { const b = B(s)
		if (b.x < fb.x - 2 || b.y < fb.y - 2 || b.x + b.w > fb.x + fb.w + 2 || b.y + b.h > fb.y + fb.h + 2) out.push(k + ': ' + s.type + ' runs off the slide')
		if (s.type === 'image') kids.slice(0, i).forEach(t => { if (t.type !== 'image' && hit(B(t), b)) out.push(k + ': ' + t.type + ' "' + helpers.richTextToPlainText(t.props.richText ?? { type: 'doc', content: [] }).slice(0, 40) + '" is hidden behind a meme') }) })
	const texts = kids.filter(s => s.type === 'text')
	texts.forEach((a, i) => texts.slice(i + 1).forEach(b => { if (hit(B(a), B(b))) out.push(k + ': text overlaps text: "' + helpers.richTextToPlainText(a.props.richText).slice(0, 30) + '"') }))
	if (!kids.some(s => s.type === 'image')) out.push(k + ': no meme or picture') }
return out`)
	console.log(r.length ? r.join('\n') : 'clean')
} else if (cmd === 'shot' || cmd === 'export') {
	const keys = cmd === 'shot' ? [arg] : deck.order
	const outDir = cmd === 'export' ? path.resolve(arg ?? path.join(deckDir, 'export')) : null
	if (outDir) fs.mkdirSync(outDir, { recursive: true })
	const names = []
	for (const [i, k] of keys.entries()) {
		if (!outDir) {
			const b = await call(`/api/doc/${D}/exec`, `const f = editor.getShape('shape:frame-${k}'); return f && { x: f.x, y: f.y, w: f.props.w, h: f.props.h }`)
			if (!b) die(`no slide ${k}`)
			const s = await call('/api/search', `return await api.getScreenshot(${JSON.stringify(doc.id)}, { size: 'full', bounds: ${JSON.stringify(b)} })`)
			console.log(s.filePath)
			break
		}
		const image = await call(`/api/doc/${D}/exec`, `
const id = 'shape:frame-${k}'
if (!editor.getShape(id)) return null
return (await editor.toImageDataUrl([id], { format: 'png', pixelRatio: 1, padding: 0, background: true })).url`)
		const prefix = 'data:image/png;base64,'
		if (!image?.startsWith(prefix)) die(`could not export slide ${k}`)
		const name = `${String(i).padStart(2, '0')}-${k}.png`
		fs.writeFileSync(path.join(outDir, name), Buffer.from(image.slice(prefix.length), 'base64'))
		names.push(name)
	}
	if (outDir) {
		const title = deck.doc.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
		fs.writeFileSync(path.join(outDir, 'index.html'), `<!doctype html><meta charset=utf-8><title>${title}</title><style>body{font:14px system-ui;margin:16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:12px}img{width:100%;border:1px solid #ccc}</style>` + names.map(n => `<figure><img src="${n}" alt=""><figcaption>${n}</figcaption></figure>`).join(''))
		console.log(`exported ${names.length} slides to ${outDir} (open index.html for a contact sheet)`)
	}
} else if (cmd === 'exec') {
	console.log(JSON.stringify(await exec(inlineImages(fs.readFileSync(arg, 'utf8'), deckDir)), null, 1))
} else die('unknown command ' + cmd)
