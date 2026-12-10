# Architecture

## Runtime

Sona is a Cloudflare Worker application assembled with esbuild. The build embeds the frontend assets and approved artwork into `dist/server/index.js`, which exposes both the application shell and server API routes.

The frontend uses React 19 and Astryx. `main.jsx` owns the application shell, page regions, layers and navigation. All visual components use the generated Sona Astryx theme. There is no hidden legacy DOM renderer or separate production asset server.

`sona-engine.js` owns persistence, imports, cloud synchronization, speech and audio resources. It starts explicitly after React mounts and publishes immutable snapshots through `sona-controller.js`; React sends semantic commands through the same controller. API keys and audio tickets are excluded from public snapshots. Notifications and deletion confirmation are rendered through Astryx layers.

## Library and synchronization

The browser keeps a local library for fast startup and offline-tolerant reading. Signed-in users can synchronize private snapshots through per-user R2 storage.

Synchronization uses:

- optimistic snapshot revisions;
- per-article update timestamps;
- deletion tombstones; and
- a merge step for concurrent device changes.

An existing local library is uploaded on the first successful cloud connection. Users can also export and import a JSON backup.

## Content import

Public article URLs are fetched by the Worker and extracted with Mozilla Readability. Redirect targets are validated to prevent unsafe network access. The browser can also ingest pasted text and TXT, Markdown, HTML, or text-based PDF files.

PDF.js is loaded on demand for PDF parsing. Scanned documents are outside the current scope.

## Narration

The playback layer supports browser speech and server-generated audio.

Cloud providers prepare sentence-aligned passages and issue short-lived private audio tickets. The browser uses `HTMLAudioElement` for playback and the Media Session API where available. Read-along uses real sentence start times when the provider reports them: ElevenLabs character alignment (`/with-timestamps`) and Google SSML marks (`v1beta1`, `enableTimePointing`). Voice families that reject marks are remembered and use plain synthesis. Timings are stored beside the cached audio and served from `GET /api/voice/timing?ticket=`; the player uses them for highlighting and tap-to-seek. Azure over REST, unmarked Google voices and device speech fall back to a length-based estimate.

Generated audio is stored under content-addressed cache keys derived from provider, voice, model, and text context.

All cloud narration goes through `src/voice.js`, one set of routes for every provider:

- `GET /api/voice/status` — which providers are ready and whether each uses the app's key or the reader's own.
- `GET /api/voice/voices?provider=` — the provider's voice list (and ElevenLabs models).
- `POST`/`DELETE /api/voice/key` — check and save, or remove, the reader's own key.
- `POST /api/voice/prepare` — the browser sends the passage text (split by `speechChunk` in `core.js`), so narration no longer waits for cloud sync; returns a short-lived private ticket.
- `GET /api/voice/audio?ticket=` — synthesises once, caches, and serves with byte ranges for Safari.

Key resolution is per request: the reader's saved key, otherwise the app key from the Worker environment (`GOOGLE_TTS_API_KEY`, `AZURE_TTS_KEY` + `AZURE_TTS_REGION`, `ELEVENLABS_API_KEY`). Keys saved by the previous version are still read.

### Google Cloud

Google Cloud Text-to-Speech is called directly with the key in the `X-Goog-Api-Key` header. Chirp 3 HD voices are listed first; Neural2, WaveNet and Studio are the fallback if a project has no Chirp access.

### Azure Neural

Azure synthesises SSML in the key's region. Azure's free tier permits only one concurrent synthesis request.

### ElevenLabs

ElevenLabs voices and models are discovered from the account. Sona passes the chosen model plus the surrounding sentences as context, and streams MP3 output.

### Identity and storage

Cloud routes need a verified reader. On Cloudflare, Sona verifies the Cloudflare Access JWT (`CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`); `SONA_SINGLE_USER=1` treats every request as one owner for personal deployments and the local preview. Platform user headers are ignored unless `TRUST_OAI_HEADERS=1`. R2 holds the library, saved keys, tickets and audio; without R2 (local preview) voice data is kept in memory.

## Credential handling

Provider keys are submitted over HTTPS, validated server-side, and stored only in private server storage with encryption at rest. They are never returned to the frontend or persisted in browser storage.

No credentials should be committed to this repository. Deployment-specific values belong in the hosting environment.

## Artwork

The approved source artwork is stored at `public/art/approved.png`. Six theme crops—technology, care, landscape, growth, connection, and discovery—are selected by a lightweight keyword heuristic and served through SVG view boxes.

## Verification

Run:

```bash
npm run build
npm test
npm run astryx:doctor
```

The automated suite covers shared core functions, cloud synchronization, the voice routes for every provider, server routes, the independent engine and the actual React entry in a DOM harness. That harness has no layout engine. Audible playback, lock-screen controls, Bluetooth routing and background interruption recovery still require physical-device checks. The user confirmed cloud playback in Chrome on iPhone at v0.7.2; later engine refactors need the same confirmation.
