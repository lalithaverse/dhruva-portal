// Dhruva Mentoring Portal — server (no external dependencies)
// Runs on Railway or any host with Node 18+.
//
// Settings (Railway › service › Variables):
//   ADMIN_PASSWORD  required — password for the mentor login (re-applied on every start, so it is also your recovery path)
//   ADMIN_USER      optional — mentor user ID, default "mentor"
//   DATA_DIR        optional — where data is saved; defaults to /data (Railway volume) if present, else ./data

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(__dirname, 'data'));
const DB_FILE = path.join(DATA_DIR, 'dhruva-db.json');
const ADMIN_USER = (process.env.ADMIN_USER || 'mentor').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_DAYS = 30;
const ID_RE = /^[a-z0-9._-]{2,40}$/;

fs.mkdirSync(DATA_DIR, { recursive: true });

// ---------- storage: one JSON file, written atomically ----------
let db = { users: {}, responses: {}, sessions: {}, settings: { openModules: [] } };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); } catch (e) { /* first run */ }
let chain = Promise.resolve();
function persist() {
  const snap = JSON.stringify(db);
  chain = chain
    .then(() => fs.promises.writeFile(DB_FILE + '.tmp', snap))
    .then(() => fs.promises.rename(DB_FILE + '.tmp', DB_FILE))
    .catch(err => console.error('Could not save data:', err));
  return chain;
}

// ---------- passwords ----------
function hashPw(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') };
}
function checkPw(u, pw) {
  if (!u || !u.salt) return false;
  const h = crypto.scryptSync(String(pw), u.salt, 64);
  const stored = Buffer.from(u.hash, 'hex');
  return stored.length === h.length && crypto.timingSafeEqual(h, stored);
}

// ---------- mentor account bootstrap ----------
if (ADMIN_PASSWORD) {
  const ex = db.users[ADMIN_USER] || { name: 'Mentor', created: Date.now() };
  db.users[ADMIN_USER] = { ...ex, role: 'mentor', ...hashPw(ADMIN_PASSWORD) };
  console.log(`Mentor login ready: user ID "${ADMIN_USER}"`);
} else {
  console.warn('ADMIN_PASSWORD is not set — add it in Railway › Variables, then redeploy. No one can manage logins until then.');
}
const now = Date.now();
for (const [t, s] of Object.entries(db.sessions)) if (s.exp < now) delete db.sessions[t];
persist();

// ---------- helpers ----------
const fails = new Map(); // id -> {n, until}
function send(res, code, obj, headers = {}) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(obj));
}
const err = (res, code, c) => send(res, code, { code: c });
function readBody(req, limit = 300 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(new Error('bad_json')); } });
    req.on('error', reject);
  });
}
function cookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function sessionUser(req) {
  const t = cookies(req).sid; const s = t && db.sessions[t];
  if (!s || s.exp < Date.now() || !db.users[s.user]) return null;
  return { token: t, id: s.user, ...db.users[s.user] };
}
const isHttps = req => (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
function sidCookie(req, token, maxAge) {
  return `sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
}
const pub = (id, u) => ({ id, label: id, name: u.name || '', mentor: u.role === 'mentor' });
const okPw = pw => typeof pw === 'string' && pw.length >= 8 && pw.length <= 200;

const INDEX = path.join(__dirname, 'index.html');
const SEC = { 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' };

// ---------- routes ----------
const server = http.createServer(async (req, res) => {
  for (const [k, v] of Object.entries(SEC)) res.setHeader(k, v);
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const m = req.method;

  if (!p.startsWith('/api/')) {
    if (m !== 'GET' && m !== 'HEAD') return err(res, 405, 'method');
    const LOGOS = { '/logo.png': 'image/png', '/logo.jpg': 'image/jpeg', '/logo.svg': 'image/svg+xml' };
    if (LOGOS[p]) {
      return fs.readFile(path.join(__dirname, p.slice(1)), (e, buf) => {
        if (e) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'Content-Type': LOGOS[p], 'Cache-Control': 'public, max-age=86400' }); res.end(buf);
      });
    }
    if (p !== '/' && p !== '/index.html') { res.writeHead(302, { Location: '/' }); return res.end(); }
    fs.readFile(INDEX, (e, buf) => {
      if (e) { res.writeHead(500); return res.end('Portal file missing'); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(buf);
    });
    return;
  }

  if (p === '/api/health') return send(res, 200, { app: 'dhruva', ok: true });
  // Basic CSRF guard: API writes must come from the portal's own script.
  if (m !== 'GET' && req.headers['x-dhruva'] !== '1') return err(res, 403, 'forbidden');

  let body = {};
  if (m === 'POST' || m === 'PUT') {
    try { body = await readBody(req); } catch (e) { return err(res, 400, e.message); }
  }

  if (p === '/api/login' && m === 'POST') {
    const id = String(body.id || '').trim().toLowerCase();
    const f = fails.get(id);
    if (f && f.until > Date.now()) return err(res, 429, 'locked');
    const u = db.users[id];
    if (!u || !checkPw(u, body.pw || '')) {
      const n = (f && f.until > Date.now() - 15 * 60e3 ? f.n : 0) + 1;
      fails.set(id, { n, until: n >= 8 ? Date.now() + 5 * 60e3 : 0 });
      return err(res, 401, 'bad_login');
    }
    fails.delete(id);
    const token = crypto.randomBytes(32).toString('hex');
    db.sessions[token] = { user: id, exp: Date.now() + SESSION_DAYS * 864e5 };
    u.lastLogin = Date.now(); persist();
    return send(res, 200, pub(id, u), { 'Set-Cookie': sidCookie(req, token, SESSION_DAYS * 86400) });
  }

  const me = sessionUser(req);
  if (p === '/api/logout' && m === 'POST') {
    if (me) { delete db.sessions[me.token]; persist(); }
    return send(res, 200, { ok: true }, { 'Set-Cookie': sidCookie(req, '', 0) });
  }
  if (!me) return err(res, 401, 'signed_out');

  if (p === '/api/me' && m === 'GET') return send(res, 200, pub(me.id, me));

  if (p === '/api/responses/me') {
    if (m === 'GET') return send(res, 200, { data: db.responses[me.id] || null });
    if (m === 'PUT') {
      if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) return err(res, 400, 'bad_data');
      db.responses[me.id] = { ...body.data, updatedAt: Date.now() }; await persist();
      return send(res, 200, { ok: true });
    }
  }

  if (p === '/api/password' && m === 'POST') {
    if (!checkPw(db.users[me.id], body.cur || '')) return err(res, 400, 'bad_current');
    if (!okPw(body.nw)) return err(res, 400, 'weak');
    Object.assign(db.users[me.id], hashPw(body.nw));
    for (const [t, s] of Object.entries(db.sessions)) if (s.user === me.id && t !== me.token) delete db.sessions[t];
    await persist(); return send(res, 200, { ok: true });
  }

  if (p === '/api/settings' && m === 'GET') return send(res, 200, { openModules: (db.settings && db.settings.openModules) || [] });

  // ----- mentor-only -----
  if (me.role !== 'mentor') return err(res, 403, 'forbidden');

  if (p === '/api/settings' && m === 'PUT') {
    const list = Array.isArray(body.openModules) ? [...new Set(body.openModules.map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 9))].sort((a, b) => a - b) : null;
    if (!list) return err(res, 400, 'bad_data');
    db.settings = { ...(db.settings || {}), openModules: list }; await persist();
    return send(res, 200, { openModules: list });
  }

  if (p === '/api/responses' && m === 'GET') {
    const items = Object.entries(db.responses)
      .filter(([id]) => !db.users[id] || db.users[id].role !== 'mentor')
      .map(([id, d]) => ({ id, d: { ...d, userId: id, userName: db.users[id] ? db.users[id].name || '' : '', removed: !db.users[id] } }));
    return send(res, 200, { items });
  }
  if (p === '/api/users' && m === 'GET') {
    const items = Object.entries(db.users).map(([id, u]) => ({ id, name: u.name || '', role: u.role, created: u.created, lastLogin: u.lastLogin || null, hasData: !!db.responses[id] }))
      .sort((a, b) => (a.role === b.role ? a.id.localeCompare(b.id) : a.role === 'mentor' ? -1 : 1));
    return send(res, 200, { items });
  }
  if (p === '/api/users' && m === 'POST') {
    const id = String(body.id || '').trim().toLowerCase();
    if (!ID_RE.test(id)) return err(res, 400, 'bad_id');
    if (db.users[id]) return err(res, 409, 'exists');
    if (!okPw(body.pw)) return err(res, 400, 'weak');
    db.users[id] = { name: String(body.name || '').slice(0, 80), role: body.role === 'mentor' ? 'mentor' : 'participant', created: Date.now(), ...hashPw(body.pw) };
    await persist(); return send(res, 200, { ok: true });
  }
  const um = p.match(/^\/api\/users\/([^/]+)(\/reset)?$/);
  if (um) {
    const id = decodeURIComponent(um[1]).toLowerCase();
    if (!db.users[id]) return err(res, 404, 'no_user');
    if (um[2] && m === 'POST') {
      if (!okPw(body.pw)) return err(res, 400, 'weak');
      Object.assign(db.users[id], hashPw(body.pw));
      for (const [t, s] of Object.entries(db.sessions)) if (s.user === id) delete db.sessions[t];
      fails.delete(id);
      await persist(); return send(res, 200, { ok: true });
    }
    if (!um[2] && m === 'DELETE') {
      if (id === me.id || id === ADMIN_USER) return err(res, 400, 'cannot_remove');
      delete db.users[id];
      for (const [t, s] of Object.entries(db.sessions)) if (s.user === id) delete db.sessions[t];
      await persist(); return send(res, 200, { ok: true }); // their answers are kept for the mentor
    }
  }
  return err(res, 404, 'not_found');
});

server.listen(PORT, () => console.log(`Dhruva portal running on port ${PORT}; data in ${DB_FILE}`));
