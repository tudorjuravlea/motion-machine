// One page shown on this machine, waiting for one answer: GET / gives the page, POST /picks takes the choices and ends it. On
// 127.0.0.1 only, with the studio's rules: a Host that is not this server's own is refused, a POST from another page is refused,
// and only JSON up to 1 MB is read. Nothing else is served.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { hostAllowed, loopbackHosts } from '../lib/static.mjs';

const MAX_BODY = 1024 * 1024;
const HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'content-security-policy': "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'self'; form-action 'none'; base-uri 'none'" };

/** Serves `html`. `accept(body)` checks an answer and throws to refuse it. Returns { url, port, answer (a promise of the accepted body), close }. */
export async function servePicks({ html, accept = (b) => b, port = 0 }) {
  const page = html.replace('<html lang="en">', '<html lang="en" data-served="yes">');
  let hosts = new Set(), origins = new Set(), settle;
  const answer = new Promise((ok) => { settle = ok; });
  const server = createServer((req, res) => {
    const reply = (status, body = '', type = 'text/plain; charset=utf-8') => { res.writeHead(status, { ...HEADERS, 'content-type': type }); res.end(body); };
    if (!hostAllowed(req, hosts)) return reply(403);
    const path = String(req.url ?? '/').split('?')[0];
    if (path === '/' && (req.method === 'GET' || req.method === 'HEAD')) return reply(200, req.method === 'HEAD' ? '' : page, 'text/html; charset=utf-8');
    if (path !== '/picks') return reply(404);
    if (req.method !== 'POST') return reply(405);
    if (!origins.has(String(req.headers.origin ?? '').toLowerCase())) return reply(403);
    if (String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
    const chunks = [];
    let size = 0;
    req.on('data', (c) => { size += c.length; if (size <= MAX_BODY) chunks.push(c); });
    req.on('end', () => {
      if (size > MAX_BODY) return reply(413);
      let body;
      try { body = accept(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { return reply(400, String(e?.message ?? 'not readable')); }
      res.on('finish', () => settle(body));
      reply(204);
    });
  });
  await new Promise((ok, fail) => { server.once('error', fail); server.listen(port, '127.0.0.1', ok); });
  const p = server.address().port;
  hosts = loopbackHosts(p);
  origins = new Set([`http://127.0.0.1:${p}`, `http://localhost:${p}`]);
  return { url: `http://127.0.0.1:${p}/`, port: p, answer, close: () => { server.closeAllConnections?.(); return new Promise((ok) => server.close(ok)); } };
}

/** Opens `url` in the default browser; a missing opener is a note, never an error. */
export function openUrl(url, note = console.log) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]] : ['xdg-open', [url]];
  const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
  child.on('error', () => note('  could not open a browser; open the link above'));
  child.unref();
}
