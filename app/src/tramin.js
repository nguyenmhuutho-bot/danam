// Trạm in (app 4.43.0): máy tính ở siêu thị đang nối máy in mở trang /tram và nhận lệnh in popup từ điện thoại, máy tính khác.
// Trạm giữ 1 mã bí mật trong máy (header X-Tram), ghép vào app bằng mã 6 số do cấp 2 nhập. Lệnh chỉ chứa danh sách + thiết lập, trạm tự dựng PDF bằng public/popup.js.
// Trạm hỏi kiểu chờ dài (25 giây/lần, xem lại mỗi 3 giây): ít lượt gọi mà lệnh tới trong ~3 giây, không dùng hẹn giờ của trình duyệt nên thu nhỏ cửa sổ vẫn chạy.
import { nowInfo_ } from './gas/core.js';

const MOI = 100e3, CHO_GHEP = 15 * 60e3, QUA_HAN = 10 * 60e3, GIU = 3 * 864e5, TO_DA = 40;
export const SO_TO = { a4: { a4: 1, a5: 2, a6: 4, a7: 8, a8: 16 }, a5: { a5: 1, a6: 2, a7: 4, a8: 8 } };   // số popup trên 1 tờ, trùng xep() của popup.js
const chu = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const tien = v => { v = Math.round(+v || 0); return v > 0 && v < 1e10 ? v : 0; };
const bam = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

/** Làm sạch lệnh in: chỉ nhận đúng khổ, dạng đang có. Sai thì trả chuỗi lỗi */
export function sachLenh(b) {
  const o = (b && b.o) || {}, ev = o.loai === 'ev', D = ev ? o.evDang : o.dang, K = SO_TO[o.giayIn], m = K && K[o.kho]; if (!m || !(ev ? ['gach', 'pt', 'soc'].includes(D) && ['a4', 'a5', 'a7'].includes(o.kho) : ['gach', 'pt', 'tc'].includes(D))) return 'Thiết lập in chưa đúng, mở lại màn In popup rồi thử lại.';
  const tc = D === 'tc', ds = (Array.isArray(b.ds) ? b.ds : []).slice(0, 300).map(p => ({ ten: chu(p && p.ten, 120), cu: tien(p && p.cu), moi: tien(p && p.moi), gc: chu(p && p.gc, 80), tr: tien(p && p.tr), th: tien(p && p.th), ky: Math.min(99, tien(p && p.ky)), n: Math.max(1, Math.min(99, Math.round(+(p && p.n)) || 1)) }))
    .filter(p => p.ten && p.moi && (tc ? p.ky && p.tr < p.moi : D === 'soc' || !p.cu || p.cu > p.moi));
  const n = ds.reduce((a, p) => a + p.n, 0), t = Math.ceil(n / m); if (!n) return 'Chưa có popup nào in được.'; if (t > TO_DA) return 'Mỗi lần tối đa ' + TO_DA + ' tờ, bớt số tờ nhé.';
  return { n, t, ten: ds[0].ten + (ds.length > 1 ? ' + ' + (ds.length - 1) + ' món' : ''), d: { o: { td: chu(o.td, 40), dang: ev ? 'gach' : D, kho: o.kho, giayIn: o.giayIn, dang2: o.dang2 === 'doc' ? 'doc' : 'ngang', gc: chu(o.gc, 80), tg: chu(o.tg, 40), ...(ev ? { loai: 'ev', evTd: chu(o.evTd, 40), evDang: D, kieu: o.kieu === 'tia' ? 'tia' : 'den' } : {}) }, ds } };
}

export function traminRoutes(H) {
  const { session, body, fail, VERSION, ADMIN_NAME, ADMIN_SHOW } = H, nghi = ms => new Promise(r => setTimeout(r, ms));
  const db = (env, q, ...a) => env.DB.prepare(q).bind(...a), nm = n => n === ADMIN_NAME ? ADMIN_SHOW : n;
  const tramOf = async (env, req) => { const k = String(req.headers.get('X-Tram') || ''); return /^[a-f0-9]{48}$/.test(k) ? db(env, 'SELECT * FROM in_tram WHERE khoa=?', await bam(k)).first() : null; };
  const canTram = async (env, req) => { const t = await tramOf(env, req); if (!t) fail(401, 'Trạm in này đã bị gỡ khỏi app.'); return t; };
  const mo = t => ({ id: t.id, ten: t.ten, td: t.td, on: t.seen > Date.now() - MOI, seen: t.seen });
  const layTram = async (env, id) => { const t = await db(env, "SELECT * FROM in_tram WHERE id=? AND ma=''", +id || 0).first(); if (!t) fail(404, 'Không còn máy in này.'); return t; };
  const them = async (env, s, t, x) => {
    if (t.seen <= Date.now() - MOI) fail(409, 'Máy tính nối "' + t.ten + '" đang tắt hoặc chưa mở Trạm in.');
    if (t.td && x.d.o.giayIn === 'a5') fail(409, 'Trạm tự in đang để giấy A4. Giấy A5 thì in từ máy tính (hộp thoại in) hoặc xuất PDF nhé.');
    const c = Date.now(), k = await db(env, 'SELECT COUNT(*) n FROM in_lenh WHERE tram=? AND st=0', t.id).first(); if (k.n >= 10) fail(429, 'Máy in đang chờ ' + k.n + ' lệnh, đợi in bớt rồi gửi tiếp.');
    await db(env, 'DELETE FROM in_lenh WHERE at<?', c - GIU).run(); x.d.ngay = nowInfo_().date;
    return { id: (await db(env, 'INSERT INTO in_lenh(tram,by,at,n,t,ten,d) VALUES(?,?,?,?,?,?,?) RETURNING id', t.id, s.name, c, x.n, x.t, x.ten, JSON.stringify(x.d)).first()).id };
  };

  return {
    /* ----- máy trạm (không đăng nhập, dùng mã trong máy) ----- */
    /** Xin mã 6 số để ghép vào app: → {khoa, ma} */
    'POST /api/in/ma': async (env, req) => {
      const b = await body(req), c = Date.now(); await db(env, "DELETE FROM in_tram WHERE ma>'' AND at<?", c - CHO_GHEP).run();
      if ((await db(env, "SELECT COUNT(*) n FROM in_tram WHERE ma>''").first()).n >= 30) fail(429, 'Đang có nhiều máy chờ kết nối, thử lại sau 15 phút.');
      const khoa = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join('');
      for (let i = 0; i < 5; i++) { const ma = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000); if (await db(env, 'SELECT 1 FROM in_tram WHERE ma=?', ma).first()) continue; await db(env, 'INSERT INTO in_tram(khoa,ma,td,at,seen) VALUES(?,?,?,?,?)', await bam(khoa), ma, b.td ? 1 : 0, c, c).run(); return { khoa, ma }; }
      fail(500, 'Chưa tạo được mã, thử lại nhé.');
    },
    /** Chờ lệnh: trả ngay khi có việc, không thì sau ~24 giây; ten = tên máy in trạm đang biết, khác thì trả ngay (vừa ghép xong, vừa đổi tên). {v, ma} chờ ghép · {v, ten, lenh: id|0} đã ghép */
    'POST /api/in/cho': async (env, req) => {
      const b = await body(req), td = b.td ? 1 : 0; let t = await canTram(env, req), c = Date.now(); 
      if (t.ma && t.at < c - CHO_GHEP) { await db(env, 'DELETE FROM in_tram WHERE id=?', t.id).run(); fail(401, 'Mã đã hết hạn.'); }
      if (t.seen < c - 45e3 || t.td !== td) await db(env, 'UPDATE in_tram SET seen=?, td=? WHERE id=?', c, td, t.id).run();
      if (!b.nhanh && (t.ma || b.ten === t.ten)) for (let i = 0; i < 8; i++) {
        if (t.ma) { t = await db(env, 'SELECT * FROM in_tram WHERE id=?', t.id).first(); if (!t) fail(401, 'Trạm in này đã bị gỡ khỏi app.'); if (!t.ma) break; }
        else { const l = await db(env, 'SELECT id, at FROM in_lenh WHERE tram=? AND st=0 ORDER BY id LIMIT 1', t.id).first(); if (l && l.at < Date.now() - QUA_HAN) { await db(env, 'UPDATE in_lenh SET st=4, up=? WHERE id=? AND st=0', Date.now(), l.id).run(); continue; } if (l) return { v: VERSION, ten: t.ten, lenh: l.id }; }
        await nghi(3000);
      }
      return t.ma ? { v: VERSION, ma: t.ma } : { v: VERSION, ten: t.ten, lenh: 0 };
    },
    /** Nhận 1 lệnh (chỉ 1 cửa sổ nhận được) → nội dung in; {id: 0} = đã có nơi khác nhận */
    'POST /api/in/nhan': async (env, req) => {
      const t = await canTram(env, req), b = await body(req), l = await db(env, 'UPDATE in_lenh SET st=1, up=? WHERE id=? AND tram=? AND st=0 RETURNING id, by, at, n, t, d', Date.now(), +b.id || 0, t.id).first();
      return l ? { id: l.id, by: nm(l.by), at: l.at, n: l.n, t: l.t, d: JSON.parse(l.d) } : { id: 0 };
    },
    /** Báo kết quả: ok = đã đưa ra máy in */
    'POST /api/in/bao': async (env, req) => {
      const t = await canTram(env, req), b = await body(req); await db(env, 'UPDATE in_lenh SET st=?, up=?, err=? WHERE id=? AND tram=? AND st=1', b.ok ? 2 : 3, Date.now(), b.ok ? '' : chu(b.err, 200), +b.id || 0, t.id).run(); return { ok: 1 };
    },

    /* ----- người dùng ----- */
    'GET /api/in': async (env, req) => { await session(env, req); return { tram: ((await db(env, "SELECT id,ten,td,seen FROM in_tram WHERE ma='' ORDER BY id").all()).results || []).map(mo) }; },
    /** Gửi lệnh in: {tram, o, ds} → {id} */
    'POST /api/in/gui': async (env, req) => { const s = await session(env, req), b = await body(req), x = sachLenh(b); if (typeof x === 'string') fail(400, x); return them(env, s, await layTram(env, b.tram), x); },
    /** Lệnh vừa gửi tới đâu rồi */
    'GET /api/in/lenh': async (env, req, url) => { await session(env, req); const l = await db(env, 'SELECT st, err, up, t, n FROM in_lenh WHERE id=?', +url.searchParams.get('id') || 0).first(); if (!l) fail(404, 'Không còn lệnh in này.'); return l; },
    /** 1 máy in: trạng thái + lệnh gần đây (cấp 2 thấy hết, còn lại chỉ thấy lệnh của mình) */
    'GET /api/in/may': async (env, req, url) => {
      const s = await session(env, req), t = await layTram(env, url.searchParams.get('id')), all = s.level >= 2;
      const L = (await db(env, 'SELECT id, by, at, st, n, t, ten, err FROM in_lenh WHERE tram=?' + (all ? '' : ' AND by=?') + ' ORDER BY id DESC LIMIT 15', ...(all ? [t.id] : [t.id, s.name])).all()).results || [];
      return { may: mo(t), lenh: L.map(l => ({ ...l, by: nm(l.by) })) };
    },
    'POST /api/in/lai': async (env, req) => {
      const s = await session(env, req), b = await body(req), l = await db(env, 'SELECT * FROM in_lenh WHERE id=?', +b.id || 0).first(); if (!l || (l.by !== s.name && s.level < 2)) fail(404, 'Không còn lệnh in này.');
      const x = sachLenh(JSON.parse(l.d)); if (typeof x === 'string') fail(400, x); return them(env, s, await layTram(env, l.tram), x);
    },
    /** Ghép máy in mới bằng mã 6 số trên màn Trạm in (cấp 2) */
    'POST /api/in/ghep': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), ma = String(b.ma || '').replace(/\D/g, ''), ten = chu(b.ten, 40); if (ma.length !== 6) fail(400, 'Mã gồm 6 số, xem trên màn hình máy tính.'); if (!ten) fail(400, 'Đặt tên cho máy in, ví dụ "Máy in quầy".');
      const t = await db(env, "UPDATE in_tram SET ma='', ten=?, by=?, seen=? WHERE ma=? AND at>? RETURNING *", ten, s.name, Date.now(), ma, Date.now() - CHO_GHEP).first(); if (!t) fail(404, 'Không thấy mã này. Xem lại mã đang hiện trên máy tính nhé.'); return mo(t);
    },
    'POST /api/in/ten': async (env, req) => { await session(env, req, 2); const b = await body(req), ten = chu(b.ten, 40); if (!ten) fail(400, 'Chưa có tên máy in.'); await db(env, 'UPDATE in_tram SET ten=? WHERE id=?', ten, +b.id || 0).run(); return { ok: 1 }; },
    'POST /api/in/go': async (env, req) => { await session(env, req, 2); const b = await body(req), id = +b.id || 0; await env.DB.batch([db(env, 'DELETE FROM in_lenh WHERE tram=?', id), db(env, 'DELETE FROM in_tram WHERE id=?', id)]); return { ok: 1 }; }
  };
}
