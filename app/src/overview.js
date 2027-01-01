// Tổng quan ADMIN (3.10.0): gom số liệu mọi mảng trong 1 lần gọi cho trang Công việc của ADMIN.
// Mỗi phần lỗi riêng thì bỏ qua (trả null), không làm hỏng cả trang.
import { Ctx, nowInfo_ } from './gas/core.js';
import { vpRows_ } from './gas/staff.js';
import { toroiToday } from './toroi.js';

/** Ô menu được phép tắt (thêm ô mới thì thêm cả ở mnAnSheet trong public/app3.js). Truyền thông, Vệ sinh, Cuối ca, Cam kết luôn hiện vì có tính trễ. */
const MN_AN = { pg: ['q_pop', 'q_pmh', 'tr', 'rsd', 'q_kk', 'q_tg', 'q_qst', 'ca'] };
MN_AN.nv = MN_AN.pg.concat('q_bg', 'q_pbh', 'q_snv', 'q_vpp', 'q_jc', 'q_qt', 'q_nm');
export const anOf = o => ({ nv: ((o || {}).nv || []).filter(k => MN_AN.nv.includes(k)), pg: ((o || {}).pg || []).filter(k => MN_AN.pg.includes(k)) });
export function overviewRoutes(H) {
  const { session, kvGet, kvSet, fail, PGS, vtbDem } = H;
  const safe = async fn => { try { return await fn(); } catch (e) { console.warn('overview', e && e.message); return null; } };
  const cnt = async (env, sql) => safe(async () => ((await env.DB.prepare(sql).first()) || {}).n || 0);
  return {
    'GET /api/overview': async (env, req) => {
      await session(env, req, 2);
      const t = nowInfo_(), m = t.date.slice(0, 7);
      const [pw, kn, gy, hreq, pg, tr, vps, don, tien, vtb] = await Promise.all([
        cnt(env, 'SELECT COUNT(*) n FROM pwreq WHERE st=0'),
        cnt(env, "SELECT COUNT(*) n FROM vp_kn WHERE st='cho'"),
        cnt(env, 'SELECT COUNT(*) n FROM gopy WHERE st=0'),
        safe(async () => Object.keys((await kvGet(env, 'pg_hreq')) || {}).length),
        safe(() => PGS.overview(env)),
        safe(() => toroiToday(env)),
        safe(async () => (await vpRows_(new Ctx(env), { from: m + '-01', to: m + '-31' })).filter(v => v.date.slice(0, 7) === m && !v.deleted)),
        safe(async () => { const d = await kvGet(env, 'cvql_don'); return d && t.date === new Date(d.at + 7 * 36e5).toISOString().slice(0, 10) ? d.list.length : 0; }),
        // 4.12: tiền NV đang giữ (lần kiểm quỹ gần nhất trong hôm nay)
        safe(async () => { const q = await kvGet(env, 'cvql_tien'); if (!q || t.date !== new Date(q.at + 7 * 36e5).toISOString().slice(0, 10)) return { n: 0, total: 0, at: 0 };
          const hs = (q.holders || []).filter(h => +h.amt > 0); return { n: hs.length, total: hs.reduce((a, h) => a + (+h.amt || 0), 0), at: q.at }; }),
        safe(() => vtbDem(env))   // 4.59: yêu cầu gửi DM quá 1 ngày chưa ai trả lời
      ]);
      const vp = vps ? vps.length : null, vpd = vps ? vps.filter(v => v.date === t.date).length : null;
      return { date: t.date, pw, kn, gy, hreq, pg, tr, vp, vpd, don, tien, vtb };
    },
    /** 4.12: link GAS Kiểm kê + Hợp đồng mua bán (hd, 4.58) (không commit link /exec; ADMIN dán ở Menu › Cài đặt) */
    'GET /api/links': async (env, req) => { await session(env, req); const { pmh, ...o } = (await kvGet(env, 'gas_links')) || {}; return o; },   // pmh: trang cũ đã bỏ (4.122)
    'POST /api/links': async (env, req) => {
      await session(env, req, 2);
      const b = await req.json().catch(() => ({})), o = {};
      const cu = (await kvGet(env, 'gas_links')) || {};
      for (const k of ['kk', 'hd']) { if (!(k in b)) { if (cu[k]) o[k] = cu[k]; continue; } const u = String(b[k] || '').trim(); if (u && !/^https:\/\/script\.google\.com\/[\w\/.-]+(\?[\w=&.-]*)?$/.test(u)) fail(400, 'Link phải là link GAS dạng https://script.google.com/…/exec'); if (u) o[k] = u; }
      await kvSet(env, 'gas_links', o); return o;
    },
    /** 4.73: tắt bớt ô menu của NV / PG. kv mn_an = {nv: [khoá ô đang tắt], pg: [...]}; máy đọc qua /api/me › an. Chỉ ẩn ô, không khoá quyền. */
    'GET /api/menuan': async (env, req) => { await session(env, req, 2); return anOf(await kvGet(env, 'mn_an')); },
    'POST /api/menuan': async (env, req) => {
      await session(env, req, 2);
      const b = await req.json().catch(() => ({})), v = b.v, k = String(b.k || ''), o = anOf(await kvGet(env, 'mn_an'));
      if (!MN_AN[v] || MN_AN[v].indexOf(k) < 0) fail(400, 'Mục này luôn hiện, không tắt được.');
      o[v] = o[v].filter(x => x !== k).concat(b.on ? [] : [k]);
      await kvSet(env, 'mn_an', o); return o;
    },
    /** 4.47: đếm lượt bấm từng ô menu của từng người. kv mn:<tên> = {n: tổng lượt, s: điểm giảm một nửa sau 14 ngày, t}. Trả điểm để xếp hàng "Hay dùng". */
    'POST /api/menu': async (env, req) => {
      const u = await session(env, req), b = await req.json().catch(() => ({})), a = b.a && typeof b.a === 'object' ? b.a : {};
      const hit = Object.keys(a).filter(k => /^[a-z0-9_]{2,10}$/.test(k) && +a[k] > 0).slice(0, 40), key = 'mn:' + u.name;
      const tu = Date.parse('2027-01-01T00:00:00+07:00');   // chỉ đếm từ 01/01/2027; bản ghi trước ngày này coi như trống
      if (Date.now() < tu) return { s: {} };
      let x = await kvGet(env, key); if (!x || x.t < tu) x = { n: {}, s: {}, t: Date.now() };
      if (!hit.length) return { s: x.s };
      const g = Math.pow(0.5, (Date.now() - x.t) / (14 * 864e5));
      Object.keys(x.s).forEach(k => { x.s[k] = +(x.s[k] * g).toFixed(3); if (x.s[k] < 0.05) delete x.s[k]; });
      hit.forEach(k => { const c = Math.min(200, Math.floor(+a[k])); x.n[k] = (x.n[k] || 0) + c; x.s[k] = (x.s[k] || 0) + c; });
      x.t = Date.now();
      if (Object.keys(x.n).length <= 80) await kvSet(env, key, x);
      return { s: x.s };
    }
  };
}
