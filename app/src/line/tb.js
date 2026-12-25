// Bot LINE · thông báo có nút "Đã nắm" (#trienkhai, #1, #danam, #xoatb), đếm tương tác (#tuongtac), báo cáo công việc (#leadngay, #hinhanh, #kho, #thungan, #xoabc).
import { addDays_, toMin_ } from '../gas/core.js';
import { renderTpl_ } from '../gas/auto.js';
import { rosterRange } from '../roster.js';
import { C, dm, nm, norm, short, lr, parseDue, period, ymOf, monthEnd, flexMsg, fxText, matchKey, textMsg, findDay } from './core.js';

export const TB_DEF = { keys: { thongbao: ['#trienkhai', '#quytrinh', '#kienthuc', '#tk'], danam: ['#danam'], xoatb: ['#xoatb'], tuongtac: ['#tuongtac'] }, btn: '👍 Đã nắm (bấm vào)', title: '❗ THÔNG BÁO | TRIỂN KHAI', color: '#db0000', deadline: '22:00', report: '22:01', exSender: true };
const MAXLEN = 1500;
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
const tbRow = r => Object.assign(r, { need: JSON.parse(r.need || '[]') });
const at = d => dm(d.slice(0, 10));
export const dueOf = t => t.due.slice(0, 10) === t.day ? t.due.slice(11) : t.due.slice(11) + ' ' + at(t.due);

/* ================== THÔNG BÁO ================== */
/** #trienkhai nội dung [hạn 17:00] [@tag] */
export async function post(X, args) {
  const cfg = X.tb, key = cfg.keys.thongbao[0] || '#trienkhai';
  if (!/^[CR]/.test(X.chat)) return X.say('⚠️ Lệnh này dùng trong nhóm để cả nhóm bấm Đã nắm.');
  const raw = String(X.ev.message.text || '').replace(/\r/g, '').trim(); let content = null;   // giữ xuống dòng gốc
  for (const k of cfg.keys.thongbao) { content = matchKey(raw, k); if (content !== null) break; }
  content = String(content === null ? args || '' : content).trim();
  // hạn viết ở cuối: "… hạn 17:00", "… hạn 17:00 6/12"
  const now = X.now; let due = (now.min >= toMin_(cfg.deadline) ? addDays_(now.date, 1) : now.date) + ' ' + cfg.deadline;
  const m = /(?:^|\s)(hạn|han|deadline)(?=[\s:]*(\d|hôm nay|ngày mai|mai|thứ|chủ nhật|cn))[^\n]{3,40}$/i.exec(content);
  if (m) { const p = parseDue(content.slice(m.index).replace(/deadline/i, 'hạn'), now, cfg.deadline); if (p && !p.rest) { due = p.due; content = content.slice(0, m.index).trim().replace(/[\s,.\-–]+$/, ''); } }
  if (!content) return X.say('⚠️ Thiếu nội dung.\nVD: ' + key + ' Quy trình trả góp mới, đọc kỹ giúp anh. Hạn 17:00');
  if (content.length > MAXLEN) return X.say('⚠️ Nội dung quá dài (tối đa ' + MAXLEN + ' ký tự).');
  if (await X.once('tb:' + X.uid + ':' + norm(content), 120)) return;
  const men = ((X.ev.message.mention || {}).mentionees) || [];
  let need = men.some(x => x.type === 'all') ? [] : X.tagUids;
  const kind = need.length ? 'tag' : 'all';
  if (!need.length) need = (await all(X.env, 'SELECT uid FROM line_mem WHERE chat=? AND inn=1 AND ex=0', X.chat)).map(r => r.uid);
  if (cfg.exSender) need = need.filter(u => u !== X.uid);
  need = [...new Set(need)];
  const by = X.me.staff || X.me.name || 'Quản lý';
  const r = await X.env.DB.prepare('INSERT INTO line_tb(day,n,hm,chat,by,byid,text,need,due,kind,at) SELECT ?1, COALESCE((SELECT MAX(n) FROM line_tb WHERE day=?1 AND chat=?3),0)+1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10 RETURNING id,n').bind(now.date, now.hm, X.chat, by, X.uid, content, JSON.stringify(need), due, kind, Date.now()).first();
  const t = { id: r.id, n: r.n, day: now.date, hm: now.hm, chat: X.chat, by, text: content, need, due, kind };
  return X.reply([tbFlex(X, t)]);
}
export function tbFlex(X, t) {
  const cfg = X.tb, lbl = String(cfg.btn || '👍 Đã nắm').slice(0, 20);
  const action = X.cfg.liff && cfg.liffId ? { type: 'uri', label: lbl, uri: 'https://liff.line.me/' + cfg.liffId + '?dn=' + t.id } : { type: 'postback', label: lbl, data: 'dn=' + t.id, displayText: '👍 Đã nắm #' + t.n };
  return { type: 'flex', altText: (cfg.title + ' #' + t.n + ': ' + t.text).slice(0, 380), contents: { type: 'bubble', size: 'mega',
    header: { type: 'box', layout: 'vertical', backgroundColor: cfg.color || C.red, paddingAll: '14px', contents: [fxText(cfg.title + ' #' + t.n, { color: '#ffffff', weight: 'bold', size: 'md' })] },
    body: { type: 'box', layout: 'vertical', paddingAll: '14px', spacing: 'md', contents: [fxText(t.text), fxText('👤 ' + t.by + ' · ' + t.hm + ' ' + dm(t.day) + ' · Hạn ' + dueOf(t), { size: 'xxs', color: C.mut })] },
    footer: { type: 'box', layout: 'vertical', paddingAll: '10px', contents: [{ type: 'button', style: 'primary', color: '#06C755', height: 'sm', action }] } } };
}
export const tbGet = async (env, id) => { const r = await env.DB.prepare('SELECT * FROM line_tb WHERE id=?').bind(id).first(); return r ? tbRow(r) : null; };
/** Ghi 1 lượt bấm → {st:'ok'|'late', isNew} hoặc {err} */
export async function ack(env, t, uid, now, exSender) {
  if (!t || t.del) return { s: 'gone', err: 'Thông báo này đã gỡ.' };
  if (exSender && uid === t.byid) return { s: 'sender', err: 'Bạn là người đăng, không cần bấm.' };
  const m = await env.DB.prepare('SELECT inn,ex FROM line_mem WHERE chat=? AND uid=?').bind(t.chat, uid).first();
  if (t.need.indexOf(uid) < 0 ? t.kind === 'tag' || !m || m.ex : t.kind === 'all' && m && m.ex) return { s: 'no', err: 'Bạn không cần nắm thông báo này.' };
  const st = now.date + ' ' + now.hm < t.due ? 'ok' : 'late';
  const r = await env.DB.prepare('INSERT OR IGNORE INTO line_dn(tb,uid,day,hm,st) VALUES(?,?,?,?,?)').bind(t.id, uid, now.date, now.hm, st).run();
  if (r.meta.changes) return { s: 'ok', st, isNew: true, hm: now.hm };
  const c = await env.DB.prepare('SELECT day,hm,st FROM line_dn WHERE tb=? AND uid=?').bind(t.id, uid).first() || {};
  return { s: 'again', st: c.st || st, isNew: false, hm: (c.hm || now.hm) + (c.day && c.day !== now.date ? ' ' + dm(c.day) : '') };
}
/** Bấm nút trong nhóm */
export async function onAck(X, id) {
  const t = await tbGet(X.env, id); if (!t) return false;
  const r = await ack(X.env, t, X.uid, X.now, X.tb.exSender);
  if (r.err) { if (!(await X.once('dn:' + t.id + ':' + X.uid, 600))) await X.say((X.me.staff || X.me.name || 'Bạn') + ': ' + r.err.charAt(0).toLowerCase() + r.err.slice(1)); return true; }
  if (!r.isNew) return true;
  const S = (await status(X, [t]))[0];
  if (S.total > 1 && !S.no.length) await X.say('✅ Cả ' + S.total + ' người đã nắm #' + t.n + (S.late.length ? ' (trễ ' + S.late.length + ')' : ''));
  return true;
}
/** Tình trạng nhiều thông báo: [{ok,late,no,total,past}] */
async function status(X, list) {
  if (!list.length) return [];
  const ids = list.map(t => t.id), chats = [...new Set(list.map(t => t.chat))], q = a => a.map(() => '?').join(',');
  const dn = []; for (let i = 0; i < ids.length; i += 80) dn.push(...await all(X.env, 'SELECT * FROM line_dn WHERE tb IN (' + q(ids.slice(i, i + 80)) + ')', ...ids.slice(i, i + 80)));
  const mem = await all(X.env, 'SELECT chat,uid,ex FROM line_mem WHERE chat IN (' + q(chats) + ')', ...chats), ex = {}; mem.forEach(m => { if (m.ex) ex[m.chat + m.uid] = 1; });
  return list.map(t => {
    const A = dn.filter(a => a.tb === t.id), by = {}; A.forEach(a => { by[a.uid] = a; });
    const need = t.need.filter(u => t.kind === 'tag' || !ex[t.chat + u]); A.forEach(a => { if (need.indexOf(a.uid) < 0 && a.uid !== t.byid) need.push(a.uid); });
    const ok = [], late = [], no = []; need.forEach(u => { const a = by[u]; if (!a) no.push(u); else (a.st === 'late' ? late : ok).push(a); });
    const s = (a, b) => (a.day + a.hm).localeCompare(b.day + b.hm); ok.sort(s); late.sort(s); no.sort((a, b) => X.who(a).localeCompare(X.who(b), 'vi'));
    return { ok, late, no, total: ok.length + late.length + no.length, past: X.now.date + ' ' + X.now.hm >= t.due };
  });
}
/** Trang Đã nắm: mấy bạn đã bấm / tổng, kèm hình 3 bạn bấm gần nhất (trừ mình) */
export async function dem(env, t, uid, now) {
  const S = (await status({ env, now, who: String }, [t]))[0], A = [...S.ok, ...S.late].filter(a => a.uid !== uid).sort((a, b) => (b.day + b.hm).localeCompare(a.day + a.hm)).slice(0, 3);
  const U = A.length ? await all(env, 'SELECT uid,name,staff,pic FROM line_user WHERE uid IN (' + A.map(() => '?').join(',') + ')', ...A.map(a => a.uid)) : [];
  return { da: S.ok.length + S.late.length, can: S.total, ban: A.map(a => U.find(u => u.uid === a.uid)).filter(Boolean).map(u => ({ t: u.staff || u.name || '', p: u.pic || '' })) };
}
function statusCard(X, t, S) {
  const rows = [], done = S.ok.length + S.late.length, tm = a => X.who(a.uid) + ' ' + a.hm + (a.day !== t.day ? ' ' + dm(a.day) : '');
  if (S.ok.length) rows.push({ note: '✅ Đúng hạn (' + S.ok.length + ')', c: C.grn }, { note: S.ok.map(tm).join(' · '), c: C.ink });
  if (S.late.length) rows.push({ note: '⏰ Trễ (' + S.late.length + ')', c: C.amb }, { note: S.late.map(tm).join(' · '), c: C.ink });
  if (S.no.length) rows.push({ note: (S.past ? '❌ Không nắm (' : '⏳ Chưa nắm (') + S.no.length + ')', c: C.red }, { note: S.no.map(X.who).join(' · '), c: C.ink });
  if (!S.total) rows.push({ note: 'Chưa biết thành viên nào của nhóm này. Ai nhắn 1 tin là bot nhận ra.' });
  return { title: '#' + t.n + ' · ' + short(t.text, 28), sub: 'Đã nắm ' + done + '/' + S.total + ' · Hạn ' + dueOf(t), color: S.total && done === S.total ? C.grn : '#334155', rows, foot: t.hm + ' ' + dm(t.day) + ' · ' + t.by };
}
const list = async (env, w, ...a) => (await all(env, "SELECT * FROM line_tb WHERE del='' AND " + w + ' ORDER BY day,n', ...a)).map(tbRow);
/** #1 · #2 25/12 */
export async function one(X, n, rest) {
  const d = findDay(rest || '', X.now.date), date = d ? d.date : X.now.date;
  const t = (await list(X.env, 'day=? AND chat=? AND n=?', date, X.chat, n))[0];
  if (!t) return d || (await list(X.env, 'day=? AND chat=?', date, X.chat)).length ? X.say('🔎 Không có thông báo #' + n + ' ngày ' + dm(date) + '.') : null;
  return X.reply([flexMsg([statusCard(X, t, (await status(X, [t]))[0])])]);
}
/** #danam · #danam 3/12 · #danam thang [11] */
export async function danam(X, args) {
  if (/^thang/.test(norm(args))) return X.reply([flexMsg([await monthCard(X, ymOf(args, X.now.date))])]);
  const d = findDay(args || '', X.now.date), date = d ? d.date : X.now.date, L = await list(X.env, 'day=? AND chat=?', date, X.chat);
  if (!L.length) return X.say('Ngày ' + dm(date) + ' nhóm này chưa có thông báo nào.');
  const SS = await status(X, L), rows = [];
  L.forEach((t, i) => { const S = SS[i], done = S.ok.length + S.late.length; if (i) rows.push({ sep: true });
    rows.push(lr('#' + t.n + ' · ' + short(t.text, 26), done + '/' + S.total, S.total && done === S.total ? C.grn : S.past ? C.red : C.ink, true));
    rows.push(S.no.length ? { note: (S.past ? '❌ ' : '⏳ ') + S.no.map(X.who).join(', '), c: S.past ? C.red : C.mut } : { note: '✅ Tất cả đã nắm', c: C.grn }); });
  return X.reply([flexMsg([{ title: '📢 THÔNG BÁO ' + dm(date), sub: X.chatName() + ' · gõ #1 để xem chi tiết', color: '#334155', rows, foot: 'Cập nhật ' + X.now.hm }])]);
}
async function monthCard(X, ym) {
  const L = await list(X.env, 'due>=? AND due<=? AND chat=?', ym + '-01', ym + '-31 99', X.chat), SS = await status(X, L), P = {};
  SS.forEach(S => { const put = (u, k) => { const p = P[u] = P[u] || { u, ok: 0, late: 0, no: 0, pend: 0 }; p[k]++; }; S.ok.forEach(a => put(a.uid, 'ok')); S.late.forEach(a => put(a.uid, 'late')); S.no.forEach(u => put(u, S.past ? 'no' : 'pend')); });
  const A = Object.values(P).map(p => Object.assign(p, { linked: X.linked(p.u), pct: p.ok + p.late + p.no ? Math.round(p.ok * 100 / (p.ok + p.late + p.no)) : null })).sort((a, b) => (b.pct == null ? -1 : b.pct) - (a.pct == null ? -1 : a.pct) || a.no - b.no || X.who(a.u).localeCompare(X.who(b.u), 'vi'));
  const h = (t, f, al) => ({ t, flex: f, align: al || 'center', c: C.mut, size: 'xs' }), rows = [{ cols: [h('Nhân viên', 4, 'start'), h('✅', 1), h('⏰', 1), h('❌', 1), h('%', 2, 'end')] }];
  A.filter(p => p.linked).slice(0, 30).forEach(p => rows.push({ cols: [{ t: X.who(p.u), flex: 4 }, { t: String(p.ok), flex: 1, align: 'center', c: C.grn }, { t: String(p.late), flex: 1, align: 'center', c: p.late ? C.amb : C.mut }, { t: String(p.no), flex: 1, align: 'center', c: p.no ? C.red : C.mut }, { t: p.pct == null ? '—' : p.pct + '%', flex: 2, align: 'end', b: true, c: p.pct == null ? C.mut : p.pct >= 90 ? C.grn : p.pct >= 70 ? C.amb : C.red }] }));
  const o = A.filter(p => !p.linked); if (o.length) rows.push({ sep: true }, { note: 'Chưa ghép tên: ' + o.map(p => X.who(p.u) + ' ' + (p.ok + p.late) + '/' + (p.ok + p.late + p.no + p.pend)).join(' · ') });
  if (!A.length) rows.push({ note: 'Tháng này chưa có thông báo nào.' });
  return { title: '📊 ĐÃ NẮM · THÁNG ' + +ym.slice(5) + '/' + ym.slice(0, 4), sub: L.length + ' thông báo · ' + X.chatName(), color: '#334155', rows, foot: '✅ đúng hạn ⏰ trễ ❌ không nắm · % = đúng hạn / đã qua hạn' };
}
/** #xoatb 2 */
export async function xoa(X, args) {
  const n = +String(args || '').replace(/\D/g, ''); if (!n) return X.say('⚠️ VD: #xoatb 2');
  const t = (await list(X.env, 'day=? AND chat=? AND n=?', X.now.date, X.chat, n))[0]; if (!t) return X.say('🔎 Hôm nay không có thông báo #' + n + '.');
  await X.env.DB.prepare('UPDATE line_tb SET del=? WHERE id=?').bind(X.now.hm + ' ' + X.now.date + ' · ' + (X.me.staff || X.me.name || ''), t.id).run();
  return X.say('🗑 Đã gỡ thông báo #' + n + ': ' + short(t.text, 60));
}
/** Báo cáo chưa nắm của các thông báo tới hạn trong ngày → [{chat, L, SS}] */
export async function dueReport(X, date) {
  const L = await list(X.env, 'due>=? AND due<=?', date, date + ' 99'), SS = await status(X, L), by = {};
  L.forEach((t, i) => { (by[t.chat] = by[t.chat] || { chat: t.chat, L: [], SS: [] }).L.push(t); by[t.chat].SS.push(SS[i]); });
  return Object.values(by).filter(g => g.SS.some(S => S.no.length)).map(g => {
    const cards = g.L.slice(0, 10).map((t, i) => statusCard(X, t, g.SS[i])), lines = [], plainL = [];
    g.L.forEach((t, i) => { const S = g.SS[i]; if (!S.no.length) return; lines.push('#' + t.n + ' (' + short(t.text, 20) + '): ' + S.no.map(u => nm(X.who(u))).join(' ')); plainL.push('#' + t.n + ' ' + short(t.text, 40) + ': ' + S.no.map(X.who).join(', ')); });
    return { chat: g.chat, msgs: [flexMsg(cards), textMsg('⏳ CHƯA NẮM THÔNG BÁO\n' + lines.join('\n'), X.map)], text: plainL.join('\n') };
  });
}

/* ================== TƯƠNG TÁC ================== */
const ICON = { text: '💬', image: '🖼', sticker: '😀', video: '🎬', file: '📎', audio: '🎙', location: '📍' };
export const ttAdd = (env, day, chat, uid, ty) => env.DB.prepare('INSERT INTO line_tt(day,chat,uid,ty,n) VALUES(?,?,?,?,1) ON CONFLICT(day,chat,uid,ty) DO UPDATE SET n=n+1').bind(day, chat, uid, ty).run();
/** Thống kê theo ca: ngày OFF không tính; "im" = ngày có đi làm mà không nhắn tin nào. chat=null: gộp mọi nhóm có đếm */
export async function ttStats(X, chat, from, to) {
  const { env, now } = X; if (now.date >= X.cfg.tu && from < X.cfg.tu) from = X.cfg.tu; if (to > now.date) to = now.date;
  const rowsT = await all(env, 'SELECT day,uid,ty,n FROM line_tt WHERE day>=? AND day<=?' + (chat ? ' AND chat=?' : ''), ...(chat ? [from, to, chat] : [from, to]));
  const mem = chat ? await all(env, 'SELECT uid,inn,ex FROM line_mem WHERE chat=?', chat) : await all(env, 'SELECT m.uid, MAX(m.inn) inn, MIN(m.ex) ex FROM line_mem m JOIN line_chat c ON c.id=m.chat AND c.tt=1 GROUP BY m.uid');
  const ex = {}; mem.forEach(m => { if (m.ex) ex[m.uid] = 1; });
  const P = {}, get = u => P[u] = P[u] || { uid: u, name: X.who(u), staff: X.staffOf(u), total: 0, by: {}, days: {}, lam: 0, im: 0, off: false };
  mem.filter(m => m.inn && !m.ex).forEach(m => get(m.uid));
  rowsT.forEach(r => { if (ex[r.uid]) return; const p = get(r.uid); p.by[r.ty] = (p.by[r.ty] || 0) + r.n; if (ICON[r.ty]) { p.total += r.n; p.days[r.day] = 1; } });
  const ros = from <= to ? await rosterRange(env, from, to) : {};
  Object.values(P).forEach(p => { if (!p.staff) return; let co = 0; for (const d in ros) { const x = ros[d][p.staff]; if (!x) continue; co++; if (x.c === 'W') { p.lam++; if (!p.days[d]) p.im++; } } p.off = !!co && !p.lam; });
  return { from, to, people: Object.values(P).filter(p => p.staff).sort((a, b) => b.total - a.total || a.im - b.im || a.name.localeCompare(b.name, 'vi')), other: Object.values(P).filter(p => !p.staff && p.total).sort((a, b) => b.total - a.total) };
}
export function ttCard(S, label, chatName, day) {
  const rows = [], medal = ['🥇', '🥈', '🥉'];
  S.people.slice(0, 25).forEach((p, i) => {
    const im = !p.total && p.lam > 0, r = p.total ? p.total + ' tin' : p.off ? 'nghỉ' : p.lam ? '0 tin' : '0 tin';
    rows.push(lr((p.total && i < 3 ? medal[i] : (i + 1) + '.') + ' ' + p.name, r, im ? C.red : p.off && !p.total ? C.mut : i < 3 && p.total ? C.grn : C.ink, true));
    const det = Object.keys(ICON).filter(k => p.by[k]).map(k => ICON[k] + p.by[k]).join(' ') + (!day && p.im ? '  · im ' + p.im + '/' + p.lam + ' ngày làm' : ''); if (det) rows.push({ note: '   ' + det, c: C.mut });
  });
  if (S.other.length) rows.push({ sep: true }, { note: 'Chưa ghép tên: ' + S.other.map(p => p.name + ' ' + p.total).join(' · ') });
  if (!rows.length) rows.push({ note: 'Chưa có tương tác nào.' });
  return { title: '💬 TƯƠNG TÁC · ' + label.toUpperCase(), sub: chatName + ' · ' + S.people.concat(S.other).reduce((s, p) => s + p.total, 0) + ' tin', color: '#1f4e9e', rows, foot: 'Đỏ = có ca mà im lặng · nghỉ thì không tính' };
}
export async function tuongtac(X, args) {
  const P = period(args, X.now.date, 'homnay'); if (!P) return X.say('⚠️ VD: #tuongtac · #tuongtac homqua · #tuongtac tuan · #tuongtac thang 1 · #tuongtac 3/1');
  const g = /^[CR]/.test(X.chat) ? X.chats[X.chat] : null;
  if (g && !g.tt) return X.say('Nhóm này chưa bật đếm tương tác. Bật ở app › Menu › BOT › Bot LINE.');
  return X.reply([flexMsg([ttCard(await ttStats(X, g ? X.chat : null, P.from, P.to), P.label, g ? X.chatName() : 'Mọi nhóm có đếm', P.day)])]);
}

/* ================== BÁO CÁO CÔNG VIỆC ================== */
const BC_REPLY = '{icon} Đã nhận báo cáo {loai}\n{tag} · {gio} {ngay}\nNội dung: {noi_dung}';
/** 4 báo cáo cuối ngày nay làm ở màn Cuối ca trong app: bot chỉ gửi link, không ghi nhận (tránh 1 việc báo 2 nơi) */
export const CUOICA = { leadngay: ['ld', 'Leader ngày'], leadhinhanh: ['ha', 'Leader hình ảnh'], cvkho: ['kho', 'Kho'], cvtn: ['tn', 'Thu ngân'] };
export async function baocao(X, t, args) {
  const cc = CUOICA[t.id];
  if (cc) {
    if (await X.once('cca:' + X.uid + ':' + t.id, 30)) return;
    const o = await X.env.DB.prepare("SELECT v FROM kv WHERE k='origin'").first(); let u = ''; try { u = JSON.parse(o.v); } catch (e) {}
    return X.say('Báo cáo ' + cc[1] + ' nay làm trong app, mục Cuối ca. Tick xong rồi bấm Gửi báo cáo là được, không cần nhắn ở đây.' + (u ? '\n' + u + '/#chotca=' + cc[0] : ''));
  }
  const text = String(args || '').trim(), key = t.keys[0];
  if (!text) return X.say('⚠️ Thiếu nội dung.\nVD: ' + key + ' ' + (t.vd || 'Em hoàn tất công việc ạ'));
  if (text.length > 1000) return X.say('⚠️ Nội dung quá dài (tối đa 1000 ký tự).');
  if (await X.once('bc:' + X.uid + ':' + t.id + ':' + norm(text), 120)) return;
  const who = X.me.staff || X.me.name || 'Nhân viên', loai = String(t.name).replace(/[:\s]+$/, '');
  await X.env.DB.prepare('INSERT INTO line_bc(day,hm,ty,label,staff,line,uid,chat,text,at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(X.now.date, X.now.hm, t.id, loai, X.me.staff || '', X.me.name || '', X.uid, X.chat, text, Date.now()).run();
  await X.notify({ kind: 'bc', title: loai + ' · ' + who, body: text, url: '/#line' }).catch(e => console.warn('bc notify', e && e.message));
  return X.say(renderTpl_(t.reply || BC_REPLY, { icon: t.icon || '📝', loai, tag: X.me.staff ? nm(X.me.staff) : who, nguoi: who, gio: X.now.hm, ngay: dm(X.now.date), noi_dung: text.replace(/[.\s]+$/, '') }));
}
/** #xoabc [lệnh]: tự xoá báo cáo vừa gửi trong 10 phút */
export async function xoabc(X, args, types) {
  const a = norm(args).replace(/^#/, ''), ty = a ? types.filter(t => t.keys.some(k => norm(k).replace(/^#/, '') === a))[0] : null;
  if (a && !ty) return X.say('🔎 Không có loại báo cáo "' + args.trim() + '".');
  const r = await X.env.DB.prepare("SELECT * FROM line_bc WHERE uid=? AND del='' AND at>?" + (ty ? ' AND ty=?' : '') + ' ORDER BY id DESC LIMIT 1').bind(...[X.uid, Date.now() - 6e5].concat(ty ? [ty.id] : [])).first();
  if (!r) return X.say('🔎 Không có báo cáo nào của bạn trong 10 phút qua.');
  await X.env.DB.prepare('UPDATE line_bc SET del=? WHERE id=?').bind(X.now.hm + ' ' + X.now.date, r.id).run();
  return X.say('🗑 Đã xoá báo cáo ' + r.label + ' lúc ' + r.hm + '.');
}
export { monthEnd };
