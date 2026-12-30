// Livestream PG (30/12, anh duyệt): mỗi ngày 4 phiên 30 phút trên TikTok siêu thị, chỉ PG. App xếp theo ca + môn thi đua đang yếu + hãng của PG.
// Báo cáo trong 60 phút kể từ giờ live. Giai đoạn làm thử: chỉ nhắc và báo quản lý, KHÔNG ghi vi phạm. Bảng lv (migration 0047), kịch bản ở livekb.js, kv lv_td = % thi đua dùng khi đầu tháng số còn ít.
import { nowInfo_, addDays_ } from './gas/core.js';
import { rosterRange } from './roster.js';
import { MON, HANG } from './livekb.js';

export const TU = '2026-12-31', KHUNG = ['10:00', '14:00', '16:00', '19:30'], DOI = '17:30', DAI = 30, HAN = 60;
const phut = g => +g.slice(0, 2) * 60 + +g.slice(3, 5), luc = (d, g) => Date.parse(d + 'T' + g + ':00+07:00'), hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const js = (s, d) => { try { return JSON.parse(s) || d; } catch (e) { return d; } };
const hangOf = c => String((c && (c.brand || c.hang)) || '').trim().toLowerCase(), monOf = c => HANG[hangOf(c)] || ['mln', 'gd'];
export const hanOf = r => luc(r.day, r.gio) + HAN * 6e4;
/** rows thi đua lũy kế [[tên, loại, đạt, thực hiện, target, %, % dự kiến]] → {tên: % dự kiến} */
export const docTd = rows => { const o = {}; (rows || []).forEach(r => { const v = r[6] == null ? r[5] : r[6]; if (r[0] && Number.isFinite(+v)) o[r[0]] = +v; }); return o; };
/** % dự kiến của 1 nhóm hàng với 1 hãng (môn khớp yếu nhất); không có môn nào thì coi như đã đạt */
export const pctOf = (td, mon, hang) => { const L = Object.keys(td).filter(t => MON[mon].td(hang).some(x => x.test(t))).map(t => td[t]); return L.length ? Math.min(...L) : 110; };
const trong = (r, g) => (r || []).find(x => phut(g) >= x[0] && phut(g) + DAI <= x[1]);

/**
 * Chọn người + nhóm hàng cho các khung cần xếp. can = [{s, gio}], co = phiên đã có trong ngày, pg = {tên: cấu hình}, ca = {tên: ranges}, cu = phiên 7 ngày trước
 * → [{s, gio, nv, mon, cd}], nv '' = không ai trong ca
 */
export function xep({ can, co, pg, ca, td, cu, day }) {
  const ten = Object.keys(pg).filter(n => ca[n] && ca[n].length).sort(), tuan = {}, mon3 = {}, ba = addDays_(day, -3);
  cu.concat(co).forEach(r => { if (!r.nv) return; tuan[r.nv] = (tuan[r.nv] || 0) + 1; if (r.day >= ba) mon3[r.mon] = (mon3[r.mon] || 0) + 1; });
  const S = can.map(k => {
    let gio = k.gio, L = ten.filter(n => trong(ca[n], gio));
    if (!L.length && gio === '16:00') { const M = ten.filter(n => trong(ca[n], DOI)); if (M.length) { gio = DOI; L = M; } }
    return { s: k.s, gio, L };
  });
  let best = null;
  const di = (i, gia, ra) => {
    if (best && gia >= best.gia) return; if (i === S.length) { best = { gia, ra: ra.slice() }; return; }
    const k = S[i]; if (!k.L.length) { ra.push({ s: k.s, gio: k.gio, nv: '', mon: '' }); di(i + 1, gia, ra); ra.pop(); return; }
    const da = co.concat(ra), C = [];
    k.L.forEach(n => { const h = hangOf(pg[n]), lan = da.filter(x => x.nv === n).length, som = phut(k.gio) - trong(ca[n], k.gio)[0] < 15 ? 30 : 0;
      monOf(pg[n]).forEach(m => { const p = pctOf(td, m, h); C.push([Math.min(150, p) / 1.5 + (p >= 100 ? 90 : 0) + (mon3[m] || 0) * 10 + da.filter(x => x.mon === m).length * 60 + ((tuan[n] || 0)) * 25 + lan * 400 + som, n, m]); }); });
    C.sort((a, b) => a[0] - b[0]).slice(0, 14).forEach(c => { ra.push({ s: k.s, gio: k.gio, nv: c[1], mon: c[2] }); di(i + 1, gia + c[0], ra); ra.pop(); });
  };
  di(0, 0, []);
  const dung = cu.concat(co); return best.ra.map(x => { const r = Object.assign(x, { cd: x.mon ? chuDe(dung, x.mon) : 0 }); dung.push(Object.assign({ day }, r)); return r; });
}
/** Chủ đề lâu chưa dùng nhất của nhóm hàng */
export const chuDe = (R, mon) => { const c = MON[mon].cd.map((_, i) => [R.filter(r => r.mon === mon && r.cd === i && r.nv).map(r => r.day).sort().pop() || '', i]); return c.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])[0][1]; };

export function lvRoutes({ session, body, kvGet, kvSet, notify, fail, toQL }) {
  const now = () => Date.now(), all = async (env, q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results || [], one = (env, q, ...a) => env.DB.prepare(q).bind(...a).first(), run = (env, q, ...a) => env.DB.prepare(q).bind(...a).run();
  const me = s => s.role === 'staff' ? s.name : '', dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), rows = (env, d) => all(env, 'SELECT * FROM lv WHERE day=? ORDER BY gio', d), tenM = r => MON[r.mon] ? MON[r.mon].ten : '';
  /** % thi đua: tháng này đã qua ≥ 5 ngày thì dùng số mới và cất lại, chưa đủ thì dùng bản cất của tháng trước */
  async function thiDua(env) {
    const r = await one(env, "SELECT d FROM dash_doc WHERE path='meta/thiDuaLuyKe'"), D = js(r && r.d, {}), td = docTd(D.rows), m = /31\/(\d+)|30\/(\d+)|2[89]\/(\d+)/.exec(D.ghiChu || ''), qua = m ? +(m[1] || m[2] || m[3]) : 0, cu = await kvGet(env, 'lv_td');
    if (Object.keys(td).length && (qua >= 5 || !cu)) { if (!cu || cu.at !== D.capNhat) await kvSet(env, 'lv_td', { at: D.capNhat || '', td }); return { at: D.capNhat || '', td }; }
    return cu || { at: '', td: {} };
  }
  async function boi(env, day) {
    const pg = (await kvGet(env, 'pg_cfg')) || {}, R = (await rosterRange(env, day, day))[day] || {}, ca = {}, nghi = new Set((await all(env, "SELECT json_extract(c,'$[1]') n FROM rows WHERE sheet='Log' AND d=? AND json_extract(c,'$[2]')='nghi'", day)).map(x => x.n));
    Object.keys(pg).forEach(n => { ca[n] = R[n] && R[n].c === 'W' && !nghi.has(n) ? R[n].ranges : []; }); return { pg, ca, R };
  }
  /** Xếp các khung còn thiếu của 1 ngày; đã có thì soát lại phiên chưa tới mà bạn đó không còn trong ca. Trả các phiên vừa đổi */
  async function xepNgay(env, day, soat) {
    if (day < TU) return []; const co = await rows(env, day), thieu = KHUNG.map((g, i) => ({ s: i + 1, gio: g })).filter(k => !co.some(r => r.s === k.s)); if (!thieu.length && !soat) return [];
    const B = await boi(env, day), hong = soat ? co.filter(r => !r.at && !r.tay && luc(day, r.gio) > now() && !(r.nv && trong(B.ca[r.nv], r.gio))) : []; if (!thieu.length && !hong.length) return [];
    const can = thieu.concat(hong.map(r => ({ s: r.s, gio: KHUNG[r.s - 1] }))).filter(k => luc(day, k.gio) > now()), giu = co.filter(r => hong.indexOf(r) < 0); if (!can.length) return [];
    const T = await thiDua(env), cu = await all(env, 'SELECT day,s,nv,mon,cd FROM lv WHERE day>=? AND day<?', addDays_(day, -7), day), K = xep({ can, co: giu, pg: B.pg, ca: B.ca, td: T.td, cu, day }), doi = [], st = [];
    K.forEach(k => { const c = co.find(r => r.s === k.s); if (c && c.nv === k.nv && c.gio === k.gio) return;
      st.push(c ? env.DB.prepare('UPDATE lv SET gio=?,nv=?,mon=?,cd=?,nhac=0 WHERE day=? AND s=? AND at=0 AND tay=0').bind(k.gio, k.nv, k.mon, k.cd, day, k.s) : env.DB.prepare('INSERT OR IGNORE INTO lv(day,s,gio,nv,mon,cd) VALUES(?,?,?,?,?,?)').bind(day, k.s, k.gio, k.nv, k.mon, k.cd)); doi.push(Object.assign({ day, cu: c ? c.nv : null }, k)); });
    if (st.length) await env.DB.batch(st); return doi;
  }
  const url = '/#live', lap = r => 'lv:' + r.day + '.' + r.s, tua = r => MON[r.mon].cd[r.cd][0];
  const bao = (env, r, o) => notify(env, Object.assign({ kind: 'lv', url, admin: false, staff: [r.nv], force: true, lap: lap(r) }, o));
  /** Báo bạn mới nhận phiên và bạn vừa được bỏ phiên */
  async function baoDoi(env, k, cuNv) {
    if (k.nv) await bao(env, k, { title: 'Bạn có phiên livestream ' + k.gio + ' ngày ' + dm(k.day), body: tenM(k) + ': ' + tua(k) + '. Mở app tải khung và xem kịch bản.', moi: 1 });
    if (cuNv && cuNv !== k.nv) await notify(env, { kind: 'lv', url, admin: false, staff: [cuNv], force: true, title: 'Livestream ' + KHUNG[k.s - 1] + ' ngày ' + dm(k.day) + ' đã đổi người', body: 'Bạn không phải live phiên này nữa.' });
  }
  const dau = (env, r, bit) => run(env, 'UPDATE lv SET nhac=nhac|? WHERE day=? AND s=? AND nhac&?=0', bit, r.day, r.s, bit).then(x => x.meta.changes > 0);

  /** nhac: 1 tin đầu ca · 2 trước 30 phút · 4 sau 45 phút chưa báo cáo · 8 quá hạn · 16 tin tối hôm trước · 32 báo QL khung trống */
  const can = async () => { const t = nowInfo_(); return addDays_(t.date, 1) >= TU && t.min >= 420 && t.min < 1330; };
  async function cron(env) {
    const t = nowInfo_(), mai = addDays_(t.date, 1), g = now(); if (!(await can())) return;
    const soat = t.min % 30 < 5;
    if (soat && t.date >= TU) for (const k of await xepNgay(env, t.date, true)) if (k.cu != null) await baoDoi(env, k, k.cu);
    if (t.min >= 1140 && t.min < 1290 && t.min % 15 < 5) {
      await xepNgay(env, mai, true); const M = await rows(env, mai), trongK = M.filter(r => !r.nv && !r.tay && !(r.nhac & 32));
      if (trongK.length) { for (const r of trongK) await dau(env, r, 32); await toQL(env, { kind: 'lv', title: 'Livestream mai trống ' + trongK.length + ' khung', body: trongK.map(r => r.gio).join(', ') + ': không PG nào trong ca. Mở app chọn người hoặc để trống.', url }); }
      for (const r of M) if (r.nv && !(r.nhac & 16) && await dau(env, r, 16)) await bao(env, r, Object.assign({ title: 'Mai bạn livestream lúc ' + r.gio, body: tenM(r) + ': ' + tua(r) + '. Mở app xem trước kịch bản.' }, t.min < 1195 ? { gom: { k: 'mai', t: 'Livestream', h: r.gio } } : {}));
    }
    if (t.date < TU) return;
    for (const r of await all(env, "SELECT * FROM lv WHERE day=? AND at=0 AND nv<>''", t.date)) {
      const con = luc(r.day, r.gio) - g, han = hanOf(r), h = hm(phut(r.gio) + HAN);
      if (con > 30 * 6e4) { if (!(r.nhac & 1) && await dau(env, r, 1)) await bao(env, r, { title: 'Hôm nay bạn livestream lúc ' + r.gio, body: tenM(r) + ': ' + tua(r) + '.', gom: { k: 'dau', t: 'Livestream', h: r.gio } }); }
      else if (con > 0) { if (!(r.nhac & 2) && await dau(env, r, 2)) await bao(env, r, { title: r.gio + ' bạn livestream ' + tenM(r).toLowerCase(), body: tua(r) + '. Nhớ chụp 1 hình lúc đang live, 1 hình tổng kết. Báo cáo trước ' + h + '.', gom: { k: 'han', t: 'Livestream', h: r.gio } }); }
      else if (g < han) { if (con <= -45 * 6e4 && !(r.nhac & 4) && await dau(env, r, 4)) await bao(env, r, { title: 'Nộp báo cáo livestream trước ' + h, body: 'Gửi hình đang live, hình tổng kết và số người xem.', gom: { k: 'han', t: 'Báo cáo livestream', h } }); }
      else if (!(r.nhac & 8) && await dau(env, r, 8)) {
        await bao(env, r, { title: 'Quá hạn báo cáo livestream ' + r.gio, body: 'Nộp ngay hình đang live, hình tổng kết và số người xem.', gom: { k: 'tre', t: 'Báo cáo livestream', h } });
        await toQL(env, { kind: 'lv', title: r.nv + ' chưa báo cáo livestream ' + r.gio, body: tenM(r) + ', hạn ' + h + '.', url });
      }
    }
  }
  const ra = r => ({ day: r.day, s: r.s, gio: r.gio, han: hanOf(r), nv: r.nv, mon: r.mon, ten: tenM(r), kh: MON[r.mon] ? MON[r.mon].kh : '', cd: r.cd, kb: MON[r.mon] ? MON[r.mon].cd[r.cd] : null, at: r.at, xem: r.xem, files: js(r.files, []), ghi: r.ghi, tay: r.tay });
  const ngayOk = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
  async function phien(env, b) { const r = ngayOk(b.day) && await one(env, 'SELECT * FROM lv WHERE day=? AND s=?', b.day, +b.s | 0); if (!r) fail(400, 'Không thấy phiên live này, tải lại trang.'); return r; }

  return {
    _cron: cron, _can: can,
    /** Trang Hôm nay: QL = cả ngày; PG = phiên của mình (hôm qua còn thiếu, hôm nay) */
    _mini: async (env, s) => {
      const t = nowInfo_(), n = me(s); if (t.date < TU) return null;
      const L = s.level >= 2 ? await rows(env, t.date) : n ? await all(env, 'SELECT * FROM lv WHERE day>=? AND day<=? AND nv=? ORDER BY day,gio', addDays_(t.date, -1), t.date, n) : [], o = L.filter(r => r.day === t.date || !r.at);
      return o.length ? o.map(r => ({ day: r.day, s: r.s, gio: r.gio, han: hanOf(r), nv: r.nv, ten: tenM(r), at: r.at })) : null;
    },
    'GET /api/lv': async (env, req, u) => {
      const s = await session(env, req), t = nowInfo_(), mai = addDays_(t.date, 1), n = me(s), out = { now: now(), nay: t.date, tu: TU, me: n, ql: s.level >= 2 };
      const d = ngayOk(u.searchParams.get('d')) ? u.searchParams.get('d') : t.date < TU ? TU : t.date;
      if (!out.ql) {
        if (!((await kvGet(env, 'pg_cfg')) || {})[n]) fail(403, 'Livestream chỉ dành cho PG.');
        await xepNgay(env, t.date); await xepNgay(env, mai);
        out.ds = (await all(env, 'SELECT * FROM lv WHERE day>=? AND day<=? AND nv=? ORDER BY day,gio', addDays_(t.date, -1), mai, n)).filter(r => r.day >= t.date || !r.at).map(ra); return out;
      }
      if (d === t.date || d === mai) await xepNgay(env, d);
      const T = await thiDua(env), B = await boi(env, d); out.d = d; out.ds = (await rows(env, d)).map(ra);
      out.pg = Object.keys(B.pg).map(x => ({ n: x, h: B.pg[x].brand || '', ca: !B.R[x] ? 'chưa có lịch' : B.ca[x].length ? B.ca[x].map(r => hm(r[0]) + '–' + hm(r[1])).join(', ') : B.R[x].c === 'ST' ? 'siêu thị khác' : 'nghỉ', mon: monOf(B.pg[x]) }));
      out.mon = Object.keys(MON).map(m => ({ id: m, ten: MON[m].ten, cd: MON[m].cd.map(x => x[0]) }));
      const Y = {}; out.pg.forEach(p => p.mon.forEach(m => { const v = pctOf(T.td, m, hangOf(B.pg[p.n])), y = Y[m] = Y[m] || { m, ten: MON[m].ten, p: 999, pg: [] }; y.p = Math.min(y.p, v); y.pg.push(p.n); }));
      out.yeu = Object.values(Y).filter(y => y.p < 100).sort((a, b) => a.p - b.p); out.tdAt = T.at;
      out.tong = await all(env, "SELECT nv, COUNT(*) t, SUM(at>0) x, SUM(CASE WHEN at>0 THEN xem ELSE 0 END) v, MAX(day) d FROM lv WHERE day>=? AND day<=? AND nv<>'' GROUP BY nv ORDER BY x DESC, v DESC", addDays_(t.date, -6), t.date);
      return out;
    },
    /** PG nộp kết quả phiên của mình; nộp lại thì giữ giờ nộp đầu */
    'POST /api/lv/nop': async (env, req) => {
      const s = await session(env, req), b = await body(req), r = await phien(env, b), t = nowInfo_(), n = me(s); if (!n || r.nv !== n) fail(403, 'Phiên này không phải của bạn.');
      if (luc(r.day, r.gio) > now()) fail(400, 'Chưa tới giờ live ' + r.gio + '.'); if (r.day < addDays_(t.date, -1)) fail(400, 'Phiên này quá 1 ngày, không nộp được nữa.');
      const xem = Number(b.xem); if (b.xem === '' || b.xem == null || !Number.isInteger(xem) || xem < 0 || xem > 1e7) fail(400, 'Nhập số người xem.');
      const F = [...new Set((Array.isArray(b.files) ? b.files : []).map(String).filter(f => /^[\w-]{10,}$/.test(f)))].slice(0, 2); if (F.length < 2) fail(400, 'Gửi đủ 2 hình: hình đang live và hình tổng kết sau live.');
      const at = r.at || now(); await run(env, 'UPDATE lv SET at=?,xem=?,files=?,ghi=? WHERE day=? AND s=? AND nv=?', at, xem, JSON.stringify(F), String(b.ghi || '').trim().slice(0, 300), r.day, r.s, n);
      return { tre: at > hanOf(r) };
    },
    /** QL đổi người, giờ, nhóm hàng, chủ đề (nv '' = bỏ phiên) */
    'POST /api/lv/doi': async (env, req) => {
      await session(env, req, 2); const b = await body(req), r = await phien(env, b), pg = (await kvGet(env, 'pg_cfg')) || {}, nv = String(b.nv || ''), gio = String(b.gio || ''), mon = String(b.mon || ''), cd = +b.cd | 0;
      if (r.at) fail(400, 'Phiên này đã báo cáo, không đổi được.'); if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(gio)) fail(400, 'Giờ chưa đúng.');
      if (nv && !pg[nv]) fail(400, 'Chỉ chọn được PG.'); if (nv && (!MON[mon] || !MON[mon].cd[cd])) fail(400, 'Chọn nhóm hàng và chủ đề.'); if (nv && luc(r.day, gio) <= now()) fail(400, 'Giờ này đã qua.');
      if (nv && (await rows(env, r.day)).some(x => x.s !== r.s && x.nv && Math.abs(phut(x.gio) - phut(gio)) < DAI)) fail(400, 'Trùng giờ với phiên khác, các phiên phải cách nhau 30 phút.');
      await run(env, 'UPDATE lv SET nv=?,gio=?,mon=?,cd=?,tay=1,nhac=0 WHERE day=? AND s=? AND at=0', nv, gio, nv ? mon : '', nv ? cd : 0, r.day, r.s);
      if (nv !== r.nv || nv && gio !== r.gio || nv && mon !== r.mon) await baoDoi(env, { day: r.day, s: r.s, gio, nv, mon, cd }, r.nv); return { ok: true };
    }
  };
}
