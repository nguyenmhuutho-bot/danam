// 🛒 Báo cáo bán hàng PG trong app (20/12): thay GAS "DATA PG". Giao diện = pg/gas/Index.html (chép thành /pgs-page),
// trang bọc public/pgs.html gọi POST /api/pgs {fn,args} với đúng tên hàm appXxx như GAS cũ.
// PG = tài khoản app được đánh dấu PG (kv pg_cfg) → chỉ nhập + xem của mình. ADMIN (cấp 2) xem hết + cài đặt. Bỏ PIN, bỏ NTFY.
// Ca PG lấy từ Lịch làm việc của app (bảng llv_pg). Dữ liệu cũ chép 1 lần từ Sheet "Báo cáo bán hàng PG - ĐMX" (appImport).
import { Ctx, nowInfo_, addDays_ } from './gas/core.js';
import { chuaMo_ } from './gas/staff.js';
import * as google from './google.js';
import { maMap } from './dash.js';
import { rosterRange } from './roster.js';
import { ban } from './kem.js';

const VER = 'app-1.0';
const PHUT_XOA = 10, LICH_MAX = 62;
const NHOM_MD = [['CE', '📺', 1, 1], ['DCNB', '🍳', 1, 1], ['Điện Gia Dụng', '🔌', 1, 1], ['Điện thoại', '📱', 1, 1], ['Đồng hồ', '⌚', 1, 1], ['MLN', '💧', 1, 1], ['Phụ Kiện', '🎧', 1, 1], ['Sim', '📶', 1, 1], ['Khác', '📦', 0, 1]]
  .map(r => ({ ten: r[0], icon: r[1], chinh: !!r[2], them: !!r[3] }));
const KIND = { S: 'Sáng', C: 'Chiều', G: 'Gãy', OFF: 'OFF', ST: 'ST Khác' };
const so = v => typeof v === 'number' ? v : Number(String(v || 0).replace(/[^\d]/g, '')) || 0;
const key = s => String(s || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
const now = () => Date.now();
const tien = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';
const vn = ms => new Date(ms + 7 * 3600e3).toISOString();   // giờ VN dạng ISO
const gioDm = ms => { const s = vn(ms); return s.slice(11, 16) + ' ' + s.slice(8, 10) + '/' + s.slice(5, 7); };
const ngayDs = (tu, den) => { const a = []; for (let d = tu; d <= den && a.length < 400; d = addDays_(d, 1)) a.push(d); return a; };
const soNgay = (tu, den) => Math.round((Date.parse(den) - Date.parse(tu)) / 864e5) + 1;
const soNgayT = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
/** Chia target nhóm (triệu) cho từng PG: bạn đặt riêng giữ số riêng, phần còn lại theo tỷ lệ bán tháng trước (ít nhất bằng 1% cả nhóm, để bạn mới vẫn có target).
   Làm tròn triệu, cộng lại đúng bằng target nhóm. Trang có bản y hệt: chia() trong public/pgs-moi.js */
export function chiaCT(tong, rieng, pgs, ty) {
  const o = {}, tu = pgs.filter(n => rieng[n] == null), T = pgs.reduce((a, n) => a + (ty[n] || 0), 0), W = n => Math.max(ty[n] || 0, T / 100, 1);
  pgs.forEach(n => { if (rieng[n] != null) o[n] = rieng[n]; });
  const con = Math.max(0, tong - Object.values(o).reduce((a, b) => a + b, 0)), sw = tu.reduce((a, n) => a + W(n), 0), le = tu.map(n => { const v = con * W(n) / sw; o[n] = Math.floor(v); return [n, v - o[n]]; }).sort((a, b) => b[1] - a[1]);
  let d = Math.round(con - tu.reduce((a, n) => a + o[n], 0)); for (let i = 0; i < le.length && d > 0; i++, d--) o[le[i][0]]++;
  return o;
}
class E extends Error {}
const fail = m => { throw new E(m); };

export function pgsRoute(H) {
  const { session, kvGet, kvSet, staffNames, notify } = H;

  /* ---------- người ---------- */
  async function people(env) {
    const names = await staffNames(env), cfg = (await kvGet(env, 'pg_cfg')) || {}, ct = (await kvGet(env, 'pgs_ct')) || {};
    const pgs = names.filter(n => cfg[n]);
    return { names, pgs, nvs: names.filter(n => !cfg[n]), ct, cfg };
  }
  function mapName(names, n) {
    const k = key(n); if (!k) return '';
    const al = { huy: 'Huy (118)', huye: 'Huy (497)' };
    return names.find(x => key(x) === k) || names.find(x => key(x).startsWith(k + ' (')) || (al[k] && names.indexOf(al[k]) >= 0 ? al[k] : '') || String(n).trim();
  }
  /* ---------- chỉ tiêu (4.133.0) ----------
     kv pgs_tg = { '2027-01': { tong, rieng: {tên: triệu} } }; tháng chưa nhập dùng bản gần nhất trước đó. Trước bản đầu tiên thì theo kv pgs_ct cũ.
     Chỉ tiêu ngày = chỉ tiêu tháng ÷ số ngày trong tháng */
  const banThang = async (env, m) => { const o = {}; ((await env.DB.prepare('SELECT pg, SUM(gia) g FROM pg_don WHERE day>=? AND day<=? GROUP BY pg').bind(m + '-01', m + '-31').all()).results || []).forEach(r => { o[r.pg] = r.g || 0; }); return o; };
  const thangTruoc = m => addDays_(m + '-01', -1).slice(0, 7);
  const planCua = (tg, m) => { const k = Object.keys(tg || {}).filter(x => x <= m).sort().pop(); return k ? Object.assign({ tu: k }, tg[k]) : null; };
  async function ctThang(env, P, m, ty) {
    P.tg = P.tg || (await kvGet(env, 'pgs_tg')) || {}; const pl = planCua(P.tg, m), o = {};
    if (!pl) { P.pgs.forEach(n => { const c = P.ct[n] || {}; o[n] = so(c.thang) || so(c.ngay) * soNgayT(m); }); return o; }
    const c = chiaCT(pl.tong, pl.rieng || {}, P.pgs, ty || await banThang(env, thangTruoc(m))); P.pgs.forEach(n => { o[n] = c[n] * 1e6; }); return o;
  }
  async function ctXem(env, P) {
    const m = nowInfo_().date.slice(0, 7), ty = await banThang(env, thangTruoc(m)), ct = await ctThang(env, P, m, ty), pl = planCua(P.tg, m);
    return { thang: m, n: soNgayT(m), pgs: P.pgs, ty, ct, tong: pl ? pl.tong : null, rieng: pl ? pl.rieng || {} : {} };
  }
  async function nhom(env) { const n = await kvGet(env, 'pgs_nhom'); return Array.isArray(n) && n.length ? n : NHOM_MD; }

  /* ---------- đơn ---------- */
  async function rowsBy(env, where, args) {   // → dạng dòng Sheet cũ: [at, day, ma, pg, nv, loai, nhom, ten, gia]
    const r = (await env.DB.prepare('SELECT at,day,ma,pg,nv,loai,nhom,ten,gia FROM pg_don WHERE ' + where + ' ORDER BY at, ma, n').bind(...args).all()).results || [];
    return r.map(x => [x.at, x.day, x.ma, x.pg, x.nv, x.loai, x.nhom, x.ten, x.gia]);
  }
  function gopDon(rows) {
    const m = {};
    rows.forEach(r => {
      if (!m[r[2]]) m[r[2]] = { maDon: r[2], ms: r[0], gio: gioDm(r[0]), pg: r[3], nv: r[4], items: [], tong: 0 };
      const g = Number(r[8]) || 0; m[r[2]].items.push({ loai: r[5], nhom: r[6], ten: r[7], gia: g }); m[r[2]].tong += g;
    });
    return Object.values(m).sort((a, b) => b.ms - a.ms);
  }

  /* ---------- lịch PG (từ Lịch làm việc của app) ---------- */
  async function lich(env, tu, den) {
    const r = (await env.DB.prepare('SELECT name,day,kind FROM llv_pg WHERE day>=? AND day<=?').bind(tu, den).all()).results || [];
    const o = {}; r.forEach(x => { (o[x.day] = o[x.day] || {})[x.name] = KIND[x.kind] || x.kind; }); return o;
  }
  function caOf(L, d, ten) {
    const n = L[d]; if (!n) return { tt: null, ca: '' };
    const ca = n[ten]; if (!ca) return { tt: 'off', ca: '' };
    return /^off|^st/i.test(ca) ? { tt: 'off', ca } : { tt: 'lam', ca };
  }
  function bangLich(all, pgs, L, tu, den, hn) {
    const ds = ngayDs(tu, den), dem = {};
    all.forEach(r => { if (r[1] < tu || r[1] > den) return; ((dem[r[3] + '|' + r[1]] = dem[r[3] + '|' + r[1]] || {}))[r[2]] = 1; });
    return pgs.map(p => ({ pg: p, o: ds.map(d => {
      const sd = Object.keys(dem[p + '|' + d] || {}).length, ca = caOf(L, d, p);
      return { d: sd, tt: sd ? 'co' : d > hn ? 'sau' : ca.tt === 'off' ? 'off' : d === hn ? 'nay' : 'thieu', ca: ca.ca };
    }) }));
  }

  /* ---------- thống kê (giống GAS) ---------- */
  async function thongKe(env, P, me, tuNgay, denNgay, ky) {
    const hn = nowInfo_().date, tu = tuNgay || hn, den = denNgay && denNgay >= tu ? denNgay : tu;
    const sn = soNgay(tu, den), truocDen = addDays_(tu, -1), truocTu = addDays_(tu, -sn);
    const lichTu = sn > LICH_MAX ? addDays_(den, -(LICH_MAX - 1)) : tu;
    const from = [truocTu, lichTu].sort()[0];
    const all = await rowsBy(env, me ? 'day>=? AND day<=? AND pg=?' : 'day>=? AND day<=?', me ? [from, den, me] : [from, den]);
    const rows = [], truoc = { tong: 0, don: {}, them: 0 };
    all.forEach(r => {
      const d = r[1];
      if (d >= tu && d <= den) rows.push(r);
      else if (d >= truocTu && d <= truocDen) { truoc.tong += Number(r[8]) || 0; truoc.don[r[2]] = 1; if (r[5] !== 'Chính') truoc.them++; }
    });
    const map = {}, nhomTong = {}, sp = {}, donAll = {}; let tongAll = 0, slThemAll = 0;
    rows.forEach(r => {
      const pg = r[3], gia = Number(r[8]) || 0;
      const m = map[pg] = map[pg] || { pg, rows: [], chinh: 0, them: 0, slThem: 0, tong: 0, nv: {} };
      m.rows.push(r);
      if (r[5] === 'Chính') { m.chinh += gia; m.nv[r[4]] = (m.nv[r[4]] || 0) + 1; }
      else { m.them += gia; m.slThem++; slThemAll++; nhomTong[r[6]] = (nhomTong[r[6]] || 0) + gia; }
      m.tong += gia; tongAll += gia; donAll[r[2]] = 1;
      const k = key(r[7]);
      if (k) { const s = sp[k] = sp[k] || { ten: String(r[7]).trim(), nhom: r[6], sl: 0, dt: 0, chinh: 0 }; s.sl++; s.dt += gia; if (r[5] === 'Chính') s.chinh++; }
    });
    const ctPg = {}; P.pgs.forEach(n => { ctPg[n] = 0; });
    for (let m = tu.slice(0, 7); m <= den.slice(0, 7); m = addDays_(m + '-' + soNgayT(m), 1).slice(0, 7)) {   // xem nguyên tháng thì lấy trọn target tháng, còn lại tính theo số ngày
      const c = await ctThang(env, P, m), a = tu > m + '-01' ? tu : m + '-01', z = m + '-' + soNgayT(m), b = den < z ? den : z, tl = ky === 'thang' ? 1 : soNgay(a, b) / soNgayT(m);
      P.pgs.forEach(n => { ctPg[n] += c[n] * tl; });
    }
    P.pgs.forEach(n => { ctPg[n] = ky === 'thang' ? ctPg[n] : Math.round(ctPg[n] / 1e5) * 1e5; });
    const L = await lich(env, lichTu < tu ? lichTu : tu, den);
    // Xem đúng 1 ngày (4.140.0): PG OFF hoặc ST khác mà không có đơn thì bỏ khỏi bảng và target nhóm; chưa có lịch thì vẫn hiện. Ky 'thang' vào ngày 1 vẫn là xem tháng
    if (!me && sn === 1 && ky !== 'thang') P.pgs.forEach(n => { const c = caOf(L, tu, n); if (!map[n] && c.ca && c.tt === 'off') delete ctPg[n]; });
    const ctOf = t => ctPg[t] || 0;
    const bang = Object.values(map).map(m => {
      const don = gopDon(m.rows), ct = ctOf(m.pg);
      return { pg: m.pg, soDon: don.length, chinh: m.chinh, them: m.them, slThem: m.slThem, tong: m.tong, chiTieu: ct, phanTram: ct ? Math.round(m.tong / ct * 100) : null,
        tyLeThem: don.length ? Math.round(m.slThem / don.length * 10) / 10 : 0,
        nvBan: Object.entries(m.nv).sort((a, b) => b[1] - a[1]).map(([ten, sl]) => ({ ten, sl })),
        don: don.map(d => ({ maDon: d.maDon, gio: d.gio, nv: d.nv, tong: d.tong, items: d.items })) };
    }).sort((a, b) => b.tong - a.tong);
    const pgs = me ? [me] : P.pgs;
    const tongCT = pgs.reduce((s, n) => s + ctOf(n), 0);
    const bl = bangLich(all, pgs, L, lichTu, den, hn);
    const chuaCo = bl.filter(r => !map[r.pg] && r.o.some(o => o.tt === 'thieu' || o.tt === 'nay')).map(r => r.pg);
    const baoDong = [], nghiHomNay = [];
    if (hn >= tu && hn <= den) {
      const co = {}; rows.forEach(r => { if (r[1] === hn) co[r[3]] = 1; });
      pgs.forEach(n => { if (co[n]) return; const c = caOf(L, hn, n); if (c.tt === 'off') nghiHomNay.push({ pg: n, ca: c.ca || 'Không xếp lịch' }); else baoDong.push({ pg: n, ca: c.ca }); });
    }
    return { tu, den, soNgay: sn, ctPg: me ? { [me]: ctOf(me) } : ctPg, bang, tongAll, nhomTong, chuaCo, tongCT, topSP: Object.values(sp).sort((a, b) => b.sl - a.sl || b.dt - a.dt).slice(0, 60),
      soDon: Object.keys(donAll).length, slThem: slThemAll,
      kyTruoc: { tu: truocTu, den: truocDen, tong: truoc.tong, soDon: Object.keys(truoc.don).length, slThem: truoc.them }, baoDong, nghiHomNay, homNay: hn };
  }

  /** Đã bán từ đầu tháng + target tháng của 1 PG */
  async function thangCua(env, P, pg) {
    const hn = nowInfo_().date, r = await env.DB.prepare('SELECT COALESCE(SUM(gia),0) g FROM pg_don WHERE day>=? AND day<=? AND pg=?').bind(hn.slice(0, 8) + '01', hn, pg).first();
    return { ct: (await ctThang(env, P, hn.slice(0, 7)))[pg] || 0, tong: (r && r.g) || 0, d: +hn.slice(8), n: new Date(Date.UTC(+hn.slice(0, 4), +hn.slice(5, 7), 0)).getUTCDate() };
  }

  /* ---------- các hàm trang gọi ---------- */
  const F = {
    async appLayDanhSach(env, s, P) {
      const me = s.level >= 2 ? '' : s.name, ct = {};
      const pgs = me ? (P.pgs.indexOf(me) >= 0 ? [me] : []) : P.pgs;
      const hn = nowInfo_().date, cm = await ctThang(env, P, hn.slice(0, 7)); pgs.forEach(n => { ct[n] = Math.round(cm[n] / soNgayT(hn) / 1e5) * 1e5; });
      return { tatCa: P.names, ct, pg: pgs, nv: P.nvs, nhom: await nhom(env), homNay: nowInfo_().date, phutXoa: PHUT_XOA, ver: VER, me, admin: s.level >= 2, thang: me && pgs.length ? await thangCua(env, P, me) : null,
        coDon: s.level >= 2 ? !!(await env.DB.prepare('SELECT 1 FROM pg_don LIMIT 1').first()) : true };
    },
    async appLuuBaoCao(env, s, P, d) {
      d = d || {};
      const pg = s.level >= 2 ? String(d.pg || '') : s.name;
      if (!pg || P.pgs.indexOf(pg) < 0) fail('Chưa chọn tên PG');
      if (!d.nvBan) fail('Chưa chọn NV bán hàng');
      if (!d.spChinh || !d.spChinh.ten) fail('Chưa nhập sản phẩm chính');
      const t = now(), v = vn(t), day = v.slice(0, 10);
      const ma = 'DH' + v.slice(2, 4) + v.slice(5, 7) + v.slice(8, 10) + v.slice(11, 13) + v.slice(14, 16) + v.slice(17, 19) + Math.floor(Math.random() * 9000 + 1000);
      const rows = [[ma, 0, t, day, pg, String(d.nvBan).slice(0, 60), 'Chính', String(d.spChinh.nhom || '').slice(0, 40), String(d.spChinh.ten).slice(0, 200), so(d.spChinh.gia)]];
      (d.banThem || []).slice(0, 40).forEach(b => { if (b && b.ten) rows.push([ma, rows.length, t, day, pg, String(d.nvBan).slice(0, 60), 'Bán thêm', String(b.nhom || '').slice(0, 40), String(b.ten).slice(0, 200), so(b.gia)]); });
      await insertRows(env, rows);
      return { ok: true, maDon: ma, tong: rows.reduce((a, r) => a + r[9], 0) };
    },
    async appThang(env, s, P) { return s.level >= 2 ? null : thangCua(env, P, s.name); },
    async appDonCuaToi(env, s, P, pg) {
      const who = s.level >= 2 ? String(pg || '') : s.name, hn = nowInfo_().date, t = now();
      return gopDon(await rowsBy(env, 'pg=? AND day=?', [who, hn])).map(d => Object.assign(d, { xoaDuoc: t - d.ms < PHUT_XOA * 60000, conLai: Math.max(0, Math.ceil((PHUT_XOA * 60000 - (t - d.ms)) / 60000)) }));
    },
    async appPgXoaDon(env, s, P, pg, ma) {
      const d = gopDon(await rowsBy(env, 'ma=?', [String(ma)]))[0];
      if (!d) fail('Không tìm thấy đơn');
      if (s.level < 2 && d.pg !== s.name) fail('Đơn này không phải của bạn');
      if (s.level < 2 && now() - d.ms > PHUT_XOA * 60000) fail('Đã quá ' + PHUT_XOA + ' phút, nhờ quản lý xoá giúp');
      await env.DB.prepare('DELETE FROM pg_don WHERE ma=?').bind(d.maDon).run();
      return true;
    },
    async appLayThongKe(env, s, P, tu, den, ky) { return thongKe(env, P, s.level >= 2 ? '' : s.name, tu, den, ky); },
    /** % PG - NV (4.134.0, quản lý): từng cặp PG × NV bán được bao nhiêu, số ngày hai bạn có ca chung từ 1 tiếng, và phần doanh thu của NV có PG đi cùng.
       Doanh thu NV lấy từ sổ lũy kế ck_luy (triệu, quy đổi), chỉ so trên đúng những ngày đã có lũy kế. Khoảng dài hơn 92 ngày thì chỉ trả số đơn + tiền */
    async appCapNV(env, s, P, tuNgay, denNgay) {
      adm(s); const hn = nowInfo_().date, den = denNgay && denNgay < hn ? denNgay : hn, tu = tuNgay && tuNgay <= den ? tuNgay : den, dai = soNgay(tu, den) > 92;
      const D = gopDon(await rowsBy(env, 'day>=? AND day<=?', [tu, den])).map(d => ({ pg: d.pg, nv: d.nv, day: vn(d.ms).slice(0, 10), g: d.tong, kem: d.items.filter(i => i.loai !== 'Chính').length }));
      const C = {}, o = (pg, nv) => C[pg + '|' + nv] = C[pg + '|' + nv] || { pg, nv, g: 0, don: 0, kem: 0, ng: 0, gN: 0, dN: 0 }, ngD = {};
      D.forEach(d => { const c = o(d.pg, d.nv); c.g += d.g; c.don++; c.kem += d.kem; const k = d.pg + '|' + d.nv + '|' + d.day; (ngD[k] = ngD[k] || []).push(d); });
      if (dai) return { tu, den, dai, cap: Object.values(C), nv: {}, st: null, luy: '', ngayLich: 0 };
      const [R, mm, lk] = await Promise.all([rosterRange(env, tu, den).catch(() => ({})), maMap(env, H.staffNames, kvGet), env.DB.prepare("SELECT ma,day,json_extract(d,'$.dt') dt FROM ck_luy WHERE day>=? AND day<=?").bind(tu.slice(0, 8) + '01', den).all()]);
      const nvs = [...new Set(Object.values(mm).concat(D.map(d => d.nv)))], pgs = [...new Set(P.pgs.concat(D.map(d => d.pg)))], co = new Set();
      ngayDs(tu, den).forEach(d => pgs.forEach(pg => { const a = (R[d] || {})[pg]; if (!a) return; co.add(d);   // ngày chưa nhập lịch PG thì không biết có gặp nhau không: bỏ qua
        nvs.forEach(nv => { const b = R[d][nv], ds = ngD[pg + '|' + nv + '|' + d], ph = b ? a.ranges.reduce((t, x) => t + b.ranges.reduce((u, y) => u + Math.max(0, Math.min(x[1], y[1]) - Math.max(x[0], y[0])), 0), 0) : 0;
          if (ph < 60 && !ds) return; const c = o(pg, nv); c.ng++; (ds || []).forEach(x => { c.gN += x.g; c.dN++; }); }); }));
      const L = {}; (lk.results || []).forEach(r => { if (r.dt != null) (L[r.ma] = L[r.ma] || {})[r.day] = { dt: r.dt }; });
      const phan = (ma, loc) => { const x = ban(L, ma, tu, den, d => d.dt == null ? null : +d.dt); if (!x || !(x.v > 0)) return null; const N = new Set(x.ng); return { dt: x.v, den: x.den, g: D.filter(d => loc(d) && N.has(d.day)).reduce((t, d) => t + d.g, 0) }; };
      const nv = {}; Object.keys(mm).forEach(ma => { const x = phan(ma, d => d.nv === mm[ma]); if (x) nv[mm[ma]] = x; }); const st = phan('', () => true);
      return { tu, den, cap: Object.values(C), nv, st, luy: st ? st.den : '', ngayLich: co.size };
    },
    async appLichTheoDoi(env, s, P, tuNgay, denNgay) {
      const hn = nowInfo_().date, den = denNgay || hn;
      let tu = tuNgay && tuNgay <= den ? tuNgay : addDays_(den, -13), catBot = false;
      if (addDays_(tu, LICH_MAX - 1) < den) { tu = addDays_(den, -(LICH_MAX - 1)); catBot = true; }
      const me = s.level >= 2 ? '' : s.name, L = await lich(env, tu, den);
      const all = await rowsBy(env, me ? 'day>=? AND day<=? AND pg=?' : 'day>=? AND day<=?', me ? [tu, den, me] : [tu, den]);
      return { tu, den, ngay: ngayDs(tu, den), pg: bangLich(all, me ? [me] : P.pgs, L, tu, den, hn), coLich: Object.keys(L).length > 0, catBot, homNay: hn };
    },
    /* ---- quản lý (ADMIN app, không còn PIN) ---- */
    async appAdminDangNhap(env, s, P) { adm(s); return { nv: nvList(P), nhom: await nhom(env) }; },
    async appAdminLuuNV() { fail('Đóng hẳn app rồi mở lại để dùng màn Chỉ tiêu mới.'); },   // bản trang cũ còn trong máy
    async appCtXem(env, s, P) { adm(s); return ctXem(env, P); },
    async appCtLuu(env, s, P, d) {
      adm(s); d = d || {}; const tong = Math.round(so(d.tong)), rieng = {}; if (!(tong > 0) || tong > 1e6) fail('Nhập target cả nhóm, tính bằng triệu');
      P.pgs.forEach(n => { const v = (d.rieng || {})[n]; if (v != null && v !== '') rieng[n] = Math.round(so(v)); });
      const rs = Object.values(rieng).reduce((a, b) => a + b, 0), con = P.pgs.length - Object.keys(rieng).length;
      if (con ? rs > tong : rs !== tong) fail(con ? 'Các số đặt riêng đã vượt target cả nhóm' : 'Các số đặt riêng cộng lại phải bằng target cả nhóm');
      const m = nowInfo_().date.slice(0, 7), tg = (await kvGet(env, 'pgs_tg')) || {}; tg[m] = { tong, rieng, at: now() }; await kvSet(env, 'pgs_tg', tg); P.tg = tg;
      return ctXem(env, P);
    },
    async appAdminLuuNhom(env, s, P, pin, list) {
      adm(s);
      const l = (list || []).filter(n => n && String(n.ten || '').trim()).slice(0, 60).map(n => ({ ten: String(n.ten).trim().slice(0, 40), icon: String(n.icon || '📦').slice(0, 8), chinh: !!n.chinh, them: !!n.them }));
      if (!l.length) fail('Cần ít nhất 1 nhóm hàng');
      await kvSet(env, 'pgs_nhom', l); return { nhom: l };
    },
    async appAdminLayDon(env, s, P, pin, ngay) { adm(s); return gopDon(await rowsBy(env, 'day=?', [String(ngay || nowInfo_().date)])); },
    async appAdminXoaDon(env, s, P, pin, ma) { adm(s); await env.DB.prepare('DELETE FROM pg_don WHERE ma=?').bind(String(ma)).run(); return true; },
    async appAdminHeThong(env, s) {
      adm(s);
      const r = await env.DB.prepare('SELECT COUNT(DISTINCT ma) n, MIN(day) a, MAX(day) b FROM pg_don').first();
      return { n: r.n || 0, ver: VER, loader: true, ntfy: '', sheetUrl: '', lich: 'Ca PG lấy từ Lịch làm việc của app. Đang có ' + (r.n || 0) + ' đơn' + (r.a ? ' (' + r.a.slice(8) + '/' + r.a.slice(5, 7) + ' → ' + r.b.slice(8) + '/' + r.b.slice(5, 7) + ')' : '') + '.' };
    },
    async appAdminTaiLaiLich(env, s, P) { return F.appAdminHeThong(env, s, P); },
    async appReload() { return { ver: VER }; },
    async appAdminDoiPin() { fail('Không còn mật khẩu riêng: quyền quản lý theo tài khoản ADMIN của app.'); },
    async appAdminLuuNtfy() { fail('Đã bỏ NTFY, thông báo đi qua app.'); },
    async appAdminTestNtfy() { fail('Đã bỏ NTFY, thông báo đi qua app.'); },
    /** Chép 1 lần từ Sheet "Báo cáo bán hàng PG - ĐMX" (DS_NV chỉ tiêu, DS_NHOM, BaoCao). Sheet giữ nguyên. */
    async appImport(env, s, P) {
      adm(s);
      const G = new Ctx(env);
      const q = "name='Báo cáo bán hàng PG - ĐMX' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
      const f = await (await google.gfetch(G, 'https://www.googleapis.com/drive/v3/files?fields=files(id)&q=' + encodeURIComponent(q))).json();
      const id = f.files && f.files[0] && f.files[0].id; if (!id) fail('Không thấy Sheet "Báo cáo bán hàng PG - ĐMX" trong Drive.');
      const out = { don: 0, dong: 0, ct: 0, nhom: 0, la: [] };
      const nv = await google.sheetValues(G, id, "'DS_NV'");
      const ct = Object.assign({}, P.ct);
      nv.slice(1).forEach(r => { if (String(r[1] || '').trim().toUpperCase() !== 'PG') return; const n = mapName(P.names, r[0]); if (P.pgs.indexOf(n) < 0) { out.la.push(String(r[0])); return; } ct[n] = { ngay: so(r[2]), thang: so(r[3]) }; out.ct++; });
      await kvSet(env, 'pgs_ct', ct);
      try {
        const nh = await google.sheetValues(G, id, "'DS_NHOM'");
        const l = nh.slice(1).filter(r => String(r[0] || '').trim()).map(r => ({ ten: String(r[0]).trim(), icon: String(r[1] || '📦'), chinh: /true|x|1/i.test(String(r[2])), them: /true|x|1/i.test(String(r[3])) }));
        if (l.length) { await kvSet(env, 'pgs_nhom', l); out.nhom = l.length; }
      } catch (e) {}
      const bc = await google.sheetValues(G, id, "'BaoCao'");
      const idx = {}, rows = [];
      bc.slice(1).forEach(r => {
        const ma = String(r[2] || '').trim(); if (!ma) return;
        const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(String(r[0] || '')); if (!m) return;
        const at = Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0)) - 7 * 3600e3;
        const n = idx[ma] = (idx[ma] == null ? 0 : idx[ma] + 1);
        rows.push([ma, n, at, vn(at).slice(0, 10), mapName(P.names, r[3]), mapName(P.names, r[4]), String(r[5] || 'Chính'), String(r[6] || ''), String(r[7] || ''), so(r[8])]);
      });
      await insertRows(env, rows, true);
      out.don = Object.keys(idx).length; out.dong = rows.length;
      return out;
    }
  };
  function adm(s) { if (s.level < 2) fail('Chỉ ADMIN dùng phần quản lý.'); }
  function nvList(P) {
    return P.pgs.map(n => ({ ten: n, vaiTro: 'PG', ctNgay: so((P.ct[n] || {}).ngay), ctThang: so((P.ct[n] || {}).thang), nghi: false }))
      .concat(P.nvs.map(n => ({ ten: n, vaiTro: 'NV', ctNgay: 0, ctThang: 0, nghi: false })));
  }
  async function insertRows(env, rows, replace) {
    for (let i = 0; i < rows.length; i += 300) {
      await env.DB.prepare('INSERT ' + (replace ? 'OR REPLACE ' : '') + "INTO pg_don(ma,n,at,day,pg,nv,loai,nhom,ten,gia) SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]'),json_extract(value,'$[4]'),json_extract(value,'$[5]'),json_extract(value,'$[6]'),json_extract(value,'$[7]'),json_extract(value,'$[8]'),json_extract(value,'$[9]') FROM json_each(?)")
        .bind(JSON.stringify(rows.slice(i, i + 300))).run();
    }
  }

  /** 15:00 & 19:00: nhắc PG có ca hôm nay (theo Lịch làm việc) mà chưa có đơn */
  async function cron(env) {
    const t = nowInfo_(), h = Math.floor(t.min / 60);
    if ((h !== 15 && h !== 19) || chuaMo_(t.date)) return;
    const k = 'pgsnhac:' + t.date + ':' + h; if (await kvGet(env, k)) return;
    await kvSet(env, k, now());
    const P = await people(env), L = await lich(env, t.date, t.date);
    const co = new Set(((await env.DB.prepare('SELECT DISTINCT pg FROM pg_don WHERE day=?').bind(t.date).all()).results || []).map(x => x.pg));
    const ds = P.pgs.filter(n => !co.has(n) && caOf(L, t.date, n).tt === 'lam');
    if (ds.length) await notify(env, { kind: 'pgs', title: '🛒 Bạn chưa có đơn hôm nay', body: 'Đã ' + h + ':00 mà bạn chưa nhập đơn nào. Có đơn thì bấm Bán hàng ở thanh dưới để nhập nhé.', staff: ds, admin: false, force: true, url: '/#bh', lap: 'pgs:' + t.date });
  }

  async function route(env, req) {
    const j = (b, st) => new Response(JSON.stringify(b), { status: st || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    try {
      const s = await session(env, req);
      const b = await req.json().catch(() => ({})), fn = String(b.fn || '');
      if (!/^app[A-Z]\w*$/.test(fn) || !F[fn]) return j({ ok: false, error: 'Không có hàm ' + fn });
      const P = await people(env);
      if (s.level < 2 && P.pgs.indexOf(s.name) < 0) return j({ ok: false, error: 'Mục Bán hàng chỉ dành cho PG.' });
      return j({ ok: true, r: await F[fn](env, s, P, ...(Array.isArray(b.args) ? b.args : [])) });
    } catch (e) {
      return j({ ok: false, error: e.message || String(e) }, e instanceof E ? 200 : (e.status || 500));
    }
  }
  /** Tổng quan ADMIN: đơn hôm nay + PG có ca mà chưa có đơn */
  async function overview(env) {
    const t = nowInfo_(), P = await people(env), L = await lich(env, t.date, t.date);
    const r = await env.DB.prepare('SELECT COUNT(DISTINCT ma) n, COALESCE(SUM(gia),0) g FROM pg_don WHERE day=?').bind(t.date).first();
    const co = new Set(((await env.DB.prepare('SELECT DISTINCT pg FROM pg_don WHERE day=?').bind(t.date).all()).results || []).map(x => x.pg));
    const ca = P.pgs.filter(n => caOf(L, t.date, n).tt === 'lam');
    return { don: (r && r.n) || 0, tien: (r && r.g) || 0, ca: ca.length, co: ca, mo: chuaMo_(t.date) ? 1 : 0, chua: chuaMo_(t.date) ? [] : ca.filter(n => !co.has(n)) };
  }
  return { route, cron, overview };
}
