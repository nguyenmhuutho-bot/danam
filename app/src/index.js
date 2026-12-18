// App 58250 — máy chủ (Cloudflare Worker). Trang app nằm trong public/, API ở /api/*.
import { KINDS } from './kinds.js';
import { newVapid, sendPush, b64u } from './push.js';

const VERSION = '1.0.0';
const DAY = 86400000;
const KEEP_NOTIF_DAYS = 120;
let ORIGIN_SAVED = false;

/* ================== tiện ích ================== */
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});
class HttpErr extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new HttpErr(status, msg); };
const now = () => Date.now();
const rnd = (n = 24) => b64u.enc(crypto.getRandomValues(new Uint8Array(n)));
const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);

async function kvGet(env, k, def = null) {
  const r = await env.DB.prepare('SELECT v FROM kv WHERE k=?').bind(k).first();
  if (!r) return def;
  try { return JSON.parse(r.v); } catch { return def; }
}
async function kvSet(env, k, v) {
  await env.DB.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, JSON.stringify(v)).run();
}

async function vapid(env) {
  let v = await kvGet(env, 'vapid');
  if (!v) {
    v = await newVapid();
    await env.DB.prepare('INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)').bind('vapid', JSON.stringify(v)).run();
    v = await kvGet(env, 'vapid'); // nếu 2 yêu cầu cùng tạo, lấy bản đã lưu
  }
  return v;
}

/** Loại tin mỗi vai trò được nhận: { staff: {k:bool}, admin: {k:bool} } */
async function kindCfg(env) {
  const s = await kvGet(env, 'kinds', {}) || {};
  const out = { staff: {}, admin: {} };
  for (const k of Object.keys(KINDS)) {
    out.staff[k] = KINDS[k].admin ? false : (s.staff && k in s.staff ? !!s.staff[k] : !!KINDS[k].staff);
    out.admin[k] = s.admin && k in s.admin ? !!s.admin[k] : true;
  }
  out.staff.test = false; out.admin.test = true;
  return out;
}

/* ================== mật khẩu ================== */
async function pwHash(pw, saltB64) {
  const salt = saltB64 ? b64u.dec(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, key, 256);
  return { salt: b64u.enc(salt), hash: b64u.enc(bits) };
}
async function pwCheck(env, pw) {
  const a = await kvGet(env, 'admin_pw');
  if (!a) return false;
  const h = await pwHash(String(pw || ''), a.salt);
  return h.hash === a.hash;
}
function pwValid(pw) {
  pw = String(pw || '');
  if (pw.length < 6) fail(400, 'Mật khẩu cần ít nhất 6 ký tự.');
  return pw;
}

/** Chặn đoán mật khẩu: sai 6 lần trong 15 phút → khoá 15 phút theo IP. */
async function guard(env, ip, ok) {
  const k = 'fail:' + ip, f = await kvGet(env, k, { n: 0, t: 0 });
  if (ok === undefined) {
    if (f.n >= 6 && now() - f.t < 15 * 60000) fail(429, 'Sai quá nhiều lần, thử lại sau 15 phút.');
    return;
  }
  if (ok) { if (f.n) await env.DB.prepare('DELETE FROM kv WHERE k=?').bind(k).run(); return; }
  await kvSet(env, k, { n: now() - f.t < 15 * 60000 ? f.n + 1 : 1, t: now() });
}

/* ================== phiên ================== */
async function newSession(env, role, staffId, ua) {
  const token = rnd();
  await env.DB.prepare('INSERT INTO sessions(token,role,staff_id,created,last,read_id,ua) VALUES(?,?,?,?,?,(SELECT IFNULL(MAX(id),0) FROM notifs),?)')
    .bind(token, role, staffId || null, now(), now(), clip(ua, 200)).run();
  return token;
}
async function session(env, req, need) {
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.get('Authorization') || '');
  const s = m ? await env.DB.prepare(
    'SELECT s.*, st.name AS staff_name, st.active AS staff_active FROM sessions s LEFT JOIN staff st ON st.id=s.staff_id WHERE s.token=?'
  ).bind(m[1]).first() : null;
  if (!s || (s.role === 'staff' && !s.staff_active)) fail(401, 'Phiên đăng nhập đã hết, vui lòng vào lại.');
  if (need === 'admin' && s.role !== 'admin') fail(403, 'Chỉ ADMIN được dùng chức năng này.');
  if (now() - s.last > 3600000) await env.DB.prepare('UPDATE sessions SET last=? WHERE token=?').bind(now(), s.token).run();
  return s;
}

/* ================== thông báo ================== */
/** Điều kiện SQL: thông báo phiên này được xem */
function visibleSql(s) {
  if (s.role === 'admin') return { where: 'to_admin=1', args: [] };
  return { where: "(to_staff='*' OR to_staff LIKE ?)", args: ['%,' + s.staff_id + ',%'] };
}
async function unreadOf(env, s) {
  const v = visibleSql(s);
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM notifs WHERE id>? AND ' + v.where).bind(s.read_id, ...v.args).first();
  return r ? r.n : 0;
}

/**
 * Gửi thông báo: lưu lịch sử + đẩy tới các máy được nhận.
 * o: { kind, title, body, url, staff: true|false|[id,...] (mặc định theo cài đặt loại tin), admin: true|false }
 */
export async function notify(env, o) {
  const kind = KINDS[o.kind] ? o.kind : 'msg';
  const cfg = await kindCfg(env);
  const toAdmin = o.admin === false ? 0 : (cfg.admin[kind] || o.admin === true ? 1 : 0);
  let toStaff = '';
  if (!KINDS[kind].admin) {
    if (Array.isArray(o.staff)) toStaff = o.staff.filter(n => Number(n) > 0).length ? ',' + o.staff.map(Number).filter(n => n > 0).join(',') + ',' : '';
    else if (o.staff === true || (o.staff === undefined && cfg.staff[kind])) toStaff = '*';
  }
  const title = clip(o.title, 200) || 'Thông báo', body = clip(o.body, 3000), url = clip(o.url, 500);
  const r = await env.DB.prepare('INSERT INTO notifs(at,kind,title,body,url,to_admin,to_staff) VALUES(?,?,?,?,?,?,?)')
    .bind(now(), kind, title, body, url, toAdmin, toStaff).run();
  const id = r.meta.last_row_id;

  // Máy nhận
  const conds = [];
  if (toAdmin) conds.push("s.role='admin'");
  if (toStaff === '*') conds.push("s.role='staff'");
  else if (toStaff) conds.push("(s.role='staff' AND s.staff_id IN (" + toStaff.slice(1, -1) + '))');
  if (!conds.length) return { id, sent: 0, failed: 0 };
  const devs = (await env.DB.prepare(
    'SELECT d.*, s.role, s.staff_id, s.read_id FROM devices d JOIN sessions s ON s.token=d.token WHERE ' + conds.join(' OR ')
  ).all()).results || [];
  return Object.assign({ id }, await pushTo(env, devs, { id, kind, title, body, url }));
}

async function pushTo(env, devs, n) {
  if (!devs.length) return { sent: 0, failed: 0 };
  const v = await vapid(env), contact = (await kvGet(env, 'origin')) || 'mailto:admin@example.com';
  const badges = {};
  let sent = 0, failed = 0;
  await Promise.all(devs.map(async d => {
    try {
      if (!(d.token in badges)) badges[d.token] = await unreadOf(env, { role: d.role, staff_id: d.staff_id, read_id: d.read_id });
      const icon = (KINDS[n.kind] || {}).icon || '🔔';
      const status = await sendPush(v, contact, d, {
        id: n.id, title: icon + ' ' + n.title, body: n.body || '', url: n.url || '', badge: badges[d.token]
      }, { urgency: n.kind === 'test' || n.kind === 'err' ? 'high' : 'normal' });
      if (status >= 200 && status < 300) {
        sent++;
        await env.DB.prepare('UPDATE devices SET last_ok=?, fails=0 WHERE id=?').bind(now(), d.id).run();
      } else {
        failed++;
        if (status === 404 || status === 410) await env.DB.prepare('DELETE FROM devices WHERE id=?').bind(d.id).run();
        else await env.DB.prepare('UPDATE devices SET fails=fails+1 WHERE id=?').bind(d.id).run();
      }
    } catch (e) {
      failed++;
      console.error('push', e && e.message);
    }
  }));
  return { sent, failed };
}

/* ================== API ================== */
async function body(req) { try { return await req.json(); } catch { return {}; } }

async function staffList(env, all) {
  return ((await env.DB.prepare('SELECT id,name,active FROM staff' + (all ? '' : ' WHERE active=1') + ' ORDER BY sort,name').all()).results) || [];
}

const routes = {
  /* ----- công khai ----- */
  'GET /api/boot': async (env) => ({
    version: VERSION,
    hasAdmin: !!(await kvGet(env, 'admin_pw')),
    staff: await staffList(env),
    vapid: (await vapid(env)).pub
  }),

  'POST /api/setup': async (env, req) => {
    const b = await body(req);
    if (await kvGet(env, 'admin_pw')) fail(409, 'ADMIN đã được thiết lập.');
    const pw = pwValid(b.pw);
    const ins = await env.DB.prepare('INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)').bind('admin_pw', JSON.stringify(await pwHash(pw))).run();
    if (!ins.meta.changes) fail(409, 'ADMIN đã được thiết lập.');
    return { token: await newSession(env, 'admin', null, req.headers.get('User-Agent')) };
  },

  'POST /api/login': async (env, req) => {
    const b = await body(req), ua = req.headers.get('User-Agent');
    if (b.role === 'admin') {
      const ip = req.headers.get('CF-Connecting-IP') || '?';
      await guard(env, ip);
      const ok = await pwCheck(env, b.pw);
      await guard(env, ip, ok);
      if (!ok) fail(401, 'Sai mật khẩu.');
      return { token: await newSession(env, 'admin', null, ua) };
    }
    const st = await env.DB.prepare('SELECT id FROM staff WHERE id=? AND active=1').bind(Number(b.staffId) || 0).first();
    if (!st) fail(400, 'Không tìm thấy nhân viên.');
    return { token: await newSession(env, 'staff', st.id, ua) };
  },

  /* ----- đã đăng nhập ----- */
  'GET /api/me': async (env, req) => {
    const s = await session(env, req);
    const devs = (await env.DB.prepare('SELECT endpoint FROM devices WHERE token=?').bind(s.token).all()).results || [];
    return { role: s.role, name: s.role === 'admin' ? 'ADMIN' : s.staff_name, unread: await unreadOf(env, s), endpoints: devs.map(d => d.endpoint), kinds: KINDS };
  },

  'POST /api/logout': async (env, req) => {
    const s = await session(env, req);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM devices WHERE token=?').bind(s.token),
      env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(s.token)
    ]);
    return { ok: true };
  },

  'GET /api/notifs': async (env, req, url) => {
    const s = await session(env, req), v = visibleSql(s);
    const before = Number(url.searchParams.get('before')) || 9e15;
    const kind = url.searchParams.get('kind');
    let sql = 'SELECT id,at,kind,title,body,url FROM notifs WHERE id<? AND ' + v.where;
    const args = [before, ...v.args];
    if (kind && KINDS[kind]) { sql += ' AND kind=?'; args.push(kind); }
    const rows = (await env.DB.prepare(sql + ' ORDER BY id DESC LIMIT 30').bind(...args).all()).results || [];
    return { items: rows, readId: s.read_id };
  },

  'POST /api/read': async (env, req) => {
    const s = await session(env, req), b = await body(req);
    const id = Math.max(s.read_id, Number(b.id) || 0);
    await env.DB.prepare('UPDATE sessions SET read_id=? WHERE token=?').bind(id, s.token).run();
    return { unread: await unreadOf(env, Object.assign({}, s, { read_id: id })) };
  },

  'POST /api/subscribe': async (env, req) => {
    const s = await session(env, req), b = await body(req);
    const ep = clip(b.endpoint, 1000), k = b.keys || {};
    if (!/^https:\/\//.test(ep) || !k.p256dh || !k.auth) fail(400, 'Thiếu thông tin đăng ký thông báo.');
    await env.DB.prepare(
      'INSERT INTO devices(token,endpoint,p256dh,auth,created,ua) VALUES(?,?,?,?,?,?) ' +
      'ON CONFLICT(endpoint) DO UPDATE SET token=excluded.token,p256dh=excluded.p256dh,auth=excluded.auth,fails=0,ua=excluded.ua'
    ).bind(s.token, ep, clip(k.p256dh, 200), clip(k.auth, 100), now(), clip(req.headers.get('User-Agent'), 200)).run();
    return { ok: true };
  },

  'POST /api/unsubscribe': async (env, req) => {
    const s = await session(env, req), b = await body(req);
    await env.DB.prepare('DELETE FROM devices WHERE token=? AND endpoint=?').bind(s.token, String(b.endpoint || '')).run();
    return { ok: true };
  },

  'POST /api/test': async (env, req) => {
    const s = await session(env, req);
    const devs = (await env.DB.prepare('SELECT d.*, s.role, s.staff_id, s.read_id FROM devices d JOIN sessions s ON s.token=d.token WHERE d.token=?').bind(s.token).all()).results || [];
    if (!devs.length) fail(400, 'Máy này chưa bật thông báo.');
    return pushTo(env, devs, { id: 0, kind: 'test', title: 'Tin thử', body: 'Thông báo đã hoạt động trên máy này ✅', url: '' });
  },

  /* ----- ADMIN ----- */
  'GET /api/admin': async (env, req) => {
    await session(env, req, 'admin');
    const devs = (await env.DB.prepare(
      'SELECT d.id,d.created,d.last_ok,d.fails,d.ua,s.role,st.name FROM devices d JOIN sessions s ON s.token=d.token LEFT JOIN staff st ON st.id=s.staff_id ORDER BY s.role,st.name'
    ).all()).results || [];
    return { staff: await staffList(env, true), devices: devs, kinds: KINDS, cfg: await kindCfg(env), version: VERSION };
  },

  'POST /api/admin/staff': async (env, req) => {
    await session(env, req, 'admin');
    const list = (await body(req)).list;
    if (!Array.isArray(list)) fail(400, 'Danh sách không hợp lệ.');
    const seen = new Set(), stmts = [];
    list.forEach((x, i) => {
      const name = clip(x.name, 60);
      if (!name || seen.has(name.toLowerCase())) return;
      seen.add(name.toLowerCase());
      if (x.id) stmts.push(env.DB.prepare('UPDATE staff SET name=?,active=?,sort=? WHERE id=?').bind(name, x.active === false ? 0 : 1, i, Number(x.id)));
      else stmts.push(env.DB.prepare('INSERT INTO staff(name,active,sort) VALUES(?,?,?) ON CONFLICT(name) DO UPDATE SET active=excluded.active,sort=excluded.sort').bind(name, x.active === false ? 0 : 1, i));
    });
    if (stmts.length) await env.DB.batch(stmts);
    // NV bị ẩn: gỡ máy để không nhận tin nữa
    await env.DB.prepare('DELETE FROM devices WHERE token IN (SELECT s.token FROM sessions s JOIN staff st ON st.id=s.staff_id WHERE st.active=0)').run();
    return { staff: await staffList(env, true) };
  },

  'POST /api/admin/kinds': async (env, req) => {
    await session(env, req, 'admin');
    const b = await body(req), out = { staff: {}, admin: {} };
    for (const k of Object.keys(KINDS)) {
      out.staff[k] = !KINDS[k].admin && !!(b.staff || {})[k];
      out.admin[k] = (b.admin || {})[k] !== false;
    }
    await kvSet(env, 'kinds', out);
    return { cfg: await kindCfg(env) };
  },

  'POST /api/admin/send': async (env, req) => {
    await session(env, req, 'admin');
    const b = await body(req);
    if (!clip(b.title, 200) && !clip(b.body, 3000)) fail(400, 'Nhập tiêu đề hoặc nội dung.');
    const to = b.to === 'admin' ? false : b.to === 'all' ? true : Array.isArray(b.to) ? b.to : true;
    return notify(env, { kind: 'msg', title: b.title || 'Thông báo', body: b.body, staff: to, admin: true });
  },

  'POST /api/admin/device/del': async (env, req) => {
    await session(env, req, 'admin');
    await env.DB.prepare('DELETE FROM devices WHERE id=?').bind(Number((await body(req)).id) || 0).run();
    return { ok: true };
  },

  'POST /api/admin/notif/del': async (env, req) => {
    await session(env, req, 'admin');
    await env.DB.prepare('DELETE FROM notifs WHERE id=?').bind(Number((await body(req)).id) || 0).run();
    return { ok: true };
  },

  'POST /api/admin/password': async (env, req) => {
    const s = await session(env, req, 'admin'), b = await body(req);
    if (!(await pwCheck(env, b.old))) fail(400, 'Mật khẩu cũ không đúng.');
    await kvSet(env, 'admin_pw', await pwHash(pwValid(b.pw)));
    // đăng xuất mọi máy ADMIN khác
    await env.DB.prepare("DELETE FROM sessions WHERE role='admin' AND token<>?").bind(s.token).run();
    await env.DB.prepare("DELETE FROM devices WHERE token NOT IN (SELECT token FROM sessions)").run();
    return { ok: true };
  }
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (url.pathname === '/api/boot' && !ORIGIN_SAVED) { // địa chỉ app → "sub" của VAPID (Apple bắt buộc)
      ORIGIN_SAVED = true;
      if ((await kvGet(env, 'origin')) !== url.origin) await kvSet(env, 'origin', url.origin);
    }
    const h = routes[req.method + ' ' + url.pathname];
    if (!h) return json({ error: 'Không có API này.' }, 404);
    try {
      return json(await h(env, req, url));
    } catch (e) {
      if (e instanceof HttpErr) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Lỗi máy chủ: ' + (e && e.message) }, 500);
    }
  },

  async scheduled(ev, env) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM notifs WHERE at<?').bind(now() - KEEP_NOTIF_DAYS * DAY),
      env.DB.prepare('DELETE FROM devices WHERE fails>=20'),
      env.DB.prepare("DELETE FROM kv WHERE k LIKE 'fail:%'"),
      env.DB.prepare('DELETE FROM sessions WHERE last<? AND token NOT IN (SELECT token FROM devices)').bind(now() - 180 * DAY)
    ]);
  }
};
