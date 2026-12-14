# Sona v0.2.1

Sona is a private, personal reading and listening space for articles and saved text. It combines a calm reading interface, sentence-level read-along narration, a listening queue, and a cloud-synced library.

The current app uses the original vanilla JavaScript interface, bundled into a Cloudflare Worker and deployed through OpenAI Sites. The former React/Astryx experiment is preserved separately at the `sona-astryx-v0.1.0` tag and `releases/sona-v0.1.0-astryx` branch.

## Features

- Import public article URLs through a safe same-origin extraction endpoint.
- Paste text or upload TXT, Markdown, HTML, and text-based PDF files.
- Save articles, reading positions, finished states, bookmarks, and a listening queue.
- Listen with browser voices or supported cloud narration providers.
- Follow sentence-level read-along highlighting and use seek, skip, speed, and autoplay controls.
- Sync a private library across devices with conflict-aware snapshots.
- Import and export library backups as JSON.
- Use responsive layouts on desktop and mobile.
- Display six abstract artwork themes selected from article content.

## Narration providers

Sona supports:

- On-device voices (Web Speech) — free, offline, always available.
- Google Cloud Text-to-Speech (Chirp 3 HD), called directly.
- Azure Neural voices.
- ElevenLabs.

Each cloud provider uses the app's own key from the Worker environment. A signed-in reader can save their own key for a provider in Voices; it then takes precedence for them. Keys are checked with the provider, kept only on the server, and never returned to the browser or written to `localStorage`. Generated audio is cached by provider, voice, model and passage so replays use no extra quota.

## Project structure

```text
src/
  app.js       Vanilla application interface and playback behavior
  sona-controller.js Small navigation/controller bridge
  cloud.js     Private library and narration API routes
  core.js      Shared parsing and reading utilities
  page.html    Application markup
  publications.js Publication names, sites and logos
  server.js    Cloudflare Worker routes and provider integrations
public/art/    Approved artwork source
tests/         Unit and runtime tests
build.mjs      Worker bundle and asset build
```

## Publication logos

Logos live in `src/publications.js`, one entry per publication: its name as Sona shows it, other names, web domains, homepage, a wide `wordmark` and an optional square `icon`. Paste SVG markup (fills of `currentColor` turn white on the dark background) or give an image URL. The wordmark appears above the title in the reader, on that publication's Library shelf and at the top of its sheet; the icon appears in Import's "Your sources". A publication without a logo keeps its name as text, and one without an icon gets a monogram.

More implementation detail is available in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Versioning

Sona follows [Semantic Versioning](https://semver.org/). The current version is shown at the foot of the desktop sidebar and in the ··· menu, in the browser title, and in `package.json`.

- Patch releases (`0.1.x`) contain fixes and small refinements.
- Minor releases (`0.x.0`) add backward-compatible features.
- Major releases (`x.0.0`) may introduce incompatible changes.

Release notes are recorded in [CHANGELOG.md](CHANGELOG.md).

## Local development

Requirements:

- Node.js 24
- npm

Install dependencies, build, and run the test suite. For local narration, copy `.dev.vars.example` to `.dev.vars` and add any provider keys; the preview runs as a single private owner.

```bash
npm ci
npm run build
npm test
```

Local preview has no private R2 binding; cloud providers are exercised on the hosted Site. Rebuild after source changes.

The build produces a deployable Cloudflare Worker at `dist/server/index.js`. Generated files in `dist/` are intentionally excluded from version control.

## Privacy and limitations

- Sona is designed as a personal tool; it does not include public signup, subscription, or account-management screens.
- URL extraction cannot bypass paywalls, authentication, JavaScript-only pages, or publisher blocks.
- PDF import supports documents with a text layer. Scanned PDFs require OCR before import.
- Read-along follows real sentence timings from ElevenLabs and from Google voices that accept SSML marks. Azure, Google voices without marks, and on-device voices use an estimate.
- Cloud narration consumes the configured provider's quota. Cached playback does not regenerate audio.
- iPhone playback is unlocked by the initiating gesture, and Media Session controls seek the loaded cloud audio in real seconds.

## Deployment

Sona deploys to Cloudflare Workers with `wrangler deploy`; configuration lives in `wrangler.toml` (R2 bucket `BUCKET` for library sync, saved keys and cached audio).

- Add app voice keys as secrets: `wrangler secret put GOOGLE_TTS_API_KEY`, `AZURE_TTS_KEY`, `ELEVENLABS_API_KEY` (and set `AZURE_TTS_REGION`).
- Put the site behind Cloudflare Access and set `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD`, so Sona can verify who is signed in. Cloud voices and sync are refused without a verified reader, which keeps the app's keys from being used by anyone on the internet.
- For a personal, single-reader deployment that is fully behind Access, `SONA_SINGLE_USER=1` treats every request as one owner.

Do not commit API keys or provider credentials. Runtime secrets belong in the hosting environment or the git-ignored `.dev.vars`.
