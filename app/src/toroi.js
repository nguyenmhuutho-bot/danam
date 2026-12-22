// 🗺️ TUYẾN TỜ RƠI — máy chủ trên Cloudflare (chuyển từ toroi/gas/Code.gs, bỏ GAS).
// Trang toroi/gas/Index.html chạy trong app (public/toroi.html) gọi POST /api/tr {fn, args} như google.script.run cũ.
// Dữ liệu: bảng D1 tr_doc (col, id, ver, d JSON). Ảnh + file xuất: Google Drive của anh (kết nối Google của app).
// Quyền: quản lý = tài khoản app ADMIN (cấp 2). NV = tên đăng nhập app, tự khớp với danh sách nhân viên tờ rơi.
import { Ctx, nowInfo_, noAccent } from './gas/core.js';
import * as google from './google.js';
import { addDays_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { appNameOf } from './lich.js';

const COLS = ['settings', 'staff', 'campaigns', 'analysis', 'track', 'roadshow', 'extra', 'mpoi',
  'assign', 'survey', 'wedit', 'log', 'photos'];
const ADMIN_COLS = ['settings', 'staff', 'campaigns', 'analysis', 'extra', 'mpoi', 'wedit', 'assign'];
const ALL_COLS = COLS.concat(['lead']);
const LOG_KEEP = 300;
const LITE_SKIP = ['photos', 'log'];
const DUP_BITS = 6;
const SHEET_NAME = 'Tờ rơi - Dữ liệu';
const PHOTO_FOLDER = 'Ảnh tờ rơi - ĐMX 07 Lê Văn Hiến';
const EXPORT_FOLDER = 'Tờ rơi - File xuất';
const DATA_FILES = ['core.json', 'streets.json', 'roofs.json', 'roadgraph.json', 'info.json'];
const DATA_PART = 1500000;
const DRIVE = 'https://www.googleapis.com/drive/v3';
const DAY = 864e5;
// Tên app trùng nhau → tên trong danh sách tờ rơi (anh xác nhận 19/12)
const NAME_MAP = { 'Huy (118)': 'Huy', 'Huy (497)': 'HuyE' };

class TrErr extends Error { constructor(code, msg) { super('[' + code + '] ' + msg); } }
const err = (code, msg) => { throw new TrErr(code, msg); };
const now = () => Date.now();
const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fold = s => noAccent(String(s || '')).replace(/\s+/g, ' ').trim();
const today = () => nowInfo_().date;
const dm = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7);
const fmtTime = t => {
  if (!t) return '?';
  const d = nowInfo_(new Date(Number(t)));
  return d.hm + ' ' + dm(d.date);
};
const newId = () => Date.now().toString(36) + crypto.randomUUID().replace(/-/g, '').slice(0, 8);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function merge(a, b) {
  const o = isObj(a) ? a : {};
  Object.keys(b || {}).forEach(k => {
    const v = b[k];
    if (v === null) delete o[k];
    else if (isObj(v) && isObj(o[k])) o[k] = merge(o[k], v);
    else o[k] = v;
  });
  return o;
}
const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
function ham(a, b) {
  let d = 0;
  for (let i = 0; i < 16; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { d += x & 1; x >>= 1; } }
  return d;
}
function b64dec(s) {
  const bin = atob(String(s || ''));
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
function b64enc(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
  return btoa(s);
}

/* ================== DỮ LIỆU (D1) ================== */
class Tr {
  constructor(env, sess) { this.env = env; this.db = env.DB; this.sess = sess; this.G = new Ctx(env, sess); this._staff = null; }
  get admin() { return !!(this.sess && this.sess.level >= 2); }
  needAdmin() { if (!this.admin) err('invalid_argument', 'Chỉ ADMIN của app được làm việc này.'); }
  prop(k) { return this.G.prop('TR_' + k); }
  setProp(k, v) { return this.G.setProp('TR_' + k, v); }
  async curVer() {
    const r = await this.db.prepare('SELECT MAX(ver) AS v FROM tr_doc').first();
    return Number(r && r.v) || 0;
  }
  async nextVer() { return Math.max((await this.curVer()) + 1, now()); }
  async get(col, id) {
    const r = await this.db.prepare('SELECT d FROM tr_doc WHERE col=? AND id=?').bind(col, String(id)).first();
    if (!r || r.d == null) return null;
    try { return JSON.parse(r.d); } catch (e) { return null; }
  }
  async put(col, id, ver, data) {
    await this.db.prepare('INSERT INTO tr_doc(col,id,ver,d) VALUES(?,?,?,?) ON CONFLICT(col,id) DO UPDATE SET ver=excluded.ver, d=excluded.d')
      .bind(col, String(id), ver, data == null ? null : JSON.stringify(data)).run();
  }
  /** from (ms) = chỉ cần dòng có at ≥ from: lọc theo ver (giờ máy chủ lúc ghi, luôn ≥ at; trừ hao 1 ngày cho máy lệch giờ) để khỏi đọc cả bảng. Nơi gọi vẫn tự lọc at. */
  async readCol(col, from) {
    const r = (from ? await this.db.prepare('SELECT id,d FROM tr_doc WHERE ver>=? AND +col=? AND d IS NOT NULL').bind(from - DAY, col).all()
      : await this.db.prepare('SELECT id,d FROM tr_doc WHERE col=? AND d IS NOT NULL').bind(col).all()).results || [];
    const out = [];
    r.forEach(x => { try { const d = JSON.parse(x.d); if (d) { d.id = x.id; out.push(d); } } catch (e) { } });
    return out;
  }
  /** Tài liệu có ver > since, trả về chuỗi JSON dựng sẵn (không parse lại → nhẹ CPU). */
  async readAllRaw(since, skip, only) {
    let cols = COLS.filter(c => !(skip && skip.indexOf(c) >= 0) && !(only && only.indexOf(c) < 0));
    const ver = await this.curVer();
    if (!cols.length) return { ver, raw: '[]' };
    const ph = cols.map(() => '?').join(',');
    let rows = (await this.db.prepare('SELECT col,id,ver,d FROM tr_doc WHERE ver>? AND col IN (' + ph + ')' + (since ? '' : ' AND d IS NOT NULL') + ' ORDER BY ver')
      .bind(since || 0, ...cols).all()).results || [];
    if (!since && cols.indexOf('log') >= 0) {
      const logs = rows.filter(x => x.col === 'log');
      if (logs.length > LOG_KEEP) { const drop = new Set(logs.slice(0, logs.length - LOG_KEEP)); rows = rows.filter(x => !drop.has(x)); }
    }
    const parts = rows.map(x => '{"c":"' + x.col + '","id":' + JSON.stringify(x.id) + ',"v":' + Number(x.ver) +
      (x.d == null ? ',"del":true}' : ',"d":' + x.d + '}'));
    return { ver, raw: '[' + parts.join(',') + ']' };
  }
  async staffName(id) {
    if (!id) return '';
    if (!this._staff) {
      this._staff = {};
      const r = (await this.db.prepare("SELECT id, json_extract(d,'$.name') AS n FROM tr_doc WHERE col='staff' AND d IS NOT NULL").all()).results || [];
      r.forEach(x => { this._staff[x.id] = x.n || ''; });
    }
    return this._staff[id] || '';
  }
  /** NV tờ rơi ứng với tài khoản app đang dùng: đúng tên (có dấu, bỏ phần trong ngoặc), hoặc theo bảng ghép NAME_MAP */
  async meId() {
    const s = this.sess;
    if (!s || s.role === 'admin' || s.level >= 2 || !s.name) return '';
    const r = (await this.db.prepare("SELECT id, json_extract(d,'$.name') AS n FROM tr_doc WHERE col='staff' AND d IS NOT NULL").all()).results || [];
    const key = x => String(x || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
    let map = {};
    try { map = JSON.parse((await this.prop('NAME_MAP')) || '{}'); } catch (e) { }
    const want = key(NAME_MAP[s.name] || map[s.name] || String(s.name).replace(/\s*\(.*?\)\s*/g, ' '));
    const hit = r.filter(x => key(x.n) === want);
    return hit.length === 1 ? hit[0].id : '';
  }
  /* ---------- Drive ---------- */
  async findByName(name, mime, key) {
    const k = key && await this.prop(key);
    if (k) return k;
    const q = "name='" + name.replace(/'/g, "\\'") + "' and mimeType='" + mime + "' and trashed=false";
    const r = await (await google.gfetch(this.G, DRIVE + '/files?fields=files(id)&orderBy=createdTime&q=' + encodeURIComponent(q))).json();
    const id = r.files && r.files[0] && r.files[0].id;
    if (id && key) await this.setProp(key, id);
    return id || '';
  }
  async photoFolder() {
    let id = await this.findByName(PHOTO_FOLDER, 'application/vnd.google-apps.folder', 'PHOTO_FOLDER');
    if (!id) { id = await google.findOrCreateFolder(this.G, 'root', PHOTO_FOLDER); await this.setProp('PHOTO_FOLDER', id); }
    return id;
  }
  async trash(id) {
    try { await google.gfetch(this.G, DRIVE + '/files/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }); } catch (e) { }
  }
  /* ---------- Telegram ---------- */
  async tgFlags() {
    const d = { dup: true, photo: false, track: true, survey: true, roadshow: true, admin: false };
    try { const o = JSON.parse((await this.prop('TG_ON')) || '{}'); Object.keys(o).forEach(k => { d[k] = !!o[k]; }); } catch (e) { }
    return d;
  }
  async tgReady() { return !!(await this.prop('TG_TOKEN')) && !!(await this.prop('TG_CHAT')); }
  async tgOn(k) { return (await this.tgFlags())[k] && (await this.tgReady()); }
  async tgSend(text) {
    const t = await this.prop('TG_TOKEN'), chats = String((await this.prop('TG_CHAT')) || '').split(/[,\s]+/).filter(Boolean);
    if (!t || !chats.length) throw new Error('Chưa cài Telegram (token + chat ID).');
    let bad = '';
    for (const c of chats) {
      const r = await fetch('https://api.telegram.org/bot' + t + '/sendMessage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: c, text: String(text).slice(0, 4000), parse_mode: 'HTML', disable_web_page_preview: true })
      });
      if (!r.ok) bad = (await r.text()).slice(0, 200);
    }
    if (bad) throw new Error('Telegram báo lỗi: ' + bad);
  }
  async num(k, def) { const v = await this.prop(k); return v == null || v === '' ? def : Number(v); }
}
const viewUrl = id => 'https://drive.google.com/file/d/' + id + '/view';

/* ================== NHẬT KÝ → TELEGRAM ================== */
const LOG_TG = {
  track: ['track', '📦'], survey: ['survey', '📝'], 'survey-edit': ['survey', '✏️'], 'survey-del': ['survey', '🗑️'],
  'roadshow-add': ['roadshow', '📣'], 'roadshow-edit': ['roadshow', '📣'], 'roadshow-del': ['roadshow', '📣'],
  photo: ['photo', '📷'], 'route-done': ['track', '✅'], 'roadshow-done': ['roadshow', '✅']
};
const KIND_VI = {
  track: 'cập nhật phát', survey: 'nhập khảo sát', 'survey-edit': 'sửa khảo sát', 'survey-del': 'xoá khảo sát',
  'survey-give': 'giao khảo sát', 'roadshow-add': 'thêm roadshow', 'roadshow-edit': 'cập nhật roadshow', 'roadshow-del': 'xoá roadshow',
  photo: 'up ảnh', 'route-done': 'hoàn tất tuyến', 'track-item': 'xong mục', 'track-qty': 'sửa số tờ thực tế', 'roadshow-done': 'hoàn tất roadshow',
  'staff-add': 'thêm nhân viên', 'staff-del': 'xoá nhân viên', assign: 'đổi khu phụ trách', reassign: 'đổi người phụ trách tuyến',
  'spot-add': 'thêm điểm phát', 'spot-del': 'xoá điểm phát', 'campaign-add': 'tạo đợt', 'campaign-edit': 'sửa đợt', 'campaign-del': 'xoá đợt', settings: 'đổi cài đặt', analysis: 'lưu phân tích',
  'ward-edit': 'sửa ranh khu', 'ward-add': 'thêm khu', 'ward-del': 'xoá khu', 'ward-rename': 'đổi tên khu', 'ward-reset': 'về ranh gốc', kml: 'xuất My Maps', 'kml-import': 'nhập My Maps'
};
const routeName = rid => { const m = String(rid || '').match(/^(.*)_(\d+)$/); return m ? 'tuyến ' + m[2] + ' (' + m[1].replace(/-/g, ' ') + ')' : String(rid || ''); };
async function notifyLogs(T, logs) {
  if (!(await T.tgReady())) return;
  const on = await T.tgFlags(), lines = [];
  for (const l of logs) {
    const k = LOG_TG[l.kind];
    const cat = k ? k[0] : (l.admin ? 'admin' : '');
    if (!cat || !on[cat]) continue;
    const who = l.admin && !l.staffId ? 'Quản lý' : ((await T.staffName(l.staffId)) || 'Nhân viên');
    let t = (k ? k[1] : '⚙️') + ' <b>' + esc(who) + '</b> ' + (KIND_VI[l.kind] || l.kind);
    const tgt = l.rid || l.target;
    if (l.rname) t += ' · ' + esc(l.rname);
    else if (tgt) t += ' · ' + esc(/_\d+$/.test(tgt) ? routeName(tgt) : tgt);
    if (l.item) t += ' · ' + esc(l.item);
    if (l.change) t += '\n' + esc(l.change);
    if (l.name && !l.change) t += ' · ' + esc(l.name);
    lines.push(t);
  }
  if (lines.length) await T.tgSend(lines.join('\n\n'));
}

/* ================== BÁO CÁO (Telegram) ================== */
const dayStart = day => new Date(day + 'T00:00:00+07:00').getTime();
async function dailyText(T) {
  const day = today(), from = dayStart(day);
  const logs = (await T.readCol('log', from)).filter(l => Number(l.at) >= from);
  const photos = (await T.readCol('photos', from)).filter(p => Number(p.at) >= from && !p.gone);
  const per = {};
  const add = async (id, k) => { const n = (await T.staffName(id)) || (id ? '?' : 'Quản lý'); per[n] = per[n] || { route: 0, item: 0, track: 0, survey: 0, rs: 0, photo: 0, dup: 0 }; per[n][k]++; };
  for (const l of logs) {
    if (l.kind === 'track' || l.kind === 'track-qty') await add(l.staffId, 'track');
    if (l.kind === 'track-item') await add(l.staffId, 'item');
    if (l.kind === 'route-done') await add(l.staffId, 'route');
    if (l.kind === 'roadshow-done') await add(l.staffId, 'rs');
    if (l.kind === 'survey') await add(l.staffId, 'survey');
  }
  for (const p of photos) { await add(p.staffId, 'photo'); if (p.dup && p.dup.length && !p.okDup) await add(p.staffId, 'dup'); }
  const names = Object.keys(per).sort();
  let t = '📊 <b>Tổng kết ngày ' + dm(day) + '</b> · Tuyến tờ rơi\n';
  if (!names.length) return t + 'Hôm nay chưa có cập nhật nào.';
  names.forEach(n => {
    const o = per[n];
    t += '\n• <b>' + esc(n) + '</b>: ' + [o.route ? '✅ ' + o.route + ' tuyến xong' : '', o.item ? o.item + ' mục xong' : '', o.rs ? '📣 ' + o.rs + ' roadshow' : '', o.track ? o.track + ' lần sửa' : '', o.survey ? o.survey + ' tuyến khảo sát' : '', o.photo ? o.photo + ' ảnh' : '', o.dup ? '⚠️ ' + o.dup + ' ảnh trùng' : ''].filter(Boolean).join(', ');
  });
  return t;
}
function weekRange(off) {
  const d = new Date(today() + 'T12:00:00+07:00');
  const dw = (d.getUTCDay() + 6) % 7;
  const a = new Date(d.getTime() - (dw - 7 * (off || 0)) * DAY), b = new Date(a.getTime() + 6 * DAY);
  return [nowInfo_(a).date, nowInfo_(b).date];
}
async function weeklyText(T, off) {
  const [a, b] = weekRange(off || 0);
  const from = dayStart(a), to = new Date(b + 'T23:59:59+07:00').getTime();
  const z = () => ({ q: 0, r: 0, sp: 0, kh: 0, v: 0, rs: 0 });
  const tot = z(), per = {}; let km = 0;
  const P = async id => { const n = await T.staffName(id); if (!n) return z(); per[n] = per[n] || z(); return per[n]; };
  const trk = await T.readCol('track'), tm = {};
  trk.forEach(t => { tm[t.id] = t; });
  for (const c of await T.readCol('campaigns')) {
    for (const rid of Object.keys(c.plan || {})) {
      const p = c.plan[rid] || {}, its = (tm[c.id + '__' + rid] || {}).items || {}, ks = Object.keys(p.items || {});
      if (!ks.length || !ks.every(k => its[k] && its[k].st === 'da')) continue;
      const last = ks.map(k => its[k].date || '').sort().pop();
      if (last && last >= a && last <= b) { tot.r++; (await P(p.staff)).r++; }
    }
  }
  for (const t of trk) {
    const its = t.items || {};
    for (const k of Object.keys(its)) {
      const v = its[k]; if (!v || v.st !== 'da' || !v.date || v.date < a || v.date > b) continue;
      const q = Number(v.qty) || 0; tot.q += q; (await P(v.staffId)).q += q; if (t.spot) { tot.sp++; (await P(v.staffId)).sp++; }
    }
  }
  for (const l of await T.readCol('lead')) {
    const at = Number(l.at); if (!(at >= from && at <= to)) continue; tot.kh++; (await P(l.staffId)).kh++; if (l.visit) { tot.v++; (await P(l.staffId)).v++; }
  }
  for (const x of await T.readCol('roadshow')) {
    if (x.status !== 'xong' || !x.date || x.date < a || x.date > b) continue; tot.rs++; km += Number(x.km) || 0;
    for (const i of x.staffIds || []) (await P(i)).rs++;
  }
  const f = n => Number(n).toLocaleString('vi-VN');
  let t = '📈 <b>Báo cáo tuần ' + dm(a) + ' – ' + dm(b) + '</b> · Tuyến tờ rơi\n\n' +
    '📮 ' + f(tot.q) + ' tờ · ✅ ' + tot.r + ' tuyến xong · 📍 ' + tot.sp + ' điểm phát\n' +
    '👤 ' + tot.kh + ' khách mới (' + tot.v + ' sẽ ghé)\n' +
    '📣 ' + tot.rs + ' buổi roadshow · ' + String(Math.round(km * 10) / 10).replace('.', ',') + ' km\n';
  const names = Object.keys(per).sort((x, y) => per[y].q - per[x].q || per[y].kh - per[x].kh);
  if (names.length) {
    t += '\n🏆 <b>Xếp hạng</b>';
    names.forEach((n, i) => {
      const o = per[n];
      t += '\n' + (i + 1) + '. <b>' + esc(n) + '</b>: ' + [o.q ? f(o.q) + ' tờ' : '', o.r ? o.r + ' tuyến' : '', o.sp ? o.sp + ' điểm' : '', o.kh ? o.kh + ' khách' + (o.v ? ' (' + o.v + ' ghé)' : '') : '', o.rs ? o.rs + ' RS' : ''].filter(Boolean).join(', ');
    });
  }
  const act = (await T.readCol('staff')).filter(x => x.active !== false && !per[x.name]).map(x => x.name);
  if (act.length) t += '\n\n💤 Không có số liệu: ' + esc(act.join(', '));
  return t;
}
const routeDone = (p, t) => { const its = t.items || {}, ks = Object.keys(p.items || {}); return ks.length && ks.every(k => its[k] && its[k].st === 'da') && !(t.rv && t.rv.s === 'lai'); };
async function overdueLines(T, day, camps, tr, rss) {
  const lines = [];
  for (const c of camps) {
    if (!c.deadline || c.deadline >= day || !c.plan) continue;
    const per = {};
    Object.keys(c.plan).forEach(rid => { const p = c.plan[rid] || {}; if (!p.staff) return; if (!routeDone(p, tr[c.id + '__' + rid] || {})) per[p.staff] = (per[p.staff] || 0) + 1; });
    const sp = c.spots || {};
    Object.keys(sp).forEach(k => {
      const s = sp[k]; if (!s || !s.date || s.date >= day) return;
      const t = tr[c.id + '__spot-' + k] || {}; if (t.items && t.items.p && t.items.p.st === 'da') return;
      (s.staffIds || []).forEach(i => { per[i] = (per[i] || 0) + 1; });
    });
    const ids = Object.keys(per);
    if (ids.length) {
      const nm = []; for (const i of ids) nm.push(esc((await T.staffName(i)) || '?') + ' ' + per[i]);
      lines.push('📮 <b>' + esc(c.name || 'Đợt phát') + '</b> (hạn ' + dm(c.deadline) + '): ' + nm.join(', '));
    }
  }
  rss.filter(x => x.status !== 'xong' && x.date && x.date < day)
    .forEach(x => lines.push('📣 Roadshow ' + dm(x.date) + ((x.areas || []).length ? ' · ' + esc(x.areas.join(', ')) : '') + ': chưa hoàn tất'));
  return lines;
}
async function morningText(T) {
  const day = today();
  const SPT = { cho: '🛒', truong: '🏫', kcn: '🏭', khac: '📍' };
  const names = async ids => { const o = []; for (const i of ids || []) { const n = await T.staffName(i); if (n) o.push(n); } return o.join(', ') || 'chưa phân người'; };
  const camps = await T.readCol('campaigns'), rss = await T.readCol('roadshow'), tr = {};
  (await T.readCol('track')).forEach(t => { tr[t.id] = t; });
  const lines = [];
  for (const c of camps) {
    const sp = c.spots || {};
    const list = Object.keys(sp).map(k => sp[k]).filter(s => s && s.date === day).sort((a, b) => String(a.t0 || '').localeCompare(String(b.t0 || '')));
    for (const s of list) lines.push((SPT[s.type] || '📍') + ' <b>' + esc(s.name) + '</b>' + (s.t0 ? ' · tập trung <b>' + esc(s.t0) + '</b>' + (s.t1 ? ', phát đến ' + esc(s.t1) : '') : '') + ' · ' + Number(s.qty || 0) + ' tờ\n   👥 ' + esc(await names(s.staffIds)));
  }
  for (const x of rss.filter(x => x.date === day && x.status !== 'xong').sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))) {
    lines.push('📣 <b>Roadshow</b>' + (x.time ? ' lúc <b>' + esc(x.time) + '</b>' : '') + ((x.areas || []).length ? ' · khu ' + esc(x.areas.join(', ')) : '') + (x.km ? ' · ' + x.km + ' km' : '') + '\n   👥 ' + esc(await names(x.staffIds)));
  }
  let od = [];
  try { od = await overdueLines(T, day, camps, tr, rss); } catch (e) { console.warn('Quá hạn: ' + e.message); }
  if (!lines.length && !od.length) return '';
  return '☀️ <b>Việc hôm nay ' + dm(day) + '</b> · Tuyến tờ rơi' + (lines.length ? '\n\n' + lines.join('\n\n') : '') +
    (od.length ? '\n\n⚠️ <b>Quá hạn chưa xong</b> (số tuyến/điểm)\n' + od.join('\n') : '');
}
async function nudgeText(T, day) {
  const from = dayStart(day), act = {};
  (await T.readCol('log', from)).forEach(l => { if (Number(l.at) >= from && l.staffId && !l.admin) act[l.staffId] = 1; });
  (await T.readCol('photos', from)).forEach(p => { if (Number(p.at) >= from && p.staffId) act[p.staffId] = 1; });
  (await T.readCol('lead')).forEach(l => { if (Number(l.at) >= from && l.staffId) act[l.staffId] = 1; });
  const tr = {};
  (await T.readCol('track')).forEach(t => { tr[t.id] = t; const its = t.items || {}; Object.keys(its).forEach(k => { const v = its[k]; if (v && v.date === day && v.staffId) act[v.staffId] = 1; }); });
  const need = {};
  const add = (id, txt) => { if (!id || act[id]) return; (need[id] = need[id] || []).push(txt); };
  (await T.readCol('campaigns')).forEach(c => {
    if (c.deadline && c.deadline <= day && c.plan) {
      const per = {};
      Object.keys(c.plan).forEach(rid => { const p = c.plan[rid] || {}; if (!p.staff) return; if (!routeDone(p, tr[c.id + '__' + rid] || {})) per[p.staff] = (per[p.staff] || 0) + 1; });
      Object.keys(per).forEach(i => add(i, esc(c.name || 'Đợt phát') + ' ' + per[i] + ' tuyến' + (c.deadline < day ? ' (quá hạn)' : ' (hạn hôm nay)')));
    }
    const sp = c.spots || {};
    Object.keys(sp).forEach(k => {
      const x = sp[k]; if (!x || !x.date || x.date > day) return;
      const t = tr[c.id + '__spot-' + k] || {}; if (t.items && t.items.p && t.items.p.st === 'da') return;
      (x.staffIds || []).forEach(i => add(i, 'điểm phát ' + esc(x.name || '')));
    });
  });
  (await T.readCol('roadshow')).forEach(x => {
    if (x.status === 'xong' || !x.date || x.date >= day) return;
    (x.staffIds || []).forEach(i => add(i, 'roadshow ' + dm(x.date) + ' chưa xong'));
  });
  const ids = Object.keys(need);
  if (!ids.length) return '';
  let t = '⏰ <b>Nhắc việc ' + dm(day) + '</b>: ' + ids.length + ' bạn có việc nhưng hôm nay chưa hoạt động\n';
  for (const i of ids) t += '\n• <b>' + esc((await T.staffName(i)) || '?') + '</b>: ' + need[i].join(', ');
  return t;
}
async function cleanPhotos(T) {
  const keep = await T.num('PH_KEEP', 90);
  if (!keep) return 0;
  const lim = now() - keep * DAY;
  const r = (await T.db.prepare("SELECT id FROM tr_doc WHERE col='photos' AND d IS NOT NULL AND CAST(json_extract(d,'$.at') AS INTEGER) < ? LIMIT 30").bind(lim).all()).results || [];
  if (!r.length) return 0;
  for (const x of r) await T.trash(x.id);
  const ver = await T.nextVer();
  await T.db.prepare("UPDATE tr_doc SET d=NULL, ver=? WHERE col='photos' AND id IN (SELECT value FROM json_each(?))").bind(ver, JSON.stringify(r.map(x => x.id))).run();
  return r.length;
}

/* ================== LỊCH LÀM VIỆC (chỉ đọc file Drive) ================== */
async function sheetAll(T, id, tab) { return google.sheetValues(T.G, id, "'" + tab.replace(/'/g, "''") + "'"); }
/** 📅 Lịch từ app (Lịch làm việc: lịch MWG + lịch PG), cùng dạng với lịch Sheet cũ; tuần này + 3 tuần tới. */
async function lichApp(T) {
  const t = nowInfo_(), p = t.date.split('-').map(Number);
  const dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay() || 7;
  const mon = addDays_(t.date, 1 - dow), DN = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const dates = []; for (let i = 0; i < 28; i++) dates.push(addDays_(mon, i));
  const ros = await rosterRange(T.env, dates[0], dates[27]);
  const by = {};
  dates.forEach((d, i) => Object.keys(ros[d] || {}).forEach(n => { (by[n] = by[n] || {})[i] = ros[d][n]; }));
  // báo nghỉ đột xuất (Lịch làm việc › Báo nghỉ đột xuất) = nghỉ ngày đó
  try {
    ((await T.db.prepare("SELECT d,c FROM rows WHERE sheet='Log' AND d>=? AND d<=?").bind(dates[0], dates[27]).all()).results || []).forEach(x => {
      let c; try { c = JSON.parse(x.c); } catch (e) { return; } if (!c || c[2] !== 'nghi' || !c[1]) return;
      const i = dates.indexOf(String(x.d).slice(0, 10)); if (i < 0) return;
      const o = (by[c[1]] = by[c[1]] || {}); o[i] = Object.assign({}, o[i] || {}, { c: 'OFF', cas: [], kind: o[i] && o[i].pg ? 'OFF' : undefined, nghi: 1 });
    });
  } catch (e) { console.warn('nghi', e); }
  const PGT = { S: 'Sáng', C: 'Chiều', G: 'Gãy', OFF: 'OFF', ST: 'ST Khác' };
  const fh = r => r.map(x => [x[0], x[1]].map(m => ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2)).join('–')).join(', ');
  const people = Object.keys(by).map(n => {
    const a = by[n], isPg = Object.values(a).some(x => x.pg);
    const o = { user: '', name: n, days: dates.map((d, i) => a[i] ? (a[i].pg ? (a[i].kind === 'S' ? [1, 2, 3] : a[i].kind === 'C' ? [4, 5, 6] : a[i].kind === 'G' ? [1, 2, 3, 4, 5, 6] : []) : a[i].cas) : []),
      txt: dates.map((d, i) => !a[i] ? 'Chưa xếp' : a[i].nghi ? 'Nghỉ đột xuất' : a[i].pg ? PGT[a[i].kind] || '' : a[i].c === 'OFF' ? 'Nghỉ' : '') };
    if (isPg) { o.pg = true; o.hrs = dates.map((d, i) => a[i] && a[i].ranges.length ? fh(a[i].ranges) : ''); }
    return o;
  });
  // NV: gắn mã NV + họ tên đầy đủ để trang Tờ rơi tự khớp tên
  let staff = []; try { staff = JSON.parse((await T.db.prepare("SELECT v FROM props WHERE k='STAFF'").first() || {}).v || '[]'); } catch (e) {}
  ((await T.db.prepare('SELECT DISTINCT user,name,full FROM llv_mwg WHERE day>=? AND day<=?').bind(dates[0], dates[27]).all()).results || []).forEach(x => {
    const an = appNameOf(staff, x.user, x.name), o = people.filter(q => !q.pg && q.name === an)[0];
    if (o && !o.user) { o.user = x.user; o.app = an; o.name = x.full || x.name; }
  });
  return { week: dates.map((d, i) => ({ label: DN[i % 7] + ' ' + d.slice(8, 10) + '/' + d.slice(5, 7), date: d })), people, at: now(), app: 1 };
}
async function lich(T, force) {
  try { const a = await lichApp(T); if (a.people.some(x => !x.pg)) return a; } catch (e) { console.warn('lichApp', e); }
  const c = await T.prop('LLV_CACHE');
  if (!force && c) { try { const o = JSON.parse(c); if (o.at > now() - 10 * 60000) return o; } catch (e) { } }
  const id = await T.findByName('58250 - QL LLV', 'application/vnd.google-apps.spreadsheet', 'LLV_ID');
  if (!id) return { none: true };
  const v = await sheetAll(T, id, 'Trang tính1');
  if (v.length < 3) return { none: true };
  const head = v[0], sub = v[1];
  const t = nowInfo_(), y = Number(t.date.slice(0, 4)), m0 = Number(t.date.slice(5, 7));
  const week = [];
  head.forEach((h, col) => {
    const mm = String(h).match(/^\s*(T[2-7]|CN)\s*\((\d{1,2})\/(\d{1,2})\)/i);
    if (!mm) return;
    const d = +mm[2], mo = +mm[3];
    let yy = y; if (mo - m0 > 6) yy--; else if (m0 - mo > 6) yy++;
    const cas = [];
    for (let k = col; k < sub.length; k++) {
      if (k > col && String(head[k] || '').trim() !== '') break;
      const cm = String(sub[k]).match(/Ca\s*(\d)/i);
      if (!cm) { if (k > col) break; else continue; }
      if (cas.some(c => c.n === +cm[1])) break;
      cas.push({ col: k, n: +cm[1] });
    }
    week.push({ label: mm[1].toUpperCase() + ' ' + ('0' + d).slice(-2) + '/' + ('0' + mo).slice(-2), date: yy + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2), cas });
  });
  const hc = sub.map(x => String(x).trim().toLowerCase());
  const cU = hc.indexOf('user'), cN = hc.indexOf('họ tên');
  const people = [];
  for (let r = 2; r < v.length; r++) {
    const name = String(v[r][cN >= 0 ? cN : 2] || '').trim();
    if (!name) continue;
    people.push({ user: String(v[r][cU >= 0 ? cU : 1] || '').trim(), name, days: week.map(w => w.cas.filter(c => String(v[r][c.col] || '').trim() !== '').map(c => c.n)) });
  }
  try { (await pgRows(T, id, week)).forEach(x => people.push(x)); } catch (e) { console.warn('PG: ' + e.message); }
  try { (await ttRows(T, week)).forEach(x => { if (!people.some(p => p.user && p.user === x.user)) people.push(x); }); } catch (e) { console.warn('Thực tập: ' + e.message); }
  const out = { week: week.map(w => ({ label: w.label, date: w.date })), people, at: now() };
  try { await T.setProp('LLV_CACHE', JSON.stringify(out)); } catch (e) { }
  return out;
}
async function ttRows(T, week) {
  if (!week.length) return [];
  const id = await T.findByName('1896 - LAYOUT', 'application/vnd.google-apps.spreadsheet', 'TT_ID');
  if (!id) return [];
  let v = [];
  try { v = await sheetAll(T, id, 'NV MỚI - LLV'); } catch (e) { return []; }
  const want = week.map(w => dm(w.date));
  const dmx = x => { const m = String(x || '').trim().match(/^(\d{1,2})\/(\d{1,2})/); return m ? ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) : ''; };
  for (let r = 0; r < v.length; r++) {
    const cols = {};
    (v[r] || []).forEach((x, c) => { const d = dmx(x); const i = d ? want.indexOf(d) : -1; if (i >= 0) cols[i] = c; });
    if (Object.keys(cols).length < 3) continue;
    const out = [];
    for (let k = r + 1; k < v.length; k++) {
      const cell = (v[k] || []).map(x => String(x).trim());
      const lab = cell.find(x => /^\d{4,}\s*-\s*\S/.test(x));
      if (!lab) { if (cell.join('') === '' || /nhân sự/i.test(cell.join(' '))) break; continue; }
      const m = lab.match(/^(\d+)\s*-\s*(.+)$/);
      const days = [], txt = [];
      week.forEach((w, i) => {
        const t = cols[i] != null ? (cell[cols[i]] || '') : '';
        const digits = /^[1-6]+$/.test(t.replace(/[\s,]/g, ''));
        days.push(digits ? t.replace(/[^1-6]/g, '').split('').map(Number) : []);
        txt.push(digits ? '' : (/^off$/i.test(t) ? 'Nghỉ' : t));
      });
      out.push({ user: m[1], name: m[2].trim(), intern: true, days, txt });
    }
    return out;
  }
  return [];
}
async function pgRows(T, id, week) {
  if (!week.length) return [];
  let v = [];
  try { v = await sheetAll(T, id, 'Luu_Tru_PG'); } catch (e) { return []; }
  if (!v.length) return [];
  const h = v[0].map(x => String(x).trim().toLowerCase());
  const col = n => h.indexOf(n.toLowerCase());
  const cR = col('Khoảng thời gian'), cB = col('Hãng'), cN = col('Tên PG');
  const DN = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], DK = DN.map(d => col(d));
  const cSv = col('Sáng vào'), cSr = col('Sáng ra'), cCv = col('Chiều vào'), cCr = col('Chiều ra'), cG1 = col('Gãy vào 1'), cG1r = col('Gãy ra 1'), cG2 = col('Gãy vào 2'), cG2r = col('Gãy ra 2');
  const want = week.map(w => dm(w.date));
  const out = [];
  for (let r = 1; r < v.length; r++) {
    const row = v[r] || [];
    const m = String(row[cR] || '').match(/(\d{1,2})\/(\d{1,2})/);
    if (!m) continue;
    if (want.indexOf(('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2)) < 0) continue;
    const name = String(row[cN] || '').trim();
    if (!name) continue;
    const g = c => c >= 0 ? String(row[c] || '').trim() : '';
    const span = (a, b) => a ? a + '–' + b : '';
    const hrs = { s: span(g(cSv), g(cSr)), c: span(g(cCv), g(cCr)), g: [span(g(cG1), g(cG1r)), span(g(cG2), g(cG2r))].filter(Boolean).join(', ') };
    const txt = [], days = [], hr = [];
    week.forEach(w => {
      const di = DN.indexOf(w.label.split(' ')[0]);
      const t = di >= 0 && DK[di] >= 0 ? String(row[DK[di]] || '').trim() : '';
      const k = t.toLowerCase();
      txt.push(t);
      days.push(/^sáng/.test(k) ? [1, 2, 3] : /^chiều/.test(k) ? [4, 5, 6] : /^gãy/.test(k) ? [1, 2, 3, 4, 5, 6] : []);
      hr.push(/^sáng/.test(k) ? hrs.s : /^chiều/.test(k) ? hrs.c : /^gãy/.test(k) ? hrs.g : '');
    });
    out.push({ user: 'pg:' + name + '|' + g(cB), name, brand: g(cB), pg: true, days, txt, hrs: hr });
  }
  return out;
}

/* ================== GOOGLE MAPS → TOẠ ĐỘ ================== */
function mapLLParse(u) {
  u = String(u || '');
  let d = u; try { d = decodeURIComponent(u); } catch (e) { }
  const nm = (d.match(/\/maps\/place\/([^\/@?]+)/) || [])[1];
  const name = nm ? nm.replace(/\+/g, ' ').trim() : '';
  let m = d.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (!m) m = d.match(/[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+)\s*,\s*\+?(-?\d+\.\d+)/);
  if (!m) m = d.match(/\/(?:place|search|dir)\/(-?\d+\.\d+)\s*,\s*\+?(-?\d+\.\d+)/);
  if (!m) m = d.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  return m ? { lat: +m[1], lng: +m[2], name } : null;
}

/* ================== KHÁCH HÀNG ================== */
const LEAD_NEEDS = ['Tivi', 'Tủ lạnh', 'Máy lạnh', 'Máy giặt', 'Điện thoại', 'Laptop', 'Gia dụng', 'Khác'];
function phoneNorm(p) {
  let s = String(p || '').replace(/[^\d+]/g, '');
  if (s.indexOf('+84') === 0) s = '0' + s.slice(3); else if (s.indexOf('84') === 0 && s.length === 11) s = '0' + s.slice(2);
  return /^0[35789]\d{8}$/.test(s) ? s : '';
}
const leadMask = p => p ? p.slice(0, 4) + ' ••• ' + p.slice(-3) : '';
const leadMy = x => ({ id: x.id, name: x.name, phone: x.phone, needs: x.needs, note: x.note, at: x.at, visit: !!x.visit, st: x.st || 'moi', callAt: x.callAt || 0, smemo: x.smemo || '', cname: x.cname, rname: x.rname, w: x.w });
async function leadCount(T, cid, rid, meta) {
  const r = await T.db.prepare("SELECT COUNT(*) AS n FROM tr_doc WHERE col='lead' AND d IS NOT NULL AND json_extract(d,'$.cid')=? AND json_extract(d,'$.rid')=? AND json_extract(d,'$.visit')=1").bind(cid, rid).first();
  const n = Number(r && r.n) || 0;
  const id = cid + '__' + rid;
  const old = (await T.get('track', id)) || { campaignId: cid, rid, w: meta.w || '', no: meta.no || '', items: {} };
  old.leadN = n;
  await T.put('track', id, await T.nextVer(), old);
  return n;
}

/* ================== CÁC HÀM TRANG GỌI ================== */
const RAW = Symbol('raw');
const F = {
  async appInfo(T) {
    const fid = await T.prop('PHOTO_FOLDER');
    return {
      ver: 'CF', admin: T.admin, hasPw: true, viaApp: true, me: await T.meId(), meName: T.sess.name || '',
      sheetUrl: '', folderUrl: fid ? 'https://drive.google.com/drive/folders/' + fid : '',
      serverVer: await T.curVer(), empty: !(await T.db.prepare('SELECT 1 FROM tr_doc LIMIT 1').first())
    };
  },
  async appInit(T, token, lite) {
    const info = await F.appInfo(T);
    const s = await T.readAllRaw(0, lite ? LITE_SKIP : null);
    info.dataVer = s.ver; if (lite) info.rest = LITE_SKIP;
    const j = JSON.stringify(info);
    return { [RAW]: j.slice(0, -1) + ',"docs":' + s.raw + '}' };
  },
  async appCols(T, cols) {
    cols = (cols || []).filter(c => COLS.indexOf(c) >= 0);
    const s = await T.readAllRaw(0, null, cols);
    return { [RAW]: '{"dataVer":' + s.ver + ',"docs":' + s.raw + '}' };
  },
  async appSync(T, since) {
    since = Number(since) || 0;
    const v = await T.curVer();
    if (v && v === since) return { dataVer: v, docs: [] };
    const s = await T.readAllRaw(since);
    return { [RAW]: '{"dataVer":' + s.ver + ',"docs":' + s.raw + '}' };
  },
  async appWrite(T, token, ops) {
    ops = ops || [];
    for (const o of ops) {
      if (COLS.indexOf(o.col) < 0) throw new Error('Không có loại dữ liệu ' + o.col);
      if (ADMIN_COLS.indexOf(o.col) >= 0 && !T.admin) err('invalid_argument', 'Phần này chỉ ADMIN sửa được.');
      if (o.col === 'photos' && o.op !== 'update') err('invalid_argument', 'Ảnh chỉ thêm qua nút Up hình.');
      if (o.col === 'photos' && !T.admin) err('invalid_argument', 'Chỉ quản lý duyệt ảnh.');
    }
    const ver = await T.nextVer(), out = [], logs = [];
    for (const o of ops) {
      const id = o.op === 'add' ? (o.id || newId()) : String(o.id);
      let data = null;
      if (o.op === 'set' || o.op === 'add') data = o.data || {};
      else if (o.op === 'update') data = merge((await T.get(o.col, id)) || {}, o.data || {});
      await T.put(o.col, id, ver, data);
      out.push({ col: o.col, id });
      if (o.col === 'log' && data) logs.push(data);
    }
    if (logs.length) T.after = notifyLogs(T, logs).catch(e => console.warn('Telegram: ' + e.message));
    return { dataVer: ver, ids: out };
  },
  async appLogin(T) {
    if (!T.admin) throw new Error('Tài khoản app của bạn không phải ADMIN. Nhờ ADMIN cấp quyền trong Cài đặt hệ thống.');
    return { token: 'app', first: false };
  },
  async appSetPw() { throw new Error('Quyền quản lý tờ rơi giờ theo tài khoản ADMIN của app, không còn mật khẩu riêng.'); },

  /* ---------- ảnh ---------- */
  async appUpload(T, token, b64, mime, meta) {
    meta = meta || {};
    mime = /^image\/(jpeg|png|webp|gif)$/.test(mime || '') ? mime : 'image/jpeg';
    const bytes = b64dec(b64);
    if (!bytes.length) throw new Error('Ảnh rỗng.');
    if (bytes.length > 8 * 1024 * 1024) err('too_large', 'Ảnh quá lớn.');
    const md5 = hex(await crypto.subtle.digest('MD5', bytes));
    const staff = await T.staffName(meta.staffId);
    const at = now(), ni = nowInfo_();
    const ext = mime.split('/')[1].replace('jpeg', 'jpg');
    const src = ['survey', 'phat', 'rs'].indexOf(meta.src) >= 0 ? meta.src : 'phat';
    const kindVi = src === 'rs' ? (meta.kind === 'strava' ? 'Strava' : 'Roadshow') : '';
    const kind = src === 'rs' ? (meta.kind === 'strava' ? 'strava' : 'rs') : '';
    const name = [src === 'survey' ? 'Khảo sát' : src === 'rs' ? 'Roadshow ' + (meta.rsDate || '') : (meta.cname || 'Phát tờ'), kindVi, meta.rname || '', staff || 'Chưa rõ NV', ni.date + ' ' + ni.hm.replace(':', '.')]
      .filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]+/g, ' ') + '.' + ext;
    const qid = String(meta.qid || '').slice(0, 40);
    const all = (await T.db.prepare("SELECT id, json_extract(d,'$.md5') md5, json_extract(d,'$.h') h, json_extract(d,'$.staffId') s, json_extract(d,'$.src') src, json_extract(d,'$.rid') rid, json_extract(d,'$.k') k, json_extract(d,'$.rsId') rsId, json_extract(d,'$.kind') kind, json_extract(d,'$.qid') qid, json_extract(d,'$.at') at, json_extract(d,'$.rname') rname, json_extract(d,'$.cname') cname FROM tr_doc WHERE col='photos' AND d IS NOT NULL AND json_extract(d,'$.gone') IS NULL").all()).results || [];
    const again = all.find(p => (qid && p.qid === qid) || (p.md5 === md5 && (p.s || '') === String(meta.staffId || '') && p.src === src &&
      (p.rid || '') === String(meta.rid || '') && (p.k || '') === String(meta.k || '') && (p.rsId || '') === String(meta.rsId || '') && (p.kind || '') === kind));
    if (again) return { id: again.id, dup: [], md5, again: true };
    const root = await T.photoFolder();
    const folder = await google.findOrCreateFolder(T.G, root, String(src === 'survey' ? 'Khảo sát' : src === 'rs' ? 'Roadshow' : (meta.cname || 'Phát tờ rơi')).replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Khác');
    const id = await google.upload(T.G, folder, name, mime, bytes, true);
    const h = /^[0-9a-f]{16}$/.test(meta.h || '') ? meta.h : '';
    const dup = [];
    for (const p of all) {
      let d = 99;
      if (p.md5 && p.md5 === md5) d = 0; else if (h && p.h) d = ham(h, p.h);
      if (d <= DUP_BITS) dup.push({ id: p.id, d, staffId: p.s || '', at: p.at || 0, rname: p.rname || '', cname: p.cname || '', src: p.src || '' });
    }
    dup.sort((a, b) => a.d - b.d);
    const num = (v, k) => { v = Number(v); return isFinite(v) ? Math.round(v * Math.pow(10, k)) / Math.pow(10, k) : null; };
    const doc = {
      src, cid: meta.cid || '', staffId: meta.staffId || '', rid: meta.rid || '', rname: String(meta.rname || '').slice(0, 80),
      h, md5, at, dup: dup.slice(0, 5).map(x => x.id), dupD: dup.length ? dup[0].d : null
    };
    if (meta.k) doc.k = String(meta.k).slice(0, 20);
    if (qid) doc.qid = qid;
    if (src === 'rs') { doc.rsId = String(meta.rsId || ''); doc.kind = kind; }
    if (meta.lat != null && meta.lon != null && isFinite(Number(meta.lat)) && isFinite(Number(meta.lon))) { doc.lat = num(meta.lat, 6); doc.lon = num(meta.lon, 6); doc.gps = meta.gps === 'exif' ? 'exif' : 'dev'; }
    if (meta.far != null && isFinite(Number(meta.far))) doc.far = Math.round(Number(meta.far));
    if (Number(meta.shot)) doc.shot = Math.round(Number(meta.shot));
    if (meta.old) doc.old = 1;
    await T.put('photos', id, await T.nextVer(), doc);
    if (dup.length && await T.tgOn('dup')) {
      const o = dup[0], same = o.staffId && o.staffId === meta.staffId;
      T.after = T.tgSend('⚠️ <b>Ảnh trùng</b>\n' + esc(staff || 'Nhân viên') + ' vừa up 1 ảnh ' + (o.d === 0 ? 'giống hệt' : 'rất giống') + ' ảnh ' +
        (same ? 'chính mình' : 'của ' + esc((await T.staffName(o.staffId)) || '?')) + ' up lúc ' + fmtTime(o.at) + (o.rname ? ' (' + esc(o.rname) + ')' : '') + '.\n' +
        (meta.rname ? 'Tuyến: ' + esc(meta.rname) + '\n' : '') + '🆕 <a href="' + viewUrl(id) + '">Ảnh mới</a> · 📁 <a href="' + viewUrl(o.id) + '">Ảnh cũ</a>').catch(e => console.warn(e.message));
    }
    return { id, dup: dup.slice(0, 5), md5 };
  },
  async appThumb(T, id) {
    try {
      const r = await (await google.gfetch(T.G, DRIVE + '/files/' + encodeURIComponent(id) + '?fields=thumbnailLink')).json();
      if (!r.thumbnailLink) return '';
      const im = await fetch(r.thumbnailLink);
      return im.ok ? b64enc(await im.arrayBuffer()) : '';
    } catch (e) { return ''; }
  },
  async appPhotoDel(T, token, id) {
    T.needAdmin();
    await T.trash(id);
    return F.appWrite(T, token, [{ op: 'update', col: 'photos', id, data: { gone: true, goneAt: now() } }]);
  },
  /* dữ liệu bản đồ: dự phòng khi máy không vào được jsDelivr/GitHub */
  async appData(T, name, part) {
    if (DATA_FILES.indexOf(name) < 0) throw new Error('Không có file ' + name);
    const r = await fetch('https://raw.githubusercontent.com/nguyenmhuutho-bot/danam/main/toroi/data/' + name, { cf: { cacheTtl: 86400, cacheEverything: true } });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const text = await r.text();
    part = Number(part) || 0;
    return { t: text.slice(part * DATA_PART, (part + 1) * DATA_PART), more: (part + 1) * DATA_PART < text.length };
  },
  async appSaveFile(T, b64, name, mime) {
    let fid = await T.findByName(EXPORT_FOLDER, 'application/vnd.google-apps.folder', 'EXPORT_FOLDER');
    if (!fid) { fid = await google.findOrCreateFolder(T.G, 'root', EXPORT_FOLDER); await T.setProp('EXPORT_FOLDER', fid); }
    const id = await google.upload(T.G, fid, String(name || 'file'), mime || 'application/octet-stream', b64dec(b64), true);
    return { url: 'https://drive.google.com/uc?export=download&id=' + id, view: viewUrl(id) };
  },

  /* ---------- khách hàng ---------- */
  async appLeadAdd(T, d) {
    d = d || {};
    const phone = phoneNorm(d.phone);
    if (!phone) throw new Error('SĐT không đúng (cần 10 số, bắt đầu 03/05/07/08/09).');
    if (!d.cid || !d.rid) throw new Error('Thiếu tuyến.');
    const dupR = await T.db.prepare("SELECT d FROM tr_doc WHERE col='lead' AND d IS NOT NULL AND json_extract(d,'$.phone')=? LIMIT 1").bind(phone).first();
    if (dupR) { const x = JSON.parse(dupR.d); return { dup: true, at: x.at, rname: x.rname || '', mine: x.staffId === d.staffId }; }
    const lead = {
      phone, name: String(d.name || '').trim().slice(0, 80), needs: (d.needs || []).filter(x => LEAD_NEEDS.indexOf(x) >= 0),
      note: String(d.note || '').trim().slice(0, 300), at: now(), staffId: String(d.staffId || ''), staff: await T.staffName(d.staffId),
      cid: String(d.cid), cname: String(d.cname || ''), rid: String(d.rid), rname: String(d.rname || ''), w: String(d.w || ''),
      lat: Number(d.lat) || null, lon: Number(d.lon) || null, acc: Number(d.acc) || null, dist: d.dist == null ? null : Number(d.dist),
      visit: !!d.visit, st: 'moi'
    };
    const id = newId();
    await T.put('lead', id, await T.nextVer(), lead);
    return { ok: true, id, n: await leadCount(T, lead.cid, lead.rid, d) };
  },
  async appLeadMine(T, staffId, cid, rid) {
    return (await T.readCol('lead')).filter(x => x.staffId === staffId && x.cid === cid && x.rid === rid).sort((a, b) => b.at - a.at)
      .map(x => ({ name: x.name, phone: leadMask(x.phone), needs: x.needs, note: x.note, at: x.at, visit: !!x.visit }));
  },
  async appLeadMy(T, staffId) {
    if (!staffId) return [];
    return (await T.readCol('lead')).filter(x => x.staffId === staffId).sort((a, b) => b.at - a.at).map(leadMy);
  },
  async appLeadCall(T, staffId, id, d) {
    d = d || {};
    const o = await T.get('lead', id);
    if (!o) throw new Error('Không tìm thấy khách.');
    if (!staffId || o.staffId !== staffId) throw new Error('Đây không phải khách của bạn.');
    if (d.called) { o.callAt = now(); if (!o.st || o.st === 'moi') o.st = 'goi'; }
    if (d.called === false) {
      if (o.st !== 'goi' || !o.callAt) throw new Error('Khách này quản lý đã cập nhật, không bỏ được.');
      if (now() - o.callAt > 3600000) throw new Error('Quá 60 phút, báo quản lý sửa.');
      o.st = 'moi'; o.callAt = 0;
    }
    if (d.memo != null) o.smemo = String(d.memo).slice(0, 300);
    o.updAt = now();
    await T.put('lead', id, await T.nextVer(), o);
    return leadMy(Object.assign({ id }, o));
  },
  async appLeads(T) { T.needAdmin(); return T.readCol('lead'); },
  async appLeadUpd(T, token, id, d) {
    T.needAdmin(); d = d || {};
    const o = await T.get('lead', id);
    if (!o) throw new Error('Không tìm thấy khách.');
    if (d.st && ['moi', 'goi', 'mua', 'khong', 'sai'].indexOf(d.st) >= 0) o.st = d.st;
    if (d.amount != null) o.amount = Math.max(0, Number(d.amount) || 0);
    if (d.memo != null) o.memo = String(d.memo).slice(0, 300);
    if (d.visit != null) o.visit = !!d.visit;
    o.updAt = now();
    await T.put('lead', id, await T.nextVer(), o);
    if (d.visit != null && o.cid && o.rid) await leadCount(T, o.cid, o.rid, o);
    return o;
  },
  async appLeadDel(T, token, id) {
    T.needAdmin();
    const o = await T.get('lead', id);
    if (!o) return { ok: true };
    await T.db.prepare("DELETE FROM tr_doc WHERE col='lead' AND id=?").bind(String(id)).run();
    if (o.cid && o.rid) await leadCount(T, o.cid, o.rid, o);
    return { ok: true };
  },

  /* ---------- hệ thống, Telegram ---------- */
  async appUrl() { return ''; },
  async appReload() { return { ver: 'CF' }; },
  async appSys(T) {
    T.needAdmin();
    const fid = await T.prop('PHOTO_FOLDER');
    return {
      ver: 'CF', sheetUrl: '', folderUrl: fid ? 'https://drive.google.com/drive/folders/' + fid : '',
      tg: { hasToken: !!(await T.prop('TG_TOKEN')), chat: (await T.prop('TG_CHAT')) || '', on: await T.tgFlags(), daily: await T.num('TG_DAILY', -1), morning: await T.num('TG_MORNING', -1), nudge: await T.num('TG_NUDGE', -1) },
      phKeep: await T.num('PH_KEEP', 90)
    };
  },
  async appPhKeep(T, token, days) {
    T.needAdmin();
    await T.setProp('PH_KEEP', String(Math.max(0, Math.round(Number(days) || 0))));
    return F.appSys(T);
  },
  async appTgSave(T, token, cfg) {
    T.needAdmin(); cfg = cfg || {};
    if (cfg.token) await T.setProp('TG_TOKEN', String(cfg.token).trim());
    if (cfg.chat !== undefined) await T.setProp('TG_CHAT', String(cfg.chat || '').trim());
    if (cfg.on) { const o = {}; Object.keys(cfg.on).forEach(k => { o[k] = !!cfg.on[k]; }); await T.setProp('TG_ON', JSON.stringify(o)); }
    for (const [k, p] of [['morning', 'TG_MORNING'], ['nudge', 'TG_NUDGE'], ['daily', 'TG_DAILY']]) {
      if (cfg[k] !== undefined) { const n = Number(cfg[k]); await T.setProp(p, String(isFinite(n) ? n : -1)); }
    }
    return F.appSys(T);
  },
  async appTgFind(T) {
    T.needAdmin();
    const t = await T.prop('TG_TOKEN');
    if (!t) throw new Error('Chưa lưu token bot.');
    const j = await (await fetch('https://api.telegram.org/bot' + t + '/getUpdates')).json();
    if (!j.ok) throw new Error('Telegram báo lỗi: ' + (j.description || ''));
    const seen = {};
    (j.result || []).forEach(u => {
      const m = u.message || u.channel_post || u.my_chat_member || u.edited_message, c = m && m.chat;
      if (c) seen[c.id] = { id: String(c.id), name: c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') || c.username || '', type: c.type };
    });
    return Object.keys(seen).map(k => seen[k]);
  },
  async appTgTest(T) { T.needAdmin(); await T.tgSend('✅ Kết nối Telegram với trang <b>Tuyến tờ rơi</b> (app 58250) thành công.\n' + fmtTime(now())); return { ok: true }; },
  async appTgDaily(T) { T.needAdmin(); await T.tgSend(await dailyText(T)); return { ok: true }; },
  async appTgWeek(T, token, off) { T.needAdmin(); await T.tgSend(await weeklyText(T, Math.min(0, Math.round(Number(off) || 0)))); return { ok: true }; },
  async appLich(T, token, force) { T.needAdmin(); return lich(T, !!force); },
  async appMapLL(T, token, url) {
    T.needAdmin();
    let u = String(url || '').trim();
    const direct = u.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
    if (direct) return { lat: +direct[1], lng: +direct[2], name: '' };
    if (!/^https?:\/\/([\w-]+\.)*(google\.[a-z.]+|goo\.gl|g\.co)\//i.test(u)) err('invalid_argument', 'Link không phải Google Maps.');
    for (let i = 0; i < 6; i++) {
      const hit = mapLLParse(u); if (hit) return hit;
      const r = await fetch(u, { redirect: 'manual' });
      const loc = r.headers.get('location');
      if (!loc) { const b = (await r.text()).slice(0, 200000); const hb = mapLLParse(b.replace(/\\u0026/g, '&')); if (hb) return hb; break; }
      u = new URL(loc, u).href;
    }
    err('invalid_argument', 'Không đọc được toạ độ từ link này.');
  },

  /* ---------- chuyển dữ liệu từ Google Sheet "Tờ rơi - Dữ liệu" (chạy 1 lần) ---------- */
  async appImport(T, col, start) {
    T.needAdmin();
    if (ALL_COLS.indexOf(col) < 0) throw new Error('Không có loại ' + col);
    const sid = await T.findByName(SHEET_NAME, 'application/vnd.google-apps.spreadsheet', 'SHEET_ID');
    if (!sid) throw new Error('Không tìm thấy Google Sheet "' + SHEET_NAME + '" trong Drive.');
    start = Math.max(2, Number(start) || 2);
    const N = 300;
    let v = [];
    try { v = await google.sheetValues(T.G, sid, "'" + col + "'!A" + start + ':ZZ' + (start + N - 1)); }
    catch (e) { if (/Unable to parse range|400/.test(e.message)) return { n: 0, more: false }; throw e; }
    const rows = [];
    v.forEach(r => {
      const id = String(r[0] || '').trim(); if (!id) return;
      const s = r.slice(3).join('');
      let d = null;
      if (s) { try { d = JSON.parse(s); } catch (e) { d = null; } }
      if (!d) return;
      rows.push([id, Number(r[1]) || now(), s]);
    });
    // 1 câu lệnh cho cả lô (D1 bản miễn phí giới hạn số câu lệnh mỗi lượt)
    for (let i = 0; i < rows.length;) {
      let size = 0, j = i;
      while (j < rows.length && (j === i || size + rows[j][2].length < 1500000)) { size += rows[j][2].length; j++; }
      await T.db.prepare("INSERT INTO tr_doc(col,id,ver,d) SELECT ?, json_extract(value,'$[0]'), json_extract(value,'$[1]'), json_extract(value,'$[2]') FROM json_each(?) WHERE 1 " +
        'ON CONFLICT(col,id) DO UPDATE SET ver=excluded.ver, d=excluded.d').bind(col, JSON.stringify(rows.slice(i, j))).run();
      i = j;
    }
    return { n: rows.length, more: v.length >= N, next: start + N };
  }
};

/* ================== CỔNG /api/tr ================== */
export function toroiRoute(H) {
  const { session } = H;
  return async function (env, req, ctx) {
    const hdr = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
    try {
      const s = await session(env, req);
      const b = await req.json().catch(() => ({}));
      const fn = F[String(b.fn || '')];
      if (!fn) return new Response(JSON.stringify({ ok: false, error: '[not_found] Không có chức năng ' + b.fn }), { headers: hdr });
      const T = new Tr(env, s);
      const r = await fn(T, ...(Array.isArray(b.args) ? b.args : []));
      if (T.after && ctx) ctx.waitUntil(T.after);
      const out = r && r[RAW] != null ? '{"ok":true,"r":' + r[RAW] + '}' : JSON.stringify({ ok: true, r: r === undefined ? null : r });
      return new Response(out, { headers: hdr });
    } catch (e) {
      return new Response(JSON.stringify({ ok: false, error: (e && e.message) || String(e), status: e && e.status }), { status: e && e.status === 401 ? 401 : 200, headers: hdr });
    }
  };
}

/** Hẹn giờ (gọi từ cron 5 phút): báo sáng / nhắc chiều / tổng kết ngày + tuần / dọn ảnh cũ — mỗi việc 1 lần/ngày đúng giờ đã chọn. */
/** Tổng quan ADMIN: số việc tờ rơi hôm nay */
export async function toroiToday(env) {
  const T = new Tr(env, { level: 2, role: 'admin' });
  if (!(await env.DB.prepare('SELECT 1 FROM tr_doc LIMIT 1').first().catch(() => null))) return null;
  const from = dayStart(today());
  const logs = (await T.readCol('log', from)).filter(l => Number(l.at) >= from);
  const photos = (await T.readCol('photos', from)).filter(p => Number(p.at) >= from && !p.gone);
  const who = new Set(logs.map(l => l.staffId).concat(photos.map(p => p.staffId)).filter(Boolean));
  return {
    route: logs.filter(l => l.kind === 'route-done').length, rs: logs.filter(l => l.kind === 'roadshow-done').length,
    photo: photos.length, dup: photos.filter(p => p.dup && p.dup.length && !p.okDup).length, ppl: who.size
  };
}
export async function toroiCron(env) {
  const T = new Tr(env, { level: 2, role: 'admin' });
  if (!(await env.DB.prepare('SELECT 1 FROM tr_doc LIMIT 1').first().catch(() => null))) return;
  const ni = nowInfo_(), hh = Number(ni.hm.slice(0, 2)), day = ni.date;
  const once = async (k, fn) => { if ((await T.prop(k)) === day) return; await T.setProp(k, day); try { await fn(); } catch (e) { console.warn(k + ': ' + e.message); } };
  if (hh >= 1 && hh <= 5) await once('PH_CLEAN_LAST', () => cleanPhotos(T));
  if (!(await T.tgReady())) return;
  const m = await T.num('TG_MORNING', -1), nu = await T.num('TG_NUDGE', -1), dl = await T.num('TG_DAILY', -1);
  if (m >= 0 && hh === m) return once('TG_MORNING_LAST', async () => { const t = await morningText(T); if (t) await T.tgSend(t); });
  if (nu >= 0 && hh === nu) return once('TG_NUDGE_LAST', async () => { const t = await nudgeText(T, day); if (t) await T.tgSend(t); });
  if (dl >= 0 && hh === dl) return once('TG_DAILY_LAST', async () => {
    await T.tgSend(await dailyText(T));
    if (new Date(day + 'T12:00:00+07:00').getUTCDay() === 0) await T.tgSend(await weeklyText(T, 0));
  });
}
