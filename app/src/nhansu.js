// Nhân sự (4.97.0): thêm, cho nghỉ, khôi phục, sửa nhân viên và PG. Chỉ cấp 2. Giao diện public/nhansu.js (window.NSU).
// Mọi dữ liệu trong app ghi theo TÊN tài khoản nên không đổi tên, không xoá hẳn: cho nghỉ = bỏ tên khỏi STAFF (phiên đăng nhập tự hết),
// cấu hình của bạn đó cất ở kv nv_nghi [{n, ma, ht, ngay, at, by, pg, to, cung, media, line}] để khôi phục và để lịch cũ, hồ sơ cũ vẫn xem được.
import { defaultPw, noAccent, nowInfo_, addDays_ } from './gas/core.js';
import { maMap } from './dash.js';
import { trDo, trChuyen, trNghi, trLai, trThem } from './toroi.js';

const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 60);
const khoa = s => noAccent(s).replace(/[^a-z0-9]/g, '');
const goc = n => String(n).replace(/\s*\([^)]*\)\s*$/, '').trim();
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const gioY = () => { const v = new Date(now() + 7 * 36e5).toISOString(); return v.slice(11, 16) + ' ' + dm(v) + '/' + v.slice(0, 4); };
const js = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch { return d; } };
const hoa = s => s.charAt(0).toUpperCase() + s.slice(1);

/** Tên tài khoản cho nhân viên mới. co = mọi tên đã dùng (kể cả đã nghỉ, tài khoản quản lý, tên ngắn của người khác trên lịch MWG), mas = mã của người khác.
 *  Trùng tên gốc thì thêm "(3 số cuối mã)"; đuôi còn đụng người khác thì lấy dài thêm. */
export function tenMoi(ten, ma, co, mas) {
  const trung = co.some(x => khoa(goc(x)) === khoa(ten)), duoi = co.map(x => (/\((\d{2,})\)\s*$/.exec(x) || [])[1]).filter(Boolean);
  let k = trung ? 3 : 0; duoi.forEach(d => { if (ma.endsWith(d)) k = Math.max(k, d.length + 1); });
  if (!k) return ten;
  while (k < ma.length && ((mas || []).some(m => m !== ma && m.endsWith(ma.slice(-k))) || co.some(x => khoa(x) === khoa(ten + ma.slice(-k))))) k++;
  return ten + ' (' + ma.slice(-k) + ')';
}

export function nhanSuRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, ADMIN_NAME, ADMIN_SHOW, PC } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const KV = async (env, ks) => { const o = {}; (await all(env, 'SELECT k,v FROM kv WHERE k IN (' + ks.map(() => '?').join(',') + ')', ...ks)).forEach(r => { o[r.k] = js(r.v, null); }); return o; };
  const staffDs = async env => { const a = js(((await env.DB.prepare("SELECT v FROM props WHERE k='STAFF'").first()) || {}).v, null); if (!Array.isArray(a) || !a.length) fail(500, 'Không đọc được danh sách nhân viên, thử lại.'); return a.map(String); };
  const ghiStaff = (env, a) => env.DB.prepare("INSERT INTO props(k,v) VALUES('STAFF',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(JSON.stringify(a));
  const ghiKv = (env, k, v) => env.DB.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, JSON.stringify(v));
  const mwg = env => all(env, 'SELECT user, MAX(name) name, MAX(full) ht, MAX(day) day FROM llv_mwg WHERE day>=? GROUP BY user', addDays_(nowInfo_().date, -60));
  const maOf = async env => { const m = await maMap(env, staffNames, kvGet), o = {}; Object.keys(m).forEach(k => { o[m[k]] = k; }); return o; };
  const lam = async env => { await kvSet(env, 'lich_v', now()); try { await PC._leads(env, true); } catch (e) { console.warn('pclead', e && e.message); } };
  const gioPg = b => ({ brand: clean(b.brand, 30), hS: clean(b.hS, 40), hC: clean(b.hC, 40), hG: clean(b.hG, 40) });
  const maDung = (nghi, mm, ql, ma, tru) => { const n = Object.keys(mm).find(x => x !== tru && mm[x] === ma) || (ql.find(x => String(x.ma) === ma) || {}).n; if (n) return n + ' đang dùng mã ' + ma + '.'; const g = nghi.find(x => x.ma === ma && x.n !== tru); return g ? 'Mã ' + ma + ' là của ' + g.n + ', đã nghỉ từ ' + dm(g.ngay) + '. Vào mục Đã nghỉ bấm Khôi phục.' : ''; };

  /** Người đang làm (không phải tài khoản quản lý) + các cấu hình cần đụng tới */
  async function nguoi(env, n) {
    const S = await staffDs(env), K = await KV(env, ['pg_cfg', 'pg_hreq', 'ma_nv', 'cca_cfg', 'xc_cfg', 'media', 'chat_duty', 'qst_cfg', 'nv_nghi', 'tk_ql', 'cvql_tien']);
    if ((K.tk_ql || []).some(x => x.n === n)) fail(400, 'Đây là tài khoản quản lý, không sửa ở đây.');
    if (S.indexOf(n) < 0) fail(404, 'Không thấy ' + (n || 'nhân viên này') + ' trong danh sách đang làm.');
    return { S, K, pg: (K.pg_cfg || {})[n] || null };
  }
  /** Việc còn dở của 1 người: ds = chuyển được cho bạn khác, luu = chỉ báo để quản lý tự xử lý */
  async function conDo(env, n, K) {
    const nay = nowInfo_().date, r = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM cn_don WHERE nv=?1 AND st IN ('mo','bill')) cn, (SELECT COALESCE(SUM(no),0) FROM cn_don WHERE nv=?1 AND st='mo' AND het=0) cnt," +
      "(SELECT COUNT(*) FROM kk_chia c JOIN kk_ky k ON k.id=c.ky WHERE k.dong=0 AND c.nv=?1 AND c.xong=0) kk, (SELECT COUNT(*) FROM tg_sp c JOIN tg_dot k ON k.id=c.dot WHERE k.dong=0 AND c.nv=?1 AND c.xong=0) tg, (SELECT COUNT(*) FROM snv WHERE nv=?1 AND st='mo') snv, (SELECT COUNT(*) FROM nm WHERE nv=?1 AND (st='thay' OR kq IN ('Đang tư vấn','Hẹn ngày chốt'))) nm," +
      "(SELECT COUNT(*) FROM qst_gd WHERE nv=?1 AND st IN ('cho','duyet','chi','ung','hd','no','nop')) qst, (SELECT COALESCE(SUM(tien),0) FROM qst_gd WHERE nv=?1 AND st IN ('ung','hd','no')) qstt," +
      "(SELECT COUNT(*) FROM chat_conv WHERE assignee=?1 AND wait_since>0) chat").bind(n).first();
    const tr = await trDo(env, n), ds = [], luu = [], q = K.cvql_tien, tien = q && new Date(q.at + 7 * 36e5).toISOString().slice(0, 10) === nay ? (q.holders || []).filter(h => h.app === n).reduce((a, h) => a + (+h.amt || 0), 0) : 0;
    if (r.cn) ds.push({ k: 'cn', t: 'Công nợ', n: r.cn, u: 'đơn', tien: r.cnt });
    if (r.kk) ds.push({ k: 'kk', t: 'Kiểm kê', n: r.kk, u: 'nhóm chưa xong' });
    if (r.tg) ds.push({ k: 'tg', t: 'Thay giá', n: r.tg, u: 'phần chưa xong' });
    if (r.snv) ds.push({ k: 'snv', t: 'Sổ nhắc việc', n: r.snv, u: 'việc' });
    if (r.nm) ds.push({ k: 'nm', t: 'Nhà mới', n: r.nm, u: 'nhà chưa chốt' });
    if (tr.n) ds.push({ k: 'tr', t: 'Tờ rơi', n: tr.n, u: 'việc', s: [tr.tuyen && tr.tuyen + ' tuyến', tr.diem && tr.diem + ' điểm phát', tr.rs && tr.rs + ' roadshow', tr.goi && tr.goi + ' khách chưa gọi'].filter(Boolean).join(', ') });
    if (tien) luu.push({ k: 'tien', t: 'Đang giữ tiền của siêu thị', tien, s: 'Thu lại trước khi bạn nghỉ' });
    if (r.qst) luu.push({ k: 'qst', t: 'Quỹ ST còn ' + r.qst + ' khoản chưa xong', tien: r.qstt, s: 'Xử lý ở Quỹ ST' });
    return { ds, luu, chat: r.chat };
  }

  return {
    'GET /api/nv': async (env, req) => {
      const s = await session(env, req, 2), S = await staffNames(env), K = await KV(env, ['pg_cfg', 'cca_cfg', 'nv_nghi', 'tk_ql', 'qst_cfg', 'master_pw']);
      const [mm, M, A] = await Promise.all([maOf(env), mwg(env), all(env, 'SELECT name,pw,role FROM acct')]), ql = K.tk_ql || [], to = ((K.cca_cfg || {}).nguoi) || {}, ht = {}, ac = {};
      M.forEach(r => { ht[r.user] = r.ht || r.name; }); A.forEach(a => { ac[a.name] = a; });
      return { me: s.role === 'admin' ? '' : s.name, master: !!K.master_pw, ds: S.map(n => {
        const q = ql.find(x => x.n === n), ma = q ? String(q.ma) : mm[n] || '', p = (K.pg_cfg || {})[n];
        return { n, ma, ht: ht[ma] || '', ql: q || (ac[n] || {}).role >= 2 ? 1 : 0, khoa: q ? 1 : 0, pg: p ? { brand: p.brand || '', hS: p.hS || '', hC: p.hC || '', hG: p.hG || '' } : null, to: (to.kho || []).indexOf(n) >= 0 ? 'kho' : (to.tn || []).indexOf(n) >= 0 ? 'tn' : '', rieng: ac[n] && ac[n].pw ? 1 : 0, def: defaultPw(n), tq: (K.qst_cfg || {}).tq === n ? 1 : 0 };
      }), nghi: (K.nv_nghi || []).map(x => ({ n: x.n, ma: x.ma || '', ht: x.ht || '', pg: x.pg ? { brand: x.pg.brand || '' } : null, ngay: x.ngay, by: x.by })) };
    },
    /** Gõ mã NV → họ tên trên lịch MWG, tên tài khoản sẽ tạo, hoặc báo mã đã có người dùng */
    'GET /api/nv/tra': async (env, req, url) => {
      await session(env, req, 2); const ma = String(url.searchParams.get('ma') || '').replace(/\D/g, ''); if (!/^\d{4,10}$/.test(ma)) return { ht: '' };
      const K = await KV(env, ['nv_nghi', 'tk_ql']), [mm, M] = await Promise.all([maOf(env), mwg(env)]), r = M.find(x => String(x.user) === ma);
      return { ht: r ? r.ht || r.name : '', loi: maDung(K.nv_nghi || [], mm, K.tk_ql || [], ma) };
    },
    /** {loai:'nv', ht, ma, to:'kho'|'tn'} · {loai:'pg', ten, brand, hS, hC, hG} */
    'POST /api/nv/them': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), S = await staffDs(env), K = await KV(env, ['pg_cfg', 'ma_nv', 'cca_cfg', 'nv_nghi', 'tk_ql']), nghi = K.nv_nghi || [], ql = K.tk_ql || [], pg = b.loai === 'pg', M = await mwg(env);
      const co = S.concat(ql.map(x => x.n), nghi.map(x => x.n), [ADMIN_NAME, ADMIN_SHOW]), Q = []; let n, ma = '';
      if (pg) {
        const t = clean(b.ten, 24), g = gioPg(b); if (!/\p{L}/u.test(t) || /[|"'\\<>()\d]/.test(t)) fail(400, 'Nhập tên PG, chỉ gồm chữ.');
        if (!g.brand) fail(400, 'Nhập hãng của PG.');
        const ten = hoa(t), trung = co.some(x => khoa(goc(x)) === khoa(ten)) || M.some(r => khoa(r.name) === khoa(ten)); n = trung ? ten + ' (' + g.brand.replace(/[|"'\\<>()]/g, '') + ')' : ten;
        if (co.some(x => khoa(x) === khoa(n))) { const cu = nghi.find(x => khoa(x.n) === khoa(n)); fail(400, cu ? cu.n + ' đang ở mục Đã nghỉ. Bấm Khôi phục ở đó nếu là cùng một người, không thì ghi tên khác đi.' : 'Đã có PG tên ' + n + '. Ghi thêm chữ lót, ví dụ "Thu Hà".'); }
        Q.push(ghiKv(env, 'pg_cfg', Object.assign({}, K.pg_cfg, { [n]: g })));
      } else {
        ma = String(b.ma || '').replace(/\D/g, ''); if (!/^\d{4,10}$/.test(ma)) fail(400, 'Nhập đúng mã nhân viên.');
        const mm = await maOf(env), l = maDung(nghi, mm, ql, ma); if (l) fail(400, l);
        const r = M.find(x => String(x.user) === ma), ht = clean(b.ht, 60) || (r && r.ht) || ''; if (!/\p{L}/u.test(ht) || /[|"'\\<>\d]/.test(ht)) fail(400, 'Nhập họ tên nhân viên.');
        if (b.to !== 'kho' && b.to !== 'tn') fail(400, 'Chọn Nam hoặc Nữ để xếp ca và chia việc Cuối ca.');
        const ngan = clean(r && r.name, 20).replace(/\s*\(.*$/, '') || hoa(ht.split(' ').pop());
        n = tenMoi(ngan, ma, co.concat(M.filter(x => String(x.user) !== ma).map(x => String(x.name || '').replace(/\s*\(.*$/, '')).filter(Boolean)), M.map(x => String(x.user)).concat(Object.values(mm)));
        const mv = Object.assign({}, K.ma_nv, { [ma]: n }), c = Object.assign({}, K.cca_cfg), ng = Object.assign({ kho: [], tn: [] }, c.nguoi); ng[b.to] = ng[b.to].concat(n); c.nguoi = ng;
        Q.push(ghiKv(env, 'ma_nv', mv), ghiKv(env, 'cca_cfg', c));
      }
      await env.DB.batch([ghiStaff(env, S.concat(n)), env.DB.prepare('UPDATE acct SET pw=NULL, role=0 WHERE name=?').bind(n)].concat(Q));
      if (!pg) await trThem(env, n).catch(e => console.warn('nv tr', e && e.message));
      await lam(env); console.log('nhan su', s.name, 'them', n);
      return { n, dn: pg ? n : ma, pw: defaultPw(n), pg };
    },
    /** {n, ma, to} cho nhân viên · {n, brand, hS, hC, hG} cho PG */
    'POST /api/nv/sua': async (env, req) => {
      await session(env, req, 2); const b = await body(req), n = String(b.n || ''), { K, pg } = await nguoi(env, n), Q = [];
      if (pg) { const g = gioPg(b); if (!g.brand) fail(400, 'Nhập hãng của PG.'); Q.push(ghiKv(env, 'pg_cfg', Object.assign({}, K.pg_cfg, { [n]: Object.assign({}, pg, g) }))); }
      else {
        const ma = String(b.ma || '').replace(/\D/g, ''), mm = await maOf(env); if (!/^\d{4,10}$/.test(ma)) fail(400, 'Nhập đúng mã nhân viên.');
        if (ma !== mm[n]) { const l = maDung(K.nv_nghi || [], mm, K.tk_ql || [], ma, n); if (l) fail(400, l); const mv = Object.assign({}, K.ma_nv); Object.keys(mv).forEach(k => { if (mv[k] === n) delete mv[k]; }); mv[ma] = n; Q.push(ghiKv(env, 'ma_nv', mv)); }
        if (b.to === 'kho' || b.to === 'tn') { const c = Object.assign({}, K.cca_cfg), ng = Object.assign({ kho: [], tn: [] }, c.nguoi), kia = b.to === 'kho' ? 'tn' : 'kho'; if (ng[b.to].indexOf(n) < 0 || ng[kia].indexOf(n) >= 0) { ng[kia] = ng[kia].filter(x => x !== n); ng[b.to] = ng[b.to].filter(x => x !== n).concat(n); c.nguoi = ng; Q.push(ghiKv(env, 'cca_cfg', c)); } }
      }
      if (Q.length) { await env.DB.batch(Q); await lam(env); }
      return { ok: true, doi: Q.length };
    },
    /** Trước khi cho nghỉ: còn dở gì, chuyển được cho ai */
    'GET /api/nv/do': async (env, req, url) => {
      await session(env, req, 2); const n = String(url.searchParams.get('n') || ''), { S, K } = await nguoi(env, n), D = await conDo(env, n, K);
      return Object.assign(D, { n, chan: (K.qst_cfg || {}).tq === n ? n + ' đang là thủ quỹ. Vào Quỹ ST › Cài đặt chọn thủ quỹ khác trước.' : '', nhan: S.filter(x => x !== n && !(K.pg_cfg || {})[x]) });
    },
    /** {n, den: {cn, kk, snv, tr}} */
    'POST /api/nv/nghi': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), n = String(b.n || ''), { S, K, pg } = await nguoi(env, n), by = s.role === 'admin' ? 'ADMIN' : s.name, D = env.DB, t = nowInfo_();
      if (s.role !== 'admin' && s.name === n) fail(400, 'Không tự cho mình nghỉ được.');
      if ((K.qst_cfg || {}).tq === n) fail(400, n + ' đang là thủ quỹ. Vào Quỹ ST › Cài đặt chọn thủ quỹ khác trước.');
      const C = await conDo(env, n, K), den = b.den || {}, nhan = {}, hop = x => S.indexOf(x) >= 0 && x !== n && !(K.pg_cfg || {})[x], thieu = C.ds.find(x => !hop(den[x.k])); if (thieu) fail(400, 'Chọn người nhận ' + thieu.t + '.');
      const mm = await maOf(env), ls = (cot, tu, x) => cot + "=CASE WHEN COALESCE(" + cot + ",'')='' THEN '' ELSE " + cot + "||char(10) END||?", cau = x => gioY() + ' ' + by + ' chuyển từ ' + n + ' (đã nghỉ) sang ' + x, Q = [];
      // 1. chuyển việc dở
      for (const x of C.ds) {
        const d = den[x.k]; (nhan[d] = nhan[d] || []).push(x.k === 'tr' ? x.s : x.n + ' ' + (x.k === 'cn' ? 'đơn công nợ' : x.k === 'kk' ? 'nhóm kiểm kê' : x.k === 'tg' ? 'phần thay giá' : x.k === 'nm' ? 'nhà mới chưa chốt' : 'việc trong Sổ nhắc việc'));
        if (x.k === 'cn') Q.push(D.prepare("UPDATE cn_don SET nv=?,nvt=?,gan=1," + ls('ls') + " WHERE nv=? AND st IN ('mo','bill')").bind(d, (mm[d] ? mm[d] + ' - ' : '') + d, cau(d), n));
        if (x.k === 'snv') Q.push(D.prepare("UPDATE snv SET nv=?,nhac=''," + ls('ls') + " WHERE nv=? AND st='mo'").bind(d, cau(d), n));
        if (x.k === 'nm') Q.push(D.prepare("UPDATE nm SET nv=?,up=up+1," + ls('ls') + " WHERE nv=? AND (st='thay' OR kq IN ('Đang tư vấn','Hẹn ngày chốt'))").bind(d, cau(d), n));
        if (x.k === 'nm') Q.push(D.prepare("UPDATE kv SET v=json_set(v,'$.d','') WHERE k='nm_tk'"));   // màn Nhà mới tự cộng lại
        if (x.k === 'kk') Q.push(D.prepare("UPDATE kk_chia SET nv=?,bao=?," + ls('ls') + " WHERE nv=? AND xong=0 AND ky IN (SELECT id FROM kk_ky WHERE dong=0)").bind(d, d, cau(d), n), D.prepare('UPDATE kk_ky SET sua=? WHERE dong=0').bind(now()));
        if (x.k === 'tg') Q.push(D.prepare('UPDATE tg_sp SET nv=? WHERE nv=? AND xong=0 AND dot IN (SELECT id FROM tg_dot WHERE dong=0)').bind(d, n));
        if (x.k === 'tr') await trChuyen(env, n, d);
      }
      // 2. cất cấu hình rồi bỏ khỏi danh sách
      const c = Object.assign({}, K.cca_cfg), ng = Object.assign({ kho: [], tn: [] }, c.nguoi), to = ng.kho.indexOf(n) >= 0 ? 'kho' : ng.tn.indexOf(n) >= 0 ? 'tn' : '', xc = K.xc_cfg || {}, cung = (xc.cung || []).indexOf(n) >= 0 ? 1 : 0, media = (K.media || []).indexOf(n) >= 0 ? 1 : 0, ma = mm[n] || '';
      const line = (await all(env, "SELECT m.chat, m.uid FROM line_mem m JOIN line_user u ON u.uid=m.uid WHERE u.staff=? AND m.ex=0", n)).map(x => [x.chat, x.uid]), M = ma ? await D.prepare('SELECT full FROM llv_mwg WHERE user=? ORDER BY day DESC LIMIT 1').bind(ma).first() : null;
      const o = { n, ma, ht: (M && M.full) || '', ngay: t.date, at: now(), by, pg, to, cung, media, line };
      Q.push(ghiStaff(env, S.filter(x => x !== n)), ghiKv(env, 'nv_nghi', [o].concat((K.nv_nghi || []).filter(x => x.n !== n))));
      if (pg) { const g = Object.assign({}, K.pg_cfg); delete g[n]; Q.push(ghiKv(env, 'pg_cfg', g)); }
      if ((K.pg_hreq || {})[n]) { const g = Object.assign({}, K.pg_hreq); delete g[n]; Q.push(ghiKv(env, 'pg_hreq', g)); }
      if (Object.values(K.ma_nv || {}).indexOf(n) >= 0) { const g = Object.assign({}, K.ma_nv); Object.keys(g).forEach(k => { if (g[k] === n) delete g[k]; }); Q.push(ghiKv(env, 'ma_nv', g)); }
      if (to) { ng.kho = ng.kho.filter(x => x !== n); ng.tn = ng.tn.filter(x => x !== n); c.nguoi = ng; Q.push(ghiKv(env, 'cca_cfg', c)); }
      if (cung) Q.push(ghiKv(env, 'xc_cfg', Object.assign({}, xc, { cung: xc.cung.filter(x => x !== n) })));
      if (media) Q.push(ghiKv(env, 'media', K.media.filter(x => x !== n)));
      if (K.chat_duty && K.chat_duty.n === n) Q.push(D.prepare("DELETE FROM kv WHERE k='chat_duty'"));
      Q.push(D.prepare("DELETE FROM devices WHERE token IN (SELECT token FROM sessions WHERE role='staff' AND name=?)").bind(n), D.prepare("DELETE FROM sessions WHERE role='staff' AND name=?").bind(n), D.prepare('DELETE FROM pwreq WHERE name=?').bind(n),
        D.prepare('DELETE FROM llv_busy WHERE name=? AND (day>=? OR day IS NULL)').bind(n, t.date), D.prepare('DELETE FROM b4_hold WHERE who=?').bind(n), D.prepare("UPDATE jc SET nv='' WHERE nv=? AND st IN ('','hen')").bind(n),
        D.prepare('UPDATE chat_conv SET assignee=NULL, nhan=NULL, giao=0 WHERE assignee=? AND wait_since>0').bind(n), D.prepare("UPDATE gn SET st='qua' WHERE name=? AND st=''").bind(n), D.prepare('UPDATE line_viec SET done=2, donet=? WHERE staff=? AND done=0').bind(t.date + ' ' + t.hm, n),
        D.prepare("UPDATE ck SET st='mien', ls=ls||char(10)||? WHERE nv=? AND st IN ('cho','ql','gui')").bind(gioY() + ' Đã nghỉ', n), D.prepare("UPDATE kem SET st='huy', ls=ls||char(10)||? WHERE nv=? AND st IN ('dang','cho')").bind(gioY() + ' Đã nghỉ', n), D.prepare("UPDATE kem SET kem='' WHERE kem=? AND st='dang'").bind(n));
      if (ma) Q.push(D.prepare("UPDATE phep SET st='huy',ly='Đã nghỉ',up=? WHERE u=? AND st IN ('cho','duyet')").bind(now(), ma));
      if (line.length) Q.push(D.prepare("UPDATE line_mem SET ex=1 WHERE uid IN (SELECT uid FROM line_user WHERE staff=?)").bind(n), D.prepare('UPDATE line_user SET perm=0 WHERE staff=?').bind(n));
      if (ma) (await all(env, "SELECT k,v FROM kv WHERE k>=? AND k<'xc:a'", 'xc:' + addDays_(t.date, -6))).forEach(r => { const v = js(r.v, null); if (v && v.g && v.g[ma]) { delete v.g[ma]; if (v.tay) delete v.tay[ma]; Q.push(ghiKv(env, r.k, v)); } });
      await D.batch(Q);
      await trNghi(env, n).catch(e => console.warn('nghi tr', e && e.message));
      await lam(env);
      for (const d of Object.keys(nhan)) await notify(env, { kind: 'msg', title: 'Bạn nhận việc của ' + goc(n), body: 'Gồm ' + nhan[d].join(', ') + '. Mở trang Hôm nay để xem.', url: '/', admin: false, staff: [d], force: true });
      return { ok: true, n };
    },
    'POST /api/nv/lai': async (env, req) => {
      await session(env, req, 2); const b = await body(req), n = String(b.n || ''), S = await staffDs(env), K = await KV(env, ['pg_cfg', 'ma_nv', 'cca_cfg', 'xc_cfg', 'media', 'nv_nghi', 'tk_ql']), o = (K.nv_nghi || []).find(x => x.n === n), D = env.DB, Q = [];
      if (!o) fail(404, 'Không thấy tên này ở mục Đã nghỉ.'); if (S.indexOf(n) >= 0) fail(400, n + ' đang có trong danh sách rồi.');
      const con = (K.nv_nghi || []).filter(x => x.n !== n);
      if (o.ma) { const l = maDung(con, await maOf(env), K.tk_ql || [], o.ma); if (l) fail(400, l); Q.push(ghiKv(env, 'ma_nv', Object.assign({}, K.ma_nv, { [o.ma]: n }))); }
      Q.push(ghiStaff(env, S.concat(n)), ghiKv(env, 'nv_nghi', con));
      if (o.pg) Q.push(ghiKv(env, 'pg_cfg', Object.assign({}, K.pg_cfg, { [n]: o.pg })));
      if (o.to) { const c = Object.assign({}, K.cca_cfg), ng = Object.assign({ kho: [], tn: [] }, c.nguoi); ng[o.to] = ng[o.to].filter(x => x !== n).concat(n); c.nguoi = ng; Q.push(ghiKv(env, 'cca_cfg', c)); }
      if (o.cung) Q.push(ghiKv(env, 'xc_cfg', Object.assign({}, K.xc_cfg, { cung: ((K.xc_cfg || {}).cung || []).filter(x => x !== n).concat(n) })));
      if (o.media) Q.push(ghiKv(env, 'media', (K.media || []).filter(x => x !== n).concat(n)));
      (o.line || []).slice(0, 12).forEach(x => Q.push(D.prepare('UPDATE line_mem SET ex=0 WHERE chat=? AND uid=?').bind(x[0], x[1])));
      await D.batch(Q); await trLai(env, n).catch(e => console.warn('lai tr', e && e.message)); await lam(env);
      return { ok: true, n, dn: o.pg ? n : o.ma, rieng: !!((await D.prepare('SELECT pw FROM acct WHERE name=?').bind(n).first()) || {}).pw, pw: defaultPw(n) };
    }
  };
}
