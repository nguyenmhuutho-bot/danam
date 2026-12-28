// Đăng ký phép hộ (4.99.0): nhân viên chọn ngày phép trong app, quản lý / trưởng ca duyệt, máy tính có tiện ích 58250 tự nhập lên trang "Đăng ký phép hộ" của MWG (src/mwgphep.js).
// Kỳ: mở 00:00 ngày 28, khoá 08:00 ngày 30 (tháng ngắn thì lùi theo ngày cuối tháng). Quản lý vào trước được để quét số phép và chấm cho Tiếp Đón.
// Bảng phep (migration 0039). kv: phep_so:<tháng> {mã: {n số phép còn, ghi, at, loi}} · phep_q {th, cho:[mã], dang:{u,tab,up}, hong} hàng đợi quét · phep_ok đơn đầu tiên đã được xem đúng
//     phep_dung {at, ly} đang dừng gửi · phep_nhac {th, k:{}} đã nhắc · phep_tram {at} máy hỏi lần cuối · phep_cfg {duyet, rieng:{mã: mã}} mã người duyệt; người duyệt không tự duyệt cho mình được nên đơn của họ dùng mã trong rieng.
// Luật an toàn: đã bấm Cập nhật (b = 1) mà không thấy MWG báo xong thì để "xem", KHÔNG BAO GIỜ tự gửi lại.
import { nowInfo_ } from './gas/core.js';
import { appNameOf } from './lich.js';
import { trongThang } from './mwgds.js';

const p2 = n => String(n).padStart(2, '0'), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
export function kyPhep(date) {
  const th = date.slice(0, 7), cuoi = new Date(Date.UTC(+th.slice(0, 4), +th.slice(5), 0)).getUTCDate(), k = Math.min(30, cuoi), d = n => th + '-' + p2(n), ms = (x, h) => Date.parse(x + 'T' + h + ':00+07:00');
  return { th, cuoi, d0: d(k - 2), d1: d(k - 1), dk: d(k), mo: ms(d(k - 2), '00:00'), khoa: ms(d(k), '08:00') };
}
const CON = "'cho','duyet','chay','xem','loi'";   // đang chiếm 1 ngày phép mà chưa trừ vào số máy quét được

export function phepRoutes({ session, body, kvGet, kvSet, notify, staffNames, fail }) {
  const now = () => Date.now(), all = async (env, q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results || [], one = (env, q, ...a) => env.DB.prepare(q).bind(...a).first(), run = async (env, q, ...a) => (await env.DB.prepare(q).bind(...a).run()).meta.changes;
  const ky = () => kyPhep(nowInfo_().date), byOf = s => s.role === 'admin' ? 'ADMIN' : s.name;
  const khoa = async (env, req) => { const k = req.headers.get('X-Lich-Key') || ''; if (!k || k !== (await kvGet(env, 'lich_key'))) fail(403, 'Mã không đúng.'); };

  /** Người được đăng ký: BP All In One (ai) + Quản lý, Trưởng ca (ql) + Tiếp Đón (td), 2 nhóm sau do quản lý chọn, khỏi duyệt. Theo lịch MWG tháng này */
  async function nguoi(env, K) {
    const names = await staffNames(env), pg = (await kvGet(env, 'pg_cfg')) || {}, ma = await kvGet(env, 'ma_nv'), nghi = new Set(((await kvGet(env, 'nv_nghi')) || []).map(x => String(x.ma)));
    return (await trongThang(env, K.th)).map(r => {
      const dept = String(r.dept || '').normalize('NFC'), g = /all\s*in\s*one/i.test(dept) ? 'ai' : /tiếp\s*đón/i.test(dept) ? 'td' : /trưởng\s*ca|quản\s*lý/i.test(dept) ? 'ql' : '', app = appNameOf(names, r.user, r.name, ma);
      return { u: String(r.user), ten: app || r.name, full: r.full || r.name, g, app: app && !pg[app] ? app : '' };
    }).filter(p => p.g && !nghi.has(p.u) && !pg[p.ten]).sort((a, b) => a.g.localeCompare(b.g) || a.ten.localeCompare(b.ten, 'vi'));
  }
  /** Mã người duyệt đơn của u: '' = u là người duyệt mặc định mà chưa khai ai duyệt cho mình */
  const duyetCua = async (env, u) => { const c = (await kvGet(env, 'phep_cfg')) || {}, d = String(c.duyet || '58250'), r = String((c.rieng || {})[u] || ''); return r || (d === u ? '' : d); };
  const so = async (env, th) => (await kvGet(env, 'phep_so:' + th)) || {};
  const hang = async (env, th) => { const q = await kvGet(env, 'phep_q'); return q && q.th === th ? q : { th, cho: [], hong: 0 }; };
  /** Được gửi đơn chưa: không dừng, và đơn đầu tiên phải được quản lý xem đúng rồi mới gửi tiếp */
  async function duocGui(env) {
    if (await kvGet(env, 'phep_dung')) return false; if (await kvGet(env, 'phep_ok')) return true;
    return !(await one(env, "SELECT 1 x FROM phep WHERE st IN ('chay','xong','xem','loi') LIMIT 1"));
  }
  async function coViec(env) {
    const K = ky(); if (now() >= K.khoa) return false; if ((await hang(env, K.th)).cho.length) return true;
    if (!(await one(env, "SELECT 1 x FROM phep WHERE th=? AND st IN ('duyet','chay') LIMIT 1", K.th))) return false;
    return !!(await one(env, "SELECT 1 x FROM phep WHERE th=? AND st='chay' LIMIT 1", K.th)) || duocGui(env);
  }
  const qls = async env => ((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n));
  const baoQl = async (env, title, b) => notify(env, { kind: 'lich', title, body: b, admin: true, staff: await qls(env), force: true, replace: true, url: '/#phep=ql' });
  const baoNv = (env, ten, title, b, them) => notify(env, { ...them, kind: 'lich', title, body: b, staff: [ten], admin: false, force: true, url: '/#phep' });
  const baoTen = async (env, P, u, title, b, them) => { const p = P.find(x => x.u === u); if (p && p.app) await baoNv(env, p.app, title, b, them); };
  /** Mỗi đơn vào MWG: chỉ giữ 1 tin "Đã nhận N ngày phép" ghi đủ các ngày, không reo */
  const daNhan = async (env, r) => { const L = (await all(env, "SELECT ngay FROM phep WHERE th=? AND u=? AND st='xong' ORDER BY ngay", r.th, r.u)).map(x => x.ngay); return ['Đã nhận ' + Math.max(1, L.length) + ' ngày phép', 'MWG đã nhận: ' + (L.length ? L : [r.ngay]).map(dm).join(', ') + '.', { im: 1, thay: 'Đã nhận ' }]; };

  async function view(env, s) {
    const K = ky(), P = await nguoi(env, K), ql = s.level >= 2, t = now(), S = await so(env, K.th);
    const L = ql ? P : P.filter(p => p.g === 'ai' && p.app && p.app === s.name), U = JSON.stringify(L.map(p => p.u));
    const don = await all(env, 'SELECT * FROM phep WHERE th=? AND u IN (SELECT value FROM json_each(?)) ORDER BY ngay', K.th, U), ca = {};
    (await all(env, 'SELECT day,user,cas FROM llv_mwg WHERE day>=? AND day<=? AND user IN (SELECT value FROM json_each(?))', K.th + '-01', K.th + '-31', U)).forEach(x => { (ca[x.user] = ca[x.user] || {})[x.day] = x.cas || ''; });
    const o = { th: K.th, cuoi: K.cuoi, d0: K.d0, dk: K.dk, mo: K.mo, khoa: K.khoa, now: t, today: nowInfo_().date, tt: t >= K.khoa ? 'khoa' : t >= K.mo ? 'mo' : 'chua', ql,
      ppl: L.map(p => { const x = S[p.u] || {}; return { u: p.u, ten: p.ten, full: p.full, g: p.g, con: x.n == null ? null : x.n, qat: x.at || 0, qloi: ql ? x.loi || '' : '', ca: ca[p.u] || {}, ko: don.some(r => r.u === p.u && r.st === 'ko'), don: don.filter(r => r.u === p.u && r.st !== 'ko' && r.st !== 'huy').map(r => ({ id: r.id, d: r.ngay, st: r.st, by: r.by, dby: r.dby, ly: r.ly, ghi: ql || r.st === 'xong' ? r.ghi : '', up: r.up || r.at })) }; }) };
    if (ql) { const c = (await kvGet(env, 'phep_cfg')) || {}, d = String(c.duyet || '58250'); o.nd = { u: d, ma: String((c.rieng || {})[d] || '') }; const q = await hang(env, K.th), tr = await kvGet(env, 'phep_tram'), du = await kvGet(env, 'phep_dung'); o.may = { quet: q.cho.length, at: tr ? tr.at : 0, ok: !!(await kvGet(env, 'phep_ok')), dung: du ? du.ly || 'Đang dừng' : '' }; }
    return o;
  }
  const cho2 = (env, req) => session(env, req, 2);
  const conMo = K => { if (now() >= K.khoa) fail(400, 'Đã khoá đăng ký phép tháng này (08:00 ngày ' + dm(K.dk) + ').'); };
  /** Trừ 1 ngày vào số máy đã quét khi MWG nhận đơn */
  async function truSo(env, th, u, con) { const S = await so(env, th), c = con != null ? con : (S[u] || {}).n; if (c == null) return; S[u] = { n: Math.max(0, c - 1), at: now() }; await kvSet(env, 'phep_so:' + th, S); }

  return {
    'GET /api/phep': async (env, req) => view(env, await session(env, req)),
    /** Chọn ngày: thay các ngày đang chờ duyệt của người đó. Quản lý chọn thay = duyệt luôn */
    'POST /api/phep/dk': async (env, req) => {
      const s = await session(env, req), b = await body(req), K = ky(), ql = s.level >= 2 && !!b.u; conMo(K);
      if (!ql && now() < K.mo) fail(400, 'Đăng ký phép mở từ ngày ' + dm(K.d0) + '.');
      const P = await nguoi(env, K), p = ql ? P.find(x => x.u === String(b.u)) : P.find(x => x.g === 'ai' && x.app && x.app === s.name); if (!p) fail(400, 'Chỉ nhân viên siêu thị đăng ký phép ở đây.');
      const D = [...new Set((Array.isArray(b.ds) ? b.ds : []).map(String))].sort(); if (D.some(d => !/^\d{4}-\d{2}-\d{2}$/.test(d) || d.slice(0, 7) !== K.th || +d.slice(8) < 1 || +d.slice(8) > K.cuoi)) fail(400, 'Chọn ngày trong tháng ' + (+K.th.slice(5)) + '.');
      const x = (await so(env, K.th))[p.u], n = x && x.n != null ? x.n : null, giu = await all(env, 'SELECT ngay FROM phep WHERE u=? AND th=? AND st IN (' + (CON + ",'xong'").replace("'cho',", '') + ')', p.u, K.th), M = D.filter(d => !giu.some(r => r.ngay === d));
      if (M.length) {
        if (!(await duyetCua(env, p.u))) fail(400, 'Nhập mã người duyệt phép của ' + p.ten + ' trước.');
        if (n === 0) fail(400, (ql ? p.ten : 'Bạn') + ' đã hết phép.');
        const dang = (await one(env, 'SELECT COUNT(*) n FROM phep WHERE u=? AND th=? AND st IN (' + CON.replace("'cho',", '') + ')', p.u, K.th)).n;
        if (dang + M.length > (n == null ? 1 : n)) fail(400, n == null ? 'Máy chưa xem được số phép còn lại, tạm chọn 1 ngày.' : 'Chỉ còn ' + n + ' ngày phép' + (dang ? ', đã có ' + dang + ' ngày đang đăng ký' : '') + '.');
      }
      const t = now(), Q = [env.DB.prepare("DELETE FROM phep WHERE u=? AND th=? AND st IN ('cho','ko')").bind(p.u, K.th)];
      M.forEach(d => Q.push(env.DB.prepare('INSERT INTO phep(id,th,u,ten,ngay,st,by,at,dby,dat,up) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(crypto.randomUUID().slice(0, 12), K.th, p.u, p.ten, d, ql ? 'duyet' : 'cho', byOf(s), t, ql ? byOf(s) : '', ql ? t : 0, t)));
      await env.DB.batch(Q); if (ql && M.length && p.app !== s.name) await baoTen(env, P, p.u, 'Quản lý đã đăng ký phép cho bạn', 'Ngày ' + M.map(dm).join(', ') + '. Máy nhập lên MWG xong app sẽ báo.');
      return view(env, s);
    },
    /** Tháng này không dùng phép: thôi nhắc */
    'POST /api/phep/ko': async (env, req) => {
      const s = await session(env, req), K = ky(); conMo(K); const p = (await nguoi(env, K)).find(x => x.g === 'ai' && x.app && x.app === s.name); if (!p) fail(400, 'Chỉ nhân viên siêu thị đăng ký phép ở đây.');
      if (await one(env, 'SELECT 1 x FROM phep WHERE u=? AND th=? AND st IN (' + CON + ",'xong')", p.u, K.th)) fail(400, 'Bạn đang có ngày phép đã chọn. Bỏ ngày đó trước.');
      await env.DB.batch([env.DB.prepare("DELETE FROM phep WHERE u=? AND th=? AND st='ko'").bind(p.u, K.th), env.DB.prepare("INSERT INTO phep(id,th,u,ten,ngay,st,by,at) VALUES(?,?,?,?,'','ko',?,?)").bind(crypto.randomUUID().slice(0, 12), K.th, p.u, p.ten, s.name, now())]);
      return view(env, s);
    },
    /** Bỏ 1 đơn chưa gửi. Nhân viên chỉ bỏ được đơn chưa duyệt của mình */
    'POST /api/phep/huy': async (env, req) => {
      const s = await session(env, req), b = await body(req), K = ky(), r = await one(env, 'SELECT * FROM phep WHERE id=?', String(b.id || '')), P = await nguoi(env, K); if (!r) fail(404, 'Không còn đơn này.');
      const ql = s.level >= 2, p = P.find(x => x.u === r.u); if (!ql && !(p && p.app && p.app === s.name)) fail(403, 'Đây là đơn của người khác.');
      if (!(await run(env, "UPDATE phep SET st='huy',dby=?,up=? WHERE id=? AND st IN (" + (ql ? "'cho','duyet','loi'" : "'cho'") + ')', byOf(s), now(), r.id))) fail(400, 'Đơn này đã duyệt hoặc đang gửi, không bỏ được.');
      return view(env, s);
    },
    /** Duyệt {ids, ok:1} hoặc từ chối {ids, ok:0, ly} */
    'POST /api/phep/duyet': async (env, req) => {
      const s = await cho2(env, req), b = await body(req), K = ky(), I = (Array.isArray(b.ids) ? b.ids : []).map(String).slice(0, 60), ly = clip(b.ly, 200), t = now(); conMo(K); if (!b.ok && !ly) fail(400, 'Ghi lý do từ chối.');
      const R = await all(env, "SELECT * FROM phep WHERE st='cho' AND id IN (SELECT value FROM json_each(?))", JSON.stringify(I)); if (!R.length) fail(400, 'Các đơn này không còn chờ duyệt.');
      await run(env, "UPDATE phep SET st=?,dby=?,dat=?,ly=?,up=? WHERE st='cho' AND id IN (SELECT value FROM json_each(?))", b.ok ? 'duyet' : 'tc', byOf(s), t, b.ok ? '' : ly, t, JSON.stringify(R.map(r => r.id)));
      if (!b.ok) { const P = await nguoi(env, K); for (const u of new Set(R.map(r => r.u))) await baoTen(env, P, u, 'Chưa duyệt phép ' + R.filter(r => r.u === u).map(r => dm(r.ngay)).join(', '), ly + '. Bạn chọn ngày khác được trước 08:00 ngày ' + dm(K.dk) + '.'); }
      return view(env, s);
    },
    /** Đơn máy chưa chắc hoặc lỗi: k = 'co' đã thấy trên MWG · 'gui' chưa có, gửi lại */
    'POST /api/phep/lai': async (env, req) => {
      const s = await cho2(env, req), b = await body(req), K = ky(), r = await one(env, 'SELECT * FROM phep WHERE id=?', String(b.id || '')); if (!r) fail(404, 'Không còn đơn này.');
      if (b.k === 'co') { if (await run(env, "UPDATE phep SET st='xong',up=?,dby=? WHERE id=? AND st IN ('xem','loi')", now(), byOf(s), r.id)) { await truSo(env, r.th, r.u); await kvSet(env, 'phep_ok', { at: now(), by: byOf(s) }); await baoTen(env, await nguoi(env, K), r.u, ...(await daNhan(env, r))); } }
      else { conMo(K); await run(env, "UPDATE phep SET st='duyet',b=0,ghi='',tab='',up=? WHERE id=? AND st IN ('xem','loi')", now(), r.id); }
      if (!(await one(env, "SELECT 1 x FROM phep WHERE st='xem' LIMIT 1"))) await kvSet(env, 'phep_dung', null);   // đã xem hết các đơn lạ: cho máy làm tiếp
      return view(env, s);
    },
    /** {quet:1, u?} xếp hàng quét số phép · {ok:1} đơn đầu tiên đúng rồi, gửi tiếp · {dung:0|1} · {nd: mã người duyệt đơn của chính người duyệt mặc định} */
    'POST /api/phep/may': async (env, req) => {
      const s = await cho2(env, req), b = await body(req), K = ky();
      if (b.quet) { conMo(K); const P = await nguoi(env, K), U = P.map(p => p.u).filter(u => !b.u || u === String(b.u)); if (!U.length) fail(400, 'Chưa có danh sách nhân viên. Gửi lịch MWG lên app trước.'); const q = await hang(env, K.th); await kvSet(env, 'phep_q', { th: K.th, cho: [...new Set((b.u ? q.cho : []).concat(U))], hong: 0, at: now() }); }
      if (b.ok) { await kvSet(env, 'phep_ok', { at: now(), by: byOf(s) }); await kvSet(env, 'phep_dung', null); }
      if (b.nd != null) { const m = String(b.nd).trim(), c = (await kvGet(env, 'phep_cfg')) || {}, d = String(c.duyet || '58250'); if (!/^\d{2,7}$/.test(m) || m === d) fail(400, 'Mã người duyệt là số nhân viên MWG của người khác.'); c.rieng = Object.assign({}, c.rieng, { [d]: m }); await kvSet(env, 'phep_cfg', c); }
      if (b.dung != null) await kvSet(env, 'phep_dung', b.dung ? { at: now(), ly: byOf(s) + ' bấm dừng' } : null);
      return view(env, s);
    },

    /* ---------- phần của máy (mã X-Lich-Key) ---------- */
    'GET /api/phep/viec': async (env, req, url) => {
      await khoa(env, req); const K = ky(), t = now(), tab = clip(url.searchParams.get('t'), 20), tr = await kvGet(env, 'phep_tram'); if (!tab) return {};
      if (!tr || t - tr.at > 60e3) await kvSet(env, 'phep_tram', { at: t }); if (t >= K.khoa - 60e3) return {};
      const dang = await all(env, "SELECT * FROM phep WHERE st='chay'");
      for (const r of dang) { if (r.tab !== tab) return {}; await ket(env, r, r.b ? 'xem' : 'loi', 'Trang MWG tự tải lại giữa chừng.', 'trang'); }   // tab này vừa tải lại khi đang làm dở
      const P = async u => (await nguoi(env, K)).find(p => p.u === u);
      if (await duocGui(env)) {
        const r = await one(env, "SELECT * FROM phep WHERE th=? AND st='duyet' ORDER BY dat,ngay LIMIT 1", K.th);
        if (r && await run(env, "UPDATE phep SET st='chay',tab=?,b=0,ghi='',up=? WHERE id=? AND st='duyet' AND NOT EXISTS(SELECT 1 FROM phep WHERE st='chay')", tab, t, r.id)) { const p = await P(r.u) || {}, dy = (await duyetCua(env, r.u)) || '58250'; return { don: { id: r.id, u: r.u, full: p.full || r.ten, ngay: dm(r.ngay) + '/' + r.ngay.slice(0, 4), duyet: dy, dten: (await P(dy) || {}).full || '' } }; }
      }
      const q = await hang(env, K.th); if (!q.cho.length || (q.dang && q.dang.tab !== tab && t - q.dang.up < 180e3)) return {};
      const u = q.cho[0], p = await P(u); if (!p) { q.cho.shift(); await kvSet(env, 'phep_q', q); return {}; }
      q.dang = { u, tab, up: t }; await kvSet(env, 'phep_q', q); return { quet: { u, full: p.full } };
    },
    'POST /api/phep/bao': async (env, req) => {
      await khoa(env, req); const b = await body(req), K = ky(), t = now(), n = b.n == null || !isFinite(+b.n) ? null : Math.max(0, Math.floor(+b.n));
      if (b.quet) {
        const u = String(b.quet), q = await hang(env, K.th); if (!q.dang || q.dang.u !== u || q.dang.tab !== b.tab) return { dung: 1 };
        const S = await so(env, K.th); S[u] = n == null ? Object.assign({}, S[u], { loi: clip(b.loi, 300) || 'Không đọc được', at: t }) : Object.assign({ n, at: t }, b.kx ? { kx: clip(b.kx, 160) } : {}); await kvSet(env, 'phep_so:' + K.th, S);   // kx = trang không hiện dòng Tổng số ngày phép, tính 0
        q.cho = q.cho.filter(x => x !== u); delete q.dang; q.hong = n == null ? (q.hong || 0) + 1 : 0; if (n == null) await kvSet(env, 'phep_loi', { at: t, u, loi: clip(b.loi, 300), dbg: clip(b.dbg, 2600) });
        const dung = q.hong >= 2; if (dung) q.cho = []; await kvSet(env, 'phep_q', q);
        if (dung) await baoQl(env, 'Chưa quét được số phép trên MWG', clip(b.loi, 300)); else if (!q.cho.length) { const v = Object.values(S).filter(x => x.n != null); await baoQl(env, 'Đã quét số phép tháng ' + (+K.th.slice(5)), (v.some(x => x.n > 0) ? '' : 'Không thấy ai còn phép, anh/chị mở trang MWG xem lại. ') + v.filter(x => x.n > 0).length + ' bạn còn phép, ' + v.filter(x => x.n === 0).length + ' bạn hết phép.'); }
        return { ok: 1 };
      }
      const r = await one(env, 'SELECT * FROM phep WHERE id=?', String(b.id || '')); if (!r || r.st !== 'chay' || r.tab !== b.tab) return { dung: 1 };
      if (b.bam) { if (t >= K.khoa || await kvGet(env, 'phep_dung')) { await run(env, "UPDATE phep SET st='duyet',tab='',up=? WHERE id=? AND st='chay' AND b=0", t, r.id); return { dung: 1 }; } return (await run(env, "UPDATE phep SET b=1,up=? WHERE id=? AND st='chay' AND b=0", t, r.id)) ? { ok: 1 } : { dung: 1 }; }
      if (n != null) { const S = await so(env, r.th); S[r.u] = { n, at: t }; await kvSet(env, 'phep_so:' + r.th, S); }
      if (b.st === 'loi' && b.dbg) await kvSet(env, 'phep_loi', { at: t, u: r.u, loi: clip(b.ghi, 300), dbg: clip(b.dbg, 2600) });
      const st = b.st === 'xong' ? 'xong' : b.st === 'loi' && !b.xem ? 'loi' : 'xem';
      await ket(env, r, st, b.ghi, b.k, n); return { ok: 1 };
    },
    _co: coViec, _cron: cron,
    /** Danh sách việc trang Hôm nay của nhân viên (viec.js) */
    _mini: async (env, s) => {
      const K = ky(), t = now(); if (t < K.mo || t >= K.khoa || s.level >= 2) return null;
      const p = (await nguoi(env, K)).find(x => x.g === 'ai' && x.app && x.app === s.name); if (!p) return null; const x = (await so(env, K.th))[p.u] || {}, R = await all(env, "SELECT ngay,st,at FROM phep WHERE u=? AND th=? AND st NOT IN ('huy','tc') ORDER BY ngay", p.u, K.th);
      return { han: K.khoa, con: x.n == null ? null : x.n, don: R.filter(r => r.st !== 'ko').map(r => dm(r.ngay)), at: R.length ? R[0].at : 0, ko: R.some(r => r.st === 'ko') };
    }
  };

  /** Chốt kết quả 1 đơn máy vừa làm */
  async function ket(env, r, st, ghi, k, n) {
    ghi = clip(ghi, 300); if (!(await run(env, "UPDATE phep SET st=?,ghi=?,up=? WHERE id=? AND st='chay'", st, ghi, now(), r.id))) return;
    const dau = !(await kvGet(env, 'phep_ok')), d = r.ten + ' ngày ' + dm(r.ngay);
    if (st === 'xong') { await truSo(env, r.th, r.u, n); await baoTen(env, await nguoi(env, ky()), r.u, ...(await daNhan(env, r))); if (/chưa duyệt/.test(ghi)) await baoQl(env, 'Đơn phép chưa duyệt: ' + d, ghi + ' Anh/chị duyệt tay trên MWG.'); if (dau) await baoQl(env, 'Đơn phép đầu tiên đã gửi: ' + d, 'Xem lại trên MWG, đúng rồi thì vào app bấm Gửi tiếp để máy làm các đơn còn lại.'); return; }
    if (k === 'trang' || st === 'xem') await kvSet(env, 'phep_dung', { at: now(), ly: st === 'xem' ? 'Chờ xem đơn ' + d + ' trên MWG' : 'Trang MWG không như máy biết' });   // có gì lạ thì dừng cả hàng, đợi người xem
    await baoQl(env, st === 'xem' ? 'Xem lại đơn phép ' + d : 'Chưa gửi được đơn phép ' + d, (ghi || 'Không rõ lỗi.') + (st === 'xem' ? ' Máy đã bấm Cập nhật nhưng không thấy báo xong. Xem trên MWG rồi chọn Đã có hoặc Gửi lại.' : ''));
  }

  /** 5 phút 1 lần, chỉ chạy trong kỳ */
  async function cron(env) {
    const t = nowInfo_(), K = kyPhep(t.date), n = now(); if (t.date < K.d0 || t.date > K.dk) {
      if (t.date < K.dk) { for (const r of await all(env, "SELECT * FROM phep WHERE st='chay' AND up<?", n - 5 * 60e3)) await ket(env, r, r.b ? 'xem' : 'loi', 'Máy ngừng giữa chừng.', 'trang'); } return; }
    const N = await kvGet(env, 'phep_nhac'), D = N && N.th === K.th ? N : { th: K.th, k: {} }, h = t.min, moc = async (k, d, tu, den, f) => { if (t.date !== d || h < tu * 60 || h >= den * 60 || D.k[k]) return; D.k[k] = n; await kvSet(env, 'phep_nhac', D); await f(); };
    for (const r of await all(env, "SELECT * FROM phep WHERE st='chay' AND up<?", n - 5 * 60e3)) await ket(env, r, r.b ? 'xem' : 'loi', 'Máy ngừng giữa chừng.', 'trang');
    await moc('quet', K.d0, 7, 12, async () => { await kvSet(env, 'phep_q', { th: K.th, cho: (await nguoi(env, K)).map(p => p.u), hong: 0, at: n }); });
    const nhac = async (gio, cuoi) => {
      const P = await nguoi(env, K), S = await so(env, K.th), co = new Set((await all(env, "SELECT DISTINCT u FROM phep WHERE th=? AND st NOT IN ('huy','tc')", K.th)).map(r => r.u)), L = P.filter(p => p.g === 'ai' && p.app && !co.has(p.u) && (S[p.u] || {}).n !== 0).map(p => p.app);
      if (L.length) await notify(env, { kind: 'lich', title: cuoi ? 'Lần nhắc cuối: đăng ký phép tháng ' + (+K.th.slice(5)) : 'Đăng ký phép tháng ' + (+K.th.slice(5)), body: 'Bạn chưa đăng ký phép. Khoá lúc 08:00 ngày ' + dm(K.dk) + '. Bấm để chọn ngày.', staff: L, admin: false, force: true, url: '/#phep', lap: 'phep:' + K.th });
    };
    await moc('n12', K.d0, 12, 14, () => nhac()); await moc('n15', K.d0, 15, 17, () => nhac()); await moc('n18', K.d0, 18, 20, () => nhac()); await moc('n22', K.d1, 22, 24, () => nhac(22, true));
    const dem = async () => Object.fromEntries((await all(env, 'SELECT st,COUNT(*) n FROM phep WHERE th=? GROUP BY st', K.th)).map(r => [r.st, r.n]));
    if (n < K.khoa) {
      const c = await dem(), cho = c.cho || 0;
      // có đơn mới chờ duyệt: gom 1 tin, cách nhau ít nhất 30 phút
      if (cho && h >= 7 * 60 && h < 23 * 60) { const m = await one(env, "SELECT MAX(at) a FROM phep WHERE th=? AND st='cho'", K.th); if (m.a > (D.k.moiAt || 0) && n - (D.k.moi || 0) > 30 * 60e3) { D.k.moi = n; D.k.moiAt = m.a; await kvSet(env, 'phep_nhac', D); await baoQl(env, cho + ' đơn phép chờ duyệt', 'Bấm để xem và duyệt.'); } }
      const con = async () => { const x = [cho && cho + ' đơn chưa duyệt', c.duyet && c.duyet + ' đơn đã duyệt chưa gửi', c.xem && c.xem + ' đơn cần xem trên MWG', c.loi && c.loi + ' đơn lỗi'].filter(Boolean); if (x.length) await baoQl(env, 'Đăng ký phép còn việc trước 08:00 ngày ' + dm(K.dk), x.join(', ') + '.'); };
      await moc('c20', K.d1, 20, 22, con); await moc('c07', K.dk, 7, 8, con);
      if (h >= 8 * 60 && h < 22 * 60 && await coViec(env)) { const tr = await kvGet(env, 'phep_tram'), im = n - (tr ? tr.at : 0) > 30 * 60e3; if (im && n - (D.k.im || 0) > 3 * 3600e3) { if (!D.k.imTu) { D.k.imTu = n; await kvSet(env, 'phep_nhac', D); } else if (n - D.k.imTu > 25 * 60e3) { D.k.im = n; D.k.imTu = 0; await kvSet(env, 'phep_nhac', D); await baoQl(env, 'Máy tính chưa chạy đăng ký phép', 'Mở Chrome có tiện ích 58250, đăng nhập trang Công, bấm Cập nhật nếu tiện ích báo có bản mới.'); } } else if (!im && D.k.imTu) { D.k.imTu = 0; await kvSet(env, 'phep_nhac', D); } }
    } else await moc('khoa', K.dk, 8, 12, async () => { const c = await dem(), sot = (c.cho || 0) + (c.duyet || 0) + (c.loi || 0) + (c.xem || 0) + (c.chay || 0); await baoQl(env, 'Đã khoá đăng ký phép tháng ' + (+K.th.slice(5)), (c.xong || 0) + ' đơn đã lên MWG' + (sot ? ', còn ' + sot + ' đơn chưa xong, xem trong app.' : '.')); });
  }
}
