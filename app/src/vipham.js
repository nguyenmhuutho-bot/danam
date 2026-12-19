// ⚠️ Vi phạm của tôi (20/12): NV xem vi phạm của mình theo tháng (bảng rows sheet ViPham), khiếu nại với QL; ADMIN duyệt.
import { Ctx, nowInfo_ } from './gas/core.js';
import { vpRows_ } from './gas/staff.js';

const now = () => Date.now();
const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);

export function vpRoutes(H) {
  const { session, body, notify, fail, kvGet } = H;
  const G0 = env => new Ctx(env);
  async function types(G) {
    const bc = (await G.jsonProp('BOT_CFG', {})) || {};
    const t = Array.isArray(bc.types) && bc.types.length ? bc.types : [{ id: 'loi', label: 'Lỗi', icon: '❌' }, { id: 'nhac', label: 'Nhắc nhở', icon: '⚠️' }];
    return t.map(x => ({ id: x.id, label: x.label, icon: x.icon }));
  }
  async function kns(env, where, args) {
    return (await env.DB.prepare('SELECT * FROM vp_kn WHERE ' + where + ' ORDER BY id DESC LIMIT 300').bind(...args).all()).results || [];
  }
  return {
    /** NV: vi phạm của tôi trong tháng (m=yyyy-MM). ADMIN: mọi người + khiếu nại chờ duyệt */
    'GET /api/vp': async (env, req, url) => {
      const s = await session(env, req), G = G0(env);
      let m = url.searchParams.get('m') || ''; if (!/^\d{4}-\d{2}$/.test(m)) m = nowInfo_().date.slice(0, 7);
      const admin = s.level >= 2, me = s.role === 'admin' ? '' : s.name;
      const all = (await vpRows_(G)).filter(v => v.date.slice(0, 7) === m && (admin || v.staff === me));
      const kn = admin ? await kns(env, "st='cho' OR at>?", [now() - 40 * 864e5]) : await kns(env, 'name=?', [me]);
      const byV = {}; kn.forEach(k => { if (!byV[k.vid] || byV[k.vid].id < k.id) byV[k.vid] = k; });
      const rows = all.sort((a, b) => b.id - a.id).map(v => ({ id: v.id, date: v.date, time: v.time, type: v.type, label: v.label, staff: v.staff, content: v.content, by: v.by, files: v.files, deleted: v.deleted, kn: byV[v.id] || null }));
      const pending = admin ? kn.filter(k => k.st === 'cho') : [];
      // gắn nội dung vi phạm cho khiếu nại chờ (có thể ở tháng khác)
      if (pending.length) { const vs = await vpRows_(G), by = {}; vs.forEach(v => { by[v.id] = v; }); pending.forEach(k => { const v = by[k.vid]; k.v = v ? { date: v.date, label: v.label, content: v.content, staff: v.staff } : null; }); }
      return { m, admin, me, types: await types(G), rows, pending };
    },
    /** NV khiếu nại 1 vi phạm của mình */
    'POST /api/vp/kn': async (env, req) => {
      const s = await session(env, req), b = await body(req), G = G0(env);
      if (s.role === 'admin') fail(400, 'ADMIN không cần khiếu nại.');
      const reason = clip(b.reason, 1000); if (reason.length < 5) fail(400, 'Ghi rõ lý do khiếu nại (ít nhất 5 ký tự).');
      const v = (await vpRows_(G)).filter(x => x.id === Number(b.vid))[0];
      if (!v || v.staff !== s.name) fail(404, 'Không thấy vi phạm này của bạn.');
      if (v.deleted) fail(400, 'Vi phạm này đã được huỷ.');
      const old = await env.DB.prepare("SELECT id FROM vp_kn WHERE vid=? AND st='cho'").bind(v.id).first();
      if (old) fail(400, 'Bạn đã khiếu nại, đang chờ quản lý duyệt.');
      const img = clip(b.img, 200) || null;
      await env.DB.prepare('INSERT INTO vp_kn(vid,row_id,name,reason,img,at) VALUES(?,?,?,?,?,?)').bind(v.id, v._row, s.name, reason, img, now()).run();
      await notify(env, { kind: 'vp', title: '📮 ' + s.name + ' khiếu nại vi phạm #' + v.id, body: (v.label ? v.label + ': ' : '') + clip(v.content, 120) + '\nLý do: ' + reason, admin: true, staff: [], url: '/#vp' });
      return { ok: true };
    },
    'POST /api/vp/kn/cancel': async (env, req) => {
      const s = await session(env, req), b = await body(req);
      await env.DB.prepare("DELETE FROM vp_kn WHERE id=? AND name=? AND st='cho'").bind(Number(b.id), s.name).run();
      return { ok: true };
    },
    /** ADMIN: chấp nhận (huỷ vi phạm) / từ chối, kèm trả lời */
    'POST /api/vp/kn/ok': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), G = G0(env), ok = !!b.ok, reply = clip(b.reply, 1000);
      const k = await env.DB.prepare("SELECT * FROM vp_kn WHERE id=? AND st='cho'").bind(Number(b.id)).first();
      if (!k) fail(404, 'Khiếu nại này đã được xử lý.');
      if (!ok && !reply) fail(400, 'Từ chối thì ghi lý do để nhân viên biết.');
      if (ok) {
        const r = await env.DB.prepare('SELECT c FROM rows WHERE id=?').bind(k.row_id).first();
        if (r) { const c = JSON.parse(r.c); c[11] = 'Huỷ do khiếu nại ' + nowInfo_().date + (reply ? ': ' + reply : ''); await G.update(k.row_id, c); }
      }
      await env.DB.prepare('UPDATE vp_kn SET st=?, reply=?, reply_at=? WHERE id=?').bind(ok ? 'ok' : 'no', reply || null, now(), k.id).run();
      await notify(env, { kind: 'vp', title: ok ? '✅ Khiếu nại được chấp nhận' : '❌ Khiếu nại chưa được chấp nhận', body: 'Vi phạm #' + k.vid + (ok ? ' đã được huỷ.' : '.') + (reply ? '\nQuản lý: ' + reply : ''), staff: [k.name], admin: false, force: true, url: '/#vp' });
      return { ok: true };
    },
    /** Link trang Báo cáo bán hàng PG (ADMIN đặt; chỉ PG + ADMIN đọc) */
    'GET /api/pgsales': async (env, req) => {
      const s = await session(env, req), cfg = (await kvGet(env, 'pg_cfg')) || {};
      if (s.level < 2 && !cfg[s.name]) fail(403, 'Chỉ PG dùng mục này.');
      return { url: (await kvGet(env, 'pg_sales_url')) || '' };
    },
    'POST /api/pgsales': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), u = clip(b.url, 400);
      if (u && !/^https:\/\/script\.google\.com\//.test(u)) fail(400, 'Link phải là https://script.google.com/…');
      await H.kvSet(env, 'pg_sales_url', u);
      return { ok: true };
    }
  };
}
