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
  const prep = await cloudRoute(req('/api/voice/prepare', 'POST', {provider: 'google', voice: 'en-US-Neural2-C', text: 'One thoughtful sentence.', previous: '', next: 'Another.'}), env);
  assert.equal(prep.status, 200);
  const {url} = await prep.json();
  let calls = 0;
  await withFetch(async (target, options) => {
    calls++;
    assert.match(String(target), /v1beta1\/text:synthesize$/);
    const body = JSON.parse(options.body);
    assert.equal(body.voice.languageCode, 'en-US');
    assert.equal(body.input.ssml, '<speak><mark name="s0"/>One thoughtful sentence.</speak>');
    return Response.json({audioContent: Buffer.from(mp3).toString('base64'), timepoints: [{markName: 's0', timeSeconds: 0}]});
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
  await withFetch(async (target, options) => { seen.push({target: String(target), body: options.body}); return /with-timestamps/.test(String(target)) ? Response.json({audio_base64: Buffer.from(mp3).toString('base64'), alignment: null}) : new Response(mp3); }, async () => {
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
const timingFor = async (env, url) => (await cloudRoute(req(url.replace('/audio?', '/timing?')), env));

test('Google marks give exact sentence start times, kept with the cached audio', async () => {
  const env = baseEnv({GOOGLE_TTS_API_KEY: 'app-google-key-123456'});
  const {url} = await (await cloudRoute(req('/api/voice/prepare', 'POST', {provider: 'google', voice: 'en-GB-Wavenet-B', text: 'First idea. Dr. Smith agreed. Then silence.'}), env)).json();
  await withFetch(async (target, options) => {
    const ssml = JSON.parse(options.body).input.ssml;
    assert.equal(ssml, '<speak><mark name="s0"/>First idea. <mark name="s1"/>Dr. Smith agreed. <mark name="s2"/>Then silence.</speak>');
    return Response.json({audioContent: Buffer.from(mp3).toString('base64'), timepoints: [{markName: 's1', timeSeconds: 1.25}, {markName: 's2', timeSeconds: 2.9}]});
  }, async () => { assert.equal((await cloudRoute(req(url), env)).status, 200); });
  assert.deepEqual(await (await timingFor(env, url)).json(), {starts: [0, 1.25, 2.9]});
});

test('a Google voice that refuses marks falls back to plain text and the estimate', async () => {
  const env = baseEnv({GOOGLE_TTS_API_KEY: 'app-google-key-123456'});
  const calls = [];
  await withFetch(async (target, options) => {
    calls.push(String(target));
    if (/v1beta1/.test(String(target))) return Response.json({error: {message: 'SSML is not supported for this voice.'}}, {status: 400});
    assert.equal(JSON.parse(options.body).input.text, 'Plain speech here.');
    return Response.json({audioContent: Buffer.from(mp3).toString('base64')});
  }, async () => {
    for (const text of ['Plain speech here.', 'Plain speech here.']) {
      const {url} = await (await cloudRoute(req('/api/voice/prepare', 'POST', {provider: 'google', voice: 'en-US-Chirp3-HD-Charon', text}), env)).json();
      assert.equal((await cloudRoute(req(url), env)).status, 200);
      assert.equal((await timingFor(env, url)).status, 404);
      env.BUCKET = new Bucket();
    }
  });
  assert.deepEqual(calls.map(c => /v1beta1/.test(c) ? 'marks' : 'plain'), ['marks', 'plain', 'plain']);
});

test('ElevenLabs character timings become sentence start times', async () => {
  const env = baseEnv({ELEVENLABS_API_KEY: 'app-eleven-key-123456'});
  const text = 'Hi there. Bye now.';
  const {url} = await (await cloudRoute(req('/api/voice/prepare', 'POST', {provider: 'eleven', voice: 'voice123', text}), env)).json();
  const times = [...text].map((_, i) => i * 0.1);
  await withFetch(async target => {
    assert.match(String(target), /with-timestamps/);
    return Response.json({audio_base64: Buffer.from(mp3).toString('base64'), alignment: {characters: [...text], character_start_times_seconds: times}});
  }, async () => { assert.equal((await cloudRoute(req(url), env)).status, 200); });
  const {starts} = await (await timingFor(env, url)).json();
  assert.deepEqual(starts.map(n => Math.round(n * 10) / 10), [0, 1]);
});
