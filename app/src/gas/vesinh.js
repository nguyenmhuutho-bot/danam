// Sơ đồ vệ sinh theo khu (chuyển từ GAS VeSinh.gs, 3.14.0). Sơ đồ + tiêu chí + người phụ trách lưu hẳn trong app
// (props VS_MAP), KHÔNG đọc Sheet nữa. Chép 1 lần từ "1896 - LAYOUT" (LAYOUT A2:R29 + MÔ TẢ CV) khi ADMIN bấm.
import { fail, nowInfo_ } from './core.js';
import * as S from './staff.js';
import { gfetch } from '../google.js';

const LAYOUT_FILE = '1896 - LAYOUT';
// Bắt buộc tick (anh chốt 27/12): 3 Không cho mọi khu + tiêu chí riêng theo loại khu (groups). Ý ghi "T3, T6: …" chỉ hiện đúng thứ đó.
const BASE = ['Không bụi', 'Không rác', 'Không nước'];
const RULES = [
  [/dong ho/, 'dong ho'], [/phone/, 'tu phone'], [/\bbtv\b|\bbtn\b|trai nghiem|tu van/, 'trai nghiem'],
  [/\bro\b|\bmln\b|loc nuoc|laptop|dsd|tbbm/, 'loc nuoc'], [/quay/, 'quay'], [/phu kien|\bpk\b/, 'phu kien'],
  [/tivi|audio|\bloa\b/, 'tivi'],
  [/tu lanh|may giat|tu dong|may lanh|nuoc nong|dien lanh|\bd\.? ?l\b|\bml\b|\bmnn\b|\btsb\b|toshiba/, 'tu lanh'],
  [/gia dung|\bgd\b|dcnb/, 'gia dung'], [/\bkho\b/, 'kho']
];
export const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
const keyOf = n => fold(n).replace(/[^a-z0-9]+/g, ' ').trim() || ('k' + Date.now());

const EMPTY = () => ({ rows: 28, cols: 18, base: BASE.slice(), groups: [], zones: [], at: '' });
export async function vsMap_(G) {
  const m = await G.jsonProp('VS_MAP', null);
  if (!m || !Array.isArray(m.zones)) return null;
  const S = await G.jsonProp('STAFF', null); if (Array.isArray(S) && S.length) m.zones.forEach(z => { z.persons = (z.persons || []).filter(n => S.indexOf(n) >= 0); });   // người đã nghỉ việc thì khu thành chưa có người
  return m;
}
async function save_(G, m) {
  m.at = nowInfo_().hm + ' ' + nowInfo_().date.slice(8, 10) + '/' + nowInfo_().date.slice(5, 7);
  await G.setProp('VS_MAP', JSON.stringify(m));
  return m;
}
function out_(m) {
  m = m || EMPTY();
  return { rows: m.rows, cols: m.cols, base: m.base || BASE, groups: m.groups || [],
    zones: (m.zones || []).map(z => ({ id: z.id, name: z.name, persons: z.persons || [], fixture: !(z.persons || []).length, groups: z.groups || [], cells: z.cells || [] })),
    at: m.at || '', empty: !m.zones || !m.zones.length };
}

/* ---------- hình sơ đồ cho bot LINE (4.100.0) ----------
   Vẽ ngay trên máy quản lý (vsHinh trong vs-edit.js), cất ở D1 hd_anh k='sodo'. Hình chỉ có tên khu, không có tên người.
   Mã hình tính từ chính sơ đồ: sơ đồ đổi là mã đổi, máy quản lý nào mở app cũng tự vẽ lại. */
const HINH_VE = 1;   // tăng khi đổi cách vẽ
export function hinhMa(m) {
  const s = JSON.stringify([HINH_VE, m.rows, m.cols, (m.zones || []).map(z => [z.name, (z.persons || []).length ? 1 : 0, z.cells])]);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 'vs' + (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}
/** Kèm hm = mã hình cần vẽ khi hình đang cũ (chỉ gửi cho quản lý) */
async function kemHinh_(G, m, d) {
  if (!m || !m.zones.length || !G.sess || G.sess.level < 2) return d;
  const ma = hinhMa(m); if (await G.prop('VS_HINH') !== ma) d.hm = ma; return d;
}
export async function vsAdmHinh(G, ma, anh) {
  const m = await vsMap_(G); if (!m || hinhMa(m) !== ma) return { ok: false };   // sơ đồ vừa đổi tiếp, bỏ hình này
  const x = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(anh || '')); if (!x || x[1].length > 1200000) fail('Hình sơ đồ không hợp lệ.');
  await G.db.prepare("INSERT OR REPLACE INTO hd_anh(k,v,ma,buoc,d) VALUES('sodo','vs',?,0,?)").bind(ma, x[1]).run();
  await G.setProp('VS_HINH', ma); return { ok: true };
}

/* ---------- API cho trang ---------- */
export async function vsGetData(G) { const m = await vsMap_(G); return kemHinh_(G, m, out_(m)); }

const THU = /^((?:T[2-7]|CN)(?:\s*,\s*(?:T[2-7]|CN))*)\s*:\s*/i;
/** Ý này có phải tick hôm nay không (thu = 'T2'…'CN') */
const homNay_ = (t, thu) => { const m = THU.exec(t); return !m || m[1].toUpperCase().split(/\s*,\s*/).indexOf(thu) >= 0; };
/** Mã tiêu chí bắt buộc của 1 người hôm nay: b0… (chung) + g<nhóm>-<ý> theo các khu người đó giữ; ý trùng chữ chỉ tính 1 lần. Giống vsNeed ở index.html. */
export function needKeys_(d, name, date) {
  const thu = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(date + 'T00:00:00Z').getUTCDay()], out = d.base.map((_, i) => 'b' + i), co = {}, seen = {};
  d.zones.forEach(z => { if (z.persons.indexOf(name) >= 0) z.groups.forEach(gi => {
    if (seen[gi] || !d.groups[gi]) return; seen[gi] = 1;
    d.groups[gi].items.forEach((t, ii) => { const f = fold(t); if (co[f] || !homNay_(t, thu)) return; co[f] = 1; out.push('g' + gi + '-' + ii); });
  }); });
  return out;
}
export async function vsSubmit(G, name, ids, checks) {
  const m = await vsMap_(G);
  if (m) {
    const d = out_(m), ck = Array.isArray(checks) ? checks.map(String) : [];
    const miss = needKeys_(d, name, nowInfo_().date).filter(k => ck.indexOf(k) < 0);
    if (miss.length) fail('Còn ' + miss.length + ' tiêu chí chưa tick.');
  }
  return S.submitTask(G, name, 'vesinh', ids);
}

/* ---------- ADMIN ---------- */
/** Lưu cả sơ đồ (trang sửa gửi lên toàn bộ). Kiểm tra nhẹ cấu trúc. */
export async function vsAdmSave(G, d) {
  if (!d || !Array.isArray(d.zones)) fail('Dữ liệu sơ đồ không hợp lệ.');
  const rows = Math.max(4, Math.min(60, d.rows | 0)), cols = Math.max(4, Math.min(40, d.cols | 0));
  const groups = (d.groups || []).map(g => ({ t: String(g.t || '').trim().slice(0, 60), items: (g.items || []).map(s => String(s).trim()).filter(Boolean).slice(0, 20) })).filter(g => g.t && g.items.length);
  const ids = {};
  const zones = d.zones.map(z => {
    const name = String(z.name || '').trim().slice(0, 40);
    if (!name) return null;
    let id = String(z.id || '') || keyOf(name);
    while (ids[id]) id += '_';
    ids[id] = 1;
    const cells = (z.cells || []).map(c => c.map(n => n | 0)).filter(c => c.length === 4 && c[0] >= 1 && c[1] >= 1 && c[2] >= 1 && c[3] >= 1 && c[0] + c[2] - 1 <= rows && c[1] + c[3] - 1 <= cols);
    if (!cells.length) return null;
    return { id, name, persons: (z.persons || []).map(String).filter(Boolean), groups: (z.groups || []).map(n => n | 0).filter(n => n >= 0 && n < groups.length), cells };
  }).filter(Boolean);
  const base = (d.base || BASE).map(s => String(s).trim()).filter(Boolean).slice(0, 10);
  const m = await save_(G, { rows, cols, base, groups, zones }); return kemHinh_(G, m, out_(m));
}

/** Chép 1 lần từ Sheet "1896 - LAYOUT". legacy = {zoneId: [persons]} từ bản lưu tạm sơ đồ cũ trên máy ADMIN. */
export async function vsAdmImport(G, legacy) {
  const q = encodeURIComponent("name='" + LAYOUT_FILE + "' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false");
  const f = await (await gfetch(G, 'https://www.googleapis.com/drive/v3/files?q=' + q + '&fields=files(id,name)')).json();
  const sid = f.files && f.files[0] && f.files[0].id;
  if (!sid) fail('Không thấy file "' + LAYOUT_FILE + '" trong Drive.');
  const url = 'https://sheets.googleapis.com/v4/spreadsheets/' + sid + '?includeGridData=true&ranges=' + encodeURIComponent('LAYOUT!A2:R29') +
    '&ranges=' + encodeURIComponent("'MÔ TẢ CV'!A2:E31") + '&fields=sheets(properties(title),merges,data(startRow,startColumn,rowData(values(formattedValue))))';
  const j = await (await gfetch(G, url)).json();
  const sh = j.sheets || [];
  const lay = sh.find(s => s.properties.title === 'LAYOUT'), crit = sh.find(s => s.properties.title !== 'LAYOUT');
  if (!lay) fail('Không thấy tab LAYOUT.');
  const val = (s, r, c) => { const rd = ((s.data || [])[0] || {}).rowData || []; const v = ((rd[r] || {}).values || [])[c]; return v && v.formattedValue ? String(v.formattedValue) : ''; };
  // Tiêu chí: cặp cột (A,B) và (D,E)
  const groups = [];
  if (crit) [[0, 1], [3, 4]].forEach(p => {
    for (let i = 0; i < 30; i++) {
      const t = val(crit, i, p[0]).trim(), b = val(crit, i, p[1]).trim();
      if (!t && !b) break;
      if (!t || !b) continue;
      const items = b.split(/\n+/).map(s => s.replace(/^[\s\-–•+*]+/, '').trim()).filter(Boolean);
      if (items.length) groups.push({ t: t.split(/\s*[|\n]\s*/).filter(Boolean).join(' · '), items });
    }
  });
  const R = 28, C = 18, r0 = 1, c0 = 0;   // A2 = dòng 1 (0-based), cột 0
  const span = {}, cover = {};
  (lay.merges || []).forEach(m => {
    const r = m.startRowIndex - r0, c = m.startColumnIndex - c0;
    if (r < 0 || c < 0 || r >= R || c >= C) return;
    const rs = Math.min(m.endRowIndex - m.startRowIndex, R - r), cs = Math.min(m.endColumnIndex - m.startColumnIndex, C - c);
    span[r + ',' + c] = [rs, cs];
    for (let i = 0; i < rs; i++) for (let k = 0; k < cs; k++) if (i || k) cover[(r + i) + ',' + (c + k)] = 1;
  });
  const byId = {}, zones = [];
  legacy = legacy && typeof legacy === 'object' ? legacy : {};
  const old = (await vsMap_(G)) || { zones: [] };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (cover[r + ',' + c]) continue;
    const raw = val(lay, r, c).replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();   // bỏ tên người trong ngoặc, sơ đồ chỉ ghi tên khu
    if (!raw || raw.length > 70 || /^[➡️⬅️⬆️⬇️→←↑↓\s]+$/.test(raw)) continue;
    const sp = span[r + ',' + c] || [1, 1], id = keyOf(raw);
    let z = byId[id];
    if (!z) {
      const fn = fold(raw), gs = [];
      RULES.forEach(rule => { if (rule[0].test(fn)) groups.forEach((g, gi) => { if (gs.indexOf(gi) < 0 && fold(g.t).indexOf(rule[1]) >= 0) gs.push(gi); }); });
      const prev = old.zones.find(x => x.id === id);
      z = byId[id] = { id, name: raw, persons: (Array.isArray(legacy[id]) ? legacy[id] : prev ? prev.persons : []).map(String), groups: gs, cells: [] };
      zones.push(z);
    }
    z.cells.push([r + 1, c + 1, sp[0], sp[1]]);
  }
  if (!zones.length) fail('Tab LAYOUT không có khu nào.');
  return out_(await save_(G, { rows: R, cols: C, base: BASE.slice(), groups, zones }));
}

/** Trạng thái khu trong ngày (cho báo cáo): ok · late · miss · wait · empty · free */
export function vsDayZones_(d, cfg, recs, nowMin, toMin) {
  const dl = toMin(cfg.tasks.vesinh.deadline);
  return d.zones.map(z => {
    if (!z.persons.length) return { z, st: 'free', work: [], done: [] };
    const work = z.persons.filter(n => cfg.staff.indexOf(n) >= 0 && !(recs[n] && (recs[n].nghi || recs[n].stk)));
    if (!work.length) return { z, st: 'empty', work, done: [] };
    const done = work.filter(n => recs[n] && recs[n].vesinh);
    if (done.length) return { z, st: done.some(n => toMin(recs[n].vesinh.time) < dl) ? 'ok' : 'late', work, done };
    return { z, st: nowMin >= dl ? 'miss' : 'wait', work, done: [] };
  });
}
