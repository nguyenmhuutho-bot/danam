// Cuối ca (app 4.52.0, anh duyệt 24/12; trước là "Chốt ca"): 4 bảng việc cuối ngày, ai tới lượt chỉ thấy bảng của mình.
//  kho, tn = Kho, Thu ngân: ai có tên trong tổ và có Ca 6 (21–22h) thì chịu trách nhiệm, cả tổ làm chung 1 bảng.
//  ld, ha  = Leader ngày (người trực BCNB - MXH), Leader hình ảnh (2 bạn 8NTTT đi làm hôm đó, chung 1 bảng): lấy từ Phân công, thay màn nộp ảnh Leader cũ.
//            Nộp được cả ngày, Leader hình ảnh: hạn chót chung (22:30). Leader ngày: 30 phút sau khi hết ca, muộn nhất bằng hạn chót chung.
// Bảng D1 (migration 0026): cca_viec, cca_bang, cca_anh. Cài đặt + danh sách việc: kv cca_cfg (quản lý sửa trong app). Đã nhắc: kv cca_sent.
// Việc "Chưa" tự chuyển sang hôm sau tới khi xong (trừ việc có nt = chỉ tính trong ngày). Kho, Thu ngân trễ KHÔNG ghi vi phạm; Leader trễ thì b4.js ghi lúc 23:00.
// Ảnh: chụp ngay bằng máy ảnh (public/chotca.js), chặn ảnh đã nộp, ảnh mờ / tối, máy đọc nội dung (Gemini, bật tắt ở cfg.ai), quản lý xem lại.
import { Ctx, nowInfo_, addDays_, isoDow_, toMin_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { getConfig_, daysRecs_ } from './gas/staff.js';
import * as google from './google.js';

export const BP = { ld: 'Leader ngày', ha: 'Leader hình ảnh', kho: 'Kho', tn: 'Thu ngân' };
const BPS = Object.keys(BP), TO = ['kho', 'tn'], LDR = { ld: 'mxh', ha: 'img' };   // LDR: bảng Leader ↔ khoá trong Phân công
/* id · t tên · nh nhóm · g ghi chú · a số ảnh ít nhất (0 = không cần) · k 1 = được chọn Không có · l lịch ('' mỗi ngày | 'w:1,4' thứ 2, thứ 5 | 'm:25' ngày 25)
   q 1 = xong thì báo quản lý duyệt · ai máy đọc ảnh ('' | pos | kho) · hd hướng dẫn dài · tu ngày thêm việc
   mh 1 = nhận ảnh chụp màn hình trong ngày (không gửi máy đọc) · nt 1 = chỉ tính trong ngày, Chưa thì không theo sang hôm sau
   lk nút kèm theo: pop In popup giá · chat Tin nhắn khách (tự ghi còn mấy khách chờ) · anh ảnh vệ sinh cả team nộp hôm nay
      jc Jobcard cần xử lý: app tự đếm theo jobcard.js, về 0 là tự Xong, còn máy thì phải xử lý hết hoặc chọn Chưa kèm lý do */
const DS = {
  ld: [
    { id: 'l1', nh: 'Trong ngày', t: 'Mail BCNB', g: 'Xử lý hết mail rồi chụp màn hình hộp thư', a: 1, mh: 1 },
    { id: 'l2', nh: 'Trong ngày', t: 'Trả lời hết khách Facebook, Zalo', g: 'Chụp màn hình tin nhắn đã trả lời', a: 1, mh: 1, lk: 'chat' },
    { id: 'l3', nh: 'Trong ngày', t: 'Truyền thông MXH', nt: 1 }
  ],
  ha: [
    { id: 'h1', nh: 'Tổng quan siêu thị', t: 'Mặt tiền', a: 1, nt: 1 },
    { id: 'h2', nh: 'Tổng quan siêu thị', t: 'Quầy', a: 1, nt: 1 },
    { id: 'h3', nh: 'Tổng quan siêu thị', t: 'Điện thoại, phụ kiện', a: 1, nt: 1 },
    { id: 'h4', nh: 'Tổng quan siêu thị', t: 'Gia dụng', a: 1, nt: 1 },
    { id: 'h5', nh: 'Tổng quan siêu thị', t: 'Điện máy', a: 1, nt: 1 },
    { id: 'h6', nh: 'Kiểm tra', t: 'Nhắc xử lý chỗ sai 8NTTT', g: 'Không có chỗ sai thì cũng chọn Xong' },
    { id: 'h7', nh: 'Kiểm tra', t: 'Hình ảnh team báo hôm nay đã đạt', g: 'Xem ảnh vệ sinh team nộp. Có ảnh chưa đạt thì chọn Chưa, ghi tên bạn đó', nt: 1, lk: 'anh' }
  ],
  kho: [
    { id: 'k1', nh: 'Chứng từ', t: 'Nhập hàng NCC', k: 1 },
    { id: 'k2', nh: 'Hàng hoá', t: 'Xuất chuyển kho (Ctrl + K)', k: 1 },
    { id: 'k3', nh: 'Hàng hoá', t: 'Tick nhận phiếu chuyển kho (Ctrl + P)', g: 'Không quá 48 giờ từ khi nhận hàng', k: 1 },
    { id: 'k4', nh: 'Hàng hoá', t: 'Tick nhận hàng nhập trả (Ctrl + Shift + N)', k: 1 },
    { id: 'k14', nh: 'Bảo hành', t: 'Jobcard cần xử lý', g: 'App tự đếm theo sheet, xử lý hết thì tự Xong', k: 1, nt: 1, lk: 'jc' },
    { id: 'k5', nh: 'Bảo hành', t: 'JC chưa trả khách', g: 'DSC và nội bộ', k: 1 },
    { id: 'k6', nh: 'Bảo hành', t: 'Đổi code hàng ICT', g: 'Hàng sửa xong chuyển ĐSD', k: 1 },
    { id: 'k7', nh: 'Bảo hành', t: 'Hàng trạng thái Lỗi', g: 'Đổ tồn, tạo JC, xuất chuyển kho', k: 1 },
    { id: 'k8', nh: 'Bảo hành', t: 'Kiểm tra JC, XCK', k: 1 },
    { id: 'k9', nh: 'Bảo hành', t: 'Jobcard không quá 24 giờ', g: 'Tạo bill chuyển', k: 1 },
    { id: 'k10', nh: 'Bảo hành', t: 'Upload hình máy cũ', g: 'Xong thì app báo quản lý duyệt', k: 1, q: 1 },
    { id: 'k13', nh: 'Kho bãi', t: 'Tắt laptop' }
  ],
  tn: [
    { id: 't1', nh: 'Cuối ngày', t: 'Giao dịch lỗi', g: 'Có lỗi thì chụp lại, không có thì chọn Không có', a: 1, k: 1 },
    { id: 't2', nh: 'Cuối ngày', t: 'Đơn đã thu tiền, chưa xuất', g: 'Đổ đơn từ đầu tháng, nhắc bạn có đơn quá thời gian xuất', k: 1 },
    { id: 't3', nh: 'Cuối ngày', t: 'Tổng kết POS', g: 'Máy báo không có giao dịch: cà thẻ 1đ rồi tổng kết lại (POS VCB)', a: 1, ai: 'pos' },
    { id: 't4', nh: 'Cuối ngày', t: 'In giá, in popup ngày mai', k: 1, lk: 'pop' },
    { id: 't5', nh: 'Cuối ngày', t: 'Niêm phong tiền, két sắt', g: 'Tem ghi ngày và chữ ký rồi mới chụp', a: 1 },
    { id: 't6', nh: 'Cuối ngày', t: 'Dọn dẹp quầy nhân viên' },
    { id: 't7', nh: 'Cuối ngày', t: 'Tắt laptop' },
    { id: 't8', nh: 'Định kỳ', t: 'Xuất phụ kiện lỗi, tạo bill chuyển kho 16', g: 'Khi trên 5 sản phẩm', l: 'w:1,4', k: 1 },
    { id: 't9', nh: 'Định kỳ', t: 'Đổ nợ khuyến mãi', l: 'w:1' },
    { id: 't10', nh: 'Định kỳ', t: 'Xuất miếng dán lỗi tháng', l: 'm:25', k: 1 }
  ]
};
const DEF = { tu: '2026-12-24', mo: '21:00', nhac: '21:30', han: '22:30', ai: 0, nguoi: { kho: [], tn: [] } };
const LICH_RE = /^$|^w:[1-7](,[1-7]){0,6}$|^m:([1-9]|[12]\d|3[01])$/, GIO_RE = /^([01]\d|2[0-3]):[0-5]\d$/, ID_RE = /^[\w-]{10,80}$/;
const NHO = 31, MAX_ANH = 8, TUOI = 10 * 60000, HET = 300;   // NHO: nhìn lại bao nhiêu ngày để biết việc còn tồn · HET: 05:00 mới sang ngày mới

const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const vn = ms => new Date(ms + 7 * 3600e3).toISOString();
const hm = ms => vn(ms).slice(11, 16);
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
const gp = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const cach = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z'));
const js = (s, v) => { try { return JSON.parse(s) || v; } catch { return v; } };

/** Ngày làm việc hiện tại + số phút tính từ 0 giờ ngày đó (00:30 = ngày hôm trước, phút 1470) */
export function ngayLam(t) { t = t || nowInfo_(); return t.min < HET ? { d: addDays_(t.date, -1), min: t.min + 1440 } : { d: t.date, min: t.min }; }
/** Ngày tới lịch gần nhất tính tới ngày d */
export function denLich(l, d) {
  if (!l) return d;
  const v = l.slice(2);
  if (l[0] === 'w') { const W = v.split(',').map(Number); for (let i = 0; i < 7; i++) { const x = addDays_(d, -i); if (W.indexOf(isoDow_(x)) >= 0) return x; } return ''; }
  const o = (y, m) => { const c = new Date(Date.UTC(y, m, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1, Math.min(+v, c))).toISOString().slice(0, 10); };
  const y = +d.slice(0, 4), m = +d.slice(5, 7), a = o(y, m);
  return a <= d ? a : m === 1 ? o(y - 1, 12) : o(y, m - 1);
}
/** Việc nào hiện trong ngày d. xong[id] = ngày gần nhất (trước d) đã Xong / Không có */
export function viecNgay(ds, d, tu, xong) {
  return ds.filter(v => {
    if (v.tu && d < v.tu) return false;
    if (!v.l) return true;
    const h = denLich(v.l, d); if (h === d) return true;
    return !!h && h >= (v.tu && v.tu > tu ? v.tu : tu) && !((xong[v.id] || '') >= h);   // tới lịch mà chưa xong thì theo sang hôm sau
  });
}
export const ham = (a, b) => { if (!a || !b || a.length !== 16 || b.length !== 16) return 99; let n = 0; for (let i = 0; i < 16; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1; } } return n; };

/* ---------- máy đọc ảnh ---------- */
const CAU = {
  pos: 'Ảnh này phải là phiếu giấy TỔNG KẾT (settlement, batch report, báo cáo kết toán) in ra từ máy POS quẹt thẻ ngân hàng. Trả JSON {"phieu":true,"ro":true,"ngay":"YYYY-MM-DD","tid":""}.\n' +
    '- phieu: true nếu đúng là phiếu tổng kết của máy POS; hoá đơn bán hàng, biên lai 1 giao dịch, màn hình điện thoại hoặc vật khác thì false.\n- ro: true nếu đọc được chữ và số trên phiếu.\n- ngay: ngày in trên phiếu; không thấy hoặc không chắc thì để trống, KHÔNG đoán.\n- tid: mã máy (Terminal ID, TID), không thấy thì để trống.',
  kho: 'Ảnh này phải là kho hàng của cửa hàng điện máy sau khi dọn dẹp cuối ngày. Trả JSON {"kho":true,"loi":true,"gon":true,"ly":""}.\n' +
    '- kho: true nếu trong ảnh là khu kho có kệ hoặc thùng hàng.\n- loi: true nếu lối đi còn trống để đi lại; false nếu bị thùng hàng, xe đẩy, đồ đạc chắn.\n- gon: false nếu thấy rác, thùng rách, đồ vứt bừa bộn trên sàn.\n- ly: khi loi hoặc gon là false, ghi rất ngắn thấy gì, dưới 12 từ, tiếng Việt có dấu.'
};
/** Kết quả máy đọc → {loi: vì sao chưa đạt ('' = đạt), luu: phần giữ lại}. d = ngày làm việc, nay = ngày thật (chụp sau 0 giờ thì phiếu có thể ghi ngày mới) */
export function chamAnh(k, r, d, nay) {
  r = r || {};
  if (k === 'pos') {
    if (r.phieu !== true) return { loi: 'Máy không thấy phiếu tổng kết POS trong ảnh' };
    const ng = isDay(r.ngay) ? r.ngay : '', luu = { ngay: ng, tid: clean(r.tid, 20) };
    if (r.ro === false || !ng) return { loi: 'Máy không đọc được ngày trên phiếu, chụp gần và rõ hơn', luu };
    return { loi: ng === d || ng === nay ? '' : 'Phiếu ghi ngày ' + dm(ng) + '/' + ng.slice(0, 4) + ', không phải hôm nay', luu };
  }
  const ly = clean(r.ly, 100);
  if (r.kho !== true) return { loi: 'Máy không nhận ra kho hàng trong ảnh' };
  return { loi: r.loi === false ? 'Lối đi còn bị chắn' + (ly ? ': ' + ly : '') : r.gon === false ? 'Kho chưa gọn' + (ly ? ': ' + ly : '') : '' };
}

export function ccaRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, toQL, gemini, duties, choKhach, jobcard } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();

  async function cfgOf(env) {
    const c = (await kvGet(env, 'cca_cfg')) || {}, o = Object.assign({}, DEF, c);
    o.nguoi = Object.assign({ kho: [], tn: [] }, c.nguoi); o.ds = Object.assign({}, DS, c.ds);
    return o;
  }
  const lich1 = async (env, d) => (await rosterRange(env, d, d).catch(() => ({})))[d] || {};
  /** Leader ngày d theo Phân công (đã bỏ người OFF, báo nghỉ): {ld: [tên], ha: [tên]} */
  async function leadOf(env, d) {
    let L = []; try { L = await duties(env, d); } catch (e) { console.warn('cca lead', e && e.message); }
    const o = {}; Object.keys(LDR).forEach(b => { o[b] = L.filter(x => x.k === LDR[b]).map(x => x.n); }); return o;
  }
  /** Giờ của 1 bảng: Kho, Thu ngân theo cài đặt · Leader gửi được cả ngày. Hình ảnh: hạn chót chung, không theo ca (phải chờ ảnh vệ sinh của team) · Leader ngày: hết ca + 30 phút, nhắc trước hạn 1 giờ */
  function gioOf(cfg, b, ng, day) {
    if (!LDR[b]) return { mo: cfg.mo, nhac: cfg.nhac, han: cfg.han };
    if (b === 'ha') return { mo: '', nhac: cfg.nhac, han: cfg.han };
    const E = ng.map(n => day[n] && day[n].c === 'W' && day[n].ranges.length ? Math.max(...day[n].ranges.map(r => r[1])) + 30 : 1440), h = Math.min(toMin_(cfg.han), E.length ? Math.max(...E) : 1440);
    return { mo: '', nhac: gp(Math.max(0, h - 60)), han: gp(h) };
  }
  /** Ai trong tổ Kho / Thu ngân chịu trách nhiệm hôm đó: người của tổ có Ca 6; không ai có Ca 6 thì người về trễ nhất; chưa có lịch thì cả tổ */
  function truc(cfg, bp, day, nghi) {
    const L = (cfg.nguoi[bp] || []).filter(n => !(nghi && nghi[n])), co = L.filter(n => day[n]); if (!co.length) return L;
    const lam = co.filter(n => day[n].c === 'W' && day[n].ranges.length), c6 = lam.filter(n => day[n].cas.indexOf(6) >= 0);
    if (c6.length || !lam.length) return c6;
    const het = n => Math.max(...day[n].ranges.map(r => r[1])), mx = Math.max(...lam.map(het));
    return lam.filter(n => het(n) === mx);
  }
  /** Ai đã báo nghỉ đột xuất trong ngày */
  async function nghiOf(env, d) { const o = {}; (await all(env, "SELECT json_extract(c,'$[1]') n FROM rows WHERE sheet='Log' AND d=? AND json_extract(c,'$[2]')='nghi'", d)).forEach(x => { o[x.n] = 1; }); return o; }

  /** Lịch + nghỉ + Leader của 1 ngày, rồi từng bảng: co = hôm đó có bảng này, ng = ai chịu trách nhiệm, g = giờ */
  const nen = async (env, d) => { const [day, nghi, lead] = await Promise.all([lich1(env, d), nghiOf(env, d), leadOf(env, d)]); return { day, nghi, lead }; };
  const ca1 = (cfg, N, b) => { const ng = LDR[b] ? N.lead[b] : truc(cfg, b, N.day, N.nghi); return { co: !!(LDR[b] ? ng : cfg.nguoi[b]).length, ng, g: gioOf(cfg, b, ng, N.day) }; };
  const cua = (cfg, lead, me) => me ? BPS.filter(b => (LDR[b] ? lead[b] : cfg.nguoi[b]).indexOf(me) >= 0) : [];

  /** bps = bảng của tôi hôm nay (tổ của tôi, hoặc tôi là Leader) */
  async function ctx(env, req) {
    const s = await session(env, req), cfg = await cfgOf(env), me = s.role === 'admin' ? '' : s.name, ql = s.level >= 2, L = ngayLam();
    return { s, cfg, me, by: me || 'ADMIN', ql, bps: cua(cfg, me ? await leadOf(env, L.d) : {}, me), L };
  }
  const bpOf = (P, b) => { b = String(b || ''); if (!BP[b] || P.bps.indexOf(b) < 0) fail(403, LDR[b] ? 'Hôm nay bạn không phải ' + BP[b] + '.' : 'Chỉ người của tổ ' + (BP[b] || '') + ' làm được.'); return b; };

  /** Trọn bảng 1 tổ trong 1 ngày: việc cần làm, đã tick gì, ảnh, còn tồn từ khi nào */
  async function bang(env, cfg, bp, d, N) {
    const C = ca1(cfg, N, bp), [R, A, G, K, JC] = await Promise.all([
      all(env, 'SELECT * FROM cca_viec WHERE bp=? AND day>=? AND day<=? ORDER BY day', bp, addDays_(d, -NHO), d),
      all(env, 'SELECT id,vid,by_,at,co,soat,ly FROM cca_anh WHERE day=? AND bp=? AND bo=0 ORDER BY at', d, bp),
      one(env, 'SELECT nv,at,tre FROM cca_bang WHERE bp=? AND day=?', bp, d),
      bp === 'ld' && d === ngayLam().d ? khach(env) : null, jcNay(env, cfg, bp, d)
    ]);
    const cu = {}, nay = {}, xong = {};
    R.forEach(r => { if (r.day === d) nay[r.vid] = r; else { cu[r.vid] = r; if (r.st === 'x' || r.st === 'k') xong[r.vid] = r.day; } });
    const D = viecNgay(cfg.ds[bp], d, cfg.tu, xong).filter(v => jcCo(v, d, nay));
    Object.keys(nay).filter(id => !D.some(v => v.id === id)).forEach(id => D.push({ id, t: nay[id].ten || id, nh: 'Việc đã bỏ khỏi danh sách' }));
    const ds = D.map(v => {
      const Z = v.lk === 'jc' ? JC : null, r = jcSt(Z, nay[v.id] || {}, G), p = cu[v.id], h = v.l ? denLich(v.l, d) : d;
      const tu = v.nt ? '' : r.st === 'c' && r.tu ? r.tu : p && p.st === 'c' ? p.tu || p.day : h < d ? h : '';
      return { id: v.id, nh: v.nh || '', t: v.t, g: v.g || '', a: v.a || 0, k: v.k ? 1 : 0, l: v.l || '', lk: v.lk || '', hd: v.hd || '', mh: v.mh ? 1 : 0, nt: v.nt ? 1 : 0, cho: v.lk === 'chat' && K !== null ? K : undefined, jc: Z || undefined, st: r.st || '', nv: r.nv || '', at: r.at || 0, ghi: r.ghi || '', ls: r.ls ? r.ls.split('\n').reverse() : [],
        ton: tu && tu < d ? { tu, n: cach(tu, d), ly: p && p.st === 'c' ? p.ghi : '' } : null, anh: A.filter(x => x.vid === v.id).map(x => ({ id: x.id, by: x.by_, at: x.at, co: x.co, soat: x.soat.split('|')[0], ai: x.soat.split('|')[1] || '', ly: x.ly })) };
    });
    return { bp, t: BP[bp], ds, n: ds.length, x: ds.filter(v => v.st).length, chua: ds.filter(v => v.st === 'c').length, gui: G || null, nguoi: C.ng, ld: LDR[bp] ? 1 : 0, mo: C.g.mo, han: C.g.han };
  }
  /* Jobcard cần xử lý: số lấy thẳng từ jobcard.js nên chỉ có của hôm nay; các ngày trước chỉ còn dòng đã lưu lúc bấm Gửi */
  const jcNay = async (env, cfg, bp, d) => { if (d !== ngayLam().d || !cfg.ds[bp].some(v => v.lk === 'jc')) return null; try { return await jobcard(env); } catch (e) { console.warn('cca jc', e && e.message); return null; } };
  const jcCo = (v, d, nay) => v.lk !== 'jc' || d === ngayLam().d || !!(nay[v.id] || {}).st;
  /** Về 0 thì tự Xong; còn máy thì chỉ tính khi đã chọn Chưa. Báo cáo gửi rồi mà có máy mới thì vẫn giữ Xong */
  const jcSt = (J, r, gui) => !J || gui && r.st === 'x' ? r : !J.n ? Object.assign({}, r, { st: 'x', ghi: '', tu: '' }) : r.st === 'c' ? r : Object.assign({}, r, { st: '' });
  /** Số khách Facebook, Zalo đang chờ trả lời (null = chưa kết nối kênh nào) */
  const khach = async env => { try { return await choKhach(env); } catch (e) { console.warn('cca khach', e && e.message); return null; } };
  /** Ảnh vệ sinh cả team nộp trong ngày d + ai đi làm mà chưa nộp */
  async function teamAnh(env, d) {
    const G = new Ctx(env), c = await getConfig_(G), R = (await daysRecs_(G, c, d, d, { sang: [], chieu: [] }))[d] || {}, ds = [], chua = [];
    c.staff.forEach(n => { const r = R[n] || {}, v = r.vesinh; if (v && v.files.length) ds.push({ n, at: v.upd || v.time, files: v.files }); else if (!r.nghi && !r.stk) chua.push(n); });
    return { d, ds, chua, so: ds.reduce((a, x) => a + x.files.length, 0) };
  }
  /** Bản nhẹ cho trang Hôm nay + cron: chỉ đếm (không đọc lại 31 ngày) */
  async function dem(env, cfg, bp, d) {
    const P = cfg.ds[bp].filter(v => v.l).map(v => v.id), [R, G, JC, X] = await Promise.all([
      all(env, 'SELECT vid,st,ghi FROM cca_viec WHERE bp=? AND day=?', bp, d), one(env, 'SELECT nv,at,tre FROM cca_bang WHERE bp=? AND day=?', bp, d), jcNay(env, cfg, bp, d),
      P.length ? all(env, "SELECT vid, MAX(day) m FROM cca_viec WHERE bp=? AND vid IN (" + P.map(() => '?').join(',') + ") AND day>=? AND day<? AND st IN ('x','k') GROUP BY vid", bp, ...P, addDays_(d, -NHO), d) : []]);
    const xong = {}, st = {}; X.forEach(r => { xong[r.vid] = r.m; }); R.forEach(r => { st[r.vid] = r; });
    if (JC) cfg.ds[bp].filter(v => v.lk === 'jc').forEach(v => { st[v.id] = jcSt(JC, st[v.id] || {}, G); });
    const D = viecNgay(cfg.ds[bp], d, cfg.tu, xong).filter(v => jcCo(v, d, st)), con = D.filter(v => !(st[v.id] || {}).st);
    return { bp, t: BP[bp], n: D.length, x: D.length - con.length, con: con.map(v => v.t), chua: D.filter(v => (st[v.id] || {}).st === 'c').map(v => ({ t: v.t, ly: st[v.id].ghi })), lai: con.filter(v => st[v.id] && v.lk !== 'jc').length, gui: G || null };
  }
  const canXem = (env, d) => all(env, "SELECT bp,vid FROM cca_anh WHERE day>=? AND day<=? AND bo=0 AND co!='' AND soat=''", addDays_(d, -2), d);
  /** Ảnh quản lý cần xem trong 3 ngày: ảnh có cờ trước, rồi mỗi ngày bốc 2 ảnh ngẫu nhiên (theo mã Drive nên cố định, xem rồi không bốc thêm) */
  async function dsXem(env, cfg, d) {
    const R = await all(env, 'SELECT id,bp,day,vid,by_,at,co,soat FROM cca_anh WHERE day>=? AND day<=? AND bo=0', addDays_(d, -2), d), ng = {};
    R.filter(x => !x.co).sort((a, b) => a.id.slice(-8) < b.id.slice(-8) ? -1 : 1).forEach(x => { (ng[x.day] = ng[x.day] || []).length < 2 && ng[x.day].push(x.id); });
    return R.filter(x => !x.soat && (x.co || ng[x.day].indexOf(x.id) >= 0)).sort((a, b) => (b.co ? 1 : 0) - (a.co ? 1 : 0) || b.at - a.at)
      .map(x => ({ id: x.id, bp: x.bp, day: x.day, t: (cfg.ds[x.bp].find(v => v.id === x.vid) || { t: 'Việc đã bỏ' }).t, by: x.by_, at: x.at, co: x.co }));
  }

  /* ---------- máy đọc ảnh: chờ tối đa 20 giây, lỗi thì vẫn cho nộp + gắn cờ ---------- */
  async function soi(env, k, mime, b64, d) {
    try {
      const g = await Promise.race([gemini(env, CAU[k], b64, mime, 2), new Promise((_, no) => setTimeout(() => no(new Error('quá 20 giây')), 20000))]);
      return chamAnh(k, g.r, d, nowInfo_().date);
    } catch (e) { console.warn('cca ai', e && e.message); return { hong: 1 }; }
  }

  const link = bp => '/#chotca=' + bp;   // không dùng /#cc…: b4.js hiểu là Chuyên cần
  const tatTin = async (env, bp) => {   // gửi xong thì gỡ tin nhắc của tổ
    const L = await all(env, "SELECT id FROM notifs WHERE at>? AND kind='cca' AND url=? AND to_admin=0", now() - 864e5, link(bp));
    if (L.length) await env.DB.batch(L.flatMap(x => [env.DB.prepare('DELETE FROM nstat WHERE nid=?').bind(x.id), env.DB.prepare('DELETE FROM notifs WHERE id=?').bind(x.id)]));
  };

  /* ---------- cron 5 phút: mỗi bảng nhắc trước hạn 1 lần, trễ thì báo người của bảng + quản lý ---------- */
  async function cron(env) {
    const t = nowInfo_(); if (t.min < 8 * 60) return;
    const cfg = await cfgOf(env), d = t.date; if (d < cfg.tu) return;
    let S = (await kvGet(env, 'cca_sent')) || {}; if (S.d !== d) S = { d, k: [] };
    const N = await nen(env, d);
    for (const bp of BPS) {
      const c = ca1(cfg, N, bp), h = toMin_(c.g.han), k = (t.min < h ? 'n:' : 'q:') + bp; if (!c.co || t.min < toMin_(c.g.nhac) || t.min >= h + 60 || S.k.indexOf(k) >= 0) continue;
      S.k.push(k); await kvSet(env, 'cca_sent', S);   // ghi trước khi gửi: lỗi giữa chừng cũng không gửi 2 lần
      const x = await dem(env, cfg, bp, d); if (x.gui) continue;
      const con = x.con.length ? 'Còn ' + x.con.length + ' việc: ' + x.con.slice(0, 5).join(', ') + (x.con.length > 5 ? '…' : '') : 'Đã tick đủ, chưa bấm Gửi báo cáo';
      const tin = (title, bd, k) => c.ng.length ? notify(env, { kind: 'cca', gom: { k, t: 'Cuối ca ' + x.t, h: c.g.han }, title, body: bd, url: link(bp), admin: false, staff: c.ng, force: true, lap: 'cca:' + bp + ':' + d }) : 0;
      if (t.min < h) await tin('Cuối ca ' + x.t + ' trước ' + c.g.han, con + '.', 'han');
      else {
        await tin('Trễ hạn Cuối ca ' + x.t, con + '. Làm xong và gửi ngay.', 'tre');
        await toQL(env, { kind: 'cca', title: x.t + ' chưa gửi Cuối ca', body: con + '\n' + (LDR[bp] ? 'Leader: ' + c.ng.join(', ') : 'Ca tối: ' + (c.ng.map(short).join(', ') || 'không có ai')), url: link(bp) + '_' + d }, true);
      }
    }
  }
  /** Cho Phân công (phancong.js): 2 bảng Leader ngày d. du = [{k, n}] → {mxh: {han, x, n, gui, tre}, img: …} */
  async function leader(env, d, du) {
    const cfg = await cfgOf(env), L = ngayLam(), o = {}; if (d < cfg.tu) return o;
    const day = await lich1(env, d);
    for (const b of Object.keys(LDR)) {
      const ng = du.filter(x => x.k === LDR[b]).map(x => x.n); if (!ng.length) continue;
      const x = await dem(env, cfg, b, d), han = gioOf(cfg, b, ng, day).han;
      o[LDR[b]] = { bp: b, han, x: x.x, n: x.n, chua: x.chua.length, gui: x.gui, tre: x.gui ? !!x.gui.tre : d < L.d || d === L.d && L.min >= toMin_(han) };
    }
    return o;
  }

  /* ---------- số cho trang Hôm nay, Việc sai, báo cáo sáng ---------- */
  async function mini(env, s) {
    const cfg = await cfgOf(env), L = ngayLam(), me = s.role === 'admin' ? '' : s.name, ql = s.level >= 2; if (L.d < cfg.tu) return null;
    const lead = await leadOf(env, L.d), B = ql ? BPS.filter(b => (LDR[b] ? lead[b] : cfg.nguoi[b]).length) : cua(cfg, lead, me); if (!B.length) return null;
    const N = { day: await lich1(env, L.d), lead }, o = { ql, han: cfg.han, d: L.d, min: L.min, bang: [], xem: 0 };   // bang rỗng = thuộc tổ mà tối nay không có ca
    for (const b of B) {
      const c = ca1(cfg, N, b); if (!ql && c.ng.indexOf(me) < 0) continue; const x = await dem(env, cfg, b, L.d);
      o.bang.push({ bp: b, t: x.t, ld: LDR[b] ? 1 : 0, ng: c.ng, han: c.g.han, mo: c.g.mo, n: x.n, x: x.x, chua: x.chua.length, lai: x.lai, gui: x.gui ? x.gui.at : 0, tre: L.min >= toMin_(c.g.han) && !x.gui ? 1 : 0 });
    }
    if (ql) o.xem = (await canXem(env, L.d)).length;
    return o;
  }
  async function sai(env) {
    const cfg = await cfgOf(env), L = ngayLam(), out = [], N = await nen(env, L.d); let Q = null;
    for (const b of BPS) {
      const c = ca1(cfg, N, b); let d = c.co && L.min >= toMin_(c.g.han) ? L.d : '', ng = c.ng;
      if (!d && L.min < 12 * 60) { d = addDays_(L.d, -1); if (d < cfg.tu) continue; Q = Q || await nen(env, d); const q = ca1(cfg, Q, b); if (!q.co) continue; ng = q.ng; }   // chưa gửi đêm qua thì còn hiện tới 12 giờ trưa
      if (!d || d < cfg.tu) continue;
      const x = await dem(env, cfg, b, d); if (x.gui) continue;
      out.push({ k: 'cca', t: x.t + ' chưa gửi Cuối ca' + (d === L.d ? '' : ' hôm qua'), v: x.x + '/' + x.n, sub: (LDR[b] && ng.length ? ng.join(', ') + ' · ' : '') + (x.con.length ? 'Còn: ' + x.con.slice(0, 3).join(', ') + (x.con.length > 3 ? '…' : '') : 'Tick đủ, chưa bấm gửi'), go: 'q_cca', id: b + '_' + d });
    }
    const X = await canXem(env, L.d); if (X.length) out.push({ k: 'cca', t: 'Ảnh Cuối ca cần xem', v: X.length, sub: X.map(x => BP[x.bp]).filter((x, i, a) => a.indexOf(x) === i).join(', '), go: 'q_cca' });
    return out;
  }
  /** Dòng cho báo cáo 07:30: kết quả Cuối ca tối qua */
  async function bc(env, d) {
    const cfg = await cfgOf(env), out = []; if (d < cfg.tu) return out;
    const N = await nen(env, d);
    for (const b of BPS) {
      const c = ca1(cfg, N, b); if (!c.co) continue; const x = await dem(env, cfg, b, d);
      out.push('Cuối ca ' + x.t + (LDR[b] ? ' (' + c.ng.join(', ') + ')' : '') + ': ' + (x.gui ? 'gửi ' + hm(x.gui.at) + (x.gui.tre ? ' (trễ)' : '') : 'KHÔNG gửi, mới tick ' + x.x + '/' + x.n) + (x.chua.length ? ' · chưa xong: ' + x.chua.map(v => v.t + ' (' + v.ly + ')').join(', ') : '') + (x.gui && x.lai ? ' · ' + x.lai + ' việc chưa chụp lại ảnh' : x.gui && !x.chua.length ? ' · đủ việc' : ''));
    }
    const X = await canXem(env, d); if (X.length) out.push('Ảnh Cuối ca cần xem: ' + X.length);
    return out;
  }

  /** Bảng còn sửa được không: chưa gửi thì được; gửi rồi chỉ làm tiếp việc Chưa / việc bị yêu cầu chụp lại */
  async function moKhoa(env, P, bp, id) {
    if (P.L.d < P.cfg.tu) fail(400, 'Cuối ca trên app bắt đầu từ ngày ' + dm(P.cfg.tu) + '.');
    const N = await nen(env, P.L.d), r = N.day[P.me]; if (r && r.c !== 'W') fail(400, 'Hôm nay lịch của bạn là nghỉ, không làm Cuối ca được.');
    const B = await bang(env, P.cfg, bp, P.L.d, N), v = B.ds.find(x => x.id === id); if (!v) fail(400, 'Hôm nay không có việc này.');
    if (B.gui && (v.st === 'x' || v.st === 'k')) fail(400, 'Báo cáo đã gửi lúc ' + hm(B.gui.at) + ', không sửa việc đã xong được nữa.');
    return { B, v };
  }
  const dong = (v, s) => (v.ls.length ? v.ls.slice().reverse().join('\n') + '\n' : '') + hm(now()) + ' ' + s;
  const TT = { x: 'Xong', c: 'Chưa', k: 'Không có' };
  const xemBang = async (env, P, d) => {
    const N = await nen(env, d), L = P.ql ? BPS.filter(b => ca1(P.cfg, N, b).co) : cua(P.cfg, N.lead, P.me), B = await Promise.all(L.map(b => bang(env, P.cfg, b, d, N)));
    const r = N.day[P.me], lam = d === P.L.d && d >= P.cfg.tu && !(r && r.c !== 'W');
    return { d, nay: P.L.d, min: P.L.min, now: now(), tu: P.cfg.tu, mo: P.cfg.mo, han: P.cfg.han, ai: P.cfg.ai ? 1 : 0, me: P.me, ql: P.ql, bang: B.map(b => Object.assign(b, { lam: lam && P.bps.indexOf(b.bp) >= 0 })), trong: TO.every(b => !P.cfg.nguoi[b].length), xem: P.ql ? await dsXem(env, P.cfg, P.L.d) : [] };
  };

  return {
    _cron: cron, _mini: mini, _sai: sai, _bc: bc, _leader: leader,

    'GET /api/cca': async (env, req, url) => {
      const P = await ctx(env, req); let d = url.searchParams.get('d') || P.L.d; if (!isDay(d) || d > P.L.d) d = P.L.d;
      return xemBang(env, P, d);
    },
    /** Tick 1 việc: {bp, id, st: x|c|k, ghi} */
    'POST /api/cca/viec': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), bp = bpOf(P, b.bp), st = String(b.st || ''), { B, v } = await moKhoa(env, P, bp, String(b.id || ''));
      if (!TT[st]) fail(400, 'Chọn Xong, Chưa hoặc Không có.');
      if (st === 'k' && !v.k) fail(400, 'Việc này ngày nào cũng phải làm, không chọn Không có được.');
      if (v.jc && st !== 'c') fail(400, v.jc.n ? 'Còn ' + v.jc.n + ' Jobcard chưa xử lý. Xử lý hết, hoặc chọn Chưa và ghi lý do.' : 'Không còn Jobcard nào, app đã tự tính Xong.');
      const ghi = clean(b.ghi, 200); if (st === 'c' && ghi.length < 3) fail(400, 'Ghi lý do chưa xong.');
      if (st === 'x' && v.a) {
        if (v.anh.some(x => x.soat === 'lai')) fail(400, 'Còn ảnh quản lý yêu cầu chụp lại.');
        if (v.anh.length < v.a) fail(400, 'Cần ' + v.a + ' ảnh, mới có ' + v.anh.length + '.');
      }
      const d = P.L.d, tu = st === 'c' ? v.ton ? v.ton.tu : d : ''; let tuGhi = '';   // app tự ghi thêm số thật lúc bấm Xong
      if (st === 'x' && v.lk === 'chat') { const n = await khach(env); if (n !== null) tuGhi = n ? 'Còn ' + n + ' khách đang chờ' : 'Không còn khách nào chờ'; }
      if (st === 'x' && v.lk === 'anh') { const T = await teamAnh(env, d); tuGhi = T.so ? T.so + ' ảnh của ' + T.ds.length + ' bạn' + (T.chua.length ? ', chưa nộp: ' + T.chua.join(', ') : '') : 'Lúc này chưa bạn nào nộp ảnh vệ sinh'; }
      const luu = (tuGhi && ghi ? ghi + '. ' + tuGhi : tuGhi || ghi).slice(0, 300);
      await env.DB.prepare('INSERT INTO cca_viec(bp,day,vid,ten,st,nv,at,ghi,tu,ls) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(bp,day,vid) DO UPDATE SET ten=excluded.ten, st=excluded.st, nv=excluded.nv, at=excluded.at, ghi=excluded.ghi, tu=excluded.tu, ls=excluded.ls')
        .bind(bp, d, v.id, v.t, st, P.me, now(), luu, tu, dong(v, P.me + ': ' + TT[st] + (luu ? ' (' + luu + ')' : ''))).run();
      const q = (P.cfg.ds[bp].find(x => x.id === v.id) || {}).q;
      if (st === 'x' && q && v.st !== 'x') await toQL(env, { kind: 'cca', title: v.t + ': chờ duyệt', body: short(P.me) + ' báo đã làm xong lúc ' + hm(now()) + (ghi ? '. ' + ghi : ''), url: link(bp) + '_' + d }).catch(e => console.warn('cca q', e && e.message));
      if (B.gui && st !== 'c') await tatTin(env, bp);
      return xemBang(env, P, d);
    },
    /** 1 ảnh vừa chụp: {bp, id, img, h, sha, tuoi (ms từ lúc chụp), co[], van} → {id} hoặc {chua: vì sao chưa đạt} (chưa lưu, chụp lại; lần 2 gửi van:1 thì lưu + gắn cờ) */
    'POST /api/cca/up': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), bp = bpOf(P, b.bp), { v } = await moKhoa(env, P, bp, String(b.id || '')), d = P.L.d;
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.');
      if (!v.a) fail(400, 'Việc này không cần ảnh.');
      if (v.mh) { if (!(+b.tuoi >= -TUOI && now() - +b.tuoi >= Date.parse(d + 'T00:00:00+07:00'))) fail(400, 'Ảnh này không phải chụp trong hôm nay. Chọn ảnh khác.'); }
      else if (!(+b.tuoi >= -TUOI && +b.tuoi <= TUOI)) fail(400, 'Ảnh này không phải vừa chụp. Mở máy ảnh và chụp lại.');
      const h = /^[0-9a-f]{16}$/.test(b.h || '') ? b.h : '', sha = /^[0-9a-f]{64}$/.test(b.sha || '') ? b.sha : ''; if (!h || !sha) fail(400, 'Ảnh chưa đọc xong, chụp lại nhé.');
      const cu = await one(env, 'SELECT id,bp,day,vid,by_,bo,soat FROM cca_anh WHERE sha=? ORDER BY at DESC LIMIT 1', sha);
      if (cu) { if (!cu.bo && !cu.soat && cu.bp === bp && cu.day === d && cu.vid === v.id && cu.by_ === P.me) return { id: cu.id };   // mạng chập chờn gửi lại đúng ảnh đó
        fail(400, 'Ảnh này đã nộp ngày ' + dm(cu.day) + ' rồi. Chụp ảnh mới.'); }
      if (v.anh.filter(x => x.soat !== 'lai').length >= MAX_ANH) fail(400, 'Mỗi việc tối đa ' + MAX_ANH + ' ảnh.');
      const co = [].concat(b.co || []).map(x => clean(x, 160)).filter(Boolean).slice(0, 4);
      // chỉ so với các ngày trước: 2 phiếu POS cùng tối trông rất giống nhau, không phải nộp lại ảnh cũ
      let gan = 99, ng = ''; (await all(env, 'SELECT h,day FROM cca_anh WHERE bp=? AND vid=? AND day>=? AND day<?', bp, v.id, addDays_(d, -45), d)).forEach(x => { const k = ham(h, x.h); if (k < gan) { gan = k; ng = x.day; } });
      if (gan <= 1 && !v.mh) fail(400, 'Ảnh giống hệt ảnh ngày ' + dm(ng) + '. Đổi góc và chụp lại.');
      if (gan <= (v.mh ? 0 : 3)) co.push('Rất giống ảnh ngày ' + dm(ng));
      if (b.van && !co.length) co.push('Máy báo chưa đạt, nhân viên vẫn nộp');
      const loai = P.cfg.ai && !v.mh ? (P.cfg.ds[bp].find(x => x.id === v.id) || {}).ai : ''; let doc = null;
      if (CAU[loai] && !b.van) {
        doc = await soi(env, loai, m[1], m[2], d);
        if (doc.loi) return { chua: doc.loi };
        if (doc.hong) co.push('Máy chưa đọc được ảnh này');
        const tid = doc.luu && doc.luu.tid;
        if (tid && (await all(env, 'SELECT ai FROM cca_anh WHERE day=? AND bp=? AND vid=? AND bo=0', d, bp, v.id)).some(x => (js(x.ai, {}).tid || '') === tid)) co.push('Trùng máy POS với ảnh trước (TID ' + tid + ')');
      }
      const bin = atob(m[2]); if (bin.length > 6 * 1024 * 1024) fail(400, 'Ảnh quá lớn.');
      const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const G = new Ctx(env), k = d.slice(0, 7); let f = await kvGet(env, 'cca_fd');
      if (!f || f.k !== k) { f = { k, id: await google.findOrCreateFolder(G, await google.findOrCreateFolder(G, await google.rootFolder(G), 'Cuối ca'), k) }; await kvSet(env, 'cca_fd', f); }
      const id = await google.upload(G, f.id, d + '_' + bp + '_' + v.id + '_' + nowInfo_().stamp + '_' + crypto.randomUUID().slice(0, 4) + '.jpg', m[1], bytes, false);
      await env.DB.batch([
        env.DB.prepare("UPDATE cca_anh SET bo=1 WHERE day=? AND bp=? AND vid=? AND bo=0 AND soat LIKE 'lai|%'").bind(d, bp, v.id),   // ảnh mới thay ảnh bị yêu cầu chụp lại
        env.DB.prepare('INSERT INTO cca_anh(id,bp,day,vid,by_,at,h,sha,co,ai) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(id, bp, d, v.id, P.me, now(), h, sha, co.join(' · ').slice(0, 400), doc && doc.luu ? JSON.stringify(doc.luu) : '')]);
      return { id, co: co.join(' · ') };
    },
    /** Bỏ 1 ảnh chưa gửi (người trong tổ) */
    'POST /api/cca/bo': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), a = await one(env, 'SELECT * FROM cca_anh WHERE id=? AND bo=0', String(b.id || '')); if (!a || a.day !== P.L.d) fail(404, 'Không có ảnh này.');
      const bp = bpOf(P, a.bp), { v } = await moKhoa(env, P, bp, a.vid); if (a.soat.startsWith('ok')) fail(400, 'Quản lý đã duyệt ảnh này.');
      const L = [env.DB.prepare('UPDATE cca_anh SET bo=1 WHERE id=?').bind(a.id)];
      if (v.st === 'x' && v.anh.length - 1 < v.a) L.push(env.DB.prepare("UPDATE cca_viec SET st='', ls=? WHERE bp=? AND day=? AND vid=?").bind(dong(v, P.me + ': bỏ ảnh'), bp, a.day, a.vid));
      await env.DB.batch(L);
      return xemBang(env, P, P.L.d);
    },
    'POST /api/cca/gui': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), bp = bpOf(P, b.bp), d = P.L.d; if (d < P.cfg.tu) fail(400, 'Cuối ca trên app bắt đầu từ ngày ' + dm(P.cfg.tu) + '.');
      const N = await nen(env, d), r = N.day[P.me]; if (r && r.c !== 'W') fail(400, 'Hôm nay lịch của bạn là nghỉ, không gửi được.');
      const B = await bang(env, P.cfg, bp, d, N); if (B.gui) fail(400, short(B.gui.nv) + ' đã gửi lúc ' + hm(B.gui.at) + '.');
      if (B.mo && P.L.min < toMin_(B.mo)) fail(400, 'Từ ' + B.mo + ' mới gửi được báo cáo Cuối ca.');
      const con = B.ds.filter(v => !v.st); if (con.length) fail(400, 'Còn ' + con.length + ' việc chưa chọn: ' + con.slice(0, 3).map(v => v.t).join(', ') + '.');
      const jc0 = B.ds.filter(v => v.jc && !v.jc.n); if (jc0.length) await env.DB.batch(jc0.map(v => env.DB.prepare("INSERT INTO cca_viec(bp,day,vid,ten,st,nv,at,ghi,tu,ls) VALUES(?,?,?,?,'x',?,?,?,'',?) ON CONFLICT(bp,day,vid) DO UPDATE SET st='x', ghi=excluded.ghi, tu='', ls=excluded.ls").bind(bp, d, v.id, v.t, P.me, now(), 'Còn 0 Jobcard', dong(v, 'Còn 0 Jobcard cần xử lý'))));
      await env.DB.prepare('INSERT INTO cca_bang(bp,day,nv,at,tre) VALUES(?,?,?,?,?) ON CONFLICT(bp,day) DO NOTHING').bind(bp, d, P.me, now(), P.L.min >= toMin_(B.han) ? 1 : 0).run();
      await tatTin(env, bp);
      return xemBang(env, P, d);
    },
    /** Quản lý xem lại ảnh: {id, ok:1} đúng · {id, ok:0, ly} không đạt (còn trong ngày thì tổ phải chụp lại) */
    'POST /api/cca/soat': async (env, req) => {
      const P = await ctx(env, req), b = await body(req); if (!P.ql) fail(403, 'Chỉ quản lý duyệt ảnh.');
      const a = await one(env, 'SELECT * FROM cca_anh WHERE id=? AND bo=0', String(b.id || '')); if (!a) fail(404, 'Không có ảnh này, tải lại trang.');
      const ly = clean(b.ly, 200), nay = a.day === P.L.d; if (!b.ok && ly.length < 3) fail(400, 'Ghi ảnh sai chỗ nào.');
      const L = [env.DB.prepare('UPDATE cca_anh SET soat=?, ly=? WHERE id=?').bind((b.ok ? 'ok|' : 'lai|') + P.by + '|' + now(), b.ok ? '' : ly, a.id)];
      if (!b.ok && nay) L.push(env.DB.prepare("UPDATE cca_viec SET st='', ls=ls||? WHERE bp=? AND day=? AND vid=?").bind('\n' + hm(now()) + ' ' + P.by + ': yêu cầu chụp lại (' + ly + ')', a.bp, a.day, a.vid));
      await env.DB.batch(L);
      if (!b.ok) { const v = P.cfg.ds[a.bp].find(x => x.id === a.vid) || { t: 'Cuối ca' }; await notify(env, { kind: 'cca', title: (nay ? 'Chụp lại ảnh: ' : 'Ảnh ngày ' + dm(a.day) + ' không đạt: ') + v.t, body: ly, url: link(a.bp), admin: false, staff: [a.by_], force: true }); }
      return xemBang(env, P, a.day);
    },
    'GET /api/cca/anh': async (env, req, url) => {
      const P = await ctx(env, req), id = String(url.searchParams.get('id') || ''), a = ID_RE.test(id) ? await one(env, 'SELECT bp,day,by_ FROM cca_anh WHERE id=?', id) : null; if (!a) fail(404, 'Không có ảnh này.');
      if (!P.ql && a.by_ !== P.me && (LDR[a.bp] ? (await leadOf(env, a.day))[a.bp] : P.cfg.nguoi[a.bp]).indexOf(P.me) < 0) fail(403, 'Bạn không xem được ảnh này.');
      const r = await google.gfetch(new Ctx(env), 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media');
      return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
    },
    /** Ảnh vệ sinh cả team trong ngày, cho Leader hình ảnh xác nhận (và quản lý) */
    'GET /api/cca/team': async (env, req, url) => {
      const P = await ctx(env, req); let d = url.searchParams.get('d') || P.L.d; if (!isDay(d) || d > P.L.d) d = P.L.d;
      if (!P.ql && (await leadOf(env, d)).ha.indexOf(P.me) < 0) fail(403, 'Chỉ Leader hình ảnh của ngày này xem được.');
      return teamAnh(env, d);
    },
    'GET /api/cca/cfg': async (env, req) => {
      const P = await ctx(env, req); if (!P.ql) fail(403, 'Chỉ quản lý xem cài đặt.');
      const pg = (await kvGet(env, 'pg_cfg')) || {}, q = ((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n));
      return { cfg: P.cfg, nv: (await staffNames(env)).filter(n => !pg[n] && q.indexOf(n) < 0), key: !!(await kvGet(env, 'gemini_key')) };
    },
    /** Lưu phần gửi lên: {nguoi} · {mo, nhac, han} · {ai} · {bp, ds: [việc]} */
    'POST /api/cca/cfg': async (env, req) => {
      const P = await ctx(env, req), b = await body(req); if (!P.ql) fail(403, 'Chỉ quản lý sửa cài đặt.');
      const c = (await kvGet(env, 'cca_cfg')) || {};
      if (b.nguoi) { const N = await staffNames(env); c.nguoi = {}; TO.forEach(k => { c.nguoi[k] = [].concat(b.nguoi[k] || []).map(String).filter((n, i, a) => N.indexOf(n) >= 0 && a.indexOf(n) === i); }); }
      if (b.han) { ['mo', 'nhac', 'han'].forEach(k => { if (!GIO_RE.test(b[k] || '')) fail(400, 'Giờ chưa đúng.'); }); if (!(b.mo <= b.nhac && b.nhac < b.han)) fail(400, 'Thứ tự phải là: được gửi, nhắc, rồi tới hạn chót.'); if (b.nhac < '18:00' || b.han > '23:30') fail(400, 'Giờ nhắc từ 18:00, hạn chót không quá 23:30.'); c.mo = b.mo; c.nhac = b.nhac; c.han = b.han; }
      if (b.ai !== undefined) { if (b.ai && !(await kvGet(env, 'gemini_key'))) fail(400, 'Chưa có key Gemini. Nhập ở Menu › Cài đặt › Gemini AI.'); c.ai = b.ai ? 1 : 0; }
      if (b.ds) {
        const bp = String(b.bp || ''); if (!BP[bp] || !Array.isArray(b.ds) || !b.ds.length || b.ds.length > 40) fail(400, 'Danh sách việc chưa đúng.');
        const cu = {}; P.cfg.ds[bp].forEach(v => { cu[v.id] = v; }); const dung = {};
        c.ds = Object.assign({}, c.ds, { [bp]: b.ds.map(x => {
          const o = cu[x.id], t = clean(x.t, 90); if (t.length < 3) fail(400, 'Tên việc quá ngắn.'); if (!LICH_RE.test(x.l || '')) fail(400, 'Lịch của "' + t + '" chưa đúng.');
          const id = o && !dung[x.id] ? x.id : 'v' + now().toString(36) + crypto.randomUUID().slice(0, 4); dung[id] = 1;
          const v = { id, nh: clean(x.nh, 40) || 'Việc khác', t }, g = clean(x.g, 160), hd = String(x.hd || '').normalize('NFC').trim().slice(0, 4000), a = Math.max(0, Math.min(MAX_ANH, Math.round(+x.a || 0)));
          if (g) v.g = g; if (a) v.a = a; if (x.k) v.k = 1; if (x.l) v.l = x.l; if (x.q) v.q = 1; if (a && CAU[x.ai]) v.ai = x.ai; if (['pop', 'chat', 'anh', 'jc'].indexOf(x.lk) >= 0) v.lk = x.lk; if (a && x.mh) v.mh = 1; if (x.nt) v.nt = 1; if (hd) v.hd = hd;
          const tu = o ? o.tu : P.L.d; if (tu) v.tu = tu; return v;
        }) });
      }
      await kvSet(env, 'cca_cfg', c);
      return { cfg: await cfgOf(env) };
    }
  };
}
