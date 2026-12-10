import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudRoute} from '../src/cloud.js';

class Bucket {
  constructor() { this.items = new Map(); this.rev = 0; }
  async get(k) { const x = this.items.get(k); return x ? {etag: x.etag, json: async () => JSON.parse(typeof x.value === 'string' ? x.value : new TextDecoder().decode(x.value)), body: new Blob([x.value]).stream()} : null; }
  async put(k, v) { this.items.set(k, {value: v, etag: String(++this.rev)}); return {etag: String(this.rev)}; }
  async delete(k) { this.items.delete(k); }
}

const origin = 'https://sona.test';
const req = (path, method = 'GET', body, user = 'reader-1') => new Request(origin + path, {
  method,
  headers: {...(user ? {'oai-authenticated-user-id': user} : {}), ...(method !== 'GET' ? {Origin: origin, 'Content-Type': 'application/json'} : {})},
  body: body ? JSON.stringify(body) : undefined,
});
const baseEnv = extra => ({BUCKET: new Bucket(), TRUST_OAI_HEADERS: '1', ...extra});
const mp3 = new Uint8Array([73, 68, 51, 4, 0, 0]);

async function withFetch(handler, fn) {
  const previous = globalThis.fetch;
  globalThis.fetch = handler;
  try { return await fn(); } finally { globalThis.fetch = previous; }
}

test('voice routes need a verified reader; spoofed platform headers are ignored by default', async () => {
  const anonymous = await cloudRoute(req('/api/voice/status', 'GET', null, null), baseEnv());
  assert.equal(anonymous.status, 401);
  const spoofed = await cloudRoute(req('/api/voice/status'), {BUCKET: new Bucket()});
  assert.equal(spoofed.status, 401);
  const owner = await cloudRoute(req('/api/voice/status', 'GET', null, null), {SONA_SINGLE_USER: '1'});
  assert.equal(owner.status, 200);
  assert.equal((await owner.json()).storage, 'memory');
});

test('status reports app keys, and a saved user key overrides without ever being echoed', async () => {
  const env = baseEnv({GOOGLE_TTS_API_KEY: 'app-google-key-123456', ELEVENLABS_API_KEY: 'app-eleven-key-123456'});
  let status = await (await cloudRoute(req('/api/voice/status'), env)).json();
  assert.deepEqual([status.providers.google.source, status.providers.azure.source, status.providers.eleven.source], ['app', null, 'app']);
  await withFetch(async (url, options) => {
    assert.match(String(url), /texttospeech\.googleapis\.com\/v1\/voices/);
    assert.equal(new Headers(options.headers).get('X-Goog-Api-Key'), 'my-own-google-key-7890');
    return Response.json({voices: [{name: 'en-US-Chirp3-HD-Aoede', languageCodes: ['en-US'], ssmlGender: 'FEMALE'}]});
  }, async () => {
    const saved = await cloudRoute(req('/api/voice/key', 'POST', {provider: 'google', key: 'my-own-google-key-7890'}), env);
    assert.equal(saved.status, 200);
    assert.ok(!(await saved.text()).includes('my-own-google-key'));
  });
  status = await (await cloudRoute(req('/api/voice/status'), env)).json();
  assert.equal(status.providers.google.source, 'user');
  const other = await (await cloudRoute(req('/api/voice/status', 'GET', null, 'reader-2'), env)).json();
  assert.equal(other.providers.google.source, 'app');
  const removed = await cloudRoute(req('/api/voice/key?provider=google', 'DELETE'), env);
  assert.deepEqual(await removed.json(), {ready: true, source: 'app'});
});

test('Google voices come straight from Google and list Chirp 3 HD by short name', async () => {
  const env = baseEnv({GOOGLE_TTS_API_KEY: 'app-google-key-123456'});
  await withFetch(async () => Response.json({voices: [
    {name: 'en-US-Chirp3-HD-Aoede', languageCodes: ['en-US'], ssmlGender: 'FEMALE'},
    {name: 'en-US-Standard-A', languageCodes: ['en-US'], ssmlGender: 'MALE'},
  ]}), async () => {
    const data = await (await cloudRoute(req('/api/voice/voices?provider=google'), env)).json();
    assert.deepEqual(data.voices, [{id: 'en-US-Chirp3-HD-Aoede', name: 'Aoede', language: 'en-US', gender: 'female'}]);
  });
});

test('a passage is prepared from text the reader sends, synthesised once, then served from cache with byte ranges', async () => {
  const env = baseEnv({GOOGLE_TTS_API_KEY: 'app-google-key-123456'});
  const prep = await cloudRoute(req('/api/voice/prepare', 'POST', {provider: 'google', voice: 'en-US-Chirp3-HD-Aoede', text: 'One thoughtful sentence.', previous: '', next: 'Another.'}), env);
  assert.equal(prep.status, 200);
  const {url} = await prep.json();
  let calls = 0;
  await withFetch(async (target, options) => {
    calls++;
    assert.match(String(target), /text:synthesize$/);
    const body = JSON.parse(options.body);
    assert.equal(body.voice.languageCode, 'en-US');
    assert.equal(body.input.text, 'One thoughtful sentence.');
    return Response.json({audioContent: Buffer.from(mp3).toString('base64')});
  }, async () => {
    const pending = [];
    const first = await cloudRoute(req(url), env, {waitUntil: p => pending.push(p)});
    assert.equal(first.headers.get('X-Sona-Audio'), 'generated');
    assert.equal(first.headers.get('Content-Type'), 'audio/mpeg');
    await Promise.all(pending);
    const ranged = await cloudRoute(new Request(origin + url, {headers: {'oai-authenticated-user-id': 'reader-1', Range: 'bytes=0-2'}}), env);
    assert.equal(ranged.status, 206);
    assert.equal(ranged.headers.get('X-Sona-Audio'), 'cached');
    assert.deepEqual([...new Uint8Array(await ranged.arrayBuffer())], [73, 68, 51]);
  });
  assert.equal(calls, 1);
  assert.equal((await cloudRoute(req(url, 'GET', null, 'reader-2'), env)).status, 404);
});

test('missing keys, bad input and provider refusals come back as clear errors', async () => {
  const env = baseEnv();
  assert.equal((await cloudRoute(req('/api/voice/prepare', 'POST', {provider: 'azure', voice: 'en-US-JennyNeural', text: 'Hello there.'}), env)).status, 428);
  assert.equal((await cloudRoute(req('/api/voice/prepare', 'POST', {provider: 'google', voice: 'bad voice!', text: 'Hi.'}), env)).status, 400);
  assert.equal((await cloudRoute(req('/api/voice/prepare', 'POST', {provider: 'lire', voice: 'x-voice', text: 'Hi.'}), env)).status, 400);
  await withFetch(async () => new Response('{}', {status: 403}), async () => {
    const r = await cloudRoute(req('/api/voice/key', 'POST', {provider: 'eleven', key: 'rejected-key-1234567'}), env);
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /ElevenLabs rejected this key/);
  });
});

test('Azure uses its region and speaks with SSML; ElevenLabs passes model and context', async () => {
  const env = baseEnv({AZURE_TTS_KEY: 'app-azure-key-1234567', AZURE_TTS_REGION: 'CanadaCentral', ELEVENLABS_API_KEY: 'app-eleven-key-123456'});
  const seen = [];
  await withFetch(async (target, options) => { seen.push({target: String(target), body: options.body}); return new Response(mp3); }, async () => {
    for (const body of [
      {provider: 'azure', voice: 'en-US-JennyNeural', text: 'Tea & toast.'},
      {provider: 'eleven', voice: 'voice123', model: 'eleven_flash_v2_5', text: 'Middle sentence.', previous: 'Before.', next: 'After.'},
    ]) {
      const {url} = await (await cloudRoute(req('/api/voice/prepare', 'POST', body), env)).json();
      assert.equal((await cloudRoute(req(url), env)).status, 200);
    }
  });
  assert.match(seen[0].target, /^https:\/\/canadacentral\.tts\.speech\.microsoft\.com/);
  assert.match(seen[0].body, /Tea &amp; toast\./);
  const eleven = JSON.parse(seen[1].body);
  assert.equal(eleven.model_id, 'eleven_flash_v2_5');
  assert.equal(eleven.previous_text, 'Before.');
});

test('keys saved by the earlier version are still honoured', async () => {
  const env = baseEnv();
  const {createHash} = await import('node:crypto');
  const prefix = 'users/' + createHash('sha256').update('reader-1').digest('hex') + '/';
  await env.BUCKET.put(prefix + 'eleven-credential.json', JSON.stringify({key: 'legacy-eleven-key-123'}));
  const status = await (await cloudRoute(req('/api/voice/status'), env)).json();
  assert.equal(status.providers.eleven.source, 'user');
});
