#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const [command, ...args] = process.argv.slice(2)
const usage = 'Use: node meme.mjs search <words> | get <https-image-url> <destination.png-or-jpg>'

try {
	if (command === 'search') {
		const words = args.join(' ').toLowerCase().trim().split(/\s+/)
		const response = await fetch('https://api.imgflip.com/get_memes', { signal: AbortSignal.timeout(15000) })
		if (!response.ok) throw new Error(`Imgflip returned HTTP ${response.status}`)
		const result = await response.json()
		if (!result.success || !Array.isArray(result.data?.memes)) throw new Error('Imgflip did not return a template catalog.')
		for (const meme of result.data.memes.filter(meme => words.every(word => meme.name.toLowerCase().includes(word)))) {
			console.log(`${meme.width}x${meme.height}\t${meme.name}\t${meme.url}`)
		}
	} else if (command === 'get' && args.length === 2) {
		const [source, output] = args
		const url = new URL(source)
		const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' }[path.extname(output).toLowerCase()]
		if (url.protocol !== 'https:' || !mime) throw new Error(usage)
		const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
		if (!response.ok) throw new Error(`Image download returned HTTP ${response.status}`)
		const contentType = response.headers.get('content-type')?.split(';')[0]
		if (contentType !== mime) throw new Error(`Choose the extension for the returned image type: ${contentType ?? 'unknown'}.`)
		fs.mkdirSync(path.dirname(output), { recursive: true })
		fs.writeFileSync(output, Buffer.from(await response.arrayBuffer()), { flag: 'wx' })
		console.log(`Saved ${output}`)
	} else {
		throw new Error(usage)
	}
} catch (error) {
	console.error(error.message)
	process.exitCode = 1
}
