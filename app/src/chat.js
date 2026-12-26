// 💬 TIN NHẮN KHÁCH (20/12, app 4.3.0): Fanpage Facebook (Messenger) + Zalo OA chung 1 hộp thư trong app.
// Ai xem / trả lời: ADMIN + Trưởng ca (cấp 2) + người trực tin nhắn hôm nay (mặc định = người trực BCNB - MXH của Phân công,
// ADMIN đổi tay ở Cài đặt tin nhắn). Khách chờ quá r1 phút (5') → nhắc người trực; quá r2 phút (15') → báo ADMIN + Trưởng ca.
// Ngoài giờ mở cửa: chỉ lưu, không nhắc (tuỳ chọn tự trả lời); giờ mở cửa sáng hôm sau báo số khách đang chờ.
// Bí mật (App Secret, mã truy cập) chỉ nằm trong kv `chat_sec`, không bao giờ trả xuống trình duyệt.
//  - Facebook: webhook /api/fb/hook (kiểm chữ ký X-Hub-Signature-256), gửi qua Graph API /me/messages (24 giờ).
//  - Zalo OA: webhook /api/zalo/hook (kiểm X-ZEvent-Signature), gửi tin tư vấn /v3.0/oa/message/cs; mã truy cập ~25 giờ, cron tự làm mới.
import { lyDoCho, choSql, conHan, xepCho, TEN_CHO } from './chatcho.js';
import { nowInfo_ } from './gas/core.js';
import { rosterDay } from './roster.js';
import { b64u } from './push.js';
import { guessName, selfXung, nextReply, PRODS, detectProd, fill, detectFlow } from './chatbot.js';
import { aiReply, askPrice, BOT_VER } from './chatai.js';
import { DE, chamCau } from './chatde.js';
import { nayTxt, docGia, giaTxt, coSoTien, mauHoi, cauGia, khoaTen, gioHoi, thoiHoi, cauHoiLai, khoiDap, daLienHe, docHen, nhoKhach, hoSo, hocDuoc, gomHoc, dayCon } from './chatnv.js';

/* nhãn khách (4.8.0) */
export const TAGS = { tv: 'Đang tư vấn', hen: 'Hẹn qua xem', chot: 'Đã chốt', ko: 'Không mua' };
const BOTS = new Set(['Tự động']);
const LEAD_OF = { maylanh: 'Máy lạnh', tulanh: 'Tủ lạnh', maygiat: 'Máy giặt', tivi: 'Tivi', dienthoai: 'Điện thoại', giadung: 'Gia dụng', nuocnong: 'Gia dụng', locnuoc: 'Gia dụng', quat: 'Gia dụng', maysay: 'Gia dụng' };

/**
 * Số liệu tin nhắn từ `from` đến `to` (ms) – dùng cho báo cáo cuối ngày (b4.js) và màn Báo cáo tin nhắn.
 * Thời gian trả lời = từ tin đầu khách chờ (trong giờ mở cửa) đến tin đầu của nhân viên (không tính máy trả lời,
 * không tính câu chào tự động của Fanpage trong 20 giây).
 */
export async function chatStats(env, from, to, cfg) {
  cfg = cfg || {};
  const open = toMin(cfg.open || '08:00'), close = toMin(cfg.close || '22:00');
  const rows = (await env.DB.prepare('SELECT conv,dir,at,by_,text FROM chat_msg WHERE at>=? AND at<? ORDER BY conv,at').bind(from - 864e5, to + 864e5).all()).results || [];
  const vnMin = t => { const d = new Date(t + 7 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const eff = t => {   // tin ngoài giờ → tính từ giờ mở cửa kế tiếp
    const m = vnMin(t), d0 = t - m * 60000 - (t % 60000);
    if (m < open) return d0 + open * 60000;
    if (m >= close) return d0 + 864e5 + open * 60000;
    return t;
  };
  const kh = new Set(), ph = new Set(), bot = new Set(), per = {};
  let tin = 0, sum = 0, cnt = 0, slow = 0, ws = null, cur = '', lastIn = 0;
  for (const r of rows) {
    if (r.conv !== cur) { cur = r.conv; ws = null; }
    if (isSys(r.text) || (r.dir === 'out' && !String(r.text || '').trim() && !r.by_)) continue;   // tin hệ thống
    const inR = r.at >= from && r.at < to;
    if (r.dir === 'in') {
      lastIn = r.at;
      if (inR) { tin++; kh.add(r.conv); if (findPhone(r.text)) ph.add(r.conv); }
      if (ws == null) ws = r.at;
      continue;
    }
    if (BOTS.has(r.by_)) { if (inR) bot.add(r.conv); continue; }
    if (isAuto(r.text) || (r.by_ === 'Zalo OA' && r.at - lastIn < 5000)) continue;   // câu chào tự động của Fanpage / Zalo OA
    if (ws != null) {
      if (ws >= from && ws < to) {
        const w = Math.max(0, Math.round((r.at - eff(ws)) / 60000)), n = r.by_ || 'Khác';
        const x = per[n] = per[n] || { n, cnt: 0, sum: 0 };
        x.cnt++; x.sum += w; sum += w; cnt++; if (w > (cfg.r1 || 5)) slow++;
      }
      ws = null;
    }
  }
  const fi = (await env.DB.prepare('SELECT conv, MIN(at) a FROM chat_msg WHERE dir=\'in\' AND conv IN (SELECT DISTINCT conv FROM chat_msg WHERE dir=\'in\' AND at>=? AND at<?) GROUP BY conv').bind(from, to).all()).results || [];
  const moi = fi.filter(x => x.a >= from).length;
  const tg = {};
  ((await env.DB.prepare('SELECT tag, COUNT(*) n FROM chat_conv WHERE tag IS NOT NULL AND tag<>\'\' AND last_at>=? GROUP BY tag').bind(from).all()).results || []).forEach(x => { tg[x.tag] = x.n; });
  const q = {};   // chất lượng máy trả lời (kv chat_q:<ngày>)
  const dk = t => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
  ((await env.DB.prepare("SELECT v FROM kv WHERE k>=? AND k<=?").bind('chat_q:' + dk(from), 'chat_q:' + dk(to - 1)).all()).results || []).forEach(r => {
    try { const v = JSON.parse(r.v); for (const k in v) q[k] = (q[k] || 0) + v[k]; } catch (e) {} });
  return {
    q, khach: kh.size, moi, tin, phone: ph.size, bot: bot.size, avg: cnt ? Math.round(sum / cnt) : 0, rep: cnt, slow, tags: tg,
    per: Object.values(per).map(x => ({ n: x.n, cnt: x.cnt, avg: Math.round(x.sum / x.cnt) })).sort((a, b) => b.cnt - a.cnt)
  };
}

const GV = 'https://graph.facebook.com/v23.0';
const ZO = 'https://openapi.zalo.me';
const ZA = 'https://oauth.zaloapp.com/v4/oa';
const H24 = 864e5, D7 = 7 * 864e5;
/** Khách hết chờ (nhân viên đã trả lời, Xong, chốt, không mua, máy trả lời trọn) – 4.95.0 */
const HET = 'wait_since=NULL, r1=0, r2=0, cho=NULL, cho_at=NULL, cho_n=NULL, cho_k=0';
const DAT = 'Khách đặt hàng: ';   // đầu tiêu đề tin khẩn "khách chốt đặt hàng" (v3.js cũng dựa vào chữ này để không reo ban đêm)
const DAY_MAX = 8000;   // độ dài tối đa ô Dạy máy
const SRC = { fb: 'Facebook', zl: 'Zalo' };
const DEF = {
  open: '08:00', close: '22:00', r1: 5, r2: 15, fbTag: false, awayOn: false, botOn: true, aiOn: true,
  draft: false, draftMin: 3, fu: true, thay: 12, maps: 'https://www.google.com/maps/search/?api=1&query=%C4%90i%E1%BB%87n+M%C3%A1y+Xanh+07+L%C3%AA+V%C4%83n+Hi%E1%BA%BFn+Ng%C5%A9+H%C3%A0nh+S%C6%A1n+%C4%90%C3%A0+N%E1%BA%B5ng', hotline: '', care: true,
  ice: ['Tư vấn chọn máy lạnh', 'Bảo hành, sửa chữa', 'Mua trả góp', 'Đường đến cửa hàng'],
  away: 'Dạ cửa hàng Điện Máy Xanh 07 Lê Văn Hiến đã hết giờ làm việc. Sáng mai nhân viên sẽ trả lời anh/chị sớm nhất ạ.',
  tpl: [
    'Dạ Điện Máy Xanh 07 Lê Văn Hiến xin chào anh/chị ạ. Anh/chị cần tư vấn sản phẩm nào ạ?',
    'Dạ cửa hàng ở 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng, mở cửa 8:00 – 22:00 mỗi ngày ạ.',
    'Dạ anh/chị cho em xin số điện thoại để nhân viên gọi tư vấn kỹ hơn ạ.',
    'Dạ em cảm ơn anh/chị đã quan tâm ạ.'
  ]
};
const now = () => Date.now();
/** Số di động VN trong tin nhắn (0904 807 384, 0904.807.384, +84904807384) → '0904807384' | '' */
function findPhone(t) {
  const x = String(t || '').replace(/(\d)[\s.\-]+(?=\d)/g, '$1');
  const m = x.match(/(?:(?<![\d+])\+?84|(?<!\d)0)([35789]\d{8})(?!\d)/);
  return m ? '0' + m[1] : '';
}
/** Tin hệ thống của Meta Business Suite / Facebook (nhãn, giai đoạn khách, "đã trả lời quảng cáo"...) – không hiện, không tính là trả lời (4.8.3) */
const SYS_RE = [
  /^(Đã thêm nhãn tự động|Đã đặt giai đoạn|Đã thêm nhãn|Đã gỡ nhãn|Đã xoá nhãn|Đã xóa nhãn|Đã đánh dấu|Đã chuyển cuộc trò chuyện)/i,
  / đã (trả lời (một|về một) (quảng cáo|bài viết)|bỏ lỡ cuộc gọi|chỉ định cuộc trò chuyện|gọi cho bạn|bắt đầu cuộc trò chuyện|bình luận về bài viết)/i,
  /^Facebook tạo đoạn chat này/i, /^Hãy gọi ngay để được phục vụ nhanh hơn\.?$/i,
  / (replied to (an|your) (ad|post)|missed your call|assigned this conversation)/i, /^(Set the lead stage|Automatically added label)/i
];
export const isSys = t => { t = String(t || '').trim(); return !!t && SYS_RE.some(r => r.test(t)); };
/** Câu chào / trả lời tự động do Fanpage, Zalo OA tự gửi (không phải nhân viên) – 4.36.0: nhận theo nội dung, không theo số giây,
    vì nhân viên hay trả lời đúng lúc khách nhắn dồn (trước đó máy tưởng là tin tự động nên vẫn chen vào) */
const AUTO_RE = [/chúng tôi có thể giúp gì cho/i, /vui lòng để lại câu hỏi/i, /đang quan tâm đến nhóm sản phẩm nào/i, /tụi em sẽ trả lời sớm nhất/i];
export const isAuto = t => { t = String(t || '').normalize('NFC'); return AUTO_RE.some(r => r.test(t)); };
const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
async function hmacHex(key, data) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
const sha256 = async s => crypto.subtle.digest('SHA-256', enc.encode(s));
function sameStr(a, b) {   // so sánh không lộ thời gian
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const rndStr = n => b64u.enc(crypto.getRandomValues(new Uint8Array(n)));
const toMin = hm => { const p = String(hm || '0:0').split(':'); return +p[0] * 60 + +(p[1] || 0); };
const attLabel = att => {
  if (!att || !att.length) return '';
  const t = att[0].t;
  return t === 'image' ? '[Ảnh]' : t === 'sticker' ? '[Nhãn dán]' : t === 'video' ? '[Video]' : t === 'audio' || t === 'voice' ? '[Ghi âm]' : t === 'location' ? '[Vị trí]' : '[Tệp]';
};

export function chatRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, PC, ADMIN_SHOW } = H;
  const first = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
  // cột mới 4.6.0 (xưng hô, tên gọi, trạng thái máy trả lời) – tự thêm nếu chưa có (migration 0013)
  let colsOk = false;
  async function cols(env) {
    if (colsOk) return;
    const have = new Set(((await env.DB.prepare('PRAGMA table_info(chat_conv)').all()).results || []).map(r => r.name));
    for (const [c, t] of [['xung', 'TEXT'], ['xung_m', 'INTEGER'], ['nick', 'TEXT'], ['bot', 'TEXT'], ['tag', 'TEXT'], ['lead', 'TEXT'], ['cmt', 'TEXT'], ['sum', 'TEXT'], ['draft', 'TEXT'], ['tag_at', 'INTEGER'], ['care', 'INTEGER'], ['cho', 'TEXT'], ['cho_at', 'INTEGER'], ['cho_n', 'INTEGER'], ['cho_k', 'INTEGER'], ['nhan', 'INTEGER'], ['giao', 'INTEGER'], ['in_text', 'TEXT']]) if (!have.has(c)) await env.DB.prepare('ALTER TABLE chat_conv ADD COLUMN ' + c + ' ' + t).run().catch(() => {});
    const hm = new Set(((await env.DB.prepare('PRAGMA table_info(chat_msg)').all()).results || []).map(r => r.name));
    if (!hm.has('rate')) await env.DB.prepare('ALTER TABLE chat_msg ADD COLUMN rate INTEGER').run().catch(() => {});
    colsOk = true;
  }
  const cfgOf = async env => Object.assign({}, DEF, (await kvGet(env, 'chat_cfg')) || {});
  const secOf = async env => { const s = (await kvGet(env, 'chat_sec')) || {}; s.fb = s.fb || {}; s.zl = s.zl || {}; return s; };
  const saveSec = (env, s) => kvSet(env, 'chat_sec', s);
  const fbOn = s => !!(s.fb.pageToken && s.fb.appSecret);
  const zlOn = s => !!(s.zl.access && s.zl.oaSecret);

  /* ---------------- ai trực tin nhắn ---------------- */
  let DUTY = { date: '', n: '', at: 0 };
  /** Người trực hôm nay: ADMIN chọn tay (kv chat_duty {date: tên}) → không thì người trực BCNB - MXH của Phân công */
  async function duty(env) {
    const t = nowInfo_(), ov = (await kvGet(env, 'chat_duty')) || {};
    if (ov.date === t.date && ov.n) return ov.n;
    if (DUTY.date === t.date && now() - DUTY.at < 300000) return DUTY.n;
    let n = '';
    try { const x = (await PC._duties(env, t.date)).find(i => i.k === 'mxh'); n = x ? x.n : ''; } catch (e) { console.error('chat duty', e && e.message); }
    DUTY = { date: t.date, n, at: now() };
    return n;
  }
  async function canUse(env, s) { return s.level >= 2 || (s.role === 'staff' && !!s.name && s.name === await duty(env)); }
  async function access(env, req) {
    const s = await session(env, req);
    if (!(await canUse(env, s))) fail(403, 'Hôm nay bạn không trực tin nhắn khách.');
    return s;
  }
  const byName = s => s.role === 'admin' ? ADMIN_SHOW : s.name;
  /** Trưởng ca đang trong ca lúc này */
  async function tcIn(env) {
    const tc = (await all(env, 'SELECT name FROM acct WHERE role>=2')).map(x => x.name);
    if (!tc.length) return [];
    const t = nowInfo_(); let day = {};
    try { day = await rosterDay(env, t.date); } catch (e) {}
    return tc.filter(n => { const x = day[n]; return !x || (x.c === 'W' && x.ranges.some(r => t.min >= r[0] - 15 && t.min < r[1])); });
  }
  function openNow(c, t) { t = t || nowInfo_(); return t.min >= toMin(c.open) && t.min < toMin(c.close); }

  /* ---------------- lưu tin ---------------- */
  /** m: { src, uid, mid, dir:'in'|'out', text, att:[{t,url}], at, by } → { id, isNew, conv } | null (trùng) */
  async function ingest(env, m) {
    await cols(env);
    const id = m.src + ':' + m.uid, at = +m.at || now(), att = (m.att || []).slice(0, 10);
    if (isSys(m.text) || (m.dir === 'out' && !String(m.text || '').trim() && !att.length)) return null;   // tin hệ thống / tin rỗng
    if (m.mid) {
      const ex = await first(env, 'SELECT id,att FROM chat_msg WHERE mid=?', m.mid);
      if (ex) {   // tin đã có (VD: tin app vừa gửi, Facebook báo lại) → chỉ bổ sung link ảnh
        if (att.some(a => a.url) && !/"url":"http/.test(ex.att || '')) await run(env, 'UPDATE chat_msg SET att=? WHERE id=?', JSON.stringify(att), ex.id);
        return null;
      }
    }
    const ins = await run(env, 'INSERT INTO chat_msg(conv,mid,dir,text,att,at,by_) VALUES(?,?,?,?,?,?,?) ON CONFLICT(mid) DO NOTHING',
      id, m.mid || null, m.dir, clip(m.text, 4000), JSON.stringify(att), at, m.by || null);
    if (m.mid && ins && ins.meta && ins.meta.changes === 0) return null;   // vừa được lưu bởi đường khác (webhook / đọc hộp thư)
    if (m.own) return null;   // tin app vừa gửi (Facebook báo lại sớm): sendOut tự cập nhật cuộc trò chuyện
    let c = await first(env, 'SELECT * FROM chat_conv WHERE id=?', id), isNew = false;
    if (!c) {
      isNew = true;
      await run(env, 'INSERT INTO chat_conv(id,src,uid,name,last_at,created) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING', id, m.src, m.uid, '', at, now());
    }
    const prev = (m.cmt ? 'Bình luận: ' : '') + (clip(m.text, 200) || attLabel(att));
    if (m.dir === 'in') await savePhone(env, c || { id }, findPhone(m.text));
    if (m.name) await run(env, "UPDATE chat_conv SET name=? WHERE id=? AND (name IS NULL OR name='')", clip(m.name, 120), id);
    if (m.dir === 'in') await run(env, 'UPDATE chat_conv SET cmt=? WHERE id=?', m.cmt || null, id);   // bình luận chờ trả lời riêng (tin Messenger thì xoá)
    if (m.dir === 'in') {
      await run(env, "UPDATE chat_conv SET last_at=?, last_text=?, last_dir='in', last_in=?, wait_since=COALESCE(wait_since,?), in_text=?, unread=unread+1, st='open' WHERE id=?", at, prev, at, at, prev, id);
      await capCho(env, id);
    } else if (m.by && await autoOut(env, m, c, at)) {
      // câu chào / trả lời tự động của Fanpage, Zalo OA (menu, tin tự động; đến ngay sau tin khách): chưa tính là đã trả lời, máy không dừng
      await run(env, 'UPDATE chat_conv SET last_at=? WHERE id=?', at, id);
    } else if (c && c.wait_since && (c.last_in || 0) > at + 1500) {
      // tin nhân viên đọc về trễ, khách đã nhắn tiếp SAU tin đó → khách vẫn đang chờ, chỉ tính lại từ tin mới của khách
      await run(env, 'UPDATE chat_conv SET wait_since=last_in, r1=0, r2=0 WHERE id=?', id);
      await botStop(env, id, m.text, at);
      await capCho(env, id);
    } else {
      await run(env, "UPDATE chat_conv SET last_at=?, last_text=?, last_dir='out', " + HET + ", unread=0 WHERE id=?", at, prev, id);
      await botStop(env, id, m.text, at);
      await clearNotif(env, id);
    }
    c = await first(env, 'SELECT * FROM chat_conv WHERE id=?', id);
    return { id, isNew, conv: c, text: m.text || '', cmt: !!m.cmt };
  }

  /** 4.95.0: xét lại khách này có thật sự đang chờ người không, vì sao (chatcho.js). Gọi sau mỗi tin khách và sau khi máy trả lời */
  async function capCho(env, id) {
    try {
      const c = await first(env, 'SELECT * FROM chat_conv WHERE id=?', id); if (!c || !c.wait_since) return;
      const ms = (await all(env, 'SELECT dir,text,att,at,by_ FROM chat_msg WHERE conv=? ORDER BY id DESC LIMIT 16', id)).reverse().filter(m => !isSys(m.text)), st = stOf(c);
      const v = lyDoCho({ ms, tu: c.wait_since, why: st.why, bg: !!st.bg });
      if (!v) { await run(env, 'UPDATE chat_conv SET ' + HET + ' WHERE id=?', id); await clearNotif(env, id); return; }
      const li = c.in_text ? null : ms.filter(m => m.dir === 'in').pop();
      if (li) await run(env, 'UPDATE chat_conv SET in_text=? WHERE id=?', clip(li.text, 200) || '[Ảnh]', id);
      if (v === c.cho) return;
      await run(env, 'UPDATE chat_conv SET cho=?, cho_at=?, cho_n=NULL, cho_k=0 WHERE id=?', v, Math.max(c.last_in || 0, c.wait_since), id);
      if (v === 'dat') await baoDat(env);
    } catch (e) { console.error('chat capCho', e && e.message); }
  }
  /** Khách đặt hàng mà chưa ai bấm Nhận / trả lời → báo khẩn người trực + quản lý, nhắc lại mỗi 10 phút trong giờ đầu, sau đó mỗi giờ (chỉ trong giờ mở cửa, tối đa 24 giờ) */
  async function baoDat(env) {
    const cfg = await cfgOf(env); if (!openNow(cfg)) return;
    const L = await all(env, "SELECT * FROM chat_conv WHERE wait_since>0 AND st='open' AND cho='dat' AND cho_at>? AND COALESCE(nhan,0)<cho_at AND (cho_n IS NULL OR cho_n<=? OR (cho_k<=6 AND cho_n<=?)) LIMIT 5", now() - H24, now() - 3600e3 + 20000, now() - 600e3 + 20000);
    if (!L.length) return;
    const d = await duty(env), tc = await tcIn(env);
    for (const c of L) {
      const k = (c.cho_k || 0) + 1, u = await run(env, 'UPDATE chat_conv SET cho_n=?, cho_k=? WHERE id=? AND COALESCE(cho_n,0)=?', now(), k, c.id, c.cho_n || 0);
      if (u && u.meta && u.meta.changes === 0) continue;   // lượt khác vừa báo
      await clearNotif(env, c.id);
      await notify(env, { kind: 'chat', title: DAT + (c.name || 'Khách ' + SRC[c.src]) + (k > 1 ? ' (nhắc lần ' + k + ')' : ''), body: '"' + clip(c.in_text || c.last_text, 140) + '"' + (c.phone ? '\nSĐT ' + c.phone : '') + '\nMở khách này, bấm Nhận rồi gọi hoặc nhắn lại ngay.',
        url: '/#chat=' + c.id, staff: [...new Set([c.assignee, d].concat(tc).filter(Boolean))], admin: true, force: true, urgent: true });
    }
  }
  /** Ai trả lời thì người đó giữ khách, trừ khi bạn khác đã tự nhận trước */
  const nhanKhach = (env, id, who) => run(env, "UPDATE chat_conv SET assignee=?, nhan=?, giao=0 WHERE id=? AND (COALESCE(assignee,'')='' OR giao=1 OR assignee=?)", who, now(), id, who);
  /** Giao khách đang chờ cho người trực hôm nay. Khách người trực hôm trước chưa xong thì chuyển tiếp; khách quản lý đang giữ (3 ngày), hoặc bạn khác tự bấm Nhận trong hôm nay, thì để nguyên */
  async function giaoKhach(env) {
    const d = await duty(env); if (!d) return;
    const d0 = Date.parse(nowInfo_().date + 'T00:00:00+07:00'), ql = [ADMIN_SHOW].concat((await all(env, 'SELECT name FROM acct WHERE role>=2')).map(x => x.name)).filter(n => n !== d);
    await run(env, "UPDATE chat_conv SET assignee=?, giao=1, nhan=NULL WHERE wait_since>0 AND st='open' AND COALESCE(assignee,'')<>? AND (COALESCE(assignee,'')='' OR (COALESCE(nhan,0)<? AND (giao=1 OR COALESCE(nhan,0)<? OR assignee NOT IN (" + ql.map(() => '?').join(',') + '))))', d, d, d0, now() - 3 * H24, ...ql);
  }

  /** Tin Fanpage / Zalo OA này là tin tự động (không phải nhân viên)? */
  async function autoOut(env, m, c, at) {
    if (m.by !== 'Fanpage' && m.by !== 'Zalo OA') return false;
    if (isAuto(m.text)) return true;
    const dt = c && c.last_in ? at - c.last_in : 9e9;
    if (m.by === 'Zalo OA') return dt < 5000;
    if (dt < 0 || dt > 6000) return false;
    // Fanpage: trong 6 giây sau tin khách mà giống hệt câu đã gửi cho khách khác (câu trả lời tự động cài trong Business Suite)
    const t = String(m.text || '').trim();
    return t.length >= 20 && !!(await first(env, "SELECT id FROM chat_msg WHERE dir='out' AND by_='Fanpage' AND at>? AND conv<>? AND text=? LIMIT 1", now() - 60 * H24, c.id, clip(t, 4000)));
  }

  /** Khách gửi số điện thoại → lưu vào ô SĐT (đã có số khác thì ghi thêm vào ghi chú) */
  async function savePhone(env, c, ph) {
    if (!ph) return;
    const cur = c.phone !== undefined ? c : await first(env, 'SELECT id,phone,note FROM chat_conv WHERE id=?', c.id);
    if (!cur) return;
    const old = String(cur.phone || '').replace(/\D/g, '');
    if (!old) return run(env, 'UPDATE chat_conv SET phone=? WHERE id=?', ph, cur.id);
    if (old !== ph && !String(cur.note || '').includes(ph)) return run(env, 'UPDATE chat_conv SET note=? WHERE id=?', clip((cur.note ? cur.note + ' · ' : '') + 'SĐT khác: ' + ph, 500), cur.id);
  }

  /** Đoán anh/chị + tên gọi theo tên (không đè khi nhân viên đã chọn tay hoặc khách đã tự xưng) */
  async function setGuess(env, id, name) {
    await cols(env);
    const g = guessName(name);
    await run(env, "UPDATE chat_conv SET nick=COALESCE(NULLIF(nick,''),?), xung=CASE WHEN COALESCE(xung_m,0)=0 AND COALESCE(xung,'')='' THEN ? ELSE xung END WHERE id=?", g.nick, g.x, id);
  }
  const stOf = c => { try { return JSON.parse((c && c.bot) || '{}') || {}; } catch (e) { return {}; } };
  /** Nhân viên trả lời → máy dừng. Tin có số tiền = đã báo giá: bỏ ô chờ nhập giá, ghi mốc để hôm sau hỏi lại (4.38.0) */
  async function botStop(env, id, text, at) {
    try {
      if (!coSoTien(text)) return await run(env, "UPDATE chat_conv SET bot=json_set(COALESCE(bot,'{}'),'$.stop',1,'$.why','staff') WHERE id=?", id);
      const st = stOf(await first(env, 'SELECT bot FROM chat_conv WHERE id=?', id));
      await run(env, "UPDATE chat_conv SET bot=json_remove(json_set(COALESCE(bot,'{}'),'$.stop',1,'$.why','staff','$.qt',json(?)),'$.bg','$.qf') WHERE id=?", JSON.stringify({ at: at || now(), m: (st.bg && st.bg.m) || [] }), id);
    } catch (e) {}
  }
  /** Lưu trạng thái máy, không đè cờ "nhân viên đã vào" vừa được ghi trong lúc máy đang nghĩ */
  const saveSt = (env, id, st) => run(env, "UPDATE chat_conv SET bot=? WHERE id=? AND COALESCE(bot,'') NOT LIKE '%\"why\":\"staff\"%'", JSON.stringify(st), id);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  /** Máy trả lời theo tình huống (chatbot.js); nhân viên trả lời là dừng */
  /* opt.thay: nhân viên đã vào nhưng quên trả lời quá lâu → máy trả lời thay (4.38.0) */
  async function botRun(env, c, text, cfg, opt) {
    const thay = !!(opt && opt.thay);
    c = await first(env, 'SELECT * FROM chat_conv WHERE id=?', c.id);
    const sx = selfXung(text);
    if (sx && !c.xung_m && sx !== c.xung) { await run(env, 'UPDATE chat_conv SET xung=? WHERE id=?', sx, c.id); c.xung = sx; }
    let st = {};
    // 4.9.3: khách nhắn dồn dập → chờ 3 giây, chỉ tin mới nhất trả lời (AI đọc cả các tin trước); không còn bỏ qua tin
    const lastIn = async () => ((await first(env, "SELECT MAX(id) i FROM chat_msg WHERE conv=? AND dir='in'", c.id)) || {}).i;
    const mine = await lastIn();
    await sleep(Math.min(3000, Math.max(500, 3000 - (now() - (c.last_in || 0)))));   // 4.95.0: tin đọc từ hộp thư Fanpage đã cũ vài giây thì khỏi chờ thêm
    if ((await lastIn()) !== mine) return;
    c = await first(env, 'SELECT * FROM chat_conv WHERE id=?', c.id);
    try { st = JSON.parse(c.bot || '{}') || {}; } catch (e) {}
    if (/^#\S+$/.test(text.trim())) return;   // khách bấm menu Zalo (#mua_hang...): Zalo OA tự trả lời
    if (thay) { for (const k of ['why', 'stop', 'ho', 'ho2', 'hp', 'hpAt']) delete st[k]; st.ai = Math.min(st.ai || 0, 10); }
    if (st.why !== 'staff' && await staffIn(env, c)) return;   // 4.36.0: nhân viên vừa trả lời thẳng trên Fanpage
    if (st.fu && now() - st.fu > 3 * H24) delete st.fu;
    if (st.qt && now() - st.qt.at > D7) { delete st.qt; delete st.qf; }
    const tI = nowInfo_(), closed = !openNow(cfg, tI);
    const o = { x: c.xung || '', nick: c.nick || guessName(c.name).nick, phone: !!findPhone(text), known: !!c.phone, closed, open: cfg.open, close: cfg.close };
    let r = null, t0 = now();
    const trc = short(c.assignee || await duty(env));
    if (st.why !== 'staff') r = bam(st, text, o, closed);   // khách bấm nút dưới thẻ sản phẩm (Báo giá mẫu 1, Gặp nhân viên)
    const key = r ? '' : cfg.aiOn !== false ? await kvGet(env, 'gemini_key') : '';
    // 4.9.0 AI trước; lỗi / tắt / khiếu nại → kịch bản cũ. Chỉ dừng khi nhân viên đã vào.
    if (key && st.why !== 'staff' && (st.ai || 0) < 25 && detectFlow(text) !== 'khieunai') {
      if (c.src === 'fb' && !(cfg.draft && !closed)) fbAction(env, c, 'typing_on');   // 4.10.0: khách thấy "đang soạn tin"
      try {
        const rows = (await all(env, 'SELECT id,dir,text,att,at FROM chat_msg WHERE conv=? ORDER BY id DESC LIMIT 30', c.id)).reverse().filter(m => !isSys(m.text));
        const curIn = rows.filter(m => m.dir === 'in').pop() || {};
        const prevAt = (rows.filter(m => m.id < (curIn.id || 0)).pop() || {}).at || 0;
        const back = !!(c.created && now() - c.created > H24 && (!prevAt || (curIn.at || now()) - prevAt > 12 * 3600e3) && rows.length > 1);
        const imgs = await inImgs(curIn);
        const dai = back || thay, hist = rows.slice(dai ? -30 : -16).map(m => ({ dir: m.dir, text: m.text || '' }));   // khách quay lại / trực thay: đọc dài hơn
        const a = await aiReply({ key, model: await kvGet(env, 'gemini_model'), hist, x: o.x, nick: o.nick, phone: o.known || o.phone, open: cfg.open, close: cfg.close, closed,
          teach: dayCon(cfg.teach, now()), ex: await staffEx(env), min: tI.min, back, ot: st.ot || 0, chk: st.chk || 0, staff: trc, maps: cfg.maps, hotline: cfg.hotline, imgs,
          src: c.src, np: !!st.np && !o.known, posts: await postsOf(env), ad: st.ad || '', shown: st.shown || [], cache: dmxC(env), more: /^xem mẫu khác$/i.test(text.trim()),
          hs: hoSo(st, c, now()), nay: nayTxt(now()), dai, thay });
        await aiLog(env, { c: c.id, q: text.slice(0, 80), hieu: a.need.hieu || '', pq: a.pq || '', n: a.src.length, err: a.err || '', ho: a.handoff ? 1 : 0, img: imgs.length, fix: a.fix.join(','), m: a.model || '', ms: now() - t0 });
        if (!thay && (await lastIn()) !== mine && now() - t0 < 40000) return;   // khách vừa nhắn thêm trong lúc máy nghĩ: để lượt của tin mới trả lời 1 lần cho đủ ý
        if (a.np) st.np = 1;
        if (a.need.sp) st.sp = a.need.sp;
        if (thay && a.need.xong) return;   // khách chỉ cảm ơn, không chờ gì
        st.mem = nhoKhach(st.mem, a.need, a.prods, now());
        if (a.gia || a.need.nsach) st.bg = { at: now(), m: mauHoi(st, Object.assign({}, a.need, { prods: a.prods, text })), ns: a.need.nsach || undefined };   // ô báo giá 1 chạm trong khung chat
        const hen = !!docHen(a.need.hen, now());
        if (a.handoff && !a.gia && !a.need.nsach && !a.need.nv && !a.need.kho && !/^Khách cần xem mẫu/.test(a.note)) await biLog(env, { c: c.id, q: clip(text, 200), note: clip(a.note, 120) });
        // khách hỏi giá lại trong lúc chờ nhân viên: lần 2 đáp, từ lần 3 không lặp câu "em báo bạn trực" nữa (vẫn nhắc nhân viên)
        if (a.gia) { st.hp = now() - (st.hpAt || 0) < 30 * 60000 ? (st.hp || 0) + 1 : 1; st.hpAt = now(); }
        if (a.gia && st.hp > 2) { st.stop = true; st.why = 'ai'; st.ho = st.ho || now(); r = { st, msgs: [], prods: [], handoff: st.hp === 3, note: a.note, ai: true }; }
        if (a.offtopic) st.ot = (st.ot || 0) + 1; else st.ot = 0;
        if (a.offtopic && st.ot > 4) { await saveSt(env, c.id, st); return; }   // khách trêu mãi: thôi không đáp
        if (!r && a.msgs.length) {
          st.ai = (st.ai || 0) + 1; st.k = st.k || 'ai'; st.step = Math.max(st.step || 0, 1);
          if (a.msgs.some(m => /kiểm tra[^.?!]*(báo|nhắn)/i.test(m))) st.chk = (st.chk || 0) + 1;
          let ho = a.handoff;
          if (ho) { st.stop = true; if (st.why === 'ai' && now() - (st.ho || 0) < 30 * 60000) ho = false; else { st.why = 'ai'; st.ho = now(); delete st.ho2; } }
          if (a.prods.length) { st.cards = a.prods.map(p => p.name.slice(0, 90)); st.shown = (st.shown || []).concat(a.prods.map(p => p.url)).slice(-20); }
          r = { st, msgs: a.msgs, prods: a.prods, handoff: ho, note: a.note, ai: true };
          if (a.sum) await run(env, 'UPDATE chat_conv SET sum=? WHERE id=?', clip(a.sum, 200), c.id);
          const tg = hen ? 'hen' : a.tag;
          if (tg && (!c.tag || (c.tag === 'tv' && tg === 'hen'))) await run(env, 'UPDATE chat_conv SET tag=?, tag_at=?, care=NULL WHERE id=?', tg, now(), c.id);
        }
      } catch (e) { console.error('chat ai', e && e.message); await aiLog(env, { c: c.id, q: text.slice(0, 80), err: String(e && e.message || e).slice(0, 160) }); }
    }
    if (thay && !(r && r.ai)) return;   // trực thay mà AI lỗi: không gửi kịch bản, giờ sau thử lại
    if (!r) r = nextReply(st, text, o);
    if (!r) return;
    if (!r.ai && !r.handoff && !r.urgent && askPrice(text)) { r.handoff = true; r.note = 'Khách hỏi giá'; r.st.bg = { at: now(), m: mauHoi(r.st, { sp: r.st.sp || '' }) }; if (r.st.why !== 'ai') { r.st.why = 'ai'; r.st.ho = now(); } }   // kịch bản dự phòng cũng chuyển nhân viên khi hỏi giá
    r.st.at = now();
    if (thay) {   // vẫn chưa ai trả lời thì mới gỡ cờ "nhân viên đã vào"
      const u = await run(env, "UPDATE chat_conv SET bot=json_remove(bot,'$.why','$.stop') WHERE id=? AND last_dir='in' AND wait_since>0", c.id);
      if (u && u.meta && u.meta.changes === 0) return;
      await qInc(env, ['thay']);
    }
    if (r.ai) await qInc(env, r.handoff ? ['ai', 'ho'] : ['ai']);
    if (r.handoff && ((await first(env, 'SELECT cho FROM chat_conv WHERE id=?', c.id)) || {}).cho !== 'dat') await notify(env, { kind: 'chat', title: (c.name || 'Khách') + ' cần nhân viên: ' + (r.note || 'máy chưa chắc câu trả lời'), body: text.slice(0, 200), url: '/#chat=' + c.id,
      staff: [...new Set([c.assignee || await duty(env)].concat(await tcIn(env)).filter(Boolean))], force: true, replace: true });
    await saveSt(env, c.id, r.st);
    if (!r.msgs.length) return capCho(env, c.id);
    if (r.urgent) await notify(env, { kind: 'chat', title: 'KHẨN: ' + (c.name || 'Khách') + ' phàn nàn qua ' + SRC[c.src], body: text.slice(0, 200), url: '/#chat=' + c.id, staff: await tcIn(env), admin: true, force: true, urgent: true });
    // 4.10.0 chế độ "máy soạn, người gửi": trong giờ chỉ soạn sẵn, nhân viên gửi; quá draftMin phút chưa ai gửi thì cron tự gửi
    if (cfg.draft && !closed && r.ai && !r.urgent) {
      await run(env, 'UPDATE chat_conv SET draft=? WHERE id=?', JSON.stringify({ msgs: r.msgs, prods: r.prods || [], at: now() }), c.id);
      await qInc(env, ['draft']);
      return;
    }
    if (now() - t0 < 1200) await sleep(1200 + Math.random() * 800);   // 4.8.4: trả lời nhanh (1–2 giây); AI đã mất thời gian thì gửi luôn
    await sendBot(env, c, r.msgs, r.prods || []);
    await capCho(env, c.id);   // máy trả lời trọn thì khách ra khỏi tab Chờ
  }
  /** Gửi các tin máy soạn (+ mẫu sản phẩm: ảnh + tên + link). Dừng nếu nhân viên đã vào. */
  async function sendBot(env, c, msgs, prods) {
    const stop = async () => /"why":"staff"/.test(((await first(env, 'SELECT bot FROM chat_conv WHERE id=?', c.id)) || {}).bot || '');
    if (await staffIn(env, c)) return;   // nhân viên vừa trả lời trên Fanpage trong lúc máy đang nghĩ
    for (let i = 0; i < msgs.length; i++) {
      if (await stop()) return;
      if (i) await sleep(900 + Math.random() * 600);
      await sendOut(env, c, { text: msgs[i], by: 'Tự động', auto: true });
    }
    prods = prods || [];
    if (prods.length && c.src === 'fb') {   // 4.36.0 Messenger: thẻ vuốt ngang + nút bấm; lỗi thì gửi ảnh + tên + link như cũ
      if (await stop()) return;
      await sleep(700);
      try { await fbCards(env, c, prods); return; } catch (e) { console.error('chat cards', e && e.message); }
    }
    for (const p of prods) {
      if (await stop()) return;
      await sleep(700);
      if (p.img) { try { await sendOut(env, c, { imgUrl: p.img, by: 'Tự động', auto: true }); } catch (e) { console.error('chat prod img', e && e.message); } }
      await sendOut(env, c, { text: p.name.replace(/\s+/g, ' ').slice(0, 90) + '\n' + p.url, by: 'Tự động', auto: true });
    }
  }
  /** Thẻ sản phẩm Messenger (generic template, 3 mẫu, khách xin thêm thì tối đa 5) + nút bấm dưới thẻ. Nút = quick reply: khách bấm là gửi chữ, đọc hộp thư cũng thấy (không cần webhook) */
  async function fbCards(env, c, prods) {
    const s = await secOf(env); if (!fbOn(s)) fail(400, 'Chưa kết nối Fanpage.');
    if (now() - (c.last_in || 0) > H24) fail(400, 'Quá 24 giờ.');
    const one = prods.length === 1, qr = prods.map((p, i) => one ? 'Báo giá mẫu này' : 'Báo giá mẫu ' + (i + 1)).concat('Xem mẫu khác', 'Gặp nhân viên');
    const els = prods.map((p, i) => { const e = { title: clip((one ? '' : 'Mẫu ' + (i + 1) + ': ') + p.name.replace(/\s+/g, ' '), 80), subtitle: 'Điện Máy Xanh 07 Lê Văn Hiến', default_action: { type: 'web_url', url: p.url }, buttons: [{ type: 'web_url', url: p.url, title: 'Xem chi tiết' }] }; if (p.img) e.image_url = p.img; return e; });
    const j = await (await fetch(GV + '/me/messages?access_token=' + encodeURIComponent(s.fb.pageToken), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      recipient: { id: c.uid }, messaging_type: 'RESPONSE',
      message: { attachment: { type: 'template', payload: { template_type: 'generic', image_aspect_ratio: 'square', elements: els } }, quick_replies: qr.map(t => ({ content_type: 'text', title: t, payload: t })) } }) })).json();
    if (!j.message_id) fail(400, fbErr(j));
    const text = prods.map((p, i) => (one ? '' : 'Mẫu ' + (i + 1) + ': ') + p.name.replace(/\s+/g, ' ').slice(0, 90) + '\n' + p.url).join('\n'), t = now();
    await run(env, 'INSERT INTO chat_msg(conv,mid,dir,text,att,at,by_) VALUES(?,?,?,?,?,?,?) ON CONFLICT(mid) DO UPDATE SET by_=excluded.by_, text=excluded.text, att=excluded.att',
      c.id, j.message_id, 'out', text, JSON.stringify(prods.filter(p => p.img).map(p => ({ t: 'image', url: p.img }))), t, 'Tự động');
    await run(env, "UPDATE chat_conv SET last_at=?, last_text=?, last_dir='out' WHERE id=?", t, clip(text, 200), c.id);
  }
  /** Khách bấm nút dưới thẻ sản phẩm → trả lời ngay, không cần AI ("Xem mẫu khác" thì để AI tìm mẫu mới) */
  function bam(st, text, o, closed) {
    const t = text.trim(), gia = /^báo giá mẫu (này|\d)$/i.exec(t), nv = /^gặp nhân viên$/i.test(t);
    if (!gia && !nv) return null;
    const ten = gia ? (st.cards || [])[gia[1] === 'này' ? 0 : +gia[1] - 1] || '' : '', ai = 'nhân viên bán hàng', khi = closed ? 'sáng mai' : 'ít phút nữa';
    st.stop = true; st.why = 'ai'; st.ho = now(); delete st.ho2; st.k = st.k || 'ai';
    if (gia) { st.hp = (st.hp || 0) + 1; st.hpAt = now(); st.bg = { at: now(), m: ten ? [ten] : (st.cards || []).slice(0, 5) }; }
    return { st, msgs: [fill(gia ? 'Dạ em báo ' + ai + ' nhắn giá mẫu này cho {x} ' + khi + ' nha.' : 'Dạ em báo ' + ai + ' nhắn {x} ' + khi + ' nha.', o.x, o.nick)], handoff: true, note: gia ? 'Khách hỏi giá' + (ten ? ': ' + ten : '') : 'Khách muốn gặp nhân viên' };
  }
  /** Facebook: nhân viên vừa trả lời thẳng trên Fanpage / Business Suite mà app chưa kịp đọc? (đọc 6 tin cuối của khách này ngay trước khi máy gửi) */
  async function staffIn(env, c) {
    if (c.src !== 'fb') return false;
    try {
      const s = await secOf(env); if (!fbOn(s) || c.cmt) return false;
      const j = await fbJ(GV + '/' + s.fb.pageId + '/conversations?platform=messenger&user_id=' + encodeURIComponent(c.uid) + '&fields=messages.limit(6){id,message,from,created_time}&access_token=' + encodeURIComponent(s.fb.pageToken));
      const ms = ((((j.data || [])[0] || {}).messages || {}).data || []).reverse();
      let hit = false;
      for (const m of ms) {
        const at = Date.parse(m.created_time);
        if (String((m.from || {}).id) !== String(s.fb.pageId) || !String(m.message || '').trim() || isSys(m.message) || isAuto(m.message)) continue;
        if (now() - at > 30 * 60000 || now() - at < 4000) continue;   // tin quá mới: có thể là tin máy vừa gửi chưa kịp lưu
        if (await first(env, 'SELECT id FROM chat_msg WHERE mid=?', m.id)) continue;
        const r = await ingest(env, { src: 'fb', uid: c.uid, mid: m.id, dir: 'out', text: m.message || '', att: [], at, by: 'Fanpage' });
        if (r && /"why":"staff"/.test((r.conv || {}).bot || '')) hit = true;
      }
      return hit;
    } catch (e) { console.error('chat staffIn', e && e.message); return false; }
  }
  /** Ảnh khách vừa gửi → base64 cho Gemini (tối đa 2 ảnh, 4 MB) */
  async function inImgs(m) {
    let att = []; try { att = JSON.parse((m && m.att) || '[]'); } catch (e) {}
    const out = [];
    for (const a of att.filter(a => a.t === 'image' && /^https:/.test(a.url || '')).slice(0, 2)) {
      try {
        const r = await fetch(a.url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) continue;
        const mime = (r.headers.get('content-type') || 'image/jpeg').split(';')[0];
        if (!/^image\//.test(mime)) continue;
        const u = new Uint8Array(await r.arrayBuffer()); if (u.length > 4 * 1024 * 1024) continue;
        let bin = ''; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
        out.push({ mime, data: btoa(bin) });
      } catch (e) {}
    }
    return out;
  }
  /** Câu nhân viên đã trả lời khách (để máy học giọng văn), cache 10 phút */
  let EX = { at: 0, l: [] };
  async function staffEx(env) {
    if (now() - EX.at < 600000) return EX.l;
    try {   // 4.36.0: học cả câu nhân viên trả lời thẳng trên Fanpage / Zalo OA (bỏ câu tự động)
      const L = await all(env, "SELECT m.text a, (SELECT i.text FROM chat_msg i WHERE i.conv=m.conv AND i.dir='in' AND i.id<m.id AND length(i.text)>3 ORDER BY i.id DESC LIMIT 1) q FROM (SELECT id,conv,text FROM chat_msg WHERE dir='out' AND by_ IS NOT NULL AND by_<>'Tự động' AND length(text) BETWEEN 20 AND 300 ORDER BY id DESC LIMIT 150) m");
      EX.l = L.filter(e => e.q && !isSys(e.a) && !isSys(e.q) && !isAuto(e.a) && !/^\[|\d{8,}|https?:/.test(e.a.replace(/[\s.-]/g, ''))).slice(0, 80);
    } catch (e) { EX.l = []; }
    EX.at = now(); return EX.l;
  }
  const setAd = (env, id, ad) => run(env, "UPDATE chat_conv SET bot=json_set(COALESCE(bot,'{}'),'$.ad',?) WHERE id=?", clip(ad, 300), id).catch(() => {});
  /** Đọc hộp thư: khách bấm từ quảng cáo → thử lấy tên quảng cáo trong tin mẫu Facebook tự chèn (không có thì thôi) */
  async function adCtx(env, s, c) {
    try {
      const j = await fbJ(GV + '/' + c.cid + '/messages?fields=id,from,attachments{generic_template},shares{link,name,description}&limit=10&access_token=' + encodeURIComponent(s.fb.pageToken));
      const L = [];
      for (const m of j.data || []) {
        for (const a of ((m.attachments || {}).data || [])) { const g = a.generic_template; if (g) L.push([g.title, g.subtitle].filter(Boolean).join(' · ')); }
        for (const x of ((m.shares || {}).data || [])) L.push([x.name, x.description].filter(Boolean).join(' · '));
      }
      const ad = L.filter(x => x && !/^Hãy gọi ngay/i.test(x)).pop() || '';
      await kvSet(env, 'chat_adlog', { at: now(), c: c.uid, ad: clip(ad, 300) });
      if (ad) await setAd(env, 'fb:' + c.uid, ad);
    } catch (e) { await kvSet(env, 'chat_adlog', { at: now(), c: c.uid, err: String(e.message || e).slice(0, 200) }); }
  }
  /** Bài đăng Fanpage 14 ngày gần nhất (cron đọc 30 phút/lần, kv chat_posts) để máy biết đang chạy món gì */
  async function postsOf(env) {
    const p = (await kvGet(env, 'chat_posts')) || {};
    return (p.items || []).filter(x => now() - x.at < 14 * H24).map(x => ({ t: x.t, d: new Date(x.at + 7 * 3600e3).toISOString().slice(5, 10).split('-').reverse().join('/') }));
  }
  async function fbPosts(env, s) {
    const p = (await kvGet(env, 'chat_posts')) || {};
    if (!fbOn(s) || now() - (p.try || 0) < 30 * 60000) return;
    p.try = now();
    try {
      const j = await fbJ(GV + '/' + s.fb.pageId + '/posts?fields=id,message,created_time&limit=15&access_token=' + encodeURIComponent(s.fb.pageToken));
      p.items = (j.data || []).filter(x => String(x.message || '').trim().length > 15).slice(0, 10).map(x => ({ id: x.id, t: clip(x.message.replace(/\s+/g, ' '), 400), at: Date.parse(x.created_time) }));
      p.at = now(); p.err = '';
    } catch (e) { p.err = String(e.message || e).slice(0, 200); }
    await kvSet(env, 'chat_posts', p);
  }
  /** Đếm chất lượng máy trả lời theo ngày (kv chat_q:<ngày>): ai, ho (chuyển NV), up, down, draft, dsent */
  async function qInc(env, ks) {
    try { const k = 'chat_q:' + nowInfo_().date, v = (await kvGet(env, k)) || {}; ks.forEach(x => { v[x] = (v[x] || 0) + 1; }); await kvSet(env, k, v); } catch (e) {}
  }
  /** Facebook: dấu "đang soạn tin" / đã xem */
  async function fbAction(env, c, act) {
    try { const s = await secOf(env); if (!fbOn(s) || now() - (c.last_in || 0) > H24) return;
      await fetch(GV + '/me/messages?access_token=' + encodeURIComponent(s.fb.pageToken), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient: { id: c.uid }, sender_action: act }) });
    } catch (e) {}
  }
  /** bản lưu kết quả tìm web ĐMX (kv dmx:<từ khoá>, dmx:p:<sản phẩm>): web treo thì vẫn có mẫu thật để gửi; dọn sau 7 ngày (cron 03:00) */
  const dmxC = env => ({ get: k => kvGet(env, 'dmx:' + k), set: (k, v) => kvSet(env, 'dmx:' + k, v) });
  /** nhật ký AI gần nhất (kv chat_ailog, 30 dòng) để kiểm tra máy có tra được web ĐMX không */
  async function aiLog(env, x) {
    try { const l = (await kvGet(env, 'chat_ailog')) || []; l.unshift(Object.assign({ at: now() }, x)); await kvSet(env, 'chat_ailog', l.slice(0, 30)); } catch (e) {}
  }
  /** Câu máy không trả lời được (kv chat_bi, 150 câu gần nhất) → gom vào Tự học tối Chủ nhật */
  async function biLog(env, x) {
    try { const l = (await kvGet(env, 'chat_bi')) || []; l.unshift(Object.assign({ at: now() }, x)); await kvSet(env, 'chat_bi', l.slice(0, 150)); } catch (e) {}
  }
  /** Giá nhân viên đã báo gần nhất theo mẫu (kv chat_gia): chỉ để điền sẵn cho nhân viên, máy không bao giờ tự dùng */
  async function giaCu(env, tens) {
    const g = (await kvGet(env, 'chat_gia')) || {}, out = {};
    tens.forEach(t => { const x = g[khoaTen(t)]; if (x && now() - x.at < 30 * H24) out[t] = { gia: giaTxt(x.gia), at: x.at, by: short(x.by) }; });
    return out;
  }
  async function giaLuu(env, items, by) {
    const g = (await kvGet(env, 'chat_gia')) || {};
    items.forEach(i => { g[khoaTen(i.ten)] = { gia: i.gia, at: now(), by }; });
    await kvSet(env, 'chat_gia', Object.fromEntries(Object.entries(g).sort((a, b) => b[1].at - a[1].at).slice(0, 80)));
  }

  /* ---------------- tự học mỗi tuần (4.38.0): tối Chủ nhật gom câu, ADMIN duyệt mới vào Dạy máy ---------------- */
  const hocOut = h => ({ at: (h && h.at) || 0, err: (h && h.err) || '', n: (h && h.n) || null, items: ((h && h.items) || []).filter(x => !x.st) });
  async function gomTuan(env, tuDong) {
    const key = await kvGet(env, 'gemini_key'), old = (await kvGet(env, 'chat_hoc')) || {}, from = now() - D7;
    if (!key) return old;
    const h = { d: nowInfo_().date, at: now(), err: '', items: (old.items || []).filter(x => !x.st).slice(0, 10) };
    old.d = h.d; await kvSet(env, 'chat_hoc', old);   // đánh dấu trước: lỗi thì không chạy lại mỗi phút
    const L = await all(env, "SELECT m.conv c, m.at at, m.text a, (SELECT i.text FROM chat_msg i WHERE i.conv=m.conv AND i.dir='in' AND i.id<m.id AND length(i.text)>3 ORDER BY i.id DESC LIMIT 1) q FROM (SELECT id,conv,at,text FROM chat_msg WHERE dir='out' AND by_ IS NOT NULL AND by_<>'Tự động' ORDER BY id DESC LIMIT 600) m WHERE m.at>?", from);
    const nv = L.filter(m => m.a && !isSys(m.a) && !isAuto(m.a)), cap = nv.filter(m => m.q && !isSys(m.q) && hocDuoc(m));
    const bi = ((await kvGet(env, 'chat_bi')) || []).filter(b => b.at > from && !nv.some(m => m.c === b.c && m.at > b.at && m.at - b.at < 2 * H24));
    const cfg = await cfgOf(env);
    try {
      const g = await gomHoc({ key, model: await kvGet(env, 'gemini_model'), cap, bi, teach: cfg.teach || '' });
      const co = new Set(h.items.map(x => khoaTen(x.q))), them = g.hoc.map(x => ({ q: x.q, a: x.a, src: x.src })).concat(g.bi.map(x => ({ q: x.q, a: '', n: x.n, src: [] }))).filter(x => !co.has(khoaTen(x.q)));
      h.items = h.items.concat(them.map(x => Object.assign({ id: rndStr(6) }, x))).slice(0, 20);
    } catch (e) { h.err = String(e && e.message || e).slice(0, 200); }
    h.n = { cap: cap.length, bi: bi.length };
    await kvSet(env, 'chat_hoc', h);
    if (tuDong && h.items.length) await notify(env, { kind: 'bot', title: 'Máy xin học ' + h.items.length + ' câu, chờ duyệt', body: h.items.slice(0, 3).map(x => x.q).join('\n'), url: '/#chathoc', admin: true, staff: [], replace: true });
    return h;
  }
  /** Zalo: gửi thẻ "Chia sẻ thông tin" – khách bấm là OA nhận tên + SĐT + địa chỉ (sự kiện user_submit_info) */
  async function zlAskInfo(env, c, by) {
    const s = await secOf(env); if (!zlOn(s)) fail(400, 'Chưa kết nối Zalo OA.');
    if (now() - (c.last_in || 0) > D7) fail(400, 'Đã quá 7 ngày từ tin cuối của khách, Zalo không cho gửi nữa.');
    const origin = s.zl.origin || 'https://dmx58250.nguyenmhuutho.workers.dev';
    // câu giải thích trước thẻ để khách yên tâm, không nghĩ là lừa đảo
    const why = fill('Dạ em gửi {x} thẻ chia sẻ số điện thoại của Zalo nha. {X} bấm Gửi là em nhận được số để gọi tư vấn, không cần gõ lại ạ. Thông tin chỉ cửa hàng Điện Máy Xanh 07 Lê Văn Hiến thấy thôi {x}.', c.xung || '', c.nick || '');
    await sendOut(env, c, { text: why, by, auto: true });
    await sleep(1500);
    const msg = { attachment: { type: 'template', payload: { template_type: 'request_user_info', elements: [{
      title: 'Điện Máy Xanh 07 Lê Văn Hiến', subtitle: 'Bấm để gửi số điện thoại cho cửa hàng, nhân viên gọi tư vấn và báo giá tốt nhất cho mình nha.', image_url: origin + '/icon-512.png' }] } } };
    const j = await (await fetch(ZO + '/v3.0/oa/message/cs', { method: 'POST', headers: { 'Content-Type': 'application/json', access_token: await zlToken(env, s) }, body: JSON.stringify({ recipient: { user_id: c.uid }, message: msg }) })).json();
    if (j.error !== 0) fail(400, zlErr(j));
    await run(env, 'INSERT INTO chat_msg(conv,mid,dir,text,att,at,by_) VALUES(?,?,?,?,?,?,?) ON CONFLICT(mid) DO NOTHING',
      c.id, j.data && j.data.message_id ? 'z' + j.data.message_id : null, 'out', '[Đã gửi thẻ xin chia sẻ số điện thoại]', '[]', now(), by || null);
  }

  /** Tên + ảnh đại diện khách (lần đầu nhắn) */
  const PTRY = {};
  async function profile(env, conv) {
    const s = await secOf(env);
    try {
      let name = '', av = '';
      if (conv.src === 'fb' && s.fb.pageToken) {
        const j = await (await fetch(GV + '/' + encodeURIComponent(conv.uid) + '?fields=name,profile_pic&access_token=' + encodeURIComponent(s.fb.pageToken))).json();
        name = j.name || ''; av = j.profile_pic || '';
      } else if (conv.src === 'zl' && s.zl.access) {
        const q = '?data=' + encodeURIComponent(JSON.stringify({ user_id: conv.uid })), hd = { headers: { access_token: s.zl.access } };
        let j = await (await fetch(ZO + '/v3.0/oa/user/detail' + q, hd)).json();
        if (j.error) { console.error('zalo user/detail', j.error, j.message); j = await (await fetch(ZO + '/v2.0/oa/getprofile' + q, hd)).json(); }   // app chưa đăng ký API v3 → dùng API v2.0
        if (j.error) console.error('zalo getprofile', j.error, j.message);
        const d = j.data || {}; name = d.display_name || d.user_alias || ''; av = d.avatar || (d.avatars && (d.avatars['240'] || d.avatars['120'])) || '';
        const si = d.shared_info || {};   // khách đã chia sẻ thông tin cho OA
        if (si.phone) await savePhone(env, conv, String(si.phone).replace(/^\+?84/, '0').replace(/\D/g, ''));
      }
      if (name || av) await run(env, 'UPDATE chat_conv SET name=COALESCE(NULLIF(?,\'\'),name), avatar=COALESCE(NULLIF(?,\'\'),avatar) WHERE id=?', clip(name, 120), clip(av, 1000), conv.id);
      if (name) await setGuess(env, conv.id, name);
      return name;
    } catch (e) { console.error('chat profile', e && e.message); return ''; }
  }

  /** Báo có tin mới: người trực (hoặc người đã nhận khách) + Trưởng ca đang ca + ADMIN (theo cài đặt loại tin) */
  async function onInbound(env, r) {
    const c = r.conv;
    let name = c.name;
    if (r.isNew || !name) name = (await profile(env, c)) || name;
    const cfg = await cfgOf(env);
    if (cfg.botOn && !r.cmt) { try { await botRun(env, c, r.text || c.last_text || '', cfg); } catch (e) { console.error('chat bot', e && e.message); } }
    if (!openNow(cfg)) {   // ngoài giờ: tự trả lời (nếu bật), không báo
      if (!cfg.botOn && cfg.awayOn && cfg.away && now() - (c.away_at || 0) > 12 * 3600e3) {
        try { await sendOut(env, c, { text: cfg.away, by: 'Tự động', auto: true }); await run(env, 'UPDATE chat_conv SET away_at=? WHERE id=?', now(), c.id); }
        catch (e) { console.error('chat away', e && e.message); }
      }
      return;
    }
    if (now() - (c.pushed || 0) < 120000 && c.unread > 1) return;   // khách nhắn liên tục: 2 phút báo 1 lần
    await run(env, 'UPDATE chat_conv SET pushed=? WHERE id=?', now(), c.id);
    const who = c.assignee || await duty(env);
    const staff = [...new Set([who].concat(await tcIn(env)).filter(Boolean))];
    await notify(env, {
      kind: 'chat', title: (name || 'Khách') + (r.cmt ? ' bình luận Fanpage' : ' nhắn ' + SRC[c.src]), body: c.last_text || '', url: '/#chat=' + c.id,
      staff, force: true, feed: false
    });
  }

  /* ---------------- gửi tin ---------------- */
  function dataUrlBlob(d) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(d || ''));
    if (!m) fail(400, 'Ảnh không hợp lệ.');
    const bin = atob(m[2]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn (tối đa 8 MB).');
    const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return { blob: new Blob([u], { type: m[1] }), ext: m[1].split('/')[1].replace('jpeg', 'jpg') };
  }
  function fbErr(j) {
    const e = j.error || {};
    if (e.code === 10 || e.error_subcode === 2018278 || e.error_subcode === 2018108) return 'Facebook chỉ cho trả lời trong 24 giờ kể từ tin cuối của khách. Hãy gọi điện nếu có số.';
    if (e.code === 190) return 'Mã Fanpage hết hạn hoặc bị thu hồi. ADMIN vào Cài đặt tin nhắn bấm Kết nối Fanpage lại.';
    if (e.code === 551 || e.error_subcode === 1545041) return 'Khách này hiện không nhận tin (đã chặn hoặc không còn liên lạc được).';
    return 'Facebook báo lỗi: ' + (e.message || 'không rõ');
  }
  async function fbSend(env, s, c, o) {
    const cfg = await cfgOf(env), age = now() - (c.last_in || 0);
    let base;
    if (age < H24) base = { messaging_type: 'RESPONSE' };
    else if (cfg.fbTag && age < D7) base = { messaging_type: 'MESSAGE_TAG', tag: 'HUMAN_AGENT' };
    else if (!c.cmt) fail(400, 'Đã quá ' + (cfg.fbTag ? '7 ngày' : '24 giờ') + ' từ tin cuối của khách, Facebook không cho trả lời nữa. Hãy gọi điện nếu có số.');
    const url = GV + '/me/messages?access_token=' + encodeURIComponent(s.fb.pageToken), ids = [];
    if (c.cmt) {   // khách mới bình luận, chưa nhắn Messenger → trả lời riêng qua bình luận (1 tin chữ, trong 7 ngày)
      if (!o.text) fail(400, 'Khách mới bình luận: tin đầu tiên phải là chữ (Facebook chưa cho gửi ảnh). Khách nhắn lại thì gửi ảnh được.');
      const j = await (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient: { comment_id: c.cmt }, message: { text: o.text } }) })).json();
      if (!j.message_id) fail(400, /already|once/i.test((j.error || {}).message || '') ? 'Bình luận này đã được trả lời riêng 1 lần. Chờ khách nhắn lại qua Messenger.' : fbErr(j));
      await run(env, 'UPDATE chat_conv SET cmt=NULL WHERE id=?', c.id);
      if (j.recipient_id && String(j.recipient_id) !== String(c.uid)) await fbMerge(env, c, String(j.recipient_id));
      return [{ mid: j.message_id, text: o.text, conv: 'fb:' + j.recipient_id }];
    }
    if (o.imgUrl) {
      const j = await (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ recipient: { id: c.uid }, message: { attachment: { type: 'image', payload: { url: o.imgUrl, is_reusable: true } } } }, base)) })).json();
      if (!j.message_id) fail(400, fbErr(j));
      ids.push({ mid: j.message_id, att: [{ t: 'image', url: o.imgUrl }] });
    }
    if (o.img) {
      const f = dataUrlBlob(o.img), fd = new FormData();
      fd.append('recipient', JSON.stringify({ id: c.uid }));
      fd.append('messaging_type', base.messaging_type); if (base.tag) fd.append('tag', base.tag);
      fd.append('message', JSON.stringify({ attachment: { type: 'image', payload: { is_reusable: false } } }));
      fd.append('filedata', f.blob, 'anh.' + f.ext);
      const j = await (await fetch(url, { method: 'POST', body: fd })).json();
      if (!j.message_id) fail(400, fbErr(j));
      ids.push({ mid: j.message_id, att: [{ t: 'image', url: '' }] });
    }
    if (o.text) {
      const j = await (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ recipient: { id: c.uid }, message: { text: o.text } }, base)) })).json();
      if (!j.message_id) fail(400, fbErr(j));
      ids.push({ mid: j.message_id, text: o.text });
    }
    return ids;
  }
  /** Bình luận lưu theo mã người bình luận; sau khi trả lời riêng Facebook báo mã Messenger → gộp về 1 cuộc trò chuyện */
  async function fbMerge(env, c, psid) {
    const to = 'fb:' + psid, ex = await first(env, 'SELECT id FROM chat_conv WHERE id=?', to);
    if (ex) {
      await run(env, 'UPDATE chat_msg SET conv=? WHERE conv=?', to, c.id);
      await run(env, "UPDATE chat_conv SET note=COALESCE(NULLIF(note,''),?), phone=COALESCE(NULLIF(phone,''),?), tag=COALESCE(tag,?) WHERE id=?", c.note || '', c.phone || '', c.tag || null, to);
      await run(env, 'DELETE FROM chat_conv WHERE id=?', c.id);
    } else {
      await run(env, 'UPDATE chat_conv SET id=?, uid=? WHERE id=?', to, psid, c.id);
      await run(env, 'UPDATE chat_msg SET conv=? WHERE conv=?', to, c.id);
    }
    c.id = to; c.uid = psid;
  }
  function zlErr(j) {
    const m = String(j.message || '');
    if (/interact|7 days|tương tác|48/i.test(m) || j.error === -213 || j.error === -230) return 'Zalo chỉ cho gửi tin tư vấn trong 7 ngày kể từ lúc khách nhắn (và có giới hạn số tin). Hãy gọi điện nếu có số.';
    if (j.error === -216 || j.error === -124 || /access.?token/i.test(m)) return 'Mã Zalo OA hết hạn. ADMIN vào Cài đặt tin nhắn bấm Kết nối Zalo OA lại.';
    return 'Zalo báo lỗi: ' + (m || j.error || 'không rõ');
  }
  async function zlSend(env, s, c, o) {
    if (now() - (c.last_in || 0) > D7) fail(400, 'Đã quá 7 ngày từ tin cuối của khách, Zalo không cho gửi tin tư vấn nữa. Hãy gọi điện nếu có số.');
    const tok = await zlToken(env, s);
    const msg = {};
    if (o.img) {
      const f = dataUrlBlob(o.img), fd = new FormData();
      fd.append('file', f.blob, 'anh.' + f.ext);
      const u = await (await fetch(ZO + '/v2.0/oa/upload/image', { method: 'POST', headers: { access_token: tok }, body: fd })).json();
      const aid = u.data && u.data.attachment_id;
      if (!aid) fail(400, zlErr(u));
      msg.attachment = { type: 'template', payload: { template_type: 'media', elements: [{ media_type: 'image', attachment_id: aid }] } };
    }
    if (o.imgUrl) msg.attachment = { type: 'template', payload: { template_type: 'media', elements: [{ media_type: 'image', url: o.imgUrl }] } };
    if (o.text) msg.text = o.text;
    const j = await (await fetch(ZO + '/v3.0/oa/message/cs', { method: 'POST', headers: { 'Content-Type': 'application/json', access_token: tok }, body: JSON.stringify({ recipient: { user_id: c.uid }, message: msg }) })).json();
    if (j.error !== 0 || !j.data) fail(400, zlErr(j));
    return [{ mid: j.data.message_id ? 'z' + j.data.message_id : null, text: o.text || '', att: o.img || o.imgUrl ? [{ t: 'image', url: o.imgUrl || '' }] : [] }];
  }
  /** 4.10.0: khách đã được trả lời / xong → xoá thẻ thông báo của khách đó (trừ tin khẩn) */
  async function clearNotif(env, id) {
    try {
      const L = await all(env, "SELECT id FROM notifs WHERE kind='chat' AND url=? AND (urgent=0 OR title LIKE ?)", '/#chat=' + id, DAT + '%');
      if (L.length) await env.DB.batch(L.flatMap(x => [env.DB.prepare('DELETE FROM nstat WHERE nid=?').bind(x.id), env.DB.prepare('DELETE FROM notifs WHERE id=?').bind(x.id)]));
    } catch (e) { console.error('chat clearNotif', e && e.message); }
  }
  /** Gửi tin cho khách + lưu. o: { text, img (dataURL), by } */
  async function sendOut(env, c, o) {
    const s = await secOf(env);
    let ids;
    if (c.src === 'fb') { if (!fbOn(s)) fail(400, 'Chưa kết nối Fanpage.'); ids = await fbSend(env, s, c, o); }
    else { if (!zlOn(s)) fail(400, 'Chưa kết nối Zalo OA.'); ids = await zlSend(env, s, c, o); }
    const t = now();
    for (const x of ids) {
      await run(env, 'INSERT INTO chat_msg(conv,mid,dir,text,att,at,by_) VALUES(?,?,?,?,?,?,?) ON CONFLICT(mid) DO UPDATE SET by_=excluded.by_',
        x.conv || c.id, x.mid, 'out', clip(x.text, 4000), JSON.stringify(x.att || []), t, o.by || null);
    }
    if (o.auto) await run(env, "UPDATE chat_conv SET last_at=?, last_text=?, last_dir='out' WHERE id=?", t, clip(o.text, 200) || '[Ảnh]', c.id);   // tự trả lời: khách vẫn tính là đang chờ
    else {
      await run(env, "UPDATE chat_conv SET last_at=?, last_text=?, last_dir='out', " + HET + ", unread=0 WHERE id=?", t, clip(o.text, 200) || '[Ảnh]', c.id);
      await clearNotif(env, c.id);
    }
  }

  /* ---------------- Zalo: mã truy cập ---------------- */
  async function zlTokenReq(s, form) {
    const r = await fetch(ZA + '/access_token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', secret_key: s.zl.appSecret }, body: new URLSearchParams(form).toString() });
    const j = await r.json().catch(() => ({}));
    if (!j.access_token) throw new Error('Zalo không cấp mã: ' + (j.error_description || j.message || j.error_name || j.error || r.status));
    return j;
  }
  async function zlSave(env, s, j) {
    s.zl.access = j.access_token; s.zl.refresh = j.refresh_token || s.zl.refresh;
    s.zl.exp = now() + (+j.expires_in || 90000) * 1000; s.zl.err = '';
    await saveSec(env, s);
  }
  async function zlRefresh(env, s) {
    if (!s.zl.refresh) throw new Error('Chưa có mã làm mới Zalo, cần Kết nối Zalo OA lại.');
    try { await zlSave(env, s, await zlTokenReq(s, { refresh_token: s.zl.refresh, app_id: s.zl.appId, grant_type: 'refresh_token' })); }
    catch (e) {
      s.zl.err = e.message; await saveSec(env, s);
      if (!s.zl.errSent || now() - s.zl.errSent > 6 * 3600e3) {
        s.zl.errSent = now(); await saveSec(env, s);
        await notify(env, { kind: 'err', title: 'Zalo OA mất kết nối', body: 'Vào Cài đặt tin nhắn khách › Zalo OA › Kết nối lại. ' + e.message, url: '/#chatcf', admin: true, staff: false });
      }
      throw e;
    }
  }
  async function zlToken(env, s) {
    if (!s.zl.access) fail(400, 'Chưa kết nối Zalo OA.');
    if ((s.zl.exp || 0) - now() < 120000) { try { await zlRefresh(env, s); } catch (e) { fail(400, 'Mã Zalo OA hết hạn, ADMIN cần Kết nối Zalo OA lại.'); } }
    return s.zl.access;
  }

  /* ---------------- Facebook: kết nối Fanpage ---------------- */
  async function fbJ(u, o) { const j = await (await fetch(u, o)).json().catch(() => ({})); if (j.error) throw new Error(j.error.message || 'Facebook báo lỗi'); return j; }
  /** Chọn Fanpage → lưu mã + đăng ký nhận tin (webhook của app + gắn app vào Fanpage) */
  async function fbConnect(env, s, page, origin) {
    s.fb.pageId = page.id; s.fb.pageName = page.name; s.fb.pageToken = page.access_token; s.fb.pages = null;
    if (!s.fb.verify) s.fb.verify = rndStr(18);
    await saveSec(env, s);
    return fbSubscribe(env, s, origin);
  }
  async function fbSubscribe(env, s, origin) {
    const out = { app: '', page: '', feed: '' };
    const base = 'messages,message_echoes,messaging_postbacks,messaging_referrals';
    const appSub = f => fbJ(GV + '/' + encodeURIComponent(s.fb.appId) + '/subscriptions', { method: 'POST', body: new URLSearchParams({
      object: 'page', callback_url: origin + '/api/fb/hook', fields: f, verify_token: s.fb.verify, include_values: 'true', access_token: s.fb.appId + '|' + s.fb.appSecret }) });
    const pageSub = f => fbJ(GV + '/' + encodeURIComponent(s.fb.pageId) + '/subscribed_apps', { method: 'POST', body: new URLSearchParams({ subscribed_fields: f, access_token: s.fb.pageToken }) });
    // thử nhận cả bình luận (feed); thiếu quyền thì chỉ nhận tin nhắn
    try { await appSub(base + ',feed'); await pageSub(base + ',feed'); out.app = out.page = out.feed = 'ok'; }
    catch (e) {
      out.feed = e.message;
      try { await appSub(base); out.app = 'ok'; } catch (e2) { out.app = e2.message; }
      try { await pageSub(base); out.page = 'ok'; } catch (e2) { out.page = e2.message; }
    }
    s.fb.sub = out; s.fb.subAt = now(); s.fb.subV = 3; await saveSec(env, s);
    return out;
  }
  /** Mã người dùng (ngắn hạn) → dài hạn → danh sách Fanpage (mã Fanpage lấy từ mã dài hạn không hết hạn) */
  async function fbPagesFromUser(s, userTok) {
    let tok = userTok;
    try {
      const j = await fbJ(GV + '/oauth/access_token?' + new URLSearchParams({ grant_type: 'fb_exchange_token', client_id: s.fb.appId, client_secret: s.fb.appSecret, fb_exchange_token: userTok }));
      if (j.access_token) tok = j.access_token;
    } catch (e) { /* có thể đã là mã dài hạn */ }
    const p = await fbJ(GV + '/me/accounts?fields=id,name,access_token&limit=50&access_token=' + encodeURIComponent(tok));
    return (p.data || []).filter(x => x.access_token);
  }
  const back = (url, msg) => Response.redirect(url.origin + '/?chat=' + encodeURIComponent(msg), 302);
  const FB_SCOPE = 'pages_show_list,pages_messaging,pages_manage_metadata,pages_read_engagement,pages_read_user_content';
  /** Nút "Cấp quyền đọc bình luận": thử mã mới trước (đọc bình luận + hộp thư), đạt mới thay mã đang chạy; không đạt thì giữ nguyên.
      Kết quả lần thử lưu ở chat_cpoll.gr {at, miss: quyền Facebook chưa cấp, err} (không lưu mã) để màn cài đặt ghi rõ thiếu gì */
  async function fbCmtGrant(env, s, pages, url, userTok) {
    const gr = { at: now(), miss: [], err: '' };
    try {
      const have = ((await fbJ(GV + '/me/permissions?limit=100&access_token=' + encodeURIComponent(userTok))).data || []).filter(x => x.status === 'granted').map(x => x.permission);
      gr.miss = FB_SCOPE.split(',').filter(x => have.indexOf(x) < 0);
    } catch (e) { /* không đọc được danh sách quyền thì dựa vào lần đọc thử bên dưới */ }
    const save = async o => { const st = (await kvGet(env, CPOLL)) || {}; await kvSet(env, CPOLL, Object.assign(st, o)); };
    const no = async m => { gr.err = String(m || '').slice(0, 200); await save({ gr }); return back(url, 'fbcmtno'); };
    const p = pages.find(x => String(x.id) === String(s.fb.pageId));
    if (!p) return no('Lần cho phép này chưa chọn Fanpage cửa hàng');
    const u = f => fbJ(GV + '/' + p.id + '/' + f + '&access_token=' + encodeURIComponent(p.access_token));
    try { await u('posts?fields=id,comments.limit(1){id,from,message}&limit=3'); } catch (e) { return no('Đọc bình luận: ' + e.message); }
    try { await u('conversations?fields=id&limit=1'); } catch (e) { return no('Đọc tin nhắn: ' + e.message); }
    const r = await fbConnect(env, s, p, url.origin);
    await save({ gr: null, tk: '', err: '', at: 0 });   // cron phút tới đọc ngay
    return back(url, r.app === 'ok' && r.page === 'ok' ? 'fbcmtok' : 'Đã có quyền bình luận nhưng đăng ký nhận tin lỗi: ' + (r.app !== 'ok' ? r.app : r.page));
  }

  async function fbCallback(env, url) {
    const s = await secOf(env), st = s.fbState || {};
    if (!st.v || st.v !== url.searchParams.get('state') || now() - st.t > 15 * 60000) return back(url, 'Phiên kết nối hết hạn, bấm Kết nối Fanpage lại.');
    if (url.searchParams.get('error')) return back(url, 'Đã huỷ kết nối Facebook.');
    try {
      const j = await fbJ(GV + '/oauth/access_token?' + new URLSearchParams({ client_id: s.fb.appId, client_secret: s.fb.appSecret, redirect_uri: url.origin + '/api/chat/fb/cb', code: url.searchParams.get('code') || '' }));
      const pages = await fbPagesFromUser(s, j.access_token);
      s.fbState = null;
      if (st.cmt && s.fb.pageId) { await saveSec(env, s); return await fbCmtGrant(env, s, pages, url, j.access_token); }
      if (!pages.length) { await saveSec(env, s); return back(url, 'Không thấy Fanpage nào. Khi cho phép nhớ chọn Fanpage cửa hàng.'); }
      if (pages.length === 1) { const r = await fbConnect(env, s, pages[0], url.origin); return back(url, r.app === 'ok' && r.page === 'ok' ? 'fbok' : 'Đã lưu Fanpage nhưng đăng ký nhận tin lỗi: ' + (r.app !== 'ok' ? r.app : r.page)); }
      s.fb.pages = pages; await saveSec(env, s);
      return back(url, 'fbpick');
    } catch (e) { return back(url, 'Facebook: ' + e.message); }
  }

  async function zlCallback(env, url) {
    const s = await secOf(env), st = s.zlState || {};
    if (!st.v || st.v !== url.searchParams.get('state') || now() - st.t > 15 * 60000) return back(url, 'Phiên kết nối hết hạn, bấm Kết nối Zalo OA lại.');
    const code = url.searchParams.get('code');
    if (!code) return back(url, 'Đã huỷ kết nối Zalo.');
    try {
      await zlSave(env, s, await zlTokenReq(s, { code, app_id: s.zl.appId, grant_type: 'authorization_code', code_verifier: st.cv }));
      s.zlState = null;
      try {
        const o = await (await fetch(ZO + '/v2.0/oa/getoa', { headers: { access_token: s.zl.access } })).json();
        if (o.data) { s.zl.oaId = String(o.data.oa_id || url.searchParams.get('oa_id') || ''); s.zl.oaName = o.data.name || ''; }
      } catch (e) {}
      if (!s.zl.oaId) s.zl.oaId = url.searchParams.get('oa_id') || '';
      await saveSec(env, s);
      return back(url, 'zlok');
    } catch (e) { return back(url, e.message); }
  }

  /* ---------------- webhook ---------------- */
  async function fbHook(env, req, url, ctx) {
    if (req.method === 'GET') {
      const s = await secOf(env);
      if (url.searchParams.get('hub.mode') === 'subscribe' && s.fb.verify && sameStr(url.searchParams.get('hub.verify_token'), s.fb.verify))
        return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
      return new Response('Forbidden', { status: 403 });
    }
    const raw = await req.text(), s = await secOf(env);
    const sig = (req.headers.get('X-Hub-Signature-256') || '').replace(/^sha256=/, '');
    if (!s.fb.appSecret || !sameStr(sig, await hmacHex(s.fb.appSecret, raw))) return new Response('Bad signature', { status: 403 });
    let b = {}; try { b = JSON.parse(raw); } catch (e) {}
    if (b.object !== 'page') return new Response('OK');
    const jobs = [];
    for (const e of b.entry || []) for (const ev of e.messaging || []) {
      const m = ev.message, pb = ev.postback;
      const rf = ev.referral || (m && m.referral) || (pb && pb.referral);   // khách bấm từ quảng cáo (chỉ có khi app Facebook đã Live)
      const ad = rf ? [((rf.ads_context_data || {}).ad_title || ''), rf.ref || ''].filter(Boolean).join(' · ') : '';
      if (ad && (ev.sender || {}).id) ctx.waitUntil(sleep(1500).then(() => setAd(env, 'fb:' + ev.sender.id, ad)));
      if (!m && !pb) continue;
      const echo = !!(m && m.is_echo), uid = String(echo ? (ev.recipient || {}).id : (ev.sender || {}).id || '');
      if (!uid || uid === s.fb.pageId) continue;
      const att = m ? (m.attachments || []).map(a => ({ t: m.sticker_id ? 'sticker' : a.type === 'fallback' ? 'link' : a.type, url: (a.payload || {}).url || '' })) : [];
      const text = m ? (m.text || '') : (pb.title || pb.payload || '');
      const own = echo && String(m.app_id || '') === String(s.fb.appId);
      jobs.push({ src: 'fb', uid, mid: m ? m.mid : 'pb:' + (ev.timestamp || now()) + ':' + uid, dir: echo ? 'out' : 'in', text, att, at: ev.timestamp, by: echo && !own ? 'Fanpage' : '', own });
    }
    // bình luận mới trên bài của Fanpage (field feed)
    for (const e of b.entry || []) for (const ch of e.changes || []) {
      const v = ch.value || {};
      if (ch.field !== 'feed' || v.item !== 'comment' || v.verb !== 'add' || !v.from || !v.comment_id) continue;
      if (String(v.from.id) === String(s.fb.pageId)) continue;
      jobs.push({ src: 'fb', uid: String(v.from.id), mid: 'c:' + v.comment_id, dir: 'in', text: v.message || '', name: v.from.name || '', cmt: v.comment_id,
        att: [{ t: 'comment', url: (v.post && v.post.permalink_url) || '' }].concat(v.photo ? [{ t: 'image', url: v.photo }] : []), at: v.created_time ? v.created_time * 1000 : now() });
    }
    ctx.waitUntil((async () => { for (const j of jobs) { try { const r = await ingest(env, j); if (r && j.dir === 'in') await onInbound(env, r); } catch (e) { console.error('fb hook', e); } } })());
    return new Response('EVENT_RECEIVED');
  }
  async function zlHook(env, req, url, ctx) {
    if (req.method !== 'POST') return new Response('OK');
    const raw = await req.text(), s = await secOf(env);
    let b = {}; try { b = JSON.parse(raw); } catch (e) {}
    const sig = (req.headers.get('X-ZEvent-Signature') || '').replace(/^mac=/, '');
    const mac = hex(await sha256(String(s.zl.appId || '') + raw + String(b.timestamp || '') + String(s.zl.oaSecret || '')));
    if (!s.zl.oaSecret || !sameStr(sig, mac)) return new Response('OK');   // sai chữ ký: bỏ qua (Zalo thử link webhook cũng cần 200)
    const ev = String(b.event_name || ''), m = b.message || {};
    if (ev === 'user_submit_info') {   // khách bấm thẻ "Chia sẻ thông tin"
      const uid = String((b.sender || {}).id || ''), inf = b.info || {};
      const ph = String(inf.phone || '').replace(/^\+?84/, '0').replace(/\D/g, '');
      const addr = [inf.address, inf.ward, inf.district, inf.city].filter(Boolean).join(', ');
      if (uid) ctx.waitUntil((async () => {
        try {
          const r = await ingest(env, { src: 'zl', uid, mid: 'zi:' + uid + ':' + (b.timestamp || now()), dir: 'in', text: 'Khách chia sẻ thông tin: ' + [inf.name, ph, addr].filter(Boolean).join(' · '), att: [], at: +b.timestamp || now() });
          if (!r) return;
          if (ph) await run(env, "UPDATE chat_conv SET phone=COALESCE(NULLIF(phone,''),?) WHERE id=?", ph, r.id);
          if (addr) await run(env, "UPDATE chat_conv SET note=CASE WHEN COALESCE(note,'') LIKE ? THEN note ELSE TRIM(COALESCE(note,'') || ' · Địa chỉ: ' || ?, ' ·') END WHERE id=?", '%' + addr + '%', addr, r.id);
          await botStop(env, r.id);
          const c = await getConv(env, r.id);
          await notify(env, { kind: 'chat', title: (c.name || 'Khách') + ' đã gửi SĐT qua Zalo', body: [ph, addr].filter(Boolean).join(' · '), url: '/#chat=' + c.id, staff: [...new Set([c.assignee || await duty(env)].concat(await tcIn(env)).filter(Boolean))], force: true, feed: false });
        } catch (e) { console.error('zl info', e); }
      })());
      return new Response('OK');
    }
    const inn = /^user_send_/.test(ev), out = /^oa_send_/.test(ev);
    if (inn || out) {
      const uid = String(inn ? (b.sender || {}).id : (b.recipient || {}).id || '');
      const att = (m.attachments || []).map(a => ({ t: a.type === 'gif' ? 'image' : a.type, url: (a.payload || {}).url || (a.payload || {}).thumbnail || '' }));
      let text = m.text || '';
      if (!text && ev === 'user_send_location') text = '[Vị trí]';
      const job = { src: 'zl', uid, mid: m.msg_id ? 'z' + m.msg_id : null, dir: inn ? 'in' : 'out', text, att, at: +b.timestamp || now(), by: out ? 'Zalo OA' : '' };
      if (uid) ctx.waitUntil((async () => { try { const r = await ingest(env, job); if (r && inn) await onInbound(env, r); } catch (e) { console.error('zl hook', e); } })());
    }
    return new Response('OK');
  }

  /* ---------------- lấy lịch sử cũ (kv chat_imp) ----------------
     Facebook: các cuộc trò chuyện cập nhật từ ngày `since` (mỗi khách tối đa 25 tin gần nhất – giới hạn của Facebook).
     Zalo: Zalo chặn đọc nội dung tin cũ từ máy chủ ngoài Việt Nam → chỉ lấy danh sách khách đã nhắn (tên, ảnh, SĐT nếu khách chia sẻ).
     Mỗi bước 1 khách FB hoặc 5 khách Zalo; trang Cài đặt gọi liên tục khi đang mở, cron mỗi phút làm tiếp nếu trang đóng.
     Khách cũ vào mục Đã xong, không nhắc, không báo. */
  const IMP = 'chat_imp';
  async function impStep(env) {
    await cols(env);
    const st = await kvGet(env, IMP);
    if (!st || st.st !== 'run') return st;
    if (st.lock && now() - st.lock < 25000) return st;
    st.lock = now(); await kvSet(env, IMP, st);
    const s = await secOf(env);
    try {
      if (!st.fb.end && fbOn(s)) await impFb(env, s, st);
      else if (!st.zl.end && zlOn(s)) await impZl(env, s, st);
      else { st.st = 'done'; st.fb.end = st.zl.end = true; }
      st.err = '';
    } catch (e) { st.err = String(e.message || e).slice(0, 200); st.fails = (st.fails || 0) + 1; if (st.fails > 20) st.st = 'done'; }
    st.lock = 0; st.at = now(); await kvSet(env, IMP, st);
    return st;
  }
  async function impConv(env, src, uid, o) {   // tạo khách cũ (Đã xong) nếu chưa có
    const id = src + ':' + uid;
    await run(env, "INSERT INTO chat_conv(id,src,uid,name,avatar,last_at,created,st,phone) VALUES(?,?,?,?,?,?,?, 'done', ?) ON CONFLICT(id) DO NOTHING",
      id, src, uid, clip(o.name, 120), clip(o.av, 1000) || null, o.at || 0, now(), o.phone || null);
    if (o.name) { await run(env, "UPDATE chat_conv SET name=? WHERE id=? AND (name IS NULL OR name='')", clip(o.name, 120), id); await setGuess(env, id, o.name); }
    if (o.av) await run(env, "UPDATE chat_conv SET avatar=? WHERE id=? AND (avatar IS NULL OR avatar='')", clip(o.av, 1000), id);
    return id;
  }
  async function impFb(env, s, st) {
    const f = st.fb, tok = encodeURIComponent(s.fb.pageToken);
    if (!f.q.length) {
      const u = f.next || (GV + '/' + s.fb.pageId + '/conversations?platform=messenger&fields=id,updated_time,participants&limit=25&access_token=' + tok);
      const j = await fbJ(u);
      let old = false;
      for (const c of j.data || []) {
        if (Date.parse(c.updated_time) < st.since) { old = true; break; }
        const p = ((c.participants || {}).data || []).find(x => String(x.id) !== String(s.fb.pageId));
        if (p) f.q.push([c.id, String(p.id), p.name || '']);
      }
      f.next = !old && j.paging && j.paging.next || '';
      if (!f.q.length) { f.end = true; return; }
    }
    const [cid, uid, name] = f.q.shift();
    const j = await fbJ(GV + '/' + cid + '/messages?fields=id,message,from,created_time,sticker,attachments{image_data,mime_type,name,file_url,video_data}&limit=25&access_token=' + tok);
    const msgs = (j.data || []).filter(m => Date.parse(m.created_time) >= st.since).reverse();
    let av = '';
    try { av = ((await (await fetch(GV + '/' + uid + '?fields=profile_pic&access_token=' + tok)).json()) || {}).profile_pic || ''; } catch (e) {}
    const id = await impConv(env, 'fb', uid, { name, av, at: msgs.length ? Date.parse(msgs[msgs.length - 1].created_time) : 0 });
    let ph = '';
    const stm = [];
    for (const m of msgs) {
      if (isSys(m.message)) continue;
      const out = String((m.from || {}).id) === String(s.fb.pageId);
      const att = ((m.attachments || {}).data || []).map(a => a.image_data ? { t: 'image', url: a.image_data.url } : a.video_data ? { t: 'video', url: a.video_data.url } : { t: 'file', url: a.file_url || '', name: a.name || '' });
      if (m.sticker) att.push({ t: 'sticker', url: m.sticker });
      if (!out) ph = findPhone(m.message) || ph;
      stm.push(env.DB.prepare('INSERT INTO chat_msg(conv,mid,dir,text,att,at,by_) VALUES(?,?,?,?,?,?,?) ON CONFLICT(mid) DO NOTHING')
        .bind(id, m.id, out ? 'out' : 'in', clip(m.message, 4000), JSON.stringify(att.slice(0, 10)), Date.parse(m.created_time), out ? 'Fanpage' : null));
    }
    if (stm.length) await env.DB.batch(stm);
    const last = msgs[msgs.length - 1];
    if (last) {
      const out = String((last.from || {}).id) === String(s.fb.pageId), at = Date.parse(last.created_time);
      const lastIn = [...msgs].reverse().find(m => String((m.from || {}).id) !== String(s.fb.pageId));
      await run(env, 'UPDATE chat_conv SET last_at=?, last_text=?, last_dir=?, last_in=MAX(COALESCE(last_in,0),?) WHERE id=? AND COALESCE(last_at,0)<=?',
        at, clip(last.message, 200) || '[Ảnh]', out ? 'out' : 'in', lastIn ? Date.parse(lastIn.created_time) : 0, id, at);
    }
    if (ph) await savePhone(env, { id }, ph);
    st.n.fb++;
  }
  async function impZl(env, s, st) {
    const z = st.zl, hd = { headers: { access_token: await zlToken(env, s) } };
    if (!z.q.length) {
      const j = await (await fetch(ZO + '/v3.0/oa/user/getlist?data=' + encodeURIComponent(JSON.stringify({ offset: z.off, count: 50, last_interaction_period: z.per })), hd)).json();
      if (j.error) throw new Error('Zalo: ' + j.message);
      const us = ((j.data || {}).users || []).map(u => String(u.user_id));
      z.q.push(...us); z.off += us.length;
      if (!us.length || z.off >= ((j.data || {}).total || 0)) z.last = true;
      if (!z.q.length) { z.end = true; return; }
    }
    for (const uid of z.q.splice(0, 5)) {
      const j = await (await fetch(ZO + '/v3.0/oa/user/detail?data=' + encodeURIComponent(JSON.stringify({ user_id: uid })), hd)).json();
      const d = j.data || {}; if (j.error) continue;
      const li = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(d.user_last_interaction_date || '');
      const at = li ? Date.UTC(+li[3], li[2] - 1, +li[1], 5) : 0;   // 12:00 giờ VN
      if (at && at < st.since - 864e5) continue;
      const si = d.shared_info || {};
      await impConv(env, 'zl', uid, { name: d.display_name || d.user_alias || si.name || '', av: d.avatar || (d.avatars && (d.avatars['240'] || d.avatars['120'])) || '', at,
        phone: si.phone ? String(si.phone).replace(/^\+?84/, '0').replace(/\D/g, '') : '' });
      st.n.zl++;
    }
    if (!z.q.length && z.last) z.end = true;
  }

  /* ---------------- đọc hộp thư Fanpage mỗi phút (4.15.0) ----------------
     App Facebook chưa được duyệt quyền pages_messaging (Advanced) thì webhook chỉ gửi tin của người có vai trò trong app,
     tin khách thật không về → mỗi phút đọc các cuộc trò chuyện vừa cập nhật qua mã Fanpage. Trùng tin với webhook: bỏ qua theo mid.
     Tin khách mới (< 10 phút) chạy như webhook (máy trả lời, báo người trực); tin cũ hơn chỉ lưu (vào Chờ trả lời). kv chat_poll {t} */
  const POLL = 'chat_poll';
  async function fbPoll(env, s) {
    if (!fbOn(s) || !s.fb.pageToken) return 0;
    const st = (await kvGet(env, POLL)) || {}, tok = encodeURIComponent(s.fb.pageToken);
    if (st.lock && now() - st.lock < 50000) return -1;   // lượt khác đang đọc
    let nIn = 0, ads = false; const viec = [];
    const since = (st.t || now() - 26 * 3600e3) - 120000;   // lần đầu: lấy lại tin bị lỡ 26 giờ qua; mỗi lần chồng 2 phút cho chắc
    st.lock = now(); await kvSet(env, POLL, st);
    try {
      let u = GV + '/' + s.fb.pageId + '/conversations?platform=messenger&fields=id,updated_time,participants&limit=25&access_token=' + tok, list = [];
      for (let pg = 0; u && pg < 3; pg++) {
        const j = await fbJ(u); let old = false;
        for (const c of j.data || []) {
          const ut = Date.parse(c.updated_time);
          if (ut < since) { old = true; break; }
          const p = ((c.participants || {}).data || []).find(x => String(x.id) !== String(s.fb.pageId));
          if (p) list.push({ cid: c.id, uid: String(p.id), name: p.name || '', ut });
        }
        u = !old && j.paging && j.paging.next || '';
      }
      list.sort((a, b) => a.ut - b.ut);
      const todo = list.slice(0, 12);   // giới hạn số lần gọi Facebook mỗi phút; còn lại phút sau làm tiếp
      let maxT = st.t || 0;
      for (const c of todo) {
        const j = await fbJ(GV + '/' + c.cid + '/messages?fields=id,message,from,created_time,sticker,attachments{image_data,mime_type,name,file_url,video_data}&limit=15&access_token=' + tok);
        const msgs = (j.data || []).filter(m => Date.parse(m.created_time) >= since - 600000).reverse();
        let lastIn = null; ads = false;
        for (const m of msgs) {
          const at = Date.parse(m.created_time), out = String((m.from || {}).id) === String(s.fb.pageId);
          if (out && / đã trả lời một quảng cáo/i.test(m.message || '') && now() - at < 3600e3) ads = true;
          if (out && now() - at < 5000) continue;   // tin cửa hàng vừa gửi: chờ app tự lưu (tránh tưởng nhân viên trả lời làm máy dừng), lần đọc sau xét lại
          if (await first(env, 'SELECT id FROM chat_msg WHERE mid=?', m.id)) continue;
          const att = ((m.attachments || {}).data || []).map(a => a.image_data ? { t: 'image', url: a.image_data.url } : a.video_data ? { t: 'video', url: a.video_data.url } : { t: 'file', url: a.file_url || '', name: a.name || '' });
          if (m.sticker) att.push({ t: 'sticker', url: m.sticker });
          try {
            const r = await ingest(env, { src: 'fb', uid: c.uid, mid: m.id, dir: out ? 'out' : 'in', text: m.message || '', att, at, by: out ? 'Fanpage' : '', name: c.name });
            if (r && !out) lastIn = now() - at < 600000 ? r : null;
            else if (r && out) lastIn = null;
          } catch (e) { console.error('fb poll ingest', e && e.message); }
        }
        if (lastIn && ads && !/"ad":/.test((lastIn.conv || {}).bot || '')) await adCtx(env, s, c);
        if (lastIn) { nIn++; viec.push(lastIn); }
        maxT = Math.max(maxT, c.ut);
      }
      st.t = todo.length < list.length ? maxT : Math.max(maxT, now() - 60000);
      st.err = ''; st.at = now(); st.n = (st.n || 0) + todo.length;
    } catch (e) { st.err = String(e.message || e).slice(0, 200); st.at = now(); }
    st.lock = 0; await kvSet(env, POLL, st);
    // 4.95.0: đọc xong nhả khoá ngay rồi máy mới trả lời, để lượt đọc 10 giây sau không phải đợi
    await Promise.all(viec.map(async (r, i) => { try { if (!i || !(await trong(env, { r: { id: r.id, isNew: r.isNew, text: r.text, cmt: r.cmt } }))) await dap(env, r); } catch (e) { console.error('fb poll inbound', e && e.message); } }));
    return nIn;
  }
  const dap = async (env, r) => { r.conv = (await first(env, 'SELECT * FROM chat_conv WHERE id=?', r.id)) || r.conv; if (r.conv) await onInbound(env, r); };
  /** Gọi lại chính Worker này (binding TU) để việc đó có riêng 50 lần gọi; null = không có binding */
  async function trong(env, b) {
    const k = env.TU ? ((await kvGet(env, 'line_sec')) || {}).k : ''; if (!k) return null;
    const r = await env.TU.fetch(new Request('https://trong/api/chat/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': k }, body: JSON.stringify(b) }));
    if (!r.ok) throw new Error('chat trong ' + r.status);
    return r.json();
  }
  /** Đọc hộp thư + trả lời ở lượt gọi riêng; không có binding thì làm tại chỗ */
  async function fbDoc(env, s) { const x = await trong(env, {}); return x ? +x.n || 0 : fbPoll(env, s); }
  /** Lần cập nhật mới nhất của hộp thư (1 lần gọi Facebook, không đụng dữ liệu) */
  async function fbPeek(s) {
    const j = await fbJ(GV + '/' + s.fb.pageId + '/conversations?platform=messenger&fields=updated_time&limit=1&access_token=' + encodeURIComponent(s.fb.pageToken));
    return Date.parse(((j.data || [])[0] || {}).updated_time) || 0;
  }
  /* 4.95.0: xem hộp thư 10 giây/lần suốt phút (trước là 15 giây và nghỉ hẳn sau khi trả lời 1 khách, nên khách nhắn qua lại phải đợi tới phút sau) */
  async function fbQuick(env, s, t0, seen) {
    if (!fbOn(s)) return;
    const m = nowInfo_().min; if (m < 390 && m > 30) return;   // 00:30–06:30 không cần
    const tach = !!env.TU, ps = [];
    for (const sec of [10, 20, 30, 40, 50]) {
      const w = t0 + sec * 1000 - now(); if (w < 0) continue;
      await sleep(w);
      try {
        const u = await fbPeek(s); if (u <= seen) continue;
        const cu = seen; seen = u;
        const p = fbDoc(env, s).then(n => { if (n < 0) seen = cu; return n; }).catch(e => { seen = cu; console.error('fb quick', e && e.message); return 0; });
        if (tach) ps.push(p); else if (await p) return;   // không tách lượt được: trả lời 1 khách rồi để phút sau (giới hạn số lần gọi)
      } catch (e) { console.error('fb quick', e && e.message); break; }
    }
    await Promise.all(ps);
  }

  /* 4.16.0: đọc bình luận Fanpage mỗi 2 phút (webhook feed cũng chỉ gửi bình luận của người có vai trò trong app).
     Cần quyền pages_read_user_content trong mã Fanpage; thiếu quyền thì ghi lỗi, 30 phút thử lại. kv chat_cpoll {t, at, err} */
  const CPOLL = 'chat_cpoll';
  async function fbCmtPoll(env, s) {
    if (!fbOn(s) || !s.fb.pageToken) return;
    const st = (await kvGet(env, CPOLL)) || {};
    const tk = hex(await sha256(s.fb.pageToken)).slice(0, 10);   // kết nối lại Fanpage (mã mới) → thử ngay, không chờ 30 phút
    if (st.at && st.tk === tk && now() - st.at < (st.err ? 30 * 60000 : 110000)) return;
    st.at = now(); st.tk = tk; await kvSet(env, CPOLL, st);
    const since = (st.t || now() - 3 * 3600e3) - 180000, tok = encodeURIComponent(s.fb.pageToken);
    try {
      const j = await fbJ(GV + '/' + s.fb.pageId + '/posts?fields=id,permalink_url,comments.order(reverse_chronological).limit(15){id,from,message,created_time,attachment}&limit=15&access_token=' + tok);
      const list = []; let nf = 0;
      for (const p of j.data || []) for (const c of ((p.comments || {}).data || [])) {
        const at = Date.parse(c.created_time);
        if (at >= since && !c.from) nf++;   // Facebook giấu tên người bình luận (app chưa Live)
        if (at < since || !c.from || String(c.from.id) === String(s.fb.pageId)) continue;
        list.push({ p, c, at });
      }
      list.sort((a, b) => a.at - b.at);
      let maxT = st.t || 0;
      for (const { p, c, at } of list) {
        maxT = Math.max(maxT, at);
        if (await first(env, 'SELECT id FROM chat_msg WHERE mid=?', 'c:' + c.id)) continue;
        const img = c.attachment && c.attachment.media && c.attachment.media.image && c.attachment.media.image.src;
        try {
          const r = await ingest(env, { src: 'fb', uid: String(c.from.id), mid: 'c:' + c.id, dir: 'in', text: c.message || '', name: c.from.name || '', cmt: c.id,
            att: [{ t: 'comment', url: p.permalink_url || '' }].concat(img ? [{ t: 'image', url: img }] : []), at });
          if (r && now() - at < 600000) await onInbound(env, r);
        } catch (e) { console.error('fb cmt ingest', e && e.message); }
      }
      st.t = Math.max(maxT, now() - 120000); st.err = ''; st.nf = nf; st.n = (st.n || 0) + list.length;
    } catch (e) { st.err = String(e.message || e).slice(0, 200); }
    await kvSet(env, CPOLL, st);
  }

  /* ---------------- cron mỗi phút ---------------- */
  async function cron(env) {
    const t0 = now(), s = await secOf(env);
    if (!fbOn(s) && !s.zl.access) return;
    let seen = 0;
    try { if (fbOn(s)) seen = await fbPeek(s); } catch (e) {}
    const chay = cronMain(env, s);
    if (env.TU && seen) { await Promise.all([chay, fbQuick(env, s, t0, seen)]); return; }
    const r = await chay;
    if (seen && !r.nIn && !r.de) await fbQuick(env, s, t0, seen);
  }
  async function cronMain(env, s) {
    let nIn = 0, de = false;
    if (s.zl.access && s.zl.refresh && (s.zl.exp || 0) - now() < 2 * 3600e3 && (!s.zl.tryAt || now() - s.zl.tryAt > 10 * 60000)) {
      s.zl.tryAt = now(); await saveSec(env, s);
      try { await zlRefresh(env, s); } catch (e) { console.error('zl refresh', e.message); }
    }
    try { await impStep(env); } catch (e) { console.error('chat imp', e.message); }
    try { nIn = Math.max(0, await fbDoc(env, s)); } catch (e) { console.error('fb poll', e && e.message); }
    try { await fbPosts(env, s); } catch (e) { console.error('fb posts', e && e.message); }
    if (!nIn) { try { de = await cronDe(env); } catch (e) { console.error('chat de', e && e.message); } }
    try { await fbCmtPoll(env, s); } catch (e) { console.error('fb cmt poll', e && e.message); }
    const cfg = await cfgOf(env), t = nowInfo_();
    if (!openNow(cfg, t)) return { nIn, de };
    await cols(env);
    try { await cronBot(env, cfg, t); } catch (e) { console.error('chat cronBot', e && e.message); }
    const openMs = Date.parse(t.date + 'T' + cfg.open + ':00+07:00');
    try { await choCu(env); await giaoKhach(env); await baoDat(env); } catch (e) { console.error('chat cho', e && e.message); }
    const wait = await all(env, "SELECT * FROM chat_conv WHERE wait_since IS NOT NULL AND st='open' AND wait_since>? ORDER BY wait_since", now() - D7);
    if (!wait.length) await env.DB.prepare("DELETE FROM notifs WHERE kind='chat' AND urgent=0 AND url='/#chat'").run().catch(() => {});   // 4.10.0: hết khách chờ → bỏ thẻ tổng
    // sáng: báo khách nhắn ngoài giờ đang chờ
    if ((await kvGet(env, 'chat_morn')) !== t.date) {
      await kvSet(env, 'chat_morn', t.date);
      const night = wait.filter(c => c.wait_since < openMs);
      if (night.length) {
        const staff = [...new Set([await duty(env)].concat(await tcIn(env)).filter(Boolean))];
        await notify(env, { kind: 'chat', title: night.length + ' khách đang chờ từ hôm trước', body: xepCho(night, cfg.fbTag, now()).slice(0, 6).map(c => (c.name || 'Khách') + ': ' + (TEN_CHO[c.cho] || 'Chờ').toLowerCase()).join('\n'), url: '/#chat', staff, force: true, replace: true });
      }
    }
    const r1 = [], r2 = [];
    for (const c of wait) {
      if (c.cho === 'dat' && (c.cho_at || 0) > now() - H24) continue;   // đơn đặt hàng có tin khẩn riêng
      const w = now() - Math.max(c.wait_since, openMs);
      if (!c.r1 && w >= cfg.r1 * 60000) r1.push(c);
      if (!c.r2 && w >= cfg.r2 * 60000) r2.push(c);
    }
    if (r1.length) {
      const d = await duty(env), by = {};
      r1.forEach(c => { const w = c.assignee || d || '@tc'; (by[w] = by[w] || []).push(c); });
      for (const w of Object.keys(by)) {
        const L = by[w], staff = w === '@tc' ? await tcIn(env) : [w];
        await notify(env, {
          kind: 'chat', title: (L.length === 1 ? (L[0].name || 'Khách') : L.length + ' khách') + ' chờ quá ' + cfg.r1 + ' phút chưa trả lời',
          body: L.slice(0, 6).map(c => (c.name || 'Khách') + ': ' + (c.last_text || '')).join('\n'), url: '/#chat' + (L.length === 1 ? '=' + L[0].id : ''),
          staff, force: true, admin: w === '@tc' ? true : false, replace: true
        });
      }
      await env.DB.batch(r1.map(c => env.DB.prepare('UPDATE chat_conv SET r1=? WHERE id=?').bind(now(), c.id)));
    }
    if (r2.length) {
      const d = await duty(env);
      await notify(env, {
        kind: 'chat', title: r2.length + ' khách chờ quá ' + cfg.r2 + ' phút chưa ai trả lời',
        body: r2.slice(0, 6).map(c => (c.name || 'Khách') + ' (' + SRC[c.src] + ')' + (c.assignee || d ? ' · trực: ' + short(c.assignee || d) : '')).join('\n'), url: '/#chat',
        staff: await tcIn(env), force: true, admin: true, replace: true
      });
      await env.DB.batch(r2.map(c => env.DB.prepare('UPDATE chat_conv SET r2=? WHERE id=?').bind(now(), c.id)));
    }
    return { nIn, de };
  }

  /** Khách đang chờ từ trước bản 4.95.0 chưa có lý do → xét dần, 5 khách mỗi phút */
  async function choCu(env) { for (const c of await all(env, "SELECT id FROM chat_conv WHERE wait_since>0 AND st='open' AND cho IS NULL ORDER BY wait_since DESC LIMIT 5")) await capCho(env, c.id); }

  /** 4.38.0: khách xem giá xong im → hôm sau hỏi lại đúng 1 câu, mời ghé xem máy (Facebook sắp hết 24 giờ thì hỏi tối cùng ngày) */
  async function hoiLai(env, cfg, t) {
    if (cfg.fu === false || !cfg.botOn || t.min % 5 || t.min > toMin(cfg.close) - 30) return;
    let n = 0;
    for (const c of await all(env, "SELECT * FROM chat_conv WHERE last_dir='out' AND st='open' AND last_in>? AND COALESCE(tag,'') NOT IN ('chot','ko','hen') AND bot LIKE '%\"qt\":{%' AND bot NOT LIKE '%\"qf\":%' ORDER BY last_at LIMIT 60", now() - D7)) {
      const st = stOf(c); if (st.why === 'ai') continue;   // đang chờ nhân viên trả lời
      const g = gioHoi({ at: c.last_at, lastIn: c.last_in || 0, src: c.src, open: toMin(cfg.open), close: toMin(cfg.close) });
      if (g && now() < g) continue;
      await run(env, "UPDATE chat_conv SET bot=json_set(bot,'$.qf',?) WHERE id=?", now(), c.id);   // chỉ xét 1 lần mỗi lần báo giá
      if (!g || now() - (c.last_in || 0) > (c.src === 'fb' ? 23.8 * 3600e3 : D7 - 3600e3)) continue;
      const L = (await all(env, "SELECT text FROM chat_msg WHERE conv=? AND dir='in' ORDER BY id DESC LIMIT 4", c.id)).map(x => x.text);
      if (thoiHoi(L) || await staffIn(env, c)) continue;
      const hq = new Date(c.last_at + 7 * 3600e3).toISOString().slice(0, 10) !== t.date;
      try { await sendOut(env, c, { text: cauHoiLai({ sp: st.sp || (st.mem && st.mem.sp) || '', homQua: hq, close: cfg.close, x: c.xung || '', nick: c.nick || guessName(c.name).nick, v: Math.floor(now() / 6e4 / 5) }), by: 'Tự động', auto: true }); await qInc(env, ['fg']); } catch (e) { console.error('chat hoi lai', e && e.message); }
      if (++n >= 5) break;
    }
  }
  /** 4.38.0: nhân viên đã vào (máy đang dừng) mà khách nhắn tiếp quá cfg.thay giờ không ai trả lời → máy tiếp lại */
  async function trucThay(env, cfg) {
    const gio = cfg.thay == null ? 12 : +cfg.thay; if (!gio || !cfg.botOn || cfg.aiOn === false || !(await kvGet(env, 'gemini_key'))) return;
    let n = 0;
    for (const c of await all(env, "SELECT * FROM chat_conv WHERE wait_since>0 AND wait_since<? AND st='open' AND last_dir='in' AND last_in>? AND cmt IS NULL AND COALESCE(tag,'') NOT IN ('chot','ko') AND bot LIKE '%\"why\":\"staff\"%' ORDER BY wait_since LIMIT 40", now() - gio * 3600e3, now() - D7)) {
      const st = stOf(c);
      if (st.tk === c.wait_since || now() - (st.tt || 0) < 3600e3 || now() - c.last_in > (c.src === 'fb' ? 23.5 * 3600e3 : D7 - 3600e3) || now() - c.last_in < 10 * 60000) continue;
      const L = (await all(env, "SELECT text,att FROM chat_msg WHERE conv=? AND dir='in' AND at>=? ORDER BY id DESC LIMIT 6", c.id, c.wait_since)).reverse(), tx = (L[L.length - 1] || {}).text || '';
      const bo = L.every(m => khoiDap(m.text) && !/"t":"image"/.test(m.att || '')) || L.some(m => detectFlow(m.text || '') === 'khieunai' || daLienHe(m.text || '')) || now() - c.wait_since > 36 * 3600e3;   // chỉ cảm ơn, nhân viên đã liên hệ, chờ quá 1 ngày rưỡi: thôi · phàn nàn: để người trả lời
      await run(env, "UPDATE chat_conv SET bot=json_set(bot,?,?) WHERE id=?", bo ? '$.tk' : '$.tt', bo ? c.wait_since : now(), c.id);
      if (bo) continue;
      await botRun(env, c, tx, cfg, { thay: 1 });
      if (++n >= 2) break;
    }
  }

  /** 4.10.0: bản máy soạn quá hạn → tự gửi · chuyển NV 10 phút chưa ai vào → xin lỗi khách + nhắc lại · khách hẹn qua xem / đã chốt → chăm sóc */
  async function cronBot(env, cfg, t) {
    // máy soạn sẵn mà nhân viên chưa gửi sau draftMin phút
    for (const c of await all(env, "SELECT * FROM chat_conv WHERE draft IS NOT NULL AND draft<>'' LIMIT 20")) {
      let d = null; try { d = JSON.parse(c.draft); } catch (e) {}
      if (!d || now() - (d.at || 0) < (cfg.draftMin || 3) * 60000) continue;
      await run(env, 'UPDATE chat_conv SET draft=NULL WHERE id=?', c.id);
      if (!c.wait_since || /"why":"staff"/.test(c.bot || '')) continue;   // nhân viên đã trả lời
      try { await sendBot(env, c, d.msgs || [], d.prods || []); await qInc(env, ['dsent']); } catch (e) { console.error('chat draft', e && e.message); }
    }
    // chuyển nhân viên quá 10 phút chưa ai trả lời
    for (const c of await all(env, "SELECT * FROM chat_conv WHERE wait_since>0 AND st='open' AND bot LIKE '%\"why\":\"ai\"%' LIMIT 30")) {
      let st = {}; try { st = JSON.parse(c.bot || '{}'); } catch (e) {}
      if (!st.ho || st.ho2 || c.cho === 'dat' && (c.nhan || 0) >= (c.cho_at || 0) || now() - st.ho < 10 * 60000 || now() - st.ho > 3 * 3600e3) continue;
      st.ho2 = now(); await run(env, 'UPDATE chat_conv SET bot=? WHERE id=?', JSON.stringify(st), c.id);
      const x = c.xung === 'chi' ? 'chị' : c.xung === 'anh' ? 'anh' : 'mình';
      try { await sendOut(env, c, { text: 'Dạ em xin lỗi đã để ' + x + ' chờ lâu ạ. Em đã nhắc lại nhân viên bán hàng nhắn ' + x + ' ngay, ' + x + ' đợi em thêm chút nha.', by: 'Tự động', auto: true }); } catch (e) {}
      if (c.cho !== 'dat') await notify(env, { kind: 'chat', title: (c.name || 'Khách') + ' chờ nhân viên đã 10 phút', body: c.sum || c.last_text || '', url: '/#chat=' + c.id,
        staff: [...new Set([c.assignee || await duty(env)].concat(await tcIn(env)).filter(Boolean))], force: true });
    }
    // 4.36.0 khách im sau câu hỏi / mẫu máy gửi: nhắn lại 1 lần sau 3 giờ (trong giờ mở cửa, còn hạn 24 giờ; nhân viên đã vào, đang chờ báo giá thì thôi)
    if (cfg.fu !== false && cfg.botOn && t.min % 10 === 0 && t.min >= Math.max(toMin(cfg.open) + 30, 480) && t.min <= toMin(cfg.close) - 60) {
      for (const c of await all(env, "SELECT * FROM chat_conv WHERE last_dir='out' AND st='open' AND last_in<? AND last_in>? AND COALESCE(tag,'') NOT IN ('chot','ko','hen') AND bot LIKE '%\"ai\":%' AND bot NOT LIKE '%\"why\":%' AND bot NOT LIKE '%\"fu\":%' AND bot NOT LIKE '%\"qt\":%' LIMIT 5", now() - 3 * 3600e3, now() - 22 * 3600e3)) {
        let st = {}; try { st = JSON.parse(c.bot || '{}'); } catch (e) {}
        const l = await first(env, "SELECT text,by_ FROM chat_msg WHERE conv=? ORDER BY at DESC, id DESC LIMIT 1", c.id);
        st.fu = now(); await saveSt(env, c.id, st);   // chỉ xét 1 lần mỗi khách
        if (!l || l.by_ !== 'Tự động' || st.ot || !/\?|dienmayxanh\.com/.test(l.text || '') || await staffIn(env, c)) continue;
        const o = { x: c.xung || '', nick: c.nick || guessName(c.name).nick }, sp = clip(st.sp, 40).toLowerCase();
        const L = sp ? ['Dạ {xt} ơi, {x} còn tìm ' + sp + ' không ạ? Cần em so giúp mẫu nào {x} nhắn em nha.', 'Dạ {xt} ơi, {x} chọn được ' + sp + ' chưa ạ? Còn phân vân thì nhắn em tư vấn thêm nha.']
          : ['Dạ {xt} ơi, {x} còn cần em tư vấn món nào không ạ? {X} nhắn em lúc nào cũng được nha.'];
        try { await sendOut(env, c, { text: fill(L[Math.floor(Math.random() * L.length)], o.x, o.nick), by: 'Tự động', auto: true }); await qInc(env, ['fu']); } catch (e) { console.error('chat fu', e && e.message); }
      }
    }
    try { await hoiLai(env, cfg, t); } catch (e) { console.error('chat hoiLai', e && e.message); }
    try { await trucThay(env, cfg); } catch (e) { console.error('chat trucThay', e && e.message); }
    if (t.min >= Math.min(1200, toMin(cfg.close) - 30) && new Date(t.date + 'T00:00:00Z').getUTCDay() === 0 && ((await kvGet(env, 'chat_hoc')) || {}).d !== t.date) { try { await gomTuan(env, true); } catch (e) { console.error('chat hoc', e && e.message); } }
    // 1 lần mỗi ngày (sau 09:30): khách hẹn qua xem từ hôm qua → nhắc gọi lại; khách đã chốt 3 ngày → hỏi thăm
    if (t.min < 570 || (await kvGet(env, 'chat_care')) === t.date) return;
    await kvSet(env, 'chat_care', t.date);
    const d0 = Date.parse(t.date + 'T00:00:00+07:00'), staff = [...new Set([await duty(env)].concat(await tcIn(env)).filter(Boolean))];
    const hen = (await all(env, "SELECT * FROM chat_conv WHERE tag='hen' AND tag_at<? AND tag_at>? AND COALESCE(care,0)=0", d0, d0 - 45 * H24)).filter(c => {   // có lịch hẹn thì tính từ ngày hẹn
      const m = stOf(c).mem, h = m && m.hen, x = Math.max(c.tag_at, h ? Date.parse(h.d + 'T12:00:00+07:00') : 0); return x < d0 && x > d0 - 3 * H24; });
    if (hen.length) {
      await notify(env, { kind: 'chat', title: hen.length + ' khách hẹn qua xem, nên gọi hỏi lại', body: hen.slice(0, 6).map(c => (c.name || 'Khách') + (c.phone ? ' ' + c.phone : '') + (c.sum ? ': ' + c.sum : '')).join('\n'), url: '/#chat', staff, force: true });
      await env.DB.batch(hen.map(c => env.DB.prepare('UPDATE chat_conv SET care=1 WHERE id=?').bind(c.id)));
    }
    if (cfg.care === false) return;
    const sold = await all(env, "SELECT * FROM chat_conv WHERE tag='chot' AND tag_at<? AND tag_at>? AND COALESCE(care,0)=0", now() - 3 * H24, now() - 6 * H24);
    const call = [];
    for (const c of sold) {
      await run(env, 'UPDATE chat_conv SET care=2 WHERE id=?', c.id);
      const can = c.src === 'zl' ? now() - (c.last_in || 0) < D7 - 3600e3 : now() - (c.last_in || 0) < H24 - 3600e3;
      const x = c.xung === 'chi' ? 'chị' : c.xung === 'anh' ? 'anh' : 'anh/chị';
      if (can) { try { await sendOut(env, c, { text: 'Dạ em chào ' + x + (c.nick ? ' ' + c.nick : '') + ', em là Điện Máy Xanh 07 Lê Văn Hiến. Sản phẩm ' + x + ' mua bên em mấy hôm nay dùng ổn không ạ? Có gì cần hỗ trợ giao lắp, hướng dẫn sử dụng ' + x + ' cứ nhắn em nha.', by: 'Tự động', auto: true }); continue; } catch (e) {} }
      if (c.phone) call.push(c);
    }
    if (call.length) await notify(env, { kind: 'chat', title: call.length + ' khách đã mua 3 ngày, gọi hỏi thăm', body: call.slice(0, 6).map(c => (c.name || 'Khách') + ' ' + c.phone).join('\n'), url: '/#chat', staff, force: true });
  }

  /* ---------------- bộ đề kiểm tra máy (chatde.js) – kv chat_de {ver, st, i, res, at, auto} ----------------
     Tự chạy 1 lần mỗi khi BOT_VER tăng (3 câu mỗi phút, chỉ khi không có khách đang chờ) hoặc khi ADMIN bấm Chấm. Không gửi cho ai. */
  const newDe = auto => ({ ver: BOT_VER, st: 'run', i: 0, res: [], at: now(), auto: !!auto });
  async function deStep(env, n) {
    const st = (await kvGet(env, 'chat_de')) || null;
    if (!st || st.st !== 'run' || (st.lock && now() - st.lock < 60000)) return st;
    const key = await kvGet(env, 'gemini_key'); if (!key) return st;
    st.lock = now(); await kvSet(env, 'chat_de', st);
    const o = { key, nay: nayTxt(now()), model: await kvGet(env, 'gemini_model'), teach: dayCon((await cfgOf(env)).teach, now()), ex: await staffEx(env), cache: dmxC(env) };
    const L = []; for (let k = st.i; k < Math.min(st.i + n, DE.length); k++) L.push(k);
    const R = await Promise.all(L.map(k => chamCau(k, o)));
    st.res.push(...R); st.i += L.length; st.lock = 0; st.at = now();
    if (st.res.filter(x => x.loi).length >= 6) { st.st = 'done'; st.err = 'Gemini đang hết lượt, chấm lại sau.'; }
    if (st.i >= DE.length) st.st = 'done';
    await kvSet(env, 'chat_de', st);
    const sai = st.res.filter(x => !x.ok).length;
    if (st.st === 'done' && st.auto && sai) await notify(env, { kind: 'chat', title: 'Chấm máy trả lời: đạt ' + (st.res.length - sai) + '/' + st.res.length + ' câu', body: st.err || 'Bot tin nhắn khách › Máy trả lời › Xem kết quả.', url: '/#chatcf', admin: true, staff: [], replace: true });
    return st;
  }
  async function cronDe(env) {
    let st = await kvGet(env, 'chat_de');
    if (!st || st.ver !== BOT_VER) { st = newDe(true); await kvSet(env, 'chat_de', st); }
    if (st.st !== 'run') return false;
    await deStep(env, 3); return true;
  }
  const deOut = st => st ? { st: st.st, i: st.i, n: DE.length, at: st.at, ok: st.res.filter(x => x.ok).length, err: st.err || '', res: st.res } : { st: '', i: 0, n: DE.length, ok: 0, res: [] };

  /* ---------------- trang ---------------- */
  const convOut = c => { const b = stOf(c); return ({ id: c.id, src: c.src, name: c.name || '', av: c.avatar || '', at: c.last_at, text: isSys(c.last_text) ? '' : c.last_text || '', dir: c.last_dir || '', lastIn: c.last_in || 0,
    wait: c.wait_since || 0, cho: c.wait_since ? c.cho || 'cho' : '', itx: c.in_text || '', nhan: c.nhan || 0, unread: c.unread || 0, who: c.assignee || '', st: c.st, note: c.note || '', phone: c.phone || '',
    xung: c.xung || '', xungM: !!c.xung_m, nick: c.nick || '', bot: /"stop"/.test(c.bot || '') ? 'off' : c.bot ? 'on' : '', tag: c.tag || '', lead: !!c.lead, cmt: !!c.cmt,
    sum: c.sum || '', draft: (() => { try { return c.draft ? JSON.parse(c.draft) : null; } catch (e) { return null; } })(),
    hs: hoSo(b, null, now(), true), bg: b.bg && now() - b.bg.at < 2 * H24 ? { at: b.bg.at, m: b.bg.m || [], ns: b.bg.ns || '' } : null, cards: (b.cards || []).slice(0, 5) }); };
  const msgOut = m => { let att = []; try { att = JSON.parse(m.att || '[]'); } catch (e) {} return { id: m.id, dir: m.dir, text: m.text || '', att, at: m.at, by: m.by_ || '', rate: m.rate || 0 }; };
  async function getConv(env, id) { const c = await first(env, 'SELECT * FROM chat_conv WHERE id=?', String(id || '')); if (!c) fail(404, 'Không tìm thấy cuộc trò chuyện.'); return c; }

  /** Thêm 1 dòng vào ô Dạy máy */
  async function dayMay(env, dong) {
    const cf = Object.assign({}, (await kvGet(env, 'chat_cfg')) || {}), t = ((cf.teach || '').trim() + '\n' + dong).trim();
    if (t.length > DAY_MAX) fail(400, 'Ô Dạy máy đã đầy, vào Bot tin nhắn khách bớt vài dòng cũ.');
    cf.teach = t; await kvSet(env, 'chat_cfg', cf);
  }
  /** Chuyển khách sang danh sách Khách hàng của Tờ rơi (tr_doc col lead) – cần SĐT; trùng SĐT thì báo */
  async function toLead(env, c, s) {
    const phone = String(c.phone || '').replace(/\D/g, '');
    if (!/^0[35789]\d{8}$/.test(phone)) fail(400, 'Cần số điện thoại di động của khách (10 số) trước khi chuyển.');
    if (c.lead) fail(400, 'Khách này đã chuyển sang Khách hàng rồi.');
    const dup = await first(env, "SELECT id FROM tr_doc WHERE col='lead' AND d IS NOT NULL AND json_extract(d,'$.phone')=? LIMIT 1", phone);
    if (dup) { await run(env, 'UPDATE chat_conv SET lead=? WHERE id=?', dup.id, c.id); fail(400, 'Số ' + phone + ' đã có trong Khách hàng (Tờ rơi).'); }
    let p = ''; try { p = (JSON.parse(c.bot || '{}') || {}).p || ''; } catch (e) {}
    if (!p) { const ms = await all(env, "SELECT text FROM chat_msg WHERE conv=? AND dir='in' ORDER BY id DESC LIMIT 30", c.id); for (const m of ms) { p = detectProd(m.text); if (p) break; } }
    const v = await first(env, 'SELECT MAX(ver) v FROM tr_doc'), ver = Math.max((+(v && v.v) || 0) + 1, now());
    const id = 'chat' + now().toString(36) + Math.random().toString(36).slice(2, 6);
    const lead = { phone, name: clip(c.name, 80), needs: LEAD_OF[p] ? [LEAD_OF[p]] : [], note: clip((TAGS[c.tag] ? TAGS[c.tag] + '. ' : '') + (c.note || ''), 300), at: now(),
      staffId: '', staff: byName(s), cid: '', cname: 'Tin nhắn', rid: '', rname: SRC[c.src], w: '', lat: null, lon: null, acc: null, dist: null, visit: false, st: 'moi', src: 'chat' };
    await run(env, 'INSERT INTO tr_doc(col,id,ver,d) VALUES(?,?,?,?)', 'lead', id, ver, JSON.stringify(lead));
    await run(env, 'UPDATE chat_conv SET lead=? WHERE id=?', id, c.id);
    return getConv(env, c.id);
  }

  return {
    _canUse: canUse,
    /** Chỉ Worker này tự gọi (fbDoc): đọc hộp thư Fanpage + máy trả lời ở lượt riêng */
    'POST /api/chat/trong': async (env, req) => {
      const k = ((await kvGet(env, 'line_sec')) || {}).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.');
      const b = await body(req); if (b.r) { await dap(env, b.r); return { n: 1 }; }
      return { n: await fbPoll(env, await secOf(env)) };
    },
    /** Số khách đang chờ trả lời, cho bảng Cuối ca của Leader ngày (null = chưa kết nối kênh nào) */
    _duty: duty,
    _cho: async env => { const s = await secOf(env); if (!fbOn(s) && !zlOn(s)) return null; return ((await first(env, 'SELECT COUNT(*) n FROM chat_conv WHERE ' + choSql(now()))) || {}).n || 0; },
    /** Thử hỏi máy (AI): { q, x } → câu máy sẽ trả lời, không gửi cho ai */
    'POST /api/chat/ai/test': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), key = await kvGet(env, 'gemini_key'), cfg = await cfgOf(env);
      if (!key) fail(400, 'Chưa có Gemini API key (nhập ở Số liệu › Doanh số › Target NV › Cài đặt đọc ảnh).');
      const hist = String(b.q || '').split('\n').map(x => x.trim()).filter(Boolean).slice(-8).map(t => /^(C|CH|Cửa hàng):/i.test(t) ? { dir: 'out', text: clip(t.replace(/^[^:]+:\s*/, ''), 500) } : { dir: 'in', text: clip(t.replace(/^(K|Khách):\s*/i, ''), 500) });
      if (!hist.length) fail(400, 'Nhập câu khách hỏi.');
      const t0 = now();
      const a = await aiReply({ key, model: await kvGet(env, 'gemini_model'), hist, x: b.x === 'chi' || b.x === 'anh' ? b.x : '', nick: '', phone: false, open: cfg.open, close: cfg.close, closed: !openNow(cfg), teach: dayCon(b.teach !== undefined ? clip(b.teach, DAY_MAX) : cfg.teach, now()), ex: await staffEx(env), min: nowInfo_().min, staff: short(await duty(env)), maps: cfg.maps, hotline: cfg.hotline, src: 'fb', posts: await postsOf(env), cache: dmxC(env), nay: nayTxt(now()) });
      return Object.assign(a, { ms: now() - t0 });
    },
    /** Chấm bộ đề: GET = kết quả gần nhất · POST {a:'start'} chấm lại từ đầu · {a:'step'} làm tiếp 3 câu (khi màn cài đặt đang mở) */
    'GET /api/chat/de': async (env, req) => { await session(env, req, 2); return deOut(await kvGet(env, 'chat_de')); },
    'POST /api/chat/de': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req);
      if (!(await kvGet(env, 'gemini_key'))) fail(400, 'Chưa có Gemini API key (Menu › Cài đặt › Gemini AI).');
      if (b.a === 'start') await kvSet(env, 'chat_de', newDe(false));
      return deOut(await deStep(env, 3));
    },
    /** Báo cáo tin nhắn: p = d (hôm nay) | w (7 ngày) | m (tháng này) */
    'GET /api/chat/stats': async (env, req, url) => {
      await session(env, req, 2); await cols(env);
      const p = url.searchParams.get('p') || 'd', t = nowInfo_(), d0 = Date.parse(t.date + 'T00:00:00+07:00');
      const from = p === 'w' ? d0 - 6 * 864e5 : p === 'm' ? Date.parse(t.date.slice(0, 8) + '01T00:00:00+07:00') : d0;
      return Object.assign({ p, from, to: now() }, await chatStats(env, from, now(), await cfgOf(env)));
    },
    /** Nhật ký máy trả lời AI (30 dòng gần nhất) */
    'GET /api/chat/ailog': async (env, req) => {
      await session(env, req, 2);
      return { items: (await kvGet(env, 'chat_ailog')) || [] };
    },
    /** Số khách chờ (ô trang chủ). Không có quyền → { on:false } */
    'GET /api/chat/badge': async (env, req) => {
      const s = await session(env, req);
      if (!(await canUse(env, s))) return { on: false };
      const r = await first(env, "SELECT COUNT(*) w, MIN(wait_since) old, SUM(cho='dat') dat FROM chat_conv WHERE " + choSql(now()));
      const sec = await secOf(env);
      const cfg = await cfgOf(env);
      return { on: true, conn: fbOn(sec) || zlOn(sec), wait: (r && r.w) || 0, dat: (r && r.dat) || 0, old: (r && r.old) || 0, adm: s.level >= 2, open: cfg.open, close: cfg.close };
    },
    'GET /api/chat': async (env, req, url) => {
      const s = await access(env, req), f = url.searchParams.get('f') || 'all', q = clip(url.searchParams.get('q'), 60); await cols(env);
      let sql = 'SELECT * FROM chat_conv WHERE 1=1', a = [];
      if (f === 'wait') sql += ' AND ' + choSql(now());
      else if (f === 'mine') { sql += ' AND assignee=?'; a.push(byName(s)); }
      else if (f === 'done') sql += " AND st='done'";
      else if (TAGS[f]) { sql += ' AND tag=?'; a.push(f); }
      if (q) { sql += ' AND (name LIKE ? OR phone LIKE ? OR last_text LIKE ?)'; a.push('%' + q + '%', '%' + q + '%', '%' + q + '%'); }
      let rows = await all(env, sql + ' ORDER BY last_at DESC LIMIT 100', ...a);
      const sec = await secOf(env), cfg = await cfgOf(env), t = now();
      if (f === 'wait') rows = xepCho(rows, cfg.fbTag, t);
      else if (f === 'mine') { const w = c => c.wait_since && c.st === 'open'; rows = xepCho(rows.filter(w), cfg.fbTag, t).concat(rows.filter(c => !w(c))); }   // khách đang chờ lên trước
      return { items: rows.map(c => Object.assign(convOut(c), c.wait_since ? conHan(c, cfg.fbTag, t) : {})), ten: TEN_CHO, tags: TAGS, me: byName(s), duty: await duty(env), adm: s.level >= 2, conn: { fb: fbOn(sec), zl: zlOn(sec) }, tpl: cfg.tpl, fbTag: !!cfg.fbTag, dmin: cfg.draftMin || 3, now: now() };
    },
    /** Tin của 1 khách. after = id cuối đã có (lấy tin mới) · before = lấy tin cũ hơn · seen=1 đánh dấu đã đọc */
    'GET /api/chat/m': async (env, req, url) => {
      await access(env, req);
      const c = await getConv(env, url.searchParams.get('id'));
      const after = +url.searchParams.get('after') || 0, before = +url.searchParams.get('before') || 0;
      let rows;
      if (after) rows = await all(env, 'SELECT * FROM chat_msg WHERE conv=? AND id>? ORDER BY id LIMIT 200', c.id, after);
      else rows = (await all(env, 'SELECT * FROM chat_msg WHERE conv=? AND id<? ORDER BY id DESC LIMIT 60', c.id, before || 9e15)).reverse();
      if ((!c.name || !c.avatar) && !after && !url.searchParams.get('pre') && (!PTRY[c.id] || PTRY[c.id] < now() - (c.name ? 6 * 3600e3 : 600e3))) { PTRY[c.id] = now(); const n = await profile(env, c); if (n) c.name = n, c.avatar = (await getConv(env, c.id)).avatar; }   // chưa có tên → thử lại 10 phút/lần; chưa có ảnh (Facebook chưa duyệt quyền xem hồ sơ) → 6 giờ/lần
      if (url.searchParams.get('seen') && c.unread) { await run(env, 'UPDATE chat_conv SET unread=0 WHERE id=?', c.id); c.unread = 0; }
      return { conv: convOut(c), msgs: rows.filter(m => !isSys(m.text) && !(m.dir === 'out' && !m.text && (m.att || '[]') === '[]')).map(msgOut), more: !after && rows.length === 60, now: now() };
    },
    'POST /api/chat/import': async (env, req) => {
      const s = await session(env, req); if (s.level < 2) fail(403, 'Chỉ ADMIN / Trưởng ca.');
      const b = await body(req);
      if (b.a === 'start') {
        const d = /^\d{4}-\d{2}-\d{2}$/.test(b.since || '') ? b.since : new Date(now() + 7 * 3600e3).toISOString().slice(0, 8) + '01';
        const since = Date.parse(d + 'T00:00:00+07:00'), days = Math.ceil((now() - since) / 864e5);
        const per = days <= 7 ? 'L7D' : days <= 30 ? 'L30D' : days <= 60 ? 'L60D' : 'L90D';
        await kvSet(env, IMP, { st: 'run', since, day: d, fb: { q: [], next: '', end: false }, zl: { q: [], off: 0, per, end: false }, n: { fb: 0, zl: 0 }, at: now(), by: byName(s) });
      } else if (b.a === 'stop') {
        const st = await kvGet(env, IMP); if (st) { st.st = 'done'; await kvSet(env, IMP, st); }
      }
      const st = b.a === 'step' ? await impStep(env) : await kvGet(env, IMP);
      return st ? { st: st.st, day: st.day, n: st.n, err: st.err || '', fbEnd: !!st.fb.end, zlEnd: !!st.zl.end, at: st.at } : { st: '' };
    },
    /* Zalo chặn đọc tin cũ từ IP ngoài VN → script Tampermonkey (public/zalo-lichsu.user.js) trên máy tính ở VN gọi Zalo hộ.
       start: trả mã truy cập Zalo (chỉ ADMIN/Trưởng ca đang đăng nhập) + danh sách khách · put: nhận tin của 1 khách */
    'POST /api/chat/zlrelay': async (env, req) => {
      const s = await session(env, req); if (s.level < 2) fail(403, 'Chỉ ADMIN / Trưởng ca.');
      await cols(env);
      const b = await body(req), sec = await secOf(env);
      if (!zlOn(sec)) fail(400, 'Chưa kết nối Zalo OA.');
      if (b.a === 'start') {
        const d = /^\d{4}-\d{2}-\d{2}$/.test(b.since || '') ? b.since : new Date(now() + 7 * 3600e3).toISOString().slice(0, 8) + '01';
        const since = Date.parse(d + 'T00:00:00+07:00'), tok = await zlToken(env, sec), days = Math.ceil((now() - since) / 864e5);
        const per = days <= 7 ? 'L7D' : days <= 30 ? 'L30D' : days <= 60 ? 'L60D' : 'L90D';
        const users = new Set((await all(env, "SELECT uid FROM chat_conv WHERE src='zl'")).map(r => String(r.uid)));
        for (let off = 0; off < 1000; off += 50) {
          const j = await (await fetch(ZO + '/v3.0/oa/user/getlist?data=' + encodeURIComponent(JSON.stringify({ offset: off, count: 50, last_interaction_period: per })), { headers: { access_token: tok } })).json();
          const us = ((j.data || {}).users || []).map(u => String(u.user_id));
          us.forEach(u => users.add(u));
          if (j.error || us.length < 50) break;
        }
        return { tok, since, users: [...users] };
      }
      if (b.a === 'put') {
        const uid = String(b.uid || ''); if (!/^\d{5,25}$/.test(uid)) fail(400, 'Mã khách không hợp lệ.');
        const items = (Array.isArray(b.items) ? b.items : []).slice(0, 500).filter(m => m && m.message_id && +m.time);
        if (!items.length) return { n: 0 };
        items.sort((x, y) => x.time - y.time);
        const inn = m => String(m.from_id) === uid;
        const who = items.find(inn) || {};
        const id = await impConv(env, 'zl', uid, { name: who.from_display_name || '', av: who.from_avatar || '', at: +items[items.length - 1].time });
        const att = m => {
          const u = String(m.url || m.thumb || '').slice(0, 1000);
          if (m.type === 'photo' || m.type === 'image' || m.type === 'gif') return u ? [{ t: 'image', url: u }] : [];
          if (m.type === 'sticker') return u ? [{ t: 'sticker', url: u }] : [];
          if (m.type === 'voice' || m.type === 'audio') return u ? [{ t: 'audio', url: u }] : [];
          if (m.type === 'file' || m.type === 'video') return u ? [{ t: m.type, url: u }] : [];
          return [];
        };
        const stm = items.map(m => env.DB.prepare('INSERT INTO chat_msg(conv,mid,dir,text,att,at,by_) VALUES(?,?,?,?,?,?,?) ON CONFLICT(mid) DO NOTHING')
          .bind(id, 'z' + m.message_id, inn(m) ? 'in' : 'out', clip(typeof m.message === 'string' ? m.message : (m.type === 'location' ? '[Vị trí]' : ''), 4000), JSON.stringify(att(m)), +m.time, inn(m) ? null : 'Zalo OA'));
        for (let i = 0; i < stm.length; i += 50) await env.DB.batch(stm.slice(i, i + 50));
        const last = items[items.length - 1], lastIn = [...items].reverse().find(inn);
        await run(env, 'UPDATE chat_conv SET last_at=?, last_text=?, last_dir=?, last_in=MAX(COALESCE(last_in,0),?) WHERE id=? AND COALESCE(last_at,0)<=?',
          +last.time, clip(typeof last.message === 'string' ? last.message : '', 200) || '[Ảnh]', inn(last) ? 'in' : 'out', lastIn ? +lastIn.time : 0, id, +last.time);
        const ph = items.filter(inn).map(m => findPhone(typeof m.message === 'string' ? m.message : '')).filter(Boolean).pop();
        if (ph) await savePhone(env, { id }, ph);
        return { n: items.length };
      }
      fail(400, 'Thao tác không hợp lệ.');
    },
    'POST /api/chat/send': async (env, req) => {
      const s = await access(env, req), b = await body(req);
      const c = await getConv(env, b.id), text = clip(b.text, 2000);
      if (!text && !b.img) fail(400, 'Nhập nội dung hoặc chọn ảnh.');
      await cols(env); await botStop(env, c.id, text, now());   // nhân viên vào trả lời → máy dừng
      if (c.draft) { await run(env, 'UPDATE chat_conv SET draft=NULL WHERE id=?', c.id); if (b.fromDraft) await qInc(env, ['dused']); }
      await sendOut(env, c, { text, img: b.img || '', by: byName(s) });
      await nhanKhach(env, c.id, byName(s));
      return { ok: true, id: c.id };
    },
    /** Báo giá 1 chạm (4.38.0): nhân viên nhập số, máy viết câu. { id, items:[{ten, gia}], ghi, xem:1 = chỉ xem trước }. Máy không dừng sau khi báo giá. */
    'POST /api/chat/bg': async (env, req) => {
      const s = await access(env, req), b = await body(req); await cols(env);
      const c = await getConv(env, b.id), L = (Array.isArray(b.items) ? b.items : []).slice(0, 5).map(i => ({ ten: clip(i && i.ten, 90).replace(/\s+/g, ' '), go: clip(i && i.gia, 20) })).map(i => Object.assign(i, { gia: docGia(i.go) }));
      const co = L.filter(i => i.go), sai = co.find(i => i.gia < 10000 || i.gia > 5e8), thieu = co.find(i => !i.ten);
      const v = Math.floor((c.last_in || 0) / 1000), text = co.length && !sai && !thieu ? cauGia({ items: co, ghi: b.ghi, x: c.xung || '', nick: c.nick || '', v }) : '';
      if (b.xem) return { text, sai: sai ? 'Giá "' + sai.go + '" chưa đúng, VD: 5990 hoặc 5tr99' : thieu ? 'Nhập tên mẫu' : '', cu: b.cu ? await giaCu(env, L.map(i => i.ten).filter(Boolean)) : undefined };
      if (!text) fail(400, sai ? 'Giá "' + sai.go + '" chưa đúng.' : thieu ? 'Nhập tên mẫu.' : 'Nhập giá trước khi gửi.');
      await sendOut(env, c, { text, by: byName(s) });
      const c2 = await getConv(env, c.id), st = stOf(c2);
      st.qt = { at: now(), m: co.map(i => i.ten) };
      for (const k of ['bg', 'qf', 'hp', 'hpAt']) delete st[k];
      if (st.why === 'ai') for (const k of ['why', 'stop', 'ho', 'ho2']) delete st[k];   // đã có giá → máy tư vấn tiếp; nhân viên đã tự vào thì vẫn để nhân viên
      await run(env, 'UPDATE chat_conv SET bot=?, draft=NULL WHERE id=?', JSON.stringify(st), c.id); await nhanKhach(env, c.id, byName(s));
      await giaLuu(env, co, byName(s)); await qInc(env, ['bg']);
      return { ok: true, id: c.id, conv: convOut(await getConv(env, c.id)) };
    },
    /** Máy xin học: danh sách chờ duyệt · POST { a:'ok', id, q, tl: câu trả lời } | { a:'bo', id } | { a:'gom' } */
    'GET /api/chat/hoc': async (env, req) => { await session(env, req, 2); return hocOut(await kvGet(env, 'chat_hoc')); },
    'POST /api/chat/hoc': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req);
      if (b.a === 'gom') { if (!(await kvGet(env, 'gemini_key'))) fail(400, 'Chưa có Gemini API key (Menu › Cài đặt › Gemini AI).'); return hocOut(await gomTuan(env, false)); }
      const h = (await kvGet(env, 'chat_hoc')) || {}, x = (h.items || []).find(i => i.id === b.id && !i.st);
      if (!x) fail(404, 'Câu này đã xử lý rồi.');
      if (b.a === 'ok') {
        const q = clip(b.q, 160), an = clip(b.tl, 400).replace(/\s+/g, ' ');
        if (!q || !an) fail(400, 'Nhập câu trả lời trước khi duyệt.');
        if (coSoTien(an)) fail(400, 'Câu trả lời đang có giá. Giá luôn để nhân viên báo, anh bỏ số tiền giúp em.');
        await dayMay(env, 'Khách hỏi "' + q + '" → ' + an); x.st = 'ok';
      } else if (b.a === 'bo') x.st = 'bo'; else fail(400, 'Thao tác không hợp lệ.');
      await kvSet(env, 'chat_hoc', h);
      if (!hocOut(h).items.length) await env.DB.prepare("DELETE FROM notifs WHERE kind='bot' AND url='/#chathoc'").run().catch(() => {});
      return hocOut(h);
    },
    /** a: take (tôi nhận) · free (bỏ nhận) · done (xong) · open (mở lại) · note {note, phone} */
    'POST /api/chat/act': async (env, req) => {
      const s = await access(env, req), b = await body(req); await cols(env); const c = await getConv(env, b.id);
      if (b.a === 'take') { await run(env, 'UPDATE chat_conv SET assignee=?, nhan=?, giao=0 WHERE id=?', byName(s), now(), c.id); await clearNotif(env, c.id); }
      else if (b.a === 'free') await run(env, 'UPDATE chat_conv SET assignee=NULL, nhan=NULL, giao=0 WHERE id=?', c.id);
      else if (b.a === 'done') { await run(env, "UPDATE chat_conv SET st='done', " + HET + ", unread=0 WHERE id=?", c.id); await clearNotif(env, c.id); }
      else if (b.a === 'open') await run(env, "UPDATE chat_conv SET st='open' WHERE id=?", c.id);
      else if (b.a === 'note') {
        await run(env, 'UPDATE chat_conv SET note=?, phone=? WHERE id=?', clip(b.note, 500), clip(b.phone, 20).replace(/[^\d+ ]/g, ''), c.id);
        if (b.nick !== undefined) await run(env, 'UPDATE chat_conv SET nick=? WHERE id=?', clip(b.nick, 40), c.id);
        if (b.xung !== undefined) {
          if (b.xung === 'anh' || b.xung === 'chi') await run(env, 'UPDATE chat_conv SET xung=?, xung_m=1 WHERE id=?', b.xung, c.id);
          else { await run(env, "UPDATE chat_conv SET xung='', xung_m=0 WHERE id=?", c.id); if (c.name) await setGuess(env, c.id, c.name); }
        }
      }
      else if (b.a === 'tag') {
        const t = TAGS[b.tag] ? b.tag : '';
        await run(env, 'UPDATE chat_conv SET tag=?, tag_at=?, care=NULL WHERE id=?', t || null, t ? now() : null, c.id);
        if (t === 'chot' || t === 'ko') { await run(env, "UPDATE chat_conv SET st='done', " + HET + ", unread=0 WHERE id=?", c.id); await clearNotif(env, c.id); }
      }
      else if (b.a === 'rate') {   // 👍/👎 câu máy trả lời; 👎 kèm câu đúng → thêm vào "Dạy máy"
        const m = await first(env, "SELECT id,text,rate FROM chat_msg WHERE id=? AND conv=? AND by_='Tự động'", +b.mid || 0, c.id);
        if (!m) fail(404, 'Không tìm thấy tin của máy.');
        const v = b.v > 0 ? 1 : b.v < 0 ? -1 : 0;
        await run(env, 'UPDATE chat_msg SET rate=? WHERE id=?', v || null, m.id);
        if (v && v !== m.rate) await qInc(env, [v > 0 ? 'up' : 'down']);
        const fix = clip(b.fix, 400);
        if (v < 0 && fix) {
          const q = ((await first(env, "SELECT text FROM chat_msg WHERE conv=? AND dir='in' AND id<? ORDER BY id DESC LIMIT 1", c.id, m.id)) || {}).text || '';
          await dayMay(env, (q ? 'Khách hỏi "' + clip(q, 120) + '" → ' : '') + fix);
          return { conv: convOut(c), msg: 'Đã thêm vào Dạy máy' };
        }
      }
      else if (b.a === 'quen') await run(env, "UPDATE chat_conv SET bot=json_remove(COALESCE(bot,'{}'),'$.mem'), sum=NULL WHERE id=?", c.id);   // xoá điều máy nhớ (nhớ sai)
      else if (b.a === 'bgx') await run(env, "UPDATE chat_conv SET bot=json_remove(COALESCE(bot,'{}'),'$.bg') WHERE id=?", c.id);   // bỏ ô chờ báo giá
      else if (b.a === 'draft') {   // máy soạn sẵn: send = gửi ngay · drop = bỏ
        const d = c.draft ? JSON.parse(c.draft) : null;
        await run(env, 'UPDATE chat_conv SET draft=NULL WHERE id=?', c.id);
        if (d && b.do === 'send') { await qInc(env, ['dused']); await sendBot(env, c, d.msgs || [], d.prods || []); }
      }
      else if (b.a === 'lead') return { conv: convOut(await toLead(env, c, s)), msg: 'Đã chuyển sang Khách hàng (Tờ rơi).' };
      else if (b.a === 'zlinfo') { if (c.src !== 'zl') fail(400, 'Chỉ dùng cho khách Zalo.'); await zlAskInfo(env, c, byName(s)); }
      else fail(400, 'Thao tác không hợp lệ.');
      return { conv: convOut(await getConv(env, c.id)) };
    },

    /* ----- cài đặt (ADMIN / Trưởng ca) ----- */
    'GET /api/chat/cfg': async (env, req, url) => {
      await session(env, req, 2);
      const s = await secOf(env), cfg = await cfgOf(env), t = nowInfo_(), ov = (await kvGet(env, 'chat_duty')) || {};
      if (!s.fb.verify) { s.fb.verify = rndStr(18); await saveSec(env, s); }
      if (s.zl.origin !== url.origin) { s.zl.origin = url.origin; await saveSec(env, s); }
      if (fbOn(s) && s.fb.appId && (s.fb.subV || 0) < 3) { try { await fbSubscribe(env, s, url.origin); } catch (e) {} }   // 4.8.0: đăng ký thêm bình luận
      const o = url.origin, zv = (await kvGet(env, 'zalo_verify')) || {};
      let auto = '';
      try { const x = (await PC._duties(env, t.date)).find(i => i.k === 'mxh'); auto = x ? x.n : ''; } catch (e) {}
      return {
        cfg, staff: await staffNames(env), duty: { auto, ov: ov.date === t.date ? ov.n || '' : '' },
        privacy: o + '/privacy.html',
        fb: { appId: s.fb.appId || '', hasSecret: !!s.fb.appSecret, cfgId: s.fb.cfgId || '', page: s.fb.pageId ? { id: s.fb.pageId, name: s.fb.pageName } : null, sub: s.fb.sub || null, cpoll: await (async () => { const c = (await kvGet(env, CPOLL)) || {}; return { err: c.err || '', at: c.at || 0, nf: c.nf || 0, gr: c.gr || null }; })(),
          pages: (s.fb.pages || []).map(p => ({ id: p.id, name: p.name })), hook: o + '/api/fb/hook', verify: s.fb.verify, cb: o + '/api/chat/fb/cb' },
        zl: { appId: s.zl.appId || '', hasSecret: !!s.zl.appSecret, hasOa: !!s.zl.oaSecret, oa: s.zl.access ? { id: s.zl.oaId || '', name: s.zl.oaName || '' } : null, exp: s.zl.exp || 0, err: s.zl.err || '',
          hook: o + '/api/zalo/hook', cb: o + '/api/chat/zalo/cb', domain: o, verifyFile: zv.code ? 'zalo_verifier' + zv.code + '.html' : '' }
      };
    },
    'POST /api/chat/cfg': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), c = Object.assign({}, (await kvGet(env, 'chat_cfg')) || {});
      const hm = v => /^\d{1,2}:\d{2}$/.test(v || '') ? v.padStart(5, '0') : null;
      if (hm(b.open)) c.open = hm(b.open); if (hm(b.close)) c.close = hm(b.close);
      if (+b.r1 >= 1 && +b.r1 <= 120) c.r1 = +b.r1; if (+b.r2 >= 2 && +b.r2 <= 240) c.r2 = +b.r2;
      if (b.fbTag !== undefined) c.fbTag = !!b.fbTag;
      if (b.awayOn !== undefined) c.awayOn = !!b.awayOn;
      if (b.botOn !== undefined) c.botOn = !!b.botOn;
      if (b.aiOn !== undefined) c.aiOn = !!b.aiOn;
      if (b.teach !== undefined) { if (String(b.teach).trim().length > DAY_MAX) fail(400, 'Dạy máy dài quá ' + DAY_MAX + ' ký tự, bớt vài dòng giúp em.'); c.teach = clip(b.teach, DAY_MAX); }
      if (b.thay !== undefined && b.thay !== '' && +b.thay >= 0 && +b.thay <= 72) c.thay = Math.round(+b.thay);
      if (b.draft !== undefined) c.draft = !!b.draft;
      if (+b.draftMin >= 1 && +b.draftMin <= 30) c.draftMin = +b.draftMin;
      if (b.maps !== undefined) c.maps = clip(b.maps, 500);
      if (b.hotline !== undefined) c.hotline = clip(b.hotline, 30);
      if (b.care !== undefined) c.care = !!b.care;
      if (b.fu !== undefined) c.fu = !!b.fu;
      let iceR = '';
      if (Array.isArray(b.ice)) {
        c.ice = b.ice.map(x => clip(x, 80)).filter(Boolean).slice(0, 4);
        const sec = await secOf(env);
        if (fbOn(sec)) {   // nút gợi ý khi khách mở Messenger lần đầu (ice breakers)
          const j = await (await fetch(GV + '/me/messenger_profile?access_token=' + encodeURIComponent(sec.fb.pageToken), { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ice_breakers: [{ locale: 'default', call_to_actions: c.ice.map((q, i) => ({ question: q, payload: 'ICE_' + i })) }] }) })).json().catch(() => ({}));
          iceR = j.result === 'success' ? 'ok' : ((j.error || {}).message || 'lỗi');
        }
      }
      if (b.away !== undefined) c.away = clip(b.away, 600);
      if (Array.isArray(b.tpl)) c.tpl = b.tpl.map(x => clip(x, 600)).filter(Boolean).slice(0, 30);
      await kvSet(env, 'chat_cfg', c);
      if (b.duty !== undefined) {
        const n = String(b.duty || '');
        if (n && (await staffNames(env)).indexOf(n) < 0) fail(400, 'Không tìm thấy nhân viên.');
        await kvSet(env, 'chat_duty', { date: nowInfo_().date, n }); DUTY.at = 0;
      }
      return { cfg: await cfgOf(env), iceR };
    },
    /** Lưu khoá Facebook: { appId, appSecret, cfgId } (để trống appSecret = giữ cái cũ) */
    'POST /api/chat/fb/keys': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), s = await secOf(env);
      if (b.appId !== undefined) { const v = clip(b.appId, 30); if (v && !/^\d{5,25}$/.test(v)) fail(400, 'App ID chỉ gồm chữ số.'); s.fb.appId = v; }
      if (clip(b.appSecret, 80)) { const v = clip(b.appSecret, 80); if (!/^[a-f0-9]{20,64}$/i.test(v)) fail(400, 'App Secret không đúng dạng (chuỗi chữ số và a–f).'); s.fb.appSecret = v; }
      if (b.cfgId !== undefined) s.fb.cfgId = clip(b.cfgId, 30).replace(/\D/g, '');
      await saveSec(env, s);
      return { ok: true };
    },
    'POST /api/chat/fb/start': async (env, req, url) => {
      await session(env, req, 2);
      const s = await secOf(env);
      if (!s.fb.appId || !s.fb.appSecret) fail(400, 'Nhập App ID và App Secret trước.');
      const cmt = !!(await body(req)).cmt;   // xin thêm quyền đọc bình luận cho Fanpage đang kết nối
      const v = rndStr(16); s.fbState = { v, t: now(), cmt }; await saveSec(env, s);
      const q = { client_id: s.fb.appId, redirect_uri: url.origin + '/api/chat/fb/cb', state: v, response_type: 'code' };
      // 4.32.3: xin quyền bình luận thì đi thẳng bằng scope; gửi kèm config_id thì Facebook chỉ cấp quyền có trong Configuration
      if (s.fb.cfgId && !cmt) q.config_id = s.fb.cfgId; else q.scope = FB_SCOPE;
      if (cmt) q.auth_type = 'rerequest';
      return { url: 'https://www.facebook.com/v23.0/dialog/oauth?' + new URLSearchParams(q) };
    },
    /** Cách dự phòng: dán mã truy cập lấy ở Graph API Explorer */
    'POST /api/chat/fb/token': async (env, req, url) => {
      await session(env, req, 2);
      const b = await body(req), s = await secOf(env), tok = clip(b.token, 600);
      if (!s.fb.appId || !s.fb.appSecret) fail(400, 'Nhập App ID và App Secret trước.');
      if (!/^EA[A-Za-z0-9]+$/.test(tok)) fail(400, 'Mã truy cập Facebook bắt đầu bằng "EA…".');
      let pages = [];
      try { pages = await fbPagesFromUser(s, tok); } catch (e) { /* có thể là mã Fanpage */ }
      if (!pages.length) {
        try { const me = await fbJ(GV + '/me?fields=id,name,category&access_token=' + encodeURIComponent(tok)); if (me.category) pages = [{ id: me.id, name: me.name, access_token: tok }]; }
        catch (e) { fail(400, 'Facebook: ' + e.message); }
      }
      if (!pages.length) fail(400, 'Mã này không quản lý Fanpage nào.');
      if (pages.length > 1) { s.fb.pages = pages; await saveSec(env, s); return { pick: pages.map(p => ({ id: p.id, name: p.name })) }; }
      return { sub: await fbConnect(env, s, pages[0], url.origin) };
    },
    'POST /api/chat/fb/page': async (env, req, url) => {
      await session(env, req, 2);
      const b = await body(req), s = await secOf(env), p = (s.fb.pages || []).find(x => x.id === String(b.id));
      if (!p) fail(400, 'Danh sách Fanpage đã hết hạn, bấm Kết nối Fanpage lại.');
      return { sub: await fbConnect(env, s, p, url.origin) };
    },
    'POST /api/chat/fb/check': async (env, req, url) => {
      await session(env, req, 2);
      const s = await secOf(env);
      if (!fbOn(s)) fail(400, 'Chưa kết nối Fanpage.');
      try { await fbJ(GV + '/me?fields=id,name&access_token=' + encodeURIComponent(s.fb.pageToken)); } catch (e) { fail(400, 'Mã Fanpage không còn dùng được: ' + e.message + '. Bấm Kết nối Fanpage lại.'); }
      return { sub: await fbSubscribe(env, s, url.origin) };
    },
    'POST /api/chat/fb/off': async (env, req) => {
      await session(env, req, 2);
      const s = await secOf(env);
      s.fb = { appId: s.fb.appId, appSecret: s.fb.appSecret, cfgId: s.fb.cfgId, verify: s.fb.verify };
      await saveSec(env, s); return { ok: true };
    },
    /** Lưu khoá Zalo: { appId, appSecret, oaSecret, verify } (bí mật để trống = giữ cái cũ) */
    'POST /api/chat/zalo/keys': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), s = await secOf(env);
      if (b.appId !== undefined) { const v = clip(b.appId, 30); if (v && !/^\d{5,25}$/.test(v)) fail(400, 'App ID Zalo chỉ gồm chữ số.'); s.zl.appId = v; }
      if (clip(b.appSecret, 80)) s.zl.appSecret = clip(b.appSecret, 80);
      if (clip(b.oaSecret, 80)) s.zl.oaSecret = clip(b.oaSecret, 80);
      await saveSec(env, s);
      if (b.verify !== undefined) {   // dán tên file zalo_verifier….html, thẻ meta hoặc mã
        const t = String(b.verify || '').trim();
        const m = /zalo_verifier([A-Za-z0-9_-]+)\.html/.exec(t) || /content=["']([A-Za-z0-9_-]+)["']/.exec(t) || /^([A-Za-z0-9_-]{8,})$/.exec(t);
        if (t && !m) fail(400, 'Không đọc được mã xác thực. Dán tên file zalo_verifier….html Zalo đưa.');
        await kvSet(env, 'zalo_verify', m ? { code: m[1] } : {});
      }
      return { ok: true };
    },
    'POST /api/chat/zalo/start': async (env, req, url) => {
      await session(env, req, 2);
      const s = await secOf(env);
      if (!s.zl.appId || !s.zl.appSecret) fail(400, 'Nhập App ID và Khóa bí mật của ứng dụng Zalo trước.');
      const cv = rndStr(32), v = rndStr(16);
      s.zlState = { v, cv, t: now() }; await saveSec(env, s);
      const ch = b64u.enc(new Uint8Array(await sha256(cv)));
      return { url: ZA + '/permission?' + new URLSearchParams({ app_id: s.zl.appId, redirect_uri: url.origin + '/api/chat/zalo/cb', code_challenge: ch, state: v }) };
    },
    'POST /api/chat/zalo/off': async (env, req) => {
      await session(env, req, 2);
      const s = await secOf(env);
      s.zl = { appId: s.zl.appId, appSecret: s.zl.appSecret, oaSecret: s.zl.oaSecret };
      await saveSec(env, s); return { ok: true };
    },

    _fbHook: fbHook, _zlHook: zlHook, _fbCb: fbCallback, _zlCb: zlCallback, _cron: cron,
    /** File xác thực tên miền của Zalo: /zalo_verifier<mã>.html */
    _zlVerify: async (env, url) => {
      const zv = (await kvGet(env, 'zalo_verify')) || {}, m = /^\/zalo_verifier([A-Za-z0-9_-]+)\.html$/.exec(url.pathname);
      if (!zv.code || !m || m[1] !== zv.code) return null;
      return new Response('<!DOCTYPE html><html lang="en"><head><meta property="zalo-platform-site-verification" content="' + zv.code + '" /></head><body>There Is No Limit To What You Can Accomplish Using Zalo!</body></html>',
        { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
  };
}
