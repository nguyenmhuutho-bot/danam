// App 58250 — máy chủ (Cloudflare Worker). Trang app nằm trong public/, API ở /api/*.
import { lapDa } from './lap.js';
import { KINDS } from './kinds.js';
import { newVapid, sendPush, b64u } from './push.js';
import { Ctx, UserErr, defaultPw, noAccent } from './gas/core.js';
import { runAuto, autoInfo, autoSave } from './gas/auto.js';
const CLEAN_CRON = '0 20 * * *';
const MIN_CRON = '* * * * *';   // mỗi phút: nhắc tin nhắn khách chờ (chat.js)
import * as google from './google.js';
import { RPC } from './gas/rpc.js';
import { v3Routes } from './v3.js';
import { toroiRoute, toroiCron, trMap, toroiToday } from './toroi.js';
import { chepCron } from './trchep.js';
import { donCron } from './donlieu.js';
import { lichRoutes } from './lich.js';
import { xcRoutes } from './xepca.js';
import { phepRoutes } from './phep.js';
import { vtbRoutes } from './vtb.js';
import { cvvRoutes } from './cvvung.js';
import { ttVungRoutes } from './ttvung.js';
import { bctRoutes } from './bctet.js';
import { demTin } from './demtin.js';
import { nhanSuRoutes } from './nhansu.js';
import { pcRoutes } from './phancong.js';
import { lichMwg } from './lichmwg.js';
import { vpRoutes } from './vipham.js';
import { pgsRoute } from './pgsales.js';
import { overviewRoutes, anOf } from './overview.js';
import { cvqlRoutes } from './cvql.js';

import { dashRoutes, maMap } from './dash.js';
import { b4Routes } from './b4.js';
import { chatRoutes } from './chat.js';
import { eventRoutes } from './event.js';
import { tuanRoutes } from './tuan.js';
import { kkRoutes } from './kiemke.js';
import { tgRoutes } from './thaygia.js';
import { lvRoutes } from './live.js';
import { qstRoutes } from './quyst.js';
import { vppRoutes } from './vpp.js';
import { snvRoutes } from './nhacviec.js';
import { cnRoutes } from './congno.js';
import { jcRoutes } from './jobcard.js';
import { qtRoutes } from './quytrinh.js';
import { nmRoutes } from './nhamoi.js';
import { pmhRoutes } from './pmh.js';
import { ttRoutes } from './tiktok.js';
import { ccaRoutes } from './chotca.js';
import { ckRoutes } from './camket.js';
import { khRoutes } from './kehoach.js';
import { gomGui } from './gomgui.js';
import { soGhi, soGhiNhieu, soNhac, soGui, theoDoiRoutes } from './theodoi.js';
import { timRoutes } from './tim.js';
import { bgRoutes } from './baogia.js';
import { pbhRoutes } from './baohanh.js';
import { popupRoutes } from './popup.js';
import { lineRoutes } from './line.js';

const VERSION = '4.146.0';
const DAY = 86400000;
const KEEP_NOTIF_DAYS = 120;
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
/** Tài khoản quản lý ngoài danh sách STAFF (kv tk_ql: [{n, ma}]): đăng nhập bằng mã, quyền như ADMIN, không có việc hằng ngày / phân công. */
/** Mọi tên đăng nhập được = STAFF + tài khoản quản lý. */
async function staffNames(env) {
  const r = (await env.DB.prepare("SELECT 's' t, v FROM props WHERE k='STAFF' UNION ALL SELECT 'q', v FROM kv WHERE k='tk_ql'").all()).results || [];
  const get = t => { try { const a = JSON.parse((r.find(x => x.t === t) || {}).v || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
  const a = get('s').map(String);
  return a.concat(get('q').map(x => String(x.n)).filter(n => a.indexOf(n) < 0));
}
const qlAcc = async (env, name) => ((await kvGet(env, 'tk_ql')) || []).find(x => x.n === name) || null;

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
    const q = ((await kvGet(env, 'tk_ql')) || []).find(x => String(x.ma) === t);
    if (q) return q.n;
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
/** Bot LINE gọi thẳng các API trong app: phiên gắn vào chính đối tượng Request vừa tạo, bên ngoài không giả được. who = tên người ra lệnh có tài khoản quản lý */
const TRONG = new WeakMap();
async function goiTrong(env, key, o = {}) {
  const [method, path] = key.split(' '), url = new URL('https://trong' + path); Object.keys(o.q || {}).forEach(k => url.searchParams.set(k, o.q[k]));
  const req = new Request(url, o.body ? { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body) } : { method });
  TRONG.set(req, { token: '', role: o.who ? 'staff' : 'admin', name: o.who || 'ADMIN', level: 2, read_id: 0, last: now() });
  return routes[key](env, req, url);
}
/** Phiên hiện tại: { token, role:'admin'|'staff', name, level: 0|1|2, read_id } */
async function session(env, req, needLevel) {
  const trong = TRONG.get(req); if (trong) { if (needLevel && trong.level < needLevel) fail(403, 'Chưa đủ quyền.'); return trong; }
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.get('Authorization') || '');
  const s = m ? await env.DB.prepare('SELECT * FROM sessions WHERE token=?').bind(m[1]).first() : null;
  if (!s) fail(401, 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại.');
  if (s.role === 'admin') s.level = 2;
  else {
    if ((await staffNames(env)).indexOf(s.name) < 0) fail(401, 'Tài khoản không còn trong danh sách nhân viên.');
    // Trưởng ca (acct.role 2) = như ADMIN · Leader (1) chỉ theo Phân công hôm nay (MXH + 8NTTT), không đặt tay
    const r = (await acct(env, s.name)).role || 0;
    s.level = r >= 2 || await qlAcc(env, s.name) ? 2 : (await PC._leads(env)).indexOf(s.name) >= 0 ? 1 : 0;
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
async function unreadOf(env, s) { return (await demTin(env.DB, visibleSql(s), whoOf(s), s.read_id)).n; }

/**
 * Gửi thông báo: lưu lịch sử + đẩy tới các máy được nhận.
 * o.im = 1: chỉ nằm trong app, điện thoại không reo · o.gom = {k, t, h}: gom chung với các việc khác của bạn đó (gomgui.js) · o.thay = 'đầu tiêu đề': xoá tin cũ cùng loại, cùng người có tiêu đề bắt đầu như vậy
 * o: { kind, title, body, url, staff: true|false|[tên NV,...] (mặc định theo cài đặt loại tin), admin: true|false }
 */
/** Bỏ icon/emoji trong tin (3.12): tin gọn, đọc thẳng nội dung */
export function plain(t) {
  return String(t == null ? '' : t)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
    .replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+/gm, '').trim();
}

export async function notify(env, o) {
  if (!o || !plain(o.title) && !plain(o.body)) { console.error('notify: tin trống, không gửi'); return { id: 0, sent: 0, failed: 0 }; }   // gọi sai tham số thì đừng gửi tin trống cho tất cả (02/01)
  const kind = KINDS[o.kind] ? o.kind : 'msg';
  const cfg = await kindCfg(env);
  const toAdmin = o.admin === false ? 0 : (cfg.admin[kind] || o.admin === true ? 1 : 0);
  let toStaff = '', names = null;
  // Loại chỉ dành cho quản lý: vẫn gửi được cho trưởng ca khi nêu đích danh (force + tên)
  if (!KINDS[kind].admin || (o.force && Array.isArray(o.staff))) {
    if (Array.isArray(o.staff)) { names = (o.force || cfg.staff[kind]) ? o.staff.map(String).filter(Boolean) : []; toStaff = names.length ? '|' + names.join('|') + '|' : ''; }
    else if (o.staff === true || (o.staff === undefined && cfg.staff[kind])) toStaff = '*';
  }
  // 4.99.7: việc nhắc nhiều lượt (o.lap): bỏ bạn đã bấm Hoàn tất ở lượt trước. o.moi = việc vừa giao, tính lại từ đầu
  const lap = [].concat(o.lap || []).filter(Boolean);
  if (lap.length && names && names.length) {
    if (o.moi) await env.DB.prepare('DELETE FROM nlap WHERE lap IN (SELECT value FROM json_each(?)) AND who IN (SELECT value FROM json_each(?))').bind(JSON.stringify(lap), JSON.stringify(names)).run();
    else { const da = await lapDa(env.DB, lap); names = names.filter(n => !lap.every(k => da.has(n + '|' + k))); toStaff = names.length ? '|' + names.join('|') + '|' : ''; if (!names.length && !toAdmin) return { id: 0, sent: 0, failed: 0 }; }
  }
  const title = clip(plain(o.title), 200) || 'Thông báo', body = clip(plain(o.body), 3000), url = clip(o.url, 500);
  if (o.gom && names) {   // cất lại, cuối lượt cron gom mỗi người 1 tin. Lỗi thì gửi như thường
    if (!names.length) return { id: 0, sent: 0, failed: 0 };
    try {
      await env.DB.prepare('INSERT INTO ngom(at,d,k,who,t,h,title,body,url,kind,lap) SELECT ?,?,?,value,?,?,?,?,?,?,? FROM json_each(?)')
        .bind(now(), new Date(now() + 252e5).toISOString().slice(0, 10), o.gom.k, clip(plain(o.gom.t), 80), o.gom.h || null, title, clip(body, 600), url || '', kind, lap.join('|') || null, JSON.stringify([...new Set(names)])).run();
      return { id: 0, sent: 0, failed: 0, gom: 1 };
    } catch (e) { console.error('ngom', e && e.message); }
  }
  if (o.thay) await xoaCu(env, kind, toStaff, o.thay);
  // 4.10.0: feed:false = chỉ đẩy về máy, không lưu hộp thư; replace:true = xoá tin cùng loại + cùng link trước đó (1 thẻ/khách)
  if (o.replace && url) {
    const old = (await env.DB.prepare('SELECT id FROM notifs WHERE kind=? AND url=? AND urgent=0').bind(kind, url).all()).results || [];
    if (old.length) await env.DB.batch(old.flatMap(x => [env.DB.prepare('DELETE FROM nstat WHERE nid=?').bind(x.id), env.DB.prepare('DELETE FROM notifs WHERE id=?').bind(x.id)]));
  }
  const r = o.feed === false ? { meta: { last_row_id: 0 } } : await env.DB.prepare('INSERT INTO notifs(at,kind,title,body,url,to_admin,to_staff,urgent,img,sender,due,need_img,lap,im,xn) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(now(), kind, title, body, url, toAdmin, toStaff, o.urgent ? 1 : 0, clip(o.img, 200) || null, o.sender || null, o.due || null, o.need_img ? 1 : 0, lap.join('|') || null, o.im ? 1 : null, o.xn ? 1 : null).run();
  const id = r.meta.last_row_id;
  // 4.82: ghi sổ theo từng nhân viên (kể cả bạn chưa bật thông báo) để quản lý xem ai nhận, ai đọc
  let so = {};
  if (toStaff) {
    const ql = new Set(((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n)));
    so = await soGhi(env, { id, kind, title, body, im: o.im }, (toStaff === '*' ? await staffNames(env) : names).filter(x => !ql.has(x)));
  }
  if (o.im) return { id, sent: 0, failed: 0 };
  const conds = [], args = [];
  if (toAdmin) conds.push("s.role='admin'");
  if (toStaff === '*') conds.push("s.role='staff'");
  else if (names && names.length) { conds.push("(s.role='staff' AND s.name IN (" + names.map(() => '?').join(',') + '))'); args.push(...names); }
  if (!conds.length) return { id, sent: 0, failed: 0 };
  const devs = (await env.DB.prepare(
    'SELECT d.*, s.role, s.name, s.read_id FROM devices d JOIN sessions s ON s.token=d.token WHERE ' + conds.join(' OR ')
  ).bind(...args).all()).results || [];
  return Object.assign({ id }, await pushTo(env, devs, { id, kind, title, body, url, urgent: o.urgent ? 1 : 0, sender: o.sender || '', due: o.due || '', so }));
}

async function xoaCu(env, kind, to, dau) {
  const L = JSON.stringify(((await env.DB.prepare('SELECT id FROM notifs WHERE at>? AND kind=? AND to_staff=? AND urgent=0 AND substr(title,1,?)=?').bind(now() - 7 * DAY, kind, to, dau.length, dau).all()).results || []).map(x => x.id));
  if (L !== '[]') await env.DB.batch([env.DB.prepare('DELETE FROM nstat WHERE nid IN (SELECT value FROM json_each(?))').bind(L), env.DB.prepare('DELETE FROM notifs WHERE id IN (SELECT value FROM json_each(?))').bind(L)]);
}
/** Nhiều người, mỗi người 1 tin riêng: L = [{n, title, body, url, kind, lap, thay}]. Ghi gộp để không tốn mỗi người 7 truy vấn */
async function guiNhieu(env, L) {
  const t = now(); L = L.map(x => ({ ...x, kind: KINDS[x.kind] ? x.kind : 'msg', title: clip(plain(x.title), 200), body: clip(plain(x.body), 3000), url: x.url || '', lap: (x.lap || []).join('|') || null }));
  const cu = L.filter(x => x.thay); if (cu.length) await env.DB.prepare('DELETE FROM notifs WHERE at>? AND kind=? AND substr(title,1,?)=? AND to_staff IN (SELECT value FROM json_each(?))').bind(t - 3 * DAY, cu[0].kind, cu[0].thay.length, cu[0].thay, JSON.stringify(cu.map(x => '|' + x.n + '|'))).run();
  const R = await env.DB.batch(L.map(x => env.DB.prepare('INSERT INTO notifs(at,kind,title,body,url,to_admin,to_staff,urgent,need_img,lap) VALUES(?,?,?,?,?,0,?,0,0,?)').bind(t, x.kind, x.title, x.body, x.url, '|' + x.n + '|', x.lap)));
  L.forEach((x, i) => { x.id = R[i].meta.last_row_id; });
  await soGhiNhieu(env, L); const M = {}; L.forEach(x => { (M[x.n] = M[x.n] || []).push(x); });
  const devs = (await env.DB.prepare("SELECT d.*, s.role, s.name, s.read_id FROM devices d JOIN sessions s ON s.token=d.token WHERE s.role='staff' AND s.name IN (SELECT value FROM json_each(?))").bind(JSON.stringify(Object.keys(M))).all()).results || [];
  return pushTo(env, devs, { so: {} }, M);
}

/** 4.106: tin đẩy — không icon, tiêu đề chữ thường (anh duyệt hình mẫu 28/12); tin khẩn thêm người gửi + hạn */
function pushTitle(n) {
  let t = plain(n.title) || 'Thông báo';
  if (n.urgent && !/khẩn/i.test(t)) t = 'Khẩn · ' + t;
  return t;
}
function pushBody(n) {
  const b = plain(n.body);
  if (!n.urgent) return b;
  const who = n.sender ? (n.sender === '@admin' ? 'Quản lý' : n.sender) : '';
  const meta = [who && 'Từ ' + who, n.due && 'Hạn ' + n.due, 'Mở app để xác nhận'].filter(Boolean).join(' · ');
  return (b ? b + '\n' : '') + meta;
}

async function pushTo(env, devs, n, rieng) {   // rieng = { tên: [tin riêng của bạn đó] } (guiNhieu)
  if (!devs.length) return { sent: 0, failed: 0 };
  const v = await vapid(env), contact = (await kvGet(env, 'origin')) || 'mailto:admin@example.com';
  const badges = {}, ten = d => d.role === 'staff' ? d.name : '', so = n.so || await soNhac(env, n.id, [...new Set(devs.map(ten).filter(Boolean))]), kq = {}, okd = [];
  let sent = 0, failed = 0;
  await Promise.all(devs.flatMap(d => (rieng ? rieng[d.name] || [] : [n]).map(async n => {
    const rr = n.r || so[ten(d)];
    try {
      if (rieng) badges[d.token] = undefined; else if (!(d.token in badges)) badges[d.token] = await unreadOf(env, { role: d.role, name: d.name, read_id: d.read_id });
      const status = await sendPush(v, contact, d, {
        id: n.id, title: pushTitle(n), body: pushBody(n), url: n.url || '', badge: badges[d.token], urgent: n.urgent ? 1 : 0, r: rr
      }, { urgency: n.urgent || n.kind === 'test' || n.kind === 'err' ? 'high' : 'normal' });
      if (status >= 200 && status < 300) {
        sent++; okd.push(d.id);
        if (rr) kq[rr] = true;
      } else {
        failed++;
        if (rr && !kq[rr]) kq[rr] = false;
        if (status === 404 || status === 410) await env.DB.prepare('DELETE FROM devices WHERE id=?').bind(d.id).run();
        else await env.DB.prepare('UPDATE devices SET fails=fails+1 WHERE id=?').bind(d.id).run();
      }
    } catch (e) {
      failed++;
      if (rr && !kq[rr]) kq[rr] = false;
      console.error('push', e && e.message);
    }
  })));
  if (okd.length) await env.DB.prepare('UPDATE devices SET last_ok=?, fails=0 WHERE id IN (SELECT value FROM json_each(?))').bind(now(), JSON.stringify(okd)).run();
  await soGui(env, kq);
  return { sent, failed };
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
    let ok = false, role = 'staff', chung = 0;
    if (name === ADMIN_NAME) { ok = await hashOk(await kvGet(env, 'admin_pw'), b.pw); role = 'admin'; }
    else {
      ok = await staffPwOk(await acct(env, name), b.pw);
      if (!ok) { ok = await hashOk(await kvGet(env, 'master_pw'), b.pw); chung = ok ? 1 : 0; }   // mật khẩu chung (ADMIN bật để test)
    }
    const left = await guard(env, ip, ok);
    if (!ok) fail(401, left ? 'Sai mật khẩu · còn ' + left + ' lần thử' : 'Sai quá nhiều lần, thử lại sau 15 phút.');
    return { token: await newSession(env, role, name, ua), chung, name: role === 'admin' ? ADMIN_SHOW : name };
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
      ql: s.role === 'staff' && !!(await qlAcc(env, s.name)),
      pg: s.role === 'staff' && !!((await kvGet(env, 'pg_cfg')) || {})[s.name],
      an: anOf(await kvGet(env, 'mn_an')),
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
    if (!(await demTin(env.DB, v, whoOf(s), s.read_id)).m) return { items: [] };   // không có tin nào chưa xem thì khỏi dò bảng tin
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
    const accs = {}, ql = (await kvGet(env, 'tk_ql')) || [], ma = {}, mm = await maMap(env, staffNames, kvGet);
    Object.keys(mm).forEach(k => { ma[mm[k]] = k; });
    ql.forEach(x => { ma[x.n] = String(x.ma); });
    ((await env.DB.prepare('SELECT name,pw,role FROM acct').all()).results || []).forEach(a => { accs[a.name] = a; });
    return {
      accounts: names.map(n => ({ name: n, ma: ma[n] || '', ql: ql.some(x => x.n === n) || (accs[n] || {}).role >= 2, custom: !!(accs[n] && accs[n].pw), def: defaultPw(n) })),
      devices: devs, kinds: KINDS, cfg: await kindCfg(env), version: VERSION, google: await google.googleInfo(env.DB),
      master: !!(await kvGet(env, 'master_pw')), media: (await kvGet(env, 'media')) || []
    };
  },

  'POST /api/admin/acct': async (env, req) => {
    await session(env, req, 2);
    const b = await body(req), name = String(b.name || '');
    if ((await staffNames(env)).indexOf(name) < 0) fail(400, 'Không tìm thấy nhân viên.');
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
const XC = xcRoutes({ session, body, kvGet, kvSet, staffNames, fail, notify });
Object.keys(XC).forEach(k => { if (k[0] !== '_') routes[k] = XC[k]; });
const PHEP = phepRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail });
Object.keys(PHEP).forEach(k => { if (k[0] !== '_') routes[k] = PHEP[k]; });
const LICH = lichRoutes({ luuPc: (...a) => PC._luu(...a), sauLich: (...a) => LMWG._tay(...a), xepCa: XC, session, body, kvGet, kvSet, notify, staffNames, fail });
Object.keys(LICH).forEach(k => { if (k[0] !== '_') routes[k] = LICH[k]; });
Object.assign(routes, vpRoutes({ session, body, notify, fail, kvGet, kvSet }));
const PC = pcRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, cuoiCa: (...a) => CCA._leader(...a) });
const LMWG = lichMwg({ kvGet, kvSet, notify, staffNames, PC });
Object.keys(PC).forEach(k => { if (k[0] !== '_') routes[k] = PC[k]; });
const PGS = pgsRoute({ session, kvGet, kvSet, staffNames, notify });
Object.assign(routes, overviewRoutes({ session, kvGet, kvSet, fail, PGS, vtbDem: async env => (await VTB._dem(env)) + (await CVV._dem(env)) }));
const CVQL = cvqlRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, lichKey: env => LICH._key(env), phepCo: env => PHEP._co(env), mail: { giao: (...a) => PMH._giao(...a), bao: (...a) => PMH._bao(...a) }, qt: { giao: (...a) => QT._giao(...a), nhan: (...a) => QT._nhan(...a) } });
Object.assign(routes, CVQL);
const V3 = v3Routes({ weekView: LICH._weekView, session, body, kvGet, kvSet, notify, pushTo, staffNames, whoOf, visibleSql, fail, clip, unreadOf, resolveName, ADMIN_NAME });
Object.keys(V3).forEach(k => { if (k[0] !== '_') routes[k] = V3[k]; });
const TR = toroiRoute({ session, notify });
const EV = eventRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail });
Object.keys(EV).forEach(k => { if (k[0] !== '_') routes[k] = EV[k]; });
const TUAN = tuanRoutes({ session, kvGet, kvSet, staffNames, evChot: (...a) => EV._chot(...a) });
Object.keys(TUAN).forEach(k => { if (k[0] !== '_') routes[k] = TUAN[k]; });
const KK = kkRoutes({ session, body, kvGet, notify, staffNames, fail });
Object.keys(KK).forEach(k => { if (k[0] !== '_') routes[k] = KK[k]; });
const QST = qstRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, ADMIN_SHOW }), VPP = vppRoutes({ session, body, kvGet, kvSet, notify, fail, ADMIN_SHOW });
const SNV = snvRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail });
const CN = cnRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, toQL: (...a) => B4._toQL(...a) });
const JC = jcRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, toQL: (...a) => B4._toQL(...a) });
const QT = qtRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, toQL: (...a) => B4._toQL(...a) });
const NM = nmRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, toQL: (...a) => B4._toQL(...a) });
const BG = bgRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, ADMIN_SHOW });
const PBH = pbhRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, gemini: (...a) => DASH._gemini(...a), ADMIN_SHOW });
const CCA = ccaRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, toQL: (...a) => B4._toQL(...a), gemini: (...a) => DASH._gemini(...a), duties: (...a) => PC._duties(...a), choKhach: (...a) => CHAT._cho(...a), jobcard: env => JC._ds(env) });
const CK = ckRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, toQL: (...a) => B4._toQL(...a), addVp: (...a) => B4._addVp(...a), chotLai: env => TUAN._chotLai(env) });
const KH = khRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, toQL: (...a) => B4._toQL(...a), gemini: (...a) => DASH._gemini(...a) });
const TT = ttRoutes({ session, kvGet, fail });
const PMH = pmhRoutes({ session, body, kvGet, kvSet, fail, staffNames, ADMIN_SHOW, toQL: (...a) => B4._toQL(...a) });
const TG = tgRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, toQL: (...a) => B4._toQL(...a) });
const LV = lvRoutes({ session, body, kvGet, kvSet, notify, fail, toQL: (...a) => B4._toQL(...a) });
[QST, VPP, SNV, CN, JC, QT, NM, PMH, TT, TG, LV, BG, PBH, CCA, CK, KH].forEach(M => Object.keys(M).forEach(k => { if (k[0] !== '_') routes[k] = M[k]; }));
const B4 = b4Routes({ session, body, notify, fail, kvGet, kvSet, staffNames, PC, PGS, EV, KK, QST, VPP, SNV, CN, BG, PBH, CCA, CK, KH, PHEP, JC, QT, NM, TG, LV });
const VTB = vtbRoutes({ session, body, kvGet, kvSet, fail, ADMIN_SHOW, toQL: (...a) => B4._toQL(...a), kpi: (...a) => B4._kpi(...a) });
Object.keys(VTB).forEach(k => { if (k[0] !== '_') routes[k] = VTB[k]; });
const TTV = ttVungRoutes({ session, kvGet, kvSet, fail, toQL: (...a) => B4._toQL(...a) }); Object.keys(TTV).forEach(k => { if (k[0] !== '_') routes[k] = TTV[k]; });
const BCT = bctRoutes({ session, body, kvGet, kvSet, fail, ADMIN_SHOW, toQL: (...a) => B4._toQL(...a) }); Object.keys(BCT).forEach(k => { if (k[0] !== '_') routes[k] = BCT[k]; });
const CVV = cvvRoutes({ tt: TTV._xem, bct: BCT._info, session, body, kvGet, kvSet, fail, ADMIN_SHOW, toQL: (...a) => B4._toQL(...a), nvs: VTB._nvs, toi: VTB._toi });
Object.keys(CVV).forEach(k => { if (k[0] !== '_') routes[k] = CVV[k]; });
Object.keys(B4).forEach(k => { if (k[0] !== '_') routes[k] = B4[k]; });
const DASH = dashRoutes({ session, body, kvGet, kvSet, staffNames, fail });
Object.keys(DASH).forEach(k => { if (k[0] !== '_') routes[k] = DASH[k]; });
Object.assign(routes, popupRoutes({ session, body, kvGet, kvSet, fail, gemini: DASH._gemini }));
const CHAT = chatRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, PC, ADMIN_SHOW });
Object.keys(CHAT).forEach(k => { if (k[0] !== '_') routes[k] = CHAT[k]; });
const LINE = lineRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, B4, DASH, CCA, PGS, toroiToday, goi: goiTrong, CHATDUTY: async env => [await CHAT._duty(env)].filter(Boolean) });
Object.keys(LINE).forEach(k => { if (k[0] !== '_') routes[k] = LINE[k]; });
Object.assign(routes, nhanSuRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail, ADMIN_NAME, ADMIN_SHOW, PC }));
/* Gom tin nhắc: mỗi người 1 tin (gomgui.js). Chạy ở lượt gọi riêng vì lượt cron đã dùng nhiều truy vấn */
const GOM = gomGui({ kvGet, kvSet, guiNhieu, viec: (env, d) => B4._viecNgay(env, d) });
async function gomCron(env) {
  const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) return GOM.chay(env);
  const r = await env.TU.fetch(new Request('https://trong/api/gom/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': k }, body: '{}' })); if (!r.ok) throw new Error('gom trong ' + r.status + ' ' + (await r.text()).slice(0, 150));
}
routes['POST /api/gom/trong'] = async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); return GOM.chay(env); };
/* Thay giá: cron chạy ở lượt gọi riêng, cùng lý do */
async function tgCron(env) {
  const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) return TG._cron(env);
  const r = await env.TU.fetch(new Request('https://trong/api/tg/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': k }, body: '{}' })); if (!r.ok) throw new Error('tg trong ' + r.status + ' ' + (await r.text()).slice(0, 150));
}
routes['POST /api/tg/trong'] = async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); await TG._cron(env); return { ok: true }; };
/* Livestream PG: cron chạy ở lượt gọi riêng, cùng lý do */
async function lvCron(env) {
  const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) return LV._cron(env);
  const r = await env.TU.fetch(new Request('https://trong/api/lv/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': k }, body: '{}' })); if (!r.ok) throw new Error('lv trong ' + r.status + ' ' + (await r.text()).slice(0, 150));
}
routes['POST /api/lv/trong'] = async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); await LV._cron(env); return { ok: true }; };
const NTHEO = theoDoiRoutes({ session, body, kvGet, kvSet, staffNames, fail, pushTo });
Object.keys(NTHEO).forEach(k => { if (k[0] !== '_') routes[k] = NTHEO[k]; });
Object.assign(routes, timRoutes({ session, kvGet, staffNames, fail, ADMIN_SHOW, CHAT, B4, PC }));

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
    if (url.pathname === '/api/line/hook') return LINE._hook(env, req, url, ctx);
    if (url.pathname === '/api/zalo/hook') return CHAT._zlHook(env, req, url, ctx);
    if (url.pathname === '/api/chat/fb/cb') return CHAT._fbCb(env, url);
    if (url.pathname === '/api/chat/zalo/cb') return CHAT._zlCb(env, url);
    if (url.pathname === '/api/trmap') return trMap(env, req, url);
    if (url.pathname === '/api/tr' && req.method === 'POST') return TR(env, req, ctx);
    if (url.pathname === '/api/pgs' && req.method === 'POST') return PGS.route(env, req);
    if (url.pathname === '/api/boot' && !ORIGIN_SAVED) { // địa chỉ app → "sub" của VAPID (Apple bắt buộc)
      ORIGIN_SAVED = true;
      if ((await kvGet(env, 'origin')) !== url.origin) await kvSet(env, 'origin', url.origin);
    }
    if (url.pathname === '/api/google/callback') return googleCallback(env, url);
    if (url.pathname.startsWith('/api/lich/s/')) return LICH._userscript(env, req, url);
    if (url.pathname.startsWith('/api/cvql/s/')) return CVQL._userscript(env, req, url);
    const h = routes[req.method + ' ' + url.pathname];
    if (!h) return json({ error: 'Không có API này.' }, 404);
    try {
      const r = await h(env, req, url);
      return r instanceof Response ? r : json(r);
    } catch (e) {
      if (e instanceof HttpErr) return json({ error: e.message }, e.status);
      if (e instanceof UserErr) return json({ error: e.message }, 400);
      console.error(e);
      return json({ error: 'Lỗi máy chủ: ' + (e && e.message) }, 500);
    }
  },

  async scheduled(ev, env, ctx) {
    if (ev.cron === MIN_CRON) { try { if (await donCron(env, { kvGet, kvSet, google, notify })) return; } catch (e) { console.error('don', e); } try { await CHAT._cron(env); } catch (e) { console.error('chat', e); } try { await chepCron(env); } catch (e) { console.error('chep', e); } return; }
    if (ev.cron !== CLEAN_CRON) {   // mỗi 5 phút: nhắc việc / báo trễ / tổng kết
      try { await LMWG._cron(env); } catch (e) { console.error('lichmwg', e); }
      try { await PC._leads(env, true); } catch (e) { console.error('pclead', e); }
      try { await runAuto(new Ctx(env), notify); } catch (e) { console.error('auto', e); }
      try { await V3._cron(env); } catch (e) { console.error('v3cron', e); }
      try { await toroiCron(env, notify); } catch (e) { console.error('toroi', e); }
      try { await LICH._cron(env); } catch (e) { console.error('lich', e); }
      try { await PHEP._cron(env); } catch (e) { console.error('phep', e); }
      try { await PGS.cron(env); } catch (e) { console.error('pgs', e); }
      try { await XC._cron(env); } catch (e) { console.error('xc', e); }
      try { await PC._cron(env); } catch (e) { console.error('pc', e); }
      try { await B4._cron(env); } catch (e) { console.error('b4', e); }
      try { await EV._cron(env); } catch (e) { console.error('ev', e); }
      try { await TUAN._cron(env); } catch (e) { console.error('tuan', e); }
      try { await KK._cron(env); } catch (e) { console.error('kk', e); }
      try { if (await TG._can(env)) await tgCron(env); } catch (e) { console.error('tg', e); }
      try { if (await LV._can(env)) await lvCron(env); } catch (e) { console.error('lv', e); }
      try { await QST._cron(env); } catch (e) { console.error('qst', e); }
      try { await SNV._cron(env); } catch (e) { console.error('snv', e); }
      try { await CN._cron(env); } catch (e) { console.error('cn', e); }
      try { await JC._cron(env); } catch (e) { console.error('jc', e); }
      try { await NM._cron(env); } catch (e) { console.error('nm', e); }
      try { await PMH._cron(env); } catch (e) { console.error('pmh', e); }
      try { await NTHEO._cron(env); } catch (e) { console.error('xacnhan', e); }
      try { await TT._cron(env); } catch (e) { console.error('tt', e); }
      try { await BG._cron(env); } catch (e) { console.error('bg', e); }
      try { await PBH._cron(env); } catch (e) { console.error('pbh', e); }
      try { await CCA._cron(env); } catch (e) { console.error('cca', e); }
      try { await CK._cron(env); } catch (e) { console.error('ck', e); }
      try { await KH._cron(env); } catch (e) { console.error('kh', e); }
      try { await VTB._cron(env); } catch (e) { console.error('vtb', e); }
      try { await CVV._cron(env); } catch (e) { console.error('cvv', e); }
      try { await BCT._cron(env); } catch (e) { console.error('bct', e); }
      try { await TTV._cron(env); } catch (e) { console.error('ttv', e); }
      try { await LINE._cron(env); } catch (e) { console.error('linecron', e); }
      try { await gomCron(env); } catch (e) { console.error('gom', e); }   // luôn để cuối: gom tin các mục trên vừa cất
      return;
    }
    await env.DB.batch([
      env.DB.prepare('DELETE FROM notifs WHERE at<?').bind(now() - KEEP_NOTIF_DAYS * DAY),
      env.DB.prepare('DELETE FROM ntheo WHERE at<?').bind(now() - KEEP_NOTIF_DAYS * DAY),
      env.DB.prepare('DELETE FROM nlap WHERE at<?').bind(now() - KEEP_NOTIF_DAYS * DAY),
      env.DB.prepare('DELETE FROM devices WHERE fails>=20'),
      env.DB.prepare('DELETE FROM chat_msg WHERE at<?').bind(now() - 365 * DAY),
      env.DB.prepare('DELETE FROM chat_conv WHERE last_at<?').bind(now() - 365 * DAY),
      env.DB.prepare("DELETE FROM kv WHERE k LIKE 'fail:%'"),
      env.DB.prepare("DELETE FROM kv WHERE k>='dmx:' AND k<'dmx;' AND json_extract(v,'$.at')<?").bind(now() - 7 * DAY),
      env.DB.prepare('DELETE FROM sessions WHERE last<? AND token NOT IN (SELECT token FROM devices)').bind(now() - 180 * DAY)
    ]);
    try { await LINE._clean(env); } catch (e) { console.error('lineclean', e); }
  }
};
