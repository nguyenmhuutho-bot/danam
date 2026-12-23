// Thông tin bảo hành gửi khách (4.49.0): NV chụp phiếu bán hàng → máy che tên + SĐT ngay trên điện thoại (public/baohanh.js) → ở đây Gemini chỉ đọc mã đơn, ngày, sản phẩm → tra hạn bảo hành trên web ĐMX → ảnh gửi Zalo.
// Bảng D1 pbh (migration 0025). Tên + SĐT người tư vấn dùng chung kv bg_nv với Báo giá. PG không dùng. Link /#pbh=<id> (không dùng #bh: đó là Bán hàng PG).
// Bảo hành, đổi trả tính từ NGÀY XUẤT HÀNG, không phải ngày mua (anh chốt 23/12): khách mua trước giao sau thì cx = 0, ảnh chưa ghi ngày hết hạn, tới ngày hẹn giao app nhắc người bán chốt ngày xuất.
// Không lưu ảnh phiếu. KHÔNG gửi tên, SĐT khách cho Gemini: ảnh nhận được đã che sẵn.
import { nowInfo_, addDays_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { dmxSearch, modelCode, strip, UA } from './chatai.js';

const now = () => Date.now(), TOI_DA = 100;
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const js = (s, d) => { try { return JSON.parse(s) || d; } catch { return d; } };
const kd = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const vn = ms => new Date(ms + 7 * 3600e3).toISOString(), gio = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7);
const sdtOf = s => String(s || '').replace(/\D/g, '').replace(/^84(?=\d{9}$)/, '0'), SDT = /^0\d{9,10}$/, MDH = /^\d{5}SO\d{11}$/;
const ngayOk = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
/** Cộng tháng, cuối tháng thì lùi về ngày cuối: 31/01 + 1 tháng = 28/02 */
export const DAU = 30;   // hàng mới: 30 ngày đầu lỗi nhà sản xuất đổi mới 1-1 (anh chốt 4.47.1)
export function congThang(d, n) { const [y, m, g] = d.split('-').map(Number), c = new Date(Date.UTC(y, m - 1 + n, 1)), cuoi = new Date(Date.UTC(c.getUTCFullYear(), c.getUTCMonth() + 1, 0)).getUTCDate(); c.setUTCDate(Math.min(g, cuoi)); return c.toISOString().slice(0, 10); }

const CAU = 'Ảnh chụp phiếu bán hàng / biên nhận thu tiền của Điện Máy Xanh (có thể bị che một phần). Trả JSON {"mdh":"","duoi":"","ngay":"YYYY-MM-DD","giao":"YYYY-MM-DD","tong":0,"sp":[{"ten":"","sl":1,"gia":0,"tien":0}]}.\n' +
  '- mdh: mã sau chữ "Phiếu Y/C", dạng 5 số + SO + 11 số (VD 01896SO26110612345), chữ O trong SO là chữ cái, còn lại là số.\n- duoi: 4 số in to cạnh mã vạch ở đầu phiếu, không có thì để trống.\n- ngay: ngày trong dòng "Ngày in".\n- giao: ngày trong dòng "Giờ giao", không có thì để trống.\n- tong: số ở dòng "Tổng tiền".\n' +
  '- sp: MỌI dòng hàng hoá theo thứ tự, gồm tên đầy đủ đúng như phiếu (giữ nguyên mã máy), sl số lượng, gia đơn giá, tien thành tiền (số nguyên đồng). Tên có thể xuống dòng thì nối lại. Kể cả dòng 0 đồng.\n' +
  'Chữ nào mờ, bị bút dạ che hoặc không chắc thì để trống hoặc 0, TUYỆT ĐỐI không đoán. Không ghi tên khách, số điện thoại, địa chỉ, tên thu ngân.';
const so = v => { const n = typeof v === 'number' ? v : +String(v == null ? '' : v).replace(/\D/g, ''); return n > 0 && n < 1e10 ? Math.round(n) : 0; };
/** Kết quả AI → { mdh, ngay (mua), xuat, cx (1 đã xuất · 0 hẹn giao sau hôm nay), sp, qua (món 0 đồng không phải phiếu: quà, dàn nóng…), bo (số dòng phiếu mua hàng đã bỏ), canh: [điều cần xem lại] } */
export function sachPhieu(r, nay) {
  r = r && typeof r === 'object' ? r : {}; const canh = []; let bo = 0;
  const mdh = clean(r.mdh, 40).toUpperCase().replace(/\s/g, '').replace(/^(\d{5})[S5]?[O0](\d{11})$/, '$1SO$2'), duoi = String(r.duoi || '').replace(/\D/g, ''), okM = MDH.test(mdh);
  if (!okM) canh.push('mdh'); else if (duoi.length === 4 && mdh.slice(-4) !== duoi) canh.push('mdh');
  let ngay = clean(r.ngay, 10); if (!ngayOk(ngay) || ngay > nay || ngay < addDays_(nay, -3650)) { ngay = ''; canh.push('ngay'); }
  let xuat = clean(r.giao, 10); if (!ngayOk(xuat) || xuat < addDays_(nay, -3650) || xuat > addDays_(nay, 366)) { xuat = ngay; canh.push('xuat'); } else if (ngay && xuat < ngay) { ngay = xuat; canh.push('ngay'); }   // phiếu in lại sau khi giao: "Ngày in" không phải ngày mua
  const L = (Array.isArray(r.sp) ? r.sp : []).slice(0, 80).map(x => ({ ten: clean(x && x.ten, 160), sl: Math.min(99, so(x && x.sl) || 1), gia: so(x && x.gia), tien: so(x && x.tien) })).filter(x => x.ten.length > 1);
  const phieu = x => /^(pmh|phieu mua hang|phieu giam gia|voucher|ma giam|coupon|phi |cong lap|van chuyen|giao hang|dich vu|goi (bao hanh|ve sinh)|bao hanh )/.test(kd(x.ten)), sp = [], qua = [], tong = so(r.tong);
  const cong = L.reduce((a, x) => a + (x.tien || x.gia * x.sl), 0); if (tong && cong !== tong) canh.push('tong');
  L.forEach(x => { if (phieu(x)) { bo++; return; } const D = x.tien || x.gia ? sp : qua, c = D.find(y => y.ten === x.ten); if (c) c.sl = Math.min(99, c.sl + x.sl); else D.push({ ten: x.ten, sl: x.sl }); });
  if (!sp.length) canh.push('sp'); return { mdh: okM ? mdh : '', ngay, xuat, cx: xuat > nay ? 0 : 1, sp: sp.slice(0, 20), qua: qua.slice(0, 10), bo, canh };
}
/** Trang sản phẩm ĐMX → { th: tháng bảo hành hãng, them: [{n, th}], dmx: đổi trả tại ĐMX, kd: điều kiện khi dùng kinh doanh } */
export function docBaoHanh(html) {
  const t = strip(html).normalize('NFC').replace(/\s+/g, ' '), th = (n, u) => +n * (/^năm/i.test(u) ? 12 : 1), them = [];
  const m = /Bảo hành chính hãng (?:[\p{L} ]{0,24}?)(\d{1,3}) (năm|tháng)/iu.exec(t) || /Bảo hành theo nhà sản xuất\s*[-–:]\s*(\d{1,3}) (năm|tháng)/iu.exec(t), chinh = m ? th(m[1], m[2]) : 0;
  const nhat = (n, v) => { if (v > 0 && v <= 300 && v !== chinh && !them.some(x => x.n === n)) them.push({ n, th: v }); };
  const nen = /bảo hành máy nén[^\d]{0,30}(\d{1,2}) (năm|tháng)/iu.exec(t), dc = /bảo hành động cơ[^\d]{0,30}(\d{1,2}) (năm|tháng)/iu.exec(t); if (nen) nhat('Máy nén', th(nen[1], nen[2])); if (dc) nhat('Động cơ', th(dc[1], dc[2]));
  const loc = /Thời gian bảo hành:? ?((?:-? ?(?:Phần điện|Bình áp|Lõi RO|Lõi lọc|Hệ thống nóng lạnh): ?\d{1,3} (?:tháng|năm) ?)+)/iu.exec(t); if (loc) for (const x of loc[1].matchAll(/(Phần điện|Bình áp|Lõi RO|Lõi lọc|Hệ thống nóng lạnh): ?(\d{1,3}) (tháng|năm)/giu)) nhat(x[1], th(x[2], x[3]));
  const k = /Nếu dùng cho hoạt động kinh doanh[^.]{0,120}?(không được bảo hành|chỉ bảo hành \d+ (?:tháng|năm))/iu.exec(t);
  const pk = />\s*(?:Thùng [^<:]{2,40} có|Trong hộp có|Phụ kiện đi kèm(?: máy)?|Phụ kiện trong hộp)\s*:?\s*(?:<[^>]+>\s*)*:?\s*([^<>]{3,160})</i.exec(String(html || '')), p = pk ? clean(pk[1].replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[.,\s]+$/, ''), 160) : '';
  return { th: chinh, them, pk: /^(không|đang cập nhật)/i.test(p) || /&#?\w+;|\d\s*(đ|₫)/.test(p) ? '' : p, dmx: /Hư gì đổi nấy \d+ (tháng|năm)/iu.test(t) ? 1 : 0, kd: k ? 'Dùng cho kinh doanh: ' + k[1].toLowerCase() + '.' : '' };
}

export function pbhRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, gemini, ADMIN_SHOW } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const isPg = async (env, n) => !!((await kvGet(env, 'pg_cfg')) || {})[n];
  const meOf = s => s.role === 'admin' ? ADMIN_SHOW : s.name, log = (g, P, s) => (g.ls ? g.ls + '\n' : '') + gio(now()) + ' ' + P.me + ' ' + s;
  const COT = 'id,nv,ten,sdt,mdh,ngay,xuat,cx,sp,gui,hoi,sua';
  async function ctx(env, req) {
    const s = await session(env, req), P = { s, me: meOf(s), ql: s.level >= 2, nay: nowInfo_().date };
    if (!P.ql && await isPg(env, s.name)) fail(403, 'Mục này dành cho nhân viên siêu thị.'); return P;
  }
  /** Xem được phiếu của người khác khi khách quay lại hỏi (đã tìm bằng đúng SĐT / mã đơn), nhưng chỉ người lập + quản lý được sửa */
  async function gOf(env, P, id, sua) { const g = await one(env, "SELECT * FROM pbh WHERE id=? AND st='mo'", String(id || '')); if (!g) fail(404, 'Không tìm thấy phiếu này.'); if (sua && !P.ql && g.nv !== P.me) fail(403, 'Phiếu này do ' + g.nv + ' lập, nhờ bạn ấy hoặc quản lý sửa.'); return g; }
  const dong = g => { const sp = js(g.sp, []); return { id: g.id, nv: g.nv, ten: g.ten, sdt: g.sdt, mdh: g.mdh, ngay: g.ngay, xuat: g.xuat, cx: g.cx, mon: sp.slice(0, 2).map(s => s.ten).join(', ') + (sp.length > 2 ? ' và ' + (sp.length - 2) + ' món' : ''), gui: g.gui, hoi: g.hoi, sua: g.sua }; };
  const oaOf = async env => clean((((await kvGet(env, 'chat_sec')) || {}).zl || {}).oaId, 30).replace(/\D/g, '');   // chỉ lấy mã OA công khai để in QR, không trả gì khác trong chat_sec
  const xem = async (env, P, g) => ({ id: g.id, chu: g.nv, cua: P.ql || g.nv === P.me, nv: { ten: g.nvt, sdt: g.nvs }, kh: { ten: g.ten, sdt: g.sdt }, mdh: g.mdh, ngay: g.ngay, xuat: g.xuat, cx: g.cx, sp: js(g.sp, []), gui: g.gui, hoi: g.hoi, sua: g.sua, nay: P.nay, oa: await oaOf(env), ls: g.ls.split('\n').filter(Boolean).reverse() });
  /** Ngày nhắc: đã xuất → 3 ngày trước khi hết 30 ngày đầu · chưa xuất → ngày hẹn giao, chưa hẹn thì 7 ngày nữa */
  const hoiOf = (xuat, cx, nay) => { if (!cx) return xuat || addDays_(nay, 7); const d = addDays_(xuat, DAU - 3); return d > nay ? d : ''; };

  /** 1 tin mỗi người mỗi ngày làm: khách sắp hết 30 ngày đầu (đổi mới 1-1) cần hỏi thăm + đơn hẹn giao tới ngày, cần chốt ngày xuất (ngày giao thì nhắc từ 17:00, qua ngày nhắc sáng) */
  async function cron(env) {
    const t = nowInfo_(); if (t.min < 540 || t.min >= 1230) return;
    const R = await all(env, "SELECT id,nv,ten,sdt,sp,xuat,cx FROM pbh WHERE hoi>'' AND hoi<=?1 AND st='mo' AND nhac<?1 AND (cx=1 AND gui>0 AND nhan<2 OR cx=0 AND nhan<5 AND (hoi<?1 OR ?2>=1020)) ORDER BY hoi LIMIT 200", t.date, t.min); if (!R.length) return;
    const het = R.filter(g => g.cx && addDays_(g.xuat, DAU) < t.date); if (het.length) await env.DB.batch(het.map(g => env.DB.prepare("UPDATE pbh SET hoi='' WHERE id=?").bind(g.id)));
    const Q = (await rosterRange(env, t.date, t.date).catch(() => ({})))[t.date] || {}, M = {}, co = new Set((await staffNames(env)).concat(ADMIN_SHOW)); R.filter(g => !het.includes(g)).forEach(g => (M[g.nv] = M[g.nv] || []).push(g));
    for (const n of Object.keys(M)) {
      const c = Q[n]; if (!co.has(n) || c && c.c !== 'W') continue; if (t.min < Math.max(540, c && c.ranges && c.ranges.length ? Math.min(...c.ranges.map(x => x[0])) + 45 : 540)) continue;
      const L = M[n], ad = n === ADMIN_SHOW, dm = x => x.slice(8) + '/' + x.slice(5, 7), cho = L.filter(g => !g.cx).length, hoi = L.length - cho;
      await env.DB.batch(L.map(g => env.DB.prepare('UPDATE pbh SET nhac=?, nhan=nhan+1 WHERE id=?').bind(t.date, g.id)));
      await notify(env, { kind: 'pbh', title: L.length === 1 ? (cho ? 'Chốt ngày xuất: ' : 'Hỏi thăm khách: ') + L[0].ten : !cho ? 'Hỏi thăm ' + hoi + ' khách sắp hết 30 ngày đổi mới' : !hoi ? 'Chốt ngày xuất cho ' + cho + ' khách' : 'Bảo hành: ' + cho + ' đơn cần chốt ngày xuất, ' + hoi + ' khách cần hỏi thăm', body: L.slice(0, 5).map(g => g.ten + ' ' + g.sdt + ' · ' + ((js(g.sp, [])[0] || {}).ten || '').slice(0, 40) + (g.cx ? ', lỗi đổi mới đến ' + dm(addDays_(g.xuat, DAU)) : g.xuat ? ', hẹn giao ' + dm(g.xuat) + ', giao rồi thì gửi ảnh có hạn bảo hành' : ', chưa có ngày giao')).join('\n') + (L.length > 5 ? '\nvà ' + (L.length - 5) + ' khách nữa' : ''), url: '/#pbh' + (L.length === 1 ? '=' + L[0].id : ''), admin: ad, staff: ad ? [] : [n], force: true, replace: true });
    }
  }
  async function mini(env, s) {
    if (s.level < 2 && await isPg(env, s.name)) return null;
    const R = await all(env, "SELECT id,ten,sp,cx FROM pbh WHERE nv=? AND hoi>'' AND hoi<=? AND (gui>0 OR cx=0) AND st='mo' ORDER BY hoi LIMIT 30", meOf(s), nowInfo_().date);
    return { n: R.length, x: R.filter(g => !g.cx).length, g: R[0] ? { id: R[0].id, ten: R[0].ten, cx: R[0].cx, mon: (js(R[0].sp, [])[0] || {}).ten || '' } : null };
  }

  return {
    _cron: cron, _mini: mini,
    'GET /api/pbh': async (env, req) => {
      const P = await ctx(env, req), o = { me: P.me, ql: P.ql, nay: P.nay, toi: ((await kvGet(env, 'bg_nv')) || {})[P.me] || null, oa: await oaOf(env) };
      o.ds = (await all(env, 'SELECT ' + COT + " FROM pbh WHERE nv=? AND (sua>? OR cx=0) AND st='mo' ORDER BY sua DESC LIMIT 80", P.me, now() - 60 * 864e5)).map(dong);
      if (P.ql) o.ca = (await all(env, 'SELECT ' + COT + " FROM pbh WHERE (sua>? OR cx=0) AND st='mo' ORDER BY sua DESC LIMIT 150", now() - 60 * 864e5)).map(dong);
      return o;
    },
    'GET /api/pbh/xem': async (env, req, url) => { const P = await ctx(env, req); return xem(env, P, await gOf(env, P, url.searchParams.get('id'))); },
    /** NV: phải gõ đủ SĐT hoặc mã đơn mới ra khách của người khác; quản lý tìm tự do */
    'GET /api/pbh/tim': async (env, req, url) => {
      const P = await ctx(env, req), q = clean(url.searchParams.get('q'), 60); if (q.length < 3) return { ds: [] };
      const s = sdtOf(q), m = q.toUpperCase().replace(/\s/g, ''), k = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
      const R = await all(env, 'SELECT ' + COT + " FROM pbh WHERE st='mo' AND (sdt=?1 OR mdh=?2 OR " + (P.ql ? '' : 'nv=?4 AND ') + "(sdt LIKE ?3 ESCAPE '\\' OR ten LIKE ?3 ESCAPE '\\' OR mdh LIKE ?3 ESCAPE '\\' OR sp LIKE ?3 ESCAPE '\\')) ORDER BY sua DESC LIMIT 40", ...(P.ql ? [s || '-', m, k] : [s || '-', m, k, P.me]));
      return { ds: R.map(dong) };
    },
    /** Khách cũ: gõ đủ SĐT là ra tên (phiếu bảo hành cũ, rồi tới báo giá) */
    'GET /api/pbh/khach': async (env, req, url) => {
      await ctx(env, req); const s = sdtOf(url.searchParams.get('sdt')); if (!SDT.test(s)) return { ten: '' };
      const g = await one(env, 'SELECT ten FROM pbh WHERE sdt=? ORDER BY sua DESC LIMIT 1', s) || await one(env, 'SELECT ten FROM bg WHERE sdt=? ORDER BY sua DESC LIMIT 1', s); return { ten: g ? g.ten : '' };
    },
    /** Báo giá khách đã chốt → điền sẵn */
    'GET /api/pbh/bg': async (env, req, url) => {
      const P = await ctx(env, req), g = await one(env, 'SELECT id,nv,ten,sdt,sp FROM bg WHERE id=?', String(url.searchParams.get('id') || '')); if (!g || !P.ql && g.nv !== P.me) fail(404, 'Không tìm thấy báo giá này.');
      const cu = await one(env, "SELECT id FROM pbh WHERE bg=? AND st='mo' LIMIT 1", g.id); return { bg: g.id, cu: cu ? cu.id : '', kh: { ten: g.ten, sdt: g.sdt }, sp: js(g.sp, []).map(s => ({ ten: s.ten, sl: Math.min(99, s.sl || 1) })) };
    },
    /** Đọc phiếu: {img: data URL đã che tên + SĐT} → mã đơn, ngày, sản phẩm */
    'POST /api/pbh/doc': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.img || '')); if (!m) fail(400, 'Ảnh chưa đúng định dạng.'); if (m[2].length > 8e6) fail(400, 'Ảnh quá lớn.');
      const k = (await kvGet(env, 'pbh_ai')) || {}, n = k.d === P.nay ? k.n : 0; if (n >= TOI_DA) fail(429, 'Hôm nay đã đọc đủ ' + TOI_DA + ' phiếu. Nhập tay giúp em nhé.');
      await kvSet(env, 'pbh_ai', { d: P.nay, n: n + 1 }); return sachPhieu((await gemini(env, CAU, m[2], m[1], 2)).r, P.nay);
    },
    /** Hạn bảo hành theo web ĐMX. Chỉ nhận trang đúng mã máy, không thấy thì trả {co:false} để người bán tự chọn */
    'GET /api/pbh/web': async (env, req, url) => {
      await ctx(env, req); const ten = clean(url.searchParams.get('ten'), 160), ma = modelCode(ten), nz = s => kd(s).replace(/[^a-z0-9]/g, ''); if (ten.length < 4) return { co: false };
      const key = 'dmx:bh:' + (ma ? nz(ma) : kd(ten).replace(/[^a-z0-9]+/g, '-')).slice(0, 90), c = await kvGet(env, key).catch(() => null); if (c && now() - c.at < 7 * 864e5) return c.r;
      let r = { co: false }, loi = 0;
      try {
        const L = await dmxSearch(ma || ten, 12), A = kd(ten).split(/[^a-z0-9.]+/).filter(x => x.length > 1);
        const p = ma ? L.find(x => nz(x.name + ' ' + x.url).includes(nz(ma))) : L.map(x => { const B = kd(x.name).split(/[^a-z0-9.]+/); return [A.filter(y => B.includes(y)).length / A.length, x]; }).filter(x => x[0] >= .85).sort((a, b) => b[0] - a[0]).map(x => x[1])[0];
        if (p) { const h = await fetch(p.url, { headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9', Accept: 'text/html' }, signal: AbortSignal.timeout(8000) }); if (!h.ok) throw new Error('ĐMX ' + h.status); const d = docBaoHanh(await h.text()); r = Object.assign({ co: !!(d.th || d.dmx || d.them.length), ten: p.name, url: p.url }, d); }
      } catch (e) { loi = 1; console.error('pbh web', ten, e.message); }
      if (!loi) await kvSet(env, key, { at: now(), r }).catch(() => {}); return loi ? { co: false, loi: 1 } : r;
    },
    /** {id?, sua, kh:{ten,sdt}, mdh, ngay, xuat, cx, sp, bg?, toi?} */
    'POST /api/pbh/luu': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), K = b.kh || {}, k = { ten: clean(K.ten, 80), sdt: sdtOf(K.sdt) }, at = now(), mdh = clean(b.mdh, 30).toUpperCase().replace(/\s/g, ''), ngay = String(b.ngay || ''), xuat = String(b.xuat || ''), cx = b.cx ? 1 : 0;
      if (k.ten.length < 2) fail(400, 'Chưa nhập tên khách.'); if (!SDT.test(k.sdt)) fail(400, 'Số điện thoại khách chưa đúng.'); if (mdh && !MDH.test(mdh)) fail(400, 'Mã đơn chưa đúng: 5 số + SO + 11 số.');
      if (!ngayOk(ngay) || ngay > P.nay || ngay < addDays_(P.nay, -3650)) fail(400, 'Ngày mua chưa đúng.'); const sp = [];
      if (cx && (!ngayOk(xuat) || xuat > P.nay)) fail(400, xuat > P.nay && ngayOk(xuat) ? 'Ngày xuất hàng chưa tới. Chưa giao thì chọn Chưa xuất.' : 'Chọn ngày xuất hàng.'); if (cx && xuat < ngay) fail(400, 'Ngày xuất hàng không thể trước ngày mua.');
      if (!cx && xuat && (!ngayOk(xuat) || xuat > addDays_(P.nay, 366))) fail(400, 'Ngày hẹn giao chưa đúng.'); if (!cx && xuat && xuat < P.nay) fail(400, 'Ngày hẹn giao đã qua. Hàng giao rồi thì chọn Đã xuất hàng, chưa giao thì chọn ngày hẹn mới.');
      for (const x of [].concat(b.sp || []).slice(0, 20)) {
        const s = { ten: clean(x && x.ten, 160), sl: Math.round(+(x && x.sl) || 1), th: Math.round(+(x && x.th) || 0), them: [].concat(x && x.them || []).map(y => ({ n: clean(y && y.n, 40), th: Math.round(+(y && y.th) || 0) })).filter(y => y.n && y.th > 0 && y.th <= 300).slice(0, 6), pk: clean(x && x.pk, 200), dmx: x && x.dmx ? 1 : 0, kd: clean(x && x.kd, 90) };
        if (s.ten.length < 2) fail(400, 'Chưa nhập tên sản phẩm thứ ' + (sp.length + 1) + '.'); if (!(s.sl >= 1 && s.sl <= 99)) fail(400, 'Số lượng của ' + s.ten + ' chưa đúng.'); if (s.th < 0 || s.th > 300) fail(400, 'Số tháng bảo hành của ' + s.ten + ' chưa đúng.'); if (!s.th && s.dmx) fail(400, 'Chọn số tháng bảo hành của ' + s.ten + '.'); sp.push(s);
      }
      if (!sp.length) fail(400, 'Chưa có sản phẩm nào.');
      const g = b.id ? await gOf(env, P, b.id, 1) : null;   // kiểm quyền trước khi lưu tên người lập
      const NV = (await kvGet(env, 'bg_nv')) || {}; let toi = NV[P.me];
      if (b.toi) { toi = { ten: clean(b.toi.ten, 60), sdt: sdtOf(b.toi.sdt) }; if (toi.ten.length < 2) fail(400, 'Nhập tên của bạn để in trên ảnh.'); if (!SDT.test(toi.sdt)) fail(400, 'Số điện thoại của bạn chưa đúng.'); NV[P.me] = toi; await kvSet(env, 'bg_nv', NV); }
      if (g) {
        if (+b.sua !== g.sua) fail(409, 'Phiếu này vừa được sửa ở máy khác, mở lại để xem bản mới.'); const nv = g.nv === P.me && toi ? toi : { ten: g.nvt, sdt: g.nvs }, doi = g.xuat !== xuat || g.cx !== cx;   // đổi mốc tính bảo hành thì ảnh đã gửi không còn đúng → tính là chưa gửi
        await env.DB.prepare('UPDATE pbh SET nvt=?,nvs=?,ten=?,sdt=?,mdh=?,ngay=?,xuat=?,cx=?,sp=?,hoi=?,gui=?,nhac=\'\',nhan=0,sua=?,ls=? WHERE id=? AND sua=?').bind(nv.ten, nv.sdt, k.ten, k.sdt, mdh, ngay, xuat, cx, JSON.stringify(sp), doi ? hoiOf(xuat, cx, P.nay) : g.hoi, doi ? 0 : g.gui, at, log(g, P, 'sửa' + (g.gui ? ' sau khi gửi khách' : '')), g.id, g.sua).run(); return xem(env, P, await gOf(env, P, g.id));
      }
      if (!toi) fail(400, 'Nhập tên và số điện thoại của bạn để in trên ảnh.');
      const id = 'W' + at.toString(36).toUpperCase() + crypto.randomUUID().slice(0, 3).toUpperCase();
      await env.DB.prepare('INSERT INTO pbh(id,nv,nvt,nvs,ten,sdt,mdh,ngay,xuat,cx,sp,bg,hoi,tao,sua,ls) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id, P.me, toi.ten, toi.sdt, k.ten, k.sdt, mdh, ngay, xuat, cx, JSON.stringify(sp), clean(b.bg, 20), hoiOf(xuat, cx, P.nay), at, at, gio(at) + ' ' + P.me + ' lập').run();
      return xem(env, P, await gOf(env, P, id));
    },
    'POST /api/pbh/gui': async (env, req) => { const P = await ctx(env, req), b = await body(req), g = await gOf(env, P, b.id); if (!g.gui) await env.DB.prepare('UPDATE pbh SET gui=?, ls=? WHERE id=? AND gui=0').bind(now(), log(g, P, 'gửi khách'), g.id).run(); return { ok: true }; },
    /** {id, a}: xuat = chốt ngày xuất {ngay} · hoi = đã hỏi thăm khách · bo = xoá phiếu */
    'POST /api/pbh/act': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), g = await gOf(env, P, b.id, 1);
      if (b.a === 'xuat') {
        const d = String(b.ngay || ''); if (g.cx) fail(409, 'Phiếu này đã chốt ngày xuất rồi.'); if (!ngayOk(d) || d > P.nay) fail(400, 'Ngày xuất hàng chưa đúng.'); if (d < g.ngay) fail(400, 'Ngày xuất hàng không thể trước ngày mua.');
        await env.DB.prepare("UPDATE pbh SET xuat=?, cx=1, gui=0, hoi=?, nhac='', nhan=0, sua=?, ls=? WHERE id=? AND cx=0").bind(d, hoiOf(d, 1, P.nay), now(), log(g, P, 'chốt ngày xuất ' + d.slice(8) + '/' + d.slice(5, 7)), g.id).run(); return xem(env, P, await gOf(env, P, g.id));
      }
      if (b.a === 'hoi') { await env.DB.prepare("UPDATE pbh SET hoi='', ls=? WHERE id=?").bind(log(g, P, 'đã hỏi thăm khách'), g.id).run(); return xem(env, P, await gOf(env, P, g.id)); }
      if (b.a === 'bo') { await env.DB.prepare("UPDATE pbh SET st='bo', hoi='', ls=? WHERE id=?").bind(log(g, P, 'xoá phiếu'), g.id).run(); return { ok: true }; } fail(400, 'Thao tác không hợp lệ.');
    }
  };
}
