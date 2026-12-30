// 👥 PHÂN CÔNG NHIỆM VỤ (chuyển từ "Bảng 4" của GAS 58250 - AI › LLV.gs), dựa trên Lịch làm việc của app (llv_mwg).
// Luật giữ nguyên:
//  - 📣 BCNB - MXH: mỗi ngày 1 NV làm ĐÚP (12345, 123456), 7 ngày 7 bạn khác nhau, không trùng 2 bạn Hình ảnh. Không ai đúp → chọn NV ca GÃY.
//    Ưu tiên người ít lượt nhất trong tháng → bốc thăm cố định theo tuần. ADMIN chọn tay được khi có ≥ 2 người.
//  - 📷 Hình ảnh 8NTTT: 2 NV cả tuần, không trùng người MXH tuần đó, có đi làm, chưa làm trong tháng, ưu tiên NV có ca tối.
//  - KHOÁ (anh chốt 30/12): đã phân công thì giữ nguyên dù lịch / ca đổi, chỉ ADMIN chọn tay hoặc bấm Phân công lại mới đổi. App chỉ điền ngày còn trống, thay bạn đã nghỉ hẳn; bạn hết ca đúp thì cảnh báo quản lý.
//  - ĐỔI CA (anh chốt 30/12): 2 bạn đổi ca cho nhau trong cùng ngày thì phần Leader ngày đó đi theo ca (doiCa + capDoi).
//  - Tuần đã qua: giữ nguyên (không bốc lại). Chỉ NV siêu thị (không tính PG).
// Lưu: kv `pc:<thứ 2>` = { mxh: { 'YYYY-MM-DD': { n, cas, m (ADMIN chọn), note } }, img: [tên], at }
import { nowInfo_, addDays_ } from './gas/core.js';
import { chuaMo_ } from './gas/staff.js';
import { rosterRange, rosterDay } from './roster.js';
import { mondayOf } from './lich.js';

const IMG_COUNT = 2;
const EVENING = [4, 5, 6];
const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const now = () => Date.now();
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const validWeek = w => /^\d{4}-\d{2}-\d{2}$/.test(w || '') && mondayOf(w) === w;
const monthOfWeek = wk => addDays_(wk, 3).slice(0, 7);

/** Lớp ca để chọn Leader ngày (anh chốt 29/12): chỉ 12345, 123456 = DUP · đứt quãng = GAY · còn lại SANG / TOI · trống = OFF */
export function shiftClass(cas) {
  if (!cas || !cas.length) return 'OFF';
  const a = cas.slice().sort((x, y) => x - y), d = a[0], c = a[a.length - 1];
  if (c - d !== a.length - 1) return 'GAY';
  return d === 1 && c >= 5 ? 'DUP' : d + c < 7 ? 'SANG' : 'TOI';
}
/**
 * Mỗi ngày 1 người, không trùng trong tuần (ghép cặp có đường lùi: hết người rảnh thì dời bạn ở ngày khác).
 * days = [{ khoa: tên đã chốt (ngày qua, hôm nay, ADMIN chọn), cu: tên đang lưu, ds: [tên ưu tiên], ds2: [tên chỉ lấy khi hết cách, vd Leader hình ảnh] }] → [tên | null = không đủ người]
 */
export function xepNgay(days) {
  const kq = days.map(x => x.khoa || null), cua = {}, chot = new Set(kq.filter(Boolean));
  const dat = (i, n) => { kq[i] = n; cua[n] = i; };
  days.forEach((x, i) => { if (!kq[i] && x.cu && x.ds.concat(x.ds2).indexOf(x.cu) >= 0 && !chot.has(x.cu) && cua[x.cu] === undefined) dat(i, x.cu); });
  const tim = (i, ds2, qua) => {
    const L = days[i].ds.concat(ds2 ? days[i].ds2 : []).filter(n => !chot.has(n) && !qua.has(n));
    const r = L.find(n => cua[n] === undefined); if (r) { dat(i, r); return true; }
    for (const n of L) { if (qua.has(n)) continue; qua.add(n); if (tim(cua[n], ds2, qua)) { dat(i, n); return true; } }
    return false;
  };
  days.forEach((x, i) => { if (!kq[i] && !tim(i, false, new Set())) tim(i, true, new Set()); });
  return kq;
}
/**
 * Tìm các cặp đổi ca cho nhau: cùng ngày, ca mới của bạn này đúng bằng ca cũ của bạn kia. P = [{d, n, tu, den}] ('1,2,3' · '' = OFF).
 * Nhiều bạn cùng khớp thì lấy bạn đổi chung nhiều ngày nhất; vẫn ngang nhau thì KHÔNG đoán. → [{d, a, b}]
 */
export function capDoi(P) {
  const khop = (x, y) => x.n !== y.n && x.d === y.d && x.tu !== x.den && x.tu === y.den && x.den === y.tu, chung = {}, k = (a, b) => [a, b].sort().join('|');
  P.forEach(x => P.forEach(y => { if (x.n < y.n && khop(x, y)) chung[k(x.n, y.n)] = (chung[k(x.n, y.n)] || 0) + 1; }));
  const nhat = x => { const L = P.filter(y => khop(x, y)).map(y => [chung[k(x.n, y.n)], y.n]).sort((p, q) => q[0] - p[0]); return L.length && (L.length === 1 || L[0][0] > L[1][0]) ? L[0][1] : ''; };
  const out = []; P.forEach(x => { const b = nhat(x); if (!b || x.n > b) return; const y = P.find(z => z.d === x.d && z.n === b); if (nhat(y) === x.n) out.push({ d: x.d, a: x.n, b }); });
  return out;
}
function hash01(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export function pcRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, cuoiCa } = H;

  async function allStored(env, month) {
    const r = (await env.DB.prepare("SELECT k,v FROM kv WHERE k>='pc:' AND k<'pc;'").all()).results || [];
    const out = {};
    r.forEach(x => { const wk = x.k.slice(3); if (month && monthOfWeek(wk) !== month) return; try { out[wk] = JSON.parse(x.v); } catch (e) {} });
    return out;
  }

  /** Tính (và lưu khi đổi) phân công 1 tuần. opts: { reshuffle, override: {iso, n} } */
  async function build(env, week, opts = {}) {
    const reshuffle = !!opts.reshuffle, ov = opts.override || null;
    const today = nowInfo_().date, cur = mondayOf(today);
    const ql = ((await kvGet(env, 'tk_ql')) || []).map(x => x.n);   // tài khoản quản lý không nhận phân công
    const names = (await staffNames(env)).filter(n => ql.indexOf(n) < 0), pgs = (await kvGet(env, 'pg_cfg')) || {};
    const ros = await rosterRange(env, week, addDays_(week, 6));
    const iso = [0, 1, 2, 3, 4, 5, 6].map(i => addDays_(week, i));
    // NV có lịch tuần này (không tính PG)
    const elig = names.filter(n => !pgs[n] && iso.some(d => ros[d] && ros[d][n] && !ros[d][n].pg));
    const casOf = (n, d) => (ros[d] && ros[d][n] && ros[d][n].cas) || [];
    const cl = (n, d) => shiftClass(casOf(n, d));
    const tie = {}; elig.forEach(n => { tie[n] = reshuffle ? Math.random() : hash01(week + '|' + n); });

    const mk = monthOfWeek(week);
    const all = await allStored(env, mk), stored = all[week] || null;
    const frozen = !!stored && week < cur && !reshuffle && !ov;
    const mxhMonth = {}, imgUsed = {}, used = [];
    Object.keys(all).sort().forEach(wk => {
      if (wk === week) return;
      const w = all[wk];
      Object.keys(w.mxh || {}).forEach(d => { const n = w.mxh[d].n; mxhMonth[n] = (mxhMonth[n] || 0) + 1; });
      if ((w.img || []).length) used.push({ week: wk, label: dm(wk) + ' – ' + dm(addDays_(wk, 6)), names: w.img });
      if (wk < week) (w.img || []).forEach(n => { imgUsed[n] = true; });
    });

    const out = { week, label: dm(week) + ' – ' + dm(addDays_(week, 6)), month: 'tháng ' + (+mk.slice(5, 7)) + '/' + mk.slice(0, 4),
      days: [], img: [], used, warnings: [], hasLich: elig.length > 0, frozen };
    out.thay = (!reshuffle && stored && stored.thay) || {};
    const save = { mxh: {}, img: [], thay: out.thay }, imgCu = (!reshuffle && stored && stored.img) || [];
    const N = iso.map(d => {
      const dup = elig.filter(n => cl(n, d) === 'DUP'), fb = !dup.length, tier = fb ? elig.filter(n => cl(n, d) === 'GAY') : dup;
      const old = stored && stored.mxh && stored.mxh[d], x = { dup, tier, fb: fb && tier.length > 0, old, khoa: null, manual: false, note: '', ds: [], ds2: [] };
      if (frozen) { if (old) { x.khoa = old.n; x.manual = !!old.m; x.note = old.note || ''; } return x; }
      const con = old && tier.indexOf(old.n) >= 0, khoa = old && !reshuffle && names.indexOf(old.n) >= 0;
      if (ov && ov.iso === d) {
        if (tier.indexOf(ov.n) < 0) fail(400, ov.n + ' không làm ' + (fb ? 'gãy' : 'đúp') + ' ngày ' + dm(d) + '.');
        x.khoa = ov.n; x.manual = true;
      } else if (old && d < today) { x.khoa = old.n; x.manual = !!old.m; x.note = old.note || ''; }   // ngày đã qua: giữ nguyên
      else if (con && old.m) { x.khoa = old.n; x.manual = true; }
      else if (khoa) { x.khoa = old.n; x.manual = !!old.m; }   // đã phân công: khoá, lịch đổi cũng không dời
      if (x.khoa && x.khoa === (old && old.n) && d >= today && !con && elig.length) {
        const c = casOf(old.n, d).join(''); x.lech = c ? 'nay ca ' + c : 'nay OFF'; x.note = old.n + ' ' + x.lech + ', vẫn giữ vì phân công đã khoá';
      }
      const uu = tier.slice().sort((a, b) => (mxhMonth[a] || 0) - (mxhMonth[b] || 0) || tie[a] - tie[b]);
      x.ds = uu.filter(n => imgCu.indexOf(n) < 0); x.ds2 = uu.filter(n => imgCu.indexOf(n) >= 0);   // Leader hình ảnh tuần này: chỉ lấy khi hết người
      return x;
    });
    const xep = frozen ? N.map(x => x.khoa) : xepNgay(N), dem = {};
    xep.forEach(n => { if (n) dem[n] = (dem[n] || 0) + 1; });
    iso.forEach((d, i) => {
      const x = N[i], old = x.old; let pick = xep[i], note = x.note;
      if (!frozen && !x.khoa) {
        if (!pick && x.tier.length) {   // không đủ người khác nhau: đành lặp, lấy bạn ít lượt nhất
          pick = x.ds.concat(x.ds2).sort((a, b) => (dem[a] || 0) - (dem[b] || 0))[0]; dem[pick] = (dem[pick] || 0) + 1;
        }
        if (!pick && elig.length) note = 'Không có NV làm đúp / gãy';
      }
      if (pick && x.fb && !x.lech && !(d < today && old)) note = 'Không ai làm đúp, chọn NV ca gãy';
      const pc = pick ? (casOf(pick, d).join('') || (old && old.n === pick && !x.lech ? old.cas || '' : '')) : '';
      if (pick) save.mxh[d] = { n: pick, cas: pc, m: x.manual ? 1 : 0, note };
      out.days.push({ iso: d, dow: DOW[i], date: dm(d), mxh: pick ? { n: pick, cas: pc } : null, manual: x.manual, note, lech: x.lech || '',
        options: x.tier.map(n => ({ n, cas: casOf(n, d).join('') })), dup: x.dup.map(n => ({ n, cas: casOf(n, d).join('') })) });
    });
    if (!frozen) Object.keys(dem).filter(n => dem[n] > 1).forEach(n => out.warnings.push(n + ' trực Leader ngày ' + dem[n] + ' ngày: ' + out.days.filter(x => x.mxh && x.mxh.n === n).map(x => x.dow).join(', ') + '. Chạm vào ngày để đổi nếu có bạn khác làm đúp.'));

    if (frozen) out.img = (stored.img || []).slice();
    else {
      const mx = {}; out.days.forEach(x => { if (x.mxh) mx[x.mxh.n] = 1; });
      const works = n => iso.some(d => casOf(n, d).length);
      const evening = n => iso.some(d => casOf(n, d).some(c => EVENING.indexOf(c) >= 0));
      const ok = n => works(n) && !mx[n];
      const chosen = [];
      if (stored && !reshuffle) (stored.img || []).forEach(n => { if (names.indexOf(n) >= 0 && !(ov && ov.n === n) && chosen.indexOf(n) < 0 && chosen.length < IMG_COUNT) chosen.push(n); });   // khoá; chỉ nhường khi ADMIN vừa chọn chính bạn đó làm Leader ngày
      const fill = pool => pool.filter(n => chosen.indexOf(n) < 0).sort((a, b) => tie[a] - tie[b]).forEach(n => { if (chosen.length < IMG_COUNT) chosen.push(n); });
      fill(elig.filter(n => ok(n) && !imgUsed[n] && evening(n)));
      fill(elig.filter(n => ok(n) && !imgUsed[n]));
      const k = chosen.length;
      fill(elig.filter(ok));
      if (chosen.length > k) out.warnings.push('Không đủ NV chưa làm Hình ảnh trong ' + out.month + ' → phải lặp lại người.');
      if (elig.length && chosen.length < IMG_COUNT) out.warnings.push('Không đủ ' + IMG_COUNT + ' NV (ngoài người phụ trách MXH) để kiểm tra Hình ảnh.');
      out.img = chosen;
      save.img = chosen;
      if (elig.length) {
        const sig = o => JSON.stringify([iso.map(d => o && o.mxh && o.mxh[d] ? o.mxh[d].n + (o.mxh[d].m ? '*' : '') + (o.mxh[d].cas || '') : ''), (o && o.img) || []]);
        if (sig(save) !== sig(stored)) { save.at = now(); await kvSet(env, 'pc:' + week, save); }
      }
    }
    Object.keys(out.thay).sort().forEach(d => { if (d >= today) Object.keys(out.thay[d]).forEach(n => { if (out.img.indexOf(n) >= 0 && !casOf(n, d).length) out.warnings.push(DOW[iso.indexOf(d)] + ' ' + dm(d) + ': ' + out.thay[d][n] + ' làm Leader hình ảnh thay ' + n + ' (đổi ca).'); }); });
    return out;
  }

  /* ================== LEADER TRONG NGÀY ==================
     Từ 4.52.0 báo cáo của Leader nộp ở màn Cuối ca (chotca.js, bảng ld = mxh, ha = img); ở đây chỉ còn tính ai tới lượt + nhắc sáng, nhắc tối trước. */
  const LD = { mxh: 'Leader ngày', img: 'Leader hình ảnh' }, BANG = { mxh: 'ld', img: 'ha' };
  const toMin = hm => { const p = String(hm || '0:0').split(':'); return +p[0] * 60 + +(p[1] || 0); };
  /** Ai có nhiệm vụ ngày date: [{k, n, partner}] — 8NTTT chỉ tính ngày người đó đi làm (không OFF lịch, không báo nghỉ) */
  async function dutiesOn(env, date) {
    const r = await build(env, mondayOf(date));
    const day = r.days.filter(x => x.iso === date)[0];
    let ros = {}; try { ros = await rosterDay(env, date); } catch (e) {}
    const nghi = {};
    ((await env.DB.prepare("SELECT c FROM rows WHERE sheet='Log' AND d=?").bind(date).all()).results || []).forEach(x => { try { const c = JSON.parse(x.c); if (c[2] === 'nghi') nghi[c[1]] = 1; } catch (e) {} });
    const works = n => !nghi[n] && (!ros[n] || ros[n].c === 'W');
    const out = [];
    if (day && day.mxh && works(day.mxh.n)) out.push({ k: 'mxh', n: day.mxh.n });
    const thay = r.thay[date] || {}, img = [...new Set(r.img.map(n => !works(n) && thay[n] ? thay[n] : n))], imgW = img.filter(works);
    imgW.forEach(n => out.push({ k: 'img', n, partner: img.filter(x => x !== n).join(', '), alone: imgW.length === 1 && r.img.length > 1 }));
    return out;
  }
  /** Leader hôm nay: nhớ kv pc_lead 5 phút (cron làm mới) */
  async function homNay(env, force) {
    const t = nowInfo_(), c = await kvGet(env, 'pc_lead');
    if (!force && c && c.date === t.date && c.du && now() - c.at < 300000) return c;
    try { const du = await dutiesOn(env, t.date), o = { date: t.date, names: [...new Set(du.map(x => x.n))], du, at: now() }; await kvSet(env, 'pc_lead', o); return o; }
    catch (e) { if (c && c.date === t.date) return { names: c.names, du: c.du || [] }; console.warn('pc lead', e && e.message); return { names: [], du: [] }; }
  }
  const duties = async (env, date) => date === nowInfo_().date ? (await homNay(env)).du : dutiesOn(env, date);
  const dutyLeads = async (env, force) => (await homNay(env, force)).names;
  /** Leader ngày date: ai, hạn, đã gửi bảng Cuối ca chưa. done.time = giờ gửi, late = trễ hoặc quá hạn chưa gửi */
  async function teamToday(env, date) {
    const du = await duties(env, date), C = du.length ? await cuoiCa(env, date, du) : {};
    return { date, items: du.filter(x => C[x.k]).map(x => { const c = C[x.k];
      return { k: x.k, label: LD[x.k], n: x.n, partner: x.partner || '', alone: !!x.alone, dl: c.han, x: c.x, all: c.n, chua: c.chua, late: c.tre, done: c.gui ? { time: new Date(c.gui.at + 252e5).toISOString().slice(11, 16), by: c.gui.nv } : null }; }) };
  }
  async function myToday(env, name) {
    const t = nowInfo_(), tasks = (await duties(env, t.date)).some(x => x.n === name) ? (await teamToday(env, t.date)).items.filter(x => x.n === name).map(x => Object.assign(x, { left: toMin(x.dl) - t.min })) : [];
    let tmr = null;   // báo trước ngày mai
    if (t.min >= 18 * 60) { const d2 = addDays_(t.date, 1), nx = (await dutiesOn(env, d2)).filter(x => x.n === name).map(x => LD[x.k]); if (nx.length) tmr = { date: d2, list: nx }; }
    return { date: t.date, hm: t.hm, tasks, tmr };
  }
  /** Cron 5 phút: sáng báo ai là Leader · 20:00 báo trước ngày mai. Nhắc hạn + báo trễ do Cuối ca (chotca.js) lo */
  async function cron(env) {
    const t = nowInfo_();
    if (t.min < 7 * 60) return;
    let sent = await kvGet(env, 'pc_sent'); if (!sent || sent.date !== t.date) sent = { date: t.date, keys: [] };
    const once = async (k, fn) => { if (sent.keys.indexOf(k) >= 0) return; sent.keys.push(k); await kvSet(env, 'pc_sent', sent); await fn(); };
    const push = (x, title, body, nay, g) => notify(env, { kind: 'lich', gom: g, title, body, url: '/#chotca=' + BANG[x.k], admin: false, staff: [x.n], force: true, lap: nay ? 'cca:' + BANG[x.k] + ':' + t.date : '', moi: 1 });
    if (t.min <= 10 * 60) await once('am', async () => {
      const L = (await teamToday(env, t.date)).items;
      for (const x of L) {
        if (x.k === 'mxh') await push(x, 'Hôm nay bạn là Leader ngày', 'Xử lý mail BCNB, trả lời hết khách Facebook, Zalo, truyền thông MXH. Tick và gửi ở Cuối ca trước ' + x.dl + '.', true, { k: 'dau', t: 'Leader ngày', h: x.dl });
        else await push(x, 'Hôm nay bạn là Leader hình ảnh', 'Chụp 5 khu siêu thị, nhắc chỗ sai 8NTTT, xem ảnh team nộp đã đạt chưa. Gửi ở Cuối ca trước ' + x.dl + (x.alone ? ', hôm nay bạn làm 1 mình.' : x.partner ? ', làm chung với ' + x.partner + '.' : '.'), true, { k: 'dau', t: 'Leader hình ảnh', h: x.dl });
      }
    });
    if (t.min >= 20 * 60 && t.min <= 22 * 60) await once('tmr', async () => {
      const d2 = addDays_(t.date, 1); if (chuaMo_(d2)) return;
      for (const x of await dutiesOn(env, d2)) {
        if (x.k === 'mxh') await push(x, 'Ngày mai bạn là Leader ngày', 'Ngày ' + dm(d2) + ' bạn trực BCNB - MXH cả ngày, gửi báo cáo ở Cuối ca.', false, { k: 'mai', t: 'trực Leader ngày' });
        else if (mondayOf(d2) === d2) await push(x, 'Tuần sau bạn là Leader hình ảnh', 'Mỗi ngày đi làm tuần ' + dm(d2) + ' – ' + dm(addDays_(d2, 6)) + ': chụp 5 khu siêu thị, kiểm tra 8NTTT, gửi báo cáo ở Cuối ca.', false, { k: 'mai', t: 'Leader hình ảnh cả tuần' });
      }
    });
  }

  /** Lịch đổi (lichmwg.js): _luu lấy phân công trước khi ghi lịch, _doiLich tính lại rồi trả các dòng đổi; bạn dính tới hôm nay (sau 20:00: cả ngày mai) được báo ngay vì tin sáng, tin tối đã gửi */
  async function luu(env, days) { const o = {}; for (const w of new Set(days.map(mondayOf))) o[w] = (await kvGet(env, 'pc:' + w)) || {}; return o; }
  /**
   * 2 bạn đổi ca cho nhau: phần Leader ngày đi theo ca; Leader hình ảnh chỉ nhường hôm mình thành OFF. Gọi sau _luu + ghi lịch, trước _doiLich.
   * D = [{d, n: tên trong app, tu, den}]. MWG có thể sửa 2 bạn cách nhau vài lượt đọc nên bạn chưa có cặp được nhớ 2 ngày ở kv pc_cho. → {tên: [dòng báo]}
   */
  async function doiCa(env, D) {
    const nay = nowInfo_().date, M = {}, bao = {}, ghi = (n, t) => { (bao[n] = bao[n] || []).push(t); };
    ((await kvGet(env, 'pc_cho')) || []).forEach(x => { if (x.d >= nay && x.at > now() - 1728e5) M[x.d + x.n] = x; });
    D.forEach(x => { if (x.d < nay || !x.n) return; const k = x.d + x.n, c = M[k]; M[k] = { d: x.d, n: x.n, tu: c ? c.tu : x.tu, den: x.den, at: now() }; if (M[k].tu === M[k].den) delete M[k]; });
    const C = capDoi(Object.values(M)), W = {};
    if (C.length) {
      const ql = ((await kvGet(env, 'tk_ql')) || []).map(x => x.n), pg = (await kvGet(env, 'pg_cfg')) || {}, nv = (await staffNames(env)).filter(n => ql.indexOf(n) < 0 && !pg[n]), lop = s => shiftClass(s ? s.split(',').map(Number) : []);
      for (const c of C) {
        const w = mondayOf(c.d), A = M[c.d + c.a], B = M[c.d + c.b], P = W[w] = W[w] || (await kvGet(env, 'pc:' + w)) || {}, L = P.mxh && P.mxh[c.d], ten = DOW[(new Date(c.d + 'T00:00:00Z').getUTCDay() + 6) % 7] + ' ' + dm(c.d); let xong = false;
        for (const [x, y] of [[A, B], [B, A]]) {
          if (nv.indexOf(y.n) < 0) continue;
          if (!xong && L && L.n === x.n && lop(x.tu) !== lop(x.den)) { P.mxh[c.d] = Object.assign({}, L, { n: y.n, cas: y.den.replace(/,/g, '') }); P.sua = xong = true; ghi(y.n, 'Bạn nhận Leader ngày ' + ten + ' của ' + x.n); ghi(x.n, y.n + ' làm Leader ngày ' + ten + ' thay bạn'); }
          const T = (P.thay || {})[c.d] || {}, goc = (P.img || []).indexOf(x.n) >= 0 ? x.n : Object.keys(T).find(g => T[g] === x.n);   // goc = bạn Hình ảnh của tuần, x có thể đang làm thay
          if (goc && !x.den && goc !== y.n && (P.img || []).indexOf(y.n) < 0) { P.thay = Object.assign({}, P.thay, { [c.d]: Object.assign({}, T, { [goc]: y.n }) }); P.sua = true; ghi(y.n, 'Bạn làm Leader hình ảnh ' + ten + ' thay ' + x.n); ghi(x.n, y.n + ' làm Leader hình ảnh ' + ten + ' thay bạn'); }
        }
        delete M[c.d + c.a]; delete M[c.d + c.b];
      }
      for (const w of Object.keys(W)) if (W[w].sua) { delete W[w].sua; await kvSet(env, 'pc:' + w, W[w]); }
    }
    await kvSet(env, 'pc_cho', Object.values(M));
    if (Object.keys(bao).length) await homNay(env, true);
    return bao;
  }
  async function doiLich(env, truoc) {
    const t = nowInfo_(), mai = addDays_(t.date, 1), L = [];
    for (const w of Object.keys(truoc)) {
      const a = truoc[w], r = await build(env, w); if (!a.mxh) continue;
      for (const x of r.days) {
        if (x.lech && x.mxh && (a.mxh[x.iso] || {}).cas !== x.mxh.cas) L.push('Leader ngày ' + x.dow + ' ' + x.date + ' vẫn là ' + x.mxh.n + ' (' + x.lech + '). Cần đổi thì chọn tay ở Phân công');
        const c = (a.mxh[x.iso] || {}).n || '', m = x.mxh ? x.mxh.n : ''; if (c === m || x.iso < t.date) continue;
        L.push('Leader ngày ' + x.dow + ' ' + x.date + ': ' + (c || 'chưa có') + ' đổi thành ' + (m || 'chưa có'));
        if (!(x.iso === t.date ? t.min >= 7 * 60 : x.iso === mai && t.min >= 20 * 60) || chuaMo_(x.iso)) continue;
        const khi = x.iso === t.date ? 'Hôm nay' : 'Ngày mai';
        if (m) await notify(env, { kind: 'lich', title: khi + ' bạn là Leader ngày', body: 'Lịch vừa đổi nên bạn trực thay ' + (c || 'ngày này') + '. Báo cáo gửi ở Cuối ca.', url: '/#chotca=ld', admin: false, staff: [m], force: true });
        if (c) await notify(env, { kind: 'lich', title: khi + ' bạn không trực Leader ngày', body: 'Lịch vừa đổi' + (m ? ', ' + m + ' trực thay' : '') + '.', url: '/#pc', admin: false, staff: [c], force: true });
      }
      Object.keys(r.thay).forEach(d => Object.keys(r.thay[d]).forEach(n => { if (((a.thay || {})[d] || {})[n] !== r.thay[d][n]) L.push('Leader hình ảnh ' + dm(d) + ': ' + r.thay[d][n] + ' thay ' + n); }));
      const ia = (a.img || []).slice().sort().join(', '), ib = r.img.slice().sort().join(', '); if (ia !== ib && w >= mondayOf(t.date)) L.push('Leader hình ảnh tuần ' + dm(w) + ': ' + (ia || 'chưa có') + ' đổi thành ' + (ib || 'chưa có'));
    }
    if (L.length) await homNay(env, true);
    return L;
  }

  const CU = async (env, req) => { await session(env, req); fail(400, 'Báo cáo Leader đã chuyển sang Cuối ca. Đóng app mở lại rồi vào ô Cuối ca nhé.'); };
  return {
    'GET /api/pc': async (env, req, url) => {
      const s = await session(env, req);
      const cur = mondayOf(nowInfo_().date);
      let w = url.searchParams.get('week') || cur; if (!validWeek(w)) w = cur;
      const r = await build(env, w);
      return Object.assign(r, { cur, today: nowInfo_().date, admin: s.level >= 2, me: s.role === 'admin' ? '' : s.name, leads: await dutyLeads(env) });
    },
    'POST /api/pc/pick': async (env, req) => {
      await session(env, req, 2); const b = await body(req);
      if (!validWeek(b.week) || !/^\d{4}-\d{2}-\d{2}$/.test(b.iso || '')) fail(400, 'Dữ liệu không hợp lệ.');
      const r = await build(env, b.week, { override: { iso: b.iso, n: String(b.n || '') } }); await homNay(env, true); return r;
    },
    'POST /api/pc/reshuffle': async (env, req) => {
      await session(env, req, 2); const b = await body(req);
      if (!validWeek(b.week)) fail(400, 'Tuần không hợp lệ.');
      const r = await build(env, b.week, { reshuffle: true }); await homNay(env, true); return r;
    },
    /** Hôm nay tôi là Leader gì (huy hiệu, tiến độ) */
    'GET /api/pc/me': async (env, req) => {
      const s = await session(env, req);
      if (s.role === 'admin') return { tasks: [], tmr: null };
      return myToday(env, s.name);
    },
    /** Máy còn giữ trang cũ: chỉ đường qua Cuối ca */
    'POST /api/pc/up': CU, 'POST /api/pc/done': CU, 'POST /api/pc/undo': CU,
    /** ADMIN / Leader: Leader trong ngày đã gửi chưa */
    'GET /api/pc/today': async (env, req, url) => {
      await session(env, req, 1);
      const d = url.searchParams.get('date') || nowInfo_().date;
      return teamToday(env, /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : nowInfo_().date);
    },
    _cron: cron,
    _luu: luu,
    _doiLich: doiLich,
    _doiCa: doiCa,
    _leads: dutyLeads,
    _today: teamToday,
    _duties: duties
  };
}
