// Labbet – resursplan: liten server för Fly.io.
// Serverar index.html och ett enkelt API som sparar all data i en JSON-fil på en Fly-volym.
// Ändringar skickas direkt till alla öppna webbläsare (Server-Sent Events).
// Inga beroenden – kräver bara Node 18+.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = +process.env.PORT || 8080;
const DATA_DIR = process.env.DATA_DIR || '/data';
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PASSWORD = process.env.APP_PASSWORD || '';
const COLS = new Set(['people', 'projects', 'allocations', 'absences', 'activities', 'days', 'leave']);
const ID_RE = /^[A-Za-z0-9_\-.~:@+]{1,200}$/;
const INDEX = path.join(__dirname, 'index.html');

// ---------- storage ----------
let db = {};
function load() {
  try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); console.log('Läste', DB_FILE); return; } catch {}
  try { db = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8')); console.log('Startar från seed.json'); }
  catch { try { db = JSON.parse(process.env.SEED_JSON || ''); console.log('Startar från secret SEED_JSON'); } catch { db = {}; console.log('Startar tomt'); } }
  for (const c of COLS) db[c] = db[c] || {};
  save(true);
}
let saveT = null;
function save(now) {
  clearTimeout(saveT);
  const write = () => {
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, DB_FILE); }
    catch (e) { console.error('Kunde inte spara:', e.message); }
  };
  if (now) write(); else saveT = setTimeout(write, 200);
}
// nightly-ish backup: keep a copy per day, last 14 days
function backup() {
  try {
    const dir = path.join(DATA_DIR, 'backup'); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'db-' + new Date().toISOString().slice(0, 10) + '.json'), JSON.stringify(db));
    const files = fs.readdirSync(dir).filter(f => f.startsWith('db-')).sort();
    for (const f of files.slice(0, Math.max(0, files.length - 14))) fs.unlinkSync(path.join(dir, f));
  } catch (e) { console.error('Backup misslyckades:', e.message); }
}

// ---------- live updates ----------
const clients = new Set();
function broadcast(msg) { const line = 'data: ' + JSON.stringify(msg) + '\n\n'; for (const res of clients) res.write(line); }
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 25000);

// ---------- http ----------
function authOk(req) {
  if (!PASSWORD) return true;
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const pass = Buffer.from(h.slice(6), 'base64').toString('utf8').split(':').slice(1).join(':');
  const a = Buffer.from(pass), b = Buffer.from(PASSWORD);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 300 * 1024) { reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (!authOk(req)) { res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Labbet resursplan", charset="UTF-8"' }); return res.end('Lösenord krävs'); }
  const url = new URL(req.url, 'http://x'); const parts = url.pathname.split('/').filter(Boolean);

  if (parts[0] !== 'api') {
    if (req.method !== 'GET') return send(res, 405, { error: 'method' });
    try { return send(res, 200, fs.readFileSync(INDEX), 'text/html; charset=utf-8'); } catch { return send(res, 500, 'index.html saknas', 'text/plain'); }
  }
  if (parts[1] === 'data' && req.method === 'GET') return send(res, 200, { ok: true, data: db });
  // one-time import of start data: POST /api/import with a JSON body {people:{...}, projects:{...}, ...}
  // refused when the database already has data, unless ?force=1
  if (parts[1] === 'import' && req.method === 'POST') {
    let body; try { body = JSON.parse(await readBody(req)); } catch (e) { return send(res, e.message === 'too_large' ? 413 : 400, { error: 'invalid_json' }); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 400, { error: 'invalid_json' });
    const hasData = [...COLS].some(c => Object.keys(db[c] || {}).length);
    if (hasData && url.searchParams.get('force') !== '1') return send(res, 409, { error: 'database_not_empty', hint: 'lägg till ?force=1 för att ersätta' });
    const next = {}; let n = 0;
    for (const c of COLS) { next[c] = {}; const src = body[c]; if (src && typeof src === 'object' && !Array.isArray(src)) for (const [id, doc] of Object.entries(src)) if (ID_RE.test(id) && doc && typeof doc === 'object' && !Array.isArray(doc)) { next[c][id] = doc; n++; } }
    backup(); db = next; save(true);
    for (const c of COLS) broadcast({ col: c, reload: true });
    return send(res, 200, { ok: true, imported: n });
  }
  if (parts[1] === 'events' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  const [, col, id] = parts;
  if (!COLS.has(col) || !ID_RE.test(id || '') || parts.length !== 3) return send(res, 400, { error: 'invalid_argument' });
  if (req.method === 'PUT') {
    let doc; try { doc = JSON.parse(await readBody(req)); } catch (e) { return send(res, e.message === 'too_large' ? 413 : 400, { error: 'invalid_argument' }); }
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return send(res, 400, { error: 'invalid_argument' });
    delete doc.id; db[col][id] = doc; save(); broadcast({ col, id, doc }); return send(res, 200, { ok: true });
  }
  if (req.method === 'DELETE') { delete db[col][id]; save(); broadcast({ col, id, doc: null }); return send(res, 200, { ok: true }); }
  send(res, 405, { error: 'method' });
});

load(); backup(); setInterval(backup, 6 * 3600 * 1000);
server.listen(PORT, () => console.log('Labbet resursplan på port', PORT, PASSWORD ? '(lösenordsskyddad)' : '(INGET lösenord satt – sätt APP_PASSWORD)'));
process.on('SIGTERM', () => { save(true); process.exit(0); });
process.on('SIGINT', () => { save(true); process.exit(0); });
