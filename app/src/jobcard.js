// Jobcard (27/12, app 4.101.0): lọc máy của siêu thị mình trong 2 Google Sheet hệ thống; nhân viên báo xong thì app tự chọn đúng ô trong sheet.
//  tra = Cần trả khách (cột Tình trạng xử lý: ĐÃ TRẢ KHÁCH | KHÁCH CHƯA NHẬN SẢN PHẨM + lý do ở Ghi chú)
//  tl  = Hàng tới hạn thanh lý (ĐÃ TRẢ KHÁCH | ĐÃ CHUYỂN KHO + mã bill | Hủy Thanh Lý)
// Bảng D1 (migration 0041): jc, jc_anh. kv: jc_cfg {tra: {id, gid}, tl: {id, gid}} link sheet · jc_st lần đọc gần nhất + tin chờ gửi.
// Sheet dùng chung cho cả hệ thống: KHÔNG ghi link vào code. Trước khi ghi luôn đọc lại sheet, tìm đúng dòng theo mã Jobcard + mã kho, chỉ ghi vào ô đang trống
// (hoặc ô "khách chưa nhận" của chính máy đó), ghi xong đọc lại đối chiếu. Chữ ghi vào lấy từ danh sách chọn của chính ô đó.
// Báo xong bắt buộc 1 ảnh; "khách chưa nhận" thì ghi lý do. Không ghi vi phạm. Số máy cần xử lý hiện luôn trong Cuối ca Kho (chotca.js, lk 'jc').
import { Ctx, nowInfo_ } from './gas/core.js';
import { rosterDay, inShiftNow } from './roster.js';
import * as google from './google.js';

const KHO = 1896, GIO = 3600e3, NGAY = 864e5, MAX_ANH = 4;
export const LOAI = { tra: 'Cần trả khách', tl: 'Tới hạn thanh lý' };
const LS = Object.keys(LOAI);
/** Lựa chọn trong sheet, so không dấu. Chữ gốc chỉ dùng khi ô không đọc được danh sách chọn */
const CHON = { tra: { tra: 'ĐÃ TRẢ KHÁCH', hen: 'KHÁCH CHƯA NHẬN SẢN PHẨM' }, tl: { tra: 'ĐÃ TRẢ KHÁCH ', kho: 'ĐÃ CHUYỂN KHO', huy: 'Hủy Thanh Lý' } };
export const TEN = { tra: 'Đã trả khách', hen: 'Khách chưa nhận', kho: 'Đã chuyển kho', huy: 'Huỷ thanh lý', khac: 'Đã xử lý' };

const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const fold = s => clean(s, 200).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const js = s => { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const vn = ms => new Date(ms + 7 * GIO).toISOString();
const gioY = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7) + '/' + vn(ms).slice(0, 4);
const soOf = v => +String(v || '').replace(/[.,]00?$/, '').replace(/\D/g, '') || 0;
const cot = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);

/** IMEI: ô trống thì để trống; "0", "0,00E+00" là ô không có IMEI bị sheet tự điền số 0 */
export const imeiOf = v => { const s = clean(v, 60); return /^[0.,]+(e[+-]?\d+)?$/i.test(s) ? '' : s; };
/** Đúng mẫu anh yêu cầu: JC - Tên SP - IMEI - Nội dung; phần nào trống thì bỏ */
export const chu = v => [v.ma, v.sp, v.imei, v.nd].filter(Boolean).join(' - ');
/** Chữ trong cột tình trạng → '' | tra | hen | kho | huy | khac */
export function khoaOf(loai, s) { const f = fold(s); return !f ? '' : Object.keys(CHON[loai]).find(k => fold(CHON[loai][k]) === f) || 'khac'; }
/** Bảng → {c: vị trí cột, n: tổng số dòng, rows: dòng của siêu thị mình}. Tìm cột theo TÊN nên sheet chèn cột vẫn đúng; thiếu cột thì null */
export function docBang(loai, V) {
  const i = (V || []).slice(0, 15).findIndex(r => (r || []).some(x => fold(x) === 'jobcard')); if (i < 0) return null;
  const H = V[i].map(fold), at = re => H.findIndex(h => re.test(h));
  const c = { ma: H.indexOf('jobcard'), lc: at(/^loai jobcard/), sp: at(/^model/), imei: at(/^imei/), kho: at(/^ma kho/), phi: at(/^phi/), nd: at(/^thong tin xu ly/), lan: at(/^so lan/), tt: at(/^tinh trang xu ly/), phu: at(loai === 'tra' ? /^ghi chu/ : /^ma bill/) };
  if (c.kho < 0 || c.tt < 0 || c.sp < 0 || c.phu < 0) return null;
  const g = (r, k) => c[k] < 0 ? '' : r[c[k]], L = V.slice(i + 1).map((r, j) => [r || [], i + 2 + j]).filter(x => clean(x[0][c.ma], 40));
  // dòng hướng dẫn phía trên bảng (sheet thanh lý có), hiện lại trong app
  const hd = V.slice(0, i).map(r => (r || []).map(x => clean(x, 400)).filter(Boolean).join(' ')).filter(x => /^\d\./.test(x)).join('\n').slice(0, 1500);
  return { c, hd, n: L.length, rows: L.filter(x => soOf(g(x[0], 'kho')) === KHO).map(([r, d]) => ({ d, ma: clean(r[c.ma], 40).toUpperCase(), lc: clean(g(r, 'lc'), 60), sp: clean(g(r, 'sp'), 160), imei: imeiOf(g(r, 'imei')), nd: clean(g(r, 'nd'), 160), phi: soOf(g(r, 'phi')), lan: clean(g(r, 'lan'), 30), tt: clean(g(r, 'tt'), 80), phu: clean(g(r, 'phu'), 300) })).filter(r => /^[\w-]{6,40}$/.test(r.ma)) };
}

export function jcRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, toQL } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const byOf = s => s.role === 'admin' ? 'ADMIN' : s.name;
  const them = (ls, s) => (ls ? ls + '\n' : '') + gioY(now()) + ' ' + s;
  const isPg = async (env, n) => !!n && !!((await kvGet(env, 'pg_cfg')) || {})[n];
  async function ctx(env, req, lv) {
    const s = await session(env, req, lv), P = { s, me: s.role === 'admin' ? '' : s.name, by: byOf(s), ql: s.level >= 2 };
    if (!P.ql && await isPg(env, P.me)) fail(403, 'Mục Jobcard dành cho nhân viên siêu thị.');
    return P;
  }
  const jcOf = async (env, id) => (await one(env, 'SELECT * FROM jc WHERE id=?', String(id || ''))) || fail(404, 'Không tìm thấy Jobcard này.');
  const lam = v => v.st === '' || v.st === 'hen' ? Object.keys(CHON[v.loai]).filter(k => k !== v.kq) : [];
  const quyen = (P, v) => lam(v).concat(P.ql ? (lam(v).length ? ['gan'] : []).concat(v.kq && v.kq !== 'khac' && v.by_ && (v.st === 'xong' || v.st === 'hen') ? ['lai'] : []) : []);
  const gon = v => { const { ls, anh, ...o } = v; return Object.assign(o, { chu: chu(v) }); };
  const view = (P, v) => Object.assign(gon(v), { anh: js(v.anh), ls: v.ls.split('\n').filter(Boolean).reverse(), can: quyen(P, v) });

  /* ---------- Google Sheet ---------- */
  const S_ = c => 'https://sheets.googleapis.com/v4/spreadsheets/' + c.id;
  const gj = async (G, u, o) => (await google.gfetch(G, u, o)).json();
  async function tai(env, loai, c) {
    const G = new Ctx(env), tabs = ((await gj(G, S_(c) + '?fields=sheets.properties(sheetId,title)')).sheets || []).map(x => x.properties), tab = tabs.find(x => x.sheetId === (c.gid || 0)) || tabs[0];
    if (!tab) throw new Error('Sheet không có tab nào.');
    const ten = "'" + tab.title.replace(/'/g, "''") + "'!", D = docBang(loai, await google.sheetValues(G, c.id, ten + 'A1:Z'));
    if (!D) throw new Error('Sheet ' + LOAI[loai] + ' đổi cột, không thấy đủ cột Jobcard, Mã kho, Tình trạng xử lý.');
    return Object.assign(D, { G, ten });
  }
  /** Chữ đúng nguyên văn trong danh sách chọn của ô (sheet thanh lý có ô thừa dấu cách ở cuối) */
  async function chuChon(D, c, loai, o, k) {
    let L = [];
    try { const j = await gj(D.G, S_(c) + '?ranges=' + encodeURIComponent(D.ten + o) + '&fields=' + encodeURIComponent('sheets(data(rowData(values(dataValidation(condition(type,values(userEnteredValue)))))))')); const x = ((((((j.sheets || [])[0] || {}).data || [])[0] || {}).rowData || [])[0] || {}).values || [], q = ((x[0] || {}).dataValidation || {}).condition; if (q && q.type === 'ONE_OF_LIST') L = (q.values || []).map(y => String(y.userEnteredValue)); } catch (e) { console.warn('jc chon', e && e.message); }
    if (!L.length) return CHON[loai][k];
    return L.find(x => fold(x) === fold(CHON[loai][k])) || fail(400, 'Ô Tình trạng xử lý trong sheet không còn lựa chọn "' + CHON[loai][k].trim() + '". Báo quản lý xem lại sheet.');
  }
  const quyenLoi = e => /Google 403/.test(e.message) ? new Error('Tài khoản Google của app chưa được quyền sửa sheet này.') : e;
  /** Ghi 1 máy vào sheet. k = '' là xoá lựa chọn (quản lý làm lại). phu = lý do hoặc mã bill. Trả {da: khoá} nếu có người đã chọn thứ khác trong sheet */
  async function ghiSheet(env, v, k, phu) {
    const c = ((await kvGet(env, 'jc_cfg')) || {})[v.loai]; if (!c || !c.id) fail(400, 'Chưa có link sheet ' + LOAI[v.loai] + '.');
    const D = await tai(env, v.loai, c), R = D.rows.filter(r => r.ma === v.ma); if (!R.length) fail(400, 'Jobcard này không còn trong sheet, tải lại trang.');
    const T = R.map(r => khoaOf(v.loai, r.tt)), la = T.find(x => x && x !== k && x !== 'hen');
    if (k ? la : T.some(x => x && x !== v.kq)) return { da: la || T.find(Boolean) };
    const W = R.filter((r, i) => T[i] !== k), data = [], C = cot(D.c.tt), F = cot(D.c.phu);
    const gt = k && W.length ? await chuChon(D, c, v.loai, C + W[0].d, k) : '';
    W.forEach(r => data.push({ range: D.ten + C + r.d, values: [[gt]] }));
    if (!k) R.forEach(r => { if (r.phu && r.phu === (v.bill || v.ghi)) data.push({ range: D.ten + F + r.d, values: [['']] }); });
    if (phu) R.forEach(r => { if (v.loai === 'tl' ? !r.phu : r.phu.indexOf(phu) < 0) data.push({ range: D.ten + F + r.d, values: [[r.phu ? r.phu + '; ' + phu : phu]] }); });
    if (!data.length) return {};
    try { await gj(D.G, S_(c) + '/values:batchUpdate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ valueInputOption: 'RAW', data }) }); } catch (e) { throw quyenLoi(e); }
    const K = await tai(env, v.loai, c), sau = K.rows.filter(r => r.ma === v.ma);   // đọc lại: đúng máy, đúng lựa chọn mới tính là xong
    if (!sau.length || sau.some(r => khoaOf(v.loai, r.tt) !== k)) { await toQL(env, { kind: 'jc', title: 'Kiểm lại sheet Jobcard', body: chu(v) + '\nApp vừa ghi vào dòng ' + R.map(r => r.d).join(', ') + ' nhưng đọc lại chưa khớp, có thể sheet vừa đổi dòng.', url: '/#jobcard=' + v.id }, true).catch(() => {}); fail(409, 'Sheet vừa bị đổi dòng, chưa ghi chắc chắn. Tải lại rồi thử lại, app đã báo quản lý.'); }
    return {};
  }
  /** Đọc 1 sheet nếu có thay đổi, ghi vào bảng jc. Trả {moi: [id]} hoặc null */
  async function sync(env, loai, c, S, ep) {
    const t0 = now(), mt = Date.parse((await gj(new Ctx(env), 'https://www.googleapis.com/drive/v3/files/' + c.id + '?fields=modifiedTime&supportsAllDrives=true')).modifiedTime) || 0;
    if (!ep && mt === S.mt && !S.err) return null;
    const D = await tai(env, loai, c);
    if (S.n && D.n < S.n * 0.3 && t0 - (S.cho || t0) < GIO) { if (ep) fail(400, 'Sheet đang trống hoặc đang được dán lại, thử lại sau ít phút.'); S.cho = S.cho || t0; return null; }   // đang xoá để dán lại: đừng coi là hết
    const co = {}; D.rows.forEach(r => { const x = co[r.ma]; if (!x || x.tt && !r.tt) co[r.ma] = r; });   // 1 mã nằm 2 dòng: lấy dòng chưa xử lý
    const cu = {}; (await all(env, "SELECT * FROM jc WHERE loai=?1 AND (st IN ('','hen') OR id IN (SELECT value FROM json_each(?2)))", loai, JSON.stringify(Object.keys(co).map(m => loai + '_' + m)))).forEach(v => { cu[v.ma] = v; });
    const Q = [], moi = [], ghi = (v, o) => { const k = Object.keys(o).filter(x => o[x] !== v[x]); if (k.length) Q.push(env.DB.prepare('UPDATE jc SET ' + k.map(x => x + '=?').join(',') + ' WHERE id=? AND at=?').bind(...k.map(x => o[x]), v.id, v.at)); };
    for (const r of Object.values(co)) {
      const v = cu[r.ma], k = khoaOf(loai, r.tt), st = !k ? '' : k === 'hen' ? 'hen' : 'xong', id = loai + '_' + r.ma, nd = loai === 'tl' && !r.nd ? 'ĐẾN HẠN THANH LÝ' : r.nd;
      const phu = loai === 'tl' ? { bill: r.phu } : { ghi: r.phu };
      if (!v) {
        const x = Object.assign({ ghi: '', bill: '' }, phu); if (!st) moi.push(id);
        Q.push(env.DB.prepare('INSERT INTO jc(id,loai,ma,lc,sp,imei,nd,phi,lan,st,kq,at,ghi,bill,dau,ls) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id, loai, r.ma, r.lc, r.sp, r.imei, nd, r.phi, r.lan, st, k, st ? t0 : 0, x.ghi, x.bill, t0, them('', st ? 'Trong sheet đã chọn "' + r.tt + '"' : 'Có trong sheet')));
        continue;
      }
      const o = { lc: r.lc, sp: r.sp, imei: r.imei, nd, phi: r.phi, lan: r.lan };
      if (v.st !== st && !(v.at > t0 - 2 * 60000)) {   // vừa bấm trong app thì bản đang đọc có thể là bản trước
        Object.assign(o, { st, kq: k }, phu);
        if (!st) { moi.push(id); Object.assign(o, { by_: '', at: 0, anh: '[]', ls: them(v.ls, v.st === 'het' ? 'Có lại trong sheet' : 'Sheet để trống lại, mở lại') }); }
        else Object.assign(o, { by_: '', at: t0, ls: them(v.ls, 'Trong sheet đã chọn "' + r.tt + '"') });
      }
      ghi(v, o);
    }
    Object.values(cu).filter(v => !co[v.ma] && (v.st === '' || v.st === 'hen')).forEach(v => ghi(v, { st: 'het', at: t0, ls: them(v.ls, 'Không còn trong sheet') }));
    for (let i = 0; i < Q.length; i += 40) await env.DB.batch(Q.slice(i, i + 40));
    Object.assign(S, { mt, hd: D.hd, n: D.n, minh: Object.keys(co).length, at: t0 }); delete S.cho; delete S.err;
    return { moi };
  }
  /** Đọc cả 2 sheet; 1 sheet lỗi không ảnh hưởng sheet kia */
  async function doc(env, ep, chi) {
    const C = (await kvGet(env, 'jc_cfg')) || {}, S = (await kvGet(env, 'jc_st')) || {}, cu = JSON.stringify(S), t = nowInfo_(), moi = []; let loi = null;
    for (const l of LS) {
      if (!C[l] || !C[l].id || chi && chi !== l) continue; const s = S[l] = S[l] || {};
      try { const r = await sync(env, l, C[l], s, ep); if (r) moi.push(...r.moi); }
      catch (e) {
        loi = loi || e; const x = s.err = Object.assign({ at: now() }, s.err, { m: clean(e && e.message, 200) });
        if (!ep && now() - x.at >= GIO && x.bao !== t.date && t.min >= 480) { x.bao = t.date; await notify(env, { kind: 'err', title: 'Không đọc được sheet Jobcard ' + LOAI[l].toLowerCase(), body: x.m, url: '/#jobcard', admin: true, staff: false }); }
      }
    }
    if (moi.length) S.moi = (S.moi || []).concat(moi).filter((x, i, a) => a.indexOf(x) === i).slice(-60);
    if (JSON.stringify(S) !== cu) await kvSet(env, 'jc_st', S);
    return { S, moi, loi };
  }

  /* ---------- tin báo: máy mới báo ngay, 09:00 nhắc lại mỗi ngày tới khi xong ---------- */
  const nhieu = (L, n) => L.slice(0, n).map(chu).join('\n') + (L.length > n ? '\nvà ' + (L.length - n) + ' máy nữa' : '');
  const url = L => '/#jobcard' + (L.length === 1 ? '=' + L[0].id : '');
  const canLam = env => all(env, "SELECT * FROM jc WHERE st='' ORDER BY loai DESC, dau, ma");
  async function bao(env, S) {
    const t = nowInfo_(); if (t.min < 480 || t.min >= 1320) return;
    const nhac = t.min >= 540 && S.nhac !== t.date, M = S.moi || []; if (!nhac && !M.length) return;
    if (nhac) S.nhac = t.date; delete S.moi; await kvSet(env, 'jc_st', S);   // ghi trước khi gửi: lỗi giữa chừng cũng không gửi 2 lần
    const P = await canLam(env), N = P.filter(v => M.indexOf(v.id) >= 0), L = nhac ? P : N; if (!L.length) return;
    const day = await rosterDay(env, t.date).catch(() => ({})), pg = (await kvGet(env, 'pg_cfg')) || {}, nv = (await staffNames(env)).filter(n => !pg[n]);
    const ca = inShiftNow(day, t.min).filter(n => nv.indexOf(n) >= 0), tin = (ns, X) => notify(env, { kind: 'jc', gom: nhac ? { k: 'dau', t: X.length + ' Jobcard' } : null, title: (nhac ? '' : 'Mới: ') + X.length + ' Jobcard cần xử lý', body: nhieu(X, 6), url: url(X), admin: false, staff: ns, force: true, lap: 'jc:' + t.date, moi: nhac ? 0 : 1 });
    const chung = L.filter(v => !v.nv); if (chung.length && ca.length) await tin(ca, chung);
    for (const n of [...new Set(L.map(v => v.nv).filter(Boolean))]) if (!day[n] || day[n].c === 'W') await tin([n], L.filter(v => v.nv === n));
    if (N.length) await toQL(env, { kind: 'jc', title: 'Mới: ' + N.length + ' Jobcard cần xử lý', body: nhieu(N, 8), url: url(N) });
  }
  /** Hết máy cần xử lý thì gỡ tin nhắc còn treo của nhân viên */
  async function donTin(env) {
    if (await one(env, "SELECT 1 x FROM jc WHERE st='' LIMIT 1")) return;
    const L = await all(env, "SELECT id FROM notifs WHERE at>? AND kind='jc' AND to_admin=0 AND title LIKE '%Jobcard cần xử lý'", now() - 3 * NGAY), I = JSON.stringify(L.map(x => x.id));
    if (L.length) await env.DB.batch([env.DB.prepare('DELETE FROM nstat WHERE nid IN (SELECT value FROM json_each(?))').bind(I), env.DB.prepare('DELETE FROM notifs WHERE id IN (SELECT value FROM json_each(?))').bind(I)]);
  }
  const chay = async env => { const r = await doc(env, false); await bao(env, r.S); };
  /** 15 phút/lần, ở lượt gọi riêng (binding TU) để khỏi dùng chung giới hạn truy vấn với các việc khác của cron */
  async function cron(env) {
    const t = nowInfo_(); if (t.min < 420 || t.min >= 1320 || t.min % 15 >= 5) return;
    const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) return chay(env);
    const r = await env.TU.fetch(new Request('https://trong/api/jc/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': k }, body: '{}' })); if (!r.ok) throw new Error('jc trong ' + r.status + ' ' + (await r.text()).slice(0, 150));
  }

  /* ---------- số cho trang Hôm nay, Cuối ca Kho, báo cáo cuối ngày ---------- */
  /** Cuối ca Kho: máy cần xử lý lúc này; null = chưa nối sheet */
  async function ds(env) {
    const C = await kvGet(env, 'jc_cfg'); if (!C || !LS.some(l => C[l] && C[l].id)) return null;
    const L = await canLam(env); return { n: L.length, ds: L.slice(0, 20).map(v => ({ id: v.id, chu: chu(v), loai: LOAI[v.loai], nv: v.nv })) };
  }
  /** n = cả siêu thị · ds = máy của tôi: quản lý giao cho tôi, hoặc tôi thuộc tổ Kho và máy chưa giao ai */
  async function mini(env, s) {
    const n = s.role === 'admin' ? '' : s.name, L = await canLam(env); if (!L.length || s.level < 2 && await isPg(env, n)) return null;
    const kho = !!n && ((((await kvGet(env, 'cca_cfg')) || {}).nguoi || {}).kho || []).indexOf(n) >= 0;
    return { n: L.length, ds: L.filter(v => v.nv ? v.nv === n : kho).slice(0, 6).map(v => ({ id: v.id, sp: v.sp, loai: v.loai })), m: L.filter(v => v.nv ? v.nv === n : kho).length };
  }
  async function bc(env) { const L = await canLam(env); return L.length ? 'Jobcard chưa xử lý: ' + L.length + ' (' + L.slice(0, 4).map(v => v.sp || v.ma).join(', ') + (L.length > 4 ? '…' : '') + ')' : ''; }

  return {
    _cron: cron, _mini: mini, _bc: bc, _ds: ds,

    'POST /api/jc/trong': async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); await chay(env); return { ok: 1 }; },
    'GET /api/jc': async (env, req) => {
      const P = await ctx(env, req), S = (await kvGet(env, 'jc_st')) || {}, C = (await kvGet(env, 'jc_cfg')) || {};
      return { me: P.me, ql: P.ql, now: now(), sheet: Object.fromEntries(LS.map(l => [l, { co: !!(C[l] && C[l].id), at: (S[l] || {}).at || 0, hd: (S[l] || {}).hd || '', err: P.ql && (S[l] || {}).err ? S[l].err.m : '' }])),
        ds: (await all(env, "SELECT * FROM jc WHERE st IN ('','hen') ORDER BY dau,ma")).map(gon), cu: (await all(env, "SELECT * FROM jc WHERE st='xong' AND at>=? ORDER BY at DESC LIMIT 30", now() - 30 * NGAY)).map(gon) };
    },
    'GET /api/jc/ct': async (env, req, u) => { const P = await ctx(env, req), v = await jcOf(env, u.searchParams.get('id')); return Object.assign(view(P, v), { hd: (((await kvGet(env, 'jc_st')) || {})[v.loai] || {}).hd || '' }); },
    'GET /api/jc/nv': async (env, req) => {
      await ctx(env, req, 2); const pg = (await kvGet(env, 'pg_cfg')) || {}, day = await rosterDay(env, nowInfo_().date).catch(() => ({}));
      return (await staffNames(env)).filter(n => !pg[n]).map(n => ({ n, off: !!day[n] && day[n].c !== 'W' }));
    },
    /** {id, a: tra|kho|huy (anh bắt buộc, kho thêm bill) | hen (ghi = lý do)} · quản lý: {a: 'gan', den} ('' = ai làm cũng được) · {a: 'lai', ghi} xoá lựa chọn trong sheet, làm lại */
    'POST /api/jc/act': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), v = await jcOf(env, b.id), a = String(b.a || '');
      if (quyen(P, v).indexOf(a) < 0) fail(400, v.st === 'xong' ? 'Jobcard này đã có người xử lý xong.' : 'Jobcard vừa được cập nhật, tải lại trang.');
      const ghi = async o => { const k = Object.keys(o), r = await env.DB.prepare('UPDATE jc SET ' + k.map(x => x + '=?').join(',') + ' WHERE id=? AND st=? AND at=?').bind(...k.map(x => o[x]), v.id, v.st, v.at).run(); if (!r.meta.changes) fail(409, 'Jobcard vừa được cập nhật, tải lại trang.'); return Object.assign(v, o); };
      const lyOf = m => { const s = clean(b.ghi, 200); if (s.length < 3) fail(400, m); return s; };
      if (a === 'gan') {
        const den = clean(b.den, 60); if (den === v.nv) fail(400, den ? 'Jobcard này đang giao cho ' + den + '.' : 'Jobcard này chưa giao riêng cho ai.');
        if (den && ((await staffNames(env)).indexOf(den) < 0 || await isPg(env, den))) fail(400, 'Chọn người phụ trách.');
        await ghi({ nv: den, ls: them(v.ls, den ? P.by + ' giao cho ' + den : P.by + ' bỏ giao riêng, ai làm cũng được') });
        if (den && den !== P.me) await notify(env, { kind: 'jc', title: 'Bạn phụ trách 1 Jobcard', body: chu(v), url: url([v]), admin: false, staff: [den], force: true });
        return view(P, v);
      }
      if (a === 'lai') {
        const ly = lyOf('Ghi vì sao làm lại.'), r = await ghiSheet(env, v, '', ''); if (r.da) fail(400, 'Trong sheet đang chọn "' + TEN[r.da] + '", khác với app. Xem lại sheet trước.');
        await ghi({ st: '', kq: '', by_: '', at: 0, anh: '[]', ls: them(v.ls, P.by + ' cho làm lại: ' + ly) }); return view(P, v);
      }
      let ids = [], bill = '', ly = '';
      if (a === 'hen') ly = lyOf('Ghi vì sao khách chưa nhận.');
      else {
        ids = [].concat(b.anh || []).map(String).filter((x, i, l) => /^[\w-]{10,80}$/.test(x) && l.indexOf(x) === i).slice(0, MAX_ANH); if (!ids.length) fail(400, 'Phải có 1 ảnh mới hoàn tất được.');
        if (a === 'kho') { bill = clean(b.bill, 40).toUpperCase().replace(/\s/g, ''); if (!/^[0-9A-Z-]{8,30}$/.test(bill)) fail(400, 'Nhập đúng mã bill giao nhận, VD: 01896NB26120001234.'); }
        if ((await one(env, 'SELECT COUNT(*) n FROM jc_anh WHERE by_=? AND id IN (' + ids.map(() => '?').join(',') + ')', P.by, ...ids)).n !== ids.length) fail(400, 'Ảnh chưa tải lên xong, thử lại.');
        if (await one(env, 'SELECT 1 x FROM jc WHERE id!=? AND anh!=\'[]\' AND EXISTS (SELECT 1 FROM json_each(jc.anh) WHERE value IN (SELECT value FROM json_each(?)))', v.id, JSON.stringify(ids))) fail(400, 'Ảnh này đã dùng cho Jobcard khác, chụp ảnh mới.');
      }
      const r = await ghiSheet(env, v, a, a === 'hen' ? ly : bill), t = now();
      if (r.da) { await ghi({ st: r.da === 'hen' ? 'hen' : 'xong', kq: r.da, at: t, ls: them(v.ls, 'Trong sheet đã chọn "' + TEN[r.da] + '" trước đó') }); await donTin(env); fail(409, 'Trong sheet đã có người chọn "' + TEN[r.da] + '" rồi, app giữ nguyên.'); }
      await ghi(a === 'hen' ? { st: 'hen', kq: a, by_: P.by, at: t, ghi: ly, ls: them(v.ls, P.by + ': khách chưa nhận, ' + ly) }
        : { st: 'xong', kq: a, by_: P.by, at: t, bill: bill || v.bill, anh: JSON.stringify(ids), ls: them(v.ls, P.by + ': ' + TEN[a].toLowerCase() + (bill ? ', bill ' + bill : '') + ', ' + ids.length + ' ảnh') });
      await donTin(env);
      return view(P, v);
    },
    /** Ảnh: thư mục Drive riêng tư "Jobcard / 2026-12" → {id} */
    'POST /api/jc/up': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.');
      const bin = atob(m[2]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn.');
      const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const G = new Ctx(env), t = nowInfo_(), k = t.date.slice(0, 7); let f = await kvGet(env, 'jc_fd');
      if (!f || f.k !== k) { f = { k, id: await google.findOrCreateFolder(G, await google.findOrCreateFolder(G, await google.rootFolder(G), 'Jobcard'), k) }; await kvSet(env, 'jc_fd', f); }
      const id = await google.upload(G, f.id, 'jobcard_' + t.stamp + '_' + crypto.randomUUID().slice(0, 6) + '.' + m[1].split('/')[1].replace('jpeg', 'jpg'), m[1], bytes, false);
      await env.DB.prepare('INSERT INTO jc_anh(id,by_,at) VALUES(?,?,?)').bind(id, P.by, now()).run();
      return { id };
    },
    'GET /api/jc/anh': async (env, req, u) => {
      await ctx(env, req); const v = await jcOf(env, u.searchParams.get('gd')), id = u.searchParams.get('id'); if (js(v.anh).indexOf(id) < 0) fail(404, 'Không có ảnh này.');
      const r = await google.gfetch(new Ctx(env), 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media');
      return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
    },
    /** Quản lý: đọc lại 2 sheet ngay */
    'POST /api/jc/doc': async (env, req) => { await ctx(env, req, 2); const r = await doc(env, true); if (r.loi) throw r.loi; await donTin(env); return { moi: r.moi.length }; },
    /** Quản lý: đổi link {loai, link}; đọc thử được mới lưu. Sheet thanh lý mỗi tháng 1 file mới */
    'POST /api/jc/cfg': async (env, req) => {
      await ctx(env, req, 2); const b = await body(req), loai = String(b.loai || ''), l = String(b.link || ''), m = /\/spreadsheets\/d\/([\w-]{20,})/.exec(l); if (!LOAI[loai] || !m) fail(400, 'Dán đúng link Google Sheet.');
      const c = { id: m[1], gid: +(/[#&?]gid=(\d+)/.exec(l) || [])[1] || 0 }; let D;
      try { D = await tai(env, loai, c); } catch (e) { fail(400, /Google (403|404)/.test(e.message) ? 'Tài khoản Google của app chưa xem được sheet này.' : e.message); }
      const C = (await kvGet(env, 'jc_cfg')) || {}, S = (await kvGet(env, 'jc_st')) || {}; C[loai] = c; delete S[loai]; await kvSet(env, 'jc_cfg', C); await kvSet(env, 'jc_st', S);
      const r = await doc(env, true, loai); if (r.loi) throw r.loi;
      return { n: D.n, minh: D.rows.length };
    }
  };
}
