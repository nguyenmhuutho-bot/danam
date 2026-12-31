// 📅 Ca từng người theo ngày, đọc từ Lịch làm việc của app (dùng chung cho việc hằng ngày, roadshow, gửi thông báo theo ca).
// NV siêu thị: lịch MWG (llv_mwg, ca 1–6; có dòng mà không ca nào = OFF). PG: llv_pg (S/C/G/OFF/ST).
// Không có lịch ngày đó = không biết (coi như đi làm, không miễn việc).
import { appNameOf } from './lich.js';

const PG_H = { S: ['08:00', '16:00'], C: ['14:00', '22:00'], G: ['08:00', '12:00', '17:00', '22:00'] };
const CA_T = [['07:30', '09:00'], ['09:00', '12:00'], ['12:00', '15:00'], ['15:00', '18:00'], ['18:00', '21:00'], ['21:00', '22:00']];
const mins = t => { const m = /(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : -1; };

async function jv(env, sql, k) {
  const r = await env.DB.prepare(sql).bind(k).first();
  try { return r ? JSON.parse(r.v) : null; } catch { return null; }
}
/** Khung giờ PG theo ca: giờ riêng của PG (pg_cfg) > giờ chung (pg_hdef) > mặc định */
function pgRanges(kind, cf, hd) {
  const s = (cf && cf['h' + kind]) || (hd && hd['h' + kind]) || '';
  const t = String(s).match(/\d{1,2}[:h]\d{2}/g);
  const a = t && t.length >= 2 ? t.map(x => x.replace('h', ':')) : PG_H[kind] || [];
  const out = []; for (let i = 0; i + 1 < a.length; i += 2) out.push([mins(a[i]), mins(a[i + 1])]);
  return out;
}

/**
 * { 'YYYY-MM-DD': { tên app: { c, am, pm, cas, pg, kind, ranges } } }
 * c: 'W' đi làm · 'OFF' nghỉ · 'ST' siêu thị khác (chỉ PG). am/pm: có làm buổi sáng (trước 15:00) / chiều-tối.
 */
export async function rosterRange(env, from, to) {
  const names = (await jv(env, "SELECT v FROM props WHERE k=?", 'STAFF')) || [];
  const K = {}; ((await env.DB.prepare("SELECT k,v FROM kv WHERE k IN ('pg_cfg','pg_hdef','ma_nv')").all()).results || []).forEach(r => { try { K[r.k] = JSON.parse(r.v); } catch { /* bỏ dòng hỏng */ } });
  const cfg = K.pg_cfg || {}, hd = K.pg_hdef || {};
  const out = {};
  const put = (d, n, v) => { (out[d] = out[d] || {})[n] = v; };
  const mw = (await env.DB.prepare('SELECT day,user,name,cas FROM llv_mwg WHERE day>=? AND day<=?').bind(from, to).all()).results || [];
  mw.forEach(x => {
    const n = appNameOf(names, x.user, x.name, K.ma_nv); if (!n || cfg[n]) return;
    const cas = x.cas ? String(x.cas).split(',').map(Number).filter(c => c >= 1 && c <= 6) : [];
    put(x.day, n, { c: cas.length ? 'W' : 'OFF', am: cas.some(c => c <= 3), pm: cas.some(c => c >= 4), cas, pg: false,
      ranges: cas.map(c => [mins(CA_T[c - 1][0]), mins(CA_T[c - 1][1])]) });
  });
  const pg = (await env.DB.prepare('SELECT name,day,kind FROM llv_pg WHERE day>=? AND day<=?').bind(from, to).all()).results || [];
  pg.forEach(x => {
    if (names.indexOf(x.name) < 0 || !x.kind) return;
    const k = x.kind, w = k === 'S' || k === 'C' || k === 'G';
    put(x.day, x.name, { c: w ? 'W' : k === 'ST' ? 'ST' : 'OFF', am: k === 'S' || k === 'G', pm: k === 'C' || k === 'G', cas: [], pg: true, kind: k,
      ranges: w ? pgRanges(k, cfg[x.name], hd) : [] });
  });
  return out;
}
export async function rosterDay(env, date) { return (await rosterRange(env, date, date))[date] || {}; }

/** Giờ ca theo mã NV, thẳng từ lịch MWG (người không nằm trong STAFF như trưởng ca, hoặc chưa có tài khoản app): { mã: ranges } */
export async function rosterCodes(env, date, codes) {
  if (!codes.length) return {};
  const out = {};
  ((await env.DB.prepare('SELECT user,cas FROM llv_mwg WHERE day=? AND user IN (' + codes.map(() => '?').join(',') + ')').bind(date, ...codes).all()).results || [])
    .forEach(x => { out[x.user] = String(x.cas || '').split(',').map(Number).filter(c => c >= 1 && c <= 6).map(c => [mins(CA_T[c - 1][0]), mins(CA_T[c - 1][1])]); });
  return out;
}
/** Đang trong ca hay ngoài ca: { in: 1|0|null (chưa có lịch), t: 'đến 22:00' · 'hết ca 15:00' · 'vào ca 15:00' · 'OFF hôm nay' } */
export function caNow(ranges, min) {
  if (!ranges) return { in: null, t: '' };
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), L = [];
  ranges.slice().sort((a, b) => a[0] - b[0]).forEach(r => { const l = L[L.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else L.push(r.slice()); });
  if (!L.length) return { in: 0, t: 'OFF hôm nay' };
  const c = L.find(r => min >= r[0] && min < r[1]); if (c) return { in: 1, t: 'đến ' + hm(c[1]) };
  const s = L.find(r => min < r[0]); return { in: 0, t: s ? 'vào ca ' + hm(s[0]) : 'hết ca ' + hm(L[L.length - 1][1]) };
}

/**
 * Chữ hiện của ca NV (anh chốt 25/12): 123, 1234 = SANG · 456, 3456 = TOI · 12345, 123456 (liền từ 5 ca) = DUP · đứt quãng như 2456 = GAY · trống = OFF.
 * Ca lẻ khác: nghiêng về buổi nào tính buổi đó, đúng giữa (2345) = DUP. Chỉ để HIỆN; chọn Leader ngày theo shiftClass (phancong.js: chỉ 12345, 123456 là đúp).
 */
export function lopCa(cas) {
  if (!cas || !cas.length) return 'OFF';
  const a = cas.slice().sort((x, y) => x - y), d = a[0], c = a[a.length - 1];
  if (c - d !== a.length - 1) return 'GAY';
  return a.length >= 5 || d + c === 7 ? 'DUP' : d + c < 7 ? 'SANG' : 'TOI';
}

/** Ai đang trong ca lúc này (phút trong ngày) */
export function inShiftNow(day, min) {
  return Object.keys(day).filter(n => day[n].c === 'W' && day[n].ranges.some(r => min >= r[0] && min < r[1]));
}
/**
 * Người nhận theo nhóm: 'all' · 'now' · 'sang' · 'toi' · 'ca1'..'ca6' · 'nv' · 'pg' · 'lam' (có đi làm ngày đó).
 * staff = mọi tên NV+PG; trả về mảng tên (rỗng nếu không ai).
 */
export function pickGroup(g, day, staff, pgSet, min) {
  const work = n => day[n] && day[n].c === 'W';
  if (g === 'all') return staff.slice();
  if (g === 'nv') return staff.filter(n => !pgSet.has(n));
  if (g === 'pg') return staff.filter(n => pgSet.has(n));
  if (g === 'now') return inShiftNow(day, min).filter(n => staff.indexOf(n) >= 0);
  if (g === 'lam') return staff.filter(work);
  if (g === 'sang') return staff.filter(n => work(n) && day[n].am);
  if (g === 'toi') return staff.filter(n => work(n) && day[n].pm);
  const m = /^ca([1-6])$/.exec(g);
  if (m) { const c = +m[1], r = [mins(CA_T[c - 1][0]), mins(CA_T[c - 1][1])];
    return staff.filter(n => work(n) && (day[n].cas.indexOf(c) >= 0 || (day[n].pg && day[n].ranges.some(x => x[0] < r[1] && x[1] > r[0])))); }
  return [];
}
