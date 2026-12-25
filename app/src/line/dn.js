// Bot LINE · màn "Đã triển khai" trong app (4.81.0): đã đăng thông báo nào, ai nắm, ai chưa. Giao diện public/danam.js. Số tính bằng status() của tb.js nên luôn khớp thẻ bot.
import { status, tbRow } from './tb.js';
import { nowInfo_ } from '../gas/core.js';
import { short } from './core.js';
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];

/** Thông báo của 1 tháng (theo ngày đăng) → {ds: [{…, s: {khoá người: [o đúng hạn | l trễ | n không nắm | p còn hạn, giờ bấm]}}], ng: {khoá: {t tên, p hình, nv}}} */
export async function thang(env, now, ym) {
  const L = (await all(env, "SELECT t.*, c.name nhom, c.test FROM line_tb t LEFT JOIN line_chat c ON c.id=t.chat WHERE t.day>=? AND t.day<=? AND t.del='' ORDER BY t.id DESC", ym + '-01', ym + '-31')).map(tbRow); if (!L.length) return { ds: [], ng: {} };
  const U = {}; (await all(env, 'SELECT uid,name,staff,pic FROM line_user')).forEach(u => { U[u.uid] = u; });
  const SS = await status({ env, now, who: u => (U[u] && (U[u].staff || U[u].name)) || '' }, L), ng = {}, khoa = uid => { const u = U[uid] || {}, k = u.staff || uid; if (!ng[k]) ng[k] = { t: u.staff || u.name || 'Chưa rõ tên', p: /^https:\/\//.test(u.pic || '') ? u.pic : '', nv: u.staff ? 1 : 0 }; return k; };
  return { ng, ds: L.map((t, i) => {
    const S = SS[i], s = {}, dat = (uid, v) => { const k = khoa(uid); if (!s[k] || 'olpn'.indexOf(v[0]) < 'olpn'.indexOf(s[k][0])) s[k] = v; }, gio = a => a.hm + (a.day !== t.day ? ' ' + a.day.slice(8) + '/' + a.day.slice(5, 7) : '');
    S.ok.forEach(a => dat(a.uid, ['o', gio(a)])); S.late.forEach(a => dat(a.uid, ['l', gio(a)])); S.no.forEach(u => dat(u, [S.past ? 'n' : 'p', '']));
    return { id: t.id, n: t.n, day: t.day, hm: t.hm, by: t.by, text: t.text, due: t.due, nhom: t.nhom || 'Nhóm', thu: t.test ? 1 : 0, rieng: t.kind === 'tag' ? 1 : 0, past: S.past ? 1 : 0, s };
  }) };
}
/** Hồ sơ nhân viên: tháng này nắm mấy thông báo */
export async function cuaNv(env, now, nv, ym) {
  const M = await thang(env, now, ym), o = { o: 0, l: 0, n: 0, p: 0 }; M.ds.forEach(t => { const x = t.s[nv]; if (x) o[x[0]]++; }); return o;
}
export const dnRoutes = ({ session, body, fail, notify, staffNames, once, cfgOf }) => {
  const lay = async (env, id) => { const t = (await all(env, "SELECT t.*, c.name nhom, c.test FROM line_tb t LEFT JOIN line_chat c ON c.id=t.chat WHERE t.id=? AND t.del=''", +id || 0))[0]; if (!t) fail(404, 'Thông báo này đã gỡ.'); return t; };
  return {
    'GET /api/line/tb': async (env, req, url) => {
      await session(env, req, 2); const now = nowInfo_(), q = url.searchParams, cfg = await cfgOf(env); let m = /^\d{4}-\d{2}$/.test(q.get('m') || '') ? q.get('m') : now.date.slice(0, 7);
      if (+q.get('id')) { const t = await env.DB.prepare('SELECT day FROM line_tb WHERE id=?').bind(+q.get('id')).first(); if (t) m = t.day.slice(0, 7); }
      const d = await env.DB.prepare("SELECT MIN(day) d FROM line_tb WHERE day>=''").first();
      return Object.assign({ m, nay: now.date, hm: now.hm, dau: ((d && d.d) || now.date).slice(0, 7), tu: now.date < cfg.tu ? cfg.tu : '' }, await thang(env, now, m));
    },
    /** Nhắc riêng các bạn chưa nắm bằng thông báo app */
    'POST /api/line/tbnhac': async (env, req) => {
      await session(env, req, 2); const b = await body(req), now = nowInfo_(), t = await lay(env, b.id), cfg = await cfgOf(env);
      if (t.test && now.date < cfg.tu) fail(400, 'Đây là thông báo thử nên không gửi nhắc cho nhân viên.');
      const x = (await thang(env, now, t.day.slice(0, 7))).ds.find(y => y.id === t.id), co = await staffNames(env), chua = Object.keys(x.s).filter(k => 'np'.indexOf(x.s[k][0]) >= 0), ten = chua.filter(k => co.indexOf(k) >= 0);
      if (!chua.length) fail(400, 'Mọi người đã nắm hết rồi.'); if (!ten.length) fail(400, 'Các bạn chưa nắm chưa ghép tên trong app nên không nhắc được.');
      if (await once(env, 'tbnhac:' + t.id, 300)) fail(400, 'Vừa nhắc rồi, chờ 5 phút nữa.');
      const r = await notify(env, { kind: 'bot', title: 'Bạn chưa bấm Đã nắm', body: short(t.text.replace(/\s+/g, ' '), 140) + '\nMở nhóm ' + (t.nhom || 'LINE') + ', đọc rồi bấm nút Đã nắm.', url: '/#tb', staff: ten, admin: false, force: true, feed: false });
      return { gui: ten.length, may: (r && r.sent) || 0, bo: chua.length - ten.length };
    },
    'POST /api/line/tbgo': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), now = nowInfo_(), t = await lay(env, b.id);
      await env.DB.prepare("UPDATE line_tb SET del=? WHERE id=? AND del=''").bind(now.hm + ' ' + now.date + ' · ' + s.name, t.id).run(); return { ok: true };
    }
  };
};
