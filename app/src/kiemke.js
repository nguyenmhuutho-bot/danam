// Kiểm kê (22/12, app 4.28.0): thay hẳn GAS "Kiểm kê 1896". Chia nhóm hàng cho NV theo kỳ, theo dõi hạn chót, NV xác nhận hoàn tất.
// Bảng D1 (migration 0015): kk_ky (kỳ), kk_chia (nhóm của kỳ + NV + giờ xong), kk_nhom (danh mục ngành/nhóm, mã theo ERP).
// Quản lý = cấp 2 (ADMIN + Trưởng ca). NV chỉ xem + hoàn tất nhóm của chính tài khoản mình, không tự huỷ.
import { nowInfo_ } from './gas/core.js';
import { rosterRange } from './roster.js';

const MAX_NHOM = 1500;
const DON = 10;      // xác nhận từ 10 nhóm trong 10 phút → báo QL
const SO_SOAT = 5;   // số nhóm bốc ngẫu nhiên để QL kiểm lại mỗi kỳ (kỳ nhỏ: 1/5 số nhóm)
const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const vn = ms => new Date(ms + 7 * 3600e3).toISOString();
const gio = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7);
const gioY = ms => gio(ms) + '/' + vn(ms).slice(0, 4);
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
const isMa = m => /^[\w.-]{1,15}$/.test(m);
const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;

export function kkRoutes(H) {
  const { session, body, kvGet, notify, staffNames, fail } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  /** D1 giới hạn số lệnh 1 lần: chia lô 50 */
  const batch = async (env, st) => { for (let i = 0; i < st.length; i += 50) await env.DB.batch(st.slice(i, i + 50)); };
  const me = s => s.role === 'admin' ? '' : s.name;
  const byOf = s => s.role === 'admin' ? 'ADMIN' : s.name;

  async function kyOf(env, id, open) {
    const k = await one(env, 'SELECT * FROM kk_ky WHERE id=?', String(id || ''));
    if (!k) fail(404, 'Kỳ kiểm kê không còn.');
    if (open && k.dong) fail(400, 'Kỳ này đã đóng.');
    return k;
  }
  function hanOf(d, t) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
    if (!isDay(d) || !m || +m[1] > 23 || +m[2] > 59) fail(400, 'Hạn chót chưa đúng.');
    return Date.parse(d + 'T' + m[1].padStart(2, '0') + ':' + m[2] + ':00+07:00');
  }
  const rowsOf = (env, id) => all(env, 'SELECT ma,stt,nganh,ten,nv,xong,xn,ls,soat FROM kk_chia WHERE ky=? ORDER BY stt', id);
  const view = k => ({ id: k.id, ngay: k.ngay, han: k.han, ghi: k.ghi || '', by: k.by_ || '', tao: k.tao, dong: !!k.dong });
  const log = (c, s) => (c.ls ? c.ls + '\n' : '') + gioY(now()) + ' ' + s;
  /** Tiến độ từng NV của 1 kỳ: [{n, t, x}] (t = số nhóm, x = đã xong) */
  function doi(rows) {
    const o = {}; rows.forEach(c => { if (!c.nv) return; const x = o[c.nv] = o[c.nv] || { n: c.nv, t: 0, x: 0 }; x.t++; if (c.xong) x.x++; });
    return Object.values(o).sort((a, b) => a.x / a.t - b.x / b.t || a.n.localeCompare(b.n, 'vi'));
  }
  /** Bốc nhóm kiểm lại (gọi khi có người hoàn tất, QL chỉ thấy khi nhóm đó đã xong, NV không thấy). Ưu tiên người chưa có nhóm nào được bốc. */
  function bocSoat(R) {
    const da = R.filter(c => c.soat), can = Math.min(SO_SOAT, Math.ceil(R.length / 5)) - da.length, dem = {}, out = [];
    da.forEach(c => dem[c.nv] = (dem[c.nv] || 0) + 1);
    const ung = R.filter(c => !c.soat && c.nv).map(c => ({ c, r: Math.random() })).sort((a, b) => a.r - b.r).map(x => x.c);
    while (out.length < can && ung.length) {
      const i = ung.reduce((m, c, j) => (dem[c.nv] || 0) < (dem[ung[m].nv] || 0) ? j : m, 0), c = ung.splice(i, 1)[0];
      dem[c.nv] = (dem[c.nv] || 0) + 1; out.push(c);
    }
    return out;
  }
  const touch = (env, id) => env.DB.prepare('UPDATE kk_ky SET sua=? WHERE id=?').bind(now(), id);

  /** Nhóm lấy từ danh mục: [ma] → [{ma, ten, nganh}], giữ thứ tự danh mục */
  async function pick(env, mas) {
    const want = new Set([].concat(mas || []).map(x => clean(x, 15)));
    const cat = (await catalog(env)).filter(x => want.has(x.ma));
    if (!cat.length) fail(400, 'Chưa chọn nhóm hàng nào.');
    return cat;
  }
  const catalog = env => all(env, "SELECT ma,ten,nganh,erp,dung FROM kk_nhom ORDER BY (nganh=''),nganh,rowid");

  /** Số liệu nhỏ cho trang Hôm nay. NV: nhóm còn lại của mình · QL: tiến độ cả kỳ. Không có kỳ mở → null. */
  async function mini(env, s) {
    const n = me(s), ql = s.level >= 2;
    const ks = await all(env, 'SELECT id,ngay,han FROM kk_ky WHERE dong=0 ORDER BY han');
    const out = [];
    for (const k of ks) {
      const r = await one(env, "SELECT COUNT(*) t, SUM(xong>0) x, SUM(nv='') ch, SUM(nv=?) mt, SUM(nv=? AND xong>0) mx, SUM(soat='1' AND xong>0) sl FROM kk_chia WHERE ky=?", n || '-', n || '-', k.id);
      if (!r || !r.t || (!ql && !r.mt)) continue;
      out.push(Object.assign({ id: k.id, ngay: k.ngay, han: k.han, mt: r.mt || 0, mx: r.mx || 0 }, ql ? { t: r.t, x: r.x || 0, ch: r.ch || 0, sl: r.sl || 0 } : {}));
    }
    return out.length ? out : null;
  }
  /** Kỳ quá hạn còn nhóm chưa xong → mục "Việc sai" của trang Hôm nay */
  async function qua(env) {
    return all(env, "SELECT c.nv, COUNT(*) n FROM kk_ky k JOIN kk_chia c ON c.ky=k.id WHERE k.dong=0 AND k.han<? AND c.xong=0 GROUP BY c.nv ORDER BY n DESC", now());
  }
  async function sendNhac(env, k, who, title) {
    const L = (await all(env, "SELECT nv, COUNT(*) n, SUM(xong=0) c FROM kk_chia WHERE ky=? AND nv!='' GROUP BY nv", k.id)).filter(x => x.c && (!who || who.indexOf(x.nv) >= 0));
    for (const x of L) await notify(env, { kind: 'kk', title: title(x), body: 'Hạn chót ' + gio(k.han) + '. Kiểm xong nhóm nào thì vào app xác nhận nhóm đó.', url: '/#kk', admin: false, staff: [x.nv], force: true });
    return L.map(x => x.nv);
  }

  /* ---------- cron 5 phút: báo người được chia · nhắc trước hạn 2 giờ · quá hạn báo QL ---------- */
  async function cron(env) {
    const ks = await all(env, 'SELECT * FROM kk_ky WHERE dong=0'); if (!ks.length) return;
    const t = nowInfo_(), day = t.min >= 7 * 60 && t.min < 22 * 60 + 30;
    for (const k of ks) {
      const left = k.han - now();
      let moi = [];
      if (day && k.sua && now() - k.sua > 3 * 60000) {   // chờ QL chia xong (3 phút không sửa) rồi mới báo, mỗi người 1 tin
        const L = await all(env, "SELECT nv, COUNT(*) n, SUM(bao!=nv) m FROM kk_chia WHERE ky=? AND nv!='' AND xong=0 GROUP BY nv HAVING m>0", k.id);
        await env.DB.batch([env.DB.prepare("UPDATE kk_chia SET bao=nv WHERE ky=? AND bao!=nv").bind(k.id), env.DB.prepare('UPDATE kk_ky SET sua=0 WHERE id=? AND sua=?').bind(k.id, k.sua)]);
        for (const x of L) await notify(env, { kind: 'kk', title: 'Kiểm kê: bạn có ' + x.n + ' nhóm hàng', body: (x.m < x.n ? 'Thêm ' + x.m + ' nhóm mới. ' : '') + 'Hạn chót ' + gio(k.han) + '. Mở app xem danh sách.', url: '/#kk', admin: false, staff: [x.nv], force: true });
        moi = L.map(x => x.nv);
      }
      if (day && left > 0 && left <= 2 * 3600e3 && k.nhac !== k.han) {
        await env.DB.prepare('UPDATE kk_ky SET nhac=han WHERE id=?').bind(k.id).run();
        const who = (await all(env, "SELECT DISTINCT nv FROM kk_chia WHERE ky=? AND nv!='' AND xong=0", k.id)).map(x => x.nv).filter(n => moi.indexOf(n) < 0);
        if (who.length) await sendNhac(env, k, who, x => 'Kiểm kê sắp tới hạn: còn ' + x.c + '/' + x.n + ' nhóm');
      }
      if (day && left <= 0 && k.tre !== k.han) {
        await env.DB.prepare('UPDATE kk_ky SET tre=han WHERE id=?').bind(k.id).run();
        const r = await all(env, 'SELECT nv, COUNT(*) n FROM kk_chia WHERE ky=? AND xong=0 GROUP BY nv ORDER BY n DESC', k.id), n = r.reduce((a, x) => a + x.n, 0);
        if (n) {
          await sendNhac(env, k, null, x => 'Kiểm kê quá hạn: còn ' + x.c + '/' + x.n + ' nhóm');
          await toQL(env, { title: 'Kiểm kê quá hạn: còn ' + n + ' nhóm', body: r.map(x => (x.nv ? short(x.nv) : 'Chưa chia') + ' ' + x.n).join(', '), url: '/#kk' });
        }
      }
    }
  }
  async function toQL(env, o) {
    const tc = (await all(env, 'SELECT name FROM acct WHERE role>=2')).map(x => x.name).concat(((await kvGet(env, 'tk_ql')) || []).map(x => x.n));
    const have = await staffNames(env), to = tc.filter((x, i, a) => a.indexOf(x) === i && have.indexOf(x) >= 0);
    await notify(env, Object.assign({ kind: 'kk', admin: true, staff: to, force: true }, o));
  }

  return {
    _cron: cron, _mini: mini, _qua: qua,

    'GET /api/kk': async (env, req) => {
      const s = await session(env, req), n = me(s), ql = s.level >= 2, out = { now: now(), me: n, ql, ky: [], cu: [] };
      for (const k of await all(env, 'SELECT * FROM kk_ky WHERE dong=0 ORDER BY han')) {
        const r = await rowsOf(env, k.id), mine = n ? r.filter(c => c.nv === n) : [];
        if (!ql && !mine.length) continue;
        out.ky.push(Object.assign(view(k), { t: r.length, x: r.filter(c => c.xong).length, doi: doi(r), chia: ql ? r : mine.map(c => ({ ma: c.ma, nganh: c.nganh, ten: c.ten, nv: c.nv, xong: c.xong })) }));
      }
      const old = "SELECT k.id,k.ngay,k.han,k.ghi, COUNT(*) t, SUM(c.xong>0) x, SUM(c.xong>k.han) tre FROM kk_ky k JOIN kk_chia c ON c.ky=k.id WHERE k.dong=1 ";
      if (ql) out.cu = await all(env, old + 'GROUP BY k.id ORDER BY k.han DESC LIMIT 40');
      else if (n) out.cu = await all(env, old + 'AND c.nv=? GROUP BY k.id ORDER BY k.han DESC LIMIT 8', n);
      return out;
    },
    /** 1 kỳ đầy đủ (xem lịch sử) */
    'GET /api/kk/ky': async (env, req, url) => {
      await session(env, req, 2);
      const k = await kyOf(env, url.searchParams.get('id')), r = await rowsOf(env, k.id);
      return Object.assign(view(k), { t: r.length, x: r.filter(c => c.xong).length, doi: doi(r), chia: r });
    },
    /** NV để chia: [{n, pg, off}] · off = theo lịch thì nghỉ suốt từ hôm nay tới hạn chót */
    'GET /api/kk/nv': async (env, req, url) => {
      await session(env, req, 2);
      const k = await kyOf(env, url.searchParams.get('ky')), names = await staffNames(env), pg = (await kvGet(env, 'pg_cfg')) || {};
      const t = nowInfo_().date, to = vn(k.han).slice(0, 10), from = k.ngay > t ? k.ngay : t;
      const R = from <= to ? await rosterRange(env, from, to).catch(() => ({})) : {}, ds = Object.keys(R);
      return names.map(n => { const c = ds.map(d => R[d][n]).filter(Boolean); return { n, pg: !!pg[n], off: c.length > 0 && c.every(x => x.c !== 'W') }; });
    },

    /** NV xác nhận hoàn tất nhóm của mình (ok = đã tick cam kết) */
    'POST /api/kk/done': async (env, req) => {
      const s = await session(env, req), b = await body(req), n = me(s);
      if (!n) fail(400, 'Tài khoản ADMIN không có nhóm kiểm kê.');
      if (b.ok !== true) fail(400, 'Phải xác nhận chịu trách nhiệm trước khi hoàn tất.');
      const k = await kyOf(env, b.ky, true), want = new Set([].concat(b.ma || []).map(String));
      const R = await rowsOf(env, k.id), mine = R.filter(c => want.has(c.ma) && c.nv === n);
      if (!mine.length) fail(400, 'Nhóm này không còn được chia cho bạn, tải lại trang.');
      const at = now(), tre = at > k.han, xn = n + ' xác nhận đã kiểm kỹ, đúng trạng thái, đúng thực tế và chịu trách nhiệm · ' + gioY(at) + (tre ? ' · TRỄ HẠN' : '');
      const todo = mine.filter(c => !c.xong);
      await batch(env, todo.map(c => env.DB.prepare('UPDATE kk_chia SET xong=?,xn=? WHERE ky=? AND ma=? AND nv=? AND xong=0').bind(at, xn, k.id, c.ma, n))
        .concat(todo.length ? bocSoat(R).map(c => env.DB.prepare("UPDATE kk_chia SET soat='1' WHERE ky=? AND ma=? AND soat=''").bind(k.id, c.ma)) : []));
      // xác nhận dồn: đếm trong 10 phút để chia nhỏ lần bấm vẫn thấy, chỉ báo lúc vừa chạm mốc
      const gan = R.filter(c => c.nv === n && c.xong > at - 10 * 60000).length, don = gan + todo.length;
      if (gan < DON && don >= DON) await toQL(env, { title: short(n) + ' xác nhận ' + don + ' nhóm cùng lúc', body: 'Kiểm kê kỳ ' + k.ngay.slice(8) + '/' + k.ngay.slice(5, 7) + '. Nên kiểm lại vài nhóm trước khi đóng kỳ.', url: '/#kk' });
      const r = await one(env, "SELECT COUNT(*) t, SUM(xong=0) c, SUM(soat='1') sl FROM kk_chia WHERE ky=?", k.id);
      if (todo.length && r && !r.c) await toQL(env, { title: 'Kiểm kê đã xong cả ' + r.t + ' nhóm', body: 'Kỳ ' + k.ngay.slice(8) + '/' + k.ngay.slice(5, 7) + ', người xác nhận cuối: ' + short(n) + (r.sl ? '. Còn ' + r.sl + ' nhóm app chọn để kiểm lại.' : '. Vào app đóng kỳ.'), url: '/#kk' });
      return { n: todo.length, tre, at };
    },

    /* ---------- quản lý ---------- */
    'POST /api/kk/tao': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req);
      if (!isDay(b.ngay)) fail(400, 'Chưa chọn ngày kiểm kê.');
      const han = hanOf(b.hanNgay, b.hanGio);
      if (han <= now()) fail(400, 'Hạn chót đã qua, chọn lại.');
      const L = await pick(env, b.nhom), id = 'K' + now().toString(36).toUpperCase();
      // ghi nhóm trước, kỳ sau: lỗi giữa chừng thì không có kỳ dở dang hiện ra
      await batch(env, L.map((x, i) => env.DB.prepare('INSERT INTO kk_chia(ky,ma,stt,nganh,ten) VALUES(?,?,?,?,?)').bind(id, x.ma, i + 1, x.nganh, x.ten)));
      await env.DB.prepare('INSERT INTO kk_ky(id,ngay,han,ghi,tao,by_) VALUES(?,?,?,?,?,?)').bind(id, b.ngay, han, clean(b.ghi, 300), now(), byOf(s)).run();
      return { id, n: L.length };
    },
    /** Giao tay: map {mã: tên NV | ''} */
    'POST /api/kk/chia': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), map = b.map || {}, k = await kyOf(env, b.ky, true), names = await staffNames(env);
      const st = [];
      for (const c of await rowsOf(env, k.id)) {
        if (!Object.prototype.hasOwnProperty.call(map, c.ma)) continue;
        const nv = clean(map[c.ma], 60); if (nv === c.nv) continue;
        if (nv && names.indexOf(nv) < 0) fail(400, 'Không có nhân viên "' + nv + '".');
        if (c.xong) fail(400, '"' + c.ten + '" đã hoàn tất, mở lại trước khi đổi người.');
        st.push(env.DB.prepare("UPDATE kk_chia SET nv=?,bao='',ls=? WHERE ky=? AND ma=? AND xong=0").bind(nv, log(c, byOf(s) + ' giao: ' + (nv || '(bỏ chia)')), k.id, c.ma));
      }
      if (st.length) await batch(env, st.concat(touch(env, k.id)));
      return { n: st.length };
    },
    /** Tự chia đều theo khối liền nhau. reset = chia lại cả nhóm đã chia (trừ nhóm đã xong). */
    'POST /api/kk/auto': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), k = await kyOf(env, b.ky, true), have = await staffNames(env);
      const names = [].concat(b.names || []).map(x => clean(x, 60)).filter((x, i, a) => have.indexOf(x) >= 0 && a.indexOf(x) === i);
      if (!names.length) fail(400, 'Chọn ít nhất 1 nhân viên.');
      const R = await rowsOf(env, k.id), free = R.filter(c => !c.xong && (b.reset || !c.nv));
      if (!free.length) fail(400, 'Không còn nhóm nào để chia.');
      const plan = chiaDeu(R, free, names), st = [];
      free.forEach(c => { const nv = plan[c.ma]; if (nv !== c.nv) st.push(env.DB.prepare("UPDATE kk_chia SET nv=?,bao='',ls=? WHERE ky=? AND ma=? AND xong=0").bind(nv, log(c, byOf(s) + ' tự chia: ' + nv), k.id, c.ma)); });
      if (st.length) await batch(env, st.concat(touch(env, k.id)));
      return { n: free.length };
    },
    /** Chuyển hết nhóm CHƯA XONG của 1 người cho người khác {ky, tu, den:[tên]}, chia sao cho người nhận gần bằng nhau */
    'POST /api/kk/chuyen': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), k = await kyOf(env, b.ky, true), have = await staffNames(env), tu = String(b.tu || '');
      const den = [].concat(b.den || []).map(x => clean(x, 60)).filter((x, i, a) => x !== tu && have.indexOf(x) >= 0 && a.indexOf(x) === i);
      if (!den.length) fail(400, 'Chọn ít nhất 1 người nhận.');
      const R = await rowsOf(env, k.id), free = tu ? R.filter(c => !c.xong && c.nv === tu) : [];
      if (!free.length) fail(400, (tu ? short(tu) : 'Người này') + ' không còn nhóm nào chưa xong.');
      const plan = chiaDeu(R, free, den);
      await batch(env, free.map(c => env.DB.prepare("UPDATE kk_chia SET nv=?,bao='',ls=? WHERE ky=? AND ma=? AND nv=? AND xong=0").bind(plan[c.ma], log(c, byOf(s) + ' chuyển từ ' + tu + ' sang ' + plan[c.ma]), k.id, c.ma, tu)).concat(touch(env, k.id)));
      return { n: free.length };
    },
    /** QL kiểm lại nhóm được bốc, thấy đúng (thấy sai thì dùng /mo) */
    'POST /api/kk/soat': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), k = await kyOf(env, b.ky, true), c = (await rowsOf(env, k.id)).find(x => x.ma === String(b.ma));
      if (!c || c.soat !== '1' || !c.xong) fail(400, 'Nhóm này không chờ kiểm lại.');
      if (c.nv === me(s)) fail(400, 'Nhóm của chính bạn, nhờ quản lý khác kiểm lại.');
      await env.DB.prepare("UPDATE kk_chia SET soat=?,ls=? WHERE ky=? AND ma=? AND soat='1'").bind('ok|' + byOf(s) + '|' + now(), log(c, byOf(s) + ' kiểm lại: đúng'), k.id, c.ma).run();
      return { ok: true };
    },
    /** Mở lại nhóm đã hoàn tất, NV phải kiểm và xác nhận lại */
    'POST /api/kk/mo': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), k = await kyOf(env, b.ky, true), c = (await rowsOf(env, k.id)).find(x => x.ma === String(b.ma));
      if (!c || !c.xong) fail(400, 'Nhóm này chưa hoàn tất.');
      await env.DB.prepare("UPDATE kk_chia SET xong=0,xn='',soat=CASE WHEN soat!='' THEN '1' ELSE '' END,ls=? WHERE ky=? AND ma=?").bind(log(c, byOf(s) + ' mở lại (trước đó: ' + c.xn + ')'), k.id, c.ma).run();
      if (c.nv) await notify(env, { kind: 'kk', title: 'Kiểm lại nhóm ' + c.ten, body: 'Quản lý đã mở lại nhóm này. Kiểm lại rồi xác nhận trong app, hạn ' + gio(k.han) + '.', url: '/#kk', admin: false, staff: [c.nv], force: true });
      return { ok: true };
    },
    /** Sửa kỳ: {hanNgay, hanGio, ghi, dong, xoa, them:[mã], bo:[mã]} */
    'POST /api/kk/ky': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), k = await kyOf(env, b.ky), D = env.DB;
      if (b.xoa) { await D.batch([D.prepare('DELETE FROM kk_ky WHERE id=?').bind(k.id), D.prepare('DELETE FROM kk_chia WHERE ky=?').bind(k.id)]); return { xoa: true }; }
      const st = [];
      if (b.hanNgay) st.push(D.prepare('UPDATE kk_ky SET han=? WHERE id=?').bind(hanOf(b.hanNgay, b.hanGio), k.id));
      if ('ghi' in b) st.push(D.prepare('UPDATE kk_ky SET ghi=? WHERE id=?').bind(clean(b.ghi, 300), k.id));
      if ('dong' in b) st.push(D.prepare('UPDATE kk_ky SET dong=? WHERE id=?').bind(b.dong ? 1 : 0, k.id));
      if (b.them || b.bo) {
        if (k.dong) fail(400, 'Kỳ này đã đóng.');
        const R = await rowsOf(env, k.id), bo = new Set([].concat(b.bo || []).map(String));
        const del = R.filter(c => bo.has(c.ma)); if (del.some(c => c.xong)) fail(400, 'Nhóm đã hoàn tất thì không bỏ được, mở lại trước.');
        const add = b.them && b.them.length ? (await pick(env, b.them)).filter(x => !R.some(c => c.ma === x.ma)) : [];
        if (del.length && del.length === R.length && !add.length) fail(400, 'Kỳ phải còn ít nhất 1 nhóm. Muốn bỏ hết thì xoá kỳ.');
        let stt = R.reduce((m, c) => Math.max(m, c.stt || 0), 0);
        del.forEach(c => st.push(D.prepare('DELETE FROM kk_chia WHERE ky=? AND ma=? AND xong=0').bind(k.id, c.ma)));
        add.forEach(x => st.push(D.prepare('INSERT OR IGNORE INTO kk_chia(ky,ma,stt,nganh,ten,ls) VALUES(?,?,?,?,?,?)').bind(k.id, x.ma, ++stt, x.nganh, x.ten, gioY(now()) + ' ' + byOf(s) + ' thêm nhóm')));
      }
      await batch(env, st);
      return { ok: true };
    },
    /** Nhắc người chưa xong (nv = 1 người, bỏ trống = tất cả) */
    'POST /api/kk/nhac': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), k = await kyOf(env, b.ky, true), tre = now() > k.han;
      const L = await sendNhac(env, k, b.nv ? [String(b.nv)] : null, x => (tre ? 'Kiểm kê quá hạn: còn ' : 'Nhắc kiểm kê: còn ') + x.c + '/' + x.n + ' nhóm');
      if (!L.length) fail(400, 'Không còn ai chưa xong.');
      return { n: L.length };
    },

    /* ---------- danh mục ngành / nhóm hàng ---------- */
    'GET /api/kk/dm': async (env, req) => { await session(env, req, 2); return catalog(env); },
    /** {nhap:[{ma,ten,nganh?,erp?}]} thêm nhóm mới từ ERP (nhóm đã có: chỉ cập nhật tên) · {sua:{ma,ten,nganh,dung}} · {them:{…}} · {dung:{ma:0|1}} · {xoa:ma} */
    'POST /api/kk/dm': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), D = env.DB, cat = await catalog(env), co = new Map(cat.map(x => [x.ma, x]));
      const one1 = x => { const o = { ma: clean(x.ma, 15), ten: clean(x.ten), nganh: clean(x.nganh, 40), erp: clean(x.erp, 80) }; if (!isMa(o.ma)) fail(400, 'Mã nhóm chưa đúng' + (o.ma ? ': ' + o.ma : '') + '.'); if (!o.ten) fail(400, 'Chưa có tên nhóm ' + o.ma + '.'); return o; };
      if (Array.isArray(b.nhap)) {
        if (!b.nhap.length || b.nhap.length > MAX_NHOM) fail(400, 'Danh mục trống hoặc quá dài.');
        const st = [], thay = new Set(); let moi = 0, doiTen = 0, off = 0;
        b.nhap.map(one1).forEach(x => {
          if (thay.has(x.ma)) return; thay.add(x.ma);
          const c = co.get(x.ma);
          if (!c && /\boff\b/i.test(x.ten)) { off++; return; }   // nhóm ERP đã ngưng (anh dặn bỏ)
          if (!c) { moi++; st.push(D.prepare('INSERT INTO kk_nhom(ma,ten,nganh,erp,dung) VALUES(?,?,?,?,0)').bind(x.ma, x.ten, x.nganh, x.erp)); }
          else if (c.ten !== x.ten) { doiTen++; st.push(D.prepare('UPDATE kk_nhom SET ten=? WHERE ma=?').bind(x.ten, x.ma)); }
        });
        await batch(env, st);
        return { moi, doiTen, off, thieu: cat.filter(x => x.dung && !thay.has(x.ma)).map(x => x.ma + ' - ' + x.ten) };
      }
      if (b.them) { const x = one1(b.them); if (co.has(x.ma)) fail(400, 'Mã ' + x.ma + ' đã có: ' + co.get(x.ma).ten + '.'); await D.prepare('INSERT INTO kk_nhom(ma,ten,nganh,erp,dung) VALUES(?,?,?,?,1)').bind(x.ma, x.ten, x.nganh, x.erp).run(); return { ok: true }; }
      if (b.sua) { const x = one1(b.sua); if (!co.has(x.ma)) fail(404, 'Không thấy nhóm.'); await D.prepare('UPDATE kk_nhom SET ten=?,nganh=?,dung=? WHERE ma=?').bind(x.ten, x.nganh, b.sua.dung ? 1 : 0, x.ma).run(); return { ok: true }; }
      if (b.xoa) { await D.prepare('DELETE FROM kk_nhom WHERE ma=?').bind(String(b.xoa)).run(); return { ok: true }; }
      fail(400, 'Thiếu nội dung.');
    }
  };
}

/** R = mọi nhóm của kỳ, free = nhóm cần chia (theo stt) → {mã: tên}. Tính cả nhóm đang giữ để ai cũng gần bằng nhau. */
export function chiaDeu(R, free, names) {
  const cnt = {}, fr = new Set(free); names.forEach(n => cnt[n] = 0);
  R.forEach(c => { if (!fr.has(c) && c.nv in cnt) cnt[c.nv]++; });
  // phát từng suất cho người đang ít nhất → rồi đổi thành khối liền nhau (cùng ngành đi cùng 1 người)
  const want = {}; names.forEach(n => want[n] = 0);
  for (let i = 0; i < free.length; i++) { const n = names.reduce((a, x) => cnt[x] + want[x] < cnt[a] + want[a] ? x : a); want[n]++; }
  const out = {}; let p = 0;
  free.forEach(c => { while (want[names[p]] <= 0) p++; out[c.ma] = names[p]; want[names[p]]--; });
  return out;
}
