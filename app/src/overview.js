// Tổng quan ADMIN (3.10.0): gom số liệu mọi mảng trong 1 lần gọi cho trang Công việc của ADMIN.
// Mỗi phần lỗi riêng thì bỏ qua (trả null), không làm hỏng cả trang.
import { Ctx, nowInfo_ } from './gas/core.js';
import { vpRows_ } from './gas/staff.js';
import { toroiToday } from './toroi.js';

export function overviewRoutes(H) {
  const { session, kvGet, kvSet, fail, PC, PGS } = H;
  const safe = async fn => { try { return await fn(); } catch (e) { console.warn('overview', e && e.message); return null; } };
  const cnt = async (env, sql) => safe(async () => ((await env.DB.prepare(sql).first()) || {}).n || 0);
  return {
    'GET /api/overview': async (env, req) => {
      await session(env, req, 2);
      const t = nowInfo_(), m = t.date.slice(0, 7);
      const [pw, kn, gy, hreq, pc, pg, tr, vps, don, tien] = await Promise.all([
        cnt(env, 'SELECT COUNT(*) n FROM pwreq WHERE st=0'),
        cnt(env, "SELECT COUNT(*) n FROM vp_kn WHERE st='cho'"),
        cnt(env, 'SELECT COUNT(*) n FROM gopy WHERE st=0'),
        safe(async () => Object.keys((await kvGet(env, 'pg_hreq')) || {}).length),
        safe(async () => (await PC._today(env, t.date)).items.map(x => ({ k: x.k, label: x.label, n: x.n, dl: x.dl, done: !!x.done, late: !x.done && x.late }))),
        safe(() => PGS.overview(env)),
        safe(() => toroiToday(env)),
        safe(async () => (await vpRows_(new Ctx(env), { from: m + '-01', to: m + '-31' })).filter(v => v.date.slice(0, 7) === m && !v.deleted)),
        safe(async () => { const d = await kvGet(env, 'cvql_don'); return d && t.date === new Date(d.at + 7 * 36e5).toISOString().slice(0, 10) ? d.list.length : 0; }),
        // 4.12: tiền NV đang giữ (lần kiểm quỹ gần nhất trong hôm nay)
        safe(async () => { const q = await kvGet(env, 'cvql_tien'); if (!q || t.date !== new Date(q.at + 7 * 36e5).toISOString().slice(0, 10)) return { n: 0, total: 0, at: 0 };
          const hs = (q.holders || []).filter(h => +h.amt > 0); return { n: hs.length, total: hs.reduce((a, h) => a + (+h.amt || 0), 0), at: q.at }; })
      ]);
      const vp = vps ? vps.length : null, vpd = vps ? vps.filter(v => v.date === t.date).length : null;
      return { date: t.date, pw, kn, gy, hreq, pc, pg, tr, vp, vpd, don, tien };
    },
    /** 4.12: link GAS Kiểm kê + Phiếu mua hàng (không commit link /exec; ADMIN dán ở Quản lý › Hệ thống) */
    'GET /api/links': async (env, req) => { await session(env, req); return (await kvGet(env, 'gas_links')) || {}; },
    'POST /api/links': async (env, req) => {
      await session(env, req, 2);
      const b = await req.json().catch(() => ({})), o = {};
      for (const k of ['kk', 'pmh']) { const u = String(b[k] || '').trim(); if (u && !/^https:\/\/script\.google\.com\/[\w\/.-]+(\?[\w=&.-]*)?$/.test(u)) fail(400, 'Link phải là link GAS dạng https://script.google.com/…/exec'); if (u) o[k] = u; }
      await kvSet(env, 'gas_links', o); return o;
    }
  };
}
