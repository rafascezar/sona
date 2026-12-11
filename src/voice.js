import {sentences} from './core.js';

// Cloud narration for Sona: Google Cloud Text-to-Speech, Azure Neural and ElevenLabs.
// Keys resolve per request: a key the signed-in user saved wins, otherwise the app's
// own key from the Worker environment. Keys never leave the server.

const privateHeaders = {'Cache-Control': 'private, no-store'};
const json = (value, status = 200) => Response.json(value, {status, headers: privateHeaders});

export const VOICE_PROVIDERS = ['google', 'azure', 'eleven'];
const NAMES = {google: 'Google', azure: 'Azure', eleven: 'ElevenLabs'};
const LEGACY_KEY_FILES = {azure: 'azure-tts-credential.json', eleven: 'eleven-credential.json'};
const ELEVEN_MODELS = ['eleven_v4_turbo', 'eleven_v4', 'eleven_v3', 'eleven_v3_conversational', 'eleven_multilingual_v2', 'eleven_flash_v2_5'];

export class VoiceError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export async function hash(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2, '0')).join('');
}

export function audioMime(bytes) {
  const ascii = (from, to) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length >= 3 && bytes[0] === 73 && bytes[1] === 68 && bytes[2] === 51) return 'audio/mpeg';
  if (bytes.length >= 2 && bytes[0] === 255 && (bytes[1] & 224) === 224) return 'audio/mpeg';
  if (bytes.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'audio/wav';
  if (bytes.length >= 4 && ascii(0, 4) === 'OggS') return 'audio/ogg';
  if (bytes.length >= 8 && ascii(4, 8) === 'ftyp') return 'audio/mp4';
  return null;
}

export function audioResponse(value, mime, request, source, cacheControl = 'private, no-store') {
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  const size = bytes.byteLength, range = request.headers.get('range');
  const headers = {'Content-Type': mime, 'Accept-Ranges': 'bytes', 'Cache-Control': cacheControl, 'X-Sona-Audio': source};
  if (!range) { headers['Content-Length'] = String(size); return new Response(bytes, {headers}); }
  const unsatisfiable = () => new Response(null, {status: 416, headers: {...headers, 'Content-Range': 'bytes */' + size}});
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match) return unsatisfiable();
  let start = match[1] ? Number(match[1]) : null, end = match[2] ? Number(match[2]) : null;
  if (start === null) {
    if (!Number.isInteger(end) || end <= 0) return unsatisfiable();
    start = Math.max(0, size - end); end = size - 1;
  } else end = end === null ? size - 1 : Math.min(end, size - 1);
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start >= size || end < start) return unsatisfiable();
  const part = bytes.slice(start, end + 1);
  return new Response(part, {status: 206, headers: {...headers, 'Content-Length': String(part.byteLength), 'Content-Range': `bytes ${start}-${end}/${size}`}});
}

function decodeBase64(value) {
  const raw = atob(value), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

// Where each sentence of a passage starts, as character offsets into the passage text.
export function sentenceOffsets(text) {
  const parts = sentences(text), offsets = [];
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    offsets.push(at < 0 ? from : at);
    from = (at < 0 ? from : at) + part.length;
  }
  return {parts, offsets};
}

// Google voice families that refused SSML marks, so we stop asking for timings for them.
const googleWithoutMarks = new Set();
const googleFamily = voice => (voice.match(/Chirp3-HD|Chirp-HD|Neural2|Wavenet|Studio|Standard|Journey|Polyglot|News|Casual/) || [voice])[0];

const xmlEscape = s => s.replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[c]));
const localeOf = voice => voice.split('-').slice(0, 2).join('-');

async function providerFailure(provider, response) {
  let detail = '';
  try { const body = await response.json(); detail = body.error?.message || body.detail?.message || body.detail?.status || body.message || ''; } catch {}
  if (response.status === 401 || response.status === 403) {
    const hint = {
      google: ' Check that the Cloud Text-to-Speech API is enabled for this key.',
      azure: ' Check the Speech resource key and its region.',
      eleven: ' The key needs Voices read, Models read and Text to Speech access.',
    }[provider];
    return new VoiceError(NAMES[provider] + ' rejected this key.' + hint, 400);
  }
  if (response.status === 429) return new VoiceError(NAMES[provider] + ' quota or rate limit reached. Try again shortly or choose another voice.', 429);
  return new VoiceError(detail ? NAMES[provider] + ': ' + String(detail).slice(0, 200) : NAMES[provider] + ' could not complete the request.', 502);
}

const timeout = ms => AbortSignal.timeout(ms);

const providers = {
  google: {
    async voices(credential) {
      const res = await fetch('https://texttospeech.googleapis.com/v1/voices', {headers: {'X-Goog-Api-Key': credential.key}, signal: timeout(20000)});
      if (!res.ok) throw await providerFailure('google', res);
      const all = (await res.json()).voices || [];
      let list = all.filter(v => /Chirp3-HD/.test(v.name));
      if (!list.length) list = all.filter(v => /Neural2|Wavenet|Studio/.test(v.name));
      return {voices: list.map(v => ({
        id: v.name,
        name: v.name.split('-').pop(),
        language: (v.languageCodes || [])[0] || localeOf(v.name),
        gender: /^(MALE|FEMALE)$/.test(v.ssmlGender || '') ? v.ssmlGender.toLowerCase() : '',
      }))};
    },
    async speak(credential, job) {
      const family = googleFamily(job.voice);
      if (!googleWithoutMarks.has(family)) {
        const {parts} = sentenceOffsets(job.text);
        const ssml = '<speak>' + parts.map((part, i) => `<mark name="s${i}"/>${xmlEscape(part)}`).join(' ') + '</speak>';
        const marked = await fetch('https://texttospeech.googleapis.com/v1beta1/text:synthesize', {
          method: 'POST',
          headers: {'X-Goog-Api-Key': credential.key, 'Content-Type': 'application/json'},
          body: JSON.stringify({input: {ssml}, voice: {languageCode: localeOf(job.voice), name: job.voice}, audioConfig: {audioEncoding: 'MP3'}, enableTimePointing: ['SSML_MARK']}),
          signal: timeout(40000),
        });
        if (marked.ok) {
          const data = await marked.json();
          if (!data.audioContent) throw new VoiceError('Google returned no audio for this passage.', 502);
          const at = new Map((data.timepoints || []).map(t => [t.markName, Number(t.timeSeconds)]));
          const starts = parts.map((_, i) => i === 0 ? (at.get('s0') ?? 0) : at.get('s' + i));
          return {bytes: decodeBase64(data.audioContent), timing: starts.every(Number.isFinite) ? starts : null};
        }
        if (marked.status !== 400) throw await providerFailure('google', marked);
        googleWithoutMarks.add(family);
      }
      const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
        method: 'POST',
        headers: {'X-Goog-Api-Key': credential.key, 'Content-Type': 'application/json'},
        body: JSON.stringify({input: {text: job.text}, voice: {languageCode: localeOf(job.voice), name: job.voice}, audioConfig: {audioEncoding: 'MP3'}}),
        signal: timeout(40000),
      });
      if (!res.ok) throw await providerFailure('google', res);
      const data = await res.json();
      if (!data.audioContent) throw new VoiceError('Google returned no audio for this passage.', 502);
      return {bytes: decodeBase64(data.audioContent), timing: null};
    },
  },
  azure: {
    async voices(credential) {
      const res = await fetch(`https://${credential.region}.tts.speech.microsoft.com/cognitiveservices/voices/list`, {headers: {'Ocp-Apim-Subscription-Key': credential.key}, signal: timeout(20000)});
      if (!res.ok) throw await providerFailure('azure', res);
      const list = (await res.json()).filter(v => /Neural/i.test(v.Name || ''));
      if (!list.length) throw new VoiceError('No Neural voices were returned for this Speech resource.', 400);
      return {voices: list.map(v => ({id: v.ShortName, name: v.DisplayName, language: v.Locale, gender: String(v.Gender || '').toLowerCase()}))};
    },
    async speak(credential, job) {
      const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${localeOf(job.voice)}"><voice name="${job.voice}">${xmlEscape(job.text)}</voice></speak>`;
      const res = await fetch(`https://${credential.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: {'Ocp-Apim-Subscription-Key': credential.key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3'},
        body: ssml,
        signal: timeout(40000),
      });
      if (!res.ok) throw await providerFailure('azure', res);
      return {bytes: new Uint8Array(await res.arrayBuffer()), timing: null};
    },
  },
  eleven: {
    async voices(credential) {
      const call = path => fetch('https://api.elevenlabs.io' + path, {headers: {'xi-api-key': credential.key}, signal: timeout(20000)});
      const [vr, mr] = await Promise.all([call('/v2/voices?page_size=100'), call('/v1/models')]);
      if (!vr.ok) throw await providerFailure('eleven', vr);
      const models = mr.ok ? (await mr.json()).filter(m => m.can_do_text_to_speech).map(m => ({id: m.model_id, name: m.name})) : [];
      return {
        voices: ((await vr.json()).voices || []).map(v => ({
          id: v.voice_id, name: v.name, category: v.category || '', language: v.labels?.language || '', gender: v.labels?.gender || '',
          description: [v.labels?.accent, v.labels?.description].filter(Boolean).join(' · ') || String(v.description || '').slice(0, 90),
        })).sort((x, y) => (y.category === 'premade') - (x.category === 'premade')),
        models,
      };
    },
    async speak(credential, job) {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(job.voice)}/with-timestamps?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: {'xi-api-key': credential.key, 'Content-Type': 'application/json'},
        body: JSON.stringify({text: job.text, model_id: job.model, previous_text: job.previous || undefined, next_text: job.next || undefined, voice_settings: {stability: .5, similarity_boost: .8, use_speaker_boost: true}}),
        signal: timeout(40000),
      });
      if (!res.ok) throw await providerFailure('eleven', res);
      const data = await res.json();
      if (!data.audio_base64) throw new VoiceError('ElevenLabs returned no audio for this passage.', 502);
      const times = data.alignment?.character_start_times_seconds;
      let timing = null;
      if (Array.isArray(times) && times.length) {
        const {offsets} = sentenceOffsets(job.text);
        const starts = offsets.map(o => { let k = o; while (k < job.text.length - 1 && /\s/.test(job.text[k])) k++; return Number(times[k]); });
        timing = starts.every(Number.isFinite) ? starts : null;
      }
      return {bytes: decodeBase64(data.audio_base64), timing};
    },
  },
};

function appCredential(env, provider) {
  if (provider === 'google' && env.GOOGLE_TTS_API_KEY) return {key: env.GOOGLE_TTS_API_KEY};
  if (provider === 'azure' && env.AZURE_TTS_KEY) return {key: env.AZURE_TTS_KEY, region: String(env.AZURE_TTS_REGION || 'eastus').toLowerCase()};
  if (provider === 'eleven' && env.ELEVENLABS_API_KEY) return {key: env.ELEVENLABS_API_KEY};
  return null;
}

async function userCredential(store, prefix, provider) {
  for (const name of ['voice-keys/' + provider + '.json', LEGACY_KEY_FILES[provider]].filter(Boolean)) {
    const file = await store.get(prefix + name);
    if (!file) continue;
    try { const saved = await file.json(); if (saved?.key) return saved; } catch {}
  }
  return null;
}

async function credentialFor(env, store, prefix, provider) {
  const user = await userCredential(store, prefix, provider);
  if (user) return {...user, source: 'user'};
  const app = appCredential(env, provider);
  return app ? {...app, source: 'app'} : null;
}

const missingKey = provider => json({error: `Add ${/^[AEIOU]/.test(NAMES[provider]) ? 'an' : 'a'} ${NAMES[provider]} key in Voices to use these voices.`}, 428);

export async function voiceRoute(request, env, ctx, {prefix, store, url}) {
  const path = url.pathname, method = request.method;
  if (!path.startsWith('/api/voice/')) return null;

  if (path === '/api/voice/status' && method === 'GET') {
    const status = {};
    for (const id of VOICE_PROVIDERS) {
      const user = await userCredential(store, prefix, id), app = appCredential(env, id);
      status[id] = {ready: !!(user || app), source: user ? 'user' : app ? 'app' : null, hasAppKey: !!app, hasUserKey: !!user};
      if (id === 'azure') status[id].region = (user || app)?.region || null;
    }
    return json({providers: status, storage: env.BUCKET ? 'persistent' : 'memory', singleOwner: env.SONA_SINGLE_USER === '1'});
  }

  if (path === '/api/voice/voices' && method === 'GET') {
    const id = url.searchParams.get('provider');
    if (!VOICE_PROVIDERS.includes(id)) return json({error: 'Unknown voice provider.'}, 400);
    const credential = await credentialFor(env, store, prefix, id);
    if (!credential) return missingKey(id);
    return json(await providers[id].voices(credential));
  }

  if (path === '/api/voice/key' && method === 'POST') {
    const body = await request.json(), id = body.provider;
    if (!VOICE_PROVIDERS.includes(id)) return json({error: 'Unknown voice provider.'}, 400);
    const key = typeof body.key === 'string' ? body.key.trim() : '';
    if (key.length < 15 || key.length > 500) return json({error: `Enter a valid ${NAMES[id]} key.`}, 400);
    const credential = {key};
    if (id === 'azure') {
      const region = String(body.region || '').trim().toLowerCase();
      if (!/^[a-z0-9-]{2,30}$/.test(region)) return json({error: 'Enter the Azure Speech resource region, for example eastus.'}, 400);
      credential.region = region;
    }
    await providers[id].voices(credential);
    await store.put(prefix + 'voice-keys/' + id + '.json', JSON.stringify({...credential, savedAt: Date.now()}), {httpMetadata: {contentType: 'application/json'}});
    if (LEGACY_KEY_FILES[id]) await store.delete(prefix + LEGACY_KEY_FILES[id]);
    return json({ready: true, source: 'user'});
  }

  if (path === '/api/voice/key' && method === 'DELETE') {
    const id = url.searchParams.get('provider');
    if (!VOICE_PROVIDERS.includes(id)) return json({error: 'Unknown voice provider.'}, 400);
    await store.delete(prefix + 'voice-keys/' + id + '.json');
    if (LEGACY_KEY_FILES[id]) await store.delete(prefix + LEGACY_KEY_FILES[id]);
    const app = appCredential(env, id);
    return json({ready: !!app, source: app ? 'app' : null});
  }

  if (path === '/api/voice/prepare' && method === 'POST') {
    const body = await request.json(), id = body.provider;
    if (!VOICE_PROVIDERS.includes(id)) return json({error: 'Unknown voice provider.'}, 400);
    const voice = String(body.voice || '');
    if (!/^[A-Za-z0-9_.-]{2,120}$/.test(voice)) return json({error: 'Choose a voice first.'}, 400);
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text || text.length > 8000) return json({error: 'This passage is empty or too long to narrate.'}, 400);
    if (!(await credentialFor(env, store, prefix, id))) return missingKey(id);
    const previous = String(body.previous || '').slice(-600), next = String(body.next || '').slice(0, 600);
    const model = id === 'eleven' ? (ELEVEN_MODELS.includes(body.model) ? body.model : 'eleven_multilingual_v2') : '';
    const audioKey = prefix + 'audio/' + await hash(JSON.stringify([id, voice, model, text, previous, next]));
    const ticket = crypto.randomUUID();
    await store.put(prefix + 'tickets/' + ticket + '.json', JSON.stringify({provider: id, voice, model, text, previous, next, audioKey, expires: Date.now() + 15 * 60000}), {httpMetadata: {contentType: 'application/json'}});
    return json({url: '/api/voice/audio?ticket=' + ticket, characters: text.length});
  }

  if (path === '/api/voice/audio' && method === 'GET') {
    const ticket = url.searchParams.get('ticket');
    if (!/^[\da-f-]{36}$/.test(ticket || '')) return json({error: 'Invalid audio request.'}, 400);
    const stored = await store.get(prefix + 'tickets/' + ticket + '.json');
    if (!stored) return json({error: 'Audio request expired. Press play again.'}, 404);
    const job = await stored.json();
    if (job.expires < Date.now()) return json({error: 'Audio request expired. Press play again.'}, 410);
    const cached = await store.get(job.audioKey);
    if (cached) {
      const bytes = new Uint8Array(await new Response(cached.body).arrayBuffer()), mime = audioMime(bytes);
      if (mime) return audioResponse(bytes, mime, request, 'cached', 'private, max-age=3600');
      await store.delete(job.audioKey);
    }
    const credential = await credentialFor(env, store, prefix, job.provider);
    if (!credential) return missingKey(job.provider);
    const {bytes, timing} = await providers[job.provider].speak(credential, job);
    const mime = audioMime(bytes);
    if (timing) await store.put(job.audioKey + '.timing', JSON.stringify({starts: timing}), {httpMetadata: {contentType: 'application/json'}});
    if (!mime) throw new VoiceError(NAMES[job.provider] + ' returned audio Sona cannot play.', 502);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const saving = store.put(job.audioKey, buffer, {httpMetadata: {contentType: mime}}).catch(() => {});
    if (ctx?.waitUntil) ctx.waitUntil(saving); else await saving;
    return audioResponse(bytes, mime, request, 'generated');
  }

  if (path === '/api/voice/timing' && method === 'GET') {
    const ticket = url.searchParams.get('ticket');
    if (!/^[\da-f-]{36}$/.test(ticket || '')) return json({error: 'Invalid timing request.'}, 400);
    const stored = await store.get(prefix + 'tickets/' + ticket + '.json');
    if (!stored) return json({starts: null}, 404);
    const timing = await store.get((await stored.json()).audioKey + '.timing');
    return timing ? json(await timing.json()) : json({starts: null}, 404);
  }

  return json({error: 'Not found'}, 404);
}
