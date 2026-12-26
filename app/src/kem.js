// Kèm cặp + đo thay đổi (4.98.0, 26/12, anh duyệt hình mẫu; thay roadshow 1 mình, khoá OFF, tăng ca quan sát của Cam kết).
// phanTich = điểm mạnh, điểm hụt từng bạn so với MỨC GIỮA (trung vị) của team, từ lũy kế ảnh cá nhân (bảng ck_luy, camket.js chép).
// Mỗi phiếu (bảng kem): 1 bạn, 1 môn, 14 ngày, 3 buổi quản lý chấm 5 ý. Không ghi vi phạm, không phạt.
// doThayDoi = số bán môn đó trước và trong khi kèm, tính theo NGÀY LÀM (OFF không tính), trừ phần cả team cùng tăng hoặc giảm; hết kèm 14 ngày đo lại xem có giữ được không.
import { nowInfo_, addDays_, isoDow_ } from './gas/core.js';
import { doanThang, soT, dvT, tron, tenMon } from './camket.js';

export const Y5 = ['Hỏi nhu cầu', 'Chọn đúng máy cho khách', 'Giải thích dễ hiểu', 'Xử lý khi khách chê', 'Mời kèm và chốt'];
export const LY = ['Quên mời', 'Chưa rành sản phẩm', 'Ngại mời', 'Khách chê là bỏ'];
export const DON = '@don';
const NG = 14, TUAN = 6;   // 14 ngày/phiếu · quy mọi số về 1 tuần làm 6 ngày cho dễ so
const now = () => Date.now(), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const vn = ms => new Date(ms + 7 * 3600e3).toISOString(), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const thu = d => (isoDow_(d) === 7 ? 'CN' : 'T' + (isoDow_(d) + 1)) + ' ' + dm(d);
const short = n => String(n || '').replace(/\s*\(.*\)$/, ''), clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const js = (s, v) => { try { return JSON.parse(s) || v; } catch { return v; } };
const giua = l => { const a = l.slice().sort((x, y) => x - y), n = a.length; return !n ? 0 : n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
export const dv = k => k.mon === DON ? ' đơn' : k.sl ? ' cái' : ' tr';

/* ================= phần tính, không đọc ghi dữ liệu (thử: node app/tools/thu-kem.mjs) ================= */

/** Khoảng a..b lấy lũy kế ngày nào trừ ngày nào. L = các ngày bạn đó có số (đã xếp). Lũy kế về 0 đầu tháng nên tách theo tháng; thiếu mốc trước a thì lấy ngày đầu tiên có số làm mốc */
export function catDoan(L, a, b) {
  const o = [];
  doanThang(a, b).forEach(([x, y]) => {
    const c = L.filter(d => d >= x && d <= y).pop(), dau = x.slice(0, 8) + '01'; if (!c) return;
    const g = x === dau ? '' : L.filter(d => d < x && d >= dau).pop() || L.find(d => d >= x);
    if (g < c) o.push({ g, c, tu: g ? addDays_(g, 1) : dau });
  });
  return o;
}
/** Lấy 1 con số trong dòng lũy kế: số đơn, doanh thu, hoặc số bán của môn (đổi cách viết tên môn vẫn nhận) */
export const layOf = mon => mon === DON ? d => d.bill == null ? null : +d.bill : mon === '@dt' ? d => d.dt == null ? null : +d.dt : d => { const m = d.m || {}, t = m[mon] ? mon : Object.keys(m).find(x => tenMon(x) === tenMon(mon)); return t ? +m[t][1] : null; };
/** Số bán trong khoảng: {v, ng: các ngày tính được, den} · null = không có số */
export function ban(C, ma, a, b, lay) {
  const V = C[ma] || {}, ng = []; let v = 0, den = '';
  catDoan(Object.keys(V).sort(), a, b).forEach(s => { const z = lay(V[s.c] || {}), w = s.g ? lay(V[s.g] || {}) : 0; if (z == null || w == null) return; v += Math.max(0, z - w); for (let d = s.tu; d <= s.c; d = addDays_(d, 1)) ng.push(d); den = s.c; });
  return ng.length ? { v: r2(v), ng, den } : null;
}
/** Số ngày làm trong danh sách ngày; ngày chưa có lịch tính 6/7 */
export const ngayLam = (ng, ca) => ng.reduce((a, d) => { const c = ca(d); return a + (c ? c.c === 'W' ? 1 : 0 : 6 / 7); }, 0);

/** Đo thay đổi của 1 phiếu. C = {ma: {ngày: lũy kế}}, ca(d) = lịch của bạn đó, nay = hôm nay */
export function doThayDoi(k, C, ca, nay) {
  const lay = layOf(k.mon), T0 = addDays_(k.tu, -NG), T1 = addDays_(k.tu, -1), het = [addDays_(nay, -1), k.den].sort()[0], S0 = addDays_(k.den, 1), S1 = addDays_(k.den, NG);
  const tuan = (x, l) => { if (!x) return null; const n = ngayLam(x.ng, ca); return n >= 0.8 ? r2(x.v / n * TUAN) : null; }, o = { at: now() };
  const doan = (a, b, l) => a <= b ? ban(C, k.ma, a, b, l) : null;
  const tr = doan(T0, T1, lay), sau = doan(k.tu, het, lay), g = k.goc || {}, du = tr && tr.ng.length >= 7;
  // số trước khi kèm: 14 ngày liền trước; chưa đủ 7 ngày có số thì lấy nhịp cả tháng lúc lập phiếu (uoc)
  o.tr = du ? tuan(tr) : g.mon == null ? null : g.mon; if (!du) o.uoc = 1;
  o.v = sau ? sau.v : 0; o.den = sau ? sau.den : ''; o.nl = sau ? Math.round(ngayLam(sau.ng, ca)) : 0; o.sau = tuan(sau);
  o.tuan = [[T0, addDays_(k.tu, -8)], [addDays_(k.tu, -7), T1], [k.tu, addDays_(k.tu, 6)], [addDays_(k.tu, 7), k.den]].map(([a, b]) => { const x = a > het && a >= k.tu ? null : doan(a, b < het || b < k.tu ? b : het, lay); return x && x.ng.length >= 3 ? tuan(x) : null; });
  // đà của các bạn còn lại (cùng cách, theo ngày thường): cả team cùng tăng thì không tính là nhờ kèm
  if (sau && tr && o.tr != null) {
    let a = 0, b = 0; Object.keys(C).forEach(ma => { if (!ma || ma === k.ma) return; const x = ban(C, ma, T0, T1, lay), y = ban(C, ma, k.tu, het, lay); if (x && y) { a += x.v / x.ng.length; b += y.v / y.ng.length; } });
    if (a * NG >= (k.sl || k.mon === DON ? 5 : 3)) o.da = r2(Math.min(3, Math.max(0.3, b / a)));
  }
  if (o.sau != null && o.tr != null) {
    o.kv = r2(o.tr * (o.da || 1)); o.hon = r1((o.sau - o.kv) / TUAN * o.nl);
    const nho = (k.sl || k.mon === DON) && o.tr / TUAN * 12 + o.v < 3;
    o.muc = o.nl < 3 || nho ? 'it' : !o.kv ? o.sau > 0 ? 'moi' : 'chua' : o.sau >= o.kv * 1.5 ? 'ro' : o.sau >= o.kv * 1.1 ? 'co' : o.sau > o.kv * 0.9 ? 'chua' : 'giam';
  } else o.muc = 'it';
  // các số đi kèm: đơn mỗi tuần, tiền mỗi đơn, doanh thu mỗi tuần
  const cap = (l, goc) => { const x = doan(T0, T1, l), y = doan(k.tu, het, l), p = x && x.ng.length >= 7 ? tuan(x) : goc == null ? null : goc, q = tuan(y); return p == null || q == null ? null : [r1(p), r1(q)]; };
  o.dt = cap(layOf('@dt'), g.dt); o.don = cap(layOf(DON), g.don); if (o.dt && o.don && o.don[0] && o.don[1]) o.tien = [r1(o.dt[0] / o.don[0]), r1(o.dt[1] / o.don[1])];
  // hết kèm 14 ngày: còn giữ được không
  if (nay > S0) { const x = doan(S0, [addDays_(nay, -1), S1].sort()[0], lay), y = tuan(x); if (y != null && x.ng.length >= 7) o.giu = { v: y, den: x.den, xong: x.den >= S1 || nay > addDays_(S1, 3) ? 1 : 0, muc: o.sau == null ? '' : y >= o.sau * 0.8 ? 'giu' : y >= (o.tr || 0) * 1.1 && y > 0 ? 'phan' : 'cu' }; else if (nay > addDays_(S1, 3)) o.giu = { v: null, xong: 1, muc: '' }; }
  const D = (k.buoi || []).filter(b => b.at).map(b => b.diem.reduce((a, x) => a + x, 0)); if (D.length) o.diem = [D[0], D[D.length - 1]];
  return o;
}

/** Điểm mạnh, điểm hụt của cả team. V = {ma: {day, d}}, ST = dòng siêu thị (d), ten(ma) = tên app, moi = đang dùng số tháng trước */
export function tinhPT(V, ST, ten, moi) {
  // ve = siêu thị đã về số hoặc đang đủ nhịp về số: không gợi ý kèm môn đó nữa
  const M = ST.mon.map(([t, sl, th, tg]) => ({ t, n: tenMon(t), sl, ve: !moi && tg > 0 && th / (ST.ngay || 30) * (ST.tong || 30) >= tg, tg: !tg ? 0 : sl ? Math.max(1, Math.round(tg / ST.soNV)) : tg / ST.soNV })).filter(m => m.tg > 0);
  const L = Object.keys(V).filter(ma => ma && ten(ma)).map(ma => { const d = V[ma].d; return { ma, nv: ten(ma), day: V[ma].day, dt: d.dt, p: d.p, dat: d.dat, n: d.n, don: d.bill == null ? null : +d.bill, kem: d.bk == null ? null : +d.bk, tg: d.tg, m: d.m || {} }; });
  const tm = Math.max(0, ...L.map(x => x.tg || 0)), DU = L.filter(x => x.tg == null || x.tg >= tm * 0.7), co = f => DU.map(f).filter(v => v != null), T = { don: Math.round(giua(co(x => x.don))), tien: r1(giua(co(x => x.don ? x.dt / x.don : null))), kem: Math.round(giua(co(x => x.kem))), n: L.length };
  const so = (x, m) => +((x.m[m.t] || [0, 0])[1]) || 0, tb = giua(M.filter(m => !m.sl).map(m => m.tg)) || 1;
  M.forEach(m => { m.giua = giua(L.map(x => so(x, m))); });
  L.forEach(x => {
    const nd = +x.day.slice(8), ky = v => v / nd * NG, muc = (a, b, sl) => tron(Math.max(sl ? 1 : 0.1, a < b ? (a + b) / 2 : a * 1.25), sl);   // mục tiêu = nửa đường từ mức của bạn tới mức giữa team
    const A = M.map(m => { const v = so(x, m), gi = L.filter(y => y !== x).sort((a, b) => so(b, m) - so(a, m))[0]; return { t: m.t, n: m.n, sl: m.sl, v: r1(v), pc: Math.round(v / m.tg * 100), giua: Math.round(m.giua / m.tg * 100), ve: m.ve, hut: (m.giua - v) * (m.sl ? tb / m.tg : 1), truoc: r1(ky(v)), kyGiua: r1(ky(m.giua)), so: muc(ky(v), ky(m.giua), m.sl), gioi: gi && so(gi, m) > v ? gi.nv : '', gioiP: gi ? Math.round(so(gi, m) / m.tg * 100) : 0 }; });
    x.tat = A.filter(a => !a.ve).sort((a, b) => a.pc - b.pc); x.manh = A.filter(a => a.pc >= 100 && a.v >= (a.sl ? 2 : 3)).sort((a, b) => b.pc - a.pc).slice(0, 3); if (!x.manh.length) x.manh = A.filter(a => a.v > 0).sort((a, b) => b.pc - a.pc).slice(0, 2);
    x.yeu = A.filter(a => !a.ve && a.pc < 100).sort((a, b) => b.hut - a.hut || a.pc - b.pc).slice(0, 6);
    x.tien = x.don ? r1(x.dt / x.don) : null;
    // rất ít đơn thì học mời khách trước, chưa học từng món
    if (x.don != null && T.don) { const d = { t: DON, n: 'Cách mời khách', sl: 0, v: x.don, pc: Math.round(x.don / T.don * 100), giua: 100, truoc: Math.round(ky(x.don)), kyGiua: Math.round(ky(T.don)), so: Math.round((ky(x.don) + ky(T.don)) / 2), gioi: (L.filter(y => y !== x).sort((a, b) => (b.don || 0) - (a.don || 0))[0] || {}).nv || '' }; if (d.gioi === x.nv) d.gioi = ''; d.so = Math.max(1, x.don < T.don ? d.so : Math.round(ky(x.don) * 1.25)); if (x.don < T.don * 0.5) x.yeu.unshift(d); else if (x.don < T.don * 0.8) x.yeu.push(d); x.tat.push(d); }
  });
  L.forEach(x => { delete x.m; });
  return { team: T, L };
}

/* ================= máy chủ ================= */
export function kemRoutes(H, K) {
  const { body, fail, kvGet, kvSet } = H, { all, one, run, lich, bao, baoQL, ctx, byOf, log, soLieu, yeuOf } = K;
  const row = r => r && Object.assign({}, r, { goc: js(r.goc, {}), buoi: js(r.buoi, []), kq: js(r.kq, {}) });
  const MO = "SELECT * FROM kem WHERE st IN ('dang','cho')", CHAM = "SELECT ky,den,nv,st,kq FROM ck WHERE st IN ('dat','truot') AND den>=?";
  const buoiToi = k => k.buoi.findIndex(b => !b.at), luu = (env, k) => run(env, 'UPDATE kem SET st=?, buoi=?, kq=?, so=?, kem=?, ls=? WHERE id=?', k.st, JSON.stringify(k.buoi), JSON.stringify(k.kq), k.so, k.kem, k.ls, k.id);
  const ghi = (k, s) => { k.ls = log(k, s); };

  /** Tính lại số đo cho các phiếu: chỉ đọc đúng những ngày cần (2 câu truy vấn cho mọi phiếu) */
  async function tinh(env, L, nay) {
    if (!L.length) return;
    const a = addDays_(L.map(k => k.tu).sort()[0], -NG), co = await all(env, "SELECT ma,day FROM ck_luy WHERE day>=? AND ma!=''", a.slice(0, 8) + '01'), N = {}, can = {};
    co.forEach(x => (N[x.ma] = N[x.ma] || []).push(x.day)); Object.values(N).forEach(l => l.sort());
    L.forEach(k => { const m = [addDays_(k.tu, -NG), addDays_(k.tu, -8), addDays_(k.tu, -7), addDays_(k.tu, -1), k.tu, addDays_(k.tu, 6), addDays_(k.tu, 7), k.den, addDays_(k.den, 1), addDays_(k.den, NG)], R = [[0, 3], [0, 1], [2, 3], [4, 7], [4, 5], [6, 7], [8, 9]]; Object.values(N).forEach(l => R.forEach(([i, j]) => catDoan(l, m[i], m[j]).forEach(s => { can[s.c] = 1; if (s.g) can[s.g] = 1; }))); });
    const ds = Object.keys(can).sort(), C = {}; for (let i = 0; i < ds.length; i += 90) { const p = ds.slice(i, i + 90); (await all(env, "SELECT ma,day,d FROM ck_luy WHERE ma!='' AND day IN (" + p.map(() => '?').join(',') + ')', ...p)).forEach(x => { (C[x.ma] = C[x.ma] || {})[x.day] = js(x.d, {}); }); }
    const ca = await lich(env, a, nay); L.forEach(k => { k.kq = doThayDoi(k, C, d => ca(k.nv, d), nay); });
  }

  /* ---------- xem ---------- */
  async function phanTich(env, nay) { const S = await soLieu(env, nay); return S.ST ? Object.assign(tinhPT(S.V, S.ST.d, S.ten, S.moi), { day: S.ST.day }) : { team: {}, L: [], day: '' }; }
  const gon = k => ({ id: k.id, nv: k.nv, mon: k.mon, n: k.n, dv: dv(k), sl: k.sl, tu: k.tu, den: k.den, kem: k.kem, so: k.so, vong: k.vong, st: k.st, buoi: k.buoi, kq: k.kq, at: k.at });
  /** Kỳ chấm gần nhất chưa đạt mà chưa có phiếu kèm */
  const truotCho = (R, D) => { const G = {}; R.forEach(r => { if (!G[r.nv] || G[r.nv].ky < r.ky) G[r.nv] = r; }); return Object.values(G).filter(r => r.st === 'truot' && !js(r.kq, {}).bo && !D.some(k => k.nv === r.nv)); };
  /** Việc quản lý phải làm. Hai câu truy vấn này giống hệt nhau ở mọi chỗ gọi để /api/b4/home chỉ hỏi D1 một lần */
  async function viec(env, nay) {
    const D = (await all(env, MO)).map(row), R = await all(env, CHAM, addDays_(nay, -8)), o = [];
    D.forEach(k => { const i = buoiToi(k); if (k.st === 'cho') o.push({ k: 'ket', id: k.id, nv: k.nv, t: 'hết 2 tuần kèm, chưa đạt', s: k.n + ' ' + soT(k.kq.v) + '/' + soT(k.so) + dv(k) + '. Kèm tiếp hay thôi?', l: 'Xem' }); else if (i >= 0 && k.buoi[i].ngay <= nay) o.push({ k: 'buoi', id: k.id, i, nv: k.nv, t: 'kèm buổi ' + (i + 1), s: k.n + (k.buoi[i].ngay < nay ? ', trễ từ ' + dm(k.buoi[i].ngay) : ', hôm nay'), l: 'Chấm' }); });
    truotCho(R, D).forEach(r => o.push({ k: 'lap', nv: r.nv, ky: r.ky, t: 'chưa đạt cam kết', s: 'Chọn môn để kèm', l: 'Lập phiếu' }));
    return { viec: o, D };
  }
  /** Dòng ở trang Hôm nay của NV: hôm nay có buổi kèm (mình học hoặc mình dạy) */
  async function mini(env, n, nay) {
    const o = []; (await all(env, MO)).map(row).forEach(k => { const i = buoiToi(k), hoc = k.nv === n; if (!hoc && k.kem !== n) return; o.push({ id: hoc ? k.id : 'day', hoc: hoc ? 1 : 0, t: hoc ? 'Buổi kèm ' + (i + 1) + ': ' + k.n : 'Kèm ' + short(k.nv) + ': ' + k.n, s: hoc ? (k.kem ? short(k.kem) + ' kèm, quản' : 'Quản') + ' lý xem bạn tư vấn 1 khách' : 'Buổi ' + (i + 1) + ' trên 3', nay: k.st === 'dang' && i >= 0 && k.buoi[i].ngay === nay ? 1 : 0 }); });
    return o;
  }

  /* ---------- cron (camket.js gọi mỗi 5 phút, moi = vừa có ảnh Dashboard mới) ---------- */
  async function cron(env, t, moi) {
    if (t.min < 420) return; let L = (await all(env, "SELECT * FROM kem WHERE st IN ('dang','cho') OR (st IN ('dat','thoi') AND den>=? AND json_extract(kq,'$.giu.xong') IS NULL)", addDays_(t.date, -NG - 5))).map(row); if (!L.length) return;
    let S = (await kvGet(env, 'kem_sent')) || {}; const s0 = JSON.stringify(S); if (S.d !== t.date) S = { d: t.date, k: [] };
    const once = async (k, fn) => { if (S.k.indexOf(k) >= 0) return false; S.k.push(k); try { await fn(); } catch (e) { console.warn('kem ' + k, e && e.message); } return true; };
    if (moi || S.k.indexOf('tinh') < 0) {
      if (S.k.indexOf('tinh') < 0) S.k.push('tinh'); await tinh(env, L, t.date);
      for (const k of L) {
        if (k.st === 'dang' && t.date > k.den && (k.kq.den >= k.den || t.date > addDays_(k.den, 3))) {
          const ok = k.kq.v + 0.05 >= k.so, s = k.n + ' ' + soT(k.kq.v) + '/' + soT(k.so) + dv(k) + (k.kq.diem ? ', tư vấn từ ' + k.kq.diem[0] + ' lên ' + k.kq.diem[1] + ' điểm' : ''); k.st = ok ? 'dat' : 'cho'; ghi(k, (ok ? 'Đạt mục tiêu: ' : 'Hết 2 tuần, chưa đạt: ') + s);
          await bao(env, k.nv, ok ? 'Đạt mục tiêu ' + k.n : 'Hết 2 tuần học ' + k.n, s + (ok ? '. Giữ nhịp nhé, 2 tuần nữa app đo lại.' : '. Quản lý sẽ xem lại cùng bạn.'), k.id); await baoQL(env, short(k.nv) + (ok ? ' đạt mục tiêu kèm' : ' hết 2 tuần kèm, chưa đạt'), s + (ok ? '.' : '. Mở app chọn kèm thêm hoặc kết thúc.'));
        }
        const g = k.kq.giu; if (g && g.xong && g.muc && k.st !== 'dang') await baoQL(env, short(k.nv) + ': đo lại 2 tuần sau kèm', k.n + ' mỗi tuần ' + soT(g.v) + dv(k) + ', ' + { giu: 'giữ được', phan: 'giảm một phần', cu: 'về lại mức cũ' }[g.muc] + ' (lúc kèm ' + soT(k.kq.sau) + ', trước đó ' + soT(k.kq.tr) + ').');
        await luu(env, k);
      }
    }
    // tới buổi: trùng ngày OFF thì dời, sáng báo người học, người dạy, quản lý; 17:00 nhắc quản lý buổi chưa chấm
    const D = L.filter(k => k.st === 'dang' && buoiToi(k) >= 0);
    if (D.some(k => k.buoi[buoiToi(k)].ngay <= t.date) && t.min >= 450 && t.min < 1260) {
      await once('sang', async () => {
        const ca = await lich(env, t.date, addDays_(t.date, 7)), H2 = [];
        for (const k of D) {
          const i = buoiToi(k), b = k.buoi[i]; if (b.ngay !== t.date) continue; const c = ca(k.nv, t.date);
          if (c && c.c !== 'W') { b.ngay = lamTu(ca, k.nv, addDays_(t.date, 1)); ghi(k, 'Buổi ' + (i + 1) + ' trùng ngày nghỉ, dời sang ' + thu(b.ngay)); await luu(env, k); continue; }
          H2.push(short(k.nv) + ': ' + k.n + ', buổi ' + (i + 1) + (k.kem ? ', ' + short(k.kem) + ' dạy' : ''));
          await bao(env, k.nv, 'Hôm nay kèm buổi ' + (i + 1) + ': ' + k.n, (k.kem ? short(k.kem) + ' kèm bạn. ' : '') + 'Quản lý sẽ xem bạn tư vấn 1 khách.', k.id); if (k.kem && k.kem !== k.nv) await bao(env, k.kem, 'Hôm nay kèm ' + short(k.nv) + ': ' + k.n, 'Buổi ' + (i + 1) + ' trên 3. Chỉ bạn cách bạn vẫn bán.');
        }
        if (H2.length) await baoQL(env, 'Hôm nay có ' + H2.length + ' buổi kèm', H2.join('\n'));
      });
      if (t.min >= 1020) await once('chieu', async () => { const l = D.filter(k => k.buoi[buoiToi(k)].ngay <= t.date).map(k => short(k.nv) + ': ' + k.n + ', buổi ' + (buoiToi(k) + 1)); if (l.length) await baoQL(env, 'Còn ' + l.length + ' buổi kèm chưa chấm', l.join('\n')); });
    }
    if (JSON.stringify(S) !== s0) await kvSet(env, 'kem_sent', S);
  }
  const lamTu = (ca, n, d) => { for (let i = 0; i < 7; i++) { const x = addDays_(d, i), c = ca(n, x); if (!c || c.c === 'W') return x; } return d; };
  const moiId = () => 'K' + now().toString(36).toUpperCase() + crypto.randomUUID().slice(0, 4).toUpperCase();
  async function kOf(env, P, id) { const k = row(await one(env, 'SELECT * FROM kem WHERE id=?', String(id || ''))); if (!k || !P.ql && k.nv !== P.me && k.kem !== P.me) fail(404, 'Không tìm thấy phiếu kèm này.'); return k; }
  const chiTiet = (P, k) => Object.assign(gon(k), { nay: P.nay, ql: P.ql, me: P.me, y5: Y5, ly5: LY, ls: P.ql ? k.ls.split('\n').filter(Boolean).reverse() : [] });
  const qls = async env => ((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n));
  const qlOnly = P => { if (!P.ql) fail(403, 'Chỉ quản lý làm được việc này.'); };

  return {
    _cron: cron, _viec: viec, _mini: mini, _phanTich: phanTich, _tinh: tinh, _row: row, _gon: gon, _qls: qls,
    routes: {
      'GET /api/kem': async (env, req) => {
        const P = await ctx(env, req), o = { nay: P.nay, ql: P.ql };
        if (!P.ql) { const L = (await all(env, "SELECT * FROM kem WHERE (nv=? OR kem=?) AND st!='huy' ORDER BY at DESC LIMIT 12", P.me, P.me)).map(row); return Object.assign(o, { hoc: L.filter(k => k.nv === P.me).map(gon), day: L.filter(k => k.nv !== P.me && k.st === 'dang').map(gon) }); }
        const L = (await all(env, "SELECT * FROM kem WHERE st!='huy' ORDER BY at DESC LIMIT 60")).map(row), V = await viec(env, P.nay), A = await phanTich(env, P.nay), Y = yeuOf(P.cf), D = L.filter(k => k.st === 'dang' || k.st === 'cho'), tr = V.viec.filter(v => v.k === 'lap');
        const co = n => D.some(k => k.nv === n), can = A.L.filter(x => !co(x.nv) && x.yeu.length && (Y(x) || tr.some(v => v.nv === x.nv))).map(x => ({ nv: x.nv, p: x.p, dat: x.dat, n: x.n, don: x.don, truot: (tr.find(v => v.nv === x.nv) || {}).ky || '', yeu: Y(x), g: x.yeu[0] }));
        return Object.assign(o, { day: A.day, team: A.team, y5: Y5, qls: await qls(env), nvs: A.L.map(x => x.nv), can, viec: V.viec, ds: L.map(gon), khac: A.L.filter(x => !can.some(c => c.nv === x.nv) && !co(x.nv)).map(x => x.nv) });
      },
      'GET /api/kem/ct': async (env, req, url) => { const P = await ctx(env, req), k = await kOf(env, P, url.searchParams.get('id')), x = !P.ql && k.nv === P.me ? (await phanTich(env, P.nay)).L.find(y => y.nv === k.nv) : null; return Object.assign(chiTiet(P, k), { manh: x ? x.manh.map(m => m.n) : [] }); },
      /** Lập phiếu: nv = [tên], mon, kem, tu, so = {tên: số} */
      'POST /api/kem/lap': async (env, req) => {
        const P = await ctx(env, req), b = await body(req); qlOnly(P);
        const N = [].concat(b.nv || []).map(String).filter((v, i, a) => v && a.indexOf(v) === i), tu = String(b.tu || P.nay), kem = clean(b.kem, 60), A = await phanTich(env, P.nay), L = [];
        if (!N.length || N.length > 6) fail(400, 'Mỗi lần lập từ 1 tới 6 bạn.'); if (!/^\d{4}-\d\d-\d\d$/.test(tu) || tu < P.nay || tu > addDays_(P.nay, 21)) fail(400, 'Ngày bắt đầu trong 3 tuần tới.'); if (N.indexOf(kem) >= 0) fail(400, short(kem) + ' đang học môn này, chọn người khác kèm.');
        const tiep = b.tiep ? await kOf(env, P, b.tiep) : null; if (tiep && (tiep.st !== 'cho' || N.length !== 1 || N[0] !== tiep.nv)) fail(400, 'Phiếu cũ đã đóng, mở lại giúp.');
        const mo = (await all(env, MO)).filter(k => !tiep || k.id !== tiep.id), ca = await lich(env, addDays_(tu, -NG) < A.day.slice(0, 8) + '01' ? addDays_(tu, -NG) : A.day.slice(0, 8) + '01', addDays_(tu, NG));
        for (const n of N) {
          const x = A.L.find(y => y.nv === n); if (!x) fail(400, 'Chưa có số bán của ' + n + '.'); if (mo.some(k => k.nv === n)) fail(400, short(n) + ' đang có phiếu kèm. Mỗi lúc 1 môn thôi.');
          const m = x.tat.find(z => z.t === String(b.mon || '')); if (!m) fail(400, 'Chọn môn để kèm.'); const so = m.t === DON || m.sl ? Math.round(+((b.so || {})[n]) || 0) : r1(+((b.so || {})[n]) || 0); if (!(so > 0) || so > 9999) fail(400, 'Mục tiêu của ' + short(n) + ' chưa đúng.');
          const den = addDays_(tu, NG - 1), ng = []; for (let d = x.day.slice(0, 8) + '01'; d <= x.day; d = addDays_(d, 1)) ng.push(d); const nl = ngayLam(ng, d => ca(n, d)) || 1, tuan = v => v == null ? null : r2(v / nl * TUAN);
          const B = [lamTu(ca, n, tu)]; let b2 = lamTu(ca, n, addDays_(tu, 5)); if (b2 <= B[0]) b2 = addDays_(B[0], 1); let b3 = den; for (let d = den; d > b2; d = addDays_(d, -1)) { const c = ca(n, d); if (!c || c.c === 'W') { b3 = d; break; } } B.push(b2, b3);
          const k = { id: moiId(), nv: n, ma: x.ma, mon: m.t, n: m.n, sl: m.sl ? 1 : 0, tu, den, kem, so, vong: tiep && tiep.mon === m.t ? tiep.vong + 1 : 1, st: 'dang', goc: { mon: tuan(m.v), dt: tuan(x.dt), don: tuan(x.don), day: x.day, pc: m.pc, giua: m.giua }, buoi: B.map(d => ({ ngay: d })), kq: {}, at: now(), ls: '' };
          ghi(k, byOf(P.s) + ' lập phiếu, ' + (kem ? short(kem) + ' kèm' : 'quản lý kèm')); L.push(k);
        }
        await tinh(env, L, P.nay); if (tiep) { tiep.st = 'tiep'; ghi(tiep, byOf(P.s) + ' kèm tiếp'); await luu(env, tiep); }
        await env.DB.batch(L.map(k => env.DB.prepare('INSERT INTO kem(id,nv,ma,mon,n,sl,tu,den,kem,so,vong,st,goc,buoi,kq,at,ls) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(k.id, k.nv, k.ma, k.mon, k.n, k.sl, k.tu, k.den, k.kem, k.so, k.vong, k.st, JSON.stringify(k.goc), JSON.stringify(k.buoi), JSON.stringify(k.kq), k.at, k.ls)));
        for (const k of L) await bao(env, k.nv, 'Bạn được kèm: ' + k.n, 'Từ ' + thu(k.tu) + ' đến ' + thu(k.den) + (k.kem ? ', ' + short(k.kem) + ' kèm' : ', quản lý kèm') + '. Buổi 1 ' + thu(k.buoi[0].ngay) + '.', k.id);
        if (kem) await bao(env, kem, 'Nhờ bạn kèm ' + L.map(k => short(k.nv)).join(', '), L[0].n + ', từ ' + thu(tu) + ' đến ' + thu(L[0].den) + '. Bạn đang bán tốt món này.');
        return { ids: L.map(k => k.id) };
      },
      /** Chấm 1 buổi (sửa lại được tới khi hết phiếu) */
      'POST /api/kem/buoi': async (env, req) => {
        const P = await ctx(env, req), b = await body(req); qlOnly(P); const k = await kOf(env, P, b.id), i = Math.round(+b.i), x = k.buoi[i];
        if (['dang', 'cho'].indexOf(k.st) < 0) fail(400, 'Phiếu này đã đóng.'); if (!x || i && !k.buoi[i - 1].at) fail(400, 'Chấm buổi trước rồi mới tới buổi này.');
        const di = [].concat(b.diem || []).map(v => Math.round(+v)), day = clean(b.day, 500), luyen = clean(b.luyen, 200); if (di.length !== 5 || di.some(v => !(v >= 0 && v <= 2))) fail(400, 'Chấm đủ 5 ý.'); if (day.length < 5) fail(400, 'Ghi kỹ năng đã dạy.'); if (luyen.length < 3) fail(400, 'Ghi việc bạn tự luyện mỗi ngày.');
        const lan = !!x.at; Object.assign(x, { at: x.at || now(), lam: P.nay, by: byOf(P.s), diem: di, ly: [].concat(b.ly || []).map(v => clean(v, 60)).filter(Boolean).slice(0, 6), day, luyen }); const D = k.buoi.filter(y => y.at).map(y => y.diem.reduce((a, v) => a + v, 0)); k.kq.diem = [D[0], D[D.length - 1]];
        ghi(k, x.by + (lan ? ' sửa buổi ' : ' chấm buổi ') + (i + 1) + ': ' + di.reduce((a, v) => a + v, 0) + '/10'); await luu(env, k); if (!lan) await bao(env, k.nv, 'Đã kèm buổi ' + (i + 1) + ': ' + k.n, 'Luyện mỗi ngày: ' + luyen, k.id); return chiTiet(P, k);
      },
      'POST /api/kem/doi': async (env, req) => {
        const P = await ctx(env, req), b = await body(req); qlOnly(P); const k = await kOf(env, P, b.id), i = Math.round(+b.i), x = k.buoi[i], d = String(b.ngay || ''); if (k.st !== 'dang' || !x || x.at) fail(400, 'Buổi này không dời được nữa.');
        if (!/^\d{4}-\d\d-\d\d$/.test(d) || d < P.nay || d > addDays_(k.den, 3)) fail(400, 'Chọn ngày từ hôm nay tới ' + dm(addDays_(k.den, 3)) + '.'); x.ngay = d; ghi(k, byOf(P.s) + ' dời buổi ' + (i + 1) + ' sang ' + thu(d)); await luu(env, k); await bao(env, k.nv, 'Dời buổi kèm ' + (i + 1), k.n + ', ' + thu(d) + '.', k.id); return chiTiet(P, k);
      },
      /** a: thoi kết thúc · huy lập nhầm */
      'POST /api/kem/ket': async (env, req) => {
        const P = await ctx(env, req), b = await body(req); qlOnly(P); const k = await kOf(env, P, b.id), ly = clean(b.ly, 200), a = b.a === 'huy' ? 'huy' : 'thoi'; if (['dang', 'cho'].indexOf(k.st) < 0) fail(400, 'Phiếu này đã đóng.'); if (ly.length < 3) fail(400, 'Ghi ngắn lý do.');
        k.st = a; ghi(k, byOf(P.s) + (a === 'huy' ? ' bỏ phiếu: ' : ' kết thúc: ') + ly); await luu(env, k); await bao(env, k.nv, a === 'huy' ? 'Bỏ phiếu kèm ' + k.n : 'Kết thúc kèm ' + k.n, ly, a === 'huy' ? '' : k.id); return { ok: true };
      },
      /** Chưa đạt cam kết nhưng quản lý thấy không cần kèm */
      'POST /api/kem/bo': async (env, req) => {
        const P = await ctx(env, req), b = await body(req), ly = clean(b.ly, 200); qlOnly(P); if (ly.length < 3) fail(400, 'Ghi ngắn lý do.');
        const r = await one(env, "SELECT * FROM ck WHERE ky=? AND nv=? AND st='truot'", String(b.ky || ''), String(b.nv || '')); if (!r) fail(404, 'Không tìm thấy kỳ này.'); await run(env, 'UPDATE ck SET kq=?, ls=? WHERE ky=? AND nv=?', JSON.stringify(Object.assign(js(r.kq, {}), { bo: ly })), log(r, byOf(P.s) + ' không kèm: ' + ly), r.ky, r.nv); return { ok: true };
      }
    }
  };
}
