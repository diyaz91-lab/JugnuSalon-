/* =========================================================
   JUGNU SALON KOHAT — site server + admin CMS
   Zero-dependency Node.js (node:http, node:sqlite, node:crypto)
   ========================================================= */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { buildSeed } = require('./lib/seed');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(ROOT, 'assets', 'uploads');
const ADMIN_DIR = path.join(ROOT, 'admin');
const PORT = Number(process.env.PORT) || 4173;

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* ---------------------------------------------------------
   DATABASE
--------------------------------------------------------- */
const db = new DatabaseSync(path.join(DATA_DIR, 'jugnu.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS content (
    state TEXT NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (state, key)
  );
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    reset_hash TEXT,
    reset_expires INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

const q = {
  getMeta: db.prepare('SELECT value FROM meta WHERE key = ?'),
  setMeta: db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'),
  putContent: db.prepare(`INSERT INTO content (state, key, value, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(state, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`),
  getContent: db.prepare('SELECT key, value FROM content WHERE state = ?'),
  userCount: db.prepare('SELECT COUNT(*) AS n FROM users'),
  userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  userById: db.prepare('SELECT * FROM users WHERE id = ?'),
  insertUser: db.prepare('INSERT INTO users (email, hash, salt, created_at) VALUES (?, ?, ?, ?)'),
  updateUserPass: db.prepare('UPDATE users SET hash = ?, salt = ? WHERE id = ?'),
  updateUserEmail: db.prepare('UPDATE users SET email = ? WHERE id = ?'),
  setReset: db.prepare('UPDATE users SET reset_hash = ?, reset_expires = ? WHERE id = ?'),
  userByReset: db.prepare('SELECT * FROM users WHERE reset_hash = ? AND reset_expires > ?'),
  insertSession: db.prepare('INSERT INTO sessions (id, user_id, expires, created_at) VALUES (?, ?, ?, ?)'),
  getSession: db.prepare('SELECT * FROM sessions WHERE id = ? AND expires > ?'),
  delSession: db.prepare('DELETE FROM sessions WHERE id = ?'),
  delUserSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
  pruneSessions: db.prepare('DELETE FROM sessions WHERE expires < ?'),
};

function meta(key, value) {
  if (value === undefined) {
    const row = q.getMeta.get(key);
    return row ? row.value : null;
  }
  q.setMeta.run(key, String(value));
}
function metaInt(key, fallback) {
  const n = Number(meta(key));
  return Number.isFinite(n) ? n : fallback;
}

function seedIfEmpty() {
  if (meta('seeded') === '1') return;
  const seed = buildSeed();
  const flat = [];
  for (const [key, value] of Object.entries(seed)) {
    if (key === 'text') {
      for (const [name, text] of Object.entries(value)) flat.push(['text:' + name, text]);
    } else {
      flat.push([key, value]);
    }
  }
  const now = Date.now();
  const set = db.prepare('INSERT INTO content (state, key, value, updated_at) VALUES (?, ?, ?, ?)');
  db.exec('BEGIN');
  try {
    for (const state of ['draft', 'published']) {
      for (const [key, value] of flat) {
        set.run(state, key, JSON.stringify(value), now);
      }
    }
    meta('seeded', '1');
    meta('draft_updated_at', now);
    meta('published_at', now);
    meta('content_version', 1);
    if (!meta('session_secret')) meta('session_secret', crypto.randomBytes(32).toString('hex'));
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
seedIfEmpty();
if (!meta('session_secret')) meta('session_secret', crypto.randomBytes(32).toString('hex'));

/* ---------------------------------------------------------
   SMALL HELPERS
--------------------------------------------------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, status, obj, extraHeaders) {
  const body = Buffer.from(JSON.stringify(obj));
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
  }, extraHeaders || {}));
  res.end(body);
}

function sendText(res, status, text) {
  const body = Buffer.from(text);
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(body);
}

function redirect(res, location, headers) {
  res.writeHead(302, Object.assign({ Location: location, 'Cache-Control': 'no-store' }, headers || {}));
  res.end();
}

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    if (k) out[k] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function cookie(name, value, maxAge, req) {
  const secure = req.headers['x-forwarded-proto'] === 'https';
  const bits = [name + '=' + encodeURIComponent(value), 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=' + maxAge];
  if (secure) bits.push('Secure');
  return bits.join('; ');
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let len = 0;
    req.on('data', c => {
      len += c.length;
      if (len > limit) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req, limit = 4 * 1024 * 1024) {
  const buf = await readBody(req, limit);
  if (!buf.length) return {};
  try {
    return JSON.parse(buf.toString('utf8'));
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function checkPassword(password, salt, expectedHex) {
  const got = Buffer.from(hashPassword(password, salt), 'hex');
  const want = Buffer.from(expectedHex, 'hex');
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

function signPreview(uid) {
  const exp = Date.now() + 30 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ uid, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', meta('session_secret')).update(payload).digest('base64url');
  return payload + '.' + sig;
}

function verifyPreview(token) {
  if (!token || token.indexOf('.') < 0) return null;
  const [payload, sig] = token.split('.');
  const want = crypto.createHmac('sha256', meta('session_secret')).update(payload).digest('base64url');
  if (!sig || sig.length !== want.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

function currentUser(req) {
  const sid = parseCookies(req).jugnu_admin;
  if (!sid) return null;
  const row = q.getSession.get(sid, Date.now());
  if (!row) return null;
  const user = q.userById.get(row.user_id);
  if (!user) return null;
  return { id: user.id, email: user.email, sid };
}

function isPreview(req) {
  return !!verifyPreview(parseCookies(req).jugnu_preview);
}

function statusPayload() {
  const draft = metaInt('draft_updated_at', 0);
  const published = metaInt('published_at', 0);
  return {
    draftUpdatedAt: draft,
    publishedAt: published,
    version: metaInt('content_version', 1),
    hasChanges: draft > published,
  };
}

function buildPayload(state, preview) {
  const out = { texts: {}, images: {}, videos: {}, lists: {}, settings: {} };
  for (const row of q.getContent.all(state)) {
    let value;
    try { value = JSON.parse(row.value); } catch { continue; }
    const key = row.key;
    const i = key.indexOf(':');
    const type = key.slice(0, i);
    const name = key.slice(i + 1);
    if (type === 'text') out.texts[name] = value;
    else if (type === 'img') out.images[name] = value;
    else if (type === 'video') out.videos[name] = value;
    else if (type === 'list') out.lists[name] = value;
    else if (type === 'settings') out.settings[name] = value;
  }
  out.meta = Object.assign(statusPayload(), { preview: !!preview });
  return out;
}

/* ---------------------------------------------------------
   UPLOADS
--------------------------------------------------------- */
const UPLOAD_TYPES = {
  'image/jpeg': { ext: '.jpg', limit: 15 * 1024 * 1024, magic: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { ext: '.png', limit: 15 * 1024 * 1024, magic: b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  'image/webp': { ext: '.webp', limit: 15 * 1024 * 1024, magic: b => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' },
  'video/mp4': { ext: '.mp4', limit: 80 * 1024 * 1024, magic: b => b.toString('latin1', 4, 8) === 'ftyp' },
  'video/webm': { ext: '.webm', limit: 80 * 1024 * 1024, magic: b => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 },
};

async function handleUpload(req, res, url) {
  const type = req.headers['content-type'] || '';
  const spec = UPLOAD_TYPES[type];
  if (!spec) return sendJson(res, 415, { error: 'Please upload a JPG, PNG, WEBP, MP4 or WEBM file.' });
  const buf = await readBody(req, spec.limit + 1024);
  if (!buf.length || !spec.magic(buf)) return sendJson(res, 400, { error: 'That file does not look like a valid ' + type.split('/')[0] + '.' });
  const name = 'u_' + Date.now().toString(36) + '_' + crypto.randomBytes(5).toString('hex') + spec.ext;
  await fsp.writeFile(path.join(UPLOAD_DIR, name), buf);
  sendJson(res, 200, { url: '/assets/uploads/' + name, bytes: buf.length });
}

/* ---------------------------------------------------------
   STATIC FILES
--------------------------------------------------------- */
const ADMIN_ASSETS = new Set(['admin.css', 'admin.js']);

function safeResolve(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath); } catch { return null; }
  if (p.includes('\0')) return null;
  const full = path.resolve(ROOT, '.' + p);
  const rel = path.relative(ROOT, full);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  const segments = rel.split(path.sep);
  if (segments.some(s => s.startsWith('.'))) return null;
  if (segments[0] === 'data' || segments[0] === 'lib' || segments[0] === 'node_modules') return null;
  if (segments[0] === 'admin' && segments.length > 1) return null;
  if (segments.length === 1 && ['server.js', 'package.json', 'package-lock.json'].includes(segments[0])) return null;
  return full;
}

function cacheFor(full) {
  if (full.includes(path.sep + 'uploads' + path.sep)) return 'public, max-age=31536000, immutable';
  const ext = path.extname(full).toLowerCase();
  if (ext === '.html') return 'no-store';
  return 'public, max-age=300';
}

async function serveFile(req, res, full, status) {
  let stat;
  try { stat = await fsp.stat(full); } catch { return false; }
  if (!stat.isFile()) return false;
  const ext = path.extname(full).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const headers = {
    'Content-Type': type,
    'Cache-Control': cacheFor(full),
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
  };
  const range = req.headers.range;
  if (range && (ext === '.mp4' || ext === '.webm')) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (m) {
      let start = m[1] === '' ? null : Number(m[1]);
      let end = m[2] === '' ? null : Number(m[2]);
      if (start === null && end !== null) { start = Math.max(0, stat.size - end); end = stat.size - 1; }
      if (start !== null && end === null) end = stat.size - 1;
      if (start !== null && end !== null && start <= end && start < stat.size) {
        end = Math.min(end, stat.size - 1);
        headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + stat.size;
        headers['Content-Length'] = end - start + 1;
        res.writeHead(206, headers);
        if (req.method === 'HEAD') return res.end(), true;
        fs.createReadStream(full, { start, end }).pipe(res);
        return true;
      }
    }
  }
  headers['Content-Length'] = stat.size;
  res.writeHead(status || 200, headers);
  if (req.method === 'HEAD') { res.end(); return true; }
  fs.createReadStream(full).pipe(res);
  return true;
}

/* ---------------------------------------------------------
   AUTH GUARDS
--------------------------------------------------------- */
const attempts = new Map();
function rateLimited(ip) {
  const now = Date.now();
  for (const [key, rec] of attempts) if (now - rec.ts > 10 * 60 * 1000) attempts.delete(key);
  const rec = attempts.get(ip) || { n: 0, ts: now };
  if (now - rec.ts > 10 * 60 * 1000) { rec.n = 0; rec.ts = now; }
  rec.n++;
  attempts.set(ip, rec);
  return rec.n > 10;
}

/* ---------------------------------------------------------
   API ROUTES
--------------------------------------------------------- */
async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;
  const user = currentUser(req);

  if (p === '/api/auth/status' && method === 'GET') {
    return sendJson(res, 200, { needsSetup: q.userCount.get().n === 0, user: user ? { email: user.email } : null });
  }

  if (p === '/api/auth/setup' && method === 'POST') {
    if (q.userCount.get().n > 0) return sendJson(res, 409, { error: 'An administrator account already exists. Please sign in.' });
    const body = await readJson(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    if (password.length < 8) return sendJson(res, 400, { error: 'Password must be at least 8 characters.' });
    const salt = crypto.randomBytes(16).toString('hex');
    const info = q.insertUser.run(email, hashPassword(password, salt), salt, Date.now());
    const sid = crypto.randomBytes(32).toString('hex');
    q.insertSession.run(sid, Number(info.lastInsertRowid), Date.now() + 7 * 24 * 3600 * 1000, Date.now());
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie('jugnu_admin', sid, 7 * 24 * 3600, req) });
  }

  if (p === '/api/auth/login' && method === 'POST') {
    const ip = req.socket.remoteAddress || 'local';
    if (rateLimited(ip)) return sendJson(res, 429, { error: 'Too many attempts. Please wait a few minutes and try again.' });
    const body = await readJson(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const row = q.userByEmail.get(email);
    if (!row || !checkPassword(password, row.salt, row.hash)) {
      return sendJson(res, 401, { error: 'Email or password is incorrect.' });
    }
    attempts.delete(ip);
    q.pruneSessions.run(Date.now());
    const sid = crypto.randomBytes(32).toString('hex');
    q.insertSession.run(sid, row.id, Date.now() + 7 * 24 * 3600 * 1000, Date.now());
    return sendJson(res, 200, { ok: true, email: row.email }, { 'Set-Cookie': cookie('jugnu_admin', sid, 7 * 24 * 3600, req) });
  }

  if (p === '/api/auth/logout' && method === 'POST') {
    if (user) q.delSession.run(user.sid);
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie('jugnu_admin', '', 0, req) });
  }

  if (p === '/api/auth/forgot' && method === 'POST') {
    const body = await readJson(req);
    const email = String(body.email || '').trim().toLowerCase();
    const row = q.userByEmail.get(email);
    let delivered = false;
    if (row) {
      const token = crypto.randomBytes(32).toString('hex');
      q.setReset.run(crypto.createHash('sha256').update(token).digest('hex'), Date.now() + 60 * 60 * 1000, row.id);
      const link = 'http://localhost:' + PORT + '/admin/reset?token=' + token;
      delivered = true;
      try {
        fs.writeFileSync(path.join(DATA_DIR, 'reset-link.txt'), 'Jugnu Salon admin password reset link (valid 1 hour):\n' + link + '\nGenerated: ' + new Date().toISOString() + '\n');
      } catch { /* ignore disk errors */ }
      console.log('\n[admin] Password reset link for ' + email + ':\n' + link + '\n(This is also saved in data/reset-link.txt)\n');
    }
    return sendJson(res, 200, { ok: true, delivered });
  }

  if (p === '/api/auth/reset' && method === 'POST') {
    const body = await readJson(req);
    const token = String(body.token || '');
    const password = String(body.password || '');
    if (password.length < 8) return sendJson(res, 400, { error: 'Password must be at least 8 characters.' });
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const row = q.userByReset.get(hash, Date.now());
    if (!row) return sendJson(res, 400, { error: 'This reset link is invalid or has expired. Request a new one.' });
    const salt = crypto.randomBytes(16).toString('hex');
    q.updateUserPass.run(hashPassword(password, salt), salt, row.id);
    q.setReset.run(null, null, row.id);
    q.delUserSessions.run(row.id);
    return sendJson(res, 200, { ok: true });
  }

  if (p === '/api/content' && method === 'GET') {
    const preview = isPreview(req);
    return sendJson(res, 200, buildPayload(preview ? 'draft' : 'published', preview));
  }

  /* ---- authenticated admin routes ---- */
  const isAdminApi = p.startsWith('/api/admin/') || p === '/api/upload';
  if (isAdminApi) {
    if (!user) return sendJson(res, 401, { error: 'Please sign in.' });
    if (method !== 'GET' && req.headers['x-jugnu'] !== '1') return sendJson(res, 403, { error: 'Missing request token.' });
  }

  if (p === '/api/admin/bootstrap' && method === 'GET') {
    return sendJson(res, 200, {
      content: buildPayload('draft', true),
      status: statusPayload(),
      user: { email: user.email },
    });
  }

  if (p === '/api/admin/content' && method === 'PUT') {
    const body = await readJson(req, 4 * 1024 * 1024);
    const entries = body && body.entries;
    if (!entries || typeof entries !== 'object') return sendJson(res, 400, { error: 'No changes were received.' });
    const keys = Object.keys(entries);
    if (!keys.length) return sendJson(res, 200, { ok: true, saved: 0 });
    if (keys.length > 200) return sendJson(res, 400, { error: 'Too many fields in one save.' });
    let bytes = 0;
    for (const key of keys) {
      if (!/^(text|img|video|list|settings):[A-Za-z0-9._-]+$/.test(key)) return sendJson(res, 400, { error: 'Invalid field: ' + key });
      const raw = JSON.stringify(entries[key]);
      if (raw === undefined) return sendJson(res, 400, { error: 'Field ' + key + ' is not valid JSON.' });
      bytes += raw.length;
    }
    if (bytes > 3 * 1024 * 1024) return sendJson(res, 413, { error: 'This save is too large.' });
    const now = Date.now();
    db.exec('BEGIN');
    try {
      for (const key of keys) q.putContent.run('draft', key, JSON.stringify(entries[key]), now);
      meta('draft_updated_at', now);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    return sendJson(res, 200, { ok: true, saved: keys.length, status: statusPayload() });
  }

  if (p === '/api/admin/publish' && method === 'POST') {
    const now = Date.now();
    db.exec('BEGIN');
    try {
      db.exec("DELETE FROM content WHERE state = 'published'");
      db.exec("INSERT INTO content (state, key, value, updated_at) SELECT 'published', key, value, " + now + " FROM content WHERE state = 'draft'");
      meta('published_at', now);
      meta('content_version', metaInt('content_version', 1) + 1);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    return sendJson(res, 200, { ok: true, status: statusPayload() });
  }

  if (p === '/api/admin/discard' && method === 'POST') {
    const now = Date.now();
    db.exec('BEGIN');
    try {
      db.exec("DELETE FROM content WHERE state = 'draft'");
      db.exec("INSERT INTO content (state, key, value, updated_at) SELECT 'draft', key, value, " + now + " FROM content WHERE state = 'published'");
      meta('draft_updated_at', metaInt('published_at', now));
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    return sendJson(res, 200, { ok: true, status: statusPayload() });
  }

  if (p === '/api/admin/preview-token' && method === 'POST') {
    const token = signPreview(user.id);
    return sendJson(res, 200, { token, url: '/preview?token=' + encodeURIComponent(token) + '&to=/index.html' });
  }

  if (p === '/api/admin/account' && method === 'POST') {
    const body = await readJson(req);
    const row = q.userById.get(user.id);
    if (!row || !checkPassword(String(body.currentPassword || ''), row.salt, row.hash)) {
      return sendJson(res, 403, { error: 'Your current password is not correct.' });
    }
    const newEmail = body.email !== undefined ? String(body.email).trim().toLowerCase() : row.email;
    const newPassword = body.newPassword !== undefined ? String(body.newPassword) : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    if (newPassword && newPassword.length < 8) return sendJson(res, 400, { error: 'New password must be at least 8 characters.' });
    if (newEmail !== row.email) {
      const other = q.userByEmail.get(newEmail);
      if (other && other.id !== row.id) return sendJson(res, 409, { error: 'That email is already in use.' });
      q.updateUserEmail.run(newEmail, row.id);
    }
    if (newPassword) {
      const salt = crypto.randomBytes(16).toString('hex');
      q.updateUserPass.run(hashPassword(newPassword, salt), salt, row.id);
      q.delUserSessions.run(row.id);
      const sid = crypto.randomBytes(32).toString('hex');
      q.insertSession.run(sid, row.id, Date.now() + 7 * 24 * 3600 * 1000, Date.now());
      return sendJson(res, 200, { ok: true, email: newEmail }, { 'Set-Cookie': cookie('jugnu_admin', sid, 7 * 24 * 3600, req) });
    }
    return sendJson(res, 200, { ok: true, email: newEmail });
  }

  if (p === '/api/upload' && method === 'POST') {
    return handleUpload(req, res, url);
  }

  return sendJson(res, 404, { error: 'Unknown API route.' });
}

/* ---------------------------------------------------------
   ADMIN PAGES
--------------------------------------------------------- */
async function serveAdminFile(res, file, status) {
  const full = path.join(ADMIN_DIR, file);
  let html;
  try { html = await fsp.readFile(full); } catch { return false; }
  res.writeHead(status || 200, {
    'Content-Type': file.endsWith('.css') ? 'text/css; charset=utf-8' : file.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8',
    'Content-Length': html.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(html);
  return true;
}

async function handleAdmin(req, res, url) {
  const p = url.pathname.replace(/\/+$/, '') || '/admin';
  const user = currentUser(req);
  const hasUsers = q.userCount.get().n > 0;

  if (p === '/admin' || p === '/admin/login') {
    if (user) return redirect(res, '/admin/dashboard');
    return serveAdminFile(res, 'login.html') || sendText(res, 404, 'Not found');
  }
  if (p === '/admin/setup') {
    if (hasUsers) return redirect(res, user ? '/admin/dashboard' : '/admin');
    return serveAdminFile(res, 'login.html') || sendText(res, 404, 'Not found');
  }
  if (p === '/admin/reset') {
    return serveAdminFile(res, 'reset.html') || sendText(res, 404, 'Not found');
  }
  if (p === '/admin/admin.css' || p === '/admin/admin.js') {
    return serveAdminFile(res, p.slice('/admin/'.length)) || sendText(res, 404, 'Not found');
  }
  const sections = { '/admin/dashboard': 'dashboard', '/admin/content': 'content', '/admin/services': 'services', '/admin/gallery': 'gallery', '/admin/settings': 'settings' };
  if (sections[p]) {
    if (!user) return redirect(res, '/admin');
    return serveAdminFile(res, 'app.html') || sendText(res, 404, 'Not found');
  }
  return false;
}

/* ---------------------------------------------------------
   SERVER
--------------------------------------------------------- */
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    const p = url.pathname;

    if (p.startsWith('/api/')) {
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
      return await handleApi(req, res, url);
    }

    if (p.startsWith('/admin')) {
      const handled = await handleAdmin(req, res, url);
      if (handled !== false) return;
      return sendText(res, 404, 'Not found');
    }

    if (p === '/preview') {
      const token = url.searchParams.get('token') || '';
      const data = verifyPreview(token);
      if (!data) return sendText(res, 400, 'This preview link is invalid or has expired.');
      let to = url.searchParams.get('to') || '/index.html';
      if (!to.startsWith('/') || to.startsWith('//')) to = '/index.html';
      return redirect(res, to, { 'Set-Cookie': cookie('jugnu_preview', token, 1800, req) });
    }
    if (p === '/preview/exit') {
      return redirect(res, '/index.html', { 'Set-Cookie': cookie('jugnu_preview', '', 0, req) });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'Method not allowed');

    let filePath = p === '/' ? '/index.html' : p;
    if (filePath.endsWith('/')) filePath += 'index.html';
    const full = safeResolve(filePath);
    if (!full) return sendText(res, 404, 'Not found');
    const ok = await serveFile(req, res, full);
    if (!ok) return sendText(res, 404, 'Not found');
  } catch (err) {
    const status = err && err.status ? err.status : 500;
    if (status >= 500) console.error('[server]', err);
    if (!res.headersSent) sendJson(res, status, { error: status >= 500 ? 'Something went wrong on the server.' : err.message });
    else res.end();
  }
});

server.listen(PORT, () => {
  console.log('\nJugnu Salon Kohat is running');
  console.log('  Website:  http://localhost:' + PORT + '/');
  console.log('  Admin:    http://localhost:' + PORT + '/admin' + (q.userCount.get().n === 0 ? '  (first visit: create your admin account)' : ''));
  console.log('  Data:     data/jugnu.db\n');
});

process.on('SIGINT', () => { try { db.close(); } catch {} process.exit(0); });
process.on('SIGTERM', () => { try { db.close(); } catch {} process.exit(0); });
