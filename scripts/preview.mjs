import http from 'node:http';
import fs from 'node:fs';
import worker from '../dist/server/index.js';

// Local QA adapter only. Production runs on Cloudflare Workers (see wrangler.toml).

// Secrets for local narration live in .dev.vars (git-ignored), the same file Wrangler reads.
function readDevVars(file = '.dev.vars') {
  const vars = {};
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
      if (match) vars[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch {}
  return vars;
}

const passthrough = ['GOOGLE_TTS_API_KEY', 'AZURE_TTS_KEY', 'AZURE_TTS_REGION', 'ELEVENLABS_API_KEY'];
const env = {
  SONA_SINGLE_USER: '1',
  ...Object.fromEntries(passthrough.filter(k => process.env[k]).map(k => [k, process.env[k]])),
  ...readDevVars(),
};

const server = http.createServer(async (inbound, outbound) => {
  try {
    const chunks = [];
    for await (const chunk of inbound) chunks.push(chunk);
    const request = new Request(`http://${inbound.headers.host}${inbound.url}`, {
      method: inbound.method,
      headers: inbound.headers,
      ...(!['GET', 'HEAD'].includes(inbound.method) ? {body: Buffer.concat(chunks)} : {}),
    });
    const response = await worker.fetch(request, env, {waitUntil: promise => promise.catch(() => {})});
    outbound.writeHead(response.status, Object.fromEntries(response.headers));
    outbound.end(Buffer.from(await response.arrayBuffer()));
  } catch { outbound.writeHead(500); outbound.end('Preview request failed.'); }
});
const portArgument = process.argv.indexOf('--port');
const port = Number(portArgument >= 0 ? process.argv[portArgument + 1] : process.env.PORT) || 3000;
const keys = passthrough.filter(k => k !== 'AZURE_TTS_REGION' && env[k]).length;
server.listen(port, '0.0.0.0', () => console.log(`Sona preview listening on ${port} · ${keys} voice key${keys === 1 ? '' : 's'} loaded`));
