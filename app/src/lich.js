// 📅 LỊCH LÀM VIỆC (19/12): NV siêu thị đăng ký bận · PG chọn ca (rule sáng/tối phải có người) · lịch chính thức từ MWG (Tampermonkey).
// Tuần = T2 → CN (week = ngày thứ 2). NV khoá 08:00 thứ 6 tuần trước · PG khoá 08:00 Chủ nhật tuần trước.
import { TU_CHAY } from './mwgtu.js';
import { MENU } from './mwgmenu.js';
import { PHEP } from './mwgphep.js';
import { MAIL } from './mwgmail.js';
import { nowInfo_, addDays_, Ctx, isoDow_ } from './gas/core.js';
import * as google from './google.js';
import { lopCa } from './roster.js';
import { dungLai } from './mwgds.js';

const DAY = 864e5;
export const CA = [
  { n: 1, t: '07:30–09:00', h: 1.5 }, { n: 2, t: '09:00–12:00', h: 3 }, { n: 3, t: '12:00–15:00', h: 3 },
  { n: 4, t: '15:00–18:00', h: 3 }, { n: 5, t: '18:00–21:00', h: 3 }, { n: 6, t: '21:00–22:00', h: 1 }
];
const PGK = { S: 'Sáng', C: 'Chiều', G: 'Gãy', OFF: 'OFF', ST: 'ST khác' };
const H_DEF = { hS: '08:00–16:00', hC: '14:00–22:00', hG: '08:00–12:00 + 17:00–22:00' };
const hClip = v => String(v || '').trim().slice(0, 40);
const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const now = () => Date.now();
const key = x => String(x || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);

export function mondayOf(date) {
  const p = date.split('-').map(Number), w = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  return addDays_(date, -((w + 6) % 7));
}
const at8 = d => new Date(d + 'T08:00:00+07:00').getTime();
export const nvLock = week => at8(addDays_(week, -3));   // 08:00 thứ 6 trước
export const pgLock = week => at8(addDays_(week, -1));   // 08:00 CN trước
const days7 = week => [0, 1, 2, 3, 4, 5, 6].map(i => addDays_(week, i));
/** Tuần đầu tiên còn mở đăng ký */
function openWeek(lockFn) { let w = addDays_(mondayOf(nowInfo_().date), 7); while (lockFn(w) <= now()) w = addDays_(w, 7); return w; }
const validWeek = w => /^\d{4}-\d{2}-\d{2}$/.test(w || '') && mondayOf(w) === w;

/** Ghép người trong bảng MWG với tên tài khoản app: "Huy (118)" ↔ mã NV kết thúc 118; còn lại theo đúng tên ngắn (có dấu) */
const dauCuoi = x => key(x).normalize('NFD').replace(/([\u0300\u0301\u0303\u0309\u0323])([a-z\u0302\u0306\u031b]*)/g, '$2$1');   // "thủy" = "thuỷ"
/** ma = kv ma_nv {mã: tên} (quản lý khai lúc thêm / sửa nhân viên): khớp trước hết. Đuôi mã dài hơn thắng: "Tú (5118)" trước "Huy (118)". */
export function appNameOf(names, user, short, ma) {
  const t = ma && ma[user]; if (t && names.indexOf(t) >= 0) return t;
  let byNum = '', d = 0; names.forEach(n => { const m = /\((\d{2,})\)\s*$/.exec(n); if (m && m[1].length > d && String(user).endsWith(m[1])) { byNum = n; d = m[1].length; } });
  if (byNum) return byNum;
  const b = names.find(n => key(n) === key(short)); if (b || !short) return b || '';
  const g = names.filter(n => dauCuoi(n) === dauCuoi(short)); return g.length === 1 ? g[0] : '';
}

export function lichRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail } = H;

  const pgCfg = async env => (await kvGet(env, 'pg_cfg')) || {};
  const bump = env => kvSet(env, 'lich_v', now());
  async function mwgRows(env, from, to) {
    return (await env.DB.prepare('SELECT * FROM llv_mwg WHERE day>=? AND day<=? ORDER BY dept, user').bind(from, to).all()).results || [];
  }

  /** Kiểm rule PG cho 1 ngày sau khi đổi: ai cũng đã chọn thì phải có người sáng (S/G) và tối (C/G) */
  async function pgRuleOk(env, week, day, name, kind) {
    const names = await staffNames(env), pgs = Object.keys(await pgCfg(env)).filter(n => names.indexOf(n) >= 0);
    const r = (await env.DB.prepare('SELECT name,kind FROM llv_pg WHERE week=? AND day=?').bind(week, day).all()).results || [];
    const m = {}; r.forEach(x => { m[x.name] = x.kind; });
    if (kind) m[name] = kind; else delete m[name];
    if (pgs.some(p => !m[p])) return '';
    const vals = pgs.map(p => m[p]);
    const sang = vals.some(k => k === 'S' || k === 'G'), toi = vals.some(k => k === 'C' || k === 'G');
    if (sang && toi) return '';
    return 'Ngày ' + dm(day) + ' sẽ không có PG ' + (!sang && !toi ? 'ca sáng và ca tối' : !sang ? 'ca sáng' : 'ca tối') + '. Bạn là người chọn cuối, chỉ được chọn ' + (!sang && !toi ? 'Gãy' : !sang ? 'Sáng hoặc Gãy' : 'Chiều hoặc Gãy') + '.';
  }

  async function state(env, s, week) {
    const cfg = await pgCfg(env), names = await staffNames(env), maNv = await kvGet(env, 'ma_nv');
    const pgs = Object.keys(cfg).filter(n => names.indexOf(n) >= 0);
    const nv = names.filter(n => pgs.indexOf(n) < 0);
    const ds = days7(week);
    const busy = (await env.DB.prepare('SELECT name,day,at,st FROM llv_busy WHERE week=? AND day IS NOT NULL ORDER BY day,at').bind(week).all()).results || [];
    const pgr = (await env.DB.prepare('SELECT name,day,kind,by FROM llv_pg WHERE week=?').bind(week).all()).results || [];
    const pg = {}; pgr.forEach(x => { (pg[x.name] = pg[x.name] || {})[x.day] = x.kind; });
    const mw = await mwgRows(env, ds[0], ds[6]);
    const ppl = {};
    mw.forEach(x => {
      const p = ppl[x.user] = ppl[x.user] || { user: x.user, short: x.name, full: x.full, dept: x.dept, app: appNameOf(names, x.user, x.name, maNv), d: {} };
      p.d[x.day] = x.cas ? x.cas.split(',').map(Number) : [];
    });
    const me = s.role === 'admin' ? '' : s.name;
    const hreq = (await kvGet(env, 'pg_hreq')) || {};
    const xc = await H.xepCa._cfg(env), pt = await H.xepCa._pt(env), off = { moc: xc.moc, max: xc.off };
    if (s.level >= 2) off.pt = pt;
    else if (me && !cfg[me]) { off.top = (pt[me] == null ? -1 : pt[me]) >= xc.moc; off.p = pt[me] == null ? null : pt[me]; off.chan = ds.filter(d => !xetOff(xc, pt, me, busy.filter(x => x.day === d && x.name !== me)).ok); }
    return {
      off,
      hDef: Object.assign({}, H_DEF, (await kvGet(env, 'pg_hdef')) || {}),
      hreq: s.level >= 2 ? hreq : (hreq[me] ? { [me]: hreq[me] } : {}),
      week, days: ds.map((d, i) => ({ d, l: DOW[i] + ' ' + dm(d) })), today: nowInfo_().date, ca: CA, pgk: PGK,
      me, admin: s.level >= 2, isPg: !!(me && cfg[me]),
      nvLock: nvLock(week), pgLock: pgLock(week), nvOpen: openWeek(nvLock), pgOpen: openWeek(pgLock), now: now(),
      nv, pgs: pgs.map(n => Object.assign({ name: n }, cfg[n])), busy, pg, mwg: Object.values(ppl),
      v: (await kvGet(env, 'lich_v')) || 0
    };
  }

  /* ---------- OFF của NV (4.56.0): mỗi ngày tối đa XC.off bạn. Từ mốc % doanh thu dự kiến (100) trở lên: OFF luôn, được ưu tiên dù đăng ký sau. Dưới mốc: chờ quản lý duyệt (st = 0). ---------- */
  const tenNgay = d => DOW[isoDow_(d) - 1] + ' ' + dm(d);
  /** Bạn n (đạt p %) lấy được ngày này không: {ok, day: bạn phải nhường, ly} · R = các bạn khác đang giữ ngày đó */
  function xetOff(cf, pt, n, R) {
    const p = pt[n] == null ? -1 : pt[n], top = p >= cf.moc, pc = x => pt[x.name] == null ? -1 : pt[x.name];
    if (!cf.off) return { ok: false, ly: 'Đang tạm ngưng đăng ký OFF.' };
    if (R.length < cf.off) return { ok: true, top };
    const y = R.filter(x => pc(x) < p && (top || !x.st)).sort((a, b) => pc(a) - pc(b))[0];   // bạn đã được duyệt chỉ nhường cho người từ mốc trở lên
    return y && R.length === cf.off ? { ok: true, top, day: y.name } : { ok: false, ly: 'Ngày này đã đủ bạn OFF (' + R.map(x => x.name).join(', ') + '). Chọn ngày khác nhé.' };
  }

  /* ---------- Ca làm việc theo tuần T2→CN (NV từ lịch MWG, PG từ app) ---------- */
  async function weekView(env, week, sheetFn) {
    const t = nowInfo_().date, cur = mondayOf(t);
    if (!validWeek(week)) week = cur;
    const N0 = await staffNames(env), maNv = Object.assign({}, await kvGet(env, 'ma_nv')), ngh = ((await kvGet(env, 'nv_nghi')) || []).filter(x => x.ngay > week), nghi = {};
    ngh.forEach(x => { nghi[x.n] = x.ngay; if (x.ma) maNv[x.ma] = x.n; });   // bạn đã nghỉ: vẫn hiện ở các ngày trước hôm nghỉ
    const ds = days7(week), names = N0.concat(ngh.map(x => x.n)), cfg = Object.assign(Object.fromEntries(ngh.filter(x => x.pg).map(x => [x.n, x.pg])), await pgCfg(env)), hd = Object.assign({}, H_DEF, (await kvGet(env, 'pg_hdef')) || {});
    const mw = (await env.DB.prepare('SELECT * FROM llv_mwg WHERE day>=? AND day<=? ORDER BY dept, user').bind(ds[0], ds[6]).all()).results || [];
    let rows = [], src = 'app';
    if (mw.length) {
      const ppl = {};
      mw.forEach(x => { const p = ppl[x.user] = ppl[x.user] || { full: x.full || x.name, name: appNameOf(names, x.user, x.name, maNv), dept: x.dept || '', d: {} }; p.d[x.day] = x.cas ? x.cas.split(',').map(Number) : []; });
      rows = Object.values(ppl).map(p => {
        let tot = 0;
        const d = ds.map(day => {
          if (!p.d[day]) return { c: '', h: 0, ca: '' };   // chưa có lịch ngày này
          const cs = p.d[day];
          const h = cs.reduce((s2, c) => s2 + CA[c - 1].h, 0); tot += h;
          return { c: lopCa(cs), h, ca: [1, 2, 3, 4, 5, 6].map(c => cs.indexOf(c) >= 0 ? 1 : 0).join('') };
        });
        return { full: p.full, name: p.name, dept: p.dept, total: String(tot).replace('.', ','), d };
      });
    } else if (week === cur && sheetFn) {   // chưa gửi lịch MWG: đọc Sheet LLV cũ (chỉ tuần này)
      const L = await sheetFn().catch(() => null);
      if (L && L.rows) {
        const idx = ds.map(day => L.days.findIndex(x => x.indexOf(dm(day)) >= 0));
        rows = L.rows.map(r => Object.assign({}, r, { d: idx.map(i => i >= 0 ? r.d[i] : { c: '', h: 0, ca: '' }) }));
        src = 'sheet';
      }
    }
    // PG
    const pgr = (await env.DB.prepare('SELECT name,day,kind FROM llv_pg WHERE week=?').bind(week).all()).results || [];
    const pgm = {}; pgr.forEach(x => { (pgm[x.name] = pgm[x.name] || {})[x.day] = x.kind; });
    const pgNames = Object.keys(cfg).filter(n => names.indexOf(n) >= 0);
    Object.keys(pgm).forEach(n => { if (pgNames.indexOf(n) < 0 && names.indexOf(n) >= 0) pgNames.push(n); });
    pgNames.forEach(n => {
      if (rows.some(r => r.name === n)) return;
      const c = cfg[n] || {}, my = pgm[n] || {};
      const hr = { S: c.hS || hd.hS, C: c.hC || hd.hC, G: c.hG || hd.hG };
      rows.push({ full: n, name: n, dept: 'PG ' + (c.brand || ''), total: '', pg: true, d: ds.map(day => { const k = my[day]; return { c: !k ? '' : k === 'S' ? 'SANG' : k === 'C' ? 'TOI' : k === 'G' ? 'GAY' : k === 'ST' ? 'ST' : 'OFF', h: 0, ca: '', t: hr[k] || '' }; }) });
    });
    rows = rows.filter(r => { const g = nghi[r.name]; if (!g) return true; r.d = r.d.map((x, i) => ds[i] < g ? x : { c: '', h: 0, ca: '' }); r.nghi = 1; return r.d.some(x => x.c); });
    const ti = ds.indexOf(t);
    const today = { sang: [], chieu: [], off: [], idx: ti };
    rows.forEach(r => { if (!r.name || ti < 0) return; const x = r.d[ti]; if (!x.c) return; if (x.c === 'OFF' || x.c === 'ST') today.off.push(r.name); if (/SANG|DUP|GAY/.test(x.c)) today.sang.push(r.name); if (/TOI|DUP|GAY/.test(x.c)) today.chieu.push(r.name); });
    const snap = await env.DB.prepare('SELECT at FROM llv_snap WHERE week=?').bind(week).first();
    const first = await env.DB.prepare('SELECT MIN(w) w FROM (SELECT MIN(week) w FROM llv_pg UNION SELECT MIN(day) w FROM llv_mwg UNION SELECT MIN(week) w FROM llv_snap)').first();
    // Lịch NV lấy từ MWG lúc nào: lần ghi mới nhất, hoặc lần máy chạy MWG đọc lại thấy đúng (kv lich_doc, lichmwg.js). mwgCu = tuần này mà quá 1 ngày
    const doc = (await kvGet(env, 'lich_doc')) || {}, mwgAt = mw.length ? Math.max(mw.reduce((a, x) => Math.max(a, +x.at || 0), 0), (doc.ds || []).some(d => ds.indexOf(d) >= 0) ? doc.at || 0 : 0) : 0;
    return { week, dates: ds, days: ds.map((d, i) => DOW[i] + ' (' + dm(d) + ')'), rows, today, at: now(), src, mwgAt, mwgCu: !!mwgAt && week === cur && now() - mwgAt > 864e5, snapAt: snap ? snap.at : 0, cur, first: first && first.w ? mondayOf(first.w) : cur, last: addDays_(cur, 7) };
  }

  /* ---------- Chép lịch PG từ Sheet: "1896 - LAYOUT" › PG (tuần đang xếp + giờ ca riêng) và "58250 - QL LLV" › Luu_Tru_PG (các tuần cũ) ---------- */
  const KMAP = s => { const x = key(s); return !x ? '' : /^s[aá]ng/.test(x) ? 'S' : /^chi[eề]u|^t[oố]i/.test(x) ? 'C' : /^g[aã]y/.test(x) ? 'G' : /^off|^nghỉ/.test(x) ? 'OFF' : /^st/.test(x) ? 'ST' : ''; };
  const hh = v => { const m = /(\d{1,2})\s*[hH:]\s*(\d{0,2})/.exec(String(v || '')); return m ? m[1].padStart(2, '0') + ':' + (m[2] || '00').padStart(2, '0') : ''; };
  const rng = (a, b) => hh(a) && hh(b) ? hh(a) + '–' + hh(b) : '';
  function pgName(names, n) {
    const k = key(n); if (!k) return '';
    return names.find(x => key(x) === k) || names.find(x => key(x).startsWith(k + ' (')) || '';
  }
  function ymd(dd, mm, base) {   // năm gần với hôm nay nhất
    const y0 = +base.slice(0, 4);
    return [y0 - 1, y0, y0 + 1].map(y => y + '-' + String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0'))
      .sort((a, b) => Math.abs(Date.parse(a) - Date.parse(base)) - Math.abs(Date.parse(b) - Date.parse(base)))[0];
  }
  async function fileId(G, name) {
    const q = "name='" + name + "' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
    const r = await (await google.gfetch(G, 'https://www.googleapis.com/drive/v3/files?fields=files(id)&q=' + encodeURIComponent(q))).json();
    const id = r.files && r.files[0] && r.files[0].id; if (!id) fail(404, 'Không thấy file "' + name + '" trong Drive.');
    return id;
  }
  async function fromSheet(env, hours) {
    const G = new Ctx(env), names = await staffNames(env), t = nowInfo_().date, rows = [], out = { weeks: {}, hours: 0, skip: [] };
    const add = (week, n, day, k) => { const a = pgName(names, n); if (!a) { if (out.skip.indexOf(n) < 0) out.skip.push(n); return; } if (!k) return; rows.push([week, a, day, k]); out.weeks[week] = (out.weeks[week] || 0) + 1; };
    // 1) Luu_Tru_PG: Mã tuần | "14/12 - 20/12/2026" | … | Hãng | Tên | SĐT | T2..CN
    const v1 = await google.sheetValues(G, await fileId(G, '58250 - QL LLV'), "'Luu_Tru_PG'");
    v1.slice(1).forEach(r => {
      const m = /(\d{1,2})\/(\d{1,2})/.exec(r[1] || ''); if (!m || !r[5]) return;
      const w = mondayOf(ymd(+m[1], +m[2], t));
      for (let i = 0; i < 7; i++) add(w, r[5], addDays_(w, i), KMAP(r[7 + i]));
    });
    // 2) 1896 - LAYOUT › PG: dòng 3 = ngày (21/12…), từ dòng 4: STT | Hãng | Tên | SĐT | T2..CN | | Sáng vào/ra | Chiều vào/ra | Gãy vào1/ra1/vào2/ra2
    const v2 = await google.sheetValues(G, await fileId(G, '1896 - LAYOUT'), "'PG'!A1:T40");
    const dr = (v2[2] || []).slice(4, 11).map(x => { const m = /(\d{1,2})\/(\d{1,2})/.exec(x || ''); return m ? ymd(+m[1], +m[2], t) : ''; });
    const cfg = await pgCfg(env);
    if (dr[0]) {
      const w = mondayOf(dr[0]);
      v2.slice(3).forEach(r => {
        if (!r[2] || !/^\d+$/.test(String(r[0] || '').trim())) return;
        for (let i = 0; i < 7; i++) if (dr[i]) add(w, r[2], dr[i], KMAP(r[4 + i]));
        const a = pgName(names, r[2]);
        if (hours && a) {
          const h = { brand: (cfg[a] && cfg[a].brand) || String(r[1] || '').trim(), hS: rng(r[12], r[13]), hC: rng(r[14], r[15]), hG: [rng(r[16], r[17]), rng(r[18], r[19])].filter(Boolean).join(' + ') };
          cfg[a] = h; out.hours++;
        }
      });
    }
    if (hours && out.hours) await kvSet(env, 'pg_cfg', cfg);
    // ghi: bản trên Sheet thắng (chỉ ô có chọn); không xoá ô đã chọn trong app
    for (let i = 0; i < rows.length; i += 400) {
      await env.DB.prepare("INSERT INTO llv_pg(week,name,day,kind,at,by) SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]'),?,'Sheet' FROM json_each(?) WHERE 1 ON CONFLICT(week,name,day) DO UPDATE SET kind=excluded.kind, at=excluded.at, by=excluded.by")
        .bind(now(), JSON.stringify(rows.slice(i, i + 400))).run();
    }
    await bump(env);
    return out;
  }

  /** Chốt lịch tuần (08:01 CN): lưu 1 bản PG + cấu hình */
  async function snapWeek(env, week) {
    const pgr = (await env.DB.prepare('SELECT name,day,kind FROM llv_pg WHERE week=?').bind(week).all()).results || [];
    const m = {}; pgr.forEach(x => { (m[x.name] = m[x.name] || {})[x.day] = x.kind; });
    await env.DB.prepare('INSERT INTO llv_snap(week,at,pg,cfg) VALUES(?,?,?,?) ON CONFLICT(week) DO UPDATE SET at=excluded.at, pg=excluded.pg, cfg=excluded.cfg').bind(week, now(), JSON.stringify(m), JSON.stringify(await pgCfg(env))).run();
  }

  /* ---------- nút Tampermonkey trên trang Quản lý phân ca MWG ---------- */
  async function lichKey(env, renew) {
    let k = await kvGet(env, 'lich_key');
    if (!k || renew) { k = [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, '0')).join(''); await kvSet(env, 'lich_key', k); }
    return k;
  }
  function userscript(origin, k) {
    return `// ==UserScript==
// @name         Gửi lịch MWG lên app 58250
// @namespace    dmx58250
// @version      1.15
// @description  Trang Quản lý phân ca: điền lịch đã duyệt trong app 58250, chọn ca Kho, Thu ngân, gửi bảng ca lên app; tự chạy khi bấm Cập nhật lên MWG trong app. Trang Đăng ký phép hộ: quét số phép, gửi đơn đã duyệt.
// @updateURL    ${origin}/api/lich/s/${k}/mwg.user.js
// @downloadURL  ${origin}/api/lich/s/${k}/mwg.user.js
// @match        https://office.thegioididong.com/quan-ly-phan-ca*
// @match        https://newinsite.thegioididong.com/office/dang-ky-phep-ho*
// @match        https://portal.thegioididong.com/*
// @grant        GM_xmlhttpRequest
// @grant        window.focus
// @connect      ${new URL(origin).host}
// ==/UserScript==
(function () {
  'use strict';
  if (typeof K58 === 'undefined' && document.documentElement.hasAttribute('data-k58')) return;   // đã có tiện ích Chrome 58250 làm thay
  const API = ${JSON.stringify(origin + '/api/lich/import')}, KEY = ${JSON.stringify(k)};
${PHEP}${MAIL}  const iso = s => { const m = /(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})/.exec(s || ''); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : ''; };
  function read() {
    const people = []; let dept = '';
    document.querySelectorAll('tbody tr').forEach(tr => {
      const dc = tr.querySelector('td[rowspan]'); if (dc) dept = (dc.getAttribute('title') || dc.textContent).trim();
      const se = [...tr.querySelectorAll('td span')].find(x => /^\\d+\\s*-\\s*\\S/.test(x.textContent.trim()));
      if (!se) return;
      const m = /^(\\d+)\\s*-\\s*(.+)$/.exec(se.textContent.trim());
      const ft = (se.closest('td') || {}).title || '';
      const ca = {}, idx = {};
      tr.querySelectorAll('input[title]').forEach(i => {
        const d = iso(i.title); if (!d) return;
        idx[d] = (idx[d] || 0) + 1;
        ca[d] = ca[d] || [];
        if (String(i.value).trim() !== '') ca[d].push(idx[d]);
      });
      if (Object.keys(ca).length) people.push({ user: m[1], short: m[2].trim(), full: ft.split(' - ')[0].trim(), dept, ca });
    });
    return people;
  }
  function send(btn) {
    const people = read();
    if (!people.length) { alert('Chưa thấy bảng phân ca. Bấm "Xem" để hiện bảng rồi gửi lại.'); return; }
    btn.disabled = true; btn.textContent = 'Đang gửi…';
    GM_xmlhttpRequest({
      method: 'POST', url: API, headers: { 'Content-Type': 'application/json', 'X-Lich-Key': KEY },
      data: JSON.stringify({ people }),
      onload: r => { let j = {}; try { j = JSON.parse(r.responseText); } catch (e) {}
        if (!j.error) btn.xong = 'Đã gửi ' + j.people + ' người, ' + j.days + ' ngày'; btn.disabled = false; btn.textContent = 'Gửi lên app 58250';
        alert(j.error ? '⚠️ ' + j.error : '✅ Đã gửi ' + j.people + ' người, ' + j.days + ' ngày (' + j.range + ') lên app.' + (j.unmatched && j.unmatched.length ? '\\nChưa ghép được tên app: ' + j.unmatched.join(', ') : '')); },
      onerror: () => { btn.disabled = false; btn.textContent = 'Gửi lên app 58250'; alert('⚠️ Không gửi được, kiểm tra mạng.'); }
    });
  }
  /* ---------- 1.1: điền lịch đã duyệt trong app vào bảng. KHÔNG tự bấm Cập nhật. ---------- */
  /** Nút lưu: Điền ca = "Cập nhật"; Kho và Thu ngân có nút riêng ("Cập nhật vị trí Kho - All in one"…) nằm cạnh, nút "Cập nhật" lúc đó mờ */
  const nutLuu = k => { const L = [...document.querySelectorAll('button')].filter(b => /^Cập nhật/i.test(b.textContent.trim().normalize('NFC')) && b.getClientRects().length), t = b => b.textContent.trim().normalize('NFC'), chinh = L.find(b => t(b) === 'Cập nhật'); return k === 'kho' || k === 'tn' ? L.find(b => (k === 'kho' ? /kho/i : /thu ngân/i).test(t(b))) || chinh : chinh; };
  /** Số ô đã đổi mà chưa lưu (trang ghi sẵn trên từng ô) */
  const oDoi = () => document.querySelectorAll('input[data-ischanged=true], input[data-isallinonechanged=true], input[data-is-cashier-shift-changed=true]').length;
  /** 4 ô chế độ trên đầu bảng: sua = "Chế độ Xem phân ca" (tích vào thì trang đổi chữ thành "Chế độ sửa phân ca") · kho · tn · ql. Mỗi lúc chỉ bật 1 ô. */
  const CD = { sua: /^Chế độ (xem|sửa)/i, kho: /^Phân ca vị trí Kho/i, tn: /^Phân ca thu ngân/i, ql: /^Phân ca quản lý/i }, TEN = { sua: 'Chế độ sửa phân ca', kho: 'Phân ca vị trí Kho - All in one', tn: 'Phân ca thu ngân', ql: 'Phân ca quản lý' };
  const chuO = c => { let e = c.closest('label') || c.parentElement; for (let n = 0; e && n < 3 && !e.textContent.trim(); n++) e = e.parentElement; return e ? e.textContent.trim().normalize('NFC') : ''; };
  const oCd = k => [...document.querySelectorAll('input[type=checkbox]')].find(c => { const t = chuO(c); return t.length < 60 && CD[k].test(t); });
  /** Bỏ các ô khác rồi tích ô k */
  async function mode(k) {
    if (!oCd(k)) throw new Error('Không thấy ô "' + TEN[k] + '" phía trên bảng. Tải lại trang rồi thử lại.');
    for (const x of Object.keys(CD).filter(y => y !== k).concat(k)) {
      const on = x === k, c = oCd(x); if (!c || c.checked === on) continue; c.click();
      for (let n = 0; n < 30 && (!oCd(x) || oCd(x).checked !== on); n++) await cho(50);
      if (!oCd(x) || oCd(x).checked !== on) throw new Error('Không ' + (on ? 'tích' : 'bỏ tích') + ' được ô "' + TEN[x] + '". Bạn tự bấm ô đó rồi bấm lại nút này.');
    }
    for (let n = 0; n < 60 && !Object.keys(dong()).length; n++) await cho(100);   // trang có thể tải lại bảng khi đổi chế độ
    await cho(300);
  }
  const chuaLuu = () => { const n = nutLuu(); return oDoi() || (n && !n.disabled) ? 'Bảng đang có ô chưa lưu, có thể bước trước chưa bấm Cập nhật. Nếu chưa bấm Cập nhật thì chọn Huỷ rồi lưu trước.\\n\\n' : ''; };
  const GIO = ['1.5', '3', '3', '3', '3', '1'], kenh = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  /** Tab chạy nền bị Chrome kéo dài hẹn giờ tới 1 phút nên lúc đó đợi bằng MessageChannel */
  const cho = async ms => { if (!document.hidden) return new Promise(r => setTimeout(r, ms)); for (const t = performance.now(); performance.now() - t < ms;) await kenh(); };
  /** Dòng của từng mã NV: {mã: tr} (đọc lại mỗi lần vì trang vẽ lại bảng sau khi đổi ô) */
  function dong() {
    const o = {};
    document.querySelectorAll('tbody tr').forEach(tr => { const se = [...tr.querySelectorAll('td span')].find(x => /^\\d+\\s*-\\s*\\S/.test(x.textContent.trim())); if (se) o[/^\\d+/.exec(se.textContent.trim())[0]] = tr; });
    return o;
  }
  const oCa = (u, d, c) => { const tr = dong()[u]; return tr ? [...tr.querySelectorAll('input[title]')].filter(i => iso(i.title) === d)[c] : null; };
  const co = i => !!i && String(i.value).trim() !== '';
  const tong = u => { const e = document.getElementById('sumShift_' + u); return e ? parseFloat(e.textContent.replace(',', '.')) || 0 : null; };
  const CACH = {
    bam: i => { ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach(t => i.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true }))); i.click(); },
    go: (i, v) => { i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); i.blur(); },
    bam2: i => { i.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })); }
  };
  /** Đổi 1 ô, trả true khi ô đã đổi thật (cột tổng giờ của người đó cũng đổi theo) */
  async function doi(x, k) {
    const i = oCa(x.u, x.d, x.c); if (!i || i.disabled) return false;
    if (co(i) === x.on) return true;
    const t0 = tong(x.u); CACH[k](i, x.on ? GIO[x.c] : '');
    for (let n = 0; n < 12; n++) { await cho(n < 4 ? 15 : 60); if (co(oCa(x.u, x.d, x.c)) === x.on && (t0 === null || tong(x.u) !== t0)) return true; }
    return false;
  }
  const lay = q => new Promise((ok, no) => GM_xmlhttpRequest({ method: 'GET', url: API.replace('/lich/import', '/xc/mwg') + '?d=' + q, headers: { 'X-Lich-Key': KEY }, onload: r => { let j = {}; try { j = JSON.parse(r.responseText); } catch (e) { j = { error: 'App trả lời lạ, thử lại sau.' }; } j.error ? no(new Error(j.error)) : ok(j); }, onerror: () => no(new Error('Không lấy được lịch, kiểm tra mạng.')) }));
  const dm = d => d.slice(8) + '/' + d.slice(5, 7);
  async function dien(btn, T) {   // T = đang tự chạy theo lệnh từ app: không hỏi, sai thì ném lỗi, trả số ô đã sửa
    const nhan = btn.textContent, R = dong(), D = new Set(); btn.disabled = true; btn.textContent = 'Đang lấy lịch…';
    try {
      Object.values(R).forEach(tr => tr.querySelectorAll('input[title]').forEach(i => { const d = iso(i.title); if (d) D.add(d); }));
      if (!D.size) throw new Error('Chưa thấy bảng phân ca. Bấm "Xem" để hiện bảng rồi thử lại.');
      const j = T ? { days: T.days, chua: [] } : await lay([...D].sort().join(',')), ds = Object.keys(j.days).sort(), V = [], khoa = []; let vang = new Set();
      const chua = j.chua.length ? '\\nTuần chưa duyệt trong app nên bỏ qua: ' + j.chua.map(w => 'T2 ' + dm(w)).join(', ') + '.' : '';
      if (!ds.length) throw new Error('Các ngày đang hiện chưa có lịch đã duyệt.' + chua + '\\nVào app › Menu › Lịch làm việc › Xếp ca tự động, bấm Duyệt rồi thử lại.');
      await mode('sua'); Object.assign(R, dong());
      ds.forEach(d => Object.keys(j.days[d]).forEach(u => {
        if (!R[u]) { if (!T || j.days[d][u]) vang.add(u); return; }
        for (let c = 0; c < 6; c++) { const i = oCa(u, d, c), on = j.days[d][u].indexOf(String(c + 1)) >= 0; if (!i || co(i) === on) continue; (i.disabled ? khoa : V).push({ u, d, c, on }); }
      }));
      const ghi = (vang.size ? '\\nKhông thấy trong bảng: mã ' + [...vang].join(', ') + '.' : '') + (khoa.length ? '\\nTrang khoá ' + khoa.length + ' ô nên không sửa được.' : '') + chua;
      if (T && (vang.size || khoa.length)) throw new Error('Chưa sửa gì.' + ghi.replace(/\\n/g, ' '));
      if (!V.length) { if (T) return 0; btn.xong = 'Bảng đã giống lịch trong app'; alert('Bảng đã giống lịch trong app, không cần sửa ô nào.' + ghi); return; }
      if (T) T.mau = (oCa(V[0].u, V[0].d, V[0].c) || {}).parentElement;
      if (!T && !confirm('Điền lịch từ app cho ' + ds.length + ' ngày (' + dm(ds[0]) + ' đến ' + dm(ds[ds.length - 1]) + ')?\\nSẽ sửa ' + V.length + ' ô. Nút này không tự lưu, bạn xem lại rồi tự bấm Cập nhật.' + ghi)) return;
      // thử trên ô đầu tiên để biết trang nhận gõ số hay bấm vào ô; không cách nào được thì dừng, chưa sửa gì thêm
      let k = ''; for (const c of Object.keys(CACH)) { btn.textContent = 'Đang thử…'; if (await doi(V[0], c)) { k = c; break; } if (co(oCa(V[0].u, V[0].d, V[0].c)) === V[0].on) { CACH.go(oCa(V[0].u, V[0].d, V[0].c), V[0].on ? '' : GIO[V[0].c]); await cho(80); } }
      if (!k) throw new Error('Trang không nhận ô do nút này điền, nên đã dừng. Đừng bấm Cập nhật. Chụp màn hình này gửi lại để sửa, rồi tải lại trang.\\n(ô ' + V[0].u + ' ' + V[0].d + ' ca ' + (V[0].c + 1) + ', tổng ' + tong(V[0].u) + ')');
      let hong = [];
      for (let n = 1; n < V.length; n++) { if (!(await doi(V[n], k))) hong.push(V[n]); if (n % 5 === 0) btn.textContent = 'Đang điền ' + n + '/' + V.length; if (hong.length > 8) break; if (T && T.dung()) throw new Error('Đã dừng theo lệnh trên app.'); }
      const sai = V.filter(x => co(oCa(x.u, x.d, x.c)) !== x.on).length;   // đọc lại cả bảng lần cuối
      const nl = nutLuu(), im = nl && nl.disabled;   // điền xong mà nút Cập nhật vẫn mờ = trang chưa ghi nhận
      if (T) { if (sai || hong.length) throw new Error('Còn ' + Math.max(sai, hong.length) + ' ô ca chưa điền được.'); return V.length; }
      if (!im && !sai && !hong.length) btn.xong = 'Đã điền ' + V.length + ' ô, nhớ bấm Cập nhật';
      alert(im ? 'Các ô đã hiện số nhưng nút Cập nhật vẫn mờ, trang chưa ghi nhận. Chụp màn hình gửi lại để sửa, rồi tải lại trang.' : sai || hong.length ? 'Còn ' + Math.max(sai, hong.length) + ' ô chưa điền được. Bấm nút này lần nữa để điền tiếp, vẫn còn thì đừng bấm Cập nhật và báo lại.' : 'Đã điền xong ' + V.length + ' ô, khớp với lịch trong app.\\nXem lại bảng rồi bấm Cập nhật. Lưu xong làm tiếp bước 2.' + ghi);
    } catch (e) { if (T) throw e; alert(e.message); } finally { btn.disabled = false; btn.textContent = nhan; }
  }
  /* ---------- 1.3: chọn ca Kho (nam) và Thu ngân (2 nữ mỗi ngày). KHÔNG tự bấm Cập nhật. ---------- */
  /** Màu đang có trong 1 ô: {kho: cam, tn: tím}. Ô kiêm 2 vị trí có cả 2 màu. */
  function mau(td) {
    const o = { kho: false, tn: false }; if (!td) return o;
    // 1.5: trang ghi sẵn trên ô nhập ô nào đã chọn. Đừng tin màu: hàng + cột của ô vừa bấm cũng được tô vàng nhạt
    const i = td.querySelector('input[data-allinone]'); if (i) return { kho: i.dataset.allinone === 'true', tn: i.dataset.cashierShift === 'true' };
    [td, ...td.querySelectorAll('*')].forEach(e => [null, '::before', '::after'].forEach(ps => {
      const s = getComputedStyle(e, ps); if (ps && (!s.content || s.content === 'none')) return;
      const vien = parseFloat(s.borderTopWidth) > 0 ? s.borderTopColor : '';
      ((s.backgroundColor + ' ' + s.backgroundImage + ' ' + vien + ' ' + s.boxShadow + ' ' + s.color).match(/rgba?\\([^)]*\\)/g) || []).forEach(t => {
        const [r, g, b, al] = t.match(/[\\d.]+/g).map(Number), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (al === 0 || d < 45) return;
        let h = mx === r ? (g - b) / d : mx === g ? 2 + (b - r) / d : 4 + (r - g) / d; h = (h * 60 + 360) % 360;
        if (h >= 22 && h <= 50) o.kho = true; if (h >= 245 && h <= 290) o.tn = true;
      });
    }));
    return o;
  }
  /** Ô ca trên bảng ở chế độ vị trí (có thể không còn ô nhập, nên tìm theo ngày ghi ở title) */
  const oVt = (u, d, c) => { const tr = dong()[u]; if (!tr) return null; const L = [...tr.querySelectorAll('input[title]')].filter(i => iso(i.title) === d), T = L.length ? L : [...tr.querySelectorAll('td[title], td [title]')].filter(i => iso(i.title) === d), e = T[c]; return e ? { e, td: e.closest('td') } : null; };
  const VT = {
    tich: o => { const c = o.td.querySelector('input[type=checkbox]'); if (c) c.click(); return !!c; },
    bam: o => { if (o.e.disabled) return false; CACH.bam(o.e); return true; },
    td: o => { CACH.bam(o.td); return true; }
  };
  /** Thu ngân: bấm 1 ca là trang tự chọn hết ca của người đó trong ngày, nên bấm xong phải chờ các ô kia lên theo, không bấm tiếp ngay kẻo thành bỏ chọn */
  async function choHet(x, V, k) { for (let n = 0; n < 15 && V.some(y => y.u === x.u && y.d === x.d && !mau((oVt(y.u, y.d, y.c) || {}).td)[k]); n++) await cho(100); }
  async function doiVt(x, k, cach) {
    const o = oVt(x.u, x.d, x.c); if (!o) return false; if (mau(o.td)[k]) return true;
    if (!VT[cach](o)) return false;
    for (let n = 0; n < 12; n++) { await cho(n < 4 ? 20 : 80); const y = oVt(x.u, x.d, x.c); if (y && mau(y.td)[k]) return true; }
    return false;
  }
  /** Ca đang có trên bảng: {ngày: {mã: [ca]}} */
  function caBang() { const o = {}; read().forEach(p => Object.keys(p.ca).forEach(d => { if (p.ca[d].length) (o[d] = o[d] || {})[p.user] = p.ca[d]; })); return o; }
  const tenNut = k => { const n = nutLuu(k); return '"' + (n ? n.textContent.trim() : 'Cập nhật') + '"'; };
  async function viTri(btn, k, T) {
    const nhan = btn.textContent, mauTen = k === 'kho' ? 'màu cam' : 'màu tím'; btn.disabled = true; btn.textContent = 'Đang xem bảng…';
    try {
      const B = caBang(); if (!Object.keys(B).length) throw new Error('Chưa thấy ca nào trên bảng. Bấm "Xem", xếp ca và Cập nhật xong rồi mới làm bước này.');
      const luu = T ? '' : chuaLuu(), j = T ? { nam: T.nam, today: '' } : await lay(''), ten = {}; read().forEach(p => { ten[p.user] = p.short; });
      if (luu && !confirm(luu + 'Đã lưu rồi thì bấm OK để làm tiếp.')) return;
      await mode(k);
      const V = [], DS = [], thieu = [], dem = {};
      Object.keys(B).filter(d => d > j.today && (!T || T.days[d])).sort().forEach(d => {
        const L = Object.keys(B[d]).filter(u => j.nam[u] === (k === 'kho' ? 1 : 0)), co2 = u => B[d][u].some(c => mau((oVt(u, d, c - 1) || {}).td)[k]); let chon = L;
        if (k === 'tn') {
          const cu = Object.keys(B[d]).filter(co2), bac = u => B[d][u].indexOf(2) >= 0 && B[d][u].indexOf(5) >= 0 ? 0 : B[d][u].indexOf(5) >= 0 || B[d][u].indexOf(6) >= 0 ? 1 : 2;   // ca đúp, rồi ca tối, rồi ca sáng
          chon = cu.concat(L.filter(u => cu.indexOf(u) < 0).sort((a, b) => bac(a) - bac(b) || (dem[a] || 0) - (dem[b] || 0) || B[d][b].length - B[d][a].length).slice(0, Math.max(0, 2 - cu.length)));
          chon.forEach(u => { dem[u] = (dem[u] || 0) + 1; }); if (chon.length < 2) thieu.push(dm(d));
        }
        DS.push(dm(d) + ': ' + (chon.map(u => ten[u] || u).join(', ') || 'không có ai'));
        chon.forEach(u => B[d][u].forEach(c => { const o = oVt(u, d, c - 1); if (o && !mau(o.td)[k]) V.push({ u, d, c: c - 1 }); }));
      });
      if (!DS.length) throw new Error('Các ngày đang hiện đã qua hết. Chọn Từ ngày khác rồi bấm Xem.');
      if (T) { T.V = V; if (thieu.length) T.ghi.push('Không đủ 2 nữ thu ngân: ' + thieu.join(', ') + '.'); T.mau = V.length ? (oVt(V[0].u, V[0].d, V[0].c) || {}).td : null; }
      if (!V.length) { if (T) return 0; btn.xong = 'Đã chọn đủ, không phải làm gì'; alert('Các ô cần chọn đã có ' + mauTen + ' hết, không phải làm gì.'); return; }
      if (!T && !confirm((k === 'kho' ? 'Chọn vị trí Kho cho nhân viên nam' : 'Chọn Thu ngân, mỗi ngày 2 nữ (ưu tiên ca đúp, rồi ca tối)') + ', ' + V.length + ' ô?\\n\\n' + DS.join('\\n') + (thieu.length ? '\\n\\nKhông đủ 2 nữ: ' + thieu.join(', ') + '.' : '') + '\\n\\nNút này không tự lưu, bạn xem lại rồi tự bấm ' + tenNut(k) + '.')) return;
      let cach = ''; btn.textContent = 'Đang thử…';   // thử 1 ô: có lên đúng màu mới làm tiếp
      for (const c of Object.keys(VT)) { const o = oVt(V[0].u, V[0].d, V[0].c), h = o && o.td.outerHTML; if (await doiVt(V[0], k, c)) { cach = c; break; } const y = oVt(V[0].u, V[0].d, V[0].c); if (y && h !== y.td.outerHTML) break; }
      if (cach && k === 'tn') await choHet(V[0], V, k);
      if (T && !cach) T.mau = (oVt(V[0].u, V[0].d, V[0].c) || {}).td;
      if (!cach) throw new Error('Bấm thử 1 ô (' + (ten[V[0].u] || V[0].u) + ' ' + dm(V[0].d) + ' ca ' + (V[0].c + 1) + ') mà không thấy lên ' + mauTen + ' nên đã dừng. Đừng bấm Cập nhật. Chụp màn hình gửi lại để sửa, rồi tải lại trang.');
      let hong = 0; for (let n = 1; n < V.length; n++) { const san = mau((oVt(V[n].u, V[n].d, V[n].c) || {}).td)[k]; if (!(await doiVt(V[n], k, cach))) hong++; else if (k === 'tn' && !san) await choHet(V[n], V, k); if (n % 5 === 0) btn.textContent = 'Đang chọn ' + n + '/' + V.length; if (hong > 8) break; if (T && T.dung()) throw new Error('Đã dừng theo lệnh trên app.'); }
      const sai = V.filter(x => !mau((oVt(x.u, x.d, x.c) || {}).td)[k]).length;
      if (T) { if (sai) throw new Error('Còn ' + sai + ' ô chưa lên ' + mauTen + '.'); return V.length; }
      if (!sai) btn.xong = 'Đã chọn ' + V.length + ' ô, nhớ bấm lưu';
      alert(sai ? 'Còn ' + sai + ' ô chưa lên ' + mauTen + '. Bấm nút này lần nữa để làm tiếp, vẫn còn thì đừng bấm Cập nhật và báo lại.' : 'Đã chọn xong ' + V.length + ' ô, đều lên ' + mauTen + '.\\nXem lại rồi bấm ' + tenNut(k) + '. ' + (k === 'kho' ? 'Lưu xong làm tiếp bước 3.' : 'Lưu xong bấm "Gửi lên app 58250" để nhân viên thấy lịch.'));
    } catch (e) { if (T) throw e; alert(e.message); } finally { btn.disabled = false; btn.textContent = nhan; }
  }
${MENU}${TU_CHAY}})();
`;
  }

  /* ---------- thông báo theo giờ khoá ---------- */
  async function remind(env) {
    const t = now(), names = await staffNames(env), cfg = await pgCfg(env);
    const pgs = Object.keys(cfg).filter(n => names.indexOf(n) >= 0), nvs = names.filter(n => pgs.indexOf(n) < 0);
    const once = async (k, at, fn) => {
      if (t < at || t > at + 3 * 3600e3) return;
      if (await kvGet(env, k)) return;
      await kvSet(env, k, t);
      try { await fn(); } catch (e) { console.error('lich', k, e); }
    };
    for (const [kind, lockFn] of [['nv', nvLock], ['pg', pgLock]]) {
      const week = openWeek(lockFn) , prev = addDays_(week, -7);
      const lab = 'tuần ' + dm(week) + '–' + dm(addDays_(week, 6));
      const missing = async w => {
        if (kind === 'nv') {
          const done = new Set(((await env.DB.prepare('SELECT name FROM llv_busy WHERE week=?').bind(w).all()).results || []).map(x => x.name));
          return nvs.filter(n => !done.has(n));
        }
        const r = (await env.DB.prepare('SELECT name, COUNT(*) n FROM llv_pg WHERE week=? GROUP BY name').bind(w).all()).results || [];
        const c = {}; r.forEach(x => { c[x.name] = x.n; });
        return pgs.filter(n => (c[n] || 0) < 7);
      };
      const what = kind === 'nv' ? 'đăng ký OFF' : 'chọn ca PG';
      const lk = lockFn(week), hh = kind === 'nv' ? '08:00 thứ 6' : '08:00 Chủ nhật';
      if (kind === 'pg') for (const [i, at] of [[1, lk - 12 * 3600e3], [2, lk - 2 * 3600e3]]) {
        await once('lichrem:' + kind + ':' + week + ':' + i, at, async () => {
          const ms = await missing(week);
          if (ms.length) await notify(env, { kind: 'lich', title: '📅 Nhắc ' + what, body: 'Bạn chưa ' + what + ' ' + lab + '. Hạn chót ' + hh + '. Vào Hôm nay › Lịch làm việc › Đăng ký lịch.', staff: ms, admin: false, force: true, url: '/#lich', lap: 'capg:' + week });
        });
      }
      if (kind === 'pg') await once('lichsnap:' + prev, lockFn(prev) + 60e3, () => snapWeek(env, prev));
      // vừa khoá tuần trước đó (prev = tuần mới bị khoá) → báo ADMIN tóm tắt
      await once('lichlock:' + kind + ':' + prev, lockFn(prev), async () => {
        const plab = 'tuần ' + dm(prev) + '–' + dm(addDays_(prev, 6));
        let body = '';
        if (kind === 'nv') {
          const b = (await env.DB.prepare('SELECT name,day,st FROM llv_busy WHERE week=? AND day IS NOT NULL ORDER BY day').bind(prev).all()).results || [];
          const ds2 = f => b.filter(f).map(x => tenNgay(x.day) + ' - ' + x.name).join(', '), cho = ds2(x => !x.st);
          body = (ds2(x => x.st) ? 'Lịch OFF: ' + ds2(x => x.st) + '.' : 'Không ai OFF.') + (cho ? '\nChờ bạn duyệt: ' + cho + '.' : '');
          body += '\n' + await H.xepCa._tuXep(env, prev).catch(e => 'Chưa xếp được ca nháp: ' + e.message);
        } else {
          const r = (await env.DB.prepare('SELECT name,day,kind FROM llv_pg WHERE week=?').bind(prev).all()).results || [];
          const holes = days7(prev).map((d, i) => {
            const ks = r.filter(x => x.day === d).map(x => x.kind);
            const s1 = ks.some(k => k === 'S' || k === 'G'), s2 = ks.some(k => k === 'C' || k === 'G');
            return s1 && s2 ? '' : DOW[i] + ' ' + dm(d) + ' thiếu ' + (!s1 && !s2 ? 'sáng + tối' : !s1 ? 'sáng' : 'tối');
          }).filter(Boolean);
          const ms = await missing(prev);
          body = (holes.length ? '⚠️ Trống ca: ' + holes.join('; ') + '. Vào Đăng ký lịch để xếp tay.' : '✅ Ngày nào cũng có PG sáng và tối.') + (ms.length ? '\nPG chưa chọn đủ: ' + ms.join(', ') : '');
        }
        await notify(env, { kind: 'lich', title: '🔒 Đã khoá ' + what + ' ' + plab, body, admin: true, staff: [], url: kind === 'nv' ? '/#xepca' : '/#lich' });
      });
    }
  }

  return {
    'GET /api/lich': async (env, req, url) => {
      const s = await session(env, req);
      let week = url.searchParams.get('week') || '';
      if (!validWeek(week)) { const cfg = await pgCfg(env); week = s.role !== 'admin' && cfg[s.name] ? openWeek(pgLock) : openWeek(nvLock); }
      const v = Number(url.searchParams.get('v') || 0), cur = (await kvGet(env, 'lich_v')) || 0;
      if (v && v === cur) return { same: true, v };
      return state(env, s, week);
    },
    'POST /api/lich/busy': async (env, req) => {
      const s = await session(env, req), b = await body(req);
      const week = String(b.week || ''); if (!validWeek(week)) fail(400, 'Tuần không hợp lệ.');
      const name = s.level >= 2 && b.name ? String(b.name) : s.name;
      if (!name || (s.role === 'admin' && !b.name)) fail(400, 'ADMIN chọn tên nhân viên.');
      if ((await pgCfg(env))[name]) fail(400, 'PG chọn ca ở phần PG.');
      if (s.level < 2 && now() >= nvLock(week)) fail(400, 'Đã khoá đăng ký OFF tuần này (08:00 thứ 6).');
      if (b.clear) await env.DB.prepare('DELETE FROM llv_busy WHERE week=? AND name=?').bind(week, name).run();
      else {   // 1 ngày OFF / tuần (không đăng ký = đi làm bình thường)
        const day = String(b.day || '');
        if (days7(week).indexOf(day) < 0) fail(400, 'Ngày không hợp lệ.');
        let st = 1;
        if (s.level < 2) {
          const cf = await H.xepCa._cfg(env), pt = await H.xepCa._pt(env), R = (await env.DB.prepare('SELECT name,st FROM llv_busy WHERE week=? AND day=? AND name<>?').bind(week, day, name).all()).results || [];
          const x = xetOff(cf, pt, name, R); if (!x.ok) fail(400, x.ly);
          st = x.top ? 1 : 0;
          if (x.day) {
            await env.DB.prepare('DELETE FROM llv_busy WHERE week=? AND name=? AND day=?').bind(week, x.day, day).run();
            await notify(env, { kind: 'lich', title: 'Ngày OFF ' + tenNgay(day) + ' đã đổi người', body: 'Bạn có doanh thu dự kiến cao hơn vừa đăng ký ngày này nên được ưu tiên. Vào chọn ngày khác trước 08:00 thứ 6 nhé.', staff: [x.day], admin: false, force: true, url: '/#lich' });
          }
          const cu = await env.DB.prepare('SELECT day FROM llv_busy WHERE week=? AND name=?').bind(week, name).first();
          if (!st && (!cu || cu.day !== day)) await notify(env, { kind: 'lich', title: name + ' xin OFF ' + tenNgay(day), body: 'Doanh thu dự kiến ' + (pt[name] == null ? 'chưa có số' : pt[name] + '%') + ', dưới ' + cf.moc + '% nên chờ bạn duyệt.', admin: true, staff: [], url: '/#lich' });
        }
        await env.DB.prepare('INSERT INTO llv_busy(week,name,day,ca,at,st) VALUES(?,?,?,0,?,?) ON CONFLICT(week,name) DO UPDATE SET st=CASE WHEN llv_busy.day=excluded.day THEN MAX(llv_busy.st,excluded.st) ELSE excluded.st END, day=excluded.day, ca=0, at=excluded.at').bind(week, name, day, now(), st).run();
      }
      await bump(env);
      return state(env, s, week);
    },
    /** Quản lý duyệt / từ chối đơn OFF của bạn dưới mốc doanh thu */
    'POST /api/lich/offok': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), week = String(b.week || ''), n = String(b.name || ''); if (!validWeek(week)) fail(400, 'Tuần không hợp lệ.');
      const x = await env.DB.prepare('SELECT day,st FROM llv_busy WHERE week=? AND name=? AND day IS NOT NULL').bind(week, n).first(); if (!x || x.st) fail(400, 'Đơn này không còn chờ duyệt.');
      if (b.ok) await env.DB.prepare('UPDATE llv_busy SET st=1 WHERE week=? AND name=?').bind(week, n).run();
      else await env.DB.prepare('DELETE FROM llv_busy WHERE week=? AND name=?').bind(week, n).run();
      await notify(env, { kind: 'lich', title: (b.ok ? 'Đã duyệt OFF ' : 'Chưa duyệt OFF ') + tenNgay(x.day), body: b.ok ? 'Bạn được nghỉ ngày này.' : 'Ngày này bạn vẫn đi làm bình thường. Hỏi lại quản lý nếu cần.', staff: [n], admin: false, force: true, url: '/#lich' });
      await bump(env); return state(env, s, week);
    },
    'POST /api/lich/pg': async (env, req) => {
      const s = await session(env, req), b = await body(req);
      const week = String(b.week || ''), day = String(b.day || ''), kind = b.kind ? String(b.kind) : '';
      if (!validWeek(week) || days7(week).indexOf(day) < 0) fail(400, 'Ngày không hợp lệ.');
      if (kind && !PGK[kind]) fail(400, 'Loại ca không hợp lệ.');
      const admin = s.level >= 2, name = admin && b.name ? String(b.name) : s.name;
      if (!(await pgCfg(env))[name]) fail(400, 'Tài khoản này chưa được ADMIN đánh dấu là PG.');
      if (!admin && now() >= pgLock(week)) fail(400, 'Đã khoá chọn ca tuần này (08:00 Chủ nhật). Nhờ ADMIN xếp.');
      if (!admin) { const e = await pgRuleOk(env, week, day, name, kind); if (e) fail(400, e); }
      if (kind) await env.DB.prepare('INSERT INTO llv_pg(week,name,day,kind,at,by) VALUES(?,?,?,?,?,?) ON CONFLICT(week,name,day) DO UPDATE SET kind=excluded.kind, at=excluded.at, by=excluded.by').bind(week, name, day, kind, now(), admin && name !== s.name ? 'ADMIN' : null).run();
      else await env.DB.prepare('DELETE FROM llv_pg WHERE week=? AND name=? AND day=?').bind(week, name, day).run();
      // chống 2 người bấm cùng lúc: kiểm lại sau khi ghi, sai rule thì trả lại như cũ
      if (!admin) { const e = await pgRuleOk(env, week, day, name, kind); if (e) { await env.DB.prepare('DELETE FROM llv_pg WHERE week=? AND name=? AND day=?').bind(week, name, day).run(); await bump(env); fail(400, e); } }
      await bump(env);
      return state(env, s, week);
    },
    'POST /api/lich/pgcfg': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), cfg = await pgCfg(env), n = String(b.name || '');
      if (!n) fail(400, 'Thiếu tên.');
      if (b.pg === false) delete cfg[n];
      else { const o = cfg[n] || {}; cfg[n] = { brand: b.brand != null ? String(b.brand).slice(0, 30) : (o.brand || ''), hS: b.hS != null ? hClip(b.hS) : (o.hS || ''), hC: b.hC != null ? hClip(b.hC) : (o.hC || ''), hG: b.hG != null ? hClip(b.hG) : (o.hG || '') }; }
      await kvSet(env, 'pg_cfg', cfg); await bump(env);
      return { cfg, names: await staffNames(env) };
    },
    /** PG xin đổi giờ ca riêng (cố định) → chờ ADMIN duyệt */
    'POST /api/lich/hreq': async (env, req) => {
      const s = await session(env, req), b = await body(req);
      const cfg = await pgCfg(env); if (!cfg[s.name]) fail(400, 'Chỉ PG mới xin đổi giờ ca.');
      const q = (await kvGet(env, 'pg_hreq')) || {};
      if (b.cancel) delete q[s.name];
      else {
        const v = { hS: hClip(b.hS), hC: hClip(b.hC), hG: hClip(b.hG), at: now() };
        if (!v.hS && !v.hC && !v.hG) fail(400, 'Nhập giờ muốn đổi.');
        q[s.name] = v;
        await notify(env, { kind: 'lich', title: '🕘 ' + s.name + ' xin đổi giờ ca', body: [v.hS && 'Sáng ' + v.hS, v.hC && 'Chiều ' + v.hC, v.hG && 'Gãy ' + v.hG].filter(Boolean).join(' · ') + '. Duyệt ở Menu › Cài đặt › Lịch làm việc.', admin: true, staff: [], url: '/#lichcf' });
      }
      await kvSet(env, 'pg_hreq', q); await bump(env);
      return { ok: true };
    },
    'POST /api/lich/hok': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), n = String(b.name || ''), q = (await kvGet(env, 'pg_hreq')) || {}, r = q[n];
      if (!r) fail(400, 'Không còn yêu cầu này.');
      const cfg = await pgCfg(env);
      if (b.ok && cfg[n]) { ['hS', 'hC', 'hG'].forEach(k => { if (r[k]) cfg[n][k] = r[k]; }); await kvSet(env, 'pg_cfg', cfg); }
      delete q[n]; await kvSet(env, 'pg_hreq', q); await bump(env);
      await notify(env, { kind: 'lich', title: b.ok ? '✅ Đã duyệt giờ ca mới' : '❌ Chưa duyệt đổi giờ ca', body: b.ok ? 'Giờ ca của bạn: ' + ['Sáng ' + (cfg[n].hS || '-'), 'Chiều ' + (cfg[n].hC || '-'), 'Gãy ' + (cfg[n].hG || '-')].join(' · ') : 'Giờ ca giữ như cũ. Hỏi lại quản lý nếu cần.', staff: [n], admin: false, force: true, url: '/#lich' });
      return { cfg, hreq: q };
    },
    'POST /api/lich/hdef': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), v = { hS: hClip(b.hS), hC: hClip(b.hC), hG: hClip(b.hG) };
      await kvSet(env, 'pg_hdef', v); await bump(env);
      return { hDef: v };
    },
    'POST /api/lich/sheet': async (env, req) => { await session(env, req, 2); const b = await body(req); return fromSheet(env, b.hours !== false); },
    'GET /api/lich/cfg': async (env, req, url) => {
      await session(env, req, 2);
      const k = await lichKey(env, url.searchParams.get('renew') === '1');
      return { cfg: await pgCfg(env), names: await staffNames(env), hDef: Object.assign({}, H_DEF, (await kvGet(env, 'pg_hdef')) || {}), hreq: (await kvGet(env, 'pg_hreq')) || {}, install: url.origin + '/api/lich/s/' + k + '/mwg.user.js' };
    },
    _key: env => lichKey(env),
    _userscript: async (env, req, url) => {
      const m = /^\/api\/lich\/s\/([0-9a-f]{20,})\/mwg\.user\.js$/.exec(url.pathname);
      if (!m || m[1] !== (await kvGet(env, 'lich_key'))) return new Response('Link cài đặt đã hết hạn. Vào app › Menu › Cài đặt › Lịch làm việc lấy link mới.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      return new Response(userscript(url.origin, m[1]), { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' } });
    },
    /** Nhận bảng ca từ nút Tampermonkey (mã X-Lich-Key) */
    'POST /api/lich/import': async (env, req) => {
      const k = req.headers.get('X-Lich-Key') || '';
      if (!k || k !== (await kvGet(env, 'lich_key'))) fail(403, 'Mã gửi lịch không đúng. Cài lại nút từ app › Quản trị › Lịch làm việc.');
      const b = await body(req), ppl = Array.isArray(b.people) ? b.people.slice(0, 300) : [];
      const rows = [], ds = new Set();
      ppl.forEach(p => {
        const user = String(p.user || '').replace(/\D/g, '').slice(0, 12); if (!user) return;
        Object.keys(p.ca || {}).forEach(d => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
          ds.add(d);
          const cas = (p.ca[d] || []).map(Number).filter(c => c >= 1 && c <= 6);
          rows.push([d, user, String(p.short || '').slice(0, 40), String(p.full || '').slice(0, 80), String(p.dept || '').slice(0, 60), cas.join(',')]);
        });
      });
      if (!rows.length) fail(400, 'Không đọc được ca nào trong bảng.');
      const days = [...ds].sort(), t = now(), cu = (await env.DB.prepare('SELECT day,user,cas FROM llv_mwg WHERE day IN (SELECT value FROM json_each(?))').bind(JSON.stringify(days)).all()).results || [], truoc = await H.luuPc(env, days);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM llv_mwg WHERE day IN (SELECT value FROM json_each(?))').bind(JSON.stringify(days)),
        env.DB.prepare("INSERT INTO llv_mwg(day,user,name,full,dept,cas,at) SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]'),json_extract(value,'$[4]'),json_extract(value,'$[5]'),? FROM json_each(?)").bind(t, JSON.stringify(rows))
      ]);
      await kvSet(env, 'llv_cache', null); await bump(env); await dungLai(env);
      try { await H.sauLich(env, cu, rows, truoc); } catch (e) { console.error('pc doi ca', e); }
      const names = await staffNames(env);
      const users = {}; ppl.forEach(p => { users[p.user] = p.short; });
      const maNv = await kvGet(env, 'ma_nv'), daNghi = new Set(((await kvGet(env, 'nv_nghi')) || []).map(x => x.ma)), unmatched = Object.keys(users).filter(u => !daNghi.has(u) && !appNameOf(names, u, users[u], maNv)).map(u => users[u] + ' (' + u + ')');
      const range = dm(days[0]) + '–' + dm(days[days.length - 1]);
      await notify(env, { kind: 'lich', title: '📅 Đã có lịch làm việc ' + range, body: 'Xem ca của bạn ở Hôm nay › Lịch làm việc › Ca của tôi.', staff: true, admin: true, force: true, url: '/#lich' });
      return { ok: true, people: Object.keys(users).length, days: days.length, range, unmatched };
    },
    _weekView: weekView,
    _cron: remind
  };
}
