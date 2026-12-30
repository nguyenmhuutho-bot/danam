// Bot LINE · thông báo có nút "Đã nắm", đếm tương tác trong nhóm.
import { addDays_, toMin_ } from '../gas/core.js';
import { rosterRange } from '../roster.js';
import { dm, nm, norm, short, parseDue, period, ymOf, monthEnd, textMsg, findDay } from './core.js';
import { the, theTb } from './the.js';

export const TB_DEF = { keys: { thongbao: ['#trienkhai', '#quytrinh', '#kienthuc', '#tk'], danam: ['#danam'], xoatb: ['#xoatb'], tuongtac: ['#tuongtac'] }, deadline: '22:00', report: '22:01', exSender: true };
const MAXLEN = 1500;
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
export const tbRow = r => Object.assign(r, { need: JSON.parse(r.need || '[]') });
const at = d => dm(d.slice(0, 10));
export const dueOf = t => t.due.slice(0, 10) === t.day ? t.due.slice(11) : t.due.slice(11) + ' ' + at(t.due);

/* ================== THÔNG BÁO ================== */
/** tạo thông báo: nội dung [hạn 17:00] [@tag] (args giữ xuống dòng gốc) */
export async function post(X, args) {
  const cfg = X.tb;
  if (!/^[CR]/.test(X.chat)) return X.say('⚠️ Nói câu này trong nhóm để cả nhóm bấm Đã nắm.');
  let content = String(args || '').trim();
  // hạn viết ở cuối: "… hạn 17:00", "… hạn 17:00 6/12"
  const now = X.now; let due = (now.min >= toMin_(cfg.deadline) ? addDays_(now.date, 1) : now.date) + ' ' + cfg.deadline;
  const m = /(?:^|\s)(hạn|han|deadline)(?=[\s:]*(\d|hôm nay|ngày mai|mai|thứ|chủ nhật|cn))[^\n]{3,40}$/i.exec(content);
  if (m) { const p = parseDue(content.slice(m.index).replace(/deadline/i, 'hạn'), now, cfg.deadline); if (p && !p.rest) { due = p.due; content = content.slice(0, m.index).trim().replace(/[\s,.\-–]+$/, ''); } }
  if (!content) return X.say('⚠️ Thiếu nội dung.\nVD: "tạo thông báo: Quy trình trả góp mới, đọc kỹ giúp anh. Hạn 17:00"');
  if (content.length > MAXLEN) return X.say('⚠️ Nội dung quá dài (tối đa ' + MAXLEN + ' ký tự).');
  if (await X.once('tb:' + X.uid + ':' + norm(content), 120)) return X.say('Thông báo này vừa đăng rồi, em không đăng thêm.');
  const men = ((X.ev.message.mention || {}).mentionees) || [];
  let need = men.some(x => x.type === 'all') ? [] : X.tagUids;
  const kind = need.length ? 'tag' : 'all';
  if (!need.length) need = (await all(X.env, 'SELECT uid FROM line_mem WHERE chat=? AND inn=1 AND ex=0', X.chat)).map(r => r.uid);
  if (cfg.exSender) need = need.filter(u => u !== X.uid);
  need = [...new Set(need)];
  const by = X.me.staff || X.me.name || 'Quản lý';
  const r = await X.env.DB.prepare('INSERT INTO line_tb(day,n,hm,chat,by,byid,text,need,due,kind,at) SELECT ?1, COALESCE((SELECT MAX(n) FROM line_tb WHERE day=?1 AND chat=?3),0)+1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10 RETURNING id,n').bind(now.date, now.hm, X.chat, by, X.uid, content, JSON.stringify(need), due, kind, Date.now()).first();
  const t = { id: r.id, n: r.n, day: now.date, hm: now.hm, chat: X.chat, by, text: content, need, due, kind };
  X.vua = { tb: r.n, tbid: r.id }; return X.reply([tbFlex(X, t)]);
}
export function tbFlex(X, t) {
  const cfg = X.tb, action = X.cfg.liff && cfg.liffId ? { type: 'uri', label: 'Đã nắm', uri: 'https://liff.line.me/' + cfg.liffId + '?dn=' + t.id } : { type: 'postback', label: 'Đã nắm', data: 'dn=' + t.id, displayText: 'Đã nắm #' + t.n };
  return theTb({ n: t.n, han: dueOf(t), text: t.text, by: t.by, pic: hinh(X, X.uid), luc: 'Đăng lúc ' + t.hm + ' ' + dm(t.day), rieng: t.kind === 'tag' ? t.need.length : 0, action }, X);
}
const hinh = (X, uid) => { const u = X.book.users[uid]; return u && /^https:\/\//.test(u.pic || '') ? u.pic : ''; };
const nguoi = (X, u) => ({ n: X.who(u), pic: hinh(X, u) });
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
export async function status(X, list) {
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
const CHUA_AI = 'Bot chưa biết bạn nào trong nhóm này. Bạn nào nhắn 1 tin trong nhóm hoặc bấm Đã nắm là bot tính.';
/** Thẻ 1 thông báo: ai chưa nắm trước, rồi trễ, rồi đúng hạn */
function statusCard(X, t, S) {
  const done = S.ok.length + S.late.length, du = S.total && done === S.total, tm = a => a.hm + (a.day !== t.day ? ' ' + dm(a.day) : '');
  const rows = S.no.map(u => Object.assign(nguoi(X, u), { v: S.past ? 'không nắm' : 'chưa', c: S.past ? 'd' : 'v' })).concat(S.late.map(a => Object.assign(nguoi(X, a.uid), { v: tm(a), c: 'v', s: 'trễ' })), S.ok.map(a => Object.assign(nguoi(X, a.uid), { v: tm(a), c: 'x' })));
  return the({ t: 'THÔNG BÁO #' + t.n, big: S.total ? (du ? 'Đủ ' + done + ' bạn' : done + '/' + S.total + ' đã nắm') : 'Chưa có ai nắm', sub: 'Hạn ' + dueOf(t) + ' · ' + t.by + ' đăng ' + t.hm, xanh: du, mood: !S.total ? '' : du ? 'tim' : S.past ? 'gian' : 'lo', note: short(t.text, 160), rows, trong: CHUA_AI }, X);
}
const list = async (env, w, ...a) => (await all(env, "SELECT * FROM line_tb WHERE del='' AND " + w + ' ORDER BY day,n', ...a)).map(tbRow);
/** Thẻ + tag luôn bạn chưa nắm ngay dưới, mỗi thông báo 1 dòng: "Thông báo 1: @A @B chưa nắm" */
function traTag(X, the1, L, SS) {
  const map = {}, ten = u => { let t = X.who(u); while (map[t] && map[t] !== u) t += ' '; map[t] = u; return nm(t); };   // tag theo uid: bạn chưa ghép tên vẫn tag được, trùng tên không tag nhầm
  const D = L.map((t, i) => SS[i].no.length ? 'Thông báo ' + t.n + ': ' + SS[i].no.map(ten).join(' ') + (SS[i].past ? ' không nắm' : ' chưa nắm') : '').filter(Boolean);
  return D.length && !X.kotag && !X.rieng ? X.tag(D.join('\n'), [the1], map) : X.reply([the1]);
}
/** thông báo 1 · thông báo 2 hôm qua */
export async function one(X, n, rest) {
  const d = findDay(rest || '', X.now.date), date = d ? d.date : X.now.date;
  const t = (await list(X.env, 'day=? AND chat=? AND n=?', date, X.chat, n))[0];
  if (!t) return d || (await list(X.env, 'day=? AND chat=?', date, X.chat)).length ? X.say('🔎 Không có thông báo #' + n + ' ngày ' + dm(date) + '.') : X.say('Hôm nay nhóm này chưa có thông báo nào.');
  const SS = await status(X, [t]); return traTag(X, statusCard(X, t, SS[0]), [t], SS);
}
/** args: '' hôm nay · 3/12 · thang [11] */
export async function danam(X, args) {
  if (/^thang/.test(norm(args))) return X.reply([await monthCard(X, ymOf(args, X.now.date))]);
  const d = findDay(args || '', X.now.date), date = d ? d.date : X.now.date, L = await list(X.env, 'day=? AND chat=?', date, X.chat);
  if (!L.length) return X.say('Ngày ' + dm(date) + ' nhóm này chưa có thông báo nào.');
  const SS = await status(X, L), dn = S => S.ok.length + S.late.length, thieu = SS.filter(S => S.no.length), nguoiChua = new Set(thieu.flatMap(S => S.no)).size, coAi = SS.some(S => S.total), du = coAi && !thieu.length;
  const rows = L.map((t, i) => { const S = SS[i], d1 = dn(S); return { n: short(t.text.split('\n')[0], 40), i: String(t.n), v: S.total ? d1 + '/' + S.total : '', c: !S.total ? 'm' : d1 === S.total ? 'x' : S.past ? 'd' : 'v', p: S.total ? d1 * 100 / S.total : null, s: S.no.length ? (S.past ? 'Không nắm: ' : 'Chưa: ') + S.no.map(X.who).join(', ') : S.total ? 'Mọi người đã nắm' : 'Chưa có ai nắm · hạn ' + dueOf(t) }; });
  return traTag(X, the({ t: 'THÔNG BÁO ' + dm(date), big: thieu.length ? nguoiChua + ' bạn chưa nắm' : du ? 'Đã nắm hết' : L.length + ' thông báo', sub: X.chatName() + ' · lúc ' + X.now.hm, xanh: du, mood: thieu.some(S => S.past) ? 'gian' : thieu.length ? 'lo' : du ? 'tim' : '', note: coAi ? '' : CHUA_AI, rows, dv: 'thông báo', more: L.length > 14 ? '' : 'Xem từng bạn: tag bot ghi "thông báo ' + L[0].n + '"' }, X), L, SS);
}
async function monthCard(X, ym) {
  const L = await list(X.env, 'due>=? AND due<=? AND chat=?', ym + '-01', ym + '-31 99', X.chat), SS = await status(X, L), P = {};
  SS.forEach(S => { const put = (u, k) => { const p = P[u] = P[u] || { u, ok: 0, late: 0, no: 0, pend: 0 }; p[k]++; }; S.ok.forEach(a => put(a.uid, 'ok')); S.late.forEach(a => put(a.uid, 'late')); S.no.forEach(u => put(u, S.past ? 'no' : 'pend')); });
  const A = Object.values(P).map(p => Object.assign(p, { linked: X.linked(p.u), pct: p.ok + p.late + p.no ? Math.round(p.ok * 100 / (p.ok + p.late + p.no)) : null })).sort((a, b) => (b.pct == null ? -1 : b.pct) - (a.pct == null ? -1 : a.pct) || a.no - b.no || X.who(a.u).localeCompare(X.who(b.u), 'vi'));
  const co = A.filter(p => p.linked), la = A.filter(p => !p.linked), qua = co.filter(p => p.pct != null), tb = qua.length ? Math.round(qua.reduce((a, p) => a + p.pct, 0) / qua.length) : null;
  const rows = co.map(p => Object.assign(nguoi(X, p.u), { v: p.pct == null ? 'chưa tới hạn' : p.pct + '%', c: p.pct == null ? 'm' : p.pct >= 90 ? 'x' : p.pct >= 70 ? 'v' : 'd', p: p.pct, s: [p.ok ? p.ok + ' đúng hạn' : '', p.late ? p.late + ' trễ' : '', p.no ? p.no + ' không nắm' : '', p.pend ? p.pend + ' đang chờ' : ''].filter(Boolean).join(' · ') }));
  return the({ t: 'ĐÃ NẮM · THÁNG ' + +ym.slice(5) + '/' + ym.slice(0, 4), big: tb == null ? L.length + ' thông báo' : tb + '% đúng hạn', sub: (tb == null ? '' : L.length + ' thông báo · ') + X.chatName(), mood: tb == null ? '' : tb >= 90 ? 'tim' : tb >= 70 ? 'lo' : 'gian', note: la.length ? 'Chưa ghép tên: ' + la.map(p => X.who(p.u) + ' ' + (p.ok + p.late) + '/' + (p.ok + p.late + p.no + p.pend)).join(' · ') : '', rows, trong: L.length ? CHUA_AI : 'Tháng này chưa có thông báo nào.' }, X);
}
/** xoá thông báo 2 */
export async function xoa(X, args) {
  const n = +String(args || '').replace(/\D/g, ''); if (!n) return X.say('⚠️ Xoá thông báo số mấy? VD: "xoá thông báo 2"');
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
    return { chat: g.chat, msgs: [cards.length === 1 ? cards[0] : { type: 'flex', altText: 'Chưa nắm thông báo', contents: { type: 'carousel', contents: cards.map(m => m.contents) } }, textMsg('CHƯA NẮM THÔNG BÁO\n' + lines.join('\n'), X.map)], text: plainL.join('\n') };
  });
}

/* ================== TƯƠNG TÁC ================== */
export const ttAdd = (env, day, chat, uid, ty) => env.DB.prepare('INSERT INTO line_tt(day,chat,uid,ty,n) VALUES(?,?,?,?,1) ON CONFLICT(day,chat,uid,ty) DO UPDATE SET n=n+1').bind(day, chat, uid, ty).run();
/** Thống kê theo ca: ngày OFF không tính; "im" = ngày có đi làm mà không nhắn tin nào. chat=null: gộp mọi nhóm có đếm */
export async function ttStats(X, chat, from, to) {
  const { env, now } = X; if (now.date >= X.cfg.tu && from < X.cfg.tu) from = X.cfg.tu; if (to > now.date) to = now.date;
  const rowsT = await all(env, 'SELECT day,uid,ty,n FROM line_tt WHERE day>=? AND day<=?' + (chat ? ' AND chat=?' : ''), ...(chat ? [from, to, chat] : [from, to]));
  const mem = chat ? await all(env, 'SELECT uid,inn,ex FROM line_mem WHERE chat=?', chat) : await all(env, 'SELECT m.uid, MAX(m.inn) inn, MIN(m.ex) ex FROM line_mem m JOIN line_chat c ON c.id=m.chat AND c.tt=1 GROUP BY m.uid');
  const ex = {}; mem.forEach(m => { if (m.ex) ex[m.uid] = 1; });
  const P = {}, get = u => P[u] = P[u] || { uid: u, name: X.who(u), staff: X.staffOf(u), total: 0, by: {}, days: {}, lam: 0, im: 0, off: false };
  mem.filter(m => m.inn && !m.ex).forEach(m => get(m.uid));
  rowsT.forEach(r => { if (ex[r.uid]) return; const p = get(r.uid); p.by[r.ty] = (p.by[r.ty] || 0) + r.n; if (LOAI[r.ty]) { p.total += r.n; p.days[r.day] = 1; } });
  const ros = from <= to ? await rosterRange(env, from, to) : {};
  Object.values(P).forEach(p => { if (!p.staff) return; let co = 0; for (const d in ros) { const x = ros[d][p.staff]; if (!x) continue; co++; if (x.c === 'W') { p.lam++; if (!p.days[d]) p.im++; } } p.off = !!co && !p.lam; });
  return { from, to, people: Object.values(P).filter(p => p.staff).sort((a, b) => b.total - a.total || a.im - b.im || a.name.localeCompare(b.name, 'vi')), other: Object.values(P).filter(p => !p.staff && p.total).sort((a, b) => b.total - a.total) };
}
const LOAI = { text: 'chữ', image: 'ảnh', sticker: 'sticker', video: 'video', file: 'tệp', audio: 'ghi âm', location: 'vị trí' };
export function ttCard(X, S, label, chatName, day) {
  const im = S.people.filter(p => !p.total && p.lam > 0), top = Math.max(1, ...S.people.map(p => p.total)), tong = S.people.concat(S.other).reduce((s, p) => s + p.total, 0);
  const rows = S.people.map((p, i) => Object.assign(nguoi(X, p.uid), { hang: p.total && i < 3 ? i + 1 : 0, v: p.total ? p.total + ' tin' : p.off ? 'nghỉ' : '0 tin', c: !p.total && p.lam > 0 ? 'd' : p.off && !p.total ? 'm' : i < 3 && p.total ? 'x' : 'n', p: p.total ? p.total * 100 / top : null,
    s: Object.keys(LOAI).filter(k => p.by[k]).map(k => p.by[k] + ' ' + LOAI[k]).concat(!day && p.im ? ['im ' + p.im + '/' + p.lam + ' ngày làm'] : []).join(' · ') }));
  return the({ t: 'TƯƠNG TÁC · ' + label.toUpperCase(), big: im.length ? im.length + ' bạn im lặng' : tong + ' tin', sub: chatName + (im.length ? ' · ' + tong + ' tin' : ''), mood: im.length ? 'lo' : tong ? 'tim' : '', note: S.other.length ? 'Chưa ghép tên: ' + S.other.map(p => p.name + ' ' + p.total).join(' · ') : '', rows, trong: 'Chưa có tương tác nào.' }, X);
}
export async function tuongtac(X, args) {
  const P = period(args, X.now.date, 'homnay'); if (!P) return X.say('⚠️ VD: "tương tác hôm qua", "tương tác tuần", "tương tác tháng 1"');
  const g = /^[CR]/.test(X.chat) ? X.chats[X.chat] : null;
  if (g && !g.tt) return X.say('Nhóm này chưa bật đếm tương tác. Bật ở app › Menu › BOT › Bot LINE.');
  return X.reply([ttCard(X, await ttStats(X, g ? X.chat : null, P.from, P.to), P.label, g ? X.chatName() : 'Mọi nhóm có đếm', P.day)]);
}

export { monthEnd };
