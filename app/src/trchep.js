// Chép nốt dữ liệu Tờ rơi từ Sheet của GAS cũ "Tờ rơi - Dữ liệu" (24–28/12/2026), chạy ngầm trong cron mỗi phút, mỗi lượt 1 khúc ≤ 300 dòng.
// Dòng nào Sheet ghi sau app thì lấy của Sheet, còn lại giữ của app; chạy lại bao nhiêu lần cũng được. Sheet không bị sửa.
// Trạng thái kv `tr_chep` {on, i, start, luot, at, n, err}. Hết hạn (HET) thì tự dừng: khi đó xoá tệp này + dòng chepCron trong index.js.
import * as google from './google.js';
import { Ctx } from './gas/core.js';

const HET = Date.parse('2026-12-29T00:00:00+07:00'), N = 300;
const COT = ['staff', 'campaigns', 'track', 'roadshow', 'assign', 'survey', 'analysis', 'extra', 'mpoi', 'wedit', 'log', 'lead', 'photos'];
const GOP = { track: 1, roadshow: 1 };   // có phần chỉ app ghi (duyệt): gộp, chỗ trùng lấy của Sheet
const obj = x => x && typeof x === 'object' && !Array.isArray(x);
const gop = (a, b) => { const o = Object.assign({}, a); Object.keys(b).forEach(k => { o[k] = obj(o[k]) && obj(b[k]) ? gop(o[k], b[k]) : b[k]; }); return o; };

export async function chepCron(env) {
  if (Date.now() > HET) return;
  const r = await env.DB.prepare("SELECT v FROM kv WHERE k='tr_chep'").first(), s = r ? JSON.parse(r.v) : null;
  if (!s || !s.on) return;
  if (s.luot && s.i === 0 && s.start === 2 && Date.now() - s.xong < 12 * 3600e3) return;   // xong 1 lượt thì nghỉ 12 giờ (4.86: từ 24/12 không còn dòng mới, trước đó 30 phút)
  const luu = () => env.DB.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind('tr_chep', JSON.stringify(s)).run();
  const G = new Ctx(env, { level: 2, role: 'admin' }), col = COT[s.i];
  s.at = Date.now(); s.n = s.n || {};
  try {
    const sid = await G.prop('TR_SHEET_ID'); if (!sid) throw new Error('Chưa có mã Sheet');
    let v = [];
    try { v = await google.sheetValues(G, sid, "'" + col + "'!A" + s.start + ':ZZ' + (s.start + N - 1)); } catch (e) { if (!/Unable to parse range|exceeds grid limits/.test(e.message)) throw e; }
    const L = v.map(x => ({ id: String(x[0] || '').trim(), ver: Number(x[1]) || 0, s: x.slice(3).join('') })).filter(x => x.id && x.ver);
    if (L.length) {
      const co = {}; ((await env.DB.prepare('SELECT id,ver' + (GOP[col] ? ',d' : '') + ' FROM tr_doc WHERE col=? AND id IN (SELECT value FROM json_each(?))').bind(col, JSON.stringify(L.map(x => x.id))).all()).results || []).forEach(x => { co[x.id] = x; });
      const moi = [];
      L.forEach(x => {
        const c = co[x.id]; if (c && c.ver >= x.ver) return;
        if (!x.s) { if (c) moi.push([x.id, null]); return; }
        let d = x.s; try { const j = JSON.parse(d); if (c && c.d) d = JSON.stringify(gop(JSON.parse(c.d), j)); } catch (e) { return; }
        moi.push([x.id, d]);
      });
      if (moi.length) {
        const m = await env.DB.prepare('SELECT MAX(ver) v FROM tr_doc').first(), ver = Math.max((+(m && m.v) || 0) + 1, Date.now());
        for (let i = 0; i < moi.length;) {
          let size = 0, j = i; while (j < moi.length && (j === i || size + (moi[j][1] || '').length < 700000)) { size += (moi[j][1] || '').length; j++; }
          const q = JSON.stringify(moi.slice(i, j));
          await env.DB.prepare("INSERT INTO tr_doc(col,id,ver,d) SELECT ?, json_extract(value,'$[0]'), ?, json_extract(value,'$[1]') FROM json_each(?) WHERE 1 ON CONFLICT(col,id) DO UPDATE SET ver=excluded.ver, d=excluded.d").bind(col, ver, q).run();
          if (col === 'photos') await env.DB.prepare("INSERT OR IGNORE INTO tr_fp(k,id) SELECT k, id FROM tr_fp_nguon WHERE id IN (SELECT json_extract(value,'$[0]') FROM json_each(?))").bind(q).run();
          i = j;
        }
        s.n[col] = (s.n[col] || 0) + moi.length;
        await env.DB.prepare("DELETE FROM kv WHERE k='tr_viec'").run();
      }
    }
    s.err = '';
    if (v.length >= N) s.start += N; else { s.i++; s.start = 2; if (s.i >= COT.length) { s.i = 0; s.luot = (s.luot || 0) + 1; s.xong = Date.now(); } }
  } catch (e) { s.err = col + ' ' + s.start + ': ' + String(e && e.message).slice(0, 200); }
  await luu();
}
