// Theo dõi tin (4.82): mỗi tin gửi cho nhân viên ghi 1 dòng / người: gửi tới điện thoại chưa, điện thoại đã hiện chưa, đọc lúc nào.
// Quản lý xem ở Menu › Nhân viên › Theo dõi tin (public/theodoi.js). Bảng ntheo tách khỏi notifs vì nhiều thẻ tin bị xoá hoặc gộp.
//   đọc (xem)  = bấm vào tin trong app (trigger trên nstat) hoặc bấm vào thông báo trên điện thoại (sw.js báo về)
//   hiện (hien) = sw.js trên điện thoại báo về ngay lúc hiện thông báo, kèm mã r riêng của dòng đó
const now = () => Date.now(), DAY = 864e5;
const ma = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');

/** Ghi sổ trước khi đẩy. Trả { tên: mã r }. Lỗi thì trả {} để tin vẫn gửi được */
export async function soGhi(env, o, names) {   // o.im: tin chỉ nằm trong app, không reo → gui = 2
  const L = [...new Set(names)].filter(Boolean).map(n => ({ n, r: ma() })); if (!L.length) return {};
  try {
    await env.DB.prepare("INSERT INTO ntheo(nid,who,at,kind,title,body,r,gui) SELECT ?,json_extract(value,'$.n'),?,?,?,?,json_extract(value,'$.r'),? FROM json_each(?)")
      .bind(o.id || 0, now(), o.kind, o.title, String(o.body || '').slice(0, 600), o.im ? 2 : 0, JSON.stringify(L)).run();
    return Object.fromEntries(L.map(x => [x.n, x.r]));
  } catch (e) { console.error('ntheo', e && e.message); return {}; }
}
/** Nhiều người, mỗi người 1 tin riêng: L = [{id, n, kind, title, body}] → gắn mã r vào từng tin */
export async function soGhiNhieu(env, L) {
  const X = L.map(x => ({ ...x, body: String(x.body || '').slice(0, 600), r: ma() }));
  try {
    await env.DB.prepare("INSERT INTO ntheo(nid,who,at,kind,title,body,r,gui) SELECT json_extract(value,'$.id'),json_extract(value,'$.n'),?,json_extract(value,'$.kind'),json_extract(value,'$.title'),json_extract(value,'$.body'),json_extract(value,'$.r'),0 FROM json_each(?)").bind(now(), JSON.stringify(X)).run();
    L.forEach((x, i) => { x.r = X[i].r; });
  } catch (e) { console.error('ntheo', e && e.message); }
}
/** Nhắc lại 1 tin cũ: lấy mã của những người sắp được nhắc, đếm thêm 1 lần nhắc */
export async function soNhac(env, nid, names) {
  if (!nid || !names.length) return {};
  try {
    const j = JSON.stringify(names);
    await env.DB.prepare('UPDATE ntheo SET lan=lan+1, cuoi=? WHERE nid=? AND who IN (SELECT value FROM json_each(?))').bind(now(), nid, j).run();
    const R = (await env.DB.prepare('SELECT who,r FROM ntheo WHERE nid=? AND who IN (SELECT value FROM json_each(?))').bind(nid, j).all()).results || [];
    return Object.fromEntries(R.filter(x => x.r).map(x => [x.who, x.r]));
  } catch (e) { console.error('ntheo', e && e.message); return {}; }
}
/** kq = { mã r: true (có ít nhất 1 máy nhận) | false } */
export async function soGui(env, kq) {
  const k = Object.keys(kq), ok = k.filter(r => kq[r]), hong = k.filter(r => !kq[r]);
  try {
    if (ok.length) await env.DB.prepare('UPDATE ntheo SET gui=1 WHERE r IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ok)).run();
    if (hong.length) await env.DB.prepare('UPDATE ntheo SET gui=-1 WHERE gui IS NOT 1 AND r IN (SELECT value FROM json_each(?))').bind(JSON.stringify(hong)).run();
  } catch (e) { console.error('ntheo', e && e.message); }
}

const COT = 'nid,who,at,kind,title,body,gui,hien,xem,xong,lan,cuoi';
export function theoDoiRoutes({ session, body, kvGet, staffNames, fail }) {
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  return {
    /** Điện thoại báo về: {r, b:1 = bấm vào thông báo}. Không cần đăng nhập, mã r chỉ máy nhận tin mới có */
    'POST /api/ntheo/hien': async (env, req) => {
      const b = await body(req), r = String(b.r || ''); if (!/^[0-9a-f]{24}$/.test(r)) return { ok: true };
      const t = now(), x = await env.DB.prepare('UPDATE ntheo SET hien=COALESCE(hien,?1), xem=CASE WHEN ?2 THEN COALESCE(xem,?1) ELSE xem END WHERE r=?3 RETURNING nid,who').bind(t, b.b ? 1 : 0, r).first();
      if (x && b.b && x.nid) await env.DB.prepare('INSERT INTO nstat(nid,who,seen) SELECT ?1,?2,?3 WHERE EXISTS (SELECT 1 FROM notifs WHERE id=?1) ON CONFLICT(nid,who) DO UPDATE SET seen=COALESCE(nstat.seen,excluded.seen)').bind(x.nid, x.who, t).run();
      return { ok: true };
    },
    /** Cấp 2. Không có n: mọi người 7 ngày + tin 3 ngày gần nhất · ?n=tên: tin 30 ngày của 1 người */
    'GET /api/ntheo': async (env, req, url) => {
      await session(env, req, 2);
      const n = String(url.searchParams.get('n') || ''), ql = new Set(((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n))), names = (await staffNames(env)).filter(x => !ql.has(x));
      if (n) {
        if (!names.includes(n)) fail(404, 'Không thấy nhân viên này.');
        const [ds, may, lan] = await Promise.all([all(env, 'SELECT ' + COT + ' FROM ntheo WHERE who=? AND at>? ORDER BY at DESC, id DESC LIMIT 200', n, now() - 30 * DAY),
          env.DB.prepare('SELECT COUNT(*) n FROM devices d JOIN sessions s ON s.token=d.token WHERE s.name=?').bind(n).first(), env.DB.prepare('SELECT MAX(last) t FROM sessions WHERE name=?').bind(n).first()]);
        return { n, ds, may: (may && may.n) || 0, lan: (lan && lan.t) || 0 };
      }
      const pg = (await kvGet(env, 'pg_cfg')) || {};
      const [T, M, S, tin] = await Promise.all([
        all(env, 'SELECT who, COUNT(*) n, SUM(xem IS NOT NULL) x FROM ntheo WHERE at>? AND gui IS NOT 2 GROUP BY who', now() - 7 * DAY),
        all(env, 'SELECT s.name, COUNT(*) n FROM devices d JOIN sessions s ON s.token=d.token GROUP BY s.name'),
        all(env, "SELECT name, MAX(last) t FROM sessions WHERE role='staff' GROUP BY name"),
        all(env, 'SELECT ' + COT + ' FROM ntheo WHERE at>? ORDER BY at DESC, id DESC LIMIT 600', now() - 3 * DAY)
      ]);
      const o = (L, k, v) => Object.fromEntries(L.map(x => [x[k], x[v]])), m = o(M, 'name', 'n'), l = o(S, 'name', 't'), t = Object.fromEntries(T.map(x => [x.who, x]));
      return { nguoi: names.map(x => ({ n: x, pg: pg[x] ? 1 : 0, may: m[x] || 0, lan: l[x] || 0, t: (t[x] || {}).n || 0, x: (t[x] || {}).x || 0 })), tin };
    }
  };
}
