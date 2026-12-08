import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';

const PORT = process.env.PORT || 3000;
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const DIST = path.join(ROOT, 'dist');
const DB = process.env.DATABASE_URL || '';
const pool = new Pool({
    connectionString: DB,
    ssl: /sslmode=require|neon\.tech|render\.com/.test(DB) ? { rejectUnauthorized: false } : undefined,
});

const hash = (password, salt) => crypto.scryptSync(password, salt, 64).toString('hex');
const newPassword = (password) => {
    const salt = crypto.randomBytes(16).toString('hex');
    return salt + ':' + hash(password, salt);
};
const checkPassword = (password, stored) => {
    const [salt, hashed] = String(stored || '').split(':');
    if (!salt || !hashed) return false;
    const test = Buffer.from(hash(password, salt), 'hex');
    const known = Buffer.from(hashed, 'hex');
    return test.length === known.length && crypto.timingSafeEqual(test, known);
};

const safeEqual = (a, b) => {
    const x = crypto.createHash('sha256').update(String(a)).digest();
    const y = crypto.createHash('sha256').update(String(b)).digest();
    return crypto.timingSafeEqual(x, y);
};

// Setup is a one-time, time-boxed window: it closes permanently the moment an
// admin account exists, and it also expires on its own after SETUP_HOURS.
// The setup token itself is never stored: only the SHA-256 of it lives in
// setup_state.token_hash, which an operator rotates (or clears) in the database.
const SETUP_HOURS = Number(process.env.ADMIN_SETUP_HOURS || 24);
const sha256 = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');

async function setupWindow() {
    const { rows } = await pool.query('SELECT window_started_at, closed_at, token_hash FROM setup_state WHERE id = 1');
    const row = rows[0];
    if (!row) return { open: false, reason: 'closed', endsAt: null };
    if (!row.token_hash) return { open: false, reason: 'closed', endsAt: null };
    if (row.closed_at) return { open: false, reason: 'closed', endsAt: null };
    const ends = new Date(row.window_started_at).getTime() + SETUP_HOURS * 3600 * 1000;
    const endsAt = new Date(ends).toISOString();
    if (Date.now() >= ends) return { open: false, reason: 'expired', endsAt };
    return { open: true, reason: null, endsAt };
}

async function init() {
    await pool.query(`CREATE TABLE IF NOT EXISTS users (
        id serial PRIMARY KEY,
        email text UNIQUE NOT NULL,
        hash text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now())`);
    await pool.query(`CREATE TABLE IF NOT EXISTS sessions (
        token text PRIMARY KEY,
        user_id int NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires timestamptz NOT NULL)`);
    await pool.query(`CREATE TABLE IF NOT EXISTS state (
        id int PRIMARY KEY DEFAULT 1,
        doc jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now())`);
    await pool.query(`CREATE TABLE IF NOT EXISTS setup_state (
        id int PRIMARY KEY DEFAULT 1,
        window_started_at timestamptz NOT NULL DEFAULT now(),
        closed_at timestamptz,
        token_hash text)`);
    await pool.query(`ALTER TABLE setup_state ADD COLUMN IF NOT EXISTS token_hash text`);
    await pool.query(`INSERT INTO setup_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING`);
}

const cookies = (req) => {
    const raw = req.headers.cookie || '';
    const out = {};
    raw.split(';').forEach((part) => {
        const i = part.indexOf('=');
        if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    });
    return out;
};

async function userFrom(req) {
    const token = cookies(req).sid;
    if (!token) return null;
    const { rows } = await pool.query(
        `SELECT u.id, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1 AND s.expires > now()`,
        [token],
    );
    return rows[0] || null;
}

const json = (res, code, body, headers = {}) => {
    const data = JSON.stringify(body);
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
    res.end(data);
};

const readBody = (req) =>
    new Promise((resolve) => {
        let data = '';
        req.on('data', (c) => {
            data += c;
            if (data.length > 4_000_000) req.destroy();
        });
        req.on('end', () => {
            try {
                resolve(data ? JSON.parse(data) : {});
            } catch {
                resolve({});
            }
        });
    });

const sessionCookie = (token) =>
    `sid=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30}`;

async function startSession(res, userId) {
    const token = crypto.randomBytes(32).toString('hex');
    await pool.query(`INSERT INTO sessions (token, user_id, expires) VALUES ($1,$2, now() + interval '30 days')`, [token, userId]);
    return sessionCookie(token);
}

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.json': 'application/json; charset=utf-8',
    '.woff2': 'font/woff2',
};

function serveStatic(res, urlPath) {
    const clean = decodeURIComponent(urlPath.split('?')[0]);
    let file = path.join(DIST, clean === '/' ? 'index.html' : clean);
    if (!file.startsWith(DIST)) file = path.join(DIST, 'index.html');
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html');
    const type = MIME[path.extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': path.extname(file) === '.html' ? 'no-store' : 'public, max-age=31536000' });
    fs.createReadStream(file).pipe(res);
}

async function askModel(cfg, company, conv) {
    const transcript = (conv.messages || [])
        .map((m) => (m.from === 'agent' ? 'الشركة: ' : 'العميل: ') + m.text)
        .join('\n');
    const system = [
        'أنت وكيل خدمة عملاء في ' + (company.name || 'شركة') + '.',
        'القطاع: ' + (company.sector || '') + '.',
        'الخدمات: ' + (company.services || '') + '.',
        'الجمهور: ' + (company.audience || '') + '.',
        'أسلوب التواصل: ' + (company.tone || 'ودود') + '.',
        'ساعات العمل: ' + (company.hours || '') + '.',
        'ممنوع منعاً باتاً ذكر أو مناقشة: ' + (company.forbidden || []).join('، ') + '.',
        'ممنوع استخدام العبارات: ' + (company.terms || []).join('، ') + '.',
        'قواعد إلزامية:\n' + (company.rules || ''),
        'اكتب رداً واحداً قصيراً بالعربية المصرية، بدون مقدمات، وبدون أي وعد لا تستطيع الوفاء به.',
    ].join('\n');

    if (cfg.provider === 'gemini') {
        const model = cfg.model || 'gemini-2.0-flash';
        const r = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cfg.key)}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    systemInstruction: { parts: [{ text: system }] },
                    contents: [{ role: 'user', parts: [{ text: transcript }] }],
                    generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
                }),
            },
        );
        if (!r.ok) throw new Error('gemini ' + r.status);
        const d = await r.json();
        const text = d?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
        if (!text) throw new Error('gemini empty');
        return text.trim();
    }

    const base = cfg.provider === 'openrouter' ? 'https://openrouter.ai/api/v1' : 'https://api.groq.com/openai/v1';
    const model = cfg.model || (cfg.provider === 'openrouter' ? 'meta-llama/llama-3.3-70b-instruct:free' : 'llama-3.3-70b-versatile');
    const r = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.key },
        body: JSON.stringify({
            model,
            temperature: 0.4,
            max_tokens: 400,
            messages: [
                { role: 'system', content: system },
                { role: 'user', content: transcript },
            ],
        }),
    });
    if (!r.ok) throw new Error('model ' + r.status);
    const d = await r.json();
    const text = d?.choices?.[0]?.message?.content || '';
    if (!text) throw new Error('model empty');
    return text.trim();
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;

    try {
        if (p === '/api/health') return json(res, 200, { ok: true });

        if (p === '/api/me') {
            const { rows } = await pool.query('SELECT count(*)::int AS n FROM users');
            const user = await userFrom(req);
            const win = rows[0].n === 0 ? await setupWindow() : { open: false, reason: null, endsAt: null };
            return json(res, 200, {
                user: user ? { email: user.email } : null,
                needsSetup: rows[0].n === 0 && win.open,
                setup: { open: win.open, reason: win.reason, endsAt: win.endsAt },
            });
        }

        if (p === '/api/setup' && req.method === 'POST') {
            const body = await readBody(req);
            const { rows } = await pool.query('SELECT count(*)::int AS n FROM users');
            if (rows[0].n > 0) return json(res, 409, { error: 'exists' });
            const win = await setupWindow();
            if (!win.open) return json(res, 410, { error: win.reason });
            const { rows: st } = await pool.query('SELECT token_hash FROM setup_state WHERE id = 1');
            const stored = String((st[0] && st[0].token_hash) || '');
            if (!stored || !safeEqual(sha256(body.token || ''), stored)) return json(res, 403, { error: 'token' });
            if (!body.email || !body.password || String(body.password).length < 8) return json(res, 400, { error: 'invalid' });
            const created = await pool.query(
                'INSERT INTO users (email, hash) VALUES ($1,$2) RETURNING id',
                [String(body.email).trim().toLowerCase(), newPassword(String(body.password))],
            );
            await pool.query('UPDATE setup_state SET closed_at = now() WHERE id = 1');
            const cookie = await startSession(res, created.rows[0].id);
            return json(res, 200, { ok: true }, { 'Set-Cookie': cookie });
        }

        if (p === '/api/login' && req.method === 'POST') {
            const body = await readBody(req);
            const { rows } = await pool.query('SELECT id, hash FROM users WHERE email = $1', [String(body.email || '').trim().toLowerCase()]);
            const user = rows[0];
            if (!user || !checkPassword(String(body.password || ''), user.hash)) return json(res, 401, { error: 'auth' });
            const cookie = await startSession(res, user.id);
            return json(res, 200, { ok: true }, { 'Set-Cookie': cookie });
        }

        if (p === '/api/logout' && req.method === 'POST') {
            const token = cookies(req).sid;
            if (token) await pool.query('DELETE FROM sessions WHERE token = $1', [token]);
            return json(res, 200, { ok: true }, { 'Set-Cookie': 'sid=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' });
        }

        if (p === '/api/state') {
            const user = await userFrom(req);
            if (!user) return json(res, 401, { error: 'auth' });
            if (req.method === 'GET') {
                const { rows } = await pool.query('SELECT doc FROM state WHERE id = 1');
                return json(res, 200, rows[0] ? rows[0].doc : null);
            }
            if (req.method === 'PUT') {
                const body = await readBody(req);
                if (!body || !body.core || !body.crm || !body.ops || !body.money) return json(res, 400, { error: 'shape' });
                await pool.query(
                    `INSERT INTO state (id, doc, updated_at) VALUES (1, $1, now())
                     ON CONFLICT (id) DO UPDATE SET doc = $1, updated_at = now()`,
                    [body],
                );
                return json(res, 200, { ok: true });
            }
        }

        if (p === '/api/ai/draft' && req.method === 'POST') {
            const user = await userFrom(req);
            if (!user) return json(res, 401, { error: 'auth' });
            const body = await readBody(req);
            const { rows } = await pool.query('SELECT doc FROM state WHERE id = 1');
            const cfg = (rows[0]?.doc?.core?.ai || {});
            if (!cfg.key || !cfg.provider) return json(res, 200, { engine: 'rules', text: '' });
            try {
                const text = await askModel(cfg, body.company || {}, body.conv || {});
                return json(res, 200, { engine: 'model', text, provider: cfg.provider });
            } catch (e) {
                return json(res, 200, { engine: 'rules', text: '', error: String(e.message || e) });
            }
        }

        if (p.startsWith('/api/')) return json(res, 404, { error: 'not found' });
        return serveStatic(res, p);
    } catch (e) {
        console.error(e);
        if (p.startsWith('/api/')) return json(res, 500, { error: 'server' });
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('server error');
    }
});

init()
    .then(() => server.listen(PORT, () => console.log('listening on ' + PORT)))
    .catch((e) => {
        console.error('init failed', e);
        process.exit(1);
    });
