// CV Vùng (31/12): mục đầu của VTB - CV QL. App tự đọc các Sheet, thư mục Vùng giao, lọc dòng của siêu thị mình, nhắc trước hạn; quản lý cập nhật trong app thì app ghi thẳng vào đúng ô trên Sheet, đưa ảnh vào đúng thư mục.
// Không bảng D1. kv: cvv_cfg {lk: [{id, n, u}], cum} · cvv bản đọc gần nhất {at, L: {id: {at, mt, err, T, V, R, F}}, D: {id file kèm: {mt, kq, n, L}}} · cvv_dong {khoá việc: {by, at}} · cvv_moi [khoá đã thấy] · cvv_nhac {khoá: ngày} · cvv_ls 100 lần ghi gần nhất.
// Link, tên người, SĐT ứng viên CHỈ nằm trong kv, KHÔNG ghi vào code (repo công khai).
import { Ctx, nowInfo_ } from './gas/core.js';
import * as google from './google.js';

const MA = '1896', NGAY = 864e5, GIO = 3600e3, SH = 'https://sheets.googleapis.com/v4/spreadsheets/', DR = 'https://www.googleapis.com/drive/v3/files', FD = 'application/vnd.google-apps.folder', GS = 'application/vnd.google-apps.spreadsheet';
const now = () => Date.now();
export const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const mot = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 300);
const chu = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\r/g, '').trim().slice(0, n || 3000);
const CUA = new RegExp('^0*' + MA + '(?!\\d)');
export const cot = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
const TINH = ['hue', 'da nang', 'quang nam', 'quang ngai', 'kon tum', 'gia lai', 'binh dinh'];

/* ================= ngày, hạn ================= */
/** Vùng hay ghi thiếu năm hoặc sai năm → lấy năm làm ngày đó gần hôm nay nhất. Trả mốc ms đầu ngày giờ VN */
export function ngayGan(d, m, t0) {
  d = +d; m = +m; if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12)) return 0;
  const y = new Date(t0 + 7 * GIO).getUTCFullYear(); let r = 0;
  for (const k of [y - 1, y, y + 1]) { const x = Date.UTC(k, m - 1, d); if (new Date(x).getUTCDate() !== d) continue; const v = x - 7 * GIO; if (!r || Math.abs(v - t0) < Math.abs(r - t0)) r = v; }
  return r;
}
/** Mọi mốc "10h ngày 31/12", "22h30 30/12" trong 1 câu → [{t, i}] (i = chỗ đứng trong câu đã bỏ dấu) */
export function mocOf(s, t0) {
  const f = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(), L = [], re = /(\d{1,2})\s*(?:h|g|:)\s*(\d{2})?\s*,?\s*(?:ngay)?\s*(\d{1,2})\s*[\/.]\s*(\d{1,2})/g; let m;
  while ((m = re.exec(f))) { const n = ngayGan(m[3], m[4], t0); if (n && +m[1] < 25) L.push({ t: n + m[1] * GIO + (+m[2] || 0) * 60e3, i: m.index }); }
  return L;
}
/** Ô chỉ ghi ngày ("30/12", "15/1-17/1", "2026-01-06", "18-27/12") → [ngày đầu, ngày cuối] ms */
export function khoang(s, t0) {
  const f = String(s || ''), iso = /^(\d{4})-(\d\d)-(\d\d)/.exec(f); if (iso) { const n = ngayGan(iso[3], iso[2], t0); return n ? [n, n] : null; }
  const a = /^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*\/\s*(\d{1,2})/.exec(f); if (a) { const x = ngayGan(a[1], a[3], t0), y = ngayGan(a[2], a[3], t0); return x && y ? [x, y] : null; }
  const L = [...f.matchAll(/(\d{1,2})\s*\/\s*(\d{1,2})/g)].map(m => ngayGan(m[1], m[2], t0)).filter(Boolean); return L.length ? [L[0], L[L.length - 1]] : null;
}

/* ================= tìm dòng của mình ================= */
const laDau = c => /^(mst|ma (st|sieu thi|shop|kho( (st|sieu thi))?)|kho( (xuat|nhan( hang)?|hien tai( jobcard)?))?|cum sieu thi|ten kho|sieu thi)$/.test(fold(c));
/** V = các dòng chữ của 1 trang → [{r, h, c, phu?}] số dòng tính từ 0; h = dòng tiêu đề, c = cột mã siêu thị; phu = dòng con (bảng 15 vị trí treo phướn) */
export function timDong(V) {
  const R = [];
  V.forEach((r, i) => {
    for (let c = 0; c < Math.min((r || []).length, 12); c++) {
      if (!CUA.test(String(r[c] == null ? '' : r[c]).trim())) continue;
      let h = i - 1; while (h >= 0 && (!mot((V[h] || [])[c]) || /^\d/.test(mot(V[h][c])))) h--; if (h < 0 || !laDau(V[h][c])) continue;   // chữ gần nhất phía trên phải là tên cột mã siêu thị
      const x = { r: i, h, c }; R.push(x);
      if ((V[h] || []).some(t => fold(t) === 'uu tien')) for (let k = i + 1; k < V.length && k < i + 20; k++) { const q = V[k] || []; if (mot(q[c]) || !q.some(t => mot(t))) break; R.push({ r: k, h, c, phu: i }); }
      break;
    }
  });
  return R;
}
/** Cột của Vùng tự điền hoặc để nhận ra siêu thị: không cho sửa trong app */
const KHOA = /^(stt|tinh.*|vung|quan.*|mst|ma (st|sieu thi|kho).*|(cum )?sieu thi|ten (st|sieu thi|kho).*|kenh|boss|cum|user( ql.*)?|(ho )?ten ql.*|qlst phu trach|dt|mo hinh|ngay khai truong|duoc dat bo sung|ghi chu (dieu kien|theo file data)|size|loai event|ngay event|target.*|base.*|muc tieu.*|dthu.*|hieu qua|xep hang|ket qua.*|tong|chi phi( in posm)?|ict|mln.*|len bai qc|min \d+|pns note|uu tien|link (hinh anh|up hinh|cap nhat hinh anh|fanpage)|.* dm quy \d.*|so lan chay|tien khoan.*|chi phi khoan.*|truyen thong (phuon|online)|nhan dien hoanh trang.*|nv pg hieu.*)$/;
/** Ô Vùng bắt siêu thị điền: còn trống thì nhắc */
const canDien = (h, o) => /^user cap nhat/.test(h) || /^user (nhan khoan|nhan) 1$/.test(h) || /^\d{1,2} \d{1,2}( \d{4})?$/.test(h) || !!(o && o.length) && !/^(nguoi phong van|huong treo|xin phep|nhan dien)/.test(h);

/** Bảng "CÔNG VIỆC / HẠN XỬ LÝ" (Hành chính hằng ngày) → [{k, ngay, loai, ten, ct, kem: {t, u}, tinh, lead, han, tt, gc}]. U = link trong ô, cùng cỡ V */
export function docViec(V, U) {
  const i = V.slice(0, 8).findIndex(r => (r || []).some(c => /^han xu ly/.test(fold(c))) && r.some(c => fold(c) === 'cong viec')); if (i < 0) return null;
  const H = V[i].map(fold), at = re => H.findIndex(h => re.test(h)), c = { ngay: at(/^ngay/), loai: at(/^phan loai/), ten: at(/^cong viec$/), ct: at(/^chi tiet/), kem: at(/^file|dinh kem/), tinh: at(/^tinh/), lead: at(/^lead/), han: at(/^han xu ly/), tt: at(/^trang thai/), gc: at(/^ghi chu/) }, L = [];
  V.slice(i + 1).forEach((r, j) => {
    const g = (k, n) => c[k] < 0 ? '' : chu((r || [])[c[k]], n), ten = mot(g('ten')); if (!ten) return;
    const u = c.kem < 0 ? '' : ((U || [])[i + 1 + j] || [])[c.kem] || (/^https?:\S+$/.exec(g('kem')) || [''])[0];
    L.push({ k: fold(g('ngay') + ' ' + ten).slice(0, 140), ngay: g('ngay', 20), loai: g('loai', 40), ten, ct: g('ct', 2500), kem: g('kem') || u ? { t: mot(g('kem'), 120), u } : null, tinh: g('tinh', 80), lead: g('lead', 60), han: g('han', 60), tt: g('tt', 30), gc: g('gc', 200) });
  });
  return L;
}
const hopTinh = t => { const f = fold(t); return !f || /tat ca|toan vung|da nang/.test(f); };
/** Lịch chạy theo cụm (Roadshow, Xe phát thanh) → [{nd, cum, lan: [ms]}] chỉ Đà Nẵng */
export function docCum(V, t0) {
  const i = V.slice(0, 8).findIndex(r => (r || []).some(c => /^cum/.test(fold(c))) && r.some(c => /lan 1$/.test(fold(c)))); if (i < 0) return null;
  const H = V[i].map(fold), ci = H.findIndex(h => /^cum/.test(h)), ti = H.indexOf('tinh'), ni = H.findIndex(h => /^noi dung/.test(h)), lan = H.map((h, j) => /lan \d+$/.test(h) ? j : -1).filter(j => j >= 0), L = []; let tinh = '', nd = '';
  V.slice(i + 1).forEach(r => { r = r || []; if (mot(r[ti])) tinh = fold(r[ti]); if (ni >= 0 && mot(r[ni])) nd = mot(r[ni], 60); const cum = mot(r[ci], 60).replace(/^cụm\s+/i, ''); if (!cum || tinh !== 'da nang') return; const D = lan.map(j => (khoang(r[j], t0) || [])[0]).filter(Boolean).sort((a, b) => a - b); if (D.length) L.push({ nd, cum, lan: [...new Set(D)] }); });
  return L;
}

/* ================= CSV của file Excel đính kèm ================= */
export function csv(s) {
  const R = []; let r = [], v = '', q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"') q = true; else if (c === ',') { r.push(v); v = ''; } else if (c === '\n') { r.push(v.replace(/\r$/, '')); R.push(r); r = []; v = ''; } else v += c; }
  if (v || r.length) { r.push(v); R.push(r); } return R;
}

/* ================= danh sách việc ================= */
const daXong = tt => /^(xong|hoan tat|hoan thanh|da xong)$/.test(fold(tt));
/** Từ bản đọc + việc đã đóng → [{k, l, loai: 'o'|'v'|'f'|'c', t, s, han, st: 'can'|'xong'|'khong', …}] */
export function viecOf(C, cfg, G, t0) {
  const R = [];
  cfg.lk.forEach(lk => {
    const x = (C.L || {})[lk.id]; if (!x) return;
    const dong = (T, l, v) => T.forEach(t => {   // dòng của mình trong 1 trang
      const D = t.R.filter(r => !r.phu), all = D.flatMap(r => r.o.flatMap(o => mocOf(o.h, t0).map(m => m.t))), dau = all.length ? Math.min(...all) : 0, cuoi = all.length ? Math.max(...all) : 0;
      D.forEach(r => {
        const thieu = r.o.filter(o => o.s && o.can && !o.v); if (!thieu.length) return;
        const chon = r.o.map(o => fold(o.v)).filter(Boolean), hanO = o => { const m = mocOf(o.h, t0); if (m.length > 1) { const f = fold(o.h); const c = m.find((_, i) => { const doan = f.split(/(?= nop )/)[i] || ''; return chon.some(y => y.length > 3 && doan.indexOf(y) >= 0); }); return (c || m[0]).t; } return m.length ? m[0].t : /^user/.test(fold(o.h)) ? cuoi : dau; };
        const H = thieu.map(hanO).filter(Boolean), ev = r.o.find(o => fold(o.h) === 'ngay event');
        R.push({ k: 'o:' + l + ':' + t.gid + ':' + fold(ev ? ev.v : t.ten) + (cuoi ? ':' + Math.floor(cuoi / NGAY) : ''), l, loai: 'o', gid: t.gid, r: r.r, t: t.ten + (ev ? ' ' + ev.v : ''), s: 'Còn ' + thieu.length + ' ô: ' + thieu.map(o => mot(o.h, 60)).join(' · '), han: H.length ? Math.min(...H) : 0, st: 'can', v });
      });
    });
    if (x.T) dong(x.T, lk.id);
    (x.V || []).forEach(v => {
      const kem = v.fid ? (C.D || {})[v.fid] : null, h = mocOf(v.han, t0)[0], k = 'v:' + lk.id + ':' + v.k, dien = kem && kem.T ? kem.T.flatMap(t => t.R).flatMap(r => r.o).filter(o => o.s && o.v && !/ghi chu/.test(fold(o.h))).length : 0;
      const kq = kem && kem.kq, ngoai = kq !== 'co' && !hopTinh(v.tinh), st = kq === 'khong' && !kem.dau || ngoai ? 'khong' : daXong(v.tt) || dien ? 'xong' : 'can';   // có mã trong file thì vẫn là việc của mình dù Vùng ghi tỉnh khác
      R.push({ k, l: lk.id, loai: 'v', t: v.ten, s: [v.loai, v.lead].filter(Boolean).join(' · '), han: h ? h.t : 0, st, vk: v.k, ly: kq === 'khong' ? kem.dau ? 'Chưa thấy ' + MA + ', file còn trang chưa rà' : 'Không có ' + MA : ngoai ? 'Chỉ ' + v.tinh : dien ? 'Đã điền ' + dien + ' ô' : daXong(v.tt) ? 'Vùng ghi Xong' : kq === 'co' ? 'Có ' + MA + ': ' + kem.n + ' dòng' : v.kem ? 'Chưa rà được file kèm' : '' });
    });
    if (x.F && x.F.minh) x.F.ds.forEach(f => R.push({ k: 'f:' + lk.id + ':' + f.id, l: lk.id, loai: 'f', fid: f.id, t: f.n, s: x.F.n, han: 0, st: f.so ? 'xong' : 'can', ly: f.so ? f.so + ' file' : '' }));
    (x.R || []).forEach(t => t.ds.forEach(c => {
      if (!cfg.cum || fold(c.cum) !== fold(cfg.cum)) return; const nay = Math.floor((t0 + 7 * GIO) / NGAY) * NGAY - 7 * GIO, d = c.lan.find(m => m >= nay); if (!d) return;
      R.push({ k: 'c:' + lk.id + ':' + fold(t.ten) + ':' + d, l: lk.id, loai: 'c', t: t.ten + ' ' + (c.nd ? c.nd + ' ' : '') + 'cụm ' + c.cum, s: 'Lần ' + (c.lan.indexOf(d) + 1) + '/' + c.lan.length, han: d + 17 * GIO, st: d - nay <= NGAY ? 'can' : 'xa' });
    }));
  });
  R.forEach(v => { if (G[v.k] && v.st === 'can') { v.st = 'xong'; v.dg = G[v.k]; v.ly = 'Đã đóng'; } });
  return R.sort((a, b) => (a.han || 9e15) - (b.han || 9e15));
}

export function cvvRoutes(H) {
  const { session, body, kvGet, kvSet, fail, toQL, ADMIN_SHOW, nvs, toi } = H;
  const cfgOf = async env => Object.assign({ lk: [], cum: '' }, (await kvGet(env, 'cvv_cfg')) || {}), layC = async env => Object.assign({ at: 0, L: {}, D: {} }, (await kvGet(env, 'cvv')) || {});
  const idS = u => (/\/spreadsheets\/d\/([\w-]{20,})/.exec(u || '') || [])[1] || '', idF = u => (/\/folders\/([\w-]{20,})/.exec(u || '') || [])[1] || '';
  const gj = async (G, u, o) => (await google.gfetch(G, u, o)).json(), ten = t => "'" + t.replace(/'/g, "''") + "'";
  const loi = e => /Google (401|403|404)/.test(e.message) ? 'Tài khoản Google của app chưa mở được link này' : /Google 400/.test(e.message) ? 'Link này app chưa đọc được' : mot(e.message, 160);
  const tenNg = s => s.role === 'admin' ? ADMIN_SHOW : s.name;

  /* ---------- đọc ---------- */
  /** Chi tiết các dòng của mình: chữ, công thức, ô chọn, ô bị khoá với tài khoản của app */
  async function chiTiet(G, id, t, D) {
    const rs = [...new Set(D.flatMap(d => [d.h, d.r]))].sort((a, b) => a - b), q = rs.map(r => 'ranges=' + encodeURIComponent(ten(t.title) + '!A' + (r + 1) + ':AC' + (r + 1))).join('&');
    const j = await gj(G, SH + id + '?' + q + '&fields=' + encodeURIComponent('sheets(protectedRanges(range,requestingUserCanEdit,warningOnly),data(startRow,rowData(values(formattedValue,userEnteredValue,hyperlink,dataValidation(condition(type,values(userEnteredValue)))))))')), s = (j.sheets || [])[0] || {}, O = {};
    (s.data || []).forEach(d => { O[d.startRow || 0] = (((d.rowData || [])[0] || {}).values) || []; });
    const kh = (s.protectedRanges || []).filter(p => !p.requestingUserCanEdit && !p.warningOnly).map(p => p.range || {}), biKhoa = (r, c) => kh.some(p => r >= (p.startRowIndex || 0) && r < (p.endRowIndex == null ? 1e9 : p.endRowIndex) && c >= (p.startColumnIndex || 0) && c < (p.endColumnIndex == null ? 1e9 : p.endColumnIndex));
    return D.map(d => {
      const hd = O[d.h] || [], v = O[d.r] || [], o = [];
      for (let c = 0; c < Math.max(hd.length, v.length); c++) {
        const h = mot((hd[c] || {}).formattedValue, 160), x = v[c] || {}, f = fold(h); if (!h) continue;
        const dk = (x.dataValidation || {}).condition || {}, l = dk.type === 'ONE_OF_LIST' ? (dk.values || []).map(y => String(y.userEnteredValue)) : null, s = !(x.userEnteredValue || {}).formulaValue && !biKhoa(d.r, c) && c !== d.c && !KHOA.test(f) && !/ko nhap|khong nhap/.test(f);
        const y = { c, h, v: chu(x.formattedValue, 600) }; if (/^https:/.test(x.hyperlink || '')) y.u = x.hyperlink; if (l) y.l = l; if (s) { y.s = 1; if (canDien(f, l)) y.can = 1; } if (y.v || y.s) o.push(y);
      }
      return Object.assign({ r: d.r, h: d.h, c: d.c, o }, d.phu != null ? { phu: d.phu } : null);
    });
  }
  /** 1 Google Sheet → {T: trang có dòng của mình, V: việc hành chính, R: lịch theo cụm} */
  async function docSheet(G, id) {
    const j = await gj(G, SH + id + '?fields=sheets.properties(sheetId,title,hidden,gridProperties(rowCount))'); let P = (j.sheets || []).map(x => x.properties).filter(p => !p.hidden && (p.gridProperties || {}).rowCount < 4000);
    if (P.filter(p => TINH.indexOf(fold(p.title)) >= 0).length > 1) P = P.filter(p => TINH.indexOf(fold(p.title)) < 0 || fold(p.title) === 'da nang');
    P = P.slice(0, 10); const o = { T: [] }; if (!P.length) return o;
    const v = ((await gj(G, SH + id + '/values:batchGet?' + P.map(p => 'ranges=' + encodeURIComponent(ten(p.title) + '!A1:P3000')).join('&'))).valueRanges || []).map(x => x.values || []);
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (docViec(v[i])) { const k = await gj(G, SH + id + '?ranges=' + encodeURIComponent(ten(p.title) + '!A1:P400') + '&fields=' + encodeURIComponent('sheets(data(rowData(values(hyperlink,chipRuns(chip(richLinkProperties(uri)))))))')); o.V = docViec(v[i], ((((k.sheets || [])[0] || {}).data || [])[0] || {}).rowData ? k.sheets[0].data[0].rowData.map(r => (r.values || []).map(y => y.hyperlink || (y.chipRuns || []).map(q => ((q.chip || {}).richLinkProperties || {}).uri).find(Boolean) || '')) : []).slice(-80); o.V.forEach(x => { if (x.kem) x.fid = idS(x.kem.u) || (/\/file\/d\/([\w-]{20,})/.exec(x.kem.u) || [])[1] || ''; }); continue; }
      const c = docCum(v[i], now()); if (c) { if (c.length) (o.R = o.R || []).push({ ten: mot(p.title, 60), ds: c }); continue; }
      const D = timDong(v[i]).slice(0, 40); if (D.length) o.T.push({ gid: p.sheetId, ten: mot(p.title, 80), title: p.title, R: await chiTiet(G, id, p, D), uv: (v[i][D[0].h] || []).some(h => /ung vien/.test(fold(h))) ? 1 : 0 });
    }
    return o;
  }
  /** Hỏi từng thư mục 1: hỏi gộp nhiều thư mục bằng "or" thì Google trả thiếu file (30/12: Standee có ảnh mà đếm 0) */
  const lietKe = async (G, ids) => { const R = []; for (let i = 0; i < ids.length; i += 5) R.push(...await Promise.all(ids.slice(i, i + 5).map(async id => (await gj(G, DR + '?pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true&fields=' + encodeURIComponent('files(id,name,mimeType,parents,webViewLink,modifiedTime,createdTime)') + '&q=' + encodeURIComponent("trashed=false and '" + id + "' in parents"))).files || []))); return R.flat(); };
  /** File trong các thư mục, gom theo ngày: thư mục con tên "31/12" thì lấy ngày đó, còn lại lấy ngày gửi. ng = ảnh theo ngày (mới trước), k = file khác */
  async function theoNgay(G, ids) {
    const A = await lietKe(G, ids), T = A.filter(x => x.mimeType === FD).sort((a, b) => b.name.localeCompare(a.name, 'vi', { numeric: true })).slice(0, 40), B = await lietKe(G, T.map(x => x.id)), N = {}, k = [];
    const td = {}; T.forEach(x => { const m = /^\s*(\d{1,2})[\/.\-](\d{1,2})(?!\d)/.exec(x.name), t = m && ngayGan(m[1], m[2], now()); if (t) td[x.id] = new Date(t + 7 * GIO).toISOString().slice(0, 10); });
    A.concat(B).filter(x => x.mimeType !== FD).forEach(x => { if (!/^image\//.test(x.mimeType)) return k.push({ id: x.id, n: mot(x.name, 80), u: x.webViewLink }); const d = td[(x.parents || [])[0]] || new Date(Date.parse(x.createdTime) + 7 * GIO).toISOString().slice(0, 10); (N[d] = N[d] || []).push([x.id, mot(x.name, 80)]); });
    const ng = Object.keys(N).sort().reverse().map(d => ({ d, a: N[d].sort((x, y) => x[1].localeCompare(y[1], 'vi', { numeric: true })) }));
    return { so: ng.reduce((s, x) => s + x.a.length, k.length), ng, k };
  }
  /** Thư mục: mỗi mục con có mấy file (đếm thêm 2 tầng trong) */
  async function docFolder(G, id, m) {
    const A = (await lietKe(G, [id])).sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true })), con = A.filter(x => x.mimeType === FD).slice(0, 14), B = await lietKe(G, con.map(x => x.id)), chau = B.filter(x => x.mimeType === FD).slice(0, 14), E = await lietKe(G, chau.map(x => x.id));
    const cua = f => (f.parents || [])[0];
    return { goi: 1 + con.length + chau.length, F: { n: mot(m.name, 120), minh: m.name.indexOf(MA) >= 0 ? 1 : 0, ds: con.map(x => { const b = B.filter(f => cua(f) === x.id), n = b.filter(f => f.mimeType === FD), e = n.flatMap(k => E.filter(f => cua(f) === k.id && f.mimeType !== FD)); return { id: x.id, n: mot(x.name, 120), u: x.webViewLink, so: b.length - n.length + e.length, ngay: n.some(k => /^\d{1,2}[\/.\-]\d{1,2}/.test(k.name)) ? 1 : 0, f: b.filter(f => f.mimeType !== FD).concat(e).slice(0, 12).map(f => ({ n: mot(f.name, 80), u: f.webViewLink })) }; }), f: A.filter(x => x.mimeType !== FD).slice(0, 30).map(f => ({ n: mot(f.name, 80), u: f.webViewLink })) } };
  }
  const meta = (G, id) => gj(G, DR + '/' + id + '?supportsAllDrives=true&fields=name,mimeType,modifiedTime,capabilities(canEdit,canAddChildren)');
  /** Đọc link nào có thay đổi. ep = khoá link phải đọc lại. Mỗi lượt có mức gọi Google tối đa nên trả con = số link để lượt sau */
  async function doc(env, ep) {
    const cfg = await cfgOf(env), C = await layC(env), G = new Ctx(env), t0 = now(); let goi = 0, con = 0;
    const L = cfg.lk.slice().sort((a, b) => ((C.L[a.id] || {}).xem || 0) - ((C.L[b.id] || {}).xem || 0));
    Object.keys(C.L).forEach(k => { if (!cfg.lk.some(l => l.id === k)) delete C.L[k]; });
    for (const l of L) {
      const x = C.L[l.id] || {}, s = idS(l.u), f = idF(l.u); if (goi > (f ? 16 : 26)) { con++; continue; }
      try {
        const m = await meta(G, s || f); goi++; x.sua = (m.capabilities || {})[s ? 'canEdit' : 'canAddChildren'] ? 1 : 0; x.ten = mot(m.name, 120); x.xem = t0;
        if (f || ep === l.id || x.mt !== m.modifiedTime || x.v !== 3) { const r = f ? await docFolder(G, f, m) : await docSheet(G, s); goi += f ? r.goi : 3 + (r.T || []).length; delete r.goi; ['T', 'V', 'R', 'F'].forEach(k => delete x[k]); Object.assign(x, r, { mt: m.modifiedTime, at: t0, v: 3 }); }
        delete x.err;
      } catch (e) { x.err = loi(e); x.xem = t0; goi += 2; }
      C.L[l.id] = x;
    }
    const fids = [...new Set(Object.values(C.L).flatMap(x => (x.V || []).filter(v => v.fid).map(v => v.fid)))]; Object.keys(C.D).forEach(k => { if (fids.indexOf(k) < 0) delete C.D[k]; });
    for (const id of fids) {
      const x = C.D[id] || {}, xong = Object.values(C.L).flatMap(y => y.V || []).filter(v => v.fid === id).every(v => daXong(v.tt)); if (x.xem && (xong || t0 - x.xem < 10 * 60e3 && ep !== id)) continue; if (goi > 30) { con++; continue; }
      try {
        const m = await meta(G, id); goi++; x.xem = t0; x.ten = mot(m.name, 120); x.sua = (m.capabilities || {}).canEdit ? 1 : 0;
        if (x.mt !== m.modifiedTime || ep === id) {
          delete x.T; delete x.L;
          if (m.mimeType === GS) { const r = await docSheet(G, id); goi += 2 + r.T.length; x.T = r.T; x.n = r.T.reduce((a, t) => a + t.R.length, 0); }
          else {   // file Excel để nguyên trên Drive: rà từng trang (danh sách trang lấy ở htmlview)
            const U = 'https://docs.google.com/spreadsheets/d/' + id; let P = []; try { goi++; P = [...(await (await google.gfetch(G, U + '/htmlview')).text()).matchAll(/items\.push\(\{name: "((?:[^"\\]|\\.)*)"[^}]*?gid=(\d+)/g)].map(q => ({ ten: q[1], gid: q[2] })); } catch (e) {}
            x.dau = P.length ? P.length > 6 ? 1 : 0 : 1; if (!P.length) P = [{ ten: '', gid: '' }]; x.n = 0; x.L = [];
            for (const q of P.slice(0, 6)) {
              const r = await google.gfetch(G, U + '/export?format=csv' + (q.gid ? '&gid=' + q.gid : '')); goi++; const s = await r.text(); if (s.length > 4e6 || /^\s*<!doctype/i.test(s)) throw new Error('File kèm quá lớn, mở link để xem');
              const V = csv(s); let D = timDong(V); if (!D.length) D = V.map((w, k) => k && w.some(c => new RegExp('^0*' + MA + '(\\s*-|$)').test(String(c).trim())) ? { r: k, h: 0 } : null).filter(Boolean);
              x.n += D.length; D.slice(0, 30 - x.L.length).forEach(d => x.L.push((V[d.h] || []).map((h, c) => [mot(h, 60), mot(V[d.r][c], 200)]).filter(y => y[0] && y[1])));
            }
          }
          x.kq = x.n ? 'co' : 'khong'; x.mt = m.modifiedTime;
        }
        delete x.err;
      } catch (e) { x.err = loi(e); x.xem = t0; x.kq = x.kq || 'loi'; goi++; }
      C.D[id] = x;
    }
    C.at = t0; C.con = con; await kvSet(env, 'cvv', C); return { C, cfg };
  }

  /* ---------- báo, nhắc ---------- */
  const gio = t => { const s = new Date(t + 7 * GIO).toISOString(); return s.slice(11, 16) + ' ' + s.slice(8, 10) + '/' + s.slice(5, 7); };
  async function bao(env, C, cfg) {
    const t = nowInfo_(), t0 = now(), [G, S, N0] = await Promise.all([kvGet(env, 'cvv_dong'), kvGet(env, 'cvv_moi'), kvGet(env, 'cvv_nhac')]), L = viecOf(C, cfg, G || {}, t0), can = L.filter(v => v.st === 'can'), N = N0 || {};
    const thay = {}; (S || []).forEach(k => { thay[k] = 1; }); const khoa = L.map(v => v.k), loiDoc = Object.values(C.L).some(x => x.err) || C.con;
    const moi = S ? can.filter(v => v.loai !== 'f' && v.loai !== 'c' && !thay[v.k]) : [];
    const cu = (S || []).filter(k => khoa.indexOf(k) < 0); if (!S || khoa.some(k => !thay[k])) await kvSet(env, 'cvv_moi', khoa.concat(cu).slice(0, 600));
    if (moi.length) await toQL(env, { kind: 'vtb', title: moi.length === 1 ? 'Vùng giao việc mới: ' + mot(moi[0].t, 90) : 'Vùng giao ' + moi.length + ' việc mới', body: moi.slice(0, 6).map(v => (moi.length > 1 ? '- ' + mot(v.t, 90) + '. ' : '') + (v.han ? 'Hạn ' + gio(v.han) : 'Không ghi hạn')).join('\n'), url: '/#vtb=cv' });
    const NH = { mai: [], gan: [], tre: [] }, hetNgay = Date.parse(t.date + 'T00:00:00Z') - 7 * GIO + NGAY;
    can.filter(v => v.han).forEach(v => { const c = v.han - t0, m = c <= 0 ? (c > -2 * NGAY ? 'tre' : '') : c <= 3 * GIO ? 'gan' : t.min >= 1200 && v.han >= hetNgay && v.han < hetNgay + NGAY ? 'mai' : ''; if (m && !N[m + v.k]) { NH[m].push(v); N[m + v.k] = t0; } });
    const TD = { mai: ['Hạn ngày mai: ', ' việc Vùng hạn ngày mai'], gan: ['Sắp tới hạn: ', ' việc Vùng sắp tới hạn'], tre: ['Quá hạn: ', ' việc Vùng quá hạn'] }; let doi = 0;
    for (const m of ['tre', 'gan', 'mai']) { const l = NH[m]; if (!l.length) continue; doi = 1; await toQL(env, { kind: 'vtb', title: l.length === 1 ? TD[m][0] + mot(l[0].t, 90) : l.length + TD[m][1], body: l.slice(0, 6).map(v => (l.length > 1 ? '- ' + mot(v.t, 80) + ', ' : '') + 'hạn ' + gio(v.han) + (v.loai === 'o' ? '. ' + mot(v.s, 160) : '')).join('\n'), url: '/#vtb=cv' }, m === 'gan'); }
    if (doi) { Object.keys(N).forEach(k => { if (t0 - N[k] > 40 * NGAY) delete N[k]; }); await kvSet(env, 'cvv_nhac', N); }
    return loiDoc;
  }
  const chay = async (env, cuoi) => { const r = await doc(env); if (!r.C.con || cuoi) await bao(env, r.C, r.cfg); return { con: r.C.con }; };   // đọc xong hết mới báo, khỏi báo nhầm việc chưa rà file
  async function cron(env) {   // 15 phút/lần, lượt gọi riêng (binding TU) để khỏi dùng chung giới hạn với việc khác của cron
    const t = nowInfo_(); if (t.min < 420 || t.min >= 1320 || t.min % 15 < 5 || t.min % 15 >= 10 || !(await cfgOf(env)).lk.length) return;
    const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) return chay(env, true);
    for (let i = 0; i < 5; i++) { const r = await env.TU.fetch(new Request('https://trong/api/vtb/cv/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': k }, body: JSON.stringify({ cuoi: i === 4 }) })); if (!r.ok) throw new Error('cvv trong ' + r.status + ' ' + (await r.text()).slice(0, 150)); if (!(await r.json()).con) break; }
  }
  async function xem(env, s) {
    const [cfg, C, G, LS, tt, bct] = await Promise.all([cfgOf(env), layC(env), kvGet(env, 'cvv_dong'), kvGet(env, 'cvv_ls'), H.tt ? H.tt(env) : null, H.bct ? H.bct(env) : null]);
    return { tt, bct, at: C.at, con: C.con || 0, cum: cfg.cum, lk: cfg.lk, viec: viecOf(C, cfg, G || {}, now()), L: C.L, D: C.D, ls: (LS || []).slice(0, 15), ma: s ? (await toi(env, s, await nvs(env))).ma : '' };
  }

  /* ---------- ghi ---------- */
  /** Nơi chứa 1 trang: link chính hoặc file kèm của việc hành chính */
  function noi(C, cfg, l) { const k = cfg.lk.find(x => x.id === l); if (k) return { id: idS(k.u), x: C.L[l] }; if (C.D[l]) return { id: l, x: C.D[l] }; fail(404, 'Không thấy bảng này nữa, bấm Đọc lại.'); }
  const sach = v => { v = chu(v, 600); if (/^[=+@]/.test(v)) fail(400, 'Không nhập công thức.'); return v; };
  const guiO = v => /^0\d+$/.test(v) || /^-/.test(v) ? "'" + v : v;   // giữ số 0 đầu, dấu gạch không thành công thức
  async function luuLs(env, d) { await kvSet(env, 'cvv_ls', d.concat((await kvGet(env, 'cvv_ls')) || []).slice(0, 100)); }
  const loiGhi = e => { if (/Google (403|400)/.test(e.message)) fail(409, 'Vùng đang khoá ô này hoặc chưa mở quyền sửa cho tài khoản Google của app. Bấm Mở sheet để điền.'); throw e; };

  return {
    _cron: cron, _doc: doc, _bao: bao,
    /** Số đỏ ở ô Menu: việc quá hạn hoặc tới hạn trong 24 giờ */
    _dem: async env => { const [cfg, C, G] = await Promise.all([cfgOf(env), layC(env), kvGet(env, 'cvv_dong')]), t0 = now(); return viecOf(C, cfg, G || {}, t0).filter(v => v.st === 'can' && v.loai !== 'c' && v.han && v.han - t0 < NGAY).length; },
    'GET /api/vtb/cv': async (env, req) => xem(env, await session(env, req, 2)),
    'POST /api/vtb/cv/trong': async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); return chay(env, (await body(req)).cuoi); },
    'POST /api/vtb/cv/doc': async (env, req) => { const s = await session(env, req, 2), b = await body(req); const r = await doc(env, String(b.l || '')); if (!r.C.con) await bao(env, r.C, r.cfg); return xem(env, s); },
    /** Ghi các ô của 1 dòng: {l, gid, r, o: [{c, cu, v}]}. Đọc lại dòng thật trước khi ghi: lệch dòng, đổi cột hoặc người khác vừa sửa thì dừng */
    'POST /api/vtb/cv/ghi': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), cfg = await cfgOf(env), C = await layC(env), N = noi(C, cfg, String(b.l)), t = ((N.x || {}).T || []).find(x => x.gid === +b.gid), d = t && t.R.find(x => x.r === +b.r); if (!d) fail(404, 'Không thấy dòng này nữa, bấm Đọc lại.');
      const O = (b.o || []).map(x => ({ c: +x.c, cu: chu(x.cu, 600), v: sach(x.v) })).filter(x => x.v !== x.cu); if (!O.length) fail(400, 'Chưa sửa ô nào.');
      const G = new Ctx(env), T = [{ r: d.r, h: d.h, c: d.c, phu: d.phu }]; if (d.phu != null) T.push({ r: d.phu, h: d.h, c: d.c }); const that = await chiTiet(G, N.id, t, T).catch(loiGhi), m = that[0], goc = that[that.length - 1].o.find(o => o.c === d.c);
      if (!goc || !CUA.test(goc.v)) { await doc(env, String(b.l)); fail(409, 'Vùng vừa chèn hoặc xoá dòng. App đã đọc lại, anh mở lại rồi lưu giúp.'); }
      O.forEach(x => {
        const a = m.o.find(o => o.c === x.c), k = d.o.find(o => o.c === x.c); if (!a || !k || !a.s || fold(a.h) !== fold(k.h)) fail(409, 'Cột "' + mot((k || {}).h, 60) + '" Vùng vừa đổi hoặc khoá, bấm Đọc lại.');
        if (a.v !== x.cu && a.v !== x.v) fail(409, 'Ô "' + mot(a.h, 60) + '" vừa có người sửa thành "' + (a.v || 'trống') + '". Bấm Đọc lại rồi sửa tiếp.');
        if (a.l && x.v && a.l.indexOf(x.v) < 0) fail(400, 'Ô "' + mot(a.h, 60) + '" chỉ nhận: ' + a.l.join(', ')); x.h = a.h;
      });
      const uc = m.o.find(o => /^user cap nhat/.test(fold(o.h)) && o.s && !o.v);   // cột user chịu trách nhiệm còn trống: điền mã người đang bấm
      if (uc && !O.some(x => x.c === uc.c)) { const me = (await toi(env, s, await nvs(env))).ma; if (me) O.push({ c: uc.c, cu: '', v: me, h: uc.h }); }
      await gj(G, SH + N.id + '/values:batchUpdate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data: O.map(x => ({ range: ten(t.title) + '!' + cot(x.c) + (d.r + 1), values: [[guiO(x.v)]] })) }) }).catch(loiGhi);
      const sau = (await chiTiet(G, N.id, t, [T[0]]))[0]; Object.assign(d, sau); await kvSet(env, 'cvv', C); await luuLs(env, O.map(x => ({ at: now(), by: tenNg(s), t: t.ten, h: mot(x.h, 60), cu: x.cu.slice(0, 60), v: x.v.slice(0, 60) })));
      return xem(env, s);
    },
    /** Ảnh đang có, theo ngày: ?f=<thư mục con> hoặc ?l&gid&r&c = ô có link thư mục (thư mục chung cả vùng: chỉ lấy phần có mã siêu thị mình) */
    'GET /api/vtb/cv/muc': async (env, req, url) => {
      await session(env, req, 2); const q = url.searchParams, G = new Ctx(env), C = await layC(env);
      if (q.get('f')) { if (!Object.values(C.L).some(x => x.F && x.F.ds.some(y => y.id === q.get('f')))) fail(404, 'Không thấy thư mục này nữa, bấm Đọc lại.'); const r = await theoNgay(G, [q.get('f')]), d = q.get('d'); if (d) { r.ng = r.ng.filter(x => x.d === d); r.k = []; r.so = r.ng.reduce((s, x) => s + x.a.length, 0); } return r; }   // d = chỉ 1 ngày
      const N = noi(C, await cfgOf(env), q.get('l')), tb = ((N.x || {}).T || []).find(x => x.gid === +q.get('gid')), d = tb && tb.R.find(x => x.r === +q.get('r')), o = d && d.o.find(x => x.c === +q.get('c')), fd = idF((o || {}).u); if (!fd) fail(404, 'Ô này không có thư mục ảnh.');
      const K = (await lietKe(G, [fd])).filter(x => x.mimeType === FD && x.name.indexOf(MA) >= 0).slice(0, 20); return theoNgay(G, K.map(x => x.id));
    },
    /** Đưa 1 ảnh lên: ?f=<thư mục con của thư mục mình>[&d=ngày → thư mục con dd/MM] hoặc ?l&gid&r&c = ô có link thư mục */
    'POST /api/vtb/cv/anh': async (env, req, url) => {
      const s = await session(env, req, 2), q = url.searchParams, b = await body(req), m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.');
      const bin = atob(m[2]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn.'); const by = Uint8Array.from(bin, c => c.charCodeAt(0));
      const G = new Ctx(env), cfg = await cfgOf(env), C = await layC(env), t = nowInfo_(), nd = /^\d{4}-\d\d-\d\d$/.test(q.get('d') || '') ? q.get('d') : '', d0 = nd || t.date, dm = d0.slice(8, 10) + '.' + d0.slice(5, 7); let fd = '', w = '';
      if (q.get('f')) { const F = Object.values(C.L).map(x => x.F).find(F => F && F.minh && F.ds.some(y => y.id === q.get('f'))), y = F && F.ds.find(z => z.id === q.get('f')); if (!y) fail(404, 'Không thấy thư mục này nữa, bấm Đọc lại.'); fd = y.id; w = y.n; if (y.ngay || nd) fd = await google.findOrCreateFolder(G, fd, d0.slice(8, 10) + '/' + d0.slice(5, 7)).catch(loiGhi); }
      else {
        const N = noi(C, cfg, q.get('l')), tb = ((N.x || {}).T || []).find(x => x.gid === +q.get('gid')), d = tb && tb.R.find(x => x.r === +q.get('r')), o = d && d.o.find(x => x.c === +q.get('c')); fd = idF((o || {}).u); if (!fd) fail(404, 'Ô này không có thư mục ảnh.'); w = tb.ten;
        const K = (await lietKe(G, [fd]).catch(loiGhi)).filter(x => x.mimeType === FD && x.name.indexOf(MA) >= 0), k = K.find(x => x.name.indexOf(dm) === 0) || (K.length === 1 ? K[0] : null); if (k) fd = k.id;
      }
      const id = await google.upload(G, fd, MA + '_' + dm + '_' + t.stamp + '_' + crypto.randomUUID().slice(0, 4) + '.' + m[1].split('/')[1].replace('jpeg', 'jpg'), m[1], by, false).catch(loiGhi);
      await luuLs(env, [{ at: now(), by: tenNg(s), t: w, h: 'Ảnh', cu: '', v: 'Đã gửi 1 ảnh' }]); return { id };
    },
    /** Thêm ứng viên vào dòng trống đầu tiên của bảng phỏng vấn */
    'POST /api/vtb/cv/uv': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), cfg = await cfgOf(env), C = await layC(env), N = noi(C, cfg, String(b.l)), t = ((N.x || {}).T || []).find(x => x.uv); if (!t) fail(404, 'Không thấy bảng ứng viên.');
      const n = mot(b.ten, 80), sdt = String(b.sdt || '').replace(/\D/g, ''), u = mot(b.u, 400); if (!n || !/^0\d{9}$/.test(sdt)) fail(400, 'Nhập tên và số điện thoại 10 số.'); if (u && !/^https:\/\//.test(u)) fail(400, 'Link hồ sơ phải bắt đầu bằng https://'); sach(n);
      const G = new Ctx(env), V = ((await gj(G, SH + N.id + '/values/' + encodeURIComponent(ten(t.title) + '!A1:P3000')).catch(loiGhi)).values) || [], h = V.slice(0, 8).findIndex(r => r.some(c => /ung vien/.test(fold(c))) && r.some(laDau)); if (h < 0) fail(409, 'Vùng đổi cột bảng ứng viên, bấm Mở sheet để điền.');
      const K = V[h].map(fold), c = { ten: K.findIndex(x => /ung vien/.test(x)), sdt: K.findIndex(x => /dien thoai|sdt/.test(x)), u: K.findIndex(x => /^link ho so/.test(x)), ma: K.findIndex(laDau) }; if (c.sdt < 0) fail(409, 'Vùng đổi cột bảng ứng viên, bấm Mở sheet để điền.');
      const so = x => String(x || '').replace(/\D/g, '').replace(/^0+/, ''); if (V.some((r, i) => i > h && so(r[c.sdt]) === so(sdt))) fail(409, 'Số này đã có trong bảng ứng viên.');
      let r = V.length; while (r > h + 1 && ![c.ten, c.sdt, c.ma].some(k => mot(V[r - 1][k]))) r--;   // ngay sau dòng cuối cùng có người
      await gj(G, SH + N.id + '/values:batchUpdate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data: [[c.ten, n], [c.sdt, "'" + sdt], [c.u, u], [c.ma, MA]].filter(x => x[0] >= 0 && x[1]).map(x => ({ range: ten(t.title) + '!' + cot(x[0]) + (r + 1), values: [[x[1]]] })) }) }).catch(loiGhi);
      await luuLs(env, [{ at: now(), by: tenNg(s), t: t.ten, h: 'Ứng viên', cu: '', v: n }]); await doc(env, String(b.l)); return xem(env, s);
    },
    'POST /api/vtb/cv/dong': async (env, req) => { const s = await session(env, req, 2), b = await body(req), G = (await kvGet(env, 'cvv_dong')) || {}, k = String(b.k || '').slice(0, 260); if (!k) fail(400, 'Thiếu việc.'); if (b.mo) delete G[k]; else G[k] = { by: tenNg(s), at: now() }; Object.keys(G).forEach(x => { if (now() - G[x].at > 90 * NGAY) delete G[x]; }); await kvSet(env, 'cvv_dong', G); return xem(env, s); },
    /** Lưu danh sách link, cụm */
    'POST /api/vtb/cv/cfg': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), cfg = await cfgOf(env); if (b.cum !== undefined) cfg.cum = mot(b.cum, 60);
      if (Array.isArray(b.lk)) { const L = b.lk.map(x => ({ id: /^[a-z0-9]{2,12}$/.test(x.id || '') ? x.id : 'l' + crypto.randomUUID().slice(0, 6), n: mot(x.n, 40), u: String(x.u || '').trim().slice(0, 400) })); if (L.length > 14) fail(400, 'Tối đa 14 link.'); L.forEach(x => { if (!x.n) fail(400, 'Đặt tên cho link.'); if (!idS(x.u) && !idF(x.u)) fail(400, x.n + ': dán đúng link Google Sheet hoặc thư mục Drive.'); }); const C = await layC(env); let doi = 0; L.forEach(x => { const a = cfg.lk.find(y => y.id === x.id); if (a && a.u !== x.u) { delete C.L[x.id]; doi = 1; } }); if (doi) await kvSet(env, 'cvv', C); cfg.lk = L; }
      await kvSet(env, 'cvv_cfg', cfg); return xem(env, s);
    }
  };
}
