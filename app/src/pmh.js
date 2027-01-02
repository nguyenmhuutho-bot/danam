// Phiếu mua hàng trong app (coupon giờ vàng, thay GAS phieu/). Giao diện: public/pmh.js (window.PMH5).
// Nguồn mã: mail portal "MÃ COUPON ÁP DỤNG CHO ...", quản lý dán cả mail. Mã CHỈ nằm trong D1 (bảng pmh, migration 0048), không đưa vào repo.
// Cả đợt dùng chung, cấp mã ngày cũ nhất trước; 06:00 thứ 2 là ẩn hết. Mã nhập vào APPOS xong mới ra đơn nên lấy theo SĐT khách (cột don = SĐT 10 số): mỗi SĐT 1 mã mỗi loại trong 1 đợt (chỉ mục pmh_don, migration 0055, chặn cả khi 2 máy bấm cùng lúc).
// kv: pmh_hd {t, at, by} hướng dẫn + lỗi APPOS chép từ mail · pmh_nhac ngày đã báo quản lý thiếu mã.
// Dò mail: tiện ích Chrome mở portal đọc (src/mwgmail.js). Thứ 6 từ 07:30 dò ĐÚNG 1 lượt, không có thì báo quản lý, quản lý bấm Dò mail để dò lại; không tự lặp.
// kv pmh_do {ngay, at, by, st: mo|xong, dang: mã máy, may: {mã máy: {ten, at, kq}}, moi, n, loi, kq: co|khong}: máy này không thấy thì máy khác đang mở thử tiếp, hết máy thì chốt.
import { nowInfo_, isoDow_ } from './gas/core.js';

const GIO = 36e5, NGAY = 864e5, VN = 7 * GIO, now = () => Date.now(), vn = ms => new Date(ms + VN).toISOString();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 200);
const kd = s => clean(s, 500).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const che = (s, a, b) => s.length <= a + b ? '••••' : s.slice(0, a) + '••••' + s.slice(-b);
const sdtOf = s => String(s || '').replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0');
/** Mã lấy trước bản 4.148 còn ghi mã đơn, hoàn trả vẫn nhập mã đơn. Bỏ được sau 04/01/2027. */
const laDon = s => /^01896SO/i.test(s);

/** 06:00 thứ 2 gần nhất SAU lúc ms (giờ VN) */
export function hetSau(ms) {
  const d0 = Date.parse(vn(ms).slice(0, 10) + 'T06:00:00+07:00'), w = new Date(ms + VN).getUTCDay(); let t = d0 + ((8 - w) % 7) * NGAY;
  return t > ms ? t : t + 7 * NGAY;
}
/** Mã ghi ngày nào thì hết 06:00 thứ 2 kế tiếp (ghi đúng thứ 2 thì tới thứ 2 tuần sau) */
export const hetCua = ngay => hetSau(Date.parse(ngay + 'T12:00:00+07:00'));

const DAU = /Ngày\s*\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{4}\s*:?\s*Mã\s*Coupon/gi;
const DONG = /^Ngày\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})\s*:?\s*Mã\s*Coupon\s*(\d*)\s*[-–—]?\s*dùng\s*cho\s*(.+)\s*:\s*([A-Z0-9][A-Z0-9-]{4,})(?=[\s.,;)]|$)/i;
/** Nội dung mail → { ma: [{ngay, stt, loai, ma}], loi: [dòng giống dòng mã mà không đọc được], hd: phần chữ còn lại, gia: {loai: giá bán} } */
export function docMail(text) {
  const t = String(text || '').normalize('NFC').replace(/\r/g, '').replace(/[\u00a0\t]/g, ' '), vt = [...t.matchAll(DAU)].map(m => m.index), ma = [], loi = [], co = new Set(); let hd = vt.length ? t.slice(0, vt[0]) : t;
  vt.forEach((a, i) => {
    const doan = t.slice(a, vt[i + 1]), L = doan.split('\n'); let g = '', k = 0, m = null;
    for (; k < Math.min(L.length, 4) && !m; k++) { g = clean(g + ' ' + L[k], 400); const x = DONG.exec(g); if (x && x[6] === x[6].toUpperCase()) m = x; }   // trình duyệt có thể ngắt 1 dòng mã thành vài dòng
    const ngay = m && m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    if (!m || isNaN(Date.parse(ngay)) || new Date(ngay).toISOString().slice(0, 10) !== ngay) { loi.push(clean(L[0], 160)); hd += '\n' + L.slice(1).join('\n'); return; }
    hd += '\n' + (g.slice(m[0].length).trim() ? g.slice(m[0].length).trim() + '\n' : '') + L.slice(k).join('\n');
    if (!co.has(m[6])) { co.add(m[6]); ma.push({ ngay, stt: +m[4] || 0, loai: clean(m[5], 120), ma: m[6] }); }
  });
  // mail thật: chỉ giữ từ "LƯU Ý QUAN TRỌNG" tới trước danh sách mã (bỏ lời chào, bảng mã hàng, danh sách người nhận)
  const sx = /DÀNH CHO SIÊU THỊ\s*:?\s*\(([\d,;\s]+)\)/i.exec(t), khac = !!sx && !sx[1].split(/\D+/).includes('1896');
  const d0 = hd.search(/\*{0,3}\s*LƯU Ý QUAN TRỌNG/i), h1 = d0 >= 0 ? hd.slice(d0) : hd, d1 = h1.search(/^\s*(lstUser|PMH NÀY DÀNH CHO)/im), hx = d1 > 0 ? h1.slice(0, d1) : h1;
  const toan = hd; hd = hx;
  const gon = s => s.split('\n').map(x => x.replace(/ +/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim(); hd = gon(hd).slice(0, 6000);
  // giá bán: dòng (hoặc dòng liền sau) có tên sản phẩm và đúng 1 số tiền; thấy nhiều số khác nhau thì để trống cho quản lý nhập
  const H = gon(toan).split('\n').filter(Boolean), gia = {}, tien = s => [...s.matchAll(/(?<![\d.,])(\d{1,3}(?:[.,]\d{3})+)(?![\d.,]*\d)/g)].map(x => +x[1].replace(/\D/g, '')).filter(x => x >= 1000);
  for (const loai of new Set(ma.map(x => x.loai))) {
    const s = new Set(), k = kd(loai); H.forEach((d, i) => { if (!kd(d).includes(k)) return; const a = tien(d); (a.length ? a : tien(H[i + 1] || '')).forEach(x => s.add(x)); });
    gia[loai] = s.size === 1 ? [...s][0] : 0;
  }
  return { ma, loi, hd, gia, khac };
}

export function pmhRoutes(H) {
  const { session, body, kvGet, kvSet, fail, staffNames, toQL, ADMIN_SHOW } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [], one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first(), chay = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
  const ten = s => s.role === 'admin' ? ADMIN_SHOW : s.name;
  const ghi = (env, r, viec, by, x) => chay(env, 'INSERT INTO pmh_ls(at,pid,viec,nv,by_,don,ghi) VALUES(?,?,?,?,?,?,?)', now(), r.id, viec, r.nv, by, r.don, clean(x, 200));
  const hien = (r, me, ql) => { const own = r.nv === me, x = own || ql; return { id: r.id, own, xem: x, ma: x ? r.ma : che(r.ma, 3, 2), don: x ? r.don : che(r.don, laDon(r.don) ? 7 : 0, 3), loai: r.loai, ngay: r.ngay, gia: r.gia, nv: r.nv, at: r.at, st: r.st }; };

  async function man(env, s) {
    const het = hetSau(now()), me = ten(s), ql = s.level >= 2;
    const [L, D, hd] = await Promise.all([
      all(env, "SELECT loai, MAX(gia) gia, COUNT(*) tong, SUM(st='') con, MIN(ngay) tu, MAX(ngay) den FROM pmh WHERE het=? GROUP BY loai ORDER BY loai", het),
      all(env, "SELECT * FROM pmh WHERE het=? AND st!='' ORDER BY nv=? DESC, at DESC LIMIT 150", het, me), kvGet(env, 'pmh_hd')]);
    const tu = L.map(x => x.tu).sort()[0] || '', den = L.map(x => x.den).sort().pop() || '';
    const d = ql ? await kvGet(env, 'pmh_do') : null;
    return { now: now(), het, tu, den, ql, me, do: d ? { st: d.st, at: d.at, may: d.dang ? (d.may[d.dang] || {}).ten : '', chu: d.st === 'xong' ? ketQua(d) : '' } : null, loai: L.map(x => ({ loai: x.loai, gia: x.gia, tong: x.tong, con: x.con })), ds: D.map(r => hien(r, me, ql)), hd: L.length && hd ? hd.t : '' };
  }
  /** Cấp 1 mã: 1 câu lệnh duy nhất nên 2 máy bấm cùng lúc không ra trùng mã */
  async function cap(env, me, loai, don) {
    const het = hetSau(now()), t = await one(env, 'SELECT MIN(ngay) d FROM pmh WHERE het=?', het), nay = nowInfo_().date;
    if (!t || !t.d) fail(400, 'Chưa có PMH tuần này.'); if (t.d > nay) fail(400, 'Đợt này bắt đầu từ ' + t.d.slice(8) + '/' + t.d.slice(5, 7) + '.');
    let r; try { r = await one(env, "UPDATE pmh SET st='lay', nv=?, don=?, at=? WHERE id=(SELECT id FROM pmh WHERE het=? AND loai=? AND st='' ORDER BY ngay, stt, id LIMIT 1) AND st='' RETURNING *", me, don, now(), het, loai); }
    catch (e) { if (!/UNIQUE/i.test(String(e && e.message))) throw e; const c = await one(env, "SELECT nv,at FROM pmh WHERE don=? AND loai=? AND het=? AND st='lay'", don, loai, het) || {}; fail(409, 'SĐT này đã lấy mã "' + loai + '" lúc ' + (c.at ? vn(c.at).slice(11, 16) + ' ' + vn(c.at).slice(8, 10) + '/' + vn(c.at).slice(5, 7) : 'trước đó') + (c.nv ? ' (' + c.nv + ')' : '') + '. Mỗi SĐT chỉ 1 mã mỗi loại trong đợt.'); }
    if (r) await ghi(env, r, 'lay', me, '');
    return r;
  }
  const kiemSdt = d => { d = sdtOf(d); if (!/^0\d{9}$/.test(d)) fail(400, 'SĐT khách phải đủ 10 số, bắt đầu bằng 0.'); return d; };
  async function dangLay(env, b) {
    const r = await one(env, 'SELECT * FROM pmh WHERE id=?', +b.id || 0);
    if (!r || r.het <= now()) fail(404, 'Mã này không còn trong đợt tuần này.'); if (r.st !== 'lay') fail(400, r.st === 'dung' ? 'Mã này đã được báo đã dùng trước đó.' : 'Mã này đã hoàn trả rồi.');
    if (r.don !== (laDon(r.don) ? sdtOf(b.don).toUpperCase() : kiemSdt(b.don))) fail(400, (laDon(r.don) ? 'Mã đơn' : 'SĐT') + ' không khớp với lúc lấy mã này.'); return r;
  }
  /** Ghi mã đọc từ mail. gia = {loại: số}, hd trống thì giữ hướng dẫn cũ */
  async function napMa(env, D, G, hd, by) {
    if (D.khac) fail(400, 'Mail này dành cho siêu thị khác.');
    const n = now(), gia = l => { const v = Math.round(+G[l] || 0); return v >= 1000 && v < 1e9 ? v : 0; };
    const con = D.ma.map(x => Object.assign(x, { het: hetCua(x.ngay) })).filter(x => x.het > n); if (!con.length) fail(400, D.ma.length ? 'Các mã trong mail đều đã quá hạn.' : 'Không thấy dòng mã coupon nào trong nội dung mail.');
    const k = await chay(env, "INSERT OR IGNORE INTO pmh(ma,loai,ngay,stt,het) SELECT json_extract(value,'$.ma'),json_extract(value,'$.loai'),json_extract(value,'$.ngay'),json_extract(value,'$.stt'),json_extract(value,'$.het') FROM json_each(?)", JSON.stringify(con));
    const g = [...new Set(con.map(x => x.loai))].map(l => ({ l, g: gia(l) })).filter(x => x.g), hs = JSON.stringify([...new Set(con.map(x => x.het))]);
    if (g.length) await chay(env, "UPDATE pmh SET gia=(SELECT json_extract(value,'$.g') FROM json_each(?1) WHERE json_extract(value,'$.l')=pmh.loai) WHERE het IN (SELECT value FROM json_each(?2)) AND loai IN (SELECT json_extract(value,'$.l') FROM json_each(?1))", JSON.stringify(g), hs);
    hd = String(hd || '').normalize('NFC').trim().slice(0, 6000); if (hd) await kvSet(env, 'pmh_hd', { t: hd, at: n, by });
    return { moi: k.meta.changes, trung: con.length - k.meta.changes };
  }

  /* ---------- dò mail bằng tiện ích ---------- */
  const KQ = { dn: 'chưa vào được portal, cần đăng nhập', khong: 'không thấy mail coupon', loi: 'đọc mail bị lỗi', treo: 'không thấy trả lời' }, TREO = 300000;
  function ketQua(d) {
    if (d.kq === 'co') return (d.moi ? 'Nạp ' + d.moi + ' mã mới từ ' + d.n + ' mail' : 'Mail không có mã mới') + (d.loi ? '. Chú ý: ' + d.loi : '');
    const L = Object.values(d.may).map(x => (x.ten || 'Máy') + ' ' + (KQ[x.kq] || KQ.treo) + (x.loi ? ' (' + x.loi + ')' : '')); return L.length ? L.join(', ') : 'Chưa có máy nào mở tiện ích bản mới';
  }
  async function chot(env, d) {
    d.st = 'xong'; d.dang = ''; d.xong = now(); await kvSet(env, 'pmh_do', d);
    if (d.kq === 'co') { if (d.moi || d.by || d.loi) await toQL(env, { title: d.moi ? 'Đã nạp ' + d.moi + ' mã PMH' : 'Mail không có mã PMH mới', body: ketQua(d), url: '/#pmh' }); }
    else await toQL(env, { title: 'Chưa dò được mail PMH', body: ketQua(d) + '. Xử lý xong thì bấm Dò mail trong Phiếu mua hàng.', url: '/#pmh' });
  }
  /** Máy hỏi có phải dò mail không. Mỗi lúc 1 máy, mỗi máy 1 lần trong 1 lượt */
  async function giao(env, id, ten) {
    const t = nowInfo_(); let d = await kvGet(env, 'pmh_do');
    if (isoDow_(t.date) === 5 && t.min >= 450 && (!d || d.ngay !== t.date)) d = { ngay: t.date, at: now(), by: '', st: 'mo', dang: '', may: {} };
    if (!d || d.st !== 'mo') return 0; const m = d.dang && d.may[d.dang];
    if (m && now() - m.at < TREO) return d.dang === id ? 1 : 0;
    if (m) { m.kq = 'treo'; m.at = now(); d.dang = ''; }
    const moi = !d.may[id]; if (moi) { d.dang = id; d.may[id] = { ten: clean(ten, 40), at: now(), kq: '' }; }
    if (moi || m) await kvSet(env, 'pmh_do', d); return moi ? 1 : 0;
  }
  /** Máy báo về: {st: co|khong|dn|loi, ds: [{td, text}], hong: [tiêu đề], loi} */
  async function bao(env, id, b) {
    const d = await kvGet(env, 'pmh_do'); if (!d || d.st !== 'mo' || d.dang !== id) return;
    const m = d.may[id]; m.at = now(); d.dang = ''; let n = 0, moi = 0; const loi = (Array.isArray(b.hong) ? b.hong : []).slice(0, 9).map(x => 'chưa mở được mail "' + clean(x, 90) + '"');
    for (const x of (Array.isArray(b.ds) ? b.ds : []).slice(0, 30)) {
      const D = docMail(String(x.text || '').slice(0, 200000)); if (D.loi.length) loi.push(D.loi.length + ' dòng không đọc được mã trong "' + clean(x.td, 90) + '"');
      try { moi += (await napMa(env, D, D.gia, D.hd, 'Máy dò mail')).moi; n++; } catch (e) { if (!e.status) throw e; loi.push('"' + clean(x.td, 90) + '": ' + e.message); }
    }
    if (n) { m.kq = 'co'; return chot(env, Object.assign(d, { kq: 'co', moi, n, loi: loi.join('; ') })); }
    m.kq = b.st === 'dn' || b.st === 'khong' ? b.st : 'loi'; m.loi = clean(b.loi || loi.join('; '), 300); await kvSet(env, 'pmh_do', d);
  }
  async function khoang(k) {
    const het = hetSau(now()), t = nowInfo_().date, d1 = m => { const x = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1 + m, 1)); return Date.parse(x.toISOString().slice(0, 10) + 'T00:00:00+07:00'); };
    return k === 'truoc' ? [het - 14 * NGAY, het - 7 * NGAY] : k === 'thang' ? [d1(0), d1(1)] : k === 'thangt' ? [d1(-1), d1(0)] : [het - 7 * NGAY, het];
  }

  return {
    'GET /api/pmh': async (env, req) => man(env, await session(env, req)),
    /** {loai, don: SĐT khách} */
    'POST /api/pmh/lay': async (env, req) => {
      const s = await session(env, req), b = await body(req), don = kiemSdt(b.don), loai = clean(b.loai, 120), r = await cap(env, ten(s), loai, don); if (!r) fail(409, 'Hết mã "' + loai + '" rồi.');
      return { ma: hien(r, ten(s), true), man: await man(env, s) };
    },
    /** {id, don}: ai cũng hoàn được nhưng phải đúng SĐT đã nhập khi lấy */
    'POST /api/pmh/hoan': async (env, req) => {
      const s = await session(env, req), r = await dangLay(env, await body(req)), k = await chay(env, "UPDATE pmh SET st='', nv='', don='', at=0 WHERE id=? AND st='lay' AND don=?", r.id, r.don);
      if (!k.meta.changes) fail(409, 'Mã vừa được người khác xử lý, mở lại để xem.'); await ghi(env, r, 'hoan', ten(s), ''); return { man: await man(env, s) };
    },
    /** {id, don, ghi}: APPOS báo mã đã dùng → khoá hẳn, cấp ngay mã khác cùng loại cho đúng khách đó */
    'POST /api/pmh/dung': async (env, req) => {
      const s = await session(env, req), b = await body(req), r = await dangLay(env, b), k = await chay(env, "UPDATE pmh SET st='dung' WHERE id=? AND st='lay' AND don=?", r.id, r.don);
      if (!k.meta.changes) fail(409, 'Mã vừa được người khác xử lý, mở lại để xem.'); await ghi(env, r, 'dung', ten(s), b.ghi);
      const m = await cap(env, r.nv, r.loai, r.don); return { ma: m ? hien(m, ten(s), true) : null, man: await man(env, s) };
    },
    /** Quản lý dán mail: {text} → xem trước, chưa ghi gì */
    'POST /api/pmh/doc': async (env, req) => {
      await session(env, req, 2); const D = docMail((await body(req)).text), n = now(); if (D.khac) fail(400, 'Mail này dành cho siêu thị khác.'); const con = D.ma.filter(x => hetCua(x.ngay) > n);
      const co = new Set((await all(env, 'SELECT ma FROM pmh WHERE ma IN (SELECT value FROM json_each(?))', JSON.stringify(con.map(x => x.ma)))).map(x => x.ma)), L = {};
      con.forEach(x => { const o = L[x.loai] = L[x.loai] || { loai: x.loai, n: 0, moi: 0, gia: D.gia[x.loai] || 0, ngay: [] }; o.n++; if (!co.has(x.ma)) o.moi++; if (o.ngay.indexOf(x.ngay) < 0) o.ngay.push(x.ngay); });
      const hc = con.length ? null : await kvGet(env, 'pmh_hd'); return { ds: Object.values(L).map(o => Object.assign(o, { ngay: o.ngay.sort() })), moi: con.length - co.size, trung: co.size, cu: D.ma.length - con.length, loi: D.loi.slice(0, 10), nLoi: D.loi.length, hd: D.hd || (hc && hc.t) || '' };
    },
    /** {text, gia: {loai: số}, hd} */
    'POST /api/pmh/nap': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), r = await napMa(env, docMail(b.text), b.gia && typeof b.gia === 'object' ? b.gia : {}, b.hd, ten(s));
      return Object.assign(r, { man: await man(env, s) });
    },
    /** Quản lý bấm Dò mail: mở 1 lượt mới, máy đang mở tiện ích nhận trong 30 giây */
    'POST /api/pmh/do': async (env, req) => {
      const s = await session(env, req, 2), d = await kvGet(env, 'pmh_do'), M = Object.values((await kvGet(env, 'cvql_may')) || {}).filter(x => x.mo && now() - x.at < 150000);
      if (!M.some(x => x.ml)) fail(409, M.length ? 'Tiện ích trên máy tính chưa phải bản mới. Bấm biểu tượng 58250 trên Chrome rồi bấm Cập nhật.' : 'Chưa có máy nào đang mở Chrome có tiện ích 58250.');
      if (!d || d.st !== 'mo') await kvSet(env, 'pmh_do', { ngay: nowInfo_().date, at: now(), by: ten(s), st: 'mo', dang: '', may: {} });
      return { man: await man(env, s) };
    },
    /** Script trên portal báo về (mã X-Lich-Key) */
    'POST /api/pmh/may': async (env, req) => {
      const k = req.headers.get('X-Lich-Key') || ''; if (!k || k !== (await kvGet(env, 'lich_key'))) fail(403, 'Mã không đúng.');
      const b = await body(req); await bao(env, clean(b.id, 20), b); return { ok: true };
    },
    /** Thống kê ai tận dụng giờ vàng: ?k= tuan · truoc · thang · thangt. Mã hoàn trả không tính, mã bị báo đã dùng đếm riêng. */
    'GET /api/pmh/tk': async (env, req, url) => {
      await session(env, req, 2); const [a, z] = await khoang(url.searchParams.get('k'));
      const [N, V, L, S] = await Promise.all([
        all(env, "SELECT nv, COUNT(*) n, COUNT(DISTINCT don) don, SUM(gia) tien, MAX(at) at FROM pmh WHERE at>=? AND at<? AND st='lay' GROUP BY nv", a, z),
        all(env, "SELECT nv, SUM(viec='hoan') hoan, SUM(viec='dung') bao FROM pmh_ls WHERE at>=? AND at<? AND viec!='lay' GROUP BY nv", a, z),
        all(env, "SELECT loai, COUNT(*) tong, SUM(st='lay') n FROM pmh WHERE het>? AND het<=? GROUP BY loai ORDER BY n DESC, loai", a, z), staffNames(env)]);
      const M = {}, o = n => M[n] = M[n] || { nv: n, n: 0, don: 0, tien: 0, hoan: 0, bao: 0 }; N.forEach(r => Object.assign(o(r.nv), { n: r.n, don: r.don, tien: r.tien || 0 })); V.forEach(r => Object.assign(o(r.nv), { hoan: r.hoan, bao: r.bao }));
      const ds = Object.values(M).sort((x, y) => y.n - x.n || y.tien - x.tien || x.hoan - y.hoan || (x.nv < y.nv ? -1 : 1));
      return { a, z, ds, loai: L, tong: L.reduce((t, x) => t + x.tong, 0), dung: ds.reduce((t, x) => t + x.n, 0), khong: S.filter(n => !(M[n] && M[n].n)) };
    },
    _giao: giao, _bao: bao,
    /** Chốt lượt dò khi không còn máy nào thử tiếp. Thứ 6 từ 09:00 mà chưa có mã, cũng chưa máy nào dò thì báo quản lý 1 lần */
    _cron: async env => {
      const d = await kvGet(env, 'pmh_do');
      if (d && d.st === 'mo') { const m = d.dang && d.may[d.dang]; if (m && now() - m.at < TREO) return; if (m) { m.kq = 'treo'; d.dang = ''; } if (now() - Math.max(d.at, ...Object.values(d.may).filter(x => x !== m).map(x => x.at)) > 90000) await chot(env, d); return; }
      const t = nowInfo_(); if (isoDow_(t.date) !== 5 || +vn(now()).slice(11, 13) < 9 || await kvGet(env, 'pmh_nhac') === t.date) return;
      await kvSet(env, 'pmh_nhac', t.date); if (d && d.ngay === t.date) return; if (await one(env, 'SELECT 1 x FROM pmh WHERE het=? LIMIT 1', hetSau(now()))) return;
      await toQL(env, { title: 'Chưa có PMH tuần này', body: 'Chưa máy nào dò được mail. Mở Chrome có tiện ích 58250 và đăng nhập portal, máy sẽ tự dò. Gấp thì copy mail rồi bấm Dán mail.', url: '/#pmh' });
    }
  };
}
