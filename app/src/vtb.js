// VTB - CV QL (24/12, app 4.60.0): việc của Quản lý, Trưởng ca (cấp 2) với vùng: nhờ DM (Google Form điền sẵn), mẫu báo cáo nội bộ, tra cứu, theo dõi DM trả lời.
// Không bảng D1. kv: vtb {src, goc, mau, viec, dm, ten, lk, dmoi (đầu mối liên hệ), sdt} mẫu đang dùng · vtb_cu bản trước (để trả lại) · vtb_kt lần kiểm tra Sheet, Form gần nhất · vtb_kq đơn của siêu thị mình trong bảng kết quả · vtb_dong {id: {k: 'xong' | 'huy', by, at}} đơn quản lý tự đóng (4.98.2, chỉ trong app, bảng của vùng không đổi).
// Mẫu, link, tên + mã người của vùng CHỈ nằm trong kv, KHÔNG ghi vào code (repo công khai). App không tự gửi form: chỉ mở form đã điền sẵn, người bấm Gửi.
import { Ctx, nowInfo_ } from './gas/core.js';
import * as google from './google.js';

const MA_ST = '1896', GIO = 3600e3, NGAY = 864e5;
const now = () => Date.now();
export const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const txt = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\r/g, '').split('\n').map(x => x.trimEnd()).join('\n').trim().slice(0, n || 3000);
const mot = (s, n) => txt(s, n).replace(/\s+/g, ' ');
const giong = (a, b) => fold(a) === fold(b);
const clone = o => JSON.parse(JSON.stringify(o));

/* ================= đọc Sheet mẫu báo cáo ================= */
/** Tab có cột "NGƯỜI NHẬN BÁO CÁO" → {khoá: {ten, nn, qd, td, nc, vd}}; dòng phụ (không STT, không tiêu đề) nhập vào quy định của dòng trên */
export function docMau(V) {
  const i = (V || []).slice(0, 12).findIndex(r => (r || []).some(c => /nguoi nhan/.test(fold(c))) && r.some(c => /tieu de/.test(fold(c)))); if (i < 0) return null;
  const H = V[i].map(fold), at = re => H.findIndex(h => re.test(h)), c = { nn: at(/nguoi nhan/), qd: at(/quy dinh/), td: at(/tieu de/), nc: at(/noi dung/), vd: at(/vi du/) };
  const st = Math.max(0, at(/^stt/)), g = (r, k) => c[k] < 0 ? '' : txt(r[c[k]]), o = {}; let cuoi = null;
  V.slice(i + 1).forEach(r => {
    r = r || []; const ten = mot(r[st + 1], 120); if (!ten) return;
    if (cuoi && !mot(r[st]) && !g(r, 'td') && !g(r, 'vd') && !g(r, 'nn')) { cuoi.qd = txt(cuoi.qd + '\n' + ten + (g(r, 'qd') ? ': ' + g(r, 'qd') : '')); return; }
    cuoi = o[fold(ten)] = { ten, nn: g(r, 'nn'), qd: g(r, 'qd'), td: g(r, 'td'), nc: g(r, 'nc'), vd: g(r, 'vd') };
  });
  return Object.keys(o).length ? o : null;
}
/** Tab đầu mối DM (cột Nhóm + Chi tiết) → [{ten, nhom: [[tên nhóm, [việc]]]}] */
export function docDm(V) {
  const i = (V || []).slice(0, 12).findIndex(r => (r || []).some(c => fold(c) === 'nhom') && r.some(c => fold(c) === 'chi tiet')); if (i < 0) return null;
  const H = V[i].map(fold), at = s => H.findIndex(h => h === s), k = { st: Math.max(0, at('stt')), dm: at('dm'), n: at('nhom'), ct: at('chi tiet'), ng: H.findIndex(h => /phu trach/.test(h)) }, L = [];
  V.slice(i + 1).forEach(r => {
    r = r || []; const ct = mot(r[k.ct], 200), n = mot(r[k.n], 160); if (!ct) return;
    if (!L.length || mot(r[k.st])) L.push({ ten: '', nhom: [] });
    const d = L[L.length - 1]; if (k.dm >= 0 && mot(r[k.dm])) d.ten = mot(r[k.dm], 80);
    if (!d.nhom.length || n) d.nhom.push([(n || 'Việc khác').replace(/:$/, ''), []]);
    d.nhom[d.nhom.length - 1][1].push(ct + (k.ng >= 0 && mot(r[k.ng]) ? ' - ' + mot(r[k.ng], 60) : ''));
  });
  return L.length ? L : null;
}
/** Sheet đầu mối liên hệ (cột Liên hệ, Nhóm công việc, Việc phụ trách, Bảng 1…) → {tu: ngày áp dụng, nguoi: [{ten, tinh, nhom}], chung: nhóm việc theo tỉnh, bang: [{ten, tinh}]}. nhom = [[tên nhóm, [việc]]] */
export function docDmoi(V) {
  const i = (V || []).slice(0, 12).findIndex(r => (r || []).some(c => fold(c) === 'lien he') && r.some(c => /^viec phu trach/.test(fold(c)))); if (i < 0) return null;
  const H = V[i].map(fold), c = { a: H.indexOf('lien he'), n: H.findIndex(h => /^nhom/.test(h)), v: H.findIndex(h => /^viec phu trach/.test(h)) }, o = { tu: '', nguoi: [], chung: [], bang: [] };
  const d = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(V.slice(0, i).flat().join(' ')); if (d) o.tu = d[3] + '-' + d[2].padStart(2, '0') + '-' + d[1].padStart(2, '0');
  const cb = H.map((h, j) => /^bang \d/.test(h) ? j : -1).filter(j => j >= 0); cb.forEach(j => o.bang.push({ ten: mot(V[i][j], 40), tinh: [] }));
  const ng = t => { let p = o.nguoi.find(x => giong(x.ten, t)); if (!p) o.nguoi.push(p = { ten: t, tinh: [], nhom: [] }); return p; };
  let phan = '', ai = '';
  V.slice(i + 1).forEach(r => {
    r = r || []; const a = mot(r[c.a], 120), n = c.n < 0 ? '' : mot(r[c.n], 80), v = txt(r[c.v], 2000);
    if (a && !n && !v) { const f = fold(a); phan = /tinh/.test(f) && /push/.test(f) ? 'tinh' : /viec chung/.test(f) ? 'chung' : 'nguoi'; ai = ''; }
    if (phan === 'tinh') cb.forEach((j, k) => { const t = mot(r[j], 40); if (t) o.bang[k].tinh.push(t); });
    if (!v) return; if (a) ai = a; if (!ai) return;
    if (phan === 'tinh') { ng(ai).tinh.push(...mot(v).replace(/•/g, '').split(/\s+-\s+|,/).map(x => x.trim()).filter(Boolean)); return; }
    const L = v.split(/[•\n]/).map(x => mot(x, 300)).filter(Boolean); (phan === 'chung' ? o.chung : ng(ai).nhom).push([n || 'Việc khác', L]);
  });
  return o.nguoi.length ? o : null;
}
/** Người nhận: danh sách kế toán theo tỉnh thì chỉ giữ dòng Đà Nẵng */
export function gonNn(s) {
  const L = txt(s).split('\n').map(x => x.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean), dn = L.some(x => /^-/.test(x) && /da nang/.test(fold(x)));
  return (dn ? L.filter(x => !/^-/.test(x) || /da nang/.test(fold(x))) : L).join('\n');
}
const dongQd = s => txt(s).split('\n').map(x => x.replace(/^[\s\-+=>]+/, '').trim()).filter(Boolean);
/** Ô nhập đoán theo tên câu hỏi */
function oOf(nhan, vd, k) {
  const f = fold(nhan), l = mot(nhan, 80).replace(/[:?]+$/, '').trim(), o = { k, l };
  if (/^(st|sieu thi|ma sieu thi.*|sieu thi hien tai)$/.test(f)) return Object.assign(o, { l: /ma/.test(f) ? l : 'Siêu thị', me: /^ma/.test(f) ? 'ms' : 'st' });
  if (/^(ten ql|user ql|nguoi gui)/.test(f)) return Object.assign(o, { l: 'Người gửi', me: 'toi' });
  if (/^(user|nhan vien)/.test(f)) return Object.assign(o, { nv: 1, ph: 'Mã - họ tên' });
  if (/ho tro/.test(f) && /^(ns|nhan su)/.test(f)) return Object.assign(o, { l: 'Người hỗ trợ', t: 'nguoi' });
  if (/ngay/.test(f) && !/bao nhieu|may ngay/.test(f)) return Object.assign(o, { t: 'ngay' });
  if (/^ly do|noi dung/.test(f)) return Object.assign(o, { t: 'area', ph: mot(vd, 70) && 'VD: ' + mot(vd, 70) });
  return Object.assign(o, vd ? { ph: 'VD: ' + mot(vd, 70) } : {});
}
/** Dựng ô nhập + nội dung từ cột Tiêu đề, Ví dụ (không có ví dụ thì theo Nội dung cần có) */
export function sinh(r) {
  const F = [], them = f => { const c = F.find(x => x.l === f.l && x.t === f.t); if (c) return c.k; F.push(f); return f.k; };
  let n = 0, L = (r.vd || '').split('\n'); const key = () => 'a' + (++n);
  let td = mot(r.td, 200);
  const coSt = /\[?\s*(mst|mã siêu thị)\s*-\s*tên (siêu thị|st)( trên erp)?\s*\]?/i, coNv = /(msnv|user)\s*[_\-&]?\s*(họ\s*(và\s*)?tên|tên)?/i;
  if (coSt.test(td)) td = td.replace(coSt, '{' + them(oOf('ST', '', key())) + '}');
  if (coNv.test(td)) td = td.replace(coNv, '{' + them(/ql|trưởng ca/i.test((r.ad || '') + ' ' + (/tên ql/i.test(r.vd) ? 'ql' : '')) ? oOf('Tên QL', '', key()) : oOf('User (mã - họ tên)', '', key())) + '}');
  if (!L.some(x => x.trim())) L = ['Em chào anh,'].concat(txt(r.nc).split('\n').map(x => x.trim()).filter(Boolean).map((x, i) => (i + 1) + '/ ' + x.replace(/^[\-+\d./ ]+/, '').replace(/([^:])$/, /:/.test(x) ? '$1' : '$1:') + ' …'), ['Em cám ơn anh.']);
  const dau = L.findIndex(x => x.trim());
  if (dau >= 0 && (/^\s*tiêu đề\s*:/i.test(L[dau]) || L[dau].length > 12 && !/^(em )?chào/i.test(L[dau].trim()) && L[dau].replace(/[^a-zà-ỹ]/g, '').length < L[dau].replace(/[^A-ZÀ-Ỹ]/g, '').length)) L.splice(0, dau + 1);
  const nd = L.map(x => {
    const m = /^(\s*(?:\d+\s*[/.)]|[-+•])\s*)([^:]{2,60}?)\s*:\s*(\S.*)$/.exec(x) || /^(\s*)((?:ngày|mã|số|lý do)[^:]{0,50}?)\s*:\s*(\S.*)$/i.exec(x); if (!m) return x;
    const f = fold(m[2]), d = m[1] + m[2] + ': ';
    if (/ket qua (st|sieu thi)/.test(f)) return d + 'Dự kiến {' + them({ k: 'dk', l: 'Dự kiến, % target vùng', me: 'dk', n: 1 }) + '}% target vùng + {' + them({ k: 'nh', l: 'Ngành hàng đạt', me: 'nh' }) + '} NH';
    if (/theo rule/.test(f)) { const k = them({ k: 'top', l: 'Siêu thị có trong top 35% không?', t: 'chon', o: ['Có', 'Không'] }); them({ k: 'lyT', l: 'Lý do cụ thể', t: 'area', khi: { k: 'top', v: 'Không' } }); return d + '{' + k + '}\nLý do: {lyT}'; }
    return d + '{' + them(oOf(m[2], m[3] === '…' ? '' : m[3], key())) + '}';
  }).join('\n').trim();
  return { td, nd, f: F };
}
const nhomOf = s => { const f = fold(s); return /thoi viec|nghi viec/.test(f) ? 1 : /chuyen|xuong/.test(f) ? 2 : /chi phi|hop dong|quy|thanh toan/.test(f) ? 3 : 0; };
const tenDep = s => { const t = mot(s, 80); return t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t; };

/* ================= đọc Google Form ================= */
/** Trang form công khai → {url, e (mã câu chọn loại việc), viec: {khoá: {o, qd, qs: [{e, l, t, o, r}]}}, lk: [[nhãn, link]]} */
export function docForm(html, url) {
  const m = /FB_PUBLIC_LOAD_DATA_ = ([\s\S]*?);\s*<\/script>/.exec(html || ''); if (!m) return null;
  let d; try { d = JSON.parse(m[1]); } catch { return null; }
  const I = (d[1] || [])[1] || [], chon = I.find(x => x[4] && x[4][0] && (x[4][0][1] || []).some(o => o[2] > 0)); if (!chon) return null;
  const viec = {}, T = { 1: 'area', 2: 'chon', 3: 'chon', 4: 'nhieu', 9: 'ngay' };
  chon[4][0][1].forEach(o => {
    const i = I.findIndex(x => x[0] === o[2] && x[3] === 8); if (i < 0 || !o[0]) return; const qs = [];
    for (let j = i + 1; j < I.length && I[j][3] !== 8; j++) { const q = I[j][4] && I[j][4][0]; if (q) qs.push(Object.assign({ e: q[0], l: mot(I[j][1], 160), t: T[I[j][3]] || '', r: q[2] ? 1 : 0 }, (q[1] || []).length ? { o: q[1].map(x => x[0]).filter(Boolean) } : {})); }
    viec[fold(o[0])] = { o: o[0], qd: txt(I[i][2], 1000), qs };
  });
  const lk = []; let nh = '';
  txt((d[1] || [])[0], 6000).split('\n').forEach(x => { const u = /https?:\/\/\S+/.exec(x), t = mot((u ? x.slice(0, u.index) : x).replace(/^[\s=>()+]+/, '').replace(/[:\s]+$/, ''), 120); if (t) nh = t; if (u) lk.push([nh, u[0]]); });
  return { url: String(url || '').replace(/[?#].*$/, ''), e: chon[4][0][0], viec, lk };
}
/** Câu hỏi của form → ô nhập trong app */
export function oForm(q) {
  const f = fold(q.l), o = { k: 'e' + q.e, e: q.e, q: q.l, l: q.l.length > 60 ? q.l.replace(/\s*\(.*$/, '') : q.l };
  if (q.t) o.t = q.t; if (q.o) o.o = q.o; if (!q.r) o.o_ = 1;
  if (q.t === 'nhieu' && q.o.every(x => /^ca \d$/i.test(x))) { o.t = 'ca'; delete o.o; }
  if (!q.t && /^ma sieu thi/.test(f)) o.me = 'ms'; else if (!q.t && /^ho va ten/.test(f)) o.me = 'ten'; else if (!q.t && /^user( ql yeu cau| can ho tro| nguoi tao|$)/.test(f)) o.me = 'ma'; else if (!q.t && /^user/.test(f)) o.nv = 1;
  if (q.t === 'ngay' && /tao|can thuc hien/.test(f)) o.me = 'nay';
  return o;
}

const dauMoiMo = o => new Date(now() + 7 * GIO).toISOString().slice(0, 10) >= (o.tu || '');

/* ================= so sánh, áp dụng ================= */
const TEN = { nn: 'Người nhận', qd: 'Quy định', td: 'Tiêu đề', vd: 'Nội dung mẫu', nc: 'Nội dung cần có' };
/** So bản mới đọc với bản đang dùng → [{id, ten, loai: doi|moi|bo, dong: [[tên mục, cũ, mới]], lam(D)}]. Phần nào chưa có mốc thì lấy luôn làm mốc (đã khớp lúc nạp). */
export function soSanh(D, S, F) {
  const R = [], G = D.goc = D.goc || {};
  if (S && S.mau) {
    if (!G.mau) G.mau = S.mau;
    Object.keys(S.mau).forEach(k => {
      const a = G.mau[k], b = S.mau[k];
      if (!a) { R.push({ id: 'm:' + k, ten: tenDep(b.ten), loai: 'moi', dong: [['Mẫu mới', '', 'App tự dựng ô nhập từ ví dụ trong sheet, xem lại câu chữ trước khi dùng']], lam: d => { d.mau.push(Object.assign({ id: 'x' + now().toString(36) + d.mau.length, gk: k, g: nhomOf(b.ten), n: tenDep(b.ten), s: '', nn: gonNn(b.nn), qd: dongQd(b.qd) }, sinh(b))); d.goc.mau[k] = b; } }); return; }
      const doi = Object.keys(TEN).filter(x => !giong(a[x], b[x])); if (!doi.length) return;
      R.push({ id: 'm:' + k, ten: (D.mau.find(m => m.gk === k) || {}).n || tenDep(b.ten), loai: 'doi', dong: doi.map(x => [TEN[x] + (x === 'nc' && doi.indexOf('vd') < 0 && b.vd ? ' (app không tự sửa mẫu, xem rồi sửa tay nếu cần)' : ''), a[x], b[x]]), lam: d => {
        const m = d.mau.find(x => x.gk === k); d.goc.mau[k] = b; if (!m) return;
        if (doi.indexOf('nn') >= 0) m.nn = gonNn(b.nn); if (doi.indexOf('qd') >= 0) m.qd = dongQd(b.qd);
        if (doi.indexOf('td') >= 0 || doi.indexOf('vd') >= 0 || doi.indexOf('nc') >= 0 && !b.vd) Object.assign(m, sinh(b));
      } });
    });
    Object.keys(G.mau).filter(k => !S.mau[k]).forEach(k => R.push({ id: 'm:' + k, ten: (D.mau.find(m => m.gk === k) || {}).n || tenDep(G.mau[k].ten), loai: 'bo', dong: [['Không còn trong sheet', 'Bỏ mẫu này khỏi app', '']], lam: d => { d.mau = d.mau.filter(m => m.gk !== k); delete d.goc.mau[k]; } }));
  }
  if (S && S.dmoi) {
    const p = o => [o.tu && 'Áp dụng từ ' + o.tu.split('-').reverse().join('/')].concat(o.nguoi.flatMap(x => [x.tinh.length && x.ten + ', tỉnh: ' + x.tinh.join(', ')].concat(x.nhom.flatMap(n => n[1].map(v => x.ten + ', ' + n[0] + ': ' + v)))), o.chung.flatMap(n => n[1].map(v => 'Theo tỉnh, ' + n[0] + ': ' + v)), o.bang.map(b => b.ten + ': ' + b.tinh.join(', '))).filter(Boolean);
    const a = G.dmoi ? p(G.dmoi) : [], b = p(S.dmoi), fa = a.map(fold), fb = b.map(fold), bo = a.filter((x, i) => fb.indexOf(fa[i]) < 0), th = b.filter((x, i) => fa.indexOf(fb[i]) < 0);
    if (bo.length || th.length) R.push({ id: 'dmoi', ten: 'Đầu mối liên hệ', loai: G.dmoi ? 'doi' : 'moi', dong: [[(th.length ? 'Thêm ' + th.length : '') + (th.length && bo.length ? ', ' : '') + (bo.length ? 'bỏ ' + bo.length : '') + ' dòng', bo.join('\n'), th.join('\n')]], lam: d => { d.goc.dmoi = S.dmoi; d.dmoi = clone(S.dmoi); } });
  }
  if (S && S.dm && !(D.dmoi && dauMoiMo(D.dmoi))) {   // đầu mối mới đã áp dụng thì bỏ qua bảng DM cũ trong sheet mẫu
    if (!G.dm) G.dm = S.dm;
    const p = L => L.flatMap((d, i) => ['DM ' + (i + 1) + (d.ten ? ' ' + d.ten : '')].concat(d.nhom.flatMap(n => n[1].map(v => n[0] + ': ' + v)))), a = p(G.dm), b = p(S.dm), fa = a.map(fold), fb = b.map(fold);
    const bo = a.filter((x, i) => fb.indexOf(fa[i]) < 0), th = b.filter((x, i) => fa.indexOf(fb[i]) < 0);
    if (bo.length || th.length) R.push({ id: 'dm', ten: 'DM phụ trách việc', loai: 'doi', dong: [[(th.length ? 'Thêm ' + th.length : '') + (th.length && bo.length ? ', ' : '') + (bo.length ? 'bỏ ' + bo.length : '') + ' dòng', bo.join('\n'), th.join('\n')]], lam: d => { d.goc.dm = S.dm; d.dm = clone(S.dm); S.dm.forEach((x, i) => { if (x.ten) d.ten[i] = x.ten; }); } });
  }
  if (F) {
    if (!G.form) G.form = { url: F.url, e: F.e, viec: F.viec };
    if (G.form.url !== F.url || G.form.e !== F.e) R.push({ id: 'form', ten: 'Form nhờ DM', loai: 'doi', dong: [['Link form', G.form.url, F.url]], bat: 1, lam: d => { d.goc.form.url = F.url; d.goc.form.e = F.e; } });
    Object.keys(F.viec).forEach(k => {
      const a = G.form.viec[k], b = F.viec[k];
      if (!a) { R.push({ id: 'v:' + k, ten: mot(b.o), loai: 'moi', dong: [['Loại việc mới', '', b.qs.map(q => q.l).join('\n')]], lam: d => { d.viec.push({ id: 'y' + now().toString(36) + d.viec.length, gk: k, i: 'clip', c: 'ink', t: mot(b.o, 24), n: mot(b.o, 60), qd: dongQd(b.qd), f: b.qs.map(oForm) }); d.goc.form.viec[k] = b; } }); return; }
      const cu = q => a.qs.find(x => x.e === q.e) || a.qs.find(x => giong(x.l, q.l) && !b.qs.some(y => y.e === x.e)), dong = [], ma = b.qs.some(q => { const c = cu(q); return c && c.e !== q.e; });
      if (!giong(a.qd, b.qd)) dong.push(['Lưu ý', a.qd, b.qd]);
      b.qs.forEach(q => { const c = cu(q); if (!c) return dong.push(['Câu hỏi mới', '', q.l]); if (!giong(c.l, q.l)) dong.push(['Đổi câu hỏi', c.l, q.l]); if (!giong((c.o || []).join('|'), (q.o || []).join('|')) || c.t !== q.t) dong.push(['Lựa chọn của "' + q.l + '"', (c.o || []).join(', '), (q.o || []).join(', ') || 'Đổi kiểu trả lời']); if (c.r !== q.r) dong.push([q.l, c.r ? 'Bắt buộc' : 'Không bắt buộc', q.r ? 'Bắt buộc' : 'Không bắt buộc']); });
      a.qs.filter(c => !b.qs.some(q => cu(q) === c)).forEach(c => dong.push(['Bỏ câu hỏi', c.l, '']));
      if (a.o !== b.o && !dong.length || ma && !dong.length) dong.push(['Mã câu hỏi trên form', '', 'Đổi theo form mới']);
      if (!dong.length) return;
      R.push({ id: 'v:' + k, ten: (D.viec.find(v => v.gk === k) || {}).n || mot(b.o), loai: 'doi', dong, bat: ma ? 1 : 0, lam: d => {
        const v = d.viec.find(x => x.gk === k); d.goc.form.viec[k] = b; if (!v) return;
        if (!giong(a.qd, b.qd)) v.qd = dongQd(b.qd);
        const co = {}; v.f.forEach(f => { co[f.e] = f; });
        const moi = b.qs.map(q => { const c = cu(q), f = c && co[c.e], g = oForm(q); if (!f) return [g, 99]; const x = Object.assign({}, f, { e: q.e, q: q.l }); if (!giong(c.l, q.l)) x.l = g.l; if (c.t !== q.t || !giong((c.o || []).join('|'), (q.o || []).join('|'))) { x.t = g.t; x.o = g.o; } if (q.r) delete x.o_; else x.o_ = 1; return [JSON.parse(JSON.stringify(x)), v.f.indexOf(f)]; });
        v.f = moi.sort((x, y) => x[1] - y[1]).map(x => x[0]);
      } });
    });
    Object.keys(G.form.viec).filter(k => !F.viec[k]).forEach(k => R.push({ id: 'v:' + k, ten: (D.viec.find(v => v.gk === k) || {}).n || G.form.viec[k].o, loai: 'bo', dong: [['Không còn trên form', 'Bỏ việc này khỏi app', '']], lam: d => { d.viec = d.viec.filter(v => v.gk !== k); delete d.goc.form.viec[k]; } }));
    if (!G.lk) G.lk = F.lk;
    const A = G.lk, B = F.lk;
    B.forEach((x, i) => { const c = A.find(y => giong(y[0], x[0])); if (c && c[1] === x[1]) return; R.push({ id: 'l:' + fold(x[0]), ten: 'Link ' + tenDep(x[0]), loai: c ? 'doi' : 'moi', dong: [['Link', c ? c[1] : '', x[1]]], lam: d => {
      if (c) { d.lk.forEach(y => { if (y.u === c[1]) y.u = x[1]; }); d.goc.lk.forEach(y => { if (giong(y[0], x[0])) y[1] = x[1]; }); } else { d.lk.push({ n: tenDep(x[0]), u: x[1], g: /^https:\/\/docs\.google\.com\/spreadsheets/.test(x[1]) && i > 1 ? 1 : 0 }); d.goc.lk.push(x); } } }); });
    A.filter(y => !B.some(x => giong(y[0], x[0]))).forEach(y => R.push({ id: 'l:' + fold(y[0]), ten: 'Link ' + tenDep(y[0]), loai: 'bo', dong: [['Không còn trên form', y[1], '']], lam: d => { d.lk = d.lk.filter(x => x.u !== y[1] || x.k); d.goc.lk = d.goc.lk.filter(x => !giong(x[0], y[0])); } }));
  }
  return R;
}

/* ================= bảng kết quả DM xử lý ================= */
const msOf = v => typeof v === 'number' ? Math.round((v - 25569) * 86400) * 1000 - 7 * GIO : 0;
const ngayS = (v, h) => /ngay/.test(h) && typeof v === 'number' && v > 40000 && v < 80000 ? (d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4))(new Date(Math.round((v - 25569) * 864e5)).toISOString()) : mot(v, 400);
/** 1 tab của bảng → đơn của siêu thị mình. ma = {mã NV: tên}. st: cho (chưa ai trả lời) · dang (Đang xử lý) · tl (đã trả lời, chưa Hoàn tất) · tu (Từ chối) · xong */
export function docKq(tab, V, ma) {
  const i = (V || []).slice(0, 6).findIndex(r => (r || []).some(c => fold(c) === 'trang thai')); if (i < 0) return [];
  const H = V[i].map(fold), at = re => H.findIndex(h => re.test(h)), ph = at(/^phan hoi/), tt = H.indexOf('trang thai'), xl = at(/^dm xu ly/), dd = at(/^dm duyet/), lo = at(/^loai cong viec/), het = Math.min(...[ph, tt, xl, dd].filter(x => x >= 0));
  const cUser = H.map((h, j) => j < het && /^user/.test(h) && !/dong y cho/.test(h) ? j : -1).filter(j => j >= 0), cSt = H.map((h, j) => j < het && /^ma (sieu thi|kho)/.test(h) ? j : -1).filter(j => j >= 0), xuat = at(/^ma kho xuat/), L = [];
  V.slice(i + 1).forEach(r => {
    const t = msOf((r || [])[0]); if (!t) return;
    const u = cUser.map(j => mot(r[j], 20).replace(/\D/g, '')).find(x => ma[x]) || '', st = cSt.filter(j => mot(r[j], 12).replace(/^0+/, '') === MA_ST); if (!u && !st.length) return;
    const nd = H.map((h, j) => j > 0 && j < het && j !== lo && mot(r[j]) ? [mot(V[i][j], 60).replace(/\*$/, ''), ngayS(r[j], h)] : null).filter(Boolean), s = fold(r[tt]), p = txt(r[ph], 600);
    L.push({ id: fold(tab).replace(/ /g, '') + t.toString(36) + (u || 'k').slice(-4), tab, viec: mot(r[lo], 60) || tab, t, ma: u, ten: ma[u] || '', nd, ph: p, tt: mot(r[tt], 40), dm: mot(xl >= 0 && r[xl] || dd >= 0 && r[dd] || '', 40),
      ngoai: !u && st.length === 1 && st[0] === xuat ? 1 : 0, st: s === 'hoan tat' ? 'xong' : s === 'tu choi' ? 'tu' : s === 'dang xu ly' && !p ? 'dang' : s || p ? 'tl' : 'cho' });
  });
  return L;
}

export function vtbRoutes(H) {
  const { session, body, kvGet, kvSet, fail, toQL, kpi, ADMIN_SHOW } = H;
  const D0 = { src: {}, goc: {}, mau: [], viec: [], dm: [], ten: [], lk: [], dmoi: null, sdt: {} };
  const lay = async env => Object.assign(clone(D0), (await kvGet(env, 'vtb')) || {});
  /** Mã + tên NV siêu thị mình theo lịch MWG (2 tháng gần nhất) */
  const nvs = async env => (await env.DB.prepare('SELECT user, full, dept, MAX(day) d FROM llv_mwg WHERE day>=? GROUP BY user').bind(new Date(now() - 60 * NGAY).toISOString().slice(0, 10)).all()).results || [];
  async function toi(env, s, N) {
    const q = s.role === 'admin' ? null : ((await kvGet(env, 'tk_ql')) || []).find(x => x.n === s.name), r = s.role === 'admin' ? N.find(x => /Quản Lý/i.test(x.dept || '')) : q && N.find(x => String(x.user) === String(q.ma));
    return { ma: r ? String(r.user) : q ? String(q.ma || '') : '', ten: r ? String(r.full || '') : '', cv: s.role === 'admin' ? 'Quản Lý' : 'Trưởng Ca' };
  }

  /* ---------- đọc nguồn ---------- */
  const idSheet = l => (/\/spreadsheets\/d\/([\w-]{20,})/.exec(l || '') || [])[1] || '';
  const okForm = l => /^https:\/\/(docs\.google\.com\/forms\/d\/[\w\-/]{20,}|forms\.gle\/\w{6,})/.test(l || '');
  async function tabs(env, id, tenTab) {   // [{ten, v}] mọi tab (tối đa 14)
    const G = new Ctx(env), S = 'https://sheets.googleapis.com/v4/spreadsheets/' + id;
    const T = ((await (await google.gfetch(G, S + '?fields=sheets.properties(title,hidden)')).json()).sheets || []).map(x => x.properties).filter(x => !x.hidden && (!tenTab || tenTab(x.title))).slice(0, 14); if (!T.length) return [];
    const j = await (await google.gfetch(G, S + '/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&' + T.map(x => 'ranges=' + encodeURIComponent("'" + x.title.replace(/'/g, "''") + "'!A1:P3000")).join('&'))).json();
    return (j.valueRanges || []).map((x, i) => ({ ten: T[i].title, v: x.values || [] }));
  }
  const loiGg = (e, ten) => /Google (403|404)/.test(e.message) ? 'Tài khoản Google của app chưa xem được ' + ten + '. Mở quyền xem cho người có link rồi thử lại.' : e.message;
  async function docSheet(env, link) {
    const id = idSheet(link); if (!id) fail(400, 'Dán đúng link Google Sheet mẫu báo cáo.');
    let T; try { T = await tabs(env, id); } catch (e) { fail(400, loiGg(e, 'Sheet này')); }
    const o = { mau: null, dm: null }; T.forEach(t => { if (!o.mau) o.mau = docMau(t.v); if (!o.dm) o.dm = docDm(t.v); });
    if (!o.mau) fail(400, 'Sheet này không có bảng mẫu (cần cột Người nhận báo cáo và Tiêu đề).'); return o;
  }
  async function docDauMoi(env, link) {
    const id = idSheet(link); if (!id) fail(400, 'Dán đúng link Google Sheet đầu mối liên hệ.');
    let T; try { T = await tabs(env, id); } catch (e) { fail(400, loiGg(e, 'Sheet đầu mối')); }
    for (const t of T) { const o = docDmoi(t.v); if (o) return o; }
    fail(400, 'Sheet đầu mối không có bảng cần đọc (cần cột Liên hệ và Việc phụ trách).');
  }
  async function docF(link) {
    if (!okForm(link)) fail(400, 'Dán đúng link Google Form (docs.google.com/forms hoặc forms.gle).');
    const r = await fetch(link.replace(/\/(edit|viewform|formResponse).*$/, '/viewform'), { headers: { 'accept-language': 'vi' } }), F = r.ok && docForm(await r.text(), r.url);
    if (!F) fail(400, 'Không đọc được form này. Form phải mở công khai và có câu chọn Loại công việc.'); return F;
  }
  const xemR = R => R.map(({ lam, ...x }) => Object.assign(x, { dong: x.dong.map(d => d.map(s => String(s || '').slice(0, 900))) }));
  async function doc(env, D, sheet, form, dm) { const [S, F, M] = await Promise.all([docSheet(env, sheet), docF(form), dm ? docDauMoi(env, dm) : null]); S.dmoi = M; return soSanh(D, S, F); }

  /* ---------- theo dõi kết quả ---------- */
  const cho = x => (x.st === 'cho' || x.st === 'dang') && !x.ngoai, tre = x => cho(x) && now() - x.t >= NGAY;
  /** Đơn quản lý bấm Đã xử lý / Huỷ: thôi đếm, thôi nhắc, DM trả lời sau cũng không báo. Để kv riêng vì lượt đọc bảng (vài giây) ghi đè cả vtb_kq. */
  const dongOf = async env => (await kvGet(env, 'vtb_dong')) || {};
  const conTre = async (env, ds) => { const L = (ds || []).filter(tre); if (!L.length) return L; const G = await dongOf(env); return L.filter(x => !G[x.id]); };
  const moTa = x => { const f = re => (x.nd.find(n => re.test(fold(n[0]))) || [])[1]; return [f(/^ma (yeu cau|link|chung)/) || f(/^code/) || f(/^user can thao tac/) || f(/^(nganh|cau hoi|noi dung)/), f(/^ma kho nhan/) && 'kho ' + f(/^ma kho xuat/) + ' sang ' + f(/^ma kho nhan/)].filter(Boolean).join(', ').replace(/^([\s\S]{70})[\s\S]{6,}$/, '$1…'); };
  const gio = t => { const s = new Date(t + 7 * GIO).toISOString(); return s.slice(11, 16) + ' ' + s.slice(8, 10) + '/' + s.slice(5, 7); };
  /** Đọc bảng kết quả, chỉ giữ đơn của mình (kv vtb_kq); DM vừa trả lời thì báo quản lý. Lần đầu chỉ lưu, không báo đơn cũ. */
  async function kqDoc(env) {
    const D = await lay(env), u = (D.lk.find(x => x.k === 'kq') || {}).u, id = idSheet(u); if (!id) return null;
    const K = (await kvGet(env, 'vtb_kq')) || {}, cu = {}; (K.ds || []).forEach(x => { cu[x.id] = x; });
    const G = await dongOf(env), N = {}; (await nvs(env)).forEach(x => { N[String(x.user)] = String(x.full || x.user); }); ((await kvGet(env, 'tk_ql')) || []).forEach(x => { if (x.ma && !N[x.ma]) N[x.ma] = x.n; });
    let T; try { T = await tabs(env, id, t => !/^data$/i.test(t.trim())); } catch (e) { K.at = now(); K.err = loiGg(e, 'bảng kết quả'); await kvSet(env, 'vtb_kq', K); return K; }
    const L = T.flatMap(t => docKq(t.ten, t.v, N)), co = {}; L.forEach(x => { co[x.id] = 1; });
    const cotDoi = !T.some(t => (t.v || []).slice(0, 6).some(r => (r || []).some(c => fold(c) === 'trang thai')));
    if (cotDoi) { K.at = now(); K.err = 'Bảng kết quả đổi cột, không thấy cột Trạng thái.'; await kvSet(env, 'vtb_kq', K); return K; }
    const giu = (K.ds || []).filter(x => !co[x.id] && (!cho(x) || G[x.id]) && now() - x.t < 200 * NGAY);   // vùng mở bảng tháng mới: giữ đơn cũ đã xong để xem lại
    const ds = L.concat(giu).sort((a, b) => b.t - a.t).slice(0, 300), moi = K.id ? L.filter(x => !x.ngoai && !G[x.id] && x.st !== 'cho' && x.st !== 'dang' && (!cu[x.id] ? now() - x.t < 3 * NGAY : cu[x.id].st !== x.st || cu[x.id].ph !== x.ph)) : [];
    const R = Object.assign({}, K, { id, at: now(), ds }); delete R.err; await kvSet(env, 'vtb_kq', R);
    for (const x of moi.slice(0, 6)) await toQL(env, { kind: 'vtb', title: 'DM ' + (x.st === 'xong' ? 'đã xử lý xong' : x.st === 'tu' ? 'từ chối' : 'đã trả lời') + ': ' + x.viec, body: [moTa(x), x.ph && 'DM ghi: ' + x.ph].filter(Boolean).join('\n').slice(0, 300), url: '/#vtb=' + x.id });
    return R;
  }
  /** Kiểm tra Sheet + Form của vùng có đổi gì không, cách lần trước ít nhất g giờ. Chỉ đếm, không thay. */
  async function kiem(env, g) {
    let k = (await kvGet(env, 'vtb_kt')) || {}; if (now() - (k.at || 0) < g * GIO) return k;
    const D = await lay(env); if (!D.src.sheet) return k; const dau = !D.goc.mau || !D.goc.form;
    try { const R = await doc(env, D, D.src.sheet, D.src.form, D.src.dm); k = { at: now(), n: R.length, ten: R.slice(0, 8).map(x => x.ten) }; if (dau) await kvSet(env, 'vtb', D); } catch (e) { k = { at: now(), n: 0, err: e.message }; }
    await kvSet(env, 'vtb_kt', k); return k;
  }
  async function cron(env) {
    const t = nowInfo_(); if (t.min < 450 || t.min > 1320) return; await kiem(env, 24);
    let K = (await kvGet(env, 'vtb_kq')) || {}; if (now() - (K.at || 0) >= 14 * 60000) K = await kqDoc(env); if (!K || !K.ds) return;
    if (t.min < 540 || K.nhac === t.date) return; const L = await conTre(env, K.ds); if (!L.length) return;
    K.nhac = t.date; await kvSet(env, 'vtb_kq', K);
    await toQL(env, { kind: 'vtb', title: L.length + ' yêu cầu DM chưa trả lời quá 1 ngày', body: L.slice(0, 6).map(x => x.viec + ', gửi ' + gio(x.t) + (moTa(x) ? ': ' + moTa(x) : '')).join('\n'), url: '/#vtb=' + (L.length === 1 ? L[0].id : 'kq') });
  }
  const kqXem = (K, G) => ({ at: K.at || 0, err: K.err || '', ds: (K.ds || []).map(x => Object.assign({}, x, { mt: moTa(x), tre: tre(x) && !G[x.id] ? 1 : 0 }, G[x.id] ? { dg: G[x.id] } : null)) });

  return {
    _cron: cron,
    _dem: async env => (await conTre(env, ((await kvGet(env, 'vtb_kq')) || {}).ds)).length,
    'GET /api/vtb': async (env, req) => {
      const s = await session(env, req, 2), [D, N, K, kt, cu, T, G] = await Promise.all([lay(env), nvs(env), kvGet(env, 'vtb_kq'), kvGet(env, 'vtb_kt'), kvGet(env, 'vtb_cu'), kpi(env).catch(() => null), dongOf(env)]), me = await toi(env, s, N);
      const { goc, ...x } = D;
      return Object.assign(x, { form: goc.form ? { url: goc.form.url, e: goc.form.e, o: Object.fromEntries(Object.entries(goc.form.viec).map(([k, v]) => [k, v.o])) } : null, kq: kqXem(K || {}, G), kt: kt || {}, cu: cu ? cu.src.at || 1 : 0,
        dien: Object.assign(me, { ms: MA_ST, dk: T && T.pctDk != null ? String(T.pctDk) : '', nh: T && T.td ? T.td.dat + '/' + T.td.n : '' }), nv: N.map(r => r.user + ' - ' + r.full) });
    },
    /** Đọc lại bảng kết quả ngay */
    'POST /api/vtb/kq': async (env, req) => { await session(env, req, 2); const K = (await kqDoc(env)) || {}; return kqXem(K, await dongOf(env)); },
    /** Tự đóng 1 yêu cầu: k = xong (đã xử lý) | huy (huỷ, không cần nữa) | '' (mở lại) */
    'POST /api/vtb/kqdong': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), id = String(b.id || ''), k = String(b.k || ''); if (['', 'xong', 'huy'].indexOf(k) < 0) fail(400, 'Lựa chọn không đúng.');
      const [K, G] = await Promise.all([kvGet(env, 'vtb_kq'), dongOf(env)]), x = ((K || {}).ds || []).find(y => y.id === id && !y.ngoai); if (!x) fail(404, 'Không thấy yêu cầu này trong bảng kết quả.');
      if (k) G[id] = { k, by: s.role === 'admin' ? ADMIN_SHOW : s.name, at: now() }; else delete G[id];
      Object.keys(G).forEach(i => { if (now() - G[i].at > 400 * NGAY) delete G[i]; });
      await kvSet(env, 'vtb_dong', G); return kqXem(K, G);
    },
    /** Tự kiểm tra Sheet + Form có bản mới không (6 giờ/lần, gọi ngầm lúc mở màn) */
    'POST /api/vtb/kiem': async (env, req) => {
      await session(env, req, 2); return kiem(env, 6);
    },
    /** {sheet, form, dm} → danh sách chỗ đổi, chưa thay gì */
    'POST /api/vtb/doc': async (env, req) => {
      await session(env, req, 2); const b = await body(req), D = await lay(env), dau = !D.goc.mau || !D.goc.form, R = await doc(env, D, mot(b.sheet, 400), mot(b.form, 400), mot(b.dm, 400));
      if (dau && D.src.sheet && idSheet(b.sheet) === idSheet(D.src.sheet) && mot(b.form, 400) === D.src.form) await kvSet(env, 'vtb', D);
      if (!R.length) { D.src = { sheet: mot(b.sheet, 400), form: mot(b.form, 400), dm: mot(b.dm, 400), at: now() }; await kvSet(env, 'vtb', D); await kvSet(env, 'vtb_kt', { at: now(), n: 0 }); }
      return { ds: xemR(R) };
    },
    /** {sheet, form, dm, ids} → đọc lại rồi áp dụng các chỗ được chọn; giữ bản trước để trả lại */
    'POST /api/vtb/apdung': async (env, req) => {
      await session(env, req, 2); const b = await body(req), D = await lay(env), cu = clone(D), sheet = mot(b.sheet, 400), form = mot(b.form, 400), dm = mot(b.dm, 400), R = await doc(env, D, sheet, form, dm), on = [].concat(b.ids || []).map(String);
      const chon = R.filter(x => x.bat || on.indexOf(x.id) >= 0); if (!chon.length) fail(400, 'Chọn ít nhất 1 chỗ để thay.');
      chon.forEach(x => x.lam(D)); D.src = { sheet, form, dm, at: now() };
      await kvSet(env, 'vtb_cu', cu); await kvSet(env, 'vtb', D); await kvSet(env, 'vtb_kt', { at: now(), n: R.length - chon.length });
      return { n: chon.length };
    },
    'POST /api/vtb/lui': async (env, req) => { await session(env, req, 2); const cu = await kvGet(env, 'vtb_cu'); if (!cu) fail(400, 'Không có bản trước.'); await kvSet(env, 'vtb', cu); await kvSet(env, 'vtb_cu', null); await kvSet(env, 'vtb_kt', { at: now(), n: 0 }); return {}; },
    /** Sửa tay 1 mẫu. Chữ trong {…} là tên ô nhập; tên chưa có thì app thêm ô chữ mới */
    'POST /api/vtb/mau': async (env, req) => {
      await session(env, req, 2); const b = await body(req), D = await lay(env), m = D.mau.find(x => x.id === b.id); if (!m) fail(404, 'Không tìm thấy mẫu này.');
      const F = m.f.slice(), dung = {}, doi = s => txt(s, 6000).replace(/\{([^{}\n]{1,80})\}/g, (_, l) => { l = l.trim(); let f = F.find(x => x.l === l) || F.find(x => x.k === l); if (!f) { let i = 1; while (F.some(x => x.k === 'b' + i)) i++; f = { k: 'b' + i, l }; F.push(f); } dung[f.k] = 1; return '{' + f.k + '}'; });
      const td = doi(b.td).replace(/\n/g, ' '), nd = doi(b.nd); if (!td || !nd) fail(400, 'Tiêu đề và nội dung không được để trống.');
      const truoc = k => (m.td + m.nd).indexOf('{' + k + '}') >= 0;
      Object.assign(m, { nn: txt(b.nn), qd: dongQd(b.qd), td, nd, f: F.filter(f => dung[f.k] || !truoc(f.k)) }); await kvSet(env, 'vtb', D); return { mau: m };
    },
    /** Số điện thoại (Zalo) của 1 đầu mối, trống = xoá */
    'POST /api/vtb/sdt': async (env, req) => {
      await session(env, req, 2); const b = await body(req), D = await lay(env), p = D.dmoi && D.dmoi.nguoi.find(x => giong(x.ten, b.ten)); if (!p) fail(404, 'Không có đầu mối này.');
      const so = mot(b.sdt, 30).replace(/\D/g, '').replace(/^84(?=\d{9}$)/, '0'); if (so && !/^0\d{9}$/.test(so)) fail(400, 'Số điện thoại phải đủ 10 số, bắt đầu bằng 0.');
      D.sdt = D.sdt || {}; if (so) D.sdt[fold(p.ten)] = so; else delete D.sdt[fold(p.ten)]; await kvSet(env, 'vtb', D); return { sdt: D.sdt };
    },
    'POST /api/vtb/ten': async (env, req) => { await session(env, req, 2); const b = await body(req), D = await lay(env), i = +b.i; if (!D.dm[i]) fail(400, 'Không có DM này.'); D.ten[i] = mot(b.ten, 80); await kvSet(env, 'vtb', D); return {}; }
  };
}
