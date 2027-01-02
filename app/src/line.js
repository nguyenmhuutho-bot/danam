// 🤖 Bot LINE trong app (4.32.0, thay GAS 58250): đọc lệnh # trong nhóm, đếm tương tác, trả số liệu.
// - Webhook /api/line/hook?k=<mã>: trả 200 ngay, xử lý ngầm. Có Channel secret thì kiểm thêm chữ ký.
// - Trước ngày cfg.tu: mọi tin chuyển nguyên sang GAS cũ; chỉ nhóm thử + chat riêng của người có quyền do app trả lời (dữ liệu thử, xoá khi chạy thật).
// - Từ ngày cfg.tu: app trả lời; nhóm lệnh đang tắt thì chuyển tiếp sang GAS (nếu GAS còn chạy).
// - Trả lời bằng Reply (miễn phí). Push chỉ dùng cho báo cáo chưa nắm trong nhóm và nhắc người chưa bật thông báo app.
// Mã LINE, secret, link GAS chỉ nằm trong kv line_sec, không trả xuống trình duyệt.
import { Ctx, nowInfo_, toMin_, UserErr } from './gas/core.js';
import { vpRows_ } from './gas/staff.js';
import { quaHan, huyBb } from './bienban.js';

import { norm, splitKeys, parseStaff, textMsg, lineApi, sendMsgs, locTag, dueTxt, short, chuCua, setFB } from './line/core.js';
import * as VP from './line/vp.js';
import { dnRoutes } from './line/dn.js';
import * as TB from './line/tb.js';
import * as SO from './line/so.js';
import { hieuNv, timTen, viPham } from './line/tn.js';
import { the, vong } from './line/the.js';
import { che, chiTen, ghepTen } from './line/phu.js';
import * as GT from './line/gt.js';
import { tenMon } from './line/xem.js';
import * as DOC from './line/doc.js';
import { goiY } from './line/cau.js';
import { menu, doiBc } from './line/bc.js';
import { docMa } from './line/token.js';
import { lam, gan1, docCtx, luuCtx, huy } from './line/lam.js';
import { layK } from './line/tl.js';
import { cronPhat, cronTheo } from './line/vapp.js';
import { lePhep } from './line/le.js';
import * as HOC from './line/hoc.js';

export const NHOM = {
  hoi: 'Xem số, nhắc việc, giải trình (nói tự nhiên với bot)', vp: 'Ghi lỗi, sổ vi phạm', giao: 'Giao việc, biên bản', tb: 'Thông báo có nút Đã nắm', tt: 'Đếm tương tác trong nhóm', so: 'Doanh số, thi đua', lich: 'Lịch làm việc', cv: 'CVQL (tiền giữ, đơn, máy cũ)', fb: 'Bài cần share',
  viec: 'Tính việc hằng ngày vào hồ sơ (Bật khi nhân viên đã nộp share, vệ sinh, TikTok trên app)'
};
const CFG_DEF = { tu: '2027-01-01', nhom: { vp: 1, tt: 1, tb: 1, so: 1, lich: 1, giao: 1, hoi: 1, cv: 1, viec: 0, fb: 1 }, nhacLine: 1, liff: 1 };
const TTL = 60000, UID = /^U[0-9a-f]{32}$/;
const now = () => Date.now();
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
let MEMO = null;   // danh bạ + nhóm, nhớ 60 giây

export function lineRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail } = H;
  const cfgOf = async env => { const c = (await kvGet(env, 'line_cfg')) || {}; return Object.assign({}, CFG_DEF, c, { nhom: Object.assign({}, CFG_DEF.nhom, c.nhom) }); };
  const secOf = async env => (await kvGet(env, 'line_sec')) || {};
  async function book(env, fresh) {
    if (!fresh && MEMO && now() - MEMO.at < TTL) return MEMO;
    const u = await all(env, 'SELECT uid,name,staff,perm,last,pic FROM line_user'), c = await all(env, 'SELECT * FROM line_chat');
    MEMO = { at: now(), users: Object.fromEntries(u.map(x => [x.uid, x])), chats: Object.fromEntries(c.map(x => [x.id, x])), seen: {} };
    return MEMO;
  }

  /* ---------- nhớ tạm ---------- */
  const tamSet = (env, k, v, sec) => env.DB.prepare('INSERT INTO line_tam(k,v,het) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, het=excluded.het').bind(k.slice(0, 300), JSON.stringify(v), now() + sec * 1000).run();
  /** true = đã có trong `sec` giây qua */
  async function once(env, k, sec) {
    const t = now(), r = await env.DB.prepare('INSERT INTO line_tam(k,v,het) VALUES(?1,\'1\',?2) ON CONFLICT(k) DO UPDATE SET het=excluded.het WHERE line_tam.het<?3').bind(k.slice(0, 300), t + sec * 1000, t).run();
    return !r.meta.changes;
  }

  /* ================== NGỮ CẢNH 1 TIN ================== */
  async function mkCtx(env, base) {
    const G = new Ctx(env), cfg = base.cfg, B = base.book, ql = ((await kvGet(env, 'tk_ql')) || []).map(x => x.n), nv = (await staffNames(env));
    const uidOf = {}, names = {};
    Object.values(B.users).forEach(u => { names[u.uid] = u.staff || u.name || 'Người lạ'; if (u.staff) uidOf[u.staff] = u.uid; else if (u.name && !(u.name in uidOf)) uidOf[u.name] = u.uid; });
    const bc = (await G.jsonProp('BOT_CFG', {})) || {}, types = (Array.isArray(bc.types) && bc.types.length ? bc.types : VP.TYPES_DEF).filter(t => t.on !== false).map(t => Object.assign({}, t, { keys: splitKeys(t.keys) }));
    const tb = Object.assign({}, TB.TB_DEF, (await G.jsonProp('TB_CFG', {})) || {}); tb.keys = Object.assign({}, TB.TB_DEF.keys, tb.keys);
    const X = Object.assign(base, {
      env, G, H, now: nowInfo_(), staff: nv.filter(n => ql.indexOf(n) < 0), qlTen: ql, origin: base.origin || '', map: uidOf, chats: B.chats, types, bot: bc, tb, doso: SO.dosoCfg(await G.jsonProp('DOSO_CFG', {})), VP: base.test ? 'ViPhamThu' : 'ViPham',
      who: u => names[u] || 'Người lạ', staffOf: u => (B.users[u] || {}).staff || '', linked: u => !!(B.users[u] || {}).staff, chatName: () => (B.chats[base.chat] || {}).name || (/^U/.test(base.chat || '') ? 'Chat riêng' : 'Nhóm'),
      tamSet: (k, v, s) => tamSet(env, k, v, s), once: (k, s) => once(env, k, s), tamDel: k => env.DB.prepare('DELETE FROM line_tam WHERE k=?').bind(k).run(),
      tamGet: async k => { const r = await env.DB.prepare('SELECT v FROM line_tam WHERE k=? AND het>?').bind(k, now()).first(); return r ? JSON.parse(r.v) : null; },
      tamList: async p => (await all(env, 'SELECT k,v FROM line_tam WHERE k>=? AND k<? AND het>? ORDER BY het', p, p + '~', now())).map(r => ({ k: r.k, v: JSON.parse(r.v) })),
      notify: async o => base.test ? { id: 0, sent: 0 } : notify(env, o), caTxt: VP.caTxt, parse: a => parseStaff(a, base.tagged, X.staff), nv: (x, a) => VP.hoso(x, a)
    });
    X.vpRows = o => vpRows_({ rows: (s, q) => G.rows(X.VP, q) }, o);
    // cách gọi người đang ra lệnh: chủ app = anh, trưởng ca = anh/chị; đổi ở kv line_cfg.xung {tên: 'anh'}
    X.a = (cfg.xung || {})[X.me.staff] || (X.me.perm && ql.indexOf(X.me.staff) < 0 && nv.indexOf(X.me.staff) < 0 ? 'Anh' : 'Anh/Chị'); X.a = X.a[0].toUpperCase() + X.a.slice(1);   // anh dặn 25/12: chữ Anh luôn viết hoa
    X.t0 = base.t0 || now();
    /** Lấy 1 mục ('k') hoặc làm 1 việc ('lam') ở lượt gọi riêng (binding TU = chính Worker này) cho khỏi vượt 50 truy vấn D1; không có binding thì làm tại chỗ */
    X.xa = async (loai, o) => {
      const b = { loai, o, chat: X.chat, uid: X.uid, kotag: X.kotag ? 1 : 0, origin: X.origin }, hong = () => loai === 'k' || loai === 'bao' ? null : { msgs: [{ m: textMsg('Có 1 việc chưa làm được do app bận, nhắn lại giúp bot việc đó.', {}), id: '' }] };
      if (!env.TU || !base.k) { try { return await trong(env, b); } catch (e) { console.error('line trong', e && e.stack || e); return hong(); } }
      try { const r = await env.TU.fetch(new Request('https://trong/api/line/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': base.k }, body: JSON.stringify(b) })); if (r.ok) return (await r.json()).kq; console.error('line trong ' + r.status + ' ' + (await r.text()).slice(0, 200)); } catch (e) { console.error('line trong', e && e.message); }
      return hong();
    };
    X.reply = async (msgs, quick) => {
      if (X.gom) { const mids = msgs.filter(Boolean).map(m => { const id = 'T~' + Math.random().toString(36).slice(2, 10); X.gom.push({ m, id }); return id; }); return { ok: true, mids, gom: 1 }; }   // đang gom tin của nhiều việc (tl.js)
      if (X.sent) return { ok: false }; X.sent = 1; msgs = msgs.filter(Boolean);
      // nói với quản lý: thẻ, hình luôn có 1 câu mở đầu; truoc = câu xin lỗi khi vừa được dạy lại
      if (X.noiQL && msgs.length) { const dau = X.truoc, chu = /^text/.test(msgs[0].type), th = base.test && !base.chiXem && !chu ? '[Thử] ' : ''; if (chu) { if (dau) msgs[0].text = dau + '\n' + msgs[0].text.replace(/^(\[Thử\] )?Dạ, (em )?/, (m, a, b) => (a || '') + (b ? 'Em ' : '')).replace(/^\p{Ll}/u, c => c.toUpperCase()); } else if (msgs.length < 5) msgs = [textMsg(th + (dau || (X.loi || 'Dạ, em gửi {a} ạ.').replace(/\{a\}/g, X.a)), {})].concat(msgs); }
      if (X.duoi && msgs.length < 5) msgs = msgs.concat([textMsg(X.duoi, {})]);   // hỏi lại y câu cũ: kèm lựa chọn
      if (msgs.some(m => m && m.type === 'textV2')) { const mem = X.chat === X.uid ? new Set() : await coMat(X, msgs), ten = {}; Object.values(B.users).forEach(u => { ten[u.uid] = u.staff || u.name; }); msgs = msgs.map(m => locTag(m, mem, ten)); }
      let r = await sendMsgs(X.token, 'reply', { replyToken: X.ev.replyToken }, msgs, quick);
      if (!r.ok) {
        X.err = r.msg; await ghiLoi(env, X.chat, r).catch(() => {});
        // không trả lời được thì gửi thẳng, chỉ ở chat riêng + nhóm thử (gửi thẳng tính vào hạn mức tin tháng theo số người)
        if (X.chat === X.uid || base.test) { r = await sendMsgs(X.token, 'push', { to: X.chat }, msgs, quick); if (!r.ok) await ghiLoi(env, X.chat, r).catch(() => {}); }
      }
      r.mids = ((r.j || {}).sentMessages || []).map(x => x.id).filter(Boolean); return r;
    };
    X.help0 = () => X.reply([textMsg(NVGOI, X.map)]); X.help = () => { X.chiXem = base.chiXem = 1; X.loi = 'Dạ, em làm được mấy nhóm việc này, {a} vuốt ngang để xem ạ.'; const M = menu(X); return X.reply([setFB(M.msg, { type: 'text', text: M.fb.slice(0, 4900) })]); }; X.toi = () => { base.chiXem = 1; return toi(X); };
    X.say = (t, quick) => X.reply([textMsg((base.test && !base.chiXem && !/^[⚠️🔎]/u.test(t) ? '[Thử] ' : '') + (X.noiQL ? lePhep(t, X.a, X.staff, X.loi) : t), X.map)], quick);
    return gan1(X);
  }

  /** Lệnh dấu # đã bỏ (anh chốt 25/12). Chỉ còn nút trên thẻ cũ gửi '#nv Tên', '#ctnv 3'; ai tag bot mà quen tay gõ # thì bỏ dấu đi, hiểu như câu thường */
  const boThang = t => String(t).trim().replace(/^[#＃]\s*(nv|hoso)(?=\s|$)/i, 'hồ sơ').replace(/^[#＃]\s*vipham(?=\s|$)/i, 'sổ vi phạm').replace(/^[#＃]\s*baocao(?=\s|$)/i, 'bảng việc hằng ngày').replace(/^[#＃]\s*ctnv(?=\s+\d)/i, 'thi đua môn số').replace(/^[#＃]\s*ctnv(?=\s|$)/i, 'thi đua chi tiết').replace(/^[#＃]\s*(?=\d)/, 'thông báo ').replace(/^[#＃]+\s*/, '');
  const NVGOI = 'Bot chỉ nhận lệnh của quản lý. Việc của bạn thì tag bot ghi: "em xong" (gửi kèm ảnh), "nộp biên bản" hoặc "việc của em". Xem số, xem lịch thì mở app nhé.';
  const toi = X => X.say('👤 ' + (X.me.name || 'Bạn') + '\nNhân viên: ' + (X.me.staff ? X.me.staff + ' ✅' : 'chưa ghép, nhờ quản lý ghép trong app') + '\nQuyền ra lệnh: ' + (X.me.perm ? 'có ✅' : 'không'));

  /* ================== WEBHOOK ================== */
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  async function sigOk(secret, raw, sig) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), a = b64(await crypto.subtle.sign('HMAC', k, raw));
    let d = a.length ^ String(sig || '').length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ String(sig || '').charCodeAt(i); return !d;
  }
  async function hook(env, req, url, ctx) {
    if (req.method !== 'POST') return new Response('ok');
    const sec = await secOf(env); if (!sec.k || url.searchParams.get('k') !== sec.k) return new Response('sai mã', { status: 403 });
    const raw = await req.arrayBuffer(); if (sec.secret && !(await sigOk(sec.secret, raw, req.headers.get('x-line-signature')))) return new Response('sai chữ ký', { status: 403 });
    let B; try { B = JSON.parse(new TextDecoder().decode(raw)); } catch { return new Response('ok'); }
    const p = handle(env, sec, B, url.origin).catch(e => console.error('line', e && e.stack || e));
    if (ctx && ctx.waitUntil) ctx.waitUntil(p); else await p;
    return new Response('ok');
  }
  async function handle(env, sec, B, origin) {
    const evs = Array.isArray(B.events) ? B.events : []; if (!evs.length) return;
    const cfg = await cfgOf(env), fw = [], today = nowInfo_().date; if (today >= cfg.tu) await batDau(env, today);
    for (const ev of evs) {
      if (ev.webhookEventId && await once(env, 'ev:' + ev.webhookEventId, 86400)) continue;   // LINE gửi lại
      let mine = false; try { mine = await one(env, sec, cfg, ev, origin); } catch (e) { mine = true; console.error('line ev', e && e.stack || e); if (ev.replyToken) await sendMsgs(sec.token, 'reply', { replyToken: ev.replyToken }, [{ type: 'text', text: '⚠️ Bot đang lỗi, thử lại sau ít phút.' }]).catch(() => {}); }
      if (!mine) fw.push(ev);
    }
    if (fw.length && sec.gas) {
      try { await fetch(sec.gas, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, B, { events: fw })), redirect: 'manual', signal: AbortSignal.timeout(25000) }); } catch (e) { console.warn('line gas', e && e.message); }
    }
  }
  /** 1 sự kiện. true = app đã lo, false = chuyển sang GAS (nếu còn) */
  async function one(env, sec, cfg, ev, origin) {
    const src = ev.source || {}, chat = src.groupId || src.roomId || src.userId || '', uid = src.userId || '', today = nowInfo_().date, live = today >= cfg.tu;
    if (!chat || ev.mode === 'standby') return live;
    const B = await book(env), me = B.users[uid] || {}, dm1 = chat === uid, G0 = B.chats[chat], test = !live && (dm1 ? !!me.perm : !!(G0 && G0.test));
    // danh bạ + thành viên nhóm: ghi nhận cả lúc còn chạy thử
    if (uid && UID.test(uid) || !dm1) await seen(env, sec, B, src, chat, uid).catch(e => console.warn('line seen', e && e.message));
    if (ev.type === 'memberJoined' || ev.type === 'memberLeft') { const inn = ev.type === 'memberJoined' ? 1 : 0; for (const m of ((ev.joined || ev.left || {}).members || [])) if (UID.test(m.userId || '')) { await env.DB.prepare('INSERT INTO line_mem(chat,uid,inn,last) VALUES(?,?,?,?) ON CONFLICT(chat,uid) DO UPDATE SET inn=excluded.inn,last=excluded.last').bind(chat, m.userId, inn, now()).run(); if (inn) await seen(env, sec, B, Object.assign({}, src, { userId: m.userId }), chat, m.userId); } return live; }
    if (!live && !test) return false;
    if (G0 && G0.block) return true;
    const base = { t0: now(), k: sec.k, ev, cfg, token: sec.token, chat, uid, me: B.users[uid] || { uid, name: '', staff: '', perm: 0 }, book: B, test, origin, tagged: [], tagUids: [] };
    if (ev.type === 'postback') {
      const da = String((ev.postback || {}).data || '');
      if (/^h=/.test(da)) return true;   // nút trên thẻ cũ: đã bỏ, ai bấm cũng không chạy (4.75.1)
      const m = /(?:^|&)dn=(\d+)/.exec(da); if (!m) return false;
      const X = await mkCtx(env, base); return TB.onAck(X, +m[1]);
    }
    if (ev.type !== 'message') return live;
    const m = ev.message || {}, tt = !dm1 && cfg.nhom.tt && (B.chats[chat] || {}).tt && uid;
    if (m.type !== 'text') {
      let used = false; if (m.type === 'image' && uid && (cfg.nhom.vp || cfg.nhom.giao)) used = await VP.image(await mkCtx(env, base));
      if (tt && !used) await TB.ttAdd(env, today, chat, uid, m.type);
      return true;
    }
    // bỏ phần @tag, nhớ người được tag
    let text = String(m.text || ''), goi = false, cauTen = text; ((m.mention && m.mention.mentionees) || []).slice().sort((a, b) => b.index - a.index).forEach(x => { cauTen = cauTen.slice(0, x.index) + ' ' + (x.isSelf ? '' : (B.users[x.userId] || {}).staff || '') + ' ' + cauTen.slice(x.index + x.length); if (x.isSelf) { goi = true; text = text.slice(0, x.index) + ' ' + text.slice(x.index + x.length); return; } if (x.userId) { base.tagUids.unshift(x.userId); const s = (B.users[x.userId] || {}).staff; if (s) base.tagged.unshift(s); } text = text.slice(0, x.index) + ' ' + text.slice(x.index + x.length); });
    text = text.trim(); if (base.tagged.length) base.cauTen = cauTen.replace(/[ \t]+/g, ' ').replace(/ ([,.;:])/g, '$1').trim();   // câu có tên người được tag ở đúng chỗ
    const tuNhien = cfg.nhom.hoi && (dm1 || goi), q = m.quotedMessageId || '';   // tin gõ dấu # mà không tag bot = tin thường, bot im
    if (tt) await TB.ttAdd(env, today, chat, uid, 'text');
    if (!tuNhien && !(q && base.me.staff && cfg.nhom.hoi)) return true;
    const X = await mkCtx(env, base);
    if (base.me.perm) {
      if (q && !goi && text && await GT.nhan(X, text, q, false)) return true;
      if (tuNhien) await noi(X, boThang(text)); return true;
    }
    return nhanVien(X, boThang(text), q, tuNhien);
  }
  /** Nhân viên: báo xong việc, nộp biên bản, xem việc của mình, trả lời giải trình. goi = có tag bot hoặc nhắn riêng; không thì phải bấm Trả lời đúng tin của bot */
  async function nhanVien(X, t, q, goi) {
    const V = !X.tagged.length && hieuNv(t), nop = V && (V.k === 'xong' || V.k === 'bb'), w = nop && q ? await X.tamGet('mid:' + q) : null, id = w && w[X.me.staff] || 0, xong = () => VP.xong(X, id || V.so || '', V.k === 'bb' && !id ? 'bb' : '');
    if (nop && X.cfg.nhom.giao && (id || goi && await VP.coViec(X, V.k === 'bb' ? 'bb' : ''))) { await xong(); return true; }
    if (t && await GT.nhan(X, t, q, goi && !(V && !nop))) return true;
    if (!goi) return true;
    if (V && (V.k === 'toi' || X.cfg.nhom.giao)) { if (V.k === 'toi') await X.toi(); else if (V.k === 'viec') await VP.viecList(X); else await xong(); return true; }
    if (!await X.once('nvtag:' + X.chat + ':' + X.uid, 600)) { await X.help0(); }
    return true;
  }
  /** Chạy kết quả đã hiểu; lỗi nghiệp vụ của app thì nói lại cho người hỏi */
  async function chay(X, o, goc) {
    if (o.k === 'hoilai') X.ctxMoi = Object.assign(X.ctxMoi || {}, { hoi: { q: String(goc || '').slice(0, 1500), h: o.t, r: o.r || null, at: now() } });
    try { await lam(X, o, goc); } catch (e) { if (!e || !(e.status || e instanceof UserErr)) throw e; await X.say(e.message); }
    await luuCtx(X); if (X.err) console.error('line noi: ' + X.err); return true;
  }
  /** Câu nói tự nhiên: so với kho câu mẫu + từ khoá (doc.js), hiểu là làm luôn; không hiểu thì gợi ý vài câu gần giống. Không dùng AI */
  async function noi(X, text) {
    // chỉ quản lý được ra lệnh, hỏi số (anh chốt 25/12). NV đi đường nhanVien(); tới đây chỉ khi NV bấm nút trên thẻ
    if (!X.me.perm) return await X.once('nvtag:' + X.chat + ':' + X.uid, 600) ? null : X.help0();
    X.noiQL = true; let t = String(text || '').trim(); const kt = /[\s,(]*(đừng|không cần|khỏi|không|ko|k) tag( tên| ai)?[).]*/i; if (kt.test(t)) { X.kotag = true; t = t.replace(kt, ' ').trim(); }
    if (X.tagUids.length && !X.tagged.length) return X.say('Người vừa tag chưa ghép tên nhân viên. Vào app › Bot LINE › Tài khoản để ghép.');
    if (!t && !X.tagged.length) return X.say('Dạ, bot nghe ạ. Ví dụ: "có gì cần xử lý", "ai giữ tiền", "ai dưới 80%". Nói "em làm được gì" để xem hết.');
    const ctx = await docCtx(X), sc = norm(t).replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim(); X.ctxCu = ctx;
    // dạy bot: "sai rồi, ý anh là…", "nhớ nhé, chốt sổ là kiểm quỹ", "em đã học gì", "quên câu 3"
    const toi = X.me.staff || X.me.name || '', LH0 = (await kvGet(X.env, 'line_hoc')) || [], LH = HOC.cuaToi(LH0, toi);
    // chọn số trong danh sách bot vừa đưa → làm luôn và nhớ cho lần sau
    { const m = /^(?:so |cau |y |chon )?([1-5])(?: (?:di|nhe|nha|e|em))*$/.exec(sc), c = ctx && ctx.chon && now() - ctx.chon.at < 9e5 ? ctx.chon : null; if (m && c && c.ds[+m[1] - 1]) return dayBot(X, { k: 'sua', la: c.ds[+m[1] - 1], nhe: 1 }, LH0, { hoi: { sua: c.q } }); }
    let day = HOC.cauDay(t, X.staff); if (!day && ctx && ctx.hoi && ctx.hoi.sua && now() - ctx.hoi.at < 6e5 && !/^(thoi|khong|bo|bo qua|khoi)( em| can| di| nhe)*$/.test(sc)) day = { k: 'sua', la: t };
    if (day) return dayBot(X, day, LH0, ctx);
    const hoi = ctx && ctx.hoi && now() - ctx.hoi.at < 6e5 ? ctx.hoi : null, chi = hoi ? chiTen(t, X.tagged, X.staff) : [];   // hoi = câu bot vừa hỏi lại
    const lap = ctx && ctx.qat && now() - ctx.qat < 3e5 && (ctx.q || []).slice(-1)[0] === t.slice(0, 200);
    X.ctxMoi = { hoi: null, chon: null, qat: now(), q: ((ctx && ctx.q) || []).concat([t.slice(0, 200)]).slice(-3) };
    if (chi.length) X.ctxMoi.q[X.ctxMoi.q.length - 1] = String(hoi.q).slice(0, 200);
    const t2 = HOC.thayTu(t, LH); if (t2) t = t2; const gn = HOC.giong(t, LH, X.staff);   // câu có chữ riêng / giống câu đã dạy
    if (/^(cam on|thank|thanks|tks|gioi|tot|hay|ok|oke|duoc roi)\b.{0,20}$/.test(norm(t))) { X.chiXem = 1; return X.say('Dạ, không có gì ạ. ' + X.a[0].toUpperCase() + X.a.slice(1) + ' cần gì cứ tag bot nhé.'); }
    // chào hỏi, hỏi bot làm được gì, thử xem bot có nhận tin không
    const cn = norm(t).replace(/[?!.,~]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^((alo|hello|hi|chao|hey|e|nay|test|bot|em|oi|a lo|nhe|nha|a|ban|buoi (sang|trua|chieu|toi))\s*)+$/.test(cn) || /^(alo |bot |em )*(co )?(nhan|thay|doc|nghe) (duoc )?(tin( nhan)?|anh|chi)( cua (anh|chi|minh))?( noi)?( chua| khong| ko| k)?$/.test(cn) || /^(bot |em )*(co (do|day)|con (do|day|song)|dau roi)( khong| ko| k| chu)?$/.test(cn)) { X.chiXem = 1; return X.say('Dạ, bot nhận được rồi ạ. Bot làm được các việc như: "có gì cần xử lý", "ai giữ tiền", "ai dưới 80%".'); }
    if (/^(alo |bot |em |the )*(co the |biet |giup |lam duoc |la )*(lam duoc |lam |giup duoc |giup |biet )*(nhung |cac )?(viec |cai )?(gi|nhung gi|ai)( vay| the| cho anh| khong| nhi| a)*$/.test(cn) && /\b(lam|giup|biet|em la|bot la)\b/.test(cn)) { X.chiXem = 1; return X.help(); }
    const gt = await GT.mo(X); X.mons = await tenMon(X.env); const E = { staff: X.staff, tagged: X.tagged, now: X.now, ctx, gt: gt.length > 0, mons: X.mons }, hieu = (c, e) => DOC.hieuHet(c, Object.assign({}, E, e));
    if (/\b(em|bot)\b.*\b(nen tang|dua (vao|tren)|chay bang|cong nghe|lay so (o|tu) dau|(o|tu) dau (ra|co) so)\b/.test(sc) && !X.tagged.length) { X.chiXem = 1; return X.say('Bot nằm trong app 58250, số lấy từ các mục trong app, hiểu câu theo kho câu mẫu có sẵn.'); }
    // bot vừa hỏi "Giao cho bạn nào?", "Nội dung thông báo là gì?" thì câu này là câu trả lời
    if (chi.length) { const c = ghepTen(hoi, chi), g = hieu(c, { tagged: [] }); if (g && g.k !== 'hoilai') return chay(X, g, c); }
    if (hoi && !chi.length && /thông báo/i.test(hoi.h || '') && /nội dung/i.test(hoi.h || '') && t && !/^(thoi|khong|bo|bo qua|khoi|huy)( em| can| di| nhe)*$/.test(sc)) return chay(X, { k: 'lenh', key: 'trienkhai', args: t }, t);
    // câu đã dạy: hiểu theo nghĩa đã dạy
    const T = timTen(t, X.tagged, X.staff).ten; if (gn && gn.d === 1) { const g = theoDay(gn.x.la, t, T, E); if (g) { await ghiLa(X.env, t, g, 2, toi); return chay(X, g, t); } }
    let o = hieu(t); if (!o && gn && gn.d >= 0.75) { const g = theoDay(gn.x.la, t, T, E); if (g && ['xem', 'loc', 'mon', 'nv'].indexOf(g.k) >= 0) o = g; }
    // nhiều việc cho nhiều người được tag: đọc theo câu có tên, việc nào của người nấy
    const vp2 = X.cauTen && viPham(boThang(X.cauTen), [], X.staff); if (vp2 && vp2.k !== 'lenh') { o = vp2; t = boThang(X.cauTen); X.tagged = []; }   // tag nhiều bạn, mỗi bạn 1 lỗi
    else if (X.cauTen && /[,;.]\s|\s(rồi|roi|và|va)\s/i.test(X.cauTen) && !/[:\n]/.test(t)) { const c = boThang(X.cauTen), o2 = hieu(c, { tagged: [] }); if (o2 && o2.k === 'chuoi') { o = o2; t = c; X.tagged = []; } }
    if (o && o.k === 'bc' && o.bo === 'tu' && /\bnhu (moi|thuong|hom)/.test(sc)) { const c = await hayHoi(X, toi); if (c) { const g = hieu(c); if (g) { o = g; t = c; } } }
    await ghiLa(X.env, t, o || 'không rõ', 1, toi); if (o) o = thich(X, o, t, LH, toi, hieu);
    // hỏi lại y câu vừa hỏi: vẫn gửi, kèm vài ý khác để chọn số
    if (o && lap && ['xem', 'loc', 'nv', 'bc'].indexOf(o.k) >= 0) { const ds = khacY(o, t, E); if (ds.length) { X.ctxMoi.chon = { q: t.slice(0, 200), ds, at: now() }; X.duoi = 'Nếu chưa đúng ý, ' + X.a + ' nhắn số:\n' + ds.map((c, i) => (i + 1) + '. ' + c[0].toUpperCase() + c.slice(1)).join('\n'); } }
    if (o) return chay(X, o, t);
    X.chiXem = 1; const Y = goiY(t, E).slice(0, 3); if (!Y.length) Y.push('báo cáo', 'có gì cần xử lý', 'menu'); X.ctxMoi.chon = { q: t.slice(0, 200), ds: Y, at: now() };
    await X.say('Câu này em chưa học. {a} nhắn số để em làm và nhớ luôn cho lần sau:\n' + Y.map((c, i) => (i + 1) + '. ' + c[0].toUpperCase() + c.slice(1)).join('\n') + '\nHoặc nói lại cách khác giúp em.'); return luuCtx(X);
  }
  /** Câu người này hay hỏi nhất quanh giờ này (±45 phút, từ 2 ngày trở lên), để hiểu "như mọi khi" */
  async function hayHoi(X, toi) {
    const L = (await kvGet(X.env, 'line_la')) || [], G = {}; L.forEach(x => { if (x.n !== toi || typeof x.kq === 'string' || !x.kq || ['xem', 'bc', 'loc', 'mon'].indexOf(x.kq.k) < 0) return; const d = new Date(x.at + 252e5), m = d.getUTCHours() * 60 + d.getUTCMinutes(), c = norm(x.q); if (Math.abs(m - X.now.min) > 45 || /\bnhu (moi|thuong|hom)/.test(c)) return; const g = G[c] = G[c] || { q: x.q, d: new Set() }; g.d.add(d.toISOString().slice(0, 10)); });
    const T = Object.values(G).sort((a, b) => b.d.size - a.d.size)[0]; return T && T.d.size > 1 ? T.q : '';
  }
  /** Sở thích đã dặn: "báo cáo thì gửi thẻ", "báo cáo sáng thì gửi kèm sim vas" */
  function thich(X, o, t, LH, toi, hieu) {
    const T = LH.filter(x => x.k === 'thich'); if (!T.length) return o; const b = doiBc(o, t); if (b.k !== 'bc' || b.ten && b.ten.length) return o;
    const H = x => x.bo === 'tu' || x.bo === b.bo, kieu = T.filter(x => H(x) && x.kieu !== 'kem').sort((x, y) => (x.bo === 'tu') - (y.bo === 'tu'))[0], r = kieu && kieu.kieu === 'the' ? Object.assign({}, b, { the: 1 }) : b;
    const kem = T.filter(x => H(x) && x.kieu === 'kem').map(x => { const g = hieu(x.la); return g && ['xem', 'loc', 'mon', 'nv', 'bc'].indexOf(g.k) >= 0 && !g.doi ? Object.assign(g, { goc: x.la }) : null; }).filter(Boolean).slice(0, 2);
    return kem.length ? { k: 'chuoi', ds: [Object.assign(r, { goc: t })].concat(kem), chac: 1 } : r;
  }
  /** Vài ý khác với ý vừa làm, để chọn khi người hỏi lặp lại câu */
  function khacY(o, t, E) {
    const b = doiBc(o, t), S = { st: ['thi đua hôm nay', 'thi đua nhân viên', 'luỹ kế siêu thị và nhân viên'], td: ['thi đua hôm nay', 'thi đua siêu thị luỹ kế', 'thi đua nhân viên'], homnay: ['thi đua siêu thị luỹ kế', 'thi đua nhân viên'], giua: ['ai dưới 100%', 'ngành hàng hôm nay', 'luỹ kế siêu thị và nhân viên'], toi: ['ai dưới 100%', 'thi đua siêu thị luỹ kế', 'ngành hàng hôm nay'], luy: ['báo cáo sáng', 'chi tiết nhân viên', 'tháng này ai dưới 100%'], sang: ['luỹ kế siêu thị và nhân viên', 'báo cáo trưa'], ct: ['thi đua siêu thị luỹ kế', 'báo cáo sáng'], tu: ['báo cáo sáng', 'báo cáo trưa', 'có gì cần xử lý'] };
    if (b.k === 'bc' && !(b.ten || []).length) return S[b.bo] || []; if (b.k === 'bc') return ['báo cáo ' + b.ten[0], b.ten[0] + ' hôm nay sao rồi'];
    const g = x => x && [x.k, x.cd, x.d, x.op].join('|'); return goiY(t, E).filter(c => { const x = DOC.hieuHet(c, Object.assign({}, E, { ctx: null })); return x && g(x) !== g(o); }).slice(0, 3);
  }
  /** 1 mục hoặc 1 việc của câu nhiều việc, chạy ở lượt gọi riêng, trả tin về cho lượt chính gửi. b = {loai, o, chat, uid, kotag, origin} */
  async function trong(env, b) {
    if (b.loai === 'cron') { await tuDong(env); return { ok: 1 }; }
    if (b.loai === 'bb') { const v = await env.DB.prepare("SELECT * FROM line_viec WHERE id=? AND kind='bb' AND done=0").bind(+b.id || 0).first(); if (v) await quaHan(env, notify, v); return { ok: 1 }; }
    if (b.loai === 'bao') { for (const x of b.o || []) await notify(env, x).catch(e => console.warn('line bao', e && e.message)); return { ok: 1 }; }
    const sec = await secOf(env), cfg = await cfgOf(env), B = await book(env), me = B.users[b.uid], G0 = B.chats[b.chat]; if (!me || !me.perm) fail(403, 'Chưa đủ quyền.');
    const X = await mkCtx(env, { k: '', ev: {}, cfg, token: sec.token, chat: b.chat, uid: b.uid, me, book: B, test: nowInfo_().date < cfg.tu && (b.chat === b.uid || !!(G0 && G0.test)), origin: b.origin || '', tagged: [], tagUids: [] }), nv = e => e && (e.status || e instanceof UserErr); X.noiQL = true; X.kotag = !!b.kotag;
    if (b.loai === 'k') { try { return await layK(X, b.o); } catch (e) { if (!nv(e)) throw e; return { t: e.message, ai: [] }; } }
    X.gom = []; X.ctxMoi = {}; try { await lam(X, b.o, ''); } catch (e) { if (!nv(e)) throw e; await X.say(e.message); }
    return { msgs: X.gom.map(g => Object.assign({ m: g.m, id: g.id }, g.m.type === 'text' ? {} : { fb: chuCua(g.m) })), vua: X.vua || null, tap: X.tapK || null, ctx: X.ctxMoi, loi: X.loi || '' };
  }
  /** Cron: "trễ thì ghi lỗi", "xong báo lại anh" (chạy cả lúc thử; chỉ báo trong app cho người đã dặn, không nhắn nhóm) */
  async function tuDong(env) {
    const sec = await secOf(env), cfg = await cfgOf(env), t = nowInfo_(), test = t.date < cfg.tu, mk = async x => { const B = await book(env), me = B.users[x.byid] || { uid: x.byid, name: x.by || '', staff: '', perm: 1 }; return mkCtx(env, { k: '', ev: {}, cfg, token: sec.token, chat: x.chat || '', uid: x.byid || '', me, book: B, test, tagged: [], tagUids: [] }); },
        bao = (X, title, body) => { const n = X.me.staff && X.qlTen.indexOf(X.me.staff) >= 0 ? X.me.staff : ''; return notify(env, { kind: 'bot', title: (test ? '[Thử] ' : '') + title, body, url: '/#line', admin: !n, staff: n ? [n] : false, force: true }); };
      await cronPhat(env, t, mk, bao).catch(e => console.error('line phat', e && e.stack || e));
    await cronTheo(env, H, t, mk, bao).catch(e => console.error('line theo', e && e.stack || e));
  }
  /** Nghĩa đã dạy (la) áp vào câu đang nói: câu không có tên trong nghĩa thì lấy tên ở câu nói, "là thông báo" thì lấy nội dung ở câu nói */
  function theoDay(la, cau, T, E) {
    if (/^(la )?((dang |tao |gui |lam )*(1 |mot )?thong bao)( (cho )?(ca )?nhom)?$/.test(norm(la).replace(/[.,!]+/g, '').trim())) return { k: 'lenh', key: 'trienkhai', args: String(cau).trim() };
    const N = timTen(la, [], E.staff).ten; if (N.length === 1 && T.length === 1 && N[0] !== T[0]) la = la.replace(N[0], T[0]);
    const g = DOC.hieuHet(la, Object.assign({}, E, { tagged: N.length ? [] : T, ctx: null })); return g && ['hoilai', 'ngoai', 'sosai'].indexOf(g.k) < 0 ? g : null;
  }
  /** Quản lý dạy bot (hoc.js). Chỉ học cách hiểu câu, không tự thêm việc mới */
  async function dayBot(X, d, L, ctx) {
    X.chiXem = 1; const by = X.me.staff || X.me.name || '', luu = x => { const M = HOC.them(L, Object.assign({ by, at: now() }, x)); return M ? kvSet(X.env, 'line_hoc', M).then(() => 1) : 0; }, day = 'Đã học đủ ' + HOC.HOC_MAX + ' câu. Bỏ bớt ở app › Menu › BOT › Bot LINE › Dạy bot rồi dạy thêm.';
    if (d.k === 'ds' && d.toi) {
      const M = L.filter(x => (x.by || '') === by), G = {}; ((await kvGet(X.env, 'line_la')) || []).forEach(x => { if (x.n !== by || !x.kq || typeof x.kq === 'string') return; const c = norm(x.q), g = G[c] = G[c] || { q: x.q, n: 0, h: {} }, h = new Date(x.at + 252e5).getUTCHours(); g.n++; g.h[h] = (g.h[h] || 0) + 1; });
      const H = Object.values(G).filter(g => g.n > 1).sort((a, b) => b.n - a.n).slice(0, 6).map(g => '· "' + short(g.q.replace(/\s+/g, ' '), 50) + '", ' + g.n + ' lần, hay hỏi lúc ' + Object.keys(g.h).sort((a, b) => g.h[b] - g.h[a])[0] + 'h');
      return X.say((M.length ? 'Đã nhớ ' + M.length + ' điều {a} dặn.\n' + M.slice(-20).map(x => x.id + '. "' + short(x.q.replace(/\s+/g, ' '), 60) + '" ' + (x.k === 'thich' ? 'thì ' + (x.kieu === 'kem' ? 'gửi kèm ' : '') : 'là ') + short(x.la, 60)).join('\n') : 'Chưa được {a} dặn riêng điều nào.') + (H.length ? '\nMấy câu {a} hay hỏi:\n' + H.join('\n') : '') + (M.length ? '\nBỏ điều nào thì ghi "quên câu ' + M[M.length - 1].id + '".' : '\nVí dụ: "nhớ nhé, báo cáo thì gửi thẻ", "nhớ nhé, báo cáo sáng thì gửi kèm sim vas".'));
    }
    if (d.k === 'thich') {
      const E = { staff: X.staff, tagged: [], now: X.now, mons: await tenMon(X.env) }, hi = c => { const o = DOC.hieuHet(c, E); return o ? doiBc(o, c) : null; }, a = hi(d.q), b = d.kieu === 'kem' ? hi(d.la) : null;
      if (!a || a.k !== 'bc' || (a.ten || []).length) return X.say('Phần dặn này chỉ dùng cho báo cáo. Ví dụ: "nhớ nhé, báo cáo sáng thì gửi kèm sim vas".');
      if (d.kieu === 'kem' && (!b || ['xem', 'loc', 'mon', 'nv', 'bc'].indexOf(b.k) < 0)) return X.say('Chưa hiểu phần gửi kèm "' + short(d.la, 60) + '". Nói tên mục rõ hơn giúp bot.');
      return X.say(await luu({ k: 'thich', q: d.q.slice(0, 60), la: d.la.slice(0, 120), kieu: d.kieu, bo: a.bo }) ? 'Đã nhớ. Từ giờ {a} hỏi "' + d.q + '" thì ' + (d.kieu === 'kem' ? 'gửi kèm ' + d.la : d.la) + '.' : day);
    }
    if (d.k === 'ds') return X.say(L.length ? 'Đã học ' + L.length + ' câu.\n' + L.slice(-25).map(x => x.id + '. "' + short(x.q.replace(/\s+/g, ' '), 60) + '" ' + (x.k === 'thich' ? 'thì ' + (x.kieu === 'kem' ? 'gửi kèm ' : '') : 'là ') + short(x.la, 60)).join('\n') + '\nBỏ câu nào thì tag bot ghi "quên câu ' + L[L.length - 1].id + '".' : 'Chưa được dạy câu nào. Ví dụ: "nhớ nhé, chốt sổ là kiểm quỹ", hoặc khi bot hiểu sai thì ghi "sai rồi, ý anh là…".');
    if (d.k === 'quen') { const x = L.find(y => d.id ? y.id === d.id : norm(y.q) === norm(d.q)); if (!x) return X.say('Không thấy câu đó. Ghi "em đã học gì" để xem số thứ tự.'); await kvSet(X.env, 'line_hoc', L.filter(y => y !== x)); return X.say('Đã quên "' + short(x.q, 80) + '".'); }
    if (d.k === 'tu') { if (/^(ai|xem|em|anh|chi|bot|co|khong|hom nay|hom qua|mai|thang|tuan|ok|thoi|sai|.)$/.test(norm(d.q))) return X.say('Chữ "' + d.q + '" dùng quá nhiều nên học vào dễ nhầm. Chọn cụm khác giúp bot.'); return X.say(await luu({ k: 'tu', q: d.q.slice(0, 60), la: che(d.la).s.slice(0, 200) }) ? 'Đã nhớ. Từ giờ "' + d.q + '" là "' + d.la + '".' : day); }
    const q0 = ctx && (ctx.hoi && ctx.hoi.sua || (ctx.q || []).slice(-1)[0]); if (!q0) return X.say('Chưa thấy câu trước để sửa. Nhắn lại câu đó giúp bot.');
    X.ctxMoi = { q: [q0], cho: null, hoi: null };
    const hoiY = async s => { X.ctxMoi.hoi = { q: q0, h: s, sua: q0, at: now() }; await X.say(s); return luuCtx(X); };
    if (!d.la) { X.truoc = 'Dạ, em xin lỗi ' + X.a + ' ạ.'; return hoiY('Ý của câu "' + short(q0.replace(/\s+/g, ' '), 60) + '" là gì? Ví dụ: "là thông báo cả nhóm", "xem tiền NV giữ".'); }
    X.mons = await tenMon(X.env); const O = theoDay(d.la, q0, X.tagged.length ? X.tagged : timTen(q0, [], X.staff).ten, { staff: X.staff, now: X.now, mons: X.mons });
    if (!O) return hoiY('Chưa hiểu ý này. Nói cách khác giúp bot, ví dụ: "là thông báo cả nhóm", "xem tiền NV giữ".');
    const co = await luu({ k: 'cau', q: che(q0).s, la: che(d.la).s.slice(0, 200) }), v = await X.tamGet('vua:' + X.chat + ':' + X.uid), go = v && v.q === q0 ? await huy(X, 1) : '';
    X.chiXem = 0; X.sent = 0; X.truoc = (d.nhe ? 'Dạ, em nhớ rồi ạ.' : 'Dạ, em xin lỗi ' + X.a + ', em hiểu rồi ạ.') + (co ? ' Lần sau gặp câu này em sẽ làm đúng.' : '') + (go ? '\n' + go.replace(/^Đã /, 'Em đã ') : '');
    return chay(X, O, q0);
  }
  /** Câu bot chưa hiểu trong 7 ngày, bỏ câu đã dạy / đã bỏ qua */
  async function chuaHieu(env) {
    const L = (await kvGet(env, 'line_la')) || [], H0 = (await kvGet(env, 'line_hoc')) || [], co = new Set(H0.filter(x => x.k === 'cau').map(x => norm(x.q))), th = new Set();
    return L.filter(x => { const k = norm(x.q); if (x.d || now() - x.at > 7 * 864e5 || co.has(k) || th.has(k)) return false; const xau = typeof x.kq === 'string' || !x.kq || x.kq.k === 'hoilai' || x.kq.k === 'ngoai'; if (xau) th.add(k); return xau; }).map(x => ({ at: x.at, q: x.q, s: typeof x.kq === 'string' ? 'Bot không hiểu' : x.kq && x.kq.k === 'hoilai' ? 'Bot hỏi lại: ' + x.kq.t : 'Bot nói ngoài khả năng' })).reverse();
  }
  /** Tối Chủ nhật: báo quản lý trong app nếu có câu bot chưa hiểu */
  async function onTap(env, t) {
    if (new Date(t.date + 'T00:00:00Z').getUTCDay() !== 0 || t.min < 1200 || t.min > 1290 || (await kvGet(env, 'line_on')) === t.date) return; await kvSet(env, 'line_on', t.date);
    const L = await chuaHieu(env); if (L.length) await notify(env, { kind: 'bot', title: 'Bot LINE có ' + L.length + ' câu chưa hiểu', body: 'Chọn ý đúng để dạy bot:\n' + L.slice(0, 3).map(x => '"' + short(x.q.replace(/\s+/g, ' '), 60) + '"').join('\n'), url: '/#line=hoc', admin: true, staff: false });
  }
  /** Ai trong các tag đang ở trong nhóm. Người app chưa từng thấy ở nhóm này thì hỏi LINE 1 lần rồi nhớ vào line_mem (vào / rời nhóm thì sự kiện của LINE tự sửa) */
  async function coMat(X, msgs) {
    const mem = await X.mem(), la = [...new Set(msgs.flatMap(m => Object.values((m && m.substitution) || {}).map(s => ((s.mentionee || {}).userId) || '')))].filter(u => u && !mem.has(u)).slice(0, 20);
    if (!la.length) return mem;
    const biet = new Set((await all(X.env, 'SELECT uid FROM line_mem WHERE chat=? AND uid IN (' + la.map(() => '?').join(',') + ')', X.chat, ...la)).map(r => r.uid)), hoi = la.filter(u => !biet.has(u));
    const kq = await Promise.all(hoi.map(u => lineApi(X.token, 'GET', (/^R/.test(X.chat) ? 'room/' : 'group/') + X.chat + '/member/' + u).catch(() => ({ code: 0 })))), ghi = [];
    hoi.forEach((u, i) => { const inn = kq[i].ok ? 1 : kq[i].code === 404 ? 0 : -1; if (inn < 0) return; if (inn) mem.add(u); ghi.push(X.env.DB.prepare('INSERT OR IGNORE INTO line_mem(chat,uid,inn,last) VALUES(?,?,?,?)').bind(X.chat, u, inn, inn ? now() : 0)); });
    if (ghi.length) await X.env.DB.batch(ghi).catch(() => {});
    return mem;
  }
  /** Sổ tin LINE từ chối (kv line_loi, 20 lần gần nhất): bot im thì đọc ở đây trước */
  async function ghiLoi(env, chat, r) { const L = (await kvGet(env, 'line_loi')) || []; L.push({ at: now(), c: String(chat).slice(-6), code: r.code, m: String(r.msg || '').slice(0, 300) }); await kvSet(env, 'line_loi', L.slice(-20)); }
  /** Sổ câu quản lý nói với bot (kv line_la, 300 câu gần nhất, đã che số): m = 1 kho câu mẫu, từ khoá · 2 theo câu đã dạy. Đọc để biết câu nào hiểu sai mà thêm vào kho.js */
  async function ghiLa(env, q, kq, m, n) { try { const L = (await kvGet(env, 'line_la')) || []; L.push({ at: now(), q: che(q).s.slice(0, 300), kq: kq && typeof kq === 'object' ? Object.assign({}, kq, { r: undefined }) : kq, m: m || 0, n: n || undefined }); await kvSet(env, 'line_la', L.slice(-300)); } catch (e) { console.warn('line_la', e && e.message); } }

  /** Người / nhóm mới: lấy tên từ LINE, nhớ là thành viên. Mỗi người 6 tiếng ghi 1 lần. */
  async function seen(env, sec, B, src, chat, uid) {
    const grp = chat !== uid, path = src.groupId ? 'group/' + src.groupId : src.roomId ? 'room/' + src.roomId : '';
    if (grp && !B.chats[chat]) {
      const r = src.groupId ? await lineApi(sec.token, 'GET', path + '/summary').catch(() => ({})) : {}; const c = { id: chat, type: src.groupId ? 'group' : 'room', name: (r.j && r.j.groupName) || '', last: now(), block: 0, test: 0, tt: 0, ttrep: 0, tbrep: 0 };
      B.chats[chat] = c; await env.DB.prepare('INSERT OR IGNORE INTO line_chat(id,type,name,last) VALUES(?,?,?,?)').bind(chat, c.type, c.name, c.last).run();
    }
    const k = chat + uid; if (!uid || B.seen[k]) return; B.seen[k] = 1;
    const t = now(), u = B.users[uid];
    if (!u || t - u.last > 216e5) {
      const r = await lineApi(sec.token, 'GET', grp && path ? path + '/member/' + uid : 'profile/' + uid).catch(() => ({ ok: false })), n = r.ok ? r.j.displayName || '' : '', pic = r.ok ? r.j.pictureUrl || '' : '';
      await env.DB.prepare("INSERT INTO line_user(uid,name,pic,first,last) VALUES(?1,?2,?3,?4,?4) ON CONFLICT(uid) DO UPDATE SET name=CASE WHEN ?2<>'' THEN ?2 ELSE name END, pic=CASE WHEN ?3<>'' THEN ?3 ELSE pic END, last=?4").bind(uid, n, pic, t).run();
      if (u) { u.last = t; if (n) u.name = n; } else B.users[uid] = { uid, name: n, staff: '', perm: 0, last: t };
    }
    if (grp) await env.DB.prepare('INSERT INTO line_mem(chat,uid,inn,last) VALUES(?1,?2,1,?3) ON CONFLICT(chat,uid) DO UPDATE SET inn=1,last=?3 WHERE line_mem.inn=0 OR line_mem.last<?3-216e5').bind(chat, uid, t).run();
  }

  /** Lần đầu chạy thật (tin đầu tiên hoặc cron, cái nào tới trước): xoá dữ liệu chạy thử */
  let LIVE = false;
  async function batDau(env, day) {
    if (LIVE) return; if (await kvGet(env, 'line_live')) { LIVE = true; return; }
    if (await once(env, 'line_live', 600)) return;
    await env.DB.batch(['DELETE FROM line_tt', 'DELETE FROM line_tb', 'DELETE FROM line_dn', 'DELETE FROM line_bc', 'DELETE FROM line_viec', 'DELETE FROM line_gt', 'DELETE FROM line_gtn', "DELETE FROM kv WHERE k='line_theo'", "DELETE FROM line_tam WHERE k NOT LIKE 'ev:%' AND k<>'line_live'", "DELETE FROM rows WHERE sheet='ViPhamThu'"].map(q => env.DB.prepare(q)));
    await kvSet(env, 'line_live', { at: now(), day }); LIVE = true;
  }

  /* ================== CRON 5 PHÚT ================== */
  async function cron(env) {
    const sec = await secOf(env); if (!sec.token || !sec.on) return;
    const cfg = await cfgOf(env), t = nowInfo_(); await onTap(env, t).catch(e => console.warn('line onTap', e && e.message));
    // chạy ở lượt gọi riêng cho khỏi vượt số truy vấn D1 của cron
    await (env.TU && sec.k ? env.TU.fetch(new Request('https://trong/api/line/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': sec.k }, body: '{"loai":"cron"}' })).then(r => r.text()) : tuDong(env)).catch(e => console.error('line tu dong', e && e.stack || e));
    if (t.date < cfg.tu) return;
    await batDau(env, t.date);
    const st = t.date + ' ' + t.hm;
    if (cfg.nhom.giao || cfg.nhom.vp) {
      await VP.syncApp(env);
      const L = t.min >= 420 && t.min < 1380 ? await all(env, 'SELECT * FROM line_viec WHERE done=0 AND nh<2') : [], ms = s => Date.parse(s.replace(' ', 'T') + ':00+07:00');
      for (const v of L) {
        const due = ms(v.due), left = (due - now()) / 6e4, lead = (due - v.at) / 6e4, bb = v.kind === 'bb';
        if (left <= 0) {
          if (bb) { await goiBb(env, sec, v); continue; }
          await env.DB.prepare('UPDATE line_viec SET nh=2 WHERE id=?').bind(v.id).run();
          await nhac(env, sec, cfg, v, 'Việc quá hạn (hạn ' + dueTxt(v.due, t.date) + ')');
          await notify(env, { kind: 'bot', title: v.staff + ' chưa xong việc được giao', body: v.text + '\nHạn ' + dueTxt(v.due, t.date) + ' · giao bởi ' + v.by, url: '/#line', admin: true, staff: false });
        } else if (!v.nh && left <= (lead >= 240 ? 120 : 30) && lead >= 60) { await env.DB.prepare('UPDATE line_viec SET nh=1 WHERE id=?').bind(v.id).run(); await nhac(env, sec, cfg, v, (bb ? 'Nhớ nộp biên bản' : 'Việc sắp tới hạn') + ' trước ' + dueTxt(v.due, t.date)); }
      }
    }
    // Báo cáo cuối ngày: ai chưa nắm thông báo, ai im lặng
    const tb = Object.assign({}, TB.TB_DEF, JSON.parse(((await env.DB.prepare("SELECT v FROM props WHERE k='TB_CFG'").first()) || {}).v || '{}')), at = toMin_(tb.report || '22:01');
    if (t.min < at || t.min - at > 90) return;
    let sent = (await kvGet(env, 'line_sent')) || {}; if (sent.date === t.date) return;
    await kvSet(env, 'line_sent', { date: t.date });
    const B = await book(env, true), X = await mkCtx(env, { ev: {}, cfg, token: sec.token, chat: '', uid: '', me: {}, book: B, test: false, tagged: [], tagUids: [] });
    if (cfg.nhom.tb) for (const g of await TB.dueReport(X, t.date)) {
      const c = B.chats[g.chat] || {};
      if (c.tbrep) await sendMsgs(sec.token, 'push', { to: g.chat }, g.msgs);
      await notify(env, { kind: 'tb', title: 'Chưa nắm thông báo · ' + (c.name || 'Nhóm'), body: g.text, url: '/#trienkhai', admin: true, staff: false });
    }
    if (cfg.nhom.tt) for (const c of Object.values(B.chats).filter(c => c.tt && c.ttrep)) {
      const S = await TB.ttStats(X, c.id, t.date, t.date), im = S.people.filter(p => !p.total && p.lam), top = S.people.filter(p => p.total).slice(0, 3), tot = S.people.reduce((s, p) => s + p.total, 0);
      await notify(env, { kind: 'tt', title: im.length ? im.length + ' người đi làm mà im lặng' : 'Cả ca đều có tương tác', body: (im.length ? im.map(p => p.name).join(', ') + '\n' : '') + (top.length ? 'Nhiều nhất: ' + top.map(p => p.name + ' ' + p.total).join(' · ') + '\n' : '') + tot + ' tin · ' + (c.name || 'Nhóm'), url: '/#line', admin: true, staff: false });
    }
  }
  /** Biên bản quá hạn: mỗi cái 1 lượt gọi riêng cho khỏi vượt 50 truy vấn D1 */
  const goiBb = (env, sec, v) => (env.TU && sec.k ? env.TU.fetch(new Request('https://trong/api/line/trong', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Trong': sec.k }, body: JSON.stringify({ loai: 'bb', id: v.id }) })).then(r => r.text()) : quaHan(env, notify, v)).catch(e => console.error('bb qua han', e && e.stack || e));
  /** Nhắc 1 người: đẩy qua app; máy người đó chưa bật thông báo thì nhắn riêng LINE (tốn 1 tin hạn mức) */
  async function nhac(env, sec, cfg, v, title) {
    const r = await notify(env, { kind: 'bot', title, body: v.text, url: v.kind === 'bb' ? '/#vp' : '/#tb', staff: [v.staff], admin: false, force: true, feed: false });
    if (r.sent || !cfg.nhacLine) return;
    const u = await env.DB.prepare('SELECT uid FROM line_user WHERE staff=?').bind(v.staff).first();
    if (u) await sendMsgs(sec.token, 'push', { to: u.uid }, [{ type: 'text', text: '⏰ ' + title + '\n' + v.text + (v.kind === 'bb' ? '\nGửi ảnh biên bản vào đây rồi ghi "nộp biên bản".' : '\nXong thì ghi "xong" vào đây, có ảnh thì gửi kèm.') }]);
  }

  /* ================== CÀI ĐẶT TRONG APP ================== */
  async function info(env, url) {
    const sec = await secOf(env), cfg = await cfgOf(env), out = { cfg, nhom: NHOM, token: !!sec.token, secret: !!sec.secret, bot: sec.name || '', gas: !!sec.gas, on: !!sec.on, live: nowInfo_().date >= cfg.tu, staff: (await staffNames(env)) };
    out.users = await all(env, 'SELECT uid,name,pic,staff,perm FROM line_user ORDER BY perm DESC, staff, name');
    out.chats = await all(env, "SELECT c.*, (SELECT COUNT(*) FROM line_mem m WHERE m.chat=c.id AND m.inn=1) mem FROM line_chat c WHERE c.type<>'user' ORDER BY c.name");
    out.types = (((await new Ctx(env).jsonProp('BOT_CFG', {})) || {}).types || VP.TYPES_DEF).map(t => ({ id: t.id, label: t.label }));
    if (sec.token) {
      const [h, q, c] = await Promise.all([lineApi(sec.token, 'GET', 'channel/webhook/endpoint'), lineApi(sec.token, 'GET', 'message/quota'), lineApi(sec.token, 'GET', 'message/quota/consumption')].map(p => p.catch(e => ({ ok: false, msg: e.message, j: {} }))));
      out.hook = h.ok ? { app: String(h.j.endpoint || '').indexOf(url.origin + '/api/line/hook') === 0, active: !!h.j.active } : { err: h.code === 404 ? 'Bot chưa có webhook' : h.msg };
      out.quota = q.ok ? { max: q.j.type === 'limited' ? q.j.value : 0, used: (c.j || {}).totalUsage || 0 } : null;
    }
    return out;
  }
  const cleanErr = m => String(m || '').replace(/k=[\w-]+/g, 'k=…').slice(0, 200);
  return {
    /** Chỉ Worker này tự gọi (X.xa), mã = mã webhook */
    'POST /api/line/trong': async (env, req) => { const k = (await secOf(env)).k; if (!k || req.headers.get('X-Trong') !== k) fail(403, 'Sai mã.'); return { kq: await trong(env, await body(req)) }; },
    ...dnRoutes({ session, body, fail, notify, staffNames, once, cfgOf }),
    'GET /api/line': async (env, req, url) => { await session(env, req, 2); return info(env, url); },
    'POST /api/line/token': async (env, req, url) => {
      await session(env, req, 2); const b = await body(req), sec = await secOf(env), tok = String(b.token || '').replace(/\s+/g, '');
      if (tok) { const r = await lineApi(tok, 'GET', 'info'); if (!r.ok) fail(400, r.code === 401 ? 'Mã LINE không đúng. Chép lại Channel access token.' : 'LINE: ' + cleanErr(r.msg)); if (sec.bot && sec.bot !== r.j.userId && sec.on) fail(400, 'Mã này của bot khác (' + r.j.displayName + '). Trả bot về GAS trước rồi mới đổi.'); sec.token = tok; sec.bot = r.j.userId; sec.name = r.j.displayName || ''; }
      if (b.secret != null) { const s = String(b.secret).trim(); if (s && !/^[0-9a-f]{32}$/i.test(s)) fail(400, 'Channel secret gồm 32 ký tự.'); sec.secret = s; }
      await kvSet(env, 'line_sec', sec); return info(env, url);
    },
    /** Chuyển webhook của bot: 'app' (nhớ lại link GAS cũ) | 'gas' */
    'POST /api/line/switch': async (env, req, url) => {
      await session(env, req, 2); const b = await body(req), sec = await secOf(env); if (!sec.token) fail(400, 'Dán Channel access token trước.');
      const cur = await lineApi(sec.token, 'GET', 'channel/webhook/endpoint'); if (!cur.ok && cur.code !== 404) fail(400, 'LINE: ' + cleanErr(cur.msg));
      const end = String((cur.j || {}).endpoint || '');
      if (b.to === 'gas') {
        if (!sec.gas) fail(400, 'Chưa có link GAS cũ để trả về.');
        const r = await lineApi(sec.token, 'PUT', 'channel/webhook/endpoint', { endpoint: sec.gas }); if (!r.ok) fail(400, 'LINE: ' + cleanErr(r.msg)); sec.on = 0;
      } else {
        if (end && end.indexOf(url.origin + '/') !== 0) sec.gas = end;
        if (!sec.k) sec.k = [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, '0')).join('');
        await kvSet(env, 'line_sec', sec);
        const r = await lineApi(sec.token, 'PUT', 'channel/webhook/endpoint', { endpoint: url.origin + '/api/line/hook?k=' + sec.k }); if (!r.ok) fail(400, 'LINE: ' + cleanErr(r.msg)); sec.on = 1;
        const t = await lineApi(sec.token, 'POST', 'channel/webhook/test', { endpoint: url.origin + '/api/line/hook?k=' + sec.k }).catch(e => ({ ok: false, msg: e.message, j: {} }));
        if (t.ok && t.j.success === false) { if (sec.gas) await lineApi(sec.token, 'PUT', 'channel/webhook/endpoint', { endpoint: sec.gas }); sec.on = 0; await kvSet(env, 'line_sec', sec); fail(400, 'LINE gọi thử app không được (' + (t.j.reason || t.j.statusCode) + '), đã trả bot về GAS. ' + (sec.secret ? 'Kiểm tra lại Channel secret.' : '')); }
      }
      await kvSet(env, 'line_sec', sec); return info(env, url);
    },
    /** Dạy bot: câu đã học + câu chưa hiểu 7 ngày qua */
    'GET /api/line/hoc': async (env, req) => { await session(env, req, 2); return { hoc: ((await kvGet(env, 'line_hoc')) || []).slice().reverse(), la: await chuaHieu(env) }; },
    'POST /api/line/hoc': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req); let L = (await kvGet(env, 'line_hoc')) || [];
      if (b.del) await kvSet(env, 'line_hoc', L.filter(x => x.id !== +b.del));
      if (b.la) { const q = String(b.q || '').trim(), la = String(b.la).trim(); if (q.length < 2 || la.length < 2) fail(400, 'Ghi đủ câu và ý đúng.'); L = HOC.them(L, { k: b.k === 'tu' ? 'tu' : 'cau', q: che(q).s.slice(0, 300), la: che(la).s.slice(0, 200), by: s.name, at: now() }); if (!L) fail(400, 'Bot đã học đủ ' + HOC.HOC_MAX + ' câu. Xoá bớt rồi dạy thêm.'); await kvSet(env, 'line_hoc', L); }
      if (b.at) { const A = (await kvGet(env, 'line_la')) || []; A.forEach(x => { if (x.at === +b.at) x.d = 1; }); await kvSet(env, 'line_la', A); }
      return { hoc: ((await kvGet(env, 'line_hoc')) || []).slice().reverse(), la: await chuaHieu(env) };
    },
    'POST /api/line/cfg': async (env, req, url) => {
      await session(env, req, 2); const b = await body(req), c = (await kvGet(env, 'line_cfg')) || {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(b.tu || '')) c.tu = b.tu;
      if (b.nhom) { c.nhom = c.nhom || {}; Object.keys(NHOM).forEach(k => { if (k in b.nhom) c.nhom[k] = b.nhom[k] ? 1 : 0; }); }
      if (Array.isArray(b.bb)) c.bb = b.bb.map(String).slice(0, 10); ['nhacLine', 'liff'].forEach(k => { if (k in b) c[k] = b[k] ? 1 : 0; });
      await kvSet(env, 'line_cfg', c); return info(env, url);
    },
    'POST /api/line/user': async (env, req) => {
      await session(env, req, 2); const b = await body(req), uid = String(b.uid || ''); if (!UID.test(uid)) fail(400, 'Tài khoản không đúng.');
      if (b.del) await env.DB.batch([env.DB.prepare('DELETE FROM line_user WHERE uid=?').bind(uid), env.DB.prepare('UPDATE line_mem SET inn=0 WHERE uid=?').bind(uid)]);
      else {
        const s = String(b.staff || ''); if (s && (await staffNames(env)).indexOf(s) < 0 && !(await env.DB.prepare('SELECT 1 FROM line_user WHERE uid=? AND staff=?').bind(uid, s).first())) fail(400, 'Không có nhân viên "' + s + '".');
        const o = s && await env.DB.prepare('SELECT name FROM line_user WHERE staff=? AND uid<>?').bind(s, uid).first(); if (o) fail(400, s + ' đang ghép với tài khoản LINE "' + o.name + '".');
        await env.DB.prepare('UPDATE line_user SET staff=?, perm=? WHERE uid=?').bind(s, b.perm ? 1 : 0, uid).run();
      }
      MEMO = null; return { ok: true };
    },
    'POST /api/line/chat': async (env, req) => {
      await session(env, req, 2); const b = await body(req), id = String(b.id || ''), set = ['tt', 'ttrep', 'tbrep', 'test', 'block'].filter(k => k in b); if (!set.length) fail(400, 'Chưa chọn gì.');
      await env.DB.prepare('UPDATE line_chat SET ' + set.map(k => k + '=?').join(',') + ' WHERE id=?').bind(...set.map(k => b[k] ? 1 : 0), id).run(); MEMO = null; return { ok: true };
    },
    'GET /api/line/mem': async (env, req, url) => { await session(env, req, 2); return { list: await all(env, 'SELECT m.uid,m.ex,u.name,u.staff,u.pic FROM line_mem m LEFT JOIN line_user u ON u.uid=m.uid WHERE m.chat=? AND m.inn=1 ORDER BY u.staff, u.name', url.searchParams.get('id') || '') }; },
    'POST /api/line/mem': async (env, req) => { await session(env, req, 2); const b = await body(req); await env.DB.prepare('UPDATE line_mem SET ex=? WHERE chat=? AND uid=?').bind(b.ex ? 1 : 0, String(b.chat || ''), String(b.uid || '')).run(); return { ok: true }; },
    /** Nhật ký 1 ngày: việc đang chờ, báo cáo công việc, thông báo */
    'GET /api/line/nk': async (env, req, url) => {
      await session(env, req, 2); const t = nowInfo_(), d = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('d') || '') ? url.searchParams.get('d') : t.date; await VP.syncApp(env);
      const tb = await all(env, "SELECT t.id,t.n,t.hm,t.by,t.text,t.due,t.need,t.byid,c.name chat,(SELECT COUNT(*) FROM line_dn d WHERE d.tb=t.id) dn FROM line_tb t LEFT JOIN line_chat c ON c.id=t.chat WHERE t.day=? AND t.del='' ORDER BY t.id DESC", d);
      return { d, today: t.date, hm: t.hm, viec: await all(env, 'SELECT id,kind,staff,by,text,due,done,donet,files FROM line_viec WHERE done=0 OR (done=1 AND substr(donet,1,10)=?) ORDER BY done, due LIMIT 60', d), bc: await all(env, "SELECT id,hm,label,staff,line,text FROM line_bc WHERE day=? AND del='' ORDER BY id DESC", d), tb: tb.map(x => ({ id: x.id, n: x.n, hm: x.hm, by: x.by, text: x.text, due: x.due, chat: x.chat || '', need: JSON.parse(x.need || '[]').length, dn: x.dn })) };
    },
    'POST /api/line/viec': async (env, req) => { const s = await session(env, req, 2), b = await body(req), t = nowInfo_(), v = b.huy && await env.DB.prepare("SELECT vp FROM line_viec WHERE id=? AND kind='bb'").bind(+b.id || 0).first(); if (v && v.vp) await huyBb(env, v.vp); else await env.DB.prepare('UPDATE line_viec SET done=?, donet=? WHERE id=? AND done=0').bind(b.huy ? 2 : 1, t.date + ' ' + t.hm, +b.id || 0).run(); return { ok: true, by: s.name }; },
    /** Nút Đã nắm mở bằng LIFF: trang public/liff.html, chạy ở Worker danam58250 (app/nam); người bấm được xác nhận qua id_token của LINE */
    'GET /api/line/liff': async env => { const c = (await new Ctx(env).jsonProp('TB_CFG', {})) || {}; return { id: c.liffId || '' }; },
    'POST /api/line/ack': async (env, req) => {
      // trang cũ ở GitHub Pages (index.html gốc repo) còn dùng trong lúc chuyển nên vẫn cho gọi chéo, lỗi cũng trả kèm header này
      const tra = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': 'https://nguyenmhuutho-bot.github.io', 'Cache-Control': 'no-store', Vary: 'Origin' } });
      try {
        const b = await body(req), G = new Ctx(env), c = Object.assign({}, TB.TB_DEF, (await G.jsonProp('TB_CFG', {})) || {}); if (!c.loginId || !b.token) fail(400, 'Mở lại từ nút trong nhóm LINE.');
        let j = await docMa(H, env, b.token, c.loginId);
        if (!j) { const r = await fetch('https://api.line.me/oauth2/v2.1/verify', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ id_token: String(b.token), client_id: String(c.loginId) }) }); j = r.ok ? await r.json().catch(() => ({})) : {}; }
        const uid = j.sub || ''; if (!UID.test(uid)) fail(401, 'LINE chưa xác nhận được bạn là ai. Đóng rồi bấm lại nút.');
        // ?tb= là thông báo của GAS cũ (nhóm chưa chuyển sang app): nhờ GAS ghi, link GAS chỉ nằm trong line_sec
        if (b.tb && !b.dn) {
          const g = (await secOf(env)).gas; if (!g) fail(404, 'Thông báo này của bot cũ, không còn ghi nhận.');
          const x = await fetch(g, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ liffAck: { idToken: String(b.token), tb: String(+b.tb || 0) } }), signal: AbortSignal.timeout(18000) }).then(r => r.json()).catch(() => null);
          if (!x || x.s === 'err') fail(502, (x && x.msg) || 'Bot cũ chưa trả lời. Đóng rồi bấm lại nút.');
          const err = { sender: 'Người gửi không cần bấm.', gone: 'Thông báo này đã gỡ.', no: 'Bạn không có trong danh sách cần nắm.' }[x.s];
          return tra(Object.assign({ s: x.s, text: String(x.title || x.so || ''), name: x.name || '' }, err ? { err } : { st: x.late ? 'late' : 'ok', isNew: x.s === 'ok', hm: x.time || '' }));
        }
        const t = await TB.tbGet(env, +b.dn || 0); if (!t) fail(404, 'Không thấy thông báo này.');
        // bạn chưa từng nhắn trong nhóm thì app chưa biết là thành viên: hỏi LINE
        if (t.kind === 'all' && /^C/.test(t.chat) && !(await env.DB.prepare('SELECT 1 x FROM line_mem WHERE chat=? AND uid=?').bind(t.chat, uid).first())) {
          const m = await lineApi((await secOf(env)).token, 'GET', 'group/' + t.chat + '/member/' + uid).catch(() => ({}));
          if (m.j && m.j.userId === uid) await env.DB.batch([env.DB.prepare('INSERT OR IGNORE INTO line_user(uid,name,pic,first,last) VALUES(?,?,?,?,?)').bind(uid, m.j.displayName || j.name || '', m.j.pictureUrl || '', now(), now()), env.DB.prepare('INSERT OR IGNORE INTO line_mem(chat,uid,inn,last) VALUES(?,?,1,?)').bind(t.chat, uid, now())]);
        }
        const a = await TB.ack(env, t, uid, nowInfo_(), c.exSender), u = await env.DB.prepare('SELECT staff,name FROM line_user WHERE uid=?').bind(uid).first() || {};
        // ảnh LINE đổi thì lưu lại cho hình ở trang Đã nắm + thẻ bot
        if (/^https:\/\//.test(j.picture || '')) await env.DB.prepare('UPDATE line_user SET pic=?1 WHERE uid=?2 AND pic<>?1').bind(String(j.picture).slice(0, 400), uid).run();
        const d = a.err ? {} : await TB.dem(env, t, uid, nowInfo_()).catch(() => ({}));
        return tra(Object.assign({ n: t.n, text: short(t.text, 120), name: u.staff || u.name || j.name || 'Bạn' }, d, a));
      } catch (e) { if (!e.status) console.error('line ack', e && e.stack || e); return tra({ error: e.status ? e.message : 'App đang lỗi, thử lại sau ít phút.' }, e.status || 500); }
    },
    /** Hình vòng tròn % trên thẻ 1 người (máy LINE tải về, không cần đăng nhập, không có dữ liệu) */
    /** Hình hướng dẫn: LINE tải thẳng nên không cần đăng nhập, dữ liệu trong hình là ví dụ */
    'GET /api/line/hd': async (env, req, url) => { const r = await env.DB.prepare('SELECT d FROM hd_anh WHERE ma=?').bind(url.searchParams.get('ma') || '').first(); return r ? new Response(Uint8Array.from(atob(r.d), c => c.charCodeAt(0)), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } }) : new Response('', { status: 404, headers: { 'Cache-Control': 'no-store' } }); },
    'GET /api/line/vong': async (env, req, url) => new Response(await vong(url.searchParams.get('p'), url.searchParams.get('c')), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' } }),
    _hook: hook,
    _cron: cron,
    _clean: async env => { const d = new Date(now() + 252e5 - 400 * 864e5).toISOString().slice(0, 10); await env.DB.batch([env.DB.prepare('DELETE FROM line_tam WHERE het<?').bind(now()), env.DB.prepare('DELETE FROM line_tt WHERE day<?').bind(d), env.DB.prepare('DELETE FROM line_dn WHERE tb IN (SELECT id FROM line_tb WHERE day<?)').bind(d), env.DB.prepare('DELETE FROM line_tb WHERE day<?').bind(d), env.DB.prepare('DELETE FROM line_gtn WHERE gt IN (SELECT id FROM line_gt WHERE at<?)').bind(now() - 90 * 864e5), env.DB.prepare('DELETE FROM line_gt WHERE at<?').bind(now() - 90 * 864e5), env.DB.prepare('DELETE FROM line_bc WHERE day<?').bind(d)]); },
    _handle: handle
  };
}

