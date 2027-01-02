// Nhà mới, gói combo (01/01, app 4.128.0, anh duyệt): NV đi tìm nhà đang xây, báo từng nhà; quản lý duyệt thì app ghi 1 dòng lên file của Vùng.
// Bảng D1 (migration 0051): nm, nm_anh. kv: nm_cfg {s: mã file, nhap, th: tên 2 trang, tu: ngày đi sớm nhất được ghi, a, b: tìm nhà, c1, c2: chốt combo, c: hết đợt, ct: {NV: chỉ tiêu sửa tay}, ku: {NV: khu}}
//     nm_tk = số đã cộng sẵn (trang Hôm nay, menu, nhắc việc chỉ đọc dòng này, KHÔNG quét bảng nm) {d, lam: {NV: [ngày đi làm trong a–b]}, nv: {NV: {c, ch, mo, hen, tra}}, cho, chua, c, ch, dt, sua}
// File dùng chung cả Vùng: link chỉ ở kv. Chỉ đụng dòng của mình, nhận ra bằng mã hình Drive ở cột Link hình nên dòng bị xếp lại vẫn đúng. Đọc lại trước khi ghi, ghi xong đọc lại đối chiếu.
// st 'thay' (4.142.0, 02/01): nhà thấy lúc chạy roadshow, chụp 1 tấm có vị trí; NV quay lại phát thư ngỏ rồi mới thành nhà chờ duyệt. Không tính chỉ tiêu, không lên file. PG chụp thì app giao cho NV cùng buổi.
// Chưa gặp chủ (4.143.0): mỗi lần tới ghi lý do vào di, app hẹn ngày quay lại (lai); 3 lần không gặp thì st 'het', thôi nhắc.
// PG (4.145.0): chỉ có phần vào ngày có lịch roadshow, chụp c.pg nhà mỗi buổi (mặc định 2) từ ngày c.pgTu tới hết ngày b; NV quay lại. nm_tk.chup = {tên: {ngày: số nhà đã chụp}}
// Lên file chỉ có 4 số cuối SĐT, không có tên khách. Cron 4 mốc 9:00, 12:00, 17:00, 21:00, hết đợt tự ngừng.
import { Ctx, nowInfo_, addDays_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { fold, cot } from './cvvung.js';
import * as google from './google.js';
import { KHU } from './nhamoi-khu.js';
import { tenTr } from './toroi.js';

const MA = '1896', GIO = 3600e3, SH = 'https://sheets.googleapis.com/v4/spreadsheets/', FILE = 'https://www.googleapis.com/drive/v3/files/';
export const GD = ['Xây thô', 'Sơn hoặc ốp lát', 'Sắp dọn vào', 'Không kịp trước Tết'], KQ = ['Đang tư vấn', 'Hẹn ngày chốt', 'Đã chốt combo', 'Không mua'];
const CHOT = KQ[2], DANG = [KQ[0], KQ[1]], MOC = [540, 720, 1020, 1260];
/** Các cột NV, app ghi: [khoá, tên, tên cột trên file] */
const COT = [['shop', 'Shop', /^shop$/], ['day', 'Ngày đi', /^ngay di/], ['dc', 'Địa chỉ', /^dia chi/], ['anh', 'Link hình', /^link hinh/], ['sdt', '4 số cuối SĐT', /^4 so cuoi/], ['gd', 'Giai đoạn', /^nha dang o/], ['kq', 'Kết quả', /^ket qua/], ['don', 'Mã đơn', /^ma don/], ['dt', 'Doanh thu', /^doanh thu/], ['ghi', 'Ghi chú', /^ghi chu/]];
const COT2 = [['kt', /^kiem tra/], ['dm', /^dm phuc tra/], ['dmg', /^dm ghi chu/]];

const now = () => Date.now(), clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const js = (s, d) => { try { return JSON.parse(s) || d; } catch { return d; } };
const vn = ms => new Date(ms + 7 * GIO).toISOString(), gioY = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const laNgay = d => /^\d{4}-\d\d-\d\d$/.test(d || '') && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const serial = d => Math.round((Date.parse(d) - Date.UTC(1899, 11, 30)) / 864e5), them = (ls, s) => (ls ? ls + '\n' : '') + gioY(now()) + ' ' + s;
const chu = v => String(v == null ? '' : v).trim(), dot = n => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+$)/g, '.');
const coSdt = s => /(\d[\s.\-]?){9,}/.test(s), linkAnh = id => 'https://drive.google.com/file/d/' + id + '/view', idAnh = s => (/\/d\/([\w-]{20,})/.exec(String(s || '')) || [])[1] || '';
export const sdtOf = s => { const x = String(s || '').replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0'); return /^0\d{9}$/.test(x) ? x : ''; };

/** 10 ô của 1 nhà đúng như ghi lên file */
export const oOf = (v, shop) => ({ shop, day: serial(v.day), dc: v.dc, anh: linkAnh(v.anh), sdt: v.sdt.slice(-4), gd: v.gd, kq: v.kq, don: v.kq === CHOT ? v.don : '', dt: v.kq === CHOT ? v.dt : '', ghi: [v.kq === KQ[1] && v.hen ? 'Hẹn ' + dm(v.hen) : '', v.ghi].filter(Boolean).join(', ') });
/** Trang Nhập → {i: dòng tiêu đề, c: {khoá: cột}, V}; thiếu cột thì null */
export function docTrang(V) {
  const i = (V || []).slice(0, 12).findIndex(r => { const f = (r || []).map(fold); return f.includes('shop') && f.some(x => /^link hinh/.test(x)); }); if (i < 0) return null;
  const H = V[i].map(fold), c = {}; for (const [k, , re] of COT) { c[k] = H.findIndex(x => re.test(x)); if (c[k] < 0) return null; } for (const [k, re] of COT2) c[k] = H.findIndex(x => re.test(x));
  return { i, c, V };
}
const timDong = (D, id) => D.V.findIndex((r, j) => j > D.i && idAnh((r || [])[D.c.anh]) === id);
/** Dòng trống kế tiếp: sau dòng cuối cùng có ai ghi (bỏ cột Kiểm tra vì có sẵn công thức), bỏ dòng ví dụ */
export const dongTrong = D => { let n = D.i + 1; D.V.forEach((r, j) => { if (j > D.i && (r || []).some((x, k) => k !== D.c.kt && chu(x))) n = j; }); return Math.max(n + 1, D.i + 2); };
/** Chỉ tiêu của 1 bạn tới hết ngày d, chia đều theo ngày đi làm */
export function canOf(c, lam, n, d) { const L = lam[n] || [], s = (c.ct || {})[n], ct = s == null ? L.length : +s; return { ct, can: d >= c.b ? ct : L.length ? Math.ceil(ct * L.filter(x => x <= d).length / L.length - 1e-9) : 0 }; }

/** Khoảng cách 2 vị trí "lat,lon[,sai số]", mét */
export const cach = (a, b) => { const [x, y] = a.split(',').map(Number), [u, v] = b.split(',').map(Number), k = Math.PI / 180; return Math.round(6371e3 * Math.hypot((u - x) * k, (v - y) * k * Math.cos(x * k))); };
const CHUA = ['thay', 'het'], VANG = { khong: 'Không có ai', tho: 'Chỉ gặp thợ', hen: 'Chủ hẹn lại' }, LAN = 3;
/** Nên quay lại lúc nào: đi trước 14h thì chiều tối hôm sau; đi sau 14h thì cuối tuần nếu còn 1–3 ngày, không thì sáng hôm sau. Tránh ngày OFF (lam = ngày đi làm, có tới hết ngày b) */
export function henLai(ms, c, lam) {
  const d = vn(ms).slice(0, 10), lamDuoc = x => x > c.b || !lam || lam.indexOf(x) >= 0, mai = [1, 2, 3, 4, 5, 6].map(i => addDays_(d, i)).filter(x => lamDuoc(x) && x <= c.c), thu = x => new Date(x + 'T00:00:00Z').getUTCDay();
  if (!mai.length) return c.c < d ? d : addDays_(d, 1); if (+vn(ms).slice(11, 13) < 14) return mai[0] + ' chiều tối'; const w = mai.find(x => x <= addDays_(d, 3) && thu(x) % 6 === 0); return w ? w + ' cuối tuần' : mai[0] + ' buổi sáng';
}
const ngan = n => String(n || '').replace(/\s*\(.*\)$/, '').toLowerCase(), cung = (a, b) => !!a && ngan(a) === ngan(b);

export function nmRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, toQL } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [], one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const cfgOf = async env => { const c = await kvGet(env, 'nm_cfg'); return c && c.a ? c : null; }, byOf = s => s.role === 'admin' ? 'ADMIN' : s.name;
  async function ctx(env, req, lv, choPg) {
    const s = await session(env, req, lv), P = { s, me: s.role === 'admin' ? '' : s.name, by: byOf(s), ql: s.level >= 2, c: (await cfgOf(env)) || fail(404, 'Chưa cài đợt Nhà mới.') };
    P.pg = !P.ql && !!((await kvGet(env, 'pg_cfg')) || {})[P.me]; if (P.pg && !choPg) fail(403, 'Mục Nhà mới dành cho nhân viên siêu thị.');
    return P;
  }
  /** Các buổi roadshow (từ ngày bắt đầu đợt): [{id, d: ngày, g: giờ, w: vùng, n: [tên]}] */
  async function buoiRs(env, c) {
    const [L, m] = await Promise.all([all(env, "SELECT id,d FROM tr_doc WHERE col='roadshow'"), tenTr(env)]);
    return L.map(r => { const x = js(r.d, {}); return { id: r.id, d: x.date || '', g: x.time || '', w: (x.areas || [])[0] || (x.vung || {}).w || '', n: (x.staffIds || []).map(i => m.app[i] || m.ten[i]).filter(Boolean) }; }).filter(x => x.d >= c.tu && x.d <= c.c).sort((a, b) => (a.d + a.g).localeCompare(b.d + b.g));
  }
  const soPg = (c, d) => d >= (c.pgTu || c.a) && d <= c.b ? c.pg == null ? 2 : +c.pg : 0;
  const pgDs = async (env, S) => { const p = (await kvGet(env, 'pg_cfg')) || {}; return (S || await staffNames(env)).filter(n => p[n]); };
  const rsCua = (B, n, d) => B.filter(x => x.d === d && x.n.some(y => cung(y, n))).pop() || null;
  const nmOf = async (env, P, id) => { const v = await one(env, 'SELECT * FROM nm WHERE id=?', String(id || '')); if (!v || !P.ql && v.nv !== P.me) fail(404, 'Không tìm thấy nhà này.'); return v; };
  const view = v => { const { ls, gui, ...o } = v; return Object.assign(o, { ls: ls.split('\n').filter(Boolean).reverse() }); };
  /** Chỉ ghi khi dòng chưa bị ai đổi từ lúc đọc */
  async function sua(env, v, o) {
    o = Object.assign({ up: Math.max(now(), v.up + 1) }, o); const k = Object.keys(o), r = await env.DB.prepare('UPDATE nm SET ' + k.map(x => x + '=?').join(',') + ' WHERE id=? AND up=?').bind(...k.map(x => o[x]), v.id, v.up).run();
    if (!r.meta.changes) fail(409, 'Nhà này vừa được cập nhật, tải lại trang.'); return Object.assign(v, o);
  }

  /* ---------- số cộng sẵn ---------- */
  async function tinh(env, c, o = {}) {
    const t = nowInfo_(), T = (await kvGet(env, 'nm_tk')) || {};
    if (o.lam || !T.lam || T.d !== t.date) {   // ngày đi làm của từng bạn: đọc lịch 1 lần mỗi ngày
      const [S, pg, tk, R] = await Promise.all([staffNames(env), kvGet(env, 'pg_cfg'), kvGet(env, 'tk_ql'), rosterRange(env, c.a, c.b)]), ql = new Set((tk || []).map(x => x.n)), N = []; for (let d = c.a; d <= c.b; d = addDays_(d, 1)) N.push(d);
      T.lam = {}; S.filter(n => !(pg || {})[n] && !ql.has(n)).forEach(n => { T.lam[n] = N.filter(d => !(R[d] || {})[n] || R[d][n].c === 'W'); }); T.d = t.date;
    }
    const L = await all(env, 'SELECT id,nv,dc,kq,hen,dt,st,len,dm,day,di,lai,ai,tao FROM nm'), s = { nv: {}, chup: {}, thay: 0, cu: 0, vg: 0, cho: 0, chua: 0, c: 0, ch: 0, dt: 0, nay: 0 };
    L.forEach(v => {
      if (v.ai) { const y = s.chup[v.ai] = s.chup[v.ai] || {}, h = vn(v.tao).slice(0, 10); y[h] = (y[h] || 0) + 1; }
      const x = s.nv[v.nv] = s.nv[v.nv] || { c: 0, ch: 0, mo: 0, hen: [], tra: [], thay: [] }; if (v.di) js(v.di, []).forEach(y => { if (vn(y[0]).slice(0, 10) === t.date) s.vg++; }); if (v.st === 'het') return; if (v.st === 'thay') { const h = v.lai ? v.lai.slice(0, 10) : v.day; s.thay++; if (h <= addDays_(t.date, -2)) s.cu++; return x.thay.push([v.id, v.dc, h, v.lai.slice(11)]); } if (v.st === 'cho') s.cho++; if (v.st === 'ok' && !v.len) s.chua++;
      if (v.st === 'tra') return x.tra.push([v.id, v.dc]); if (v.dm === 'Sai') return;
      x.c++; s.c++; if (v.day === t.date) s.nay++; if (v.kq === CHOT) { x.ch++; s.ch++; s.dt += v.dt; } else if (DANG.indexOf(v.kq) >= 0) { x.mo++; if (v.hen) x.hen.push([v.id, v.dc, v.hen]); }
    });
    Object.assign(T, s, o.them || {}); await kvSet(env, 'nm_tk', T); return T;
  }
  const tong = (c, T, d) => Object.keys(T.lam || {}).reduce((a, n) => { const x = canOf(c, T.lam, n, d); a.ct += x.ct; a.can += x.can; return a; }, { ct: 0, can: 0 });

  /* ---------- file của Vùng ---------- */
  const ten = t => "'" + t.replace(/'/g, "''") + "'!", gj = async (G, u, o) => (await google.gfetch(G, u, o)).json();
  const loiG = e => { if (/Google (401|403|404)/.test(e.message)) { const x = new Error('Tài khoản Google của app chưa được quyền sửa file của Vùng. Bấm Copy dòng rồi dán vào file.'); x.quyen = 1; throw x; } throw e; };
  async function docFile(env, c) {
    const G = new Ctx(env), j = await gj(G, SH + c.s + '/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&ranges=' + encodeURIComponent(ten(c.nhap) + 'A1:Z1000') + '&ranges=' + encodeURIComponent(ten(c.th) + 'A1:A80')).catch(loiG), [V, S] = (j.valueRanges || []).map(x => x.values || []), D = docTrang(V);
    const shop = (S || []).map(r => chu((r || [])[0])).find(x => new RegExp('^' + MA + '\\b').test(x)); if (!D || !shop) throw new Error('File của Vùng đổi cột hoặc đổi tên shop, app chưa ghi. Mở file xem lại.');
    return Object.assign(D, { G, shop });
  }
  /** Ghi 1 nhà lên file: thêm vào dòng trống kế tiếp, hoặc chỉ sửa ô đã đổi của dòng cũ. Trả về {dong, gui, kt, len} */
  async function ghi(env, c, v) {
    const D = await docFile(env, c), moi = oOf(v, D.shop); let r = timDong(D, v.anh); const cu = r >= 0 ? js(v.gui, null) : null, K = [];
    if (r < 0 && v.dong) { await env.DB.prepare('UPDATE nm SET dong=0,gui=? WHERE id=?').bind('', v.id).run(); fail(409, 'Dòng này đã bị xoá trên file của Vùng. Bấm Ghi lên file lần nữa nếu muốn ghi lại.'); }
    if (r < 0) {
      await gj(D.G, FILE + v.anh + '/permissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) });   // DM bấm link phải xem được hình
      r = dongTrong(D); if (r >= 1000) fail(400, 'Trang Nhập của Vùng đã hết dòng trống.'); COT.forEach(([k]) => { if (moi[k] !== '') K.push(k); });
    } else {
      const o = D.V[r]; COT.forEach(([k, t]) => {
        const x = chu(o[D.c[k]]), m = chu(moi[k]); if (x === m) return;
        if (cu && x !== chu(cu[k])) { if (chu(cu[k]) === m) return; fail(409, 'Ô ' + t + ' trên file của Vùng vừa có người sửa thành "' + (x || 'trống') + '". Mở file xem lại.'); } K.push(k);
      });
    }
    if (K.length) await gj(D.G, SH + c.s + '/values:batchUpdate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ valueInputOption: 'RAW', data: K.map(k => ({ range: ten(c.nhap) + cot(D.c[k]) + (r + 1), values: [[moi[k]]] })) }) }).catch(loiG);
    const s = ((await gj(D.G, SH + c.s + '/values/' + encodeURIComponent(ten(c.nhap) + 'A' + (r + 1) + ':Z' + (r + 1)) + '?valueRenderOption=UNFORMATTED_VALUE')).values || [])[0] || [];
    if (K.some(k => chu(s[D.c[k]]) !== chu(moi[k]))) fail(409, 'Có người vừa ghi cùng dòng ' + (r + 1) + ' trên file của Vùng. Mở file xem lại rồi bấm Ghi lên file.');
    return { dong: r + 1, gui: JSON.stringify(moi), kt: D.c.kt < 0 ? '' : clean(s[D.c.kt], 120), len: 1 };
  }
  /** Ghi rồi lưu kết quả; lỗi quyền thì nhà vẫn ở trạng thái đã duyệt, chờ dán tay */
  async function len(env, c, v, by) {
    try { const o = await ghi(env, c, v); await sua(env, v, Object.assign(o, { ls: them(v.ls, by + (v.dong ? ' cập nhật file Vùng, dòng ' : ' ghi lên file Vùng, dòng ') + o.dong) })); return { sua: 1 }; } catch (e) { return { loi: clean(e.message, 220), sua: e.quyen ? 0 : undefined }; }
  }
  /** Đọc kết quả Kiểm tra, DM phúc tra của mọi nhà mình trên file */
  async function dongBo(env, c) {
    const L = await all(env, "SELECT * FROM nm WHERE dong>0 OR st='ok'"); if (!L.length) return { n: 0 };
    const D = await docFile(env, c), Q = [], sai = [], hong = [], mat = [];
    for (const v of L) {
      const r = timDong(D, v.anh); if (r < 0) { if (v.dong) { mat.push(v); Q.push([v, { dong: 0, len: 0, gui: '', kt: 'Không còn trên file Vùng', ls: them(v.ls, 'Dòng trên file Vùng đã bị xoá') }]); } continue; }
      const o = D.V[r], g = k => D.c[k] < 0 ? '' : clean(o[D.c[k]], 200), x = { dong: r + 1, kt: g('kt'), dm: g('dm'), dmg: g('dmg') };
      if (!v.dong && v.st === 'ok') { const m = oOf(v, D.shop); if (COT.every(([k]) => chu(o[D.c[k]]) === chu(m[k]))) Object.assign(x, { len: 1, gui: JSON.stringify(m), ls: them(v.ls, 'Đã thấy trên file Vùng, dòng ' + (r + 1)) }); else x.gui = JSON.stringify(Object.fromEntries(COT.map(([k]) => [k, chu(o[D.c[k]])]))); }
      if (x.dm !== v.dm && x.dm) { x.ls = them(x.ls || v.ls, 'DM kiểm: ' + x.dm + (x.dmg ? ', ' + x.dmg : '')); if (x.dm === 'Sai') sai.push(Object.assign({}, v, x)); }
      if (x.kt !== v.kt && x.kt && x.kt !== 'Hợp lệ') hong.push(Object.assign({}, v, x));
      if (Object.keys(x).some(k => x[k] !== v[k])) Q.push([v, x]);
    }
    const S = Q.map(([v, o]) => { const k = Object.keys(o); return env.DB.prepare('UPDATE nm SET ' + k.map(y => y + '=?').join(',') + ',up=up+1 WHERE id=? AND up=?').bind(...k.map(y => o[y]), v.id, v.up); });
    for (let i = 0; i < S.length; i += 40) await env.DB.batch(S.slice(i, i + 40));
    const u = l => '/#nhamoi' + (l.length === 1 ? '=' + l[0].id : ''), ke = (l, f) => l.slice(0, 6).map(f).join('\n') + (l.length > 6 ? '\nvà ' + (l.length - 6) + ' nhà nữa' : '');
    if (sai.length) { await toQL(env, { kind: 'nm', title: 'DM báo sai ' + sai.length + ' nhà mới', body: ke(sai, v => v.nv + ': ' + v.dc + (v.dmg ? ' (' + v.dmg + ')' : '')), url: u(sai) }); for (const n of new Set(sai.map(v => v.nv))) { const l = sai.filter(v => v.nv === n); await notify(env, { kind: 'nm', title: 'DM kiểm thấy sai ' + l.length + ' nhà của bạn', body: ke(l, v => v.dc + (v.dmg ? ': ' + v.dmg : '')), url: u(l), admin: false, staff: [n], force: true }); } }
    if (hong.length || mat.length) await toQL(env, { kind: 'nm', title: (hong.length + mat.length) + ' nhà chưa được Vùng tính', body: ke(hong.concat(mat), v => v.dc + ': ' + (v.dong && v.kt && hong.indexOf(v) >= 0 ? v.kt : 'dòng đã bị xoá')), url: '/#nhamoi' });
    return { n: L.length, doi: Q.length };
  }

  /* ---------- chạy theo giờ: 4 mốc mỗi ngày ---------- */
  async function chay(env, m) {
    const c = await cfgOf(env), t = nowInfo_(); if (!c || t.date < c.tu || t.date > c.c) return; let loi = '';
    if (m !== 540 && c.s) try { await dongBo(env, c); } catch (e) { loi = clean(e.message, 200); }
    const T = await tinh(env, c, { lam: m === 540 }), N = T.nv, lap = 'nm:' + t.date, tin = (n, o) => notify(env, Object.assign({ kind: 'nm', url: '/#nhamoi', admin: false, staff: [n], lap }, o));
    if (m === 540) for (const n of Object.keys(T.lam)) {
      const h = ((N[n] || {}).hen || []).filter(x => x[2] <= t.date), mo = (N[n] || {}).mo || 0;
      if (h.length) await tin(n, { title: 'Hẹn chốt combo ' + h.length + ' nhà hôm nay', body: h.slice(0, 5).map(x => x[1] + (x[2] < t.date ? ' (hẹn ' + dm(x[2]) + ')' : '')).join('\n'), url: '/#nhamoi' + (h.length === 1 ? '=' + h[0][0] : ''), gom: { k: 'dau', t: 'Chốt combo ' + h.length + ' nhà' } });
      const q = ((N[n] || {}).thay || []).filter(x => x[2] <= t.date); if (q.length && (t.date > c.b || T.lam[n].indexOf(t.date) >= 0)) await tin(n, { title: 'Quay lại ' + q.length + ' nhà đang xây', body: 'Tới phát thư ngỏ, xin số chủ nhà rồi báo trong app.\n' + q.slice(0, 5).map(x => x[1] + (x[3] ? ' (nên đi ' + x[3] + ')' : '')).join('\n'), url: '/#nhamoi' + (q.length === 1 ? '=' + q[0][0] : ''), lap: lap + ':lai', gom: { k: 'dau', t: 'Quay lại ' + q.length + ' nhà đang xây' } });
      if (!h.length && t.date === c.c1 && mo) await tin(n, { title: 'Bắt đầu chốt combo: bạn còn ' + mo + ' nhà', body: 'Gọi lại từng nhà, ghi ngày hẹn chốt. Hạn ' + dm(c.c2) + '.', gom: { k: 'dau', t: 'Chốt combo ' + mo + ' nhà' } });
    }
    if (m === 1020) for (const n of Object.keys(T.lam)) { const q = ((N[n] || {}).thay || []).filter(x => x[2] <= t.date && x[3] === 'chiều tối'); if (q.length && (t.date > c.b || T.lam[n].indexOf(t.date) >= 0)) await tin(n, { title: 'Chiều tối nay ghé lại ' + q.length + ' nhà', body: 'Giờ này chủ nhà hay ghé xem công trình.\n' + q.slice(0, 5).map(x => x[1]).join('\n'), url: '/#nhamoi' + (q.length === 1 ? '=' + q[0][0] : ''), lap: lap + ':toi', gom: { k: 'han', t: 'Ghé lại ' + q.length + ' nhà', h: '19:00' } }); }
    if (m === 1020 && t.date >= c.a && t.date <= c.b) for (const n of Object.keys(T.lam)) {
      const x = canOf(c, T.lam, n, t.date), co = (N[n] || {}).c || 0; if (T.lam[n].indexOf(t.date) < 0 || co >= x.can) continue;
      await tin(n, { title: 'Còn thiếu ' + (x.can - co) + ' nhà mới hôm nay', body: 'Bạn đã báo ' + co + '/' + x.ct + ' nhà.' + (((N[n] || {}).thay || []).length ? ' Có ' + N[n].thay.length + ' nhà cần quay lại, tới phát thư ngỏ là tính.' : '') + ' Cập nhật trước 22:00.', gom: { k: 'han', t: 'Tìm ' + (x.can - co) + ' nhà mới', h: '22:00' } });
    }
    if (m === 1260) {
      let pgH = ''; if (soPg(c, t.date)) { const B = (await buoiRs(env, c).catch(() => [])).filter(x => x.d === t.date), l = B.length ? (await pgDs(env)).filter(n => B.some(x => x.n.some(y => cung(y, n)))) : []; if (l.length) pgH = 'PG chạy hôm nay chụp: ' + l.map(n => n + ' ' + (((T.chup || {})[n] || {})[t.date] || 0) + '/' + soPg(c, t.date)).join(', '); }
      const g = tong(c, T, t.date), tim = t.date >= c.a && t.date <= c.b, th = tim ? Object.keys(T.lam).filter(n => ((N[n] || {}).c || 0) < canOf(c, T.lam, n, t.date).can) : [];
      await toQL(env, { kind: 'nm', title: 'Nhà mới: ' + T.c + '/' + g.ct + ' nhà, chốt ' + T.ch, url: '/#nhamoi', body: ['Hôm nay thêm ' + T.nay + ' nhà' + (T.dt ? ' · Doanh thu combo ' + dot(T.dt) + 'đ' : ''), T.cho ? 'Chờ anh duyệt ' + T.cho + ' nhà, duyệt trước 22:00 để kịp lên file Vùng' : '', T.chua ? 'Chưa lên file Vùng ' + T.chua + ' nhà' : '', T.thay ? 'Cần quay lại ' + T.thay + ' nhà' + (T.cu ? ', ' + T.cu + ' nhà để từ 2 ngày' : '') : '', T.vg ? 'Hôm nay tới nhà mà chưa gặp chủ: ' + T.vg + ' lượt' : '', pgH, th.length ? 'Còn thiếu: ' + th.join(', ') : '', loi && T.c ? 'Không đọc được file Vùng: ' + loi : ''].filter(Boolean).join('\n') });
    }
  }
  async function cron(env) {
    const t = nowInfo_(), m = MOC.find(x => t.min >= x && t.min < x + 5); if (!m) return;   // ngoài 4 mốc thì không đọc D1
    const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) return chay(env, m);
    const r = await env.TU.fetch(new Request('https://trong/api/nm/trong?m=' + m, { method: 'POST', headers: { 'X-Trong': k } })); if (!r.ok) throw new Error('nm trong ' + r.status + ' ' + (await r.text()).slice(0, 150));
  }
  /** Trang Hôm nay: chỉ đọc 2 dòng kv */
  async function mini(env, s) {
    const R = Object.fromEntries((await all(env, "SELECT k,v FROM kv WHERE k IN ('nm_cfg','nm_tk')")).map(r => [r.k, js(r.v, null)])), c = R.nm_cfg, T = R.nm_tk, d = nowInfo_().date; if (!c || !T || !T.lam || d < c.tu || d > c.c) return null;
    if (s.level >= 2) { const g = tong(c, T, d); return { ql: 1, n: T.cho, chua: T.chua, c: T.c, ch: T.ch, ct: g.ct }; }
    if (!T.lam[s.name]) return { pg: 1, ct: soPg(c, d), chup: ((T.chup || {})[s.name] || {})[d] || 0 };   // PG: chỉ để trang roadshow biết đang có đợt
    const x = T.nv[s.name] || { c: 0, ch: 0, mo: 0, hen: [], tra: [] }, k = canOf(c, T.lam, s.name, d), tim = d >= c.a && d <= c.b && T.lam[s.name].indexOf(d) >= 0;
    return { c: x.c, ct: k.ct, thieu: tim ? Math.max(0, k.can - x.c) : 0, tim: tim && k.ct > 0 ? 1 : 0, hen: x.hen.filter(h => h[2] <= d), tra: x.tra, thay: (x.thay || []).filter(h => h[2] <= d), mo: d >= c.c1 ? x.mo : 0, khu: (c.ku || {})[s.name] || '' };
  }

  return {
    _cron: cron, _mini: mini, _chay: chay,
    /** NV nghỉ: chuyển nhà đang theo cho bạn khác (src/nhansu.js gọi) */
    _tinh: async env => { const c = await cfgOf(env); if (c) await tinh(env, c, { lam: true }); },

    'POST /api/nm/trong': async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); await chay(env, +new URL(req.url).searchParams.get('m')); return { ok: 1 }; },
    'GET /api/nm': async (env, req) => {
      const P = await ctx(env, req), d = nowInfo_().date, c = P.c, B = await buoiRs(env, c).catch(() => []); let T = await kvGet(env, 'nm_tk'); if (!T || !T.lam || P.ql && T.d !== d) T = await tinh(env, c);
      const L = await (P.ql ? all(env, 'SELECT * FROM nm ORDER BY tao DESC') : all(env, 'SELECT * FROM nm WHERE nv=? ORDER BY tao DESC', P.me)), nv = P.ql ? Object.keys(T.lam) : [P.me].filter(n => T.lam[n]);
      return { me: P.me, ql: P.ql, nay: d, c: { tu: c.tu, a: c.a, b: c.b, c1: c.c1, c2: c.c2, c: c.c }, u: P.ql && c.s ? SH.replace('sheets.googleapis.com/v4', 'docs.google.com') + 'd/' + c.s + '/edit' : '', sua: T.sua, gd: GD, kq: KQ, khu: P.ql ? KHU : undefined, pg: P.ql ? { n: await pgDs(env), so: c.pg == null ? 2 : +c.pg, tu: c.pgTu || c.a } : undefined,
        rs: P.ql ? B : B.filter(x => x.n.some(y => cung(y, P.me))), nv: nv.map(n => Object.assign({ n, khu: (c.ku || {})[n] || '', tay: (c.ct || {})[n] != null ? 1 : 0, lam: T.lam[n].length, nay: T.lam[n].indexOf(d) >= 0 ? 1 : 0 }, canOf(c, T.lam, n, d))), ds: L.map(view) };
    },
    /** Ảnh phát thư ngỏ: Drive riêng tư "Nhà mới / 2027-01"; duyệt xong mới mở cho ai có link xem. h = mã của tệp gốc để bắt ảnh dùng lại */
    'POST /api/nm/up': async (env, req) => {
      const P = await ctx(env, req, 0, 1), b = await body(req), m = /^data:(image\/jpeg);base64,(.+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.'); const h = /^[0-9a-f]{64}$/.test(b.h || '') ? b.h : '', vt = /^-?\d{1,2}\.\d{1,7},-?\d{1,3}\.\d{1,7}(,\d{1,5})?$/.test(b.vt || '') ? b.vt : '';
      if (h && await one(env, 'SELECT 1 x FROM nm_anh a JOIN nm ON nm.anh=a.id WHERE a.h=? LIMIT 1', h)) fail(400, 'Hình này đã dùng cho nhà khác. Mỗi nhà phải có 1 hình riêng.');
      const bin = atob(m[2]); if (bin.length > 6 * 1024 * 1024) fail(400, 'Ảnh quá lớn.'); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const G = new Ctx(env), t = nowInfo_(), k = t.date.slice(0, 7); let f = await kvGet(env, 'nm_fd');
      if (!f || f.k !== k) { f = { k, id: await google.findOrCreateFolder(G, await google.findOrCreateFolder(G, await google.rootFolder(G), 'Nhà mới'), k) }; await kvSet(env, 'nm_fd', f); }
      const id = await google.upload(G, f.id, 'nhamoi_' + MA + '_' + t.stamp + '_' + crypto.randomUUID().slice(0, 6) + '.jpg', m[1], bytes, false);
      await env.DB.prepare('INSERT INTO nm_anh(id,by_,at,h,vt) VALUES(?,?,?,?,?)').bind(id, P.by, now(), h, vt).run(); return { id };
    },
    'GET /api/nm/anh': async (env, req, u) => {
      const P = await ctx(env, req), v = await nmOf(env, P, u.searchParams.get('gd')); if (v.anh !== u.searchParams.get('id')) fail(404, 'Không có ảnh này.');
      const r = await google.gfetch(new Ctx(env), FILE + encodeURIComponent(v.anh) + '?alt=media');
      return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=604800', 'x-content-type-options': 'nosniff' } });
    },
    /** Nhà vừa thấy (chụp nhanh): các nhà bạn này chụp hôm nay */
    'GET /api/nm/thay': async (env, req) => {
      const P = await ctx(env, req, 0, 1), d = nowInfo_().date; return { me: P.me, pg: P.pg ? 1 : 0, ds: await all(env, 'SELECT id,dc,nv,st,tao FROM nm WHERE ai=? AND tao>=? ORDER BY tao DESC', P.by, Date.parse(d + 'T00:00:00+07:00')) };   // theo lúc chụp: day đổi khi NV quay lại
    },
    /** {anh, dc?, ghi?}: cần vị trí, không có vị trí thì phải ghi địa chỉ. NV chụp thì NV đó quay lại; PG, quản lý chụp thì giao cho NV cùng buổi đang ít nhà phải quay lại nhất */
    'POST /api/nm/thay': async (env, req) => {
      const P = await ctx(env, req, 0, 1), b = await body(req), c = P.c, t = nowInfo_(), d = t.date, a = await one(env, 'SELECT by_,vt FROM nm_anh WHERE id=?', String(b.anh || '')), dc0 = clean(b.dc, 160), ghi = clean(b.ghi, 200);
      if (d < c.tu || d > c.c) fail(400, 'Đợt tìm nhà mới đã hết.'); if (!a || a.by_ !== P.by) fail(400, 'Ảnh chưa tải lên xong, thử lại.'); if (!a.vt && dc0.length < 8) fail(400, 'Hình chưa có vị trí. Ghi địa chỉ nhà để quay lại được.'); if (coSdt(dc0) || coSdt(ghi)) fail(400, 'Đừng ghi SĐT khách vào đây.');
      const r = rsCua(await buoiRs(env, c), P.me, d); if (P.pg && !r) fail(403, 'PG chụp nhà vào ngày có lịch roadshow của mình.');
      if (await one(env, 'SELECT 1 x FROM nm WHERE anh=? LIMIT 1', b.anh)) fail(400, 'Hình này đã gửi rồi.');
      let T = await kvGet(env, 'nm_tk'); if (!T || !T.lam) T = await tinh(env, c);
      const V = Object.keys(T.lam), it = (x, y) => { const p = (T.nv || {})[x] || {}, q = (T.nv || {})[y] || {}; return (p.thay || []).length - (q.thay || []).length || (p.c || 0) - (q.c || 0) || x.localeCompare(y, 'vi'); };
      let nv = V.find(n => n === P.me); if (!nv) { const cb = r ? V.filter(n => r.n.some(y => cung(y, n))) : [], lam = V.filter(n => canOf(c, T.lam, n, d).ct > 0); nv = (cb.length ? cb : lam.length ? lam : V).sort(it)[0]; } if (!nv) fail(400, 'Chưa có nhân viên nào để giao nhà này.');
      const gan = a.vt ? (await all(env, "SELECT nv,dc,vt FROM nm WHERE vt!=''")).map(x => ({ nv: x.nv, dc: x.dc, m: cach(a.vt, x.vt) })).filter(x => x.m <= 20).sort((x, y) => x.m - y.m)[0] : null;
      const ls0 = them('', P.by + ' thấy nhà đang xây' + (r ? ' lúc chạy roadshow' : '') + (nv !== P.me ? ', giao ' + nv + ' quay lại' : '')), n = now(), g = gioY(n).slice(0, 5), id = 'N' + n.toString(36).toUpperCase() + crypto.randomUUID().slice(0, 3).toUpperCase(), w = { id, nv, day: d, dc: dc0 || 'Nhà thấy lúc ' + g + (r && r.w ? ', vùng ' + r.w : ''), ten: '', sdt: '', gd: '', kq: '', ghi, anh: b.anh, vt: a.vt, st: 'thay', rs: r ? r.id : '', ai: P.by, tao: n, up: n,
        ls: gan ? them(ls0, 'Cách nhà của ' + gan.nv + ' (' + gan.dc + ') ' + gan.m + ' m, xem có trùng không') : ls0 }, k = Object.keys(w);
      await env.DB.prepare('INSERT INTO nm(' + k.join(',') + ') VALUES(' + k.map(() => '?').join(',') + ')').bind(...k.map(y => w[y])).run(); const S = await tinh(env, c);
      if (nv !== P.me && ((S.nv[nv] || {}).thay || []).filter(x => x[2] === d).length === 1) await notify(env, { kind: 'nm', title: 'Nhà đang xây cần bạn quay lại', body: (P.me || 'Quản lý') + ' vừa chụp 1 nhà, giao bạn tới phát thư ngỏ, xin số chủ nhà.', url: '/#nhamoi', admin: false, staff: [nv], lap: 'nm:' + d + ':giao' });   // mỗi ngày 1 tin, không dồn theo từng nhà
      return { id, up: n, dc: w.dc, nv, st: 'thay', tho: 0, tao: n, gan };
    },
    /** Tới nhà mà chưa gặp chủ: {id, up, ly: khong | tho | hen, hen: ngày chủ hẹn, anh: hình lúc để lại thư ngỏ (lần đầu bắt buộc), dc?, ghi?, vt?: đang đứng ở đâu} */
    'POST /api/nm/vang': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), c = P.c, v = await nmOf(env, P, b.id), d = nowInfo_().date, ly = VANG[b.ly], anh = String(b.anh || ''), dc = clean(b.dc, 160), ghi = clean(b.ghi, 200), o = {}; let di = js(v.di, []) || [];
      if (+b.up !== v.up) fail(409, 'Nhà này vừa được cập nhật, tải lại trang.'); if (v.st !== 'thay') fail(400, v.st === 'het' ? 'Nhà này đã đi đủ ' + LAN + ' lần.' : 'Nhà này đã báo gặp chủ rồi.'); if (!ly) fail(400, 'Chọn vì sao chưa gặp chủ nhà.');
      if (b.ly === 'hen' && (!laNgay(b.hen) || b.hen < d || b.hen > c.c)) fail(400, 'Chọn ngày chủ nhà hẹn, tới ' + dm(c.c) + '.'); if (dc && dc.length < 8) fail(400, 'Ghi rõ địa chỉ nhà: số nhà hoặc lô, tên đường, phường.'); if (coSdt(dc) || coSdt(ghi)) fail(400, 'Địa chỉ và ghi chú sẽ lên file của Vùng, đừng ghi SĐT vào đó.');
      if (!v.tho && !anh) fail(400, 'Chụp hình lúc để lại thư ngỏ tại nhà.');
      if (!v.tho) { const a = await one(env, 'SELECT by_,vt FROM nm_anh WHERE id=?', anh); if (!a || a.by_ !== P.by) fail(400, 'Ảnh chưa tải lên xong, thử lại.'); if (anh !== v.anh && await one(env, 'SELECT 1 x FROM nm WHERE anh=? LIMIT 1', anh)) fail(400, 'Hình này đã dùng cho nhà khác.'); Object.assign(o, { anh, tho: 1, day: d }); if (a.vt) o.vt = a.vt; }
      const vt = /^-?\d{1,2}\.\d{1,7},-?\d{1,3}\.\d{1,7}/.test(b.vt || '') ? b.vt : '', m = vt && v.vt ? cach(v.vt, vt) : -1, T = (await kvGet(env, 'nm_tk')) || {}, n = now(); di = di.concat([[n, b.ly, v.nv]]); if (dc) o.dc = dc; if (ghi) o.ghi = ghi;
      const het = di.length >= LAN && b.ly !== 'hen'; o.di = JSON.stringify(di); o.st = het ? 'het' : 'thay'; o.lai = het ? '' : b.ly === 'hen' ? b.hen + ' chủ hẹn' : henLai(n, c, (T.lam || {})[v.nv]);   // chủ đã hẹn thì không bỏ dù đủ 3 lần
      o.ls = them(v.ls, P.by + ' tới lần ' + di.length + ', chưa gặp chủ: ' + ly.toLowerCase() + (m < 0 ? ', không có vị trí' : m > 150 ? ', đứng cách nhà ' + (m < 1000 ? m + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km') : ', đúng chỗ nhà') + (het ? '. Đủ ' + LAN + ' lần, thôi nhắc' : ', quay lại ' + dm(o.lai) + o.lai.slice(10)));
      await sua(env, v, o); await tinh(env, c); return view(v);
    },
    /** Thêm nhà (không có id) hoặc cập nhật. Sửa gì cũng về Chờ duyệt, file của Vùng giữ số cũ tới khi duyệt */
    'POST /api/nm/luu': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), c = P.c, d = nowInfo_().date, v = b.id ? await nmOf(env, P, b.id) : null, sdt = sdtOf(b.sdt);
      const o = { day: String(b.day || ''), dc: clean(b.dc, 160), ten: clean(b.ten, 60), sdt, gd: String(b.gd || ''), kq: String(b.kq || ''), hen: '', don: '', dt: 0, ghi: clean(b.ghi, 200), anh: String(b.anh || (v || {}).anh || '') };
      if (v && +b.up !== v.up) fail(409, 'Nhà này vừa được cập nhật, tải lại trang.');
      if (!o.anh || v && CHUA.indexOf(v.st) >= 0 && !v.tho && o.anh === v.anh) fail(400, 'Chụp hình lúc phát thư ngỏ tại nhà.'); if (!laNgay(o.day) || o.day < c.tu || o.day > d) fail(400, 'Ngày đi phải từ ' + dm(c.tu) + ' tới hôm nay.');
      if (o.dc.length < 8) fail(400, 'Ghi rõ địa chỉ nhà: số nhà hoặc lô, tên đường, phường.'); if (!sdt) fail(400, 'Nhập đủ 10 số điện thoại chủ nhà.'); if (coSdt(o.dc) || coSdt(o.ghi)) fail(400, 'Địa chỉ và ghi chú sẽ lên file của Vùng, đừng ghi SĐT khách vào đó.');
      if (GD.indexOf(o.gd) < 0) fail(400, 'Chọn nhà đang ở giai đoạn nào.'); if (KQ.indexOf(o.kq) < 0) fail(400, 'Chọn kết quả.');
      if (DANG.indexOf(o.kq) >= 0) { o.hen = String(b.hen || ''); if (o.kq === KQ[1] && !o.hen) fail(400, 'Chọn ngày hẹn chốt.'); if (o.hen && (!laNgay(o.hen) || o.hen < o.day || o.hen > addDays_(c.c, 30))) fail(400, 'Ngày hẹn chưa đúng.'); }
      if (o.kq === CHOT) { o.don = clean(b.don, 40).toUpperCase().replace(/\s/g, ''); o.dt = Math.round(+b.dt || 0); if (!/^[0-9A-Z-]{8,40}$/.test(o.don)) fail(400, 'Nhập đúng mã đơn hàng combo.'); if (o.dt < 1e5 || o.dt > 2e9) fail(400, 'Nhập đủ số tiền của đơn, ví dụ 25.000.000.'); }
      const id = v ? v.id : 'N' + now().toString(36).toUpperCase() + crypto.randomUUID().slice(0, 3).toUpperCase(), T = await all(env, 'SELECT id,nv,dc,sdt,day,don,anh FROM nm WHERE id!=?1 AND (sdt=?2 OR substr(sdt,-4)=?3 OR anh=?4 OR (?5!=\'\' AND don=?5))', id, sdt, sdt.slice(-4), o.anh, o.don), x = T.find(y => y.sdt === sdt);
      if (x) fail(400, 'SĐT này ' + (x.nv === P.me ? 'bạn' : x.nv) + ' đã báo ngày ' + dm(x.day) + ': ' + x.dc + '.'); if (T.some(y => y.anh === o.anh)) fail(400, 'Hình này đã dùng cho nhà khác. Mỗi nhà phải có 1 hình riêng.'); if (o.don && T.some(y => y.don === o.don)) fail(400, 'Mã đơn này đã báo cho nhà khác.');
      if (!v || v.anh !== o.anh) { const a = await one(env, 'SELECT by_,vt FROM nm_anh WHERE id=?', o.anh); if (!a || a.by_ !== P.by) fail(400, 'Ảnh chưa tải lên xong, thử lại.'); if (v && v.dong) fail(400, 'Nhà đã lên file của Vùng nên không đổi hình được.'); o.vt = a.vt; }
      let w;
      if (v) { const doi = Object.keys(o).filter(k => o[k] !== v[k]); if (!doi.length && v.st !== 'tra') return Object.assign(view(v), { giu: 1 }); w = await sua(env, v, Object.assign(o, { st: 'cho', ly: '', lai: '', len: 0, ls: them(v.ls, P.by + (CHUA.indexOf(v.st) >= 0 ? ' đã quay lại: ' : ' cập nhật: ') + o.kq + (o.hen ? ', hẹn ' + dm(o.hen) : '') + (o.dt ? ', ' + dot(o.dt) + 'đ' : '')) })); }
      else {
        const t = now(); w = Object.assign({ id, nv: '', vt: '', st: 'cho', ly: '', len: 0, dong: 0, gui: '', kt: '', dm: '', dmg: '', tao: t, up: t, ls: them('', P.by + ' báo nhà mới') }, o); w.nv = P.ql ? clean(b.nv, 60) || P.me : P.me;
        if ((await staffNames(env)).indexOf(w.nv) < 0) fail(400, 'Chọn nhân viên tìm được nhà này.'); const k = Object.keys(w); await env.DB.prepare('INSERT INTO nm(' + k.join(',') + ') VALUES(' + k.map(() => '?').join(',') + ')').bind(...k.map(y => w[y])).run();
      }
      const S = await tinh(env, c), t = now(); if (!P.ql && t - (S.bao || 0) > GIO) { S.bao = t; await kvSet(env, 'nm_tk', S); await toQL(env, { kind: 'nm', title: S.cho + ' nhà mới chờ duyệt', body: w.nv + ': ' + w.dc + ', ' + w.kq.toLowerCase(), url: '/#nhamoi=cho' }); }   // nhiều nhất 1 tin mỗi giờ
      return Object.assign(view(w), { trung: T.some(y => y.sdt !== sdt && y.sdt.slice(-4) === sdt.slice(-4)) ? 1 : 0 });
    },
    /** Quản lý: {id, a: duyet | ghi | tra (ly)} · Xoá: NV xoá nhà của mình khi chưa duyệt, quản lý xoá nhà chưa lên file */
    'POST /api/nm/act': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), a = String(b.a || ''), v = await nmOf(env, P, b.id), c = P.c; if (+b.up !== v.up) fail(409, 'Nhà này vừa được cập nhật, tải lại trang.');
      if (a === 'xoa') { if (v.dong || v.len) fail(400, 'Nhà đã lên file của Vùng, không xoá ở đây được.'); if (!P.ql && v.st === 'ok') fail(400, 'Nhà đã duyệt, nhờ quản lý xoá.'); await env.DB.prepare('DELETE FROM nm WHERE id=? AND up=?').bind(v.id, v.up).run(); await tinh(env, c); return { xoa: 1 }; }
      if (!P.ql) fail(403, 'Chỉ quản lý làm được việc này.');
      if (a === 'chuyen') { const n = clean(b.nv, 60), T = (await kvGet(env, 'nm_tk')) || {}; if (v.st !== 'thay') fail(400, 'Chỉ chuyển được nhà đang cần quay lại.'); if (!(T.lam || {})[n] || n === v.nv) fail(400, 'Chọn bạn khác để giao.'); await sua(env, v, { nv: n, ls: them(v.ls, P.by + ' chuyển cho ' + n) }); await tinh(env, c); await notify(env, { kind: 'nm', title: 'Nhà đang xây cần bạn quay lại', body: v.dc, url: '/#nhamoi=' + v.id, admin: false, staff: [n], force: true }); return view(v); }
      if (a === 'tra') { const ly = clean(b.ly, 200); if (v.st !== 'cho') fail(400, 'Nhà này không còn chờ duyệt.'); if (ly.length < 3) fail(400, 'Ghi cần sửa gì.'); await sua(env, v, { st: 'tra', ly, ls: them(v.ls, P.by + ' trả lại: ' + ly) }); await tinh(env, c); await notify(env, { kind: 'nm', title: 'Nhà mới cần sửa lại', body: v.dc + '\n' + ly, url: '/#nhamoi=' + v.id, admin: false, staff: [v.nv], force: true }); return view(v); }
      if (a === 'duyet') { if (v.st !== 'cho') fail(400, 'Nhà này không còn chờ duyệt.'); await sua(env, v, { st: 'ok', ly: '', ls: them(v.ls, P.by + ' duyệt') }); } else if (a !== 'ghi' || v.st !== 'ok' || v.len) fail(400, 'Nhà vừa được cập nhật, tải lại trang.');
      const r = c.s ? await len(env, c, v, P.by) : { loi: 'Chưa gắn file của Vùng.' }; await tinh(env, c, r.sua === undefined ? {} : { them: { sua: r.sua } }); return Object.assign(view(v), { loi: r.loi || '' });
    },
    /** Dòng để dán tay vào file (chỉ khi app không có quyền sửa file) */
    'GET /api/nm/dong': async (env, req) => {
      const P = await ctx(env, req, 2), L = await all(env, "SELECT * FROM nm WHERE st='ok' AND len=0 AND dong=0 ORDER BY tao"); if (!L.length) fail(400, 'Không có nhà nào chờ lên file.'); const G = new Ctx(env); let shop = MA; try { shop = (await docFile(env, P.c)).shop; } catch (e) {}
      for (const v of L.slice(0, 30)) await gj(G, FILE + v.anh + '/permissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' }) });
      return { n: Math.min(L.length, 30), t: L.slice(0, 30).map(v => { const o = oOf(v, shop); o.day = v.day.split('-').reverse().join('/'); return COT.map(([k]) => { const x = String(o[k]); return /^[=+\-@]/.test(x) ? ' ' + x : x; }).join('\t'); }).join('\n') };
    },
    'POST /api/nm/doc': async (env, req) => { const P = await ctx(env, req, 2); if (!P.c.s) fail(400, 'Chưa gắn file của Vùng.'); const r = await dongBo(env, P.c); await tinh(env, P.c, { lam: true }); return r; },
    /** Chia việc: {nv: {tên: {ct: số | null (tự tính), khu}}, bao: 1 = gửi thông báo cho NV} */
    'POST /api/nm/chia': async (env, req) => {
      const P = await ctx(env, req, 2), b = await body(req), c = P.c, T = await tinh(env, c, { lam: true }); c.ct = {}; c.ku = {}; if (b.pg != null && b.pg !== '') { if (!Number.isInteger(+b.pg) || +b.pg < 0 || +b.pg > 20) fail(400, 'Số nhà PG chụp chưa đúng.'); c.pg = +b.pg; }
      Object.keys(T.lam).forEach(n => { const x = (b.nv || {})[n] || {}; if (x.ct != null && x.ct !== '') { if (!Number.isInteger(+x.ct) || +x.ct < 0 || +x.ct > 99) fail(400, 'Chỉ tiêu của ' + n + ' chưa đúng.'); c.ct[n] = +x.ct; } const k = clean(x.khu, 160); if (k) c.ku[n] = k; });
      await kvSet(env, 'nm_cfg', c);
      if (b.bao) for (const n of Object.keys(T.lam)) { const x = canOf(c, T.lam, n, c.a); if (x.ct) await notify(env, { kind: 'nm', title: 'Bạn được giao tìm ' + x.ct + ' nhà đang xây', body: 'Từ ' + dm(c.a) + ' tới ' + dm(c.b) + (c.ku[n] ? '. Khu gợi ý: ' + c.ku[n] : '') + '. Phát thư ngỏ, chụp hình tại nhà rồi báo trong app.', url: '/#nhamoi', admin: false, staff: [n], force: true }); }
      if (b.bao && soPg(c, c.b)) { const d = nowInfo_().date, B = (await buoiRs(env, c).catch(() => [])).filter(x => x.d >= d && soPg(c, x.d)); for (const n of await pgDs(env)) { const l = B.filter(x => x.n.some(y => cung(y, n))); if (l.length) await notify(env, { kind: 'nm', title: 'Chạy roadshow nhớ chụp ' + soPg(c, c.b) + ' nhà đang xây mỗi buổi', body: 'Buổi của bạn: ' + l.map(x => dm(x.d)).join(', ') + '. Thấy nhà đang xây thì dừng xe chụp 1 tấm trong app, nhân viên sẽ quay lại gặp chủ nhà.', url: '/', admin: false, staff: [n], force: true }); } }   // PG không có lịch chạy thì không báo
      return { ok: 1 };
    },
    /** Dán link file khác: đọc thử được mới lưu */
    'POST /api/nm/link': async (env, req) => {
      const P = await ctx(env, req, 2), m = /\/spreadsheets\/d\/([\w-]{20,})/.exec(String((await body(req)).link || '')); if (!m) fail(400, 'Dán đúng link Google Sheet.'); const c = Object.assign({}, P.c, { s: m[1] });
      let D; try { D = await docFile(env, c); } catch (e) { fail(400, e.quyen ? 'Tài khoản Google của app chưa xem được file này.' : e.message); } await kvSet(env, 'nm_cfg', c); return { shop: D.shop };
    }
  };
}
