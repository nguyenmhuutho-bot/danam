// Sổ nhắc việc (23/12, app 4.31.0): NV tự tạo việc phải nhớ (nợ khuyến mãi, bao giá, khách hẹn…), app nhắc theo ca; quản lý chỉ xem tổng quát.
// Bảng D1 (migration 0019): snv, snv_anh. Trạng thái nhắc trong ngày: kv snv_ngay.
// Không dời hạn · hoàn tất loại nào cũng phải có ảnh · PG không dùng · không báo từng việc cho quản lý, không ghi vi phạm.
import { lapDa } from './lap.js';
import { Ctx, nowInfo_, addDays_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import * as google from './google.js';

/** can: ô bắt buộc · don: có ô mã đơn hàng */
export const LOAI = {
  km:   { t: 'Nợ khuyến mãi',        can: ['mdh', 'nd'] },
  gia:  { t: 'Bao giá',              can: ['mdh'] },
  hen:  { t: 'Khách hẹn mua',        can: ['ten', 'sdt'] },
  hang: { t: 'Chờ hàng về',          can: ['nd', 'mdh|sdt'] },
  bh:   { t: 'Bảo hành, đổi trả',    can: ['mdh', 'nd'] },
  khac: { t: 'Việc khác',            can: ['nd'] }
};
const TEN = { nd: { km: 'món còn nợ khách', hang: 'món hàng khách chờ', bh: 'tình trạng máy', khac: 'việc cần nhớ' }, ten: 'tên khách', sdt: 'số điện thoại khách', mdh: 'mã đơn hàng' };
const BAO = 7, DON_RE = /^\d{5}SO\d{11}$/, SDT_RE = /^0\d{9}$/, MAX_ANH = 6, MO_MAX = 200;
const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const vn = ms => new Date(ms + 7 * 3600e3).toISOString();
const ngayOf = ms => vn(ms).slice(0, 10);
const gioY = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7) + '/' + vn(ms).slice(0, 4);
const dm = d => d.slice(8) + '/' + d.slice(5, 7);
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
const cach = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const js = s => { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const tienT = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ';

/** Các ngày app nhắc 1 việc. Bao giá: ngày thứ 3, thứ 6, ngày cuối · còn lại: trước 1 ngày + đúng ngày. Mốc đã qua lúc tạo thì bỏ. */
export function mocNhac(v) {
  const tao = ngayOf(v.tao);
  return (v.loai === 'gia' ? [addDays_(v.tu, 3), addDays_(v.tu, 6), v.ngay] : [addDays_(v.ngay, -1), v.ngay]).filter(m => m > tao || m === v.ngay);
}
/** Hôm nay có phải nhắc việc này không. toi = ngày làm kế tiếp: mốc rơi vào ngày nghỉ trước đó thì nhắc luôn hôm nay. */
export function canNhac(v, nay, toi) {
  return nay > v.ngay || mocNhac(v).some(m => m > (v.nhac || '') && m < toi);
}
/** Còn bao lâu: "Quá hạn 2 ngày" · "Hôm nay" · "Ngày mai" · "Còn 4 ngày" */
export function conT(ngay, nay) {
  const n = cach(nay, ngay);
  return n < 0 ? 'Quá hạn ' + -n + ' ngày' : n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : 'Còn ' + n + ' ngày';
}
/** "112233" / dán cả dòng chữ → mã đơn chuẩn; chỉ gõ 11 số thì thêm 01896SO */
export function donOf(s) {
  s = String(s || '').toUpperCase().replace(/\s+/g, '');
  const m = /\d{5}SO\d{11}(?!\d)/.exec(s);
  return m ? m[0] : /^\d{11}$/.test(s) ? '01896SO' + s : s.slice(0, 40);
}

export function snvRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const me = s => s.role === 'admin' ? '' : s.name, byOf = s => s.role === 'admin' ? 'ADMIN' : s.name;
  const COT = 'id,loai,nv,mdh,ten,sdt,nd,ngay,tu,st,tao,xong';
  const isPg = async (env, n) => !!n && !!((await kvGet(env, 'pg_cfg')) || {})[n];

  async function ctx(env, req) {
    const s = await session(env, req), P = { s, me: me(s), ql: s.level >= 2, nay: nowInfo_().date };
    if (!P.ql && await isPg(env, P.me)) fail(403, 'Sổ nhắc việc dành cho nhân viên siêu thị.');
    return P;
  }
  async function vOf(env, P, id) {
    const v = await one(env, 'SELECT * FROM snv WHERE id=?', String(id || ''));
    if (!v || !P.ql && v.nv !== P.me) fail(404, 'Không tìm thấy việc này.');
    return v;
  }
  /** Việc còn mở, chủ là v.nv; quản lý chuyển / huỷ giúp được, hoàn tất thì chỉ chủ việc */
  const quyen = (P, v) => v.st !== 'mo' ? [] : (v.nv === P.me ? ['xong'] : []).concat(['chuyen'], v.nv === P.me ? ['ghi'] : [], ['huy']);
  const view = (P, v) => Object.assign({}, v, { anh: js(v.anh), ls: v.ls.split('\n').filter(Boolean).reverse(), moc: v.st === 'mo' ? mocNhac(v).filter(m => m >= P.nay) : [], can: quyen(P, v), nay: P.nay });
  const log = (v, s) => (v.ls ? v.ls + '\n' : '') + gioY(now()) + ' ' + s;
  /** Ghi khi việc còn mở và chưa ai đổi chủ (bấm 2 lần, 2 máy cùng bấm → máy sau báo lỗi) */
  async function ghi(env, v, set) {
    const k = Object.keys(set), r = await env.DB.prepare('UPDATE snv SET ' + k.map(x => x + '=?').join(',') + " WHERE id=? AND st='mo' AND nv=?").bind(...k.map(x => set[x]), v.id, v.nv).run();
    if (!r.meta.changes) fail(409, 'Việc này vừa được cập nhật, tải lại trang.');
    return Object.assign(v, set);
  }

  /* ---------- tin nhắc: mỗi người chỉ giữ 1 tin mới nhất ---------- */
  async function donTin(env, n) {
    const L = await all(env, "SELECT id FROM notifs WHERE at>? AND kind='snv' AND to_staff=?", now() - 15 * 864e5, '|' + n + '|');
    if (L.length) await env.DB.batch(L.flatMap(x => [env.DB.prepare('DELETE FROM nstat WHERE nid=?').bind(x.id), env.DB.prepare('DELETE FROM notifs WHERE id=?').bind(x.id)]));
  }
  const bao = (env, n, title, b, id, lap, gom) => notify(env, { kind: 'snv', gom, title, body: b, url: '/#snv' + (id ? '=' + id : ''), admin: false, staff: [n], force: true, lap });
  const noi = v => [v.ten, v.nd, v.mdh || v.sdt].filter(Boolean).join(' · ');
  const tieu = (v, nay) => v.loai === 'gia' && v.ngay >= nay ? 'Bao giá: xem lại giá (' + (v.ngay === nay ? 'ngày cuối' : cach(nay, v.ngay) === 1 ? 'mai là ngày cuối' : conT(v.ngay, nay).toLowerCase()) + ')' : LOAI[v.loai].t + ': ' + conT(v.ngay, nay).toLowerCase();
  async function guiNhac(env, n, L, nay, cuoi) {
    const khoa = v => 'snv:' + v.id + ':' + nay, da = await lapDa(env.DB, L.map(khoa)); L = L.filter(v => !da.has(n + '|' + khoa(v))); if (!L.length) return;   // đã bấm Hoàn tất tin nhắc sáng nay thì thôi nhắc lại
    await donTin(env, n); const g = { k: cuoi ? 'han' : 'dau', t: L.length === 1 ? LOAI[L[0].loai].t + (L[0].ten ? ' ' + L[0].ten : '') : L.length + ' việc trong Sổ nhắc việc' };
    if (L.length === 1) return bao(env, n, (cuoi ? 'Chưa xong · ' : '') + tieu(L[0], nay), noi(L[0]), L[0].id, L.map(khoa), g);
    return bao(env, n, cuoi ? 'Còn ' + L.length + ' việc tới hạn chưa xong' : 'Nhắc việc: ' + L.length + ' việc của bạn',
      L.slice(0, 6).map(v => tieu(v, nay) + ' · ' + noi(v)).join('\n') + (L.length > 6 ? '\nvà ' + (L.length - 6) + ' việc nữa' : ''), '', L.map(khoa), g);
  }

  /* ---------- cron 5 phút: vào ca nhắc 1 lần, trước khi hết ca 2 giờ nhắc lại việc tới hạn ---------- */
  async function cron(env) {
    const t = nowInfo_(); if (t.min < 480 || t.min >= 1320) return;
    const R = await all(env, "SELECT * FROM snv WHERE st='mo' ORDER BY ngay"); if (!R.length) return;
    let S = (await kvGet(env, 'snv_ngay')) || {}; if (S.d !== t.date) S = { d: t.date, p: {} };
    const M = {}; R.forEach(v => (M[v.nv] = M[v.nv] || []).push(v));
    const moi = Object.keys(M).filter(n => !S.p[n]); let doi = moi.length > 0;
    if (moi.length) {   // ca hôm nay + ngày làm kế tiếp của từng người, tính 1 lần / ngày; chưa có lịch = coi như đi làm
      const Q = await rosterRange(env, t.date, addDays_(t.date, 14)).catch(() => ({})), ca = (n, d) => (Q[d] || {})[n];
      moi.forEach(n => {
        const c = ca(n, t.date), g = c && c.c === 'W' && c.ranges.length ? c.ranges : null; let toi = addDays_(t.date, 1);
        for (let i = 0; i < 14 && ca(n, toi) && ca(n, toi).c !== 'W'; i++) toi = addDays_(toi, 1);
        S.p[n] = { off: c && c.c !== 'W' ? 1 : 0, a: g ? Math.min(...g.map(x => x[0])) : 510, b: g ? Math.max(...g.map(x => x[1])) : 1260, toi, m1: 0, m2: 0 };
      });
    }
    for (const n of Object.keys(M)) {
      const p = S.p[n]; if (p.off) continue;
      if (!p.m1 && t.min >= p.a) {
        p.m1 = t.min; doi = true;
        const L = M[n].filter(v => now() - v.tao > 3 * 3600e3 && canNhac(v, t.date, p.toi));   // vừa tạo xong thì chưa cần nhắc
        if (L.length) {
          await env.DB.batch(L.map(v => env.DB.prepare('UPDATE snv SET nhac=? WHERE id=?').bind(addDays_(p.toi, -1), v.id)));
          await guiNhac(env, n, L, t.date);
        }
      } else if (p.m1 && !p.m2 && t.min >= Math.max(p.b - 120, p.m1 + 60)) {
        p.m2 = t.min; doi = true;
        const L = M[n].filter(v => v.ngay >= t.date && v.ngay < p.toi);
        if (L.length) await guiNhac(env, n, L, t.date, true);
      }
    }
    if (doi) await kvSet(env, 'snv_ngay', S);
  }

  /* ---------- số cho trang Hôm nay + báo cáo cuối ngày ---------- */
  const dem = (R, nay) => ({ mo: R.length, hn: R.filter(v => v.ngay === nay).length, tre: R.filter(v => v.ngay < nay).length });
  async function mini(env, s) {
    const n = me(s), ql = s.level >= 2, nay = nowInfo_().date;
    if (!ql && await isPg(env, n)) return null;
    const R = ql ? await all(env, "SELECT id,loai,nv,mdh,ten,sdt,nd,ngay FROM snv WHERE st='mo' ORDER BY ngay") : await all(env, "SELECT id,loai,nv,mdh,ten,sdt,nd,ngay FROM snv WHERE nv=? AND st='mo' ORDER BY ngay", n);
    const L = R.filter(v => v.nv === n), can = L.filter(v => v.ngay <= nay);
    return Object.assign({ me: dem(L, nay), g: can.slice(0, 1).map(v => ({ id: v.id, loai: v.loai, ngay: v.ngay, noi: noi(v) }))[0] || null }, ql ? { ca: dem(R, nay) } : { ds: can.slice(0, 6).map(v => ({ id: v.id, loai: v.loai, ngay: v.ngay, ten: v.ten || v.mdh || v.sdt, nd: v.nd })) });
  }
  async function bc(env) {
    const nay = nowInfo_().date, R = await all(env, "SELECT nv,ngay FROM snv WHERE st='mo'"); if (!R.length) return '';
    const d = dem(R, nay), o = {}; R.filter(v => v.ngay <= nay).forEach(v => o[v.nv] = (o[v.nv] || 0) + 1);
    const q = d.tre + d.hn;
    return 'Nhắc việc: ' + d.mo + ' đang mở' + (q ? ' · ' + q + ' tới hạn chưa xong (' + Object.keys(o).sort((a, b) => o[b] - o[a]).slice(0, 5).map(n => short(n) + ' ' + o[n]).join(', ') + ')' : '');
  }

  return {
    _cron: cron, _mini: mini, _bc: bc,

    /** Của tôi (đang mở + 20 việc vừa xong/huỷ); quản lý thêm cả siêu thị: việc đang mở + số xong trong tháng */
    'GET /api/snv': async (env, req) => {
      const P = await ctx(env, req), o = { nay: P.nay, me: P.me, ql: P.ql, mo: [], cu: [] };
      if (P.me) {
        o.mo = await all(env, 'SELECT ' + COT + " FROM snv WHERE nv=? AND st='mo' ORDER BY ngay,tao", P.me);
        o.cu = await all(env, 'SELECT ' + COT + " FROM snv WHERE nv=? AND st IN ('xong','huy') ORDER BY xong DESC LIMIT 20", P.me);
      }
      if (P.ql) {
        o.ca = await all(env, 'SELECT ' + COT + " FROM snv WHERE st='mo' ORDER BY ngay,tao");
        o.thang = await all(env, "SELECT nv, loai, st, COUNT(*) n FROM snv WHERE st IN ('xong','huy') AND xong>=? GROUP BY nv,loai,st", Date.parse(P.nay.slice(0, 7) + '-01T00:00:00+07:00'));
      }
      return o;
    },
    'GET /api/snv/viec': async (env, req, url) => { const P = await ctx(env, req); return view(P, await vOf(env, P, url.searchParams.get('id'))); },
    /** Tìm theo mã đơn, SĐT, tên khách, nội dung (NV: việc của mình · quản lý: tất cả, kể cả đã xong) */
    'GET /api/snv/tim': async (env, req, url) => {
      const P = await ctx(env, req), q = clean(url.searchParams.get('q'), 60); if (q.length < 3) return { ds: [] };
      const k = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
      return { ds: await all(env, 'SELECT ' + COT + " FROM snv WHERE (mdh LIKE ?1 ESCAPE '\\' OR sdt LIKE ?1 ESCAPE '\\' OR ten LIKE ?1 ESCAPE '\\' OR nd LIKE ?1 ESCAPE '\\')" + (P.ql ? '' : ' AND nv=?2') + ' ORDER BY tao DESC LIMIT 40', ...(P.ql ? [k] : [k, P.me])) };
    },
    /** Người nhận khi chuyển việc: NV siêu thị, bỏ PG và tài khoản quản lý ngoài danh sách */
    'GET /api/snv/nv': async (env, req) => {
      const P = await ctx(env, req), pg = (await kvGet(env, 'pg_cfg')) || {}, q = ((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n)), day = (await rosterRange(env, P.nay, P.nay).catch(() => ({})))[P.nay] || {};
      return (await staffNames(env)).filter(n => !pg[n] && q.indexOf(n) < 0).map(n => ({ n, off: !!day[n] && day[n].c !== 'W' }));
    },
    'POST /api/snv/tao': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), L = Object.prototype.hasOwnProperty.call(LOAI, b.loai) ? LOAI[b.loai] : null;
      if (!P.me) fail(400, 'Tài khoản ADMIN chỉ xem tổng quát, không tạo việc.');
      if (!L) fail(400, 'Chưa chọn loại việc.');
      const v = { id: 'N' + now().toString(36).toUpperCase() + crypto.randomUUID().slice(0, 3).toUpperCase(), loai: b.loai, nv: P.me, mdh: donOf(b.mdh), ten: clean(b.ten, 60), sdt: String(b.sdt || '').replace(/\D/g, '').replace(/^84(?=\d{9}$)/, '0'), nd: clean(b.nd, 200), ghi: clean(b.ghi, 500), tu: '', ngay: String(b.ngay || ''), tao: now() };
      if (v.mdh && !DON_RE.test(v.mdh)) fail(400, 'Mã đơn hàng chưa đúng, VD 01896SO + 11 số.');
      if (v.sdt && !SDT_RE.test(v.sdt)) fail(400, 'Số điện thoại phải đủ 10 số, bắt đầu bằng 0.');
      for (const c of L.can) if (!c.split('|').some(x => v[x])) fail(400, 'Chưa nhập ' + c.split('|').map(x => typeof TEN[x] === 'string' ? TEN[x] : TEN[x][v.loai]).join(' hoặc ') + '.');
      if (v.loai === 'gia') {
        v.tu = String(b.tu || ''); if (!isDay(v.tu)) fail(400, 'Chưa chọn ngày xuất.');
        if (v.tu > addDays_(P.nay, 60)) fail(400, 'Ngày xuất xa quá, kiểm tra lại.');
        v.ngay = addDays_(v.tu, BAO); if (v.ngay < P.nay) fail(400, 'Xuất ngày ' + dm(v.tu) + ' thì bao giá đã hết ngày ' + dm(v.ngay) + '.');
      }
      if (!isDay(v.ngay)) fail(400, 'Chưa chọn ngày nhắc.');
      if (v.ngay < P.nay) fail(400, 'Ngày nhắc đã qua, chọn lại.');
      if (v.ngay > addDays_(P.nay, 366)) fail(400, 'Ngày nhắc xa quá, kiểm tra lại.');
      if (v.mdh) { const c = await one(env, "SELECT nv,ngay FROM snv WHERE mdh=? AND loai=? AND st='mo'", v.mdh, v.loai); if (c) fail(400, 'Đơn này ' + (c.nv === P.me ? 'bạn' : c.nv) + ' đã tạo nhắc ' + L.t.toLowerCase() + ', hạn ' + dm(c.ngay) + '.'); }
      if ((await one(env, "SELECT COUNT(*) n FROM snv WHERE nv=? AND st='mo'", P.me)).n >= MO_MAX) fail(400, 'Bạn đang có quá nhiều việc chưa xong.');
      v.ls = gioY(v.tao) + ' ' + P.me + ' tạo, hạn ' + dm(v.ngay);
      await env.DB.prepare('INSERT INTO snv(id,loai,nv,mdh,ten,sdt,nd,ghi,ngay,tu,tao,by_,ls) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(v.id, v.loai, v.nv, v.mdh, v.ten, v.sdt, v.nd, v.ghi, v.ngay, v.tu, v.tao, P.me, v.ls).run();
      return { id: v.id, ngay: v.ngay, moc: mocNhac(v) };
    },
    /** 1 thao tác: {id, a:'xong', anh:[id], kq?, tien?, ghi?} · {a:'chuyen', den} · {a:'ghi', ghi} · {a:'huy', ly} */
    'POST /api/snv/act': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), v = await vOf(env, P, b.id), a = String(b.a || '');
      if (quyen(P, v).indexOf(a) < 0) fail(400, v.st === 'mo' ? 'Chỉ ' + v.nv + ' làm được thao tác này.' : 'Việc này đã ' + (v.st === 'xong' ? 'xong.' : 'huỷ.'));
      if (a === 'xong') {
        const ids = [].concat(b.anh || []).map(String).filter((x, i, l) => /^[\w-]{10,80}$/.test(x) && l.indexOf(x) === i).slice(0, MAX_ANH);
        if (!ids.length) fail(400, 'Phải có ảnh mới hoàn tất được.');
        if ((await one(env, 'SELECT COUNT(*) n FROM snv_anh WHERE by_=? AND id IN (' + ids.map(() => '?').join(',') + ')', P.me, ...ids)).n !== ids.length) fail(400, 'Ảnh chưa tải lên xong, thử lại.');
        const o = { st: 'xong', xong: now(), anh: JSON.stringify(ids) }, g = clean(b.ghi, 300); let kq = '';
        if (v.loai === 'gia') {
          if (b.kq !== 'khong' && b.kq !== 'giam') fail(400, 'Chọn kết quả: giá không giảm hay đã hoàn tiền.');
          o.kq = b.kq; o.tien = b.kq === 'giam' ? Math.round(+b.tien || 0) : 0;
          if (b.kq === 'giam' && !(o.tien > 0 && o.tien < 1e9)) fail(400, 'Nhập số tiền đã hoàn cho khách.');
          kq = b.kq === 'giam' ? ', giá giảm, đã hoàn khách ' + tienT(o.tien) : ', giá không giảm';
        }
        o.ls = log(v, P.me + ' hoàn tất' + (P.nay > v.ngay ? ' (sau hạn ' + cach(v.ngay, P.nay) + ' ngày)' : '') + kq + (g ? ': ' + g : ''));
        await ghi(env, v, o);
        if (!(await one(env, "SELECT 1 x FROM snv WHERE nv=? AND st='mo' AND ngay<=?", v.nv, P.nay))) await donTin(env, v.nv);
      } else if (a === 'chuyen') {
        const den = clean(b.den, 60), tu = v.nv;
        if (den === tu) fail(400, 'Việc này đang của ' + tu + '.');
        if ((await staffNames(env)).indexOf(den) < 0 || await isPg(env, den)) fail(400, 'Chọn người nhận việc.');
        await ghi(env, v, { nv: den, nhac: '', ls: log(v, byOf(P.s) + ' chuyển từ ' + tu + ' sang ' + den) });
        if (den !== P.me) await bao(env, den, short(byOf(P.s)) + ' chuyển việc cho bạn', LOAI[v.loai].t + ' · ' + noi(v) + ' · hạn ' + dm(v.ngay), v.id);
        if (!P.ql && den !== P.me) return { roi: true };
      } else if (a === 'ghi') await ghi(env, v, { ghi: clean(b.ghi, 500) });
      else if (a === 'huy') {
        const ly = clean(b.ly, 200); if (ly.length < 3) fail(400, 'Ghi lý do huỷ.');
        await ghi(env, v, { st: 'huy', xong: now(), ls: log(v, byOf(P.s) + ' huỷ: ' + ly) });
      }
      return view(P, v);
    },
    /** Ảnh hoàn tất: thư mục Drive "Nhắc việc / 2026-12", không chia sẻ công khai (có thể có SĐT, chữ ký khách) → {id} */
    'POST /api/snv/up': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.');
      if (!P.me) fail(400, 'Tài khoản ADMIN chỉ xem.');
      const bin = atob(m[2]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn.');
      const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const G = new Ctx(env), t = nowInfo_(), k = t.date.slice(0, 7); let f = await kvGet(env, 'snv_fd');
      if (!f || f.k !== k) { f = { k, id: await google.findOrCreateFolder(G, await google.findOrCreateFolder(G, await google.rootFolder(G), 'Nhắc việc'), k) }; await kvSet(env, 'snv_fd', f); }
      const id = await google.upload(G, f.id, 'viec_' + t.stamp + '_' + crypto.randomUUID().slice(0, 6) + '.' + m[1].split('/')[1].replace('jpeg', 'jpg'), m[1], bytes, false);
      await env.DB.prepare('INSERT INTO snv_anh(id,by_,at) VALUES(?,?,?)').bind(id, P.me, now()).run();
      return { id };
    },
    'GET /api/snv/anh': async (env, req, url) => {
      const P = await ctx(env, req), v = await vOf(env, P, url.searchParams.get('gd')), id = url.searchParams.get('id');
      if (js(v.anh).indexOf(id) < 0) fail(404, 'Không có ảnh này.');
      const r = await google.gfetch(new Ctx(env), 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media');
      return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
    }
  };
}
