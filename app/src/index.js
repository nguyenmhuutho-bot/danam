// App 58250 — máy chủ (Cloudflare Worker). Trang app nằm trong public/, API ở /api/*.
import { KINDS, KEEP_LONG } from './kinds.js';
import { newVapid, sendPush, b64u } from './push.js';
import { Ctx, UserErr, defaultPw, noAccent } from './gas/core.js';
import { runAuto, autoInfo, autoSave } from './gas/auto.js';
const CLEAN_CRON = '0 20 * * *';
const MIN_CRON = '* * * * *';   // mỗi phút: nhắc tin nhắn khách chờ (chat.js)
import * as google from './google.js';
import { RPC } from './gas/rpc.js';
import { v3Routes } from './v3.js';
import { toroiRoute, toroiCron } from './toroi.js';
import { lichRoutes } from './lich.js';
import { pcRoutes } from './phancong.js';
import { vpRoutes } from './vipham.js';
import { pgsRoute } from './pgsales.js';
import { overviewRoutes } from './overview.js';
import { cvqlRoutes } from './cvql.js';

import { dashRoutes, maMap } from './dash.js';
import { b4Routes } from './b4.js';
import { chatRoutes } from './chat.js';

const VERSION = '4.14.0';
const DAY = 86400000;
const KEEP_NOTIF_DAYS = 30;   // quy chuẩn 21/12: tin thường 30 ngày, báo cáo + vi phạm 12 tháng (KEEP_LONG)
const SENDER = '58250 - AI';
const ADMIN_NAME = 'ADMIN';
const ADMIN_SHOW = 'Thọ';   // tài khoản ADMIN gắn với tên anh Thọ (đăng nhập gõ "Thọ" hoặc "admin")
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
async function staffNames(env) {
  const r = await env.DB.prepare("SELECT v FROM props WHERE k='STAFF'").first();
  try { const a = JSON.parse(r ? r.v : '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; }
}

async function vapid(env) {
  let v = await kvGet(env, 'vapid');
  if (!v) {
    v = await newVapid();
    await env.DB.prepare('INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)').bind('vapid', JSON.stringify(v)).run();
    v = await kvGet(env, 'vapid');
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
async function hashOk(h, pw) { return !!h && (await pwHash(String(pw || ''), h.salt)).hash === h.hash; }
function pwValid(pw) {
  pw = String(pw || '');
  if (pw.length < 6) fail(400, 'Mật khẩu cần ít nhất 6 ký tự.');
  return pw;
}
async function acct(env, name) {
  return (await env.DB.prepare('SELECT name,pw,role FROM acct WHERE name=?').bind(name).first()) || { name, pw: null, role: 0 };
}
/** Kiểm tra mật khẩu nhân viên: chưa đổi thì so với mật khẩu mặc định (tên không dấu + 1896). */
async function staffPwOk(a, pw) {
  if (!a.pw) return String(pw || '').trim().toLowerCase() === defaultPw(a.name);
  try { return await hashOk(JSON.parse(a.pw), pw); } catch { return false; }
}

/** Chặn đoán mật khẩu: sai 8 lần trong 15 phút → khoá 15 phút theo IP. */
async function guard(env, ip, ok) {
  const k = 'fail:' + ip, f = await kvGet(env, k, { n: 0, t: 0 });
  if (ok === undefined) {
    if (f.n >= 8 && now() - f.t < 15 * 60000) fail(429, 'Sai quá nhiều lần, thử lại sau 15 phút.');
    return;
  }
  if (ok) { if (f.n) await env.DB.prepare('DELETE FROM kv WHERE k=?').bind(k).run(); return; }
  const n = now() - f.t < 15 * 60000 ? f.n + 1 : 1;
  await kvSet(env, k, { n, t: now() });
  return Math.max(0, 8 - n);   // số lần thử còn lại
}

/** Tên NV tự gõ → tên chuẩn. Đúng y (không phân biệt hoa thường) trước; không thì bỏ dấu/khoảng trắng nếu chỉ khớp 1 người. */
/** login = true: NV siêu thị (có mã NV trong lịch MWG) chỉ đăng nhập bằng mã NV; PG đăng nhập bằng tên. */
async function resolveName(env, typed, login) {
  const t = String(typed || '').normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!t) fail(400, 'Vui lòng nhập mã NV (PG nhập tên).');
  if (t.toLowerCase() === ADMIN_NAME.toLowerCase()) return ADMIN_NAME;
  const mm = await maMap(env, staffNames, kvGet);
  if (/^\d{3,10}$/.test(t)) {
    if (mm[t]) return mm[t];
    fail(400, 'Không tìm thấy mã NV ' + t + '. Nhờ ADMIN kiểm tra ở Dashboard › Target NV.');
  }
  const n = await resolveName0(env, t);
  if (login && n !== ADMIN_NAME && Object.keys(mm).some(k => mm[k] === n)) fail(400, 'Nhân viên siêu thị đăng nhập bằng mã NV (ví dụ 113118), không dùng tên.');
  return n;
}
async function resolveName0(env, t) {
  const names = await staffNames(env);
  const exact = names.filter(n => n.normalize('NFC').toLowerCase() === t.toLowerCase());
  if (exact.length) return exact[0];
  const key = x => noAccent(x).replace(/[^a-z0-9]/g, '');
  const loose = names.filter(n => key(n) === key(t));
  if (loose.length === 1) return loose[0];
  if (key(t) === key(ADMIN_SHOW)) return ADMIN_NAME;
  if (loose.length > 1) fail(400, 'Có ' + loose.length + ' người tên giống nhau (' + loose.join(', ') + '). Gõ đúng có dấu nhé.');
  fail(400, 'Không tìm thấy nhân viên "' + t + '".');
}

/* ================== phiên ================== */
async function newSession(env, role, name, ua) {
  const token = rnd();
  // Máy mới: tiếp mốc "đã xem" của người này ở máy khác; chưa có thì hiện tin 3 ngày gần nhất
  await env.DB.prepare('INSERT INTO sessions(token,role,name,created,last,read_id,ua) VALUES(?,?,?,?,?,' +
    'COALESCE((SELECT MAX(read_id) FROM sessions WHERE role=? AND name IS ?),(SELECT IFNULL(MAX(id),0) FROM notifs WHERE at<?)),?)')
    .bind(token, role, name, now(), now(), role, name, now() - 3 * 864e5, clip(ua, 200)).run();
  return token;
}
/** Phiên hiện tại: { token, role:'admin'|'staff', name, level: 0|1|2, read_id } */
async function session(env, req, needLevel) {
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.get('Authorization') || '');
  const s = m ? await env.DB.prepare('SELECT * FROM sessions WHERE token=?').bind(m[1]).first() : null;
  if (!s) fail(401, 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại.');
  if (s.role === 'admin') s.level = 2;
  else {
    if ((await staffNames(env)).indexOf(s.name) < 0) fail(401, 'Tài khoản không còn trong danh sách nhân viên.');
    // Trưởng ca (acct.role 2) = như ADMIN · Leader (1) chỉ theo Phân công hôm nay (MXH + 8NTTT), không đặt tay
    const r = (await acct(env, s.name)).role || 0;
    s.level = r >= 2 ? 2 : (await PC._leads(env)).indexOf(s.name) >= 0 ? 1 : 0;
  }
  if (needLevel && s.level < needLevel) fail(403, needLevel >= 2 ? 'Chỉ ADMIN 2 được dùng chức năng này.' : 'Bạn chưa được cấp quyền ADMIN.');
  if (now() - s.last > 3600000) await env.DB.prepare('UPDATE sessions SET last=? WHERE token=?').bind(now(), s.token).run();
  return s;
}

/* ================== thông báo ================== */
function visibleSql(s) {
  if (s.role === 'admin') return { where: 'to_admin=1', args: [] };
  return { where: "(to_staff='*' OR to_staff LIKE ?)", args: ['%|' + s.name + '|%'] };
}
/** Tin đã bấm xem (theo người, không theo máy): kv 'seen:<tên>' = [id,...] */
const whoOf = s => s.role === 'admin' ? '@admin' : s.name;
async function seenOf(env, s) { return (await kvGet(env, 'seen:' + whoOf(s))) || []; }
async function unreadOf(env, s) {
  const v = visibleSql(s);
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM notifs WHERE id>? AND at>? AND ' + v.where + ' AND id NOT IN (SELECT nid FROM nstat WHERE who=? AND seen IS NOT NULL)')
    .bind(s.read_id, now() - 30 * DAY, ...v.args, whoOf(s)).first();
  return r ? r.n : 0;
}

/**
 * Gửi thông báo: lưu lịch sử + đẩy tới các máy được nhận.
 * o: { kind, title, body, url, staff: true|false|[tên NV,...] (mặc định theo cài đặt loại tin), admin: true|false }
 */
/** Bỏ icon/emoji trong tin (3.12): tin gọn, đọc thẳng nội dung */
export function plain(t) {
  return String(t == null ? '' : t)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
    .replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+/gm, '').trim();
}

/** Giờ im lặng 22:30–07:00 (giờ VN): chỉ đẩy tin Khẩn, tin khác lưu hộp thư, 07:00 mới đẩy */
const vnMin = () => { const d = new Date(Date.now() + 7 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
export const quietNow = () => { const m = vnMin(); return m >= 22 * 60 + 30 || m < 7 * 60; };
/** Tóm tắt cho màn hình khoá: dòng đầu, ≤ 90 ký tự */
const pushLine = b => { const l = String(b || '').split('\n').map(x => x.trim()).filter(Boolean); const f = l[0] || ''; return f.length > 90 ? f.slice(0, 89).trim() + '…' : f + (l.length > 1 && f.length < 60 ? ' · ' + l[1].slice(0, 88 - f.length) : ''); };
let NCOL = 0;
async function notifCols(env) {   // 21/12: cột lv (mức), ack (cần Đã nắm) — tự thêm, khỏi chạy migration
  if (NCOL) return; NCOL = 1;
  const have = new Set(((await env.DB.prepare('PRAGMA table_info(notifs)').all()).results || []).map(x => x.name));
  if (!have.has('lv')) await env.DB.prepare("ALTER TABLE notifs ADD COLUMN lv TEXT").run().catch(() => {});
  if (!have.has('ack')) await env.DB.prepare('ALTER TABLE notifs ADD COLUMN ack INTEGER DEFAULT 0').run().catch(() => {});
}
async function devsFor(env, toAdmin, toStaff) {
  const conds = [], args = [];
  if (toAdmin) conds.push("s.role='admin'");
  if (toStaff === '*') conds.push("s.role='staff'");
  else { const names = String(toStaff || '').split('|').filter(Boolean); if (names.length) { conds.push("(s.role='staff' AND s.name IN (" + names.map(() => '?').join(',') + '))'); args.push(...names); } }
  if (!conds.length) return [];
  return (await env.DB.prepare('SELECT d.*, s.role, s.name, s.read_id FROM devices d JOIN sessions s ON s.token=d.token WHERE ' + conds.join(' OR ')).bind(...args).all()).results || [];
}
/**
 * Gửi thông báo theo quy chuẩn (app/QUY_CHUAN_THONG_BAO.md).
 * o: { kind, title (≤ 40 ký tự), body (dòng 1 = tóm tắt ≤ 90), url, staff: true|false|[tên], admin, force,
 *      level: 'khan'|'lam'|'bc'|'tt' (mặc định theo loại; urgent:1 = khan), ack (mặc định theo loại), feed, replace }
 */
export async function notify(env, o) {
  await notifCols(env);
  const kind = KINDS[o.kind] ? o.kind : 'msg', K = KINDS[kind];
  const lv = o.urgent ? 'khan' : (o.level in { khan: 1, lam: 1, bc: 1, tt: 1 } ? o.level : K.lv || 'tt');
  const urgent = lv === 'khan' ? 1 : 0;
  const ack = o.ack === undefined ? (K.ack ? 1 : 0) : (o.ack ? 1 : 0);
  const cfg = await kindCfg(env);
  const toAdmin = o.admin === false ? 0 : (cfg.admin[kind] || o.admin === true ? 1 : 0);
  let toStaff = '', names = null;
  if (!K.admin) {
    if (Array.isArray(o.staff)) { names = (o.force || cfg.staff[kind]) ? [...new Set(o.staff.map(String).filter(Boolean))] : []; toStaff = names.length ? '|' + names.join('|') + '|' : ''; }
    else if (o.staff === true || (o.staff === undefined && cfg.staff[kind])) toStaff = '*';
  }
  let title = clip(plain(o.title), 120) || 'Thông báo';
  if (urgent && !/^Khẩn\b/i.test(title)) title = 'Khẩn · ' + title;
  const body = clip(plain(o.body), 3000), url = clip(o.url, 500);
  // 4.10.0: feed:false = chỉ đẩy về máy, không lưu hộp thư; replace:true = xoá tin cùng loại + cùng link trước đó (1 thẻ/khách)
  if (o.replace && url) {
    const old = (await env.DB.prepare('SELECT id FROM notifs WHERE kind=? AND url=? AND urgent=0').bind(kind, url).all()).results || [];
    if (old.length) await env.DB.batch(old.flatMap(x => [env.DB.prepare('DELETE FROM nstat WHERE nid=?').bind(x.id), env.DB.prepare('DELETE FROM notifs WHERE id=?').bind(x.id)]));
  }
  const r = o.feed === false ? { meta: { last_row_id: 0 } } : await env.DB.prepare('INSERT INTO notifs(at,kind,title,body,url,to_admin,to_staff,urgent,img,sender,due,need_img,lv,ack) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(now(), kind, title, body, url, toAdmin, toStaff, urgent, clip(o.img, 200) || null, o.sender || null, o.due || null, o.need_img ? 1 : 0, lv, ack).run();
  const id = r.meta.last_row_id;
  // giờ im lặng: tin không khẩn chỉ vào hộp thư, 07:00 cron đẩy (kv push_hold)
  if (!urgent && quietNow()) {
    if (!id) return { id, sent: 0, failed: 0, held: 1 };   // tin chỉ đẩy (feed:false) thì bỏ trong giờ im lặng
    const h = (await kvGet(env, 'push_hold')) || [];
    h.push(id); await kvSet(env, 'push_hold', h.slice(-300));
    return { id, sent: 0, failed: 0, held: 1 };
  }
  const devs = await devsFor(env, toAdmin, toStaff);
  if (!devs.length) return { id, sent: 0, failed: 0 };
  return Object.assign({ id }, await pushTo(env, devs, { id, kind, title, body, url, urgent, silent: lv === 'bc' || lv === 'tt' }));
}
/** 07:00: đẩy các tin giữ lại trong giờ im lặng (gộp: mỗi người tối đa 1 tin đẩy cho mỗi tin gốc) */
export async function releaseQuiet(env) {
  if (quietNow()) return;
  const h = (await kvGet(env, 'push_hold')) || [];
  if (!h.length) return;
  await kvSet(env, 'push_hold', []);
  for (const id of h) {
    const n = await env.DB.prepare('SELECT * FROM notifs WHERE id=?').bind(id).first();
    if (!n || now() - n.at > DAY) continue;
    const devs = await devsFor(env, n.to_admin, n.to_staff);
    if (devs.length) await pushTo(env, devs, { id: n.id, kind: n.kind, title: n.title, body: n.body, url: n.url, urgent: 0, silent: n.lv === 'bc' || n.lv === 'tt' });
  }
}

async function pushTo(env, devs, n) {
  if (!devs.length) return { sent: 0, failed: 0 };
  const v = await vapid(env), contact = (await kvGet(env, 'origin')) || 'mailto:admin@example.com';
  const badges = {};
  let sent = 0, failed = 0;
  await Promise.all(devs.map(async d => {
    try {
      if (!(d.token in badges)) badges[d.token] = await unreadOf(env, { role: d.role, name: d.name, read_id: d.read_id });
      const status = await sendPush(v, contact, d, {
        id: n.id, title: plain(n.title), body: pushLine(plain(n.body)), url: n.url || '', badge: badges[d.token], urgent: n.urgent ? 1 : 0, silent: n.silent ? 1 : 0, from: SENDER
      }, { urgency: n.urgent || n.kind === 'test' ? 'high' : n.silent ? 'low' : 'normal' });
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
/** Đánh dấu "Đã xong" các tin cùng link (việc đã được xử lý): giữ tin, gạch ngang */
export async function doneNotif(env, kind, url) {
  try { await env.DB.prepare('UPDATE notifs SET closed=2 WHERE kind=? AND url=? AND closed=0 AND at>?').bind(kind, url, now() - 3 * DAY).run(); } catch (e) { console.error('doneNotif', e && e.message); }
}

/* ================== API ================== */
async function body(req) { try { return await req.json(); } catch { return {}; } }

const routes = {
  /* ----- công khai ----- */
  'GET /api/boot': async (env) => ({
    version: VERSION,
    hasAdmin: !!(await kvGet(env, 'admin_pw')),
    vapid: (await vapid(env)).pub
  }),

  'POST /api/setup': async (env, req) => {
    const b = await body(req);
    if (await kvGet(env, 'admin_pw')) fail(409, 'ADMIN đã được thiết lập.');
    const pw = pwValid(b.pw);
    const ins = await env.DB.prepare('INSERT OR IGNORE INTO kv(k,v) VALUES(?,?)').bind('admin_pw', JSON.stringify(await pwHash(pw))).run();
    if (!ins.meta.changes) fail(409, 'ADMIN đã được thiết lập.');
    return { token: await newSession(env, 'admin', ADMIN_NAME, req.headers.get('User-Agent')) };
  },

  'POST /api/login': async (env, req) => {
    const b = await body(req), ua = req.headers.get('User-Agent');
    const ip = req.headers.get('CF-Connecting-IP') || '?';
    await guard(env, ip);
    const name = await resolveName(env, b.name, true);
    let ok = false, role = 'staff';
    if (name === ADMIN_NAME) { ok = await hashOk(await kvGet(env, 'admin_pw'), b.pw); role = 'admin'; }
    else {
      ok = await staffPwOk(await acct(env, name), b.pw);
      if (!ok) ok = await hashOk(await kvGet(env, 'master_pw'), b.pw);   // mật khẩu chung (ADMIN bật để test)
    }
    const left = await guard(env, ip, ok);
    if (!ok) fail(401, left ? 'Sai mật khẩu · còn ' + left + ' lần thử' : 'Sai quá nhiều lần, thử lại sau 15 phút.');
    return { token: await newSession(env, role, name, ua), name: role === 'admin' ? ADMIN_SHOW : name };
  },

  /* ----- đã đăng nhập ----- */
  'GET /api/me': async (env, req) => {
    const s = await session(env, req);
    const devs = (await env.DB.prepare('SELECT endpoint FROM devices WHERE token=?').bind(s.token).all()).results || [];
    const a = s.role === 'staff' ? await acct(env, s.name) : null;
    return {
      role: s.role, name: s.name, show: s.role === 'admin' ? ADMIN_SHOW : s.name, level: s.level, defaultPw: !!(a && !a.pw),
      avatar: (await kvGet(env, 'av:' + s.name)) || '',
      media: s.role === 'admin' || ((await kvGet(env, 'media')) || []).includes(s.name),
      pg: s.role === 'staff' && !!((await kvGet(env, 'pg_cfg')) || {})[s.name],
      unread: await unreadOf(env, s), endpoints: devs.map(d => d.endpoint), kinds: KINDS
    };
  },

  /** Ảnh đại diện tự đặt (ảnh nhỏ dạng data:image/jpeg;base64, đã thu nhỏ ở máy). Gửi '' để về logo mặc định. */
  'POST /api/avatar': async (env, req) => {
    const s = await session(env, req), b = await body(req);
    const img = String(b.img || '');
    if (img && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 60000)) fail(400, 'Ảnh không hợp lệ hoặc quá lớn.');
    if (img) await kvSet(env, 'av:' + s.name, img);
    else await env.DB.prepare('DELETE FROM kv WHERE k=?').bind('av:' + s.name).run();
    return { avatar: img };
  },

  'POST /api/password': async (env, req) => {
    const s = await session(env, req), b = await body(req);
    const pw = pwValid(b.pw);
    if (s.role === 'admin') {
      if (!(await hashOk(await kvGet(env, 'admin_pw'), b.old))) fail(400, 'Mật khẩu cũ không đúng.');
      await kvSet(env, 'admin_pw', await pwHash(pw));
      await env.DB.prepare("DELETE FROM sessions WHERE role='admin' AND token<>?").bind(s.token).run();
    } else {
      const a0 = await acct(env, s.name);
      // Lần đầu (đang dùng mật khẩu mặc định): đã đăng nhập rồi nên không cần nhập lại mật khẩu cũ
      if (a0 && a0.pw && !(await staffPwOk(a0, b.old))) fail(400, 'Mật khẩu cũ không đúng.');
      await env.DB.prepare('INSERT INTO acct(name,pw,role) VALUES(?,?,0) ON CONFLICT(name) DO UPDATE SET pw=excluded.pw')
        .bind(s.name, JSON.stringify(await pwHash(pw))).run();
      await env.DB.prepare("DELETE FROM sessions WHERE role='staff' AND name=? AND token<>?").bind(s.name, s.token).run();
    }
    await env.DB.prepare('DELETE FROM devices WHERE token NOT IN (SELECT token FROM sessions)').run();
    return { ok: true };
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

  /** Tin chưa xem (chuông đầu trang) */
  'GET /api/unread': async (env, req) => {
    const s = await session(env, req), v = visibleSql(s);
    const rows = (await env.DB.prepare('SELECT id,at,kind,title,body,url FROM notifs WHERE id>? AND ' + v.where +
      ' AND at>? AND id NOT IN (SELECT nid FROM nstat WHERE who=? AND seen IS NOT NULL) ORDER BY id DESC LIMIT 50').bind(s.read_id, ...v.args, now() - 30 * DAY, whoOf(s)).all()).results || [];
    return { items: rows };
  },
  /** Bấm 1 tin → tin đó mất khỏi chuông. {all:true} = xem hết */
  'POST /api/seen': async (env, req) => {
    const s = await session(env, req), b = await body(req);
    if (b.all) {
      const v = visibleSql(s);
      const m = await env.DB.prepare('SELECT MAX(id) AS m FROM notifs WHERE ' + v.where).bind(...v.args).first();
      const id = Math.max(s.read_id, (m && m.m) || 0);
      await env.DB.prepare("UPDATE sessions SET read_id=? WHERE role=? AND (role='admin' OR name=?)").bind(id, s.role, s.name || '').run();
      await kvSet(env, 'seen:' + whoOf(s), []);
      return { unread: 0 };
    }
    const id = Number(b.id) || 0;
    if (id) await env.DB.prepare('INSERT INTO nstat(nid,who,seen) VALUES(?,?,?) ON CONFLICT(nid,who) DO UPDATE SET seen=COALESCE(nstat.seen,excluded.seen)').bind(id, whoOf(s), now()).run();
    return { unread: await unreadOf(env, s) };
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
    const devs = (await env.DB.prepare('SELECT d.*, s.role, s.name, s.read_id FROM devices d JOIN sessions s ON s.token=d.token WHERE d.token=?').bind(s.token).all()).results || [];
    if (!devs.length) fail(400, 'Máy này chưa bật thông báo.');
    return pushTo(env, devs, { id: 0, kind: 'test', title: 'Tin thử', body: 'Thông báo đã hoạt động trên máy này ✅', url: '' });
  },

  /** Cổng cho giao diện cũ của GAS: google.script.run.fn(...args) → { r } */
  'POST /api/rpc': async (env, req) => {
    const s = await session(env, req), b = await body(req);
    const def = RPC[String(b.fn || '')];
    if (!def) fail(400, 'Chức năng "' + b.fn + '" đang được chuyển sang app mới, anh/chị dùng tạm GAS cũ.');
    if (def.level && s.level < def.level) fail(403, def.level >= 2 ? 'Chỉ ADMIN 2 được dùng chức năng này.' : 'Bạn chưa được cấp quyền ADMIN.');
    const G = new Ctx(env, s); G.notify = notify;
    const args = Array.isArray(b.args) ? b.args : [];
    return { r: await def.fn(G, ...args.slice(def.pw ? 1 : 0)) };
  },

  /* ----- ADMIN 2 ----- */
  'GET /api/admin': async (env, req) => {
    await session(env, req, 2);
    const devs = (await env.DB.prepare(
      'SELECT d.id,d.created,d.last_ok,d.fails,d.ua,s.role,s.name FROM devices d JOIN sessions s ON s.token=d.token ORDER BY s.role,s.name'
    ).all()).results || [];
    const names = await staffNames(env);
    const accs = {};
    ((await env.DB.prepare('SELECT name,pw,role FROM acct').all()).results || []).forEach(a => { accs[a.name] = a; });
    return {
      accounts: names.map(n => ({ name: n, role: (accs[n] || {}).role || 0, custom: !!(accs[n] && accs[n].pw), def: defaultPw(n) })),
      devices: devs, kinds: KINDS, cfg: await kindCfg(env), version: VERSION, google: await google.googleInfo(env.DB),
      master: !!(await kvGet(env, 'master_pw')), media: (await kvGet(env, 'media')) || []
    };
  },

  'POST /api/admin/acct': async (env, req) => {
    await session(env, req, 2);
    const b = await body(req), name = String(b.name || '');
    if ((await staffNames(env)).indexOf(name) < 0) fail(400, 'Không tìm thấy nhân viên.');
    if (b.role !== undefined) {
      const role = Number(b.role) >= 2 ? 2 : 0;   // chỉ còn NV / Trưởng ca
      await env.DB.prepare('INSERT INTO acct(name,role) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET role=excluded.role').bind(name, role).run();
    }
    if (b.media !== undefined) {   // quyền tab Truyền thông
      const m = ((await kvGet(env, 'media')) || []).filter(x => x !== name);
      if (b.media) m.push(name);
      await kvSet(env, 'media', m);
    }
    if (b.resetPw) {
      await env.DB.prepare('UPDATE acct SET pw=NULL WHERE name=?').bind(name).run();
      await env.DB.prepare("DELETE FROM devices WHERE token IN (SELECT token FROM sessions WHERE role='staff' AND name=?)").bind(name).run();
      await env.DB.prepare("DELETE FROM sessions WHERE role='staff' AND name=?").bind(name).run();
    }
    return { ok: true };
  },

  /** Mật khẩu chung cho mọi NV (để ADMIN test). {pw} bật/đổi · {off:true} tắt */
  'POST /api/admin/master': async (env, req) => {
    await session(env, req, 2);
    const b = await body(req);
    if (b.off) await env.DB.prepare("DELETE FROM kv WHERE k='master_pw'").run();
    else {
      const pw = String(b.pw || '').trim();
      if (pw.length < 4) fail(400, 'Mật khẩu chung cần ít nhất 4 ký tự.');
      await kvSet(env, 'master_pw', await pwHash(pw));
    }
    return { master: !b.off };
  },

  'POST /api/admin/kinds': async (env, req) => {
    await session(env, req, 2);
    const b = await body(req), out = { staff: {}, admin: {} };
    for (const k of Object.keys(KINDS)) {
      out.staff[k] = !KINDS[k].admin && !!(b.staff || {})[k];
      out.admin[k] = (b.admin || {})[k] !== false;
    }
    await kvSet(env, 'kinds', out);
    return { cfg: await kindCfg(env) };
  },

  'POST /api/admin/send': async (env, req) => {
    await session(env, req, 2);
    const b = await body(req);
    if (!clip(b.title, 200) && !clip(b.body, 3000)) fail(400, 'Nhập tiêu đề hoặc nội dung.');
    const to = b.to === 'admin' ? false : b.to === 'all' ? true : Array.isArray(b.to) ? b.to : true;
    return notify(env, { kind: 'msg', title: b.title || 'Thông báo', body: b.body, staff: to, admin: true, force: true });
  },

  'POST /api/admin/device/del': async (env, req) => {
    await session(env, req, 2);
    await env.DB.prepare('DELETE FROM devices WHERE id=?').bind(Number((await body(req)).id) || 0).run();
    return { ok: true };
  },

  'POST /api/admin/notif/del': async (env, req) => {
    await session(env, req, 2);
    await env.DB.prepare('DELETE FROM notifs WHERE id=?').bind(Number((await body(req)).id) || 0).run();
    return { ok: true };
  },

  'GET /api/admin/auto': async (env, req) => {
    await session(env, req, 2);
    return { auto: await autoInfo(new Ctx(env)) };
  },
  'POST /api/admin/auto': async (env, req) => {
    await session(env, req, 2);
    try { return { auto: await autoSave(new Ctx(env), await body(req)) }; } catch (e) { fail(400, e.message); }
  },
  'POST /api/admin/auto/test': async (env, req) => {
    await session(env, req, 2);
    const out = await runAuto(new Ctx(env), notify, { test: true });
    return { sent: out.length, items: out };
  },
  'POST /api/admin/google': async (env, req) => {
    await session(env, req, 2);
    const b = await body(req);
    await google.saveClient(env.DB, b.clientId, b.clientSecret);
    return { google: await google.googleInfo(env.DB) };
  },
  'POST /api/admin/google/start': async (env, req, url) => {
    await session(env, req, 2);
    const state = rnd(16);
    await kvSet(env, 'gstate', { state, t: now() });
    return { url: await google.authUrl(env.DB, url.origin, state) };
  }
};

/** Google gọi về sau khi anh bấm Cho phép */
const LICH = lichRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail });
Object.keys(LICH).forEach(k => { if (k[0] !== '_') routes[k] = LICH[k]; });
Object.assign(routes, vpRoutes({ session, body, notify, fail, kvGet, kvSet }));
const PC = pcRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail });
Object.keys(PC).forEach(k => { if (k[0] !== '_') routes[k] = PC[k]; });
const PGS = pgsRoute({ session, kvGet, kvSet, staffNames, notify });
Object.assign(routes, overviewRoutes({ session, kvGet, kvSet, fail, PC, PGS }));
Object.assign(routes, cvqlRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail }));
const V3 = v3Routes({ weekView: LICH._weekView, session, body, kvGet, kvSet, notify, pushTo, staffNames, whoOf, visibleSql, fail, clip, unreadOf, resolveName, ADMIN_NAME });
Object.keys(V3).forEach(k => { if (k[0] !== '_') routes[k] = V3[k]; });
const TR = toroiRoute({ session });
const B4 = b4Routes({ session, body, notify, fail, kvGet, kvSet, staffNames, PC, PGS });
Object.keys(B4).forEach(k => { if (k[0] !== '_') routes[k] = B4[k]; });
const DASH = dashRoutes({ session, body, kvGet, kvSet, staffNames, fail });
Object.keys(DASH).forEach(k => { routes[k] = DASH[k]; });
const CHAT = chatRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, PC, ADMIN_SHOW });
Object.keys(CHAT).forEach(k => { if (k[0] !== '_') routes[k] = CHAT[k]; });

async function googleCallback(env, url) {
  const st = await kvGet(env, 'gstate');
  const back = msg => Response.redirect(url.origin + '/?google=' + encodeURIComponent(msg), 302);
  if (!st || st.state !== url.searchParams.get('state') || now() - st.t > 15 * 60000) return back('Phiên kết nối hết hạn, bấm Kết nối lại.');
  if (url.searchParams.get('error')) return back('Đã huỷ: ' + url.searchParams.get('error'));
  try { await google.callback(env.DB, url.origin, url.searchParams.get('code')); } catch (e) { return back(e.message); }
  await env.DB.prepare("DELETE FROM kv WHERE k='gstate'").run();
  return back('ok');
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/zalo_verifier')) { const r = await CHAT._zlVerify(env, url); if (r) return r; }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (url.pathname === '/api/fb/hook') return CHAT._fbHook(env, req, url, ctx);
    if (url.pathname === '/api/zalo/hook') return CHAT._zlHook(env, req, url, ctx);
    if (url.pathname === '/api/chat/fb/cb') return CHAT._fbCb(env, url);
    if (url.pathname === '/api/chat/zalo/cb') return CHAT._zlCb(env, url);
    if (url.pathname === '/api/tr' && req.method === 'POST') return TR(env, req, ctx);
    if (url.pathname === '/api/pgs' && req.method === 'POST') return PGS.route(env, req);
    if (url.pathname === '/api/boot' && !ORIGIN_SAVED) { // địa chỉ app → "sub" của VAPID (Apple bắt buộc)
      ORIGIN_SAVED = true;
      if ((await kvGet(env, 'origin')) !== url.origin) await kvSet(env, 'origin', url.origin);
    }
    if (url.pathname === '/api/google/callback') return googleCallback(env, url);
    if (url.pathname.startsWith('/api/lich/s/')) return LICH._userscript(env, req, url);
    const h = routes[req.method + ' ' + url.pathname];
    if (!h) return json({ error: 'Không có API này.' }, 404);
    try {
      return json(await h(env, req, url));
    } catch (e) {
      if (e instanceof HttpErr) return json({ error: e.message }, e.status);
      if (e instanceof UserErr) return json({ error: e.message }, 400);
      console.error(e);
      return json({ error: 'Lỗi máy chủ: ' + (e && e.message) }, 500);
    }
  },

  async scheduled(ev, env, ctx) {
    if (ev.cron === MIN_CRON) { try { await CHAT._cron(env); } catch (e) { console.error('chat', e); } return; }
    if (ev.cron !== CLEAN_CRON) {   // mỗi 5 phút: nhắc việc / báo trễ / tổng kết
      try { await releaseQuiet(env); } catch (e) { console.error('quiet', e); }
      try { await PC._leads(env, true); } catch (e) { console.error('pclead', e); }
      try { await runAuto(new Ctx(env), notify); } catch (e) { console.error('auto', e); }
      try { await V3._cron(env); } catch (e) { console.error('v3cron', e); }
      try { await toroiCron(env); } catch (e) { console.error('toroi', e); }
      try { await LICH._cron(env); } catch (e) { console.error('lich', e); }
      try { await PGS.cron(env); } catch (e) { console.error('pgs', e); }
      try { await PC._cron(env); } catch (e) { console.error('pc', e); }
      try { await B4._cron(env); } catch (e) { console.error('b4', e); }
      return;
    }
    await env.DB.batch([
      env.DB.prepare('DELETE FROM notifs WHERE at<? AND kind NOT IN (SELECT value FROM json_each(?))').bind(now() - KEEP_NOTIF_DAYS * DAY, JSON.stringify(KEEP_LONG)),
      env.DB.prepare('DELETE FROM notifs WHERE at<?').bind(now() - 365 * DAY),
      env.DB.prepare('DELETE FROM devices WHERE fails>=20'),
      env.DB.prepare('DELETE FROM chat_msg WHERE at<?').bind(now() - 365 * DAY),
      env.DB.prepare('DELETE FROM chat_conv WHERE last_at<?').bind(now() - 365 * DAY),
      env.DB.prepare("DELETE FROM kv WHERE k LIKE 'fail:%'"),
      env.DB.prepare('DELETE FROM sessions WHERE last<? AND token NOT IN (SELECT token FROM devices)').bind(now() - 180 * DAY)
    ]);
  }
};
