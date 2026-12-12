// Prepended to every slide before it runs inside tldraw's /exec. `editor` and `helpers` come from tldraw.
// Images arrive as IMG('path') objects { data, mime }, inlined by run.mjs.
const { createShapeId, compressLegacySegments, toRichText } = await import('tldraw')
const W = 1920, H = 1080
let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5

// hand-drawn line through [[x, y], ...]
const stroke = (P, pts, o = {}) => { const mx = Math.min(...pts.map(p => p[0])), my = Math.min(...pts.map(p => p[1]))
	editor.createShape({ type: 'draw', parentId: P, x: mx, y: my, props: { segments: compressLegacySegments([{ type: 'free', points: pts.map(([x, y]) => ({ x: x - mx, y: y - my, z: 0.5 })) }]), isComplete: true, isClosed: !!o.closed, color: o.color ?? 'black', size: o.size ?? 'm', fill: o.fill ?? 'none', dash: 'draw' } }) }
const ell = (cx, cy, rx, ry, n = 32) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI * 2; return [cx + rx * Math.cos(t) * (1 + rnd() * 0.03), cy + ry * Math.sin(t) * (1 + rnd() * 0.03)] })
const arrowR = (P, x1, y, x2, color = 'black') => { stroke(P, [[x1, y], [x2, y]], { color }); stroke(P, [[x2 - 18, y - 12], [x2, y], [x2 - 18, y + 12]], { color }) }

// sizes: s m l xl · colors: black grey violet blue green orange red yellow white light-*
const txt = (P, x, y, t, o = {}) => editor.createShape({ type: 'text', parentId: P, x, y, props: { richText: toRichText(t), font: 'draw', size: o.size ?? 'm', color: o.color ?? 'black', textAlign: o.align ?? 'start', autoSize: !o.w, ...(o.w ? { w: o.w } : {}) } })
const box = (P, x, y, w, h, t, o = {}) => editor.createShape({ type: 'geo', parentId: P, x, y, props: { geo: o.geo ?? 'rectangle', w, h, color: o.color ?? 'black', fill: o.fill ?? 'none', dash: o.dash ?? 'draw', font: 'draw', size: o.size ?? 'm', labelColor: o.labelColor ?? o.color ?? 'black', richText: toRichText(t ?? '') } })
// white caption label laid over a meme; call AFTER img() so it sits on top
const tag = (P, x, y, w, t, o = {}) => box(P, x, y, w, o.h ?? 70, t, { color: 'white', fill: 'solid', dash: 'solid', labelColor: 'black', size: o.size ?? 'm' })
// I = IMG('file'); o = { w } or { h } (keeps aspect), center: x is the centre. Returns placed { x, y, w, h }.
const img = async (P, I, x, y, o = {}) => {
	const id = await helpers.createImage(I.data, { mimeType: I.mime, x: 0, y: 0, w: o.w, h: o.h })
	const { w, h } = editor.getShape(id).props
	const left = o.center ? x - w / 2 : x
	editor.reparentShapes([id], P)
	editor.updateShape({ id, type: 'image', x: left, y })
	return { x: left, y, w, h }
}

// One slide = one frame 'frame-<key>'. Rebuilding deletes and recreates it; run `layout` afterwards.
function slide(k, name, headline, o = {}) {
	const F = createShapeId('frame-' + k)
	if (editor.getShape(F)) editor.deleteShapes([F])
	editor.createShape({ id: F, type: 'frame', x: -6000, y: 0, props: { w: W, h: H, name }, meta: { key: k, title: name } })
	if (headline) txt(F, 80, 905, headline, { size: 'xl', w: W - 160, align: 'middle' })
	if (o.credit) txt(F, 60, 84, o.credit, { size: 's', color: 'grey' })
	return F }
