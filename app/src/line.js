// 🤖 Bot LINE trong app (4.32.0, thay GAS 58250): đọc lệnh # trong nhóm, đếm tương tác, trả số liệu.
// - Webhook /api/line/hook?k=<mã>: trả 200 ngay, xử lý ngầm. Có Channel secret thì kiểm thêm chữ ký.
// - Trước ngày cfg.tu: mọi tin chuyển nguyên sang GAS cũ; chỉ nhóm thử + chat riêng của người có quyền do app trả lời (dữ liệu thử, xoá khi chạy thật).
// - Từ ngày cfg.tu: app trả lời; nhóm lệnh đang tắt thì chuyển tiếp sang GAS (nếu GAS còn chạy).
// - Trả lời bằng Reply (miễn phí). Push chỉ dùng cho báo cáo chưa nắm trong nhóm và nhắc người chưa bật thông báo app.
// Mã LINE, secret, link GAS chỉ nằm trong kv line_sec, không trả xuống trình duyệt.
import { Ctx, nowInfo_, toMin_, UserErr } from './gas/core.js';
import { vpRows_ } from './gas/staff.js';

import { norm, matchKey, normKey, splitKeys, parseStaff, textMsg, lineApi, sendMsgs, locTag, dueTxt, short } from './line/core.js';
import * as VP from './line/vp.js';
import * as TB from './line/tb.js';
import * as SO from './line/so.js';
import { hieu } from './line/tn.js';
import { the, vong } from './line/the.js';
import * as AI from './line/ai.js';
import * as GT from './line/gt.js';
import { timMon } from './line/xem.js';
import { docMa } from './line/token.js';
import { lam, gan1, docCtx, luuCtx, TEN_CA } from './line/lam.js';

export const NHOM = {
  vp: 'Ghi nhận vi phạm (#loi, #nhacnho, #tre, #xlkl, #vipham, #xoaloi)', tt: 'Đếm tương tác (#tuongtac)', tb: 'Thông báo Đã nắm (#trienkhai, #danam, #1)', bc: 'Báo cáo cuối ngày (#leadngay, #leadhinhanh, #cvkho, #cvtn): bot gửi link mở Cuối ca trong app',
  so: 'Đổ số (#doso, #realtime, #cuoingay, #ctnv)', lich: 'Lịch làm việc (#llv)', giao: 'Giao việc, biên bản (#giao, #xong, #bb, #viec)', hoi: 'Tag @bot rồi nói tự nhiên, xem số, nhắc việc, giải trình (#homnay, #congno, #nhac, #gui, #duyet, #nv…)', cv: 'CVQL (#cvql, #quy, #maycu, #chaycvql)',
  viec: 'Tình hình việc (#baocao, #share, #vesinh, #tiktok, #trethang)', fb: 'Bài cần share (#FBsang, #FBchieu, #FB, #xoaFB)'
};
const CFG_DEF = { tu: '2027-01-01', nhom: { vp: 1, tt: 1, tb: 1, bc: 1, so: 1, lich: 1, giao: 1, hoi: 1, cv: 1, viec: 0, fb: 0 }, bbGio: '22:00', nhacLine: 1, liff: 1 };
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
    X.reply = async (msgs, quick) => {
      if (X.sent) return { ok: false }; X.sent = 1;
      if (msgs.some(m => m && m.type === 'textV2')) { const mem = X.chat === X.uid ? new Set() : await coMat(X, msgs), ten = {}; Object.values(B.users).forEach(u => { ten[u.uid] = u.staff || u.name; }); msgs = msgs.map(m => locTag(m, mem, ten)); }
      let r = await sendMsgs(X.token, 'reply', { replyToken: X.ev.replyToken }, msgs, quick);
      if (!r.ok) {
        X.err = r.msg; await ghiLoi(env, X.chat, r).catch(() => {});
        // không trả lời được thì gửi thẳng, chỉ ở chat riêng + nhóm thử (gửi thẳng tính vào hạn mức tin tháng theo số người)
        if (X.chat === X.uid || base.test) { r = await sendMsgs(X.token, 'push', { to: X.chat }, msgs, quick); if (!r.ok) await ghiLoi(env, X.chat, r).catch(() => {}); }
      }
      r.mids = ((r.j || {}).sentMessages || []).map(x => x.id).filter(Boolean); return r;
    };
    X.say = (t, quick) => X.reply([textMsg((base.test && !base.chiXem && !/^[⚠️🔎]/u.test(t) ? '[Thử] ' : '') + t, X.map)], quick);
    return gan1(X);
  }

  /* ================== BẢNG LỆNH ================== */
  function cmdList(X) {
    const L = [], add = (g, keys, run, perm) => splitKeys(keys).forEach(k => L.push({ k, g, run, perm })), sys = X.bot.sys || {}, S = (k, d) => (Array.isArray(sys[k]) && sys[k].length ? sys[k] : d);
    X.types.forEach(t => add('vp', t.keys, a => VP.record(X, t, a), 1));
    add('vp', S('vipham', ['#vipham']), a => VP.vipham(X, a), 1); add('vp', S('xoaloi', ['#xoaloi']), a => VP.del(X, a), 1);
    add('tt', X.tb.keys.tuongtac, a => TB.tuongtac(X, a), 1);
    add('tb', X.tb.keys.thongbao, a => TB.post(X, a), 1); add('tb', X.tb.keys.danam, a => TB.danam(X, a), 1); add('tb', X.tb.keys.xoatb, a => TB.xoa(X, a), 1);
    X.bct.forEach(t => add('bc', t.keys, a => TB.baocao(X, t, a))); if (X.bct.length) add('bc', X.bcXoa, a => TB.xoabc(X, a, X.bct));
    Object.keys(X.doso).forEach(r => { if (X.doso[r].on) add('so', X.doso[r].keys, a => cool('doso:' + r, a, () => SO.doso(X, r, a))); });
    add('lich', ['#llv', '#lich'], a => cool('llv', a, () => SO.lich(X, a)));
    add('giao', ['#giao', '#giaoviec'], a => VP.giao(X, a), 1); add('giao', ['#xong'], a => VP.xong(X, a)); add('giao', ['#bb', '#bienban'], a => VP.xong(X, a, 'bb')); add('giao', ['#viec'], () => VP.viecList(X));
    add('hoi', ['#hoi'], a => noi(X, a), 1); add('hoi', ['#nv', '#hoso'], a => VP.hoso(X, a));
    // lệnh xem + làm mới (4.66.0): cùng đường với câu nói tự nhiên
    [['homnay', '#homnay'], ['congno', '#congno'], ['quyst', '#quyst'], ['don', '#don'], ['event', '#event'], ['pg', '#pg'], ['khach', '#khach'], ['cuoica', '#cuoica'], ['kiemke', '#kiemke'], ['toroi', '#toroi'], ['vpp', '#vpp'], ['camket', '#camket'], ['chuyencan', '#chuyencan'], ['snv', '#nhacviec'], ['bg', '#baogia'], ['dk', '#dinhky'], ['phancong', '#phancong'], ['kehoach', '#kehoach'], ['vtb', '#vtb'], ['tuan', '#sotuan'], ['gopy', '#gopy']].forEach(c => add('hoi', [c[1]], () => chay(X, { k: 'xem', cd: c[0], a: '', ten: X.tagged.length ? X.tagged : undefined }, c[1]), 1));
    add('hoi', ['#nhac'], a => noi(X, 'nhắc ' + a), 1); add('hoi', ['#gui'], a => noi(X, 'gửi ' + a), 1); add('hoi', ['#gan'], a => noi(X, 'gán ' + a), 1); add('hoi', ['#huy'], () => noi(X, 'huỷ'), 1);
    add('hoi', ['#duyet'], a => a ? noi(X, 'duyệt ' + a) : chay(X, { k: 'xem', cd: 'duyet' }, ''), 1); add('hoi', ['#giaitrinh'], a => a ? noi(X, a + ' giải trình') : chay(X, { k: 'gt', act: 'chua' }, ''), 1);
    const cv = [['xem', '#cvql'], ['maycu', '#maycu'], ['cong', '#xncong'], ['chay', '#chaycvql']]; cv.forEach(c => add('cv', [c[1]], a => cool('cv:' + c[0], a, () => SO.cvql(X, c[0], a)), 1)); add('cv', ['#quy', '#tienmat'], () => chay(X, { k: 'xem', cd: 'quy', a: '', ten: X.tagged.length ? X.tagged : undefined }, ''), 1);
    (Array.isArray(X.bot.cmds) && X.bot.cmds.length ? X.bot.cmds : SO.CMDS_DEF).filter(c => c.on !== false).forEach(c => add('viec', c.keys, a => cool('v:' + c.id, a, () => SO.viec(X, c))));
    const fk = { fbsang: S('fbsang', ['#FBsang', '#fbs']), fbchieu: S('fbchieu', ['#FBchieu', '#fbc']), fb: S('fb', ['#FB']), xoafb: S('xoafb', ['#xoaFB']) };
    add('fb', fk.fbsang, a => SO.fbAdd(X, 'sang', a, fk)); add('fb', fk.fbchieu, a => SO.fbAdd(X, 'chieu', a, fk)); add('fb', fk.fb, a => cool('fb', a, () => SO.fbList(X))); add('fb', fk.xoafb, a => SO.fbDel(X, a, fk));
    add('', S('help', ['#help', '#lenh']), a => cool('help', a, () => help(X))); add('', S('toi', ['#toi']), () => toi(X));
    /** 30 giây chỉ trả lời 1 lần cho cùng 1 lệnh trong cùng nhóm (người ra lệnh thì luôn trả lời) */
    async function cool(id, a, f) { if (!X.me.perm && await X.once('cd:' + X.chat + ':' + id + ':' + norm(a), 30)) return; return f(); }
    return L.sort((a, b) => normKey(b.k).length - normKey(a.k).length);
  }
  const help = X => {
    const on = X.cfg.nhom, L = ['🤖 LỆNH BOT'], P = X.me.perm, k = a => splitKeys(a)[0] || '';
    const sec = (t, a) => { if (a.length) L.push('', t, ...a); };
    if (on.so) sec('📊 Doanh số', ['#doso · #realtime · #cuoingay · #ctnv', '#doso Tên: số của 1 người']);
    sec('📅 Lịch, việc', [on.lich ? '#llv · #llv mai · #llv tuan · #llv Tên' : '', on.viec ? '#baocao · #share · #vesinh · #tiktok · #trethang' : '', on.fb ? '#FBsang / #FBchieu link tên bài · #FB · #xoaFB sang 2' : '', on.giao ? '#viec: việc đang chờ của bạn' : '', on.giao ? '#xong hoặc #bb rồi gửi ảnh: báo xong việc, nộp biên bản' : ''].filter(Boolean));
    if (on.bc) {
      const a = X.bct.filter(t => TB.CUOICA[t.id]), b = X.bct.filter(t => !TB.CUOICA[t.id]);
      if (a.length) sec('📝 Cuối ca', [a.map(t => t.keys[0]).join(' · ') + ': link mở Cuối ca trong app']);
      if (b.length) sec('📝 Báo cáo công việc', [b.map(t => t.keys[0]).join(' · ') + ' + nội dung', X.bcXoa[0] + ': xoá báo cáo vừa gửi']);
    }
    if (P) {
      if (on.vp) sec('🔒 Ghi nhận', X.types.map(t => t.keys.join(' · ') + ' Tên nội dung: ' + t.icon + ' ' + t.label).concat(['#vipham [Tên | tuan | thang 1] · #xoaloi mã số']));
      if (on.giao) sec('📌 Giao việc', ['#giao Tên việc trước 18h', '#xong Tên: đóng việc giúp']);
      if (on.tb) sec('📢 Thông báo', [k(X.tb.keys.thongbao) + ' nội dung hạn 17:00', '#1 · #danam · #danam thang · #xoatb 2']);
      if (on.hoi) sec('💬 Tag @bot rồi nói tự nhiên', ['ai dưới 80% phản hồi cho anh', 'ai giữ tiền · công nợ · có gì cần xử lý', 'Vũ hôm nay sao rồi · Vũ sao thấp vậy', 'ghi lỗi Vũ quên lau quầy · nhắc nộp tiền', 'gửi ca tối: 21h họp nhanh', 'ai chưa giải trình · huỷ']);
      if (on.hoi) sec('⚡ Xem nhanh', ['#homnay · #congno · #quyst · #don · #event · #pg · #khach', '#cuoica · #kiemke · #toroi · #vpp · #camket · #chuyencan', '#nhacviec · #baogia · #dinhky · #phancong', '#kehoach · #vtb · #sotuan · #gopy', '#nhac · #gui · #gan · #duyet · #giaitrinh · #huy']);
      sec('🔎 Tra cứu', [on.hoi ? '#nv Tên: hồ sơ 1 người' : '', on.tt ? '#tuongtac [homqua | tuan | thang 1]' : '', on.cv ? '#cvql · #quy · #maycu · #xncong · #chaycvql' : ''].filter(Boolean));
    } else if (on.hoi) L.push('', '#nv: hồ sơ của bạn');
    L.push('', '#toi: tài khoản LINE của bạn');
    return X.reply([textMsg(L.join('\n'), X.map)]);
  };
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
    const base = { ev, cfg, token: sec.token, chat, uid, me: B.users[uid] || { uid, name: '', staff: '', perm: 0 }, book: B, test, origin, tagged: [], tagUids: [] };
    if (ev.type === 'postback') {
      const da = String((ev.postback || {}).data || '');
      if (/^h=/.test(da)) {   // nút, dòng bấm trên thẻ kiểu mới = 1 câu nói với bot
        if (!cfg.nhom.hoi || await once(env, 'nut:' + uid + ':' + da, 3)) return true;
        const X = await mkCtx(env, base), t = da.slice(2); await bcCfg(X); if (/^#/.test(t)) return chayLenh(X, sec, cfg, t); await noi(X, t); return true;
      }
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
    let text = String(m.text || ''), goi = false; ((m.mention && m.mention.mentionees) || []).slice().sort((a, b) => b.index - a.index).forEach(x => { if (x.isSelf) { goi = true; text = text.slice(0, x.index) + ' ' + text.slice(x.index + x.length); return; } if (x.userId) { base.tagUids.unshift(x.userId); const s = (B.users[x.userId] || {}).staff; if (s) base.tagged.unshift(s); } text = text.slice(0, x.index) + ' ' + text.slice(x.index + x.length); });
    text = text.trim(); const isCmd = /^[#＃]/.test(text);
    const tuNhien = !isCmd && cfg.nhom.hoi && (dm1 ? !!base.me.perm : goi);
    if (!isCmd && tt) await TB.ttAdd(env, today, chat, uid, 'text');
    if (!isCmd && !tuNhien && !(m.quotedMessageId && base.me.staff && cfg.nhom.hoi)) return true;
    const X = await mkCtx(env, base);
    if (!isCmd) {
      // NV bấm Trả lời vào tin của bot, hoặc tag bot khi đang bị hỏi = giải trình
      if (!base.me.perm && text && await GT.nhan(X, text, m.quotedMessageId || '', goi)) return true;
      if (base.me.perm && m.quotedMessageId && !goi && text && await GT.nhan(X, text, m.quotedMessageId, false)) return true;
      if (!tuNhien) return true;
      await bcCfg(X); await noi(X, text); return true;
    }
    await bcCfg(X); return chayLenh(X, sec, cfg, text);
  }
  async function bcCfg(X) {
    const bc = (await X.G.jsonProp('BC_CFG', {})) || {};
    X.bct = bc.on === false ? [] : (bc.types || []).filter(t => t.on !== false).map(t => Object.assign({}, t, { keys: splitKeys(t.keys) })).filter(t => t.keys.length); X.bcXoa = splitKeys(bc.xoa || ['#xoabc']); if (!X.bcXoa.length) X.bcXoa = ['#xoabc'];
  }
  /** Chạy 1 lệnh # */
  async function chayLenh(X, sec, cfg, text) {
    const L = cmdList(X); let hit = null, args = '';
    for (const c of L) { const a = matchKey(text, c.k); if (a !== null) { hit = c; args = a; break; } }
    if (!hit) {
      const n = /^[#＃]\s*(\d{1,3})(?:\s+(.*))?$/.exec(text);
      if (n && cfg.nhom.tb && !X.me.perm) { await X.say('⛔ Bạn chưa có quyền dùng lệnh này.'); return true; }
      if (n && cfg.nhom.tb) { const r = await TB.one(X, +n[1], n[2] || ''); return r !== null || !sec.gas; }
      return false;   // lệnh lạ: để GAS (nếu còn) xử lý
    }
    if (hit.g && !cfg.nhom[hit.g]) return false;
    if (hit.perm && !X.me.perm) { await X.say('⛔ Bạn chưa có quyền dùng lệnh này.'); return true; }
    await hit.run(args); if (X.vua || X.ctxMoi) await luuCtx(X);
    if (X.err) console.error('line reply ' + hit.k + ': ' + X.err);
    return true;
  }
  /** Chạy kết quả đã hiểu; lỗi nghiệp vụ của app thì nói lại cho người hỏi */
  async function chay(X, o, goc) {
    const runKey = async (k, a) => { const c = cmdList(X).find(x => normKey(x.k) === normKey(k)); return c ? c.run(a || '') : null; };
    try { await lam(X, o, goc, runKey); } catch (e) { if (!e || !(e.status || e instanceof UserErr)) throw e; await X.say(e.message); }
    await luuCtx(X); if (X.err) console.error('line noi: ' + X.err); return true;
  }
  /** Câu nói tự nhiên: nhận bằng từ khoá trước, câu lạ nhờ AI chọn việc rồi kiểm lại (ai.js); AI đoán gửi cho nhiều người thì phải bấm Gửi */
  async function noi(X, text) {
    // chỉ quản lý được tag bot ra lệnh (anh chốt 25/12); NV chỉ dùng tag để trả lời giải trình
    if (!X.me.perm) return await X.once('nvtag:' + X.chat + ':' + X.uid, 600) ? null : ((X.chiXem = 1), X.say('Bot chỉ nhận lệnh của quản lý. Xem số của bạn trong app nhé.'));
    let t = String(text || '').trim(); const kt = /[\s,(]*(đừng|không cần|khỏi|không|ko|k) tag( tên| ai)?[).]*/i; if (kt.test(t)) { X.kotag = true; t = t.replace(kt, ' ').trim(); }
    if (X.tagUids.length && !X.tagged.length) return X.say('Người vừa tag chưa ghép tên nhân viên. Vào app › Bot LINE › Tài khoản để ghép.');
    if (!t && !X.tagged.length) return X.say('Dạ, bot nghe. Ví dụ: "có gì cần xử lý", "ai giữ tiền", "ai dưới 80%". Gõ #help để xem hết.');
    const ctx = await docCtx(X), sc = norm(t).replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim(); X.ctxCu = ctx;
    // việc AI đoán đang chờ bấm Gửi
    const cho = ctx && ctx.cho && now() - ctx.cho.at < 18e5 ? ctx.cho : null, nut = /^(gui|bo) di ma (\w{4})$/.exec(sc);
    if (nut && !(cho && cho.id === nut[2])) { X.chiXem = 1; return X.say('Nút này đã cũ hoặc của quản lý khác. Nói lại việc cần gửi giúp bot.'); }
    const moi = cho && !cho.cu;
    if (nut && nut[1] === 'gui' || moi && /^(ok|oke|okie|dung( roi)?|gui( di| luon| luon di)?|duoc( roi)?|lam di|u|uh|dong y|chuan)( em| nhe| nha| di| gui di)*$/.test(sc)) { X.ctxMoi = { cho: null }; if (await X.once('cho:' + X.uid + ':' + cho.id, 3600)) return; if (cho.kt) X.kotag = true; return chay(X, cho.o, t); }
    if (nut || moi && /^(huy|thoi|bo|bo di|khong|ko|khong gui|dung gui|khoi)( em| nhe| nha| di)*$/.test(sc)) { X.ctxMoi = { cho: null }; X.chiXem = 1; await X.say('Đã bỏ, chưa gửi gì.'); return luuCtx(X); }
    X.ctxMoi = { q: ((ctx && ctx.q) || []).concat([t.slice(0, 200)]).slice(-3) }; if (cho) X.ctxMoi.cho = Object.assign({}, cho, { cu: 1 });
    if (/^(cam on|thank|thanks|tks|gioi|tot|hay|ok|oke|duoc roi)\b.{0,20}$/.test(norm(t))) { X.chiXem = 1; return X.say('Dạ, cần gì cứ tag bot.'); }
    // chào hỏi, hỏi bot làm được gì, thử xem bot có nhận tin không
    const cn = norm(t).replace(/[?!.,~]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (/^((alo|hello|hi|chao|hey|e|nay|test|bot|em|oi|a lo|nhe|nha|a|ban|buoi (sang|trua|chieu|toi))\s*)+$/.test(cn) || /^(alo |bot |em )*(co )?(nhan|thay|doc|nghe) (duoc )?(tin( nhan)?|anh|chi)( cua (anh|chi|minh))?( noi)?( chua| khong| ko| k)?$/.test(cn) || /^(bot |em )*(co (do|day)|con (do|day|song)|dau roi)( khong| ko| k| chu)?$/.test(cn)) { X.chiXem = 1; return X.say('Dạ, bot nhận được rồi. Cần gì cứ nói, ví dụ: "có gì cần xử lý", "ai giữ tiền", "ai dưới 80%".'); }
    if (/^(alo |bot |em |the )*(co the |biet |giup |lam duoc |la )*(lam duoc |lam |giup duoc |giup |biet )*(nhung |cac )?(viec |cai )?(gi|nhung gi|ai)( vay| the| cho anh| khong| nhi| a)*$/.test(cn) && /\b(lam|giup|biet|em la|bot la)\b/.test(cn)) { X.chiXem = 1; return X.say('Dạ, bot làm được mấy việc này, cứ tag bot rồi nói bình thường:\n\nXem số: "có gì cần xử lý" · "ai giữ tiền" · "công nợ" · "doanh số hôm nay" · "so tuần này với tuần trước" · "lịch mai" · "Vũ hôm nay sao rồi"\n\nXem việc: "khách hẹn chưa gọi" · "ai báo giá nhiều" · "việc định kỳ ai chưa làm" · "mai ai trực MXH" · "kế hoạch tháng" · "đơn vùng chưa trả lời" · "góp ý mới"\n\nĐòi giải trình: "ai dưới 80% phản hồi cho anh" · "ai chưa giải trình?"\n\nGhi lỗi, giao việc: "ghi lỗi Vũ quên lau quầy" · "giao Linh lau kính trước 18h"\n\nNhắc, gửi: "nhắc nộp tiền" · "gửi ca tối: 21h họp nhanh"\n\nThông báo có nút Đã nắm: "tạo thông báo: nội dung, hạn 17h"\n\nDuyệt, gán: "đơn chờ duyệt" · "gán 688575 cho Vũ"\n\nLỡ tay: "huỷ". Câu lạ bot tự đọc hiểu, gửi nhiều người thì hiện nút Gửi để xem lại.'); }
    const gt = await GT.mo(X); let o = hieu(t || 'thế nào', { staff: X.staff, tagged: X.tagged, now: X.now, ctx, gt: gt.length > 0 });
    if (!o && !moi && !X.tagged.length) o = await timMon(X, t);
    const sua = moi && /^((a|ah|uh|u|thoi|khoan|the|em|ma|ok) )*(bo|khoi|tru|them|doi|sua|chi|thay|ghi them|gui them|khong gui|dung gui|gui (ca|cho))\b/.test(sc);   // đang chờ bấm Gửi mà nói thêm = sửa tin đó
    if (o && !sua && !AI.ngo(t, o)) return chay(X, o, t);
    const A = await AI.hieuAi(X, t, ctx, gt.length > 0, moi ? cho.o : null); if (A.loi || !A.o) { if (o && !sua) return chay(X, o, t); await ghiLa(X.env, t, A.loi ? 'AI lỗi' : 'không rõ'); X.chiXem = 1; await X.say('Bot chưa hiểu câu này. Thử nói: "có gì cần xử lý", "ai giữ tiền", "ai dưới 80%". Gõ #help để xem hết.'); return luuCtx(X); }
    o = A.o; await ghiLa(X.env, t, o); if (!AI.canBam(o)) return chay(X, o, t);
    const id = Math.random().toString(36).slice(2, 6).padEnd(4, '0'); X.ctxMoi.cho = { id, o, at: now(), kt: X.kotag ? 1 : 0 }; await X.reply([the(AI.theCho(X, o, id, TEN_CA), X)]); return luuCtx(X);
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
  /** Sổ câu lạ (kv line_la, 60 câu gần nhất, đã che số) để dạy thêm từ khoá */
  async function ghiLa(env, q, kq) { try { const L = (await kvGet(env, 'line_la')) || []; L.push({ at: now(), q: AI.che(q).s.slice(0, 300), kq }); await kvSet(env, 'line_la', L.slice(-60)); } catch (e) { console.warn('line_la', e && e.message); } }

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
    await env.DB.batch(['DELETE FROM line_tt', 'DELETE FROM line_tb', 'DELETE FROM line_dn', 'DELETE FROM line_bc', 'DELETE FROM line_viec', 'DELETE FROM line_gt', 'DELETE FROM line_gtn', "DELETE FROM line_tam WHERE k NOT LIKE 'ev:%' AND k<>'line_live'", "DELETE FROM rows WHERE sheet='ViPhamThu'"].map(q => env.DB.prepare(q)));
    await kvSet(env, 'line_live', { at: now(), day }); LIVE = true;
  }

  /* ================== CRON 5 PHÚT ================== */
  async function cron(env) {
    const sec = await secOf(env); if (!sec.token || !sec.on) return;
    const cfg = await cfgOf(env), t = nowInfo_(); if (t.date < cfg.tu) return;
    await batDau(env, t.date);
    const st = t.date + ' ' + t.hm;
    if (cfg.nhom.giao || cfg.nhom.vp) {
      await VP.syncApp(env);
      const L = t.min >= 420 && t.min < 1380 ? await all(env, 'SELECT * FROM line_viec WHERE done=0 AND nh<2') : [], ms = s => Date.parse(s.replace(' ', 'T') + ':00+07:00');
      for (const v of L) {
        const due = ms(v.due), left = (due - now()) / 6e4, lead = (due - v.at) / 6e4, bb = v.kind === 'bb';
        if (left <= 0) {
          await env.DB.prepare('UPDATE line_viec SET nh=2 WHERE id=?').bind(v.id).run();
          await nhac(env, sec, cfg, v, (bb ? 'Chưa nộp biên bản' : 'Việc quá hạn') + ' (hạn ' + dueTxt(v.due, t.date) + ')');
          await notify(env, { kind: 'bot', title: v.staff + (bb ? ' chưa nộp biên bản' : ' chưa xong việc được giao'), body: v.text + '\nHạn ' + dueTxt(v.due, t.date) + ' · giao bởi ' + v.by, url: '/#line', admin: true, staff: false });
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
      await notify(env, { kind: 'tb', title: 'Chưa nắm thông báo · ' + (c.name || 'Nhóm'), body: g.text, url: '/#line', admin: true, staff: false });
    }
    if (cfg.nhom.tt) for (const c of Object.values(B.chats).filter(c => c.tt && c.ttrep)) {
      const S = await TB.ttStats(X, c.id, t.date, t.date), im = S.people.filter(p => !p.total && p.lam), top = S.people.filter(p => p.total).slice(0, 3), tot = S.people.reduce((s, p) => s + p.total, 0);
      await notify(env, { kind: 'tt', title: im.length ? im.length + ' người đi làm mà im lặng' : 'Cả ca đều có tương tác', body: (im.length ? im.map(p => p.name).join(', ') + '\n' : '') + (top.length ? 'Nhiều nhất: ' + top.map(p => p.name + ' ' + p.total).join(' · ') + '\n' : '') + tot + ' tin · ' + (c.name || 'Nhóm'), url: '/#line', admin: true, staff: false });
    }
  }
  /** Nhắc 1 người: đẩy qua app; máy người đó chưa bật thông báo thì nhắn riêng LINE (tốn 1 tin hạn mức) */
  async function nhac(env, sec, cfg, v, title) {
    const r = await notify(env, { kind: 'bot', title, body: v.text, url: '/#tb', staff: [v.staff], admin: false, force: true, feed: false });
    if (r.sent || !cfg.nhacLine) return;
    const u = await env.DB.prepare('SELECT uid FROM line_user WHERE staff=?').bind(v.staff).first();
    if (u) await sendMsgs(sec.token, 'push', { to: u.uid }, [{ type: 'text', text: '⏰ ' + title + '\n' + v.text + (v.kind === 'bb' ? '\nGõ #bb rồi gửi ảnh biên bản vào đây.' : '\nXong thì gõ #xong rồi gửi ảnh.') }]);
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
    'POST /api/line/cfg': async (env, req, url) => {
      await session(env, req, 2); const b = await body(req), c = (await kvGet(env, 'line_cfg')) || {};
      if (/^\d{4}-\d{2}-\d{2}$/.test(b.tu || '')) c.tu = b.tu; if (/^\d{1,2}:\d{2}$/.test(b.bbGio || '')) c.bbGio = b.bbGio.padStart(5, '0');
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
    'POST /api/line/viec': async (env, req) => { const s = await session(env, req, 2), b = await body(req), t = nowInfo_(); await env.DB.prepare('UPDATE line_viec SET done=?, donet=? WHERE id=? AND done=0').bind(b.huy ? 2 : 1, t.date + ' ' + t.hm, +b.id || 0).run(); return { ok: true, by: s.name }; },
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
    'GET /api/line/vong': async (env, req, url) => new Response(await vong(url.searchParams.get('p'), url.searchParams.get('c')), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' } }),
    _hook: hook,
    _cron: cron,
    _clean: async env => { const d = new Date(now() + 252e5 - 400 * 864e5).toISOString().slice(0, 10); await env.DB.batch([env.DB.prepare('DELETE FROM line_tam WHERE het<?').bind(now()), env.DB.prepare('DELETE FROM line_tt WHERE day<?').bind(d), env.DB.prepare('DELETE FROM line_dn WHERE tb IN (SELECT id FROM line_tb WHERE day<?)').bind(d), env.DB.prepare('DELETE FROM line_tb WHERE day<?').bind(d), env.DB.prepare('DELETE FROM line_gtn WHERE gt IN (SELECT id FROM line_gt WHERE at<?)').bind(now() - 90 * 864e5), env.DB.prepare('DELETE FROM line_gt WHERE at<?').bind(now() - 90 * 864e5), env.DB.prepare('DELETE FROM line_bc WHERE day<?').bind(d)]); },
    _handle: handle
  };
}

