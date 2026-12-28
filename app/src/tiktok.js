// Hình TikTok nhân viên nộp (28/12, anh yêu cầu "lướt sơ là thấy bạn đăng gì"): từ link đọc trang công khai của TikTok ra ảnh bìa, nội dung, tên kênh, giờ đăng gốc.
// So trùng theo MÃ VIDEO (cùng 1 video thì link rút gọn vẫn khác nhau). Chỉ báo cho quản lý xem, KHÔNG chặn nộp, KHÔNG ghi vi phạm.
// Đọc khi quản lý mở màn (tối đa 5 link/lượt) + cron mỗi giờ 1 lần, lượt gọi riêng qua TU vì giới hạn subrequest. Bảng tt_nop, tt_anh (migration 0042).
import { nowInfo_, addDays_ } from './gas/core.js';

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const GIU_ANH = 30, GIU_NOP = 90, THU = 4;   // ngày giữ ảnh bìa, ngày giữ dòng nộp, số lần thử 1 link
const laTT = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)tiktok\.com$/i.test(x.hostname); } catch (e) { return false; } };
const laCdn = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)(tiktokcdn(-[a-z]+)?|ibyteimg|byteoversea|tiktokv)\.com$/i.test(x.hostname); } catch (e) { return false; } };
/** Mã video 64 bit: 32 bit đầu = giờ tạo (giây) */
export const gioMa = id => { try { return Number(BigInt(id) >> 32n) * 1000; } catch (e) { return 0; } };
/** HTML trang video → {vid, acc, nick, kieu, luc, mota, anh} · null = trang không có dữ liệu video */
export function docTrang(html, url) {
  const m = /tiktok\.com\/@([^/?#]*)\/(video|photo)\/(\d{8,25})/.exec(url || ''); let it = null;
  try {
    const i = html.indexOf('id="__UNIVERSAL_DATA_FOR_REHYDRATION__"'), a = html.indexOf('>', i) + 1, S = i < 0 ? {} : JSON.parse(html.slice(a, html.indexOf('</script>', a))).__DEFAULT_SCOPE__ || {};
    it = ((S['webapp.reflow.video.detail'] || S['webapp.video-detail'] || {}).itemInfo || {}).itemStruct || null;
  } catch (e) {}
  if (!it && !m) return null;
  const v = (it && it.video) || {}, A = (it && it.author) || {}, z = v.zoomCover || {}, id = String((it && it.id) || m[3]);
  const L = [z['480'], z['240'], (v.shareCover || []).filter(Boolean).pop(), v.cover, v.originCover].filter(u => u && laCdn(u));
  return { vid: id, acc: String(A.uniqueId || (m && m[1]) || ''), nick: String(A.nickname || ''), kieu: it && it.imagePost || m && m[2] === 'photo' ? 'photo' : 'video', luc: (it && +it.createTime ? +it.createTime * 1000 : 0) || gioMa(id), mota: String((it && it.desc) || '').trim().slice(0, 300), anh: L };
}
const b64 = buf => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };

export function ttRoutes({ session, kvGet, fail }) {
  const now = () => Date.now(), all = async (env, q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results || [], run = (env, q, ...a) => env.DB.prepare(q).bind(...a).run();
  const nop = async (env, d) => (await all(env, "SELECT c FROM rows WHERE sheet='Log' AND d=? AND json_extract(c,'$[2]')='tiktok' ORDER BY id", d)).map(r => { try { const c = JSON.parse(r.c); return { n: String(c[1]), gio: String(c[3]), link: String(JSON.parse(c[4]).link || '') }; } catch (e) { return null; } }).filter(x => x && x.link);
  async function tai(link) {
    let u = link; for (let i = 0; i < 4; i++) {
      if (!laTT(u)) throw new Error('Không phải link TikTok');
      const r = await fetch(u, { redirect: 'manual', headers: { 'User-Agent': UA, 'Accept-Language': 'vi' }, signal: AbortSignal.timeout(9000) }), to = r.headers.get('location');
      if (r.status >= 300 && r.status < 400 && to) { u = new URL(to, u).href; continue; }
      const x = docTrang(await r.text(), u); if (!x) throw new Error('Không thấy video (đã xoá hoặc để riêng tư)'); return x;
    }
    throw new Error('Link chuyển hướng quá nhiều');
  }
  async function doc1(env, d, x) {
    try {
      const v = await tai(x.link); let anh = !!(await env.DB.prepare('SELECT 1 x FROM tt_anh WHERE vid=?').bind(v.vid).first());
      for (const u of anh ? [] : v.anh.slice(0, 3)) {
        const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(9000) }).catch(() => null); if (!r || !r.ok || !/^image\/(jpeg|png|webp)/.test(r.headers.get('content-type') || '')) continue;
        const b = await r.arrayBuffer(); if (b.byteLength > 6e5 || b.byteLength < 500) continue;
        await run(env, 'INSERT OR REPLACE INTO tt_anh(vid,d,at) VALUES(?,?,?)', v.vid, 'data:' + r.headers.get('content-type').split(';')[0] + ';base64,' + b64(b), now()); anh = true; break;
      }
      await run(env, 'INSERT INTO tt_nop(day,name,link,vid,acc,nick,kieu,luc,mota,at,lan,loi) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,1,?11) ON CONFLICT(day,name) DO UPDATE SET lan=CASE WHEN link=?3 THEN lan+1 ELSE 1 END,link=?3,vid=?4,acc=?5,nick=?6,kieu=?7,luc=?8,mota=?9,at=?10,loi=?11', d, x.n, x.link, v.vid, v.acc, v.nick, v.kieu, v.luc, v.mota, now(), anh ? null : 'Không lấy được hình');
    } catch (e) {
      await run(env, 'INSERT INTO tt_nop(day,name,link,at,lan,loi) VALUES(?1,?2,?3,?4,1,?5) ON CONFLICT(day,name) DO UPDATE SET vid=CASE WHEN link=?3 THEN vid END,lan=CASE WHEN link=?3 THEN lan+1 ELSE 1 END,link=?3,at=?4,loi=?5', d, x.n, x.link, now(), String((e && e.message) || e).slice(0, 120));
    }
  }
  const cu_ = async (env, d) => new Map((await all(env, 'SELECT * FROM tt_nop WHERE day=?', d)).map(r => [r.name, r]));
  /** Link chưa đọc, hoặc lần trước hỏng: thử lại sau 2 phút, tối đa THU lần */
  const con = (L, M) => L.filter(x => { const r = M.get(x.n); return !r || r.link !== x.link || r.loi && r.lan < THU && now() - r.at > 12e4; });
  async function docThem(env, d, k) { const L = await nop(env, d), C = con(L, await cu_(env, d)); await Promise.all(C.slice(0, k).map(x => doc1(env, d, x))); return { L, con: Math.max(0, C.length - k) }; }
  const trong = async (env, req) => { const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); };
  const ngayVn = ms => new Date(ms + 7 * 36e5).toISOString().slice(0, 10);

  return {
    /** Cả nhóm 1 ngày: ?d=YYYY-MM-DD. con > 0 = còn link đang đọc, trang hỏi lại */
    'GET /api/tt': async (env, req, url) => {
      await session(env, req, 1); const nay = nowInfo_().date, d = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('d') || '') ? url.searchParams.get('d') : nay;
      const q = await docThem(env, d, 5), M = await cu_(env, d), V = [...new Set([...M.values()].map(r => r.vid).filter(Boolean))], J = JSON.stringify(V);
      const [T, A] = V.length ? await Promise.all([all(env, 'SELECT day,name,vid FROM tt_nop WHERE vid IN (SELECT value FROM json_each(?)) AND vid IS NOT NULL ORDER BY day', J), all(env, 'SELECT vid FROM tt_anh WHERE vid IN (SELECT value FROM json_each(?))', J)]) : [[], []], co = new Set(A.map(x => x.vid));
      return { d, nay, con: q.con, list: q.L.map(x => { const r = M.get(x.n) || {}, ok = r.link === x.link && r.vid, tr = ok ? T.filter(t => t.vid === r.vid && (t.name !== x.n || t.day < d)) : [];
        return { n: x.n, gio: x.gio, link: x.link, vid: ok || '', anh: !!ok && co.has(r.vid), acc: ok ? r.acc : '', nick: ok ? r.nick : '', kieu: ok ? r.kieu : '', mota: ok ? r.mota : '', luc: ok ? r.luc : 0, cu: !!(ok && r.luc && ngayVn(r.luc) < d), trung: tr.map(t => ({ n: t.name, d: t.day })), loi: ok ? '' : r.link === x.link ? r.loi || '' : '', cho: !r.link || r.link !== x.link }; }) };
    },
    /** Ảnh bìa (thẻ img không gửi được phiên đăng nhập; ảnh vốn công khai trên TikTok) */
    'GET /api/tt/anh': async (env, req, url) => {
      const r = await env.DB.prepare('SELECT d FROM tt_anh WHERE vid=?').bind(url.searchParams.get('v') || '').first(), m = r && /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(r.d);
      if (!m) return new Response('', { status: 404, headers: { 'cache-control': 'no-store' } });
      return new Response(Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)), { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=2592000, immutable', 'x-content-type-options': 'nosniff' } });
    },
    'POST /api/tt/trong': async (env, req) => { await trong(env, req); const t = nowInfo_(); return docThem(env, t.date, 8).then(x => ({ con: x.con })); },
    /** Mỗi giờ 1 lần (08–23h) đọc sẵn link mới, 2 lượt x 8 link; 08h dọn ảnh cũ */
    _cron: async env => {
      const t = nowInfo_(); if (t.min < 480 || t.min % 60 >= 5) return;
      if (t.min < 485) { await run(env, 'DELETE FROM tt_anh WHERE at<?', now() - GIU_ANH * 864e5); await run(env, 'DELETE FROM tt_nop WHERE day<?', addDays_(t.date, -GIU_NOP)); }
      const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) return;
      for (let i = 0; i < 2; i++) { const r = await env.TU.fetch(new Request('https://trong/api/tt/trong', { method: 'POST', headers: { 'X-Trong': k } })); if (!r.ok || !(await r.json()).con) break; }
    }
  };
}
