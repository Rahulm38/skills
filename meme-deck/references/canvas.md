# Canvas workflow

Open a saved local `.tldraw` file and select the page where the deck belongs. Run commands from the installed skill folder or give the full path to `scripts/run.mjs`. The runner reads the app's per-launch connection settings locally. Set `TLDRAW_SERVER_JSON` when the local app uses a different settings path.

## Initialize the deck

```sh
node scripts/run.mjs init talk/deck.json 'My talk.tldraw'
```

`doc` accepts the exact open file name, path, or document ID. Slide keys use lowercase letters, digits and hyphens. List each key once in `order` or `parked`.

```json
{ "doc": "My talk.tldraw", "order": ["start", "evidence", "close"], "parked": ["alternate"] }
```

The runner arranges ordered slides in rows of eight and places parked slides above the presentation. It exports a 1920 × 1080 PNG per slide in `order`.

## Author a slide

Save this example as `talk/slides/start.js`. Put the artwork at `talk/assets/checklist.png`.

```js
const frame = slide('start', 'The checklist', 'the shortcut was writing it down', { credit: 'Illustration by the speaker' })
const image = await img(frame, IMG('checklist.png'), 960, 160, { h: 600, center: true })
tag(frame, image.x + 20, image.y + 20, 420, 'the third time we forgot', { size: 's' })
```

- `slide` creates the frame, headline, and optional credit. Match the key to the slide filename.
- `IMG` resolves a literal PNG or JPEG filename against the deck folder and its `assets/` folder. `img` imports it into tldraw's asset store and returns frame-relative bounds. Await it before adding image captions with `tag`.
- The helper library also supplies `txt`, `box`, `stroke`, `ell`, and `arrowR`. Frame dimensions `W` and `H` are already defined.
- Build the image before its tags so the labels sit above it. Use an opaque redaction on a flattened image for private names, numbers, or IDs. Import only the sanitized copy.

## Finding images

Use original artwork, user-supplied images, or templates with suitable rights. The optional helper searches Imgflip's popular-template catalog by name and prints the source URL. Use the `get` command only after you've selected a source you can use. Check the provider's documentation for its catalog and terms. [Imgflip API](https://imgflip.com/api)

```sh
node scripts/meme.mjs search 'two buttons'
node scripts/meme.mjs get '<jpeg-url-from-search>' talk/assets/choice.jpg
```

## Build and verify

```sh
node scripts/run.mjs build talk/deck.json start
node scripts/run.mjs shot talk/deck.json start
node scripts/run.mjs check talk/deck.json
node scripts/run.mjs export talk/deck.json
```

Use `build ... all` for all slides in `order`. Use `layout` after reordering or parking slides. `shot` prints the local screenshot path. Inspect that image for overlap or overflow after each substantive edit, then review `export/index.html` for the whole deck. Use the running app to edit the canvas. Its `/readme` endpoint documents the installed local API.
