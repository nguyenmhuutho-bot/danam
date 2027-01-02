// 📣 ROADSHOW ĐỘC LẬP (anh chốt 30/12/2026): 1 đợt nhiều ngày, mỗi ngày n bạn, chia đều lượt, app tự xếp khi có lịch ca.
// Đợt: tr_doc settings/rsdl {dot: {id: {a, b, n, chieu, sang, khu: [{w, x, y, r, lat, lon, roofs}], bo: {ngày: 1}, at}}}
// Buổi: tr_doc roadshow/<id>-<ngày> {dl: id, xb: {mã bạn: lúc xong}, date, time, staffIds, n, giu: [quản lý tự thêm], bo: [quản lý bỏ ra], gioTay, thieu}
// Ai chạy được: NV đi làm và NGOÀI ca lúc chạy; PG đi làm thì chạy được cả trong giờ làm. Không chọn: OFF, ST khác, báo nghỉ, bạn đang tắt ở Người phát.
import { rosterRange } from './roster.js';

/** Mỗi bạn chạy riêng (anh chốt 31/12): xb {mã bạn: lúc xong}. Ngày của roadshow độc lập chỉ xong khi MỌI bạn xong, không dựa vào status. */
export const xongBan = (x, i) => x.dl ? !!(x.xb && x.xb[i]) : x.status === 'xong';
export const xongBuoi = x => x.dl ? (x.staffIds || []).length > 0 && x.staffIds.every(i => xongBan(x, i)) : x.status === 'xong';
const PHUT = 60;                                   // 1 buổi 60 phút
const min = t => { const p = String(t || '').split(':'); return +p[0] * 60 + (+p[1] || 0); };
const cong = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const cacNgay = (a, b) => { const o = []; for (let d = a; d <= b && o.length < 62; d = cong(d, 1)) o.push(d); return o; };

/** null = chưa có lịch · 0 = không chạy được · 1 = đi làm, ngoài ca · 2 = PG đang trong ca */
export function chayDuoc(r, gio, nghi) {
  if (nghi) return 0; if (!r) return null; if (r.c !== 'W') return 0;
  const t = min(gio), trong = (r.ranges || []).some(v => v[0] < t + PHUT && v[1] > t);
  return !trong ? 1 : r.pg ? 2 : 0;
}
/** Ngày đã đủ lịch để xếp: có lịch NV và lịch của MỌI PG trong pgs (không truyền pgs thì chỉ cần 1 PG). Còn hôm nay, ngày mai thì có gì xếp nấy. */
export function duLich(R, d, nay, pgs) {
  const L = Object.values(R[d] || {}).filter(Boolean); if (!L.length) return false;
  return d <= cong(nay, 1) || L.some(x => x.pg) && L.some(x => !x.pg) && (pgs || []).every(n => R[d][n]);
}
/**
 * Xếp 1 đợt. nguoi = [{id, ten tên app}] đang bật · R = rosterRange · nghi = {ngày|tên: 1} · cu = {ngày: buổi đang có} · nay, phut = lúc này
 * tay = quản lý bấm "Xếp lại": không chờ PG nhập lịch muộn, cân lượt cả buổi ngày mai (tự chạy thì hôm nay + ngày mai để yên)
 * Trả {ghi: [{date, x, moi, them, bot}], thieu: [{date, co, can}], chua: [tên PG chưa có lịch ở ngày sắp chạy]}
 */
export function xepDot(D, { nguoi, R, nghi, cu, nay, phut, tay }) {
  const pgs = nguoi.map(p => p.ten).filter(n => Object.values(R).some(z => z[n] && z[n].pg)), chua = new Set(), B = [];   // B = buổi được cân lượt
  const dem = {}, gan = {}, ten = {}, ghi = [], thieu = []; nguoi.forEach(p => { dem[p.id] = 0; gan[p.id] = []; ten[p.id] = p.ten; });
  const NG = cacNgay(D.a, D.b), them = (i, d) => { if (dem[i] != null) { dem[i]++; gan[i].push(d); } }, bot = (i, d) => { if (dem[i] != null) { dem[i]--; gan[i] = gan[i].filter(x => x !== d); } };
  NG.forEach(d => { if (cu[d]) (cu[d].staffIds || []).forEach(i => them(i, d)); });
  const st = (i, d, g) => ten[i] ? chayDuoc((R[d] || {})[ten[i]], g, nghi[d + '|' + ten[i]]) : 0;
  const ke = (i, d) => gan[i].some(x => Math.abs(Date.parse(x) - Date.parse(d)) === 864e5) ? 1 : 0;
  // còn mấy ngày nữa chạy được: ít ngày thì được chọn trước khi bằng lượt
  const con = (i, d) => NG.filter(x => x > d && st(i, x, D.chieu) > 0).length;
  const chon = (d, g, co, bo, n) => nguoi.map(p => p.id).filter(i => !co.includes(i) && !bo.includes(i) && st(i, d, g) > 0)
    .map(i => ({ i, l: dem[i], s: st(i, d, g), k: ke(i, d), c: con(i, d) })).sort((a, b) => a.l - b.l || a.k - b.k || a.s - b.s || a.c - b.c || ten[a.i].localeCompare(ten[b.i], 'vi')).slice(0, Math.max(0, n)).map(x => x.i);
  const soKhu = {}, cuoi = {}; NG.forEach(d => { const x = cu[d]; if (x && x.vung) { soKhu[x.vung.w + x.vung.x] = (soKhu[x.vung.w + x.vung.x] || 0) + 1; cuoi[x.vung.w] = d; } });
  for (const d of NG) {
    const x = cu[d]; if (d < nay || (D.bo || {})[d] || x && xongBuoi(x)) continue;
    if (Object.keys(R[d] || {}).length) pgs.forEach(n => { if (!R[d][n]) chua.add(n); });
    if (!duLich(R, d, nay, x || tay ? null : pgs)) continue;
    const bo = x && x.bo || [], giu = x && x.giu || [], n = x && x.n || D.n;
    let g = x ? x.time : D.chieu;
    if (d === nay && phut > min(g) - 60) { if (x || phut > min(g) - 30) continue; }   // sát giờ thì để yên
    if (!x) { const c = chon(d, D.chieu, [], [], 99).length, s = chon(d, D.sang, [], [], 99).length; if (c < n && s > c && !(d === nay && phut > min(D.sang) - 60)) g = D.sang; }
    const co0 = x ? x.staffIds || [] : [], co = co0.filter(i => giu.includes(i) || x.xb && x.xb[i] || st(i, d, g) !== 0);   // chưa thấy lịch (null) thì giữ, tránh thay nhầm lúc lịch đang nạp lại
    co0.forEach(i => { if (!co.includes(i)) bot(i, d); });
    const L = chon(d, g, co, bo, n - co.length); L.forEach(i => them(i, d));
    const S = co.concat(L), hut = Math.max(0, n - S.length); if (hut) thieu.push({ date: d, co: S.length, can: n });
    if (x) {
      const w = { date: d, x: Object.assign({}, x, { staffIds: S, thieu: hut }), moi: false, them: L, bot: co0.filter(i => !co.includes(i)) };
      if (L.length || w.bot.length || (x.thieu || 0) !== hut) ghi.push(w);
      if (d > (tay ? nay : cong(nay, 1))) B.push(w); continue;
    }
    const K = (D.khu || []).slice().sort((a, b) => (cuoi[a.w] || '').localeCompare(cuoi[b.w] || '') || (soKhu[a.w + a.x] || 0) - (soKhu[b.w + b.x] || 0))[0], v = K && { x: K.x, y: K.y, r: K.r, w: K.w, lat: K.lat, lon: K.lon };
    if (K) { cuoi[K.w] = d; soKhu[K.w + K.x] = (soKhu[K.w + K.x] || 0) + 1; }
    const w = { date: d, moi: true, them: L, bot: [], x: Object.assign({ date: d, time: g, minutes: PHUT, areas: K ? [K.w] : [], params: { wards: K ? [K.w] : [] }, staffIds: S, n, thieu: hut, status: 'len', sangVi: g !== D.chieu ? 1 : 0 }, v ? { vung: v, roofs: K.roofs || 0 } : {}) }; ghi.push(w); B.push(w);
  }
  // Cân lượt: ai hơn người khác từ 2 lượt thì nhường 1 buổi. Chọn buổi mới xếp trước (đỡ phải báo đổi), rồi buổi không làm bạn nhận chạy 2 ngày liền. Người quản lý tự chọn (giu) thì không đổi
  const roi = {}; nguoi.forEach(p => { roi[p.id] = B.filter(z => st(p.id, z.date, z.x.time) > 0).length; });
  for (let v = 0; v < 200; v++) {
    let doi = null; const A = nguoi.map(p => p.id).sort((a, b) => dem[b] - dem[a]), N = A.slice().sort((a, b) => dem[a] - dem[b] || roi[b] - roi[a]);   // bằng lượt thì bạn rảnh nhiều ngày hơn nhận trước
    for (const a of A) {
      for (const b of N) {
        if (dem[a] - dem[b] < 2) break;
        const w = B.filter(z => z.x.staffIds.includes(a) && !z.x.staffIds.includes(b) && !(z.x.giu || []).includes(a) && !(z.x.bo || []).includes(b) && !(z.x.xb || {})[a] && st(b, z.date, z.x.time) > 0)
          .sort((p, q) => q.moi - p.moi || ke(b, p.date) - ke(b, q.date) || ke(a, q.date) - ke(a, p.date))[0];
        if (w) { doi = [a, b, w]; break; }
      }
      if (doi) break;
    }
    if (!doi) break; const [a, b, w] = doi;
    w.x.staffIds = w.x.staffIds.map(i => i === a ? b : i); bot(a, w.date); them(b, w.date);
    if (w.them.includes(a)) w.them = w.them.filter(i => i !== a); else w.bot = w.bot.concat(a);
    if (w.bot.includes(b)) w.bot = w.bot.filter(i => i !== b); else w.them = w.them.concat(b);
    if (!ghi.includes(w)) ghi.push(w);
  }
  ghi.sort((a, b) => a.date.localeCompare(b.date));
  return { ghi, thieu, dem, chua: [...chua] };
}

const dm = d => d.slice(8) + '/' + d.slice(5, 7);
/** Chạy cho mọi đợt còn hạn. T = đối tượng Tr của toroi.js · m = tenTr(env) · chi = chỉ đợt này · tay = quản lý bấm. Trả {so: số buổi vừa đổi, chua: [PG chưa có lịch]}. */
export async function xepRsd(T, m, ni, chi, tay) {
  const S = await T.get('settings', 'rsdl'), dot = Object.entries((S && S.dot) || {}).filter(([k, D]) => D && D.b >= ni.date && (!chi || k === chi)); if (!dot.length) return { so: 0, chua: [] };
  const db = T.env.DB, tu = dot.map(x => x[1].a).sort()[0], den = dot.map(x => x[1].b).sort().pop();
  const R = await rosterRange(T.env, cong(ni.date, -7), den), nghi = {};
  ((await db.prepare("SELECT d, json_extract(c,'$[1]') n FROM rows WHERE sheet='Log' AND d>=? AND d<=? AND json_extract(c,'$[2]')='nghi'").bind(ni.date, den).all()).results || []).forEach(x => { nghi[x.d + '|' + x.n] = 1; });
  const bat = new Set(((await db.prepare("SELECT id FROM tr_doc WHERE col='staff' AND d IS NOT NULL AND IFNULL(json_extract(d,'$.active'),1)<>0").all()).results || []).map(x => x.id));
  const nguoi = Object.keys(m.app).filter(i => bat.has(i)).map(id => ({ id, ten: m.app[id] }));
  let so = 0; const chua = new Set();   // lịch lấy lùi 7 ngày để biết ai là PG: PG cả tuần không có lịch thì thôi không chờ
  for (const [id, D] of dot) {
    const cu = {}; ((await db.prepare("SELECT id,d FROM tr_doc WHERE col='roadshow' AND id>=? AND id<? AND d IS NOT NULL").bind(id + '-', id + '.').all()).results || []).forEach(r => { const x = JSON.parse(r.d); cu[r.id.slice(id.length + 1)] = x; });
    // buổi quản lý đã dời sang ngày khác: tính theo ngày đang chạy
    const theo = {}; Object.keys(cu).forEach(k => { theo[cu[k].date] = Object.assign({ _k: k }, cu[k]); }); const bo = Object.assign({}, D.bo); Object.keys(cu).forEach(k => { if (cu[k].date !== k) bo[k] = 1; });
    const o = xepDot(Object.assign({}, D, { bo }), { nguoi, R, nghi, cu: theo, nay: ni.date, phut: ni.min, tay }); o.chua.forEach(n => chua.add(n)); if (!o.ghi.length) continue;
    const ver = await T.nextVer(), at = Date.now();
    await db.batch(o.ghi.map(w => { const k = w.x._k || w.date, x = Object.assign({}, w.x, { dl: id, updatedAt: at }, w.moi ? { createdAt: at } : {}); delete x._k; return db.prepare('INSERT INTO tr_doc(col,id,ver,d) VALUES(?,?,?,?) ON CONFLICT(col,id) DO UPDATE SET ver=excluded.ver, d=excluded.d').bind('roadshow', id + '-' + k, ver, JSON.stringify(x)); }));
    await T.quenViec(); so += o.ghi.length;
    if (!T.notify) continue;
    // mỗi bạn 1 tin gom mọi buổi vừa giao; bạn được đổi ra cũng được báo
    const P = {}, Q = {}; o.ghi.forEach(w => { const c = dm(w.date) + ' lúc ' + w.x.time; w.them.forEach(i => (P[i] = P[i] || []).push(c)); w.bot.forEach(i => (Q[i] = Q[i] || []).push(c)); });
    const nhom = {}; Object.keys(P).forEach(i => { const k = P[i].join(', '); (nhom[k] = nhom[k] || []).push(m.app[i]); });
    const gui = (staff, title, body) => T.notify(T.env, { kind: 'tr', title, body, url: '/#tr=rsd', staff: staff.filter(Boolean), admin: false }).catch(e => console.warn('rsd báo: ' + e.message));
    for (const k of Object.keys(nhom)) await gui(nhom[k], 'Bạn có lịch roadshow', k + '. Gửi 1 ảnh trước khi chạy và 1 ảnh Strava.');
    for (const i of Object.keys(Q)) if (m.app[i]) await gui([m.app[i]], 'Bạn không phải chạy roadshow nữa', Q[i].join(', ') + ': đã đổi người.');
    const hut = o.ghi.filter(w => w.x.thieu); if (hut.length) { let ql = []; try { ql = JSON.parse(((await db.prepare("SELECT v FROM kv WHERE k='tk_ql'").first()) || {}).v || '[]').map(x => x.n); } catch (e) { } await T.notify(T.env, { kind: 'tr', title: 'Roadshow thiếu người', body: hut.map(w => dm(w.date) + ' lúc ' + w.x.time + ': có ' + w.x.staffIds.length + '/' + w.x.n + ' bạn').join('\n'), url: '/#tr=rsd', staff: ql, admin: true }).catch(() => {}); }
  }
  return { so, chua: [...chua] };
}
