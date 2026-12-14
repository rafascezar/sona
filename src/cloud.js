import {validArticle, speechChunk} from './core.js';
import {voiceRoute, VoiceError, hash} from './voice.js';

export {speechChunk};

const privateHeaders = {'Cache-Control': 'private, no-store'};
const json = (value, status = 200) => Response.json(value, {status, headers: privateHeaders});

export function mergeStates(local, remote) {
  const map = new Map();
  const deleted = {...(remote.deleted || {})};
  for (const [id, at] of Object.entries(local.deleted || {})) deleted[id] = Math.max(deleted[id] || 0, Number(at) || 0);
  for (const a of [...(remote.articles || []), ...(local.articles || [])]) {
    if (!validArticle(a) || !a.id) continue;
    if ((deleted[a.id] || 0) >= (a.updatedAt || a.added || 1)) continue;
    const old = map.get(a.id);
    if (!old || (a.updatedAt || a.added || 0) >= (old.updatedAt || old.added || 0)) map.set(a.id, a);
  }
  const recent = (local.updatedAt || 0) >= (remote.updatedAt || 0) ? local : remote;
  return {
    ...remote, ...recent,
    articles: [...map.values()].sort((a, b) => (b.added || 0) - (a.added || 0)),
    queue: [...new Set(recent.queue || [])].filter(id => map.has(id)),
    deleted,
    voicePace: {...(remote.voicePace || {}), ...(local.voicePace || {})},
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0),
  };
}

const text = (value, max = 200) => typeof value === 'string' ? value.slice(0, max) : '';

function cleanState(data) {
  if (!data || !Array.isArray(data.articles) || data.articles.length > 500) throw new Error('Library is invalid or exceeds 500 articles.');
  for (const a of data.articles) {
    if (!validArticle(a) || typeof a.id !== 'string' || a.id.length > 100 || a.text.length > 150000 || a.title.length > 250) throw new Error('Invalid article.');
  }
  return {
    articles: data.articles,
    queue: Array.isArray(data.queue) ? data.queue.filter(x => typeof x === 'string') : [],
    currentId: typeof data.currentId === 'string' ? data.currentId : null,
    rate: Math.min(2, Math.max(.75, Number(data.rate) || 1)),
    voiceURI: text(data.voiceURI),
    elevenVoice: text(data.elevenVoice),
    elevenModel: text(data.elevenModel),
    googleVoice: text(data.googleVoice),
    azureVoice: text(data.azureVoice),
    favoriteVoices: Array.isArray(data.favoriteVoices) ? data.favoriteVoices.filter(x => typeof x === 'string').slice(0, 200) : [],
    voicePace: Object.fromEntries(Object.entries(data.voicePace && typeof data.voicePace === 'object' ? data.voicePace : {}).filter(([k, v]) => typeof k === 'string' && k.length <= 300 && Number(v) >= 60 && Number(v) <= 320).slice(0, 200).map(([k, v]) => [k, Math.round(Number(v))])),
    seeded: !!data.seeded,
    autoplay: data.autoplay !== false,
    deleted: data.deleted && typeof data.deleted === 'object' ? data.deleted : {},
    updatedAt: Number(data.updatedAt) || Date.now(),
  };
}

// --- Who is asking -------------------------------------------------------------
// Cloudflare Access signs every request it lets through. We verify that signature
// rather than trusting a plain header, because anyone can send headers.
let accessKeys = {domain: '', keys: [], fetchedAt: 0};

function base64url(value) {
  const raw = atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '='));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

async function accessIdentity(request, env) {
  const token = request.headers.get('cf-access-jwt-assertion');
  const domain = String(env.CF_ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!token || !domain || !env.CF_ACCESS_AUD) return null;
  try {
    const [h, p, s] = token.split('.');
    const decode = part => JSON.parse(new TextDecoder().decode(base64url(part)));
    const header = decode(h), payload = decode(p);
    if (accessKeys.domain !== domain || Date.now() - accessKeys.fetchedAt > 3600000) {
      const res = await fetch(`https://${domain}/cdn-cgi/access/certs`, {signal: AbortSignal.timeout(10000)});
      accessKeys = {domain, keys: (await res.json()).keys || [], fetchedAt: Date.now()};
    }
    const jwk = accessKeys.keys.find(k => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, base64url(s), new TextEncoder().encode(h + '.' + p)))) return null;
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!audiences.includes(env.CF_ACCESS_AUD)) return null;
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    if (payload.iss && payload.iss.replace(/\/$/, '') !== 'https://' + domain) return null;
    return payload.email ? 'access:' + String(payload.email).toLowerCase() : payload.sub ? 'access:' + payload.sub : null;
  } catch { return null; }
}

export async function identity(request, env = {}) {
  const access = await accessIdentity(request, env);
  if (access) return access;
  // Only honoured on hosts that set this header themselves (the old OpenAI Sites deployment).
  if (env.TRUST_OAI_HEADERS === '1') {
    const id = request.headers.get('oai-authenticated-user-id');
    if (id) return id;
  }
  // One private owner: use only when the whole site sits behind Cloudflare Access,
  // or for the local preview.
  if (env.SONA_SINGLE_USER === '1') return 'owner';
  return null;
}

// --- Where things are kept -----------------------------------------------------
// R2 when it is bound; otherwise an in-memory store so local previews still work.
const memory = new Map();
let memoryRevision = 0;
const memoryStore = {
  async get(key) {
    const item = memory.get(key);
    if (!item) return null;
    const bytes = typeof item.value === 'string' ? new TextEncoder().encode(item.value) : new Uint8Array(item.value);
    return {etag: item.etag, json: async () => JSON.parse(new TextDecoder().decode(bytes)), body: new Blob([bytes]).stream()};
  },
  async put(key, value, options = {}) {
    const old = memory.get(key);
    if (options.onlyIf?.etagMatches && old?.etag !== options.onlyIf.etagMatches) return null;
    if (options.onlyIf?.etagDoesNotMatch === '*' && old) return null;
    const etag = String(++memoryRevision);
    memory.set(key, {value: value instanceof ArrayBuffer ? value.slice(0) : value, etag});
    return {etag};
  },
  async delete(key) { memory.delete(key); },
};

export const storeFor = env => env.BUCKET || memoryStore;

export async function cloudRoute(request, env = {}, ctx = {}) {
  const url = new URL(request.url), path = url.pathname;
  if (!path.startsWith('/api/cloud') && !path.startsWith('/api/voice/')) return null;
  const who = await identity(request, env);
  if (!who) return json({error: 'Sign in to sync your library and use cloud voices.'}, 401);
  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) return json({error: 'Invalid origin'}, 403);
  const prefix = 'users/' + await hash(who) + '/';
  try {
    const voice = await voiceRoute(request, env, ctx, {prefix, store: storeFor(env), url});
    if (voice) return voice;

    if (path === '/api/cloud/library') {
      if (!env.BUCKET) return json({error: 'Cloud storage is not connected yet.'}, 503);
      const key = prefix + 'library.json';
      if (request.method === 'GET') {
        const object = await env.BUCKET.get(key);
        return json({state: object ? await object.json() : null, revision: object?.etag || null});
      }
      if (request.method === 'PUT') {
        const raw = await request.text();
        if (raw.length > 10000000) return json({error: 'Library is too large. Export a backup and remove unused articles.'}, 413);
        const {state, revision} = JSON.parse(raw);
        const result = await env.BUCKET.put(key, JSON.stringify(cleanState(state)), {onlyIf: revision ? {etagMatches: revision} : {etagDoesNotMatch: '*'}, httpMetadata: {contentType: 'application/json'}});
        if (!result) {
          const latest = await env.BUCKET.get(key);
          return json({error: 'Library changed on another device.', state: latest ? await latest.json() : null, revision: latest?.etag || null}, 409);
        }
        return json({ok: true, revision: result.etag});
      }
    }
    return json({error: 'Not found'}, 404);
  } catch (e) {
    if (e instanceof VoiceError) return json({error: e.message}, e.status);
    return json({error: e.message || 'Cloud request failed.'}, 500);
  }
}
