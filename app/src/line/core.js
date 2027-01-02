// Bot LINE: phần dùng chung (khớp lệnh, tách tên, tách hạn giờ, dựng thẻ Flex, gọi API LINE).
import { addDays_, toMin_, isoDow_ } from '../gas/core.js';

export const C = { ink: '#0f2540', mut: '#8a99b0', grn: '#0f7a45', red: '#c0283a', amb: '#9a6200', line: '#e3e9f3', navy: '#0B1B3F' };
const MENTION_MAX = 20;
export const pad = n => String(n).padStart(2, '0');
export const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
export const short = (t, n) => { const s = String(t).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/* ---------- chữ ---------- */
export const fold = c => String(c).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
export const norm = s => fold(s == null ? '' : s).replace(/\s+/g, ' ').trim();
/** Danh sách lệnh sạch; ô GAS cũ có "#trecv #tredeadline" dính nhau thì tách ra */
export const splitKeys = a => [].concat(a || []).flatMap(k => String(k).split(/[\s,;]+(?=[#＃])/)).map(k => k.trim().replace(/^＃/, '#')).filter(k => /^#\S/.test(k));

/* ---------- tên nhân viên ---------- */
const XUNG = /^(?:(?:bạn|ban|em|anh|chị|chi)\s+|@\s*)/i;
/** So tên có dấu, không phân biệt chỗ đặt dấu thanh (Thúy = Thuý, Hòa = Hoà) */
const toneKey = w => String(w).normalize('NFD').toLowerCase().split(/\s+/).map(x => x.replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '') + (x.match(/[\u0300\u0301\u0303\u0309\u0323]/g) || []).join('')).join(' ');
const hasMark = w => /[\u0300-\u036f]|đ/i.test(String(w).normalize('NFD'));
const baseOf = n => String(n).replace(/\s*\(.*\)\s*$/, '').trim();
/** Mỗi NV có 3 cách gọi: đủ tên "Huy (118)", bỏ ngoặc "Huy 118", chỉ tên "Huy" */
const aliases = n => [...new Set([n, String(n).replace(/[().]/g, ' ').replace(/\s+/g, ' ').trim(), baseOf(n)])];
/** "Vũ xả rác" → {staff:'Vũ', content:'xả rác'} · lỗi → {err}. Tên mơ hồ (Hoa / Hoà, Huy có 2 người) thì hỏi lại, không đoán. */
export function parseStaff(args, tagged, staff) {
  args = String(args || '').trim();
  if (tagged && tagged.length) {
    const u = [...new Set(tagged)];
    if (u.length > 1) return { err: 'Mỗi lệnh chỉ 1 người.' };
    return { staff: u[0], content: args };
  }
  const tryWith = s => {
    s = s.trim(); if (!s) return null;
    const words = s.split(/\s+/), hits = [];
    staff.forEach(n => aliases(n).forEach(a => {
      const nw = a.split(/\s+/).length, typed = words.slice(0, nw).join(' ').replace(/[,:]+$/, '');
      if (norm(typed) === norm(a)) hits.push({ n, a, nw, typed, len: norm(a).length });
    }));
    if (!hits.length) return null;
    const max = Math.max(...hits.map(h => h.len));
    let best = hits.filter((h, i, l) => h.len === max && l.findIndex(x => x.n === h.n && x.len === max) === i);
    if (best.length > 1) {
      const ex = hasMark(best[0].typed) ? best.filter(h => toneKey(h.a) === toneKey(h.typed)) : [];
      if (ex.length !== 1) return { err: 'Có ' + best.length + ' người trùng tên: ' + best.map(h => h.n).join(', ') + '. Gõ đủ tên có dấu hoặc tag.' };
      best = ex;
    } else if (hasMark(best[0].typed) && toneKey(best[0].a) !== toneKey(best[0].typed)) return null;   // có dấu mà khác dấu: không phải người này
    const nw = best[0].nw, last = words.slice(0, nw).join(' ');
    return { staff: best[0].n, content: (/,$/.test(last) ? ', ' : '') + words.slice(nw).join(' ').replace(/^[:\-–]\s*/, '').trim() };
  };
  return tryWith(args.replace(XUNG, '')) || tryWith(args) || { err: 'Không thấy tên nhân viên.' };
}
/** Nhiều người: "Vinh, Nhi dán keo" hoặc tag nhiều người → {staff:[…], content} */
export function parseMany(args, tagged, staff) {
  if (tagged && tagged.length) {   // tên đã tag đứng đầu câu thì bỏ, khỏi lặp trong nội dung
    let c = String(args || '').normalize('NFC').trim().replace(/^[,\s]+/, ''); const T = [...new Set(tagged)];
    for (let i = 0; i < T.length; i++) { const n = T.find(x => c.startsWith(x) && /^[,\s:]+\S/.test(c.slice(x.length))); if (!n) break; c = c.slice(n.length).replace(/^[,\s:]+/, ''); }
    return { staff: T, content: c };
  }
  const out = []; let rest = String(args || '').trim(), err = '';
  for (let i = 0; i < 20; i++) {
    const p = parseStaff(rest, null, staff);
    if (p.err) { if (!out.length) err = p.err; break; }
    if (out.indexOf(p.staff) < 0) out.push(p.staff);
    const m = /^(,|\+|&|và\s|va\s)\s*/i.exec(p.content);
    rest = p.content;
    if (!m) break;
    const nx = rest.slice(m[0].length);
    const e2 = parseStaff(nx, null, staff).err; if (e2) { if (/trùng tên/.test(e2)) return { err: e2 }; rest = nx; break; }
    rest = nx;
  }
  return out.length ? { staff: out, content: rest.replace(/^[,\s]+/, '') } : { err };
}

/* ---------- ngày giờ ---------- */
const THU = { 'hai': 1, '2': 1, 'ba': 2, '3': 2, 'tu': 3, '4': 3, 'nam': 4, '5': 4, 'sau': 5, '6': 5, 'bay': 6, '7': 6 };
/** Ngày trong câu: hôm nay / mai / mốt / thứ 5 / chủ nhật / 25/12 → {date, s, e} hoặc null (fwd: ngày chưa tới) */
export function findDay(text, today, fwd) {
  const t = fold(text);
  let m;
  const put = (date, x) => ({ date, s: x.index, e: x.index + x[0].length });
  if ((m = /\b(hom nay|toi nay|chieu nay|sang nay|trua nay)\b/.exec(t))) return put(today, m);
  if ((m = /\b(ngay mot|mot)\b(?=\s*$|\s+(luc|truoc|sang|chieu|toi)\b)/.exec(t)) && fwd) return put(addDays_(today, 2), m);
  if ((m = /\b(ngay mai|sang mai|chieu mai|toi mai|mai)\b/.exec(t))) return put(addDays_(today, 1), m);
  if ((m = /\bhom qua\b/.exec(t))) return put(addDays_(today, -1), m);
  if ((m = /\b(?:ngay\s+)?(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\b/.exec(t)) && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) {
    let y = m[3] ? +m[3] : +today.slice(0, 4); if (y < 100) y += 2000;
    let d = y + '-' + pad(m[2]) + '-' + pad(m[1]);
    if (!m[3]) { if (fwd && d < today) d = (y + 1) + d.slice(4); else if (!fwd && d > addDays_(today, 60)) d = (y - 1) + d.slice(4); }
    return put(d, m);
  }
  if ((m = /\b(chu nhat|cn)\b/.exec(t)) || (m = /\bthu\s*(hai|ba|tu|nam|sau|bay|[2-7])\b/.exec(t))) {
    const w = /^(chu|cn)/.test(m[0]) ? 7 : THU[m[1]];
    let k = w - isoDow_(today); if (k < 0) k += 7;
    return put(addDays_(today, k), m);
  }
  return null;
}
/** Hạn trong câu: "… trước 18h", "hạn 17:00 ngày mai", "trước 25/12" → {due:'YYYY-MM-DD HH:MM', rest}; không có → null */
export function parseDue(text, now, defHm) {
  const t = fold(text), m = /\b(truoc|han chot|han|den|toi|luc)\s*:?\s*(\d{1,2})\s*(?:h|g|gio|:)\s*(\d{2})?(?![\d\/])/.exec(t);
  let hm = '', s = -1, e = -1;
  if (m && +m[2] <= 23 && +(m[3] || 0) <= 59) { hm = pad(m[2]) + ':' + pad(m[3] || 0); s = m.index; e = m.index + m[0].length; if (/rưỡi/i.test(text.slice(e, e + 6)) && !m[3]) { hm = pad(m[2]) + ':30'; e += /^\s/.test(text.slice(e)) ? 5 : 4; } }
  let date = '', D = null;
  if (hm) {
    const after = findDay(text.slice(e, e + 24), now.date, true);
    if (after && /^[\s,]*(ngay\s*)?$/.test(fold(text.slice(e, e + after.s)))) { date = after.date; e += after.e; }
    else { D = findDay(text.slice(0, s), now.date, true); if (D) { date = D.date; text = text.slice(0, D.s) + ' '.repeat(D.e - D.s) + text.slice(D.e); } }
  } else {
    const k = /\b(truoc|han chot|han|den)\b\s*:?\s*/.exec(t);
    if (k) { D = findDay(text.slice(k.index + k[0].length, k.index + k[0].length + 20), now.date, true); if (D && D.s === 0) { date = D.date; s = k.index; e = k.index + k[0].length + D.e; } }
    if (!date) return null;
  }
  hm = hm || defHm;
  if (!date) date = now.min >= toMin_(hm) ? addDays_(now.date, 1) : now.date;
  const rest = (text.slice(0, s) + ' ' + text.slice(e)).replace(/\s+/g, ' ').replace(/[\s,.\-–]+$/, '').trim();
  return { due: date + ' ' + hm, rest };
}
/** "18:00 hôm nay" · "18:00 mai" · "18:00 25/12" */
export function dueTxt(due, today) {
  const d = due.slice(0, 10), h = due.slice(11);
  return h + ' ' + (d === today ? 'hôm nay' : d === addDays_(today, 1) ? 'ngày mai' : dm(d));
}
export const monthEnd = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).toISOString().slice(0, 10);
export const mondayOf = d => addDays_(d, 1 - isoDow_(d));
export function ymOf(a, today) {
  const m = /(\d{1,2})(?:\D+(\d{4}))?/.exec(a || ''); let ym = today.slice(0, 7);
  if (/thang truoc/.test(norm(a))) return addDays_(ym + '-01', -1).slice(0, 7);
  if (m && +m[1] >= 1 && +m[1] <= 12) { const y = m[2] ? +m[2] : +today.slice(0, 4); ym = y + '-' + pad(m[1]); if (!m[2] && ym > today.slice(0, 7)) ym = (y - 1) + ym.slice(4); }
  return ym;
}
/** Kỳ xem: hôm nay · homqua · tuan · tuan truoc · thang [11] · 3/12 → {from,to,label} */
export function period(a, today, def) {
  const s = norm(a) || def || 'homnay';
  if (/^(hom ?nay|hn|nay)$/.test(s)) return { from: today, to: today, label: 'Hôm nay ' + dm(today), day: 1 };
  if (/^(hom ?qua|hq|qua)$/.test(s)) { const d = addDays_(today, -1); return { from: d, to: d, label: 'Hôm qua ' + dm(d), day: 1 }; }
  if (/^tuan/.test(s)) { let f = mondayOf(today); if (/truoc/.test(s)) f = addDays_(f, -7); const t = addDays_(f, 6); return { from: f, to: t, label: (/truoc/.test(s) ? 'Tuần trước ' : 'Tuần này ') + dm(f) + '–' + dm(t) }; }
  if (/^thang/.test(s)) { const ym = ymOf(s, today); return { from: ym + '-01', to: monthEnd(ym), label: 'Tháng ' + +ym.slice(5) + '/' + ym.slice(0, 4) }; }
  const d = /^\d{1,2}[\/\-.]\d{1,2}/.test(s) && findDay(s, today);
  if (d) return { from: d.date, to: d.date, label: 'Ngày ' + dm(d.date), day: 1 };
  return null;
}

/* ---------- tin chữ có tag @ ---------- */
export const NMARK = '\u0001';
export const nm = n => '\u0001' + n + '\u0002';
const plainT = (s, at) => String(s).replace(/\u0001([^\u0001\u0002]*)\u0002/g, (m, n) => (at ? '@' : '') + n);
const FALLBACK = new WeakMap();
/** Bản chữ gửi thay khi LINE từ chối tin này */
export const setFB = (msg, plain) => { FALLBACK.set(msg, plain); return msg; };
/** Tin đã dựng → chữ thường */
export const chuCua = m => { if (!m) return ''; if (m.type === 'text') return m.text; const f = FALLBACK.get(m); return f ? chuCua(f) : m.altText || ''; };
/** Gộp 2 tin chữ thành 1 (LINE chỉ cho 5 tin mỗi lần trả lời) */
export function gopChu(a, b) {
  const V = m => m.type === 'textV2' ? { t: m.text, s: m.substitution || {} } : { t: String(m.text).replace(/\{/g, '{{').replace(/\}/g, '}}'), s: {} }, A = V(a), B = V(b), n = Object.keys(A.s).length, s = Object.assign({}, A.s);
  if (n + Object.keys(B.s).length > MENTION_MAX || A.t.length + B.t.length > 4800) return null; const t = B.t.replace(/(?<!\{)\{m(\d+)\}(?!\})/g, (x, i) => { s['m' + (n + +i)] = B.s['m' + i]; return '{m' + (n + +i) + '}'; }), chu = { type: 'text', text: (chuCua(a) + '\n\n' + chuCua(b)).slice(0, 4900) };
  return Object.keys(s).length ? setFB({ type: 'textV2', text: A.t + '\n\n' + t, substitution: s }, chu) : { type: 'text', text: (a.text + '\n\n' + b.text).slice(0, 4900) };
}
/** Chữ có dấu nm(tên) → tag thật nếu tên đã ghép tài khoản LINE (map tên/uid → uid) */
export function textMsg(text, map, mem) {
  const goc = text = String(text || '');
  const subs = {}, esc = s => s.replace(/\{/g, '{{').replace(/\}/g, '}}');
  let n = 0, out = '';
  text.split(/(\u0001[^\u0001\u0002]*\u0002)/).forEach(p => {
    if (p.charAt(0) !== '\u0001') { out += esc(p); return; }
    const name = p.slice(1, -1), uid = (map || {})[name];
    if (uid && n < MENTION_MAX) { const k = 'm' + n++; subs[k] = { type: 'mention', mentionee: { type: 'user', userId: uid } }; out += '{' + k + '}'; } else out += esc(name);
  });
  const plain = { type: 'text', text: plainT(text).slice(0, 4900) || ' ' };
  if (!n || out.length > 4900) return plain;
  const msg = { type: 'textV2', text: out, substitution: subs };
  FALLBACK.set(msg, mem ? textMsg(goc, Object.fromEntries(Object.entries(map).filter(x => mem.has(x[1])))) : plain);
  return msg;
}

/** Chỉ giữ tag của người đang ở trong nhóm (mem); người khác ghi tên thường. LINE chê tag người ngoài nhóm là mất luôn lượt trả lời, gửi lại cũng không được */
export function locTag(msg, mem, names) {
  if (!msg || msg.type !== 'textV2') return msg;
  const subs = {}; let bo = 0; const text = msg.text.replace(/\{\{|\}\}|\{(m\d+)\}/g, (g, k) => { if (!k) return g; const s = msg.substitution[k], u = s && s.mentionee && s.mentionee.userId; if (u && mem.has(u)) { subs[k] = s; return g; } bo++; return String((names || {})[u] || 'bạn').replace(/\{/g, '{{').replace(/\}/g, '}}'); });
  if (!bo) return msg;
  if (!Object.keys(subs).length) return { type: 'text', text: text.replace(/\{\{/g, '{').replace(/\}\}/g, '}') };
  const m = Object.assign({}, msg, { text, substitution: subs }); FALLBACK.set(m, FALLBACK.get(msg)); return m;
}


/* ---------- thẻ Flex: card = {title, sub, color, rows:[{cols:[{t,flex,align,c,b,size}]}|{note,c}|{sep}], foot, btns} ---------- */
export const fxText = (t, o) => Object.assign({ type: 'text', text: String(t == null || t === '' ? ' ' : t).slice(0, 2000), wrap: true, size: 'sm', color: C.ink }, o || {});
export const lr = (l, r, c, b) => ({ cols: [{ t: l, flex: 5, b }, { t: r, flex: 4, align: 'end', c, b: true }] });
function fxRow(r) {
  if (r.sep) return { type: 'separator', margin: '6px', color: C.line };
  if (r.note != null) return fxText(r.note, { size: '11px', color: r.c || C.mut, margin: '2px' });
  return { type: 'box', layout: 'horizontal', spacing: '5px', margin: '4px', contents: r.cols.map(c => fxText(c.t, { flex: c.flex || 1, align: c.align || 'start', color: c.c || C.ink, weight: c.b ? 'bold' : 'regular', size: c.size === 'xs' ? '10.5px' : '12px' })) };
}
export function bubble(card) {
  const b = {
    type: 'bubble', size: 'kilo',
    header: { type: 'box', layout: 'vertical', background: { type: 'linearGradient', angle: '135deg', startColor: '#0B1B3F', endColor: '#1F4080' }, paddingAll: '12px', paddingTop: '10px', paddingBottom: '10px', contents: [[104, '-28px', '-34px'], [38, '56px', '24px']].map(x => ({ type: 'box', layout: 'vertical', contents: [{ type: 'filler' }], position: 'absolute', width: x[0] + 'px', height: x[0] + 'px', cornerRadius: x[0] / 2 + 'px', backgroundColor: '#FFFFFF0D', offsetEnd: x[1], offsetTop: x[2] })).concat(fxText(String(card.title).replace(/^[^\p{L}\p{N}#]+/u, ''), { color: '#F0CF7A', weight: 'bold', size: '14px' }), card.sub ? fxText(card.sub, { color: '#C9D5EA', size: '11px', margin: '1px' }) : []) },
    body: { type: 'box', layout: 'vertical', paddingAll: '10px', spacing: 'none', contents: (card.rows.length ? card.rows : [{ note: 'Chưa có dữ liệu.' }]).slice(0, 90).map(fxRow) }
  };
  const f = (card.btns || []).filter(x => x.action).map(x => ({ type: 'button', style: 'primary', height: 'sm', flex: 1, color: C.navy, action: x.action }));   // chỉ còn nút Đã nắm, không có nút ra lệnh
  const foot = card.foot ? [fxText(card.foot, { size: 'xxs', color: C.mut, align: 'center' })] : [];
  if (f.length || foot.length) b.footer = { type: 'box', layout: 'vertical', spacing: '5px', paddingAll: '8px', contents: (f.length ? [{ type: 'box', layout: 'horizontal', spacing: 'sm', contents: f }] : []).concat(foot) };
  return b;
}
export const flexMsg = cards => ({ type: 'flex', altText: (cards.map(c => c.title).join(' · ') || 'Báo cáo').slice(0, 380), contents: cards.length === 1 ? bubble(cards[0]) : { type: 'carousel', contents: cards.slice(0, 12).map(bubble) } });
export const lh3 = (id, w) => 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(id) + '=w' + (w || 800);

/* ---------- API LINE ---------- */
const API = 'https://api.line.me/v2/bot/';
export async function lineApi(token, method, path, payload) {
  if (!token) return { ok: false, code: 0, msg: 'Chưa có mã LINE (Channel access token).', j: {} };
  const r = await fetch(API + path, { method, headers: Object.assign({ Authorization: 'Bearer ' + token }, payload ? { 'Content-Type': 'application/json' } : {}), body: payload ? JSON.stringify(payload) : undefined, signal: AbortSignal.timeout(12000) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, code: r.status, j, msg: r.ok ? '' : (j.message || 'LINE lỗi ' + r.status) + (j.details ? ' · ' + j.details.map(d => (d.property || '') + ': ' + d.message).join('; ') : '') };
}
/** Gửi tối đa 5 tin; LINE từ chối tin có tag (400) thì gửi lại bản không tag */
export async function sendMsgs(token, kind, base, msgs, quick) {
  msgs = msgs.filter(Boolean).slice(0, 5);
  if (!msgs.length) return { ok: true };
  const pack = (l, q) => { l = l.map(m => Object.assign({}, m)); if (q && q.length) l[l.length - 1].quickReply = { items: q }; return Object.assign({}, base, { messages: l }); };
  let r = await lineApi(token, 'POST', 'message/' + kind, pack(msgs, quick)), q = quick;
  // Bị từ chối thì chỉ thay đúng tin LINE chê (đọc trong lỗi); không rõ tin nào thì thay hết
  for (let i = 0; i < 3 && !r.ok && r.code === 400 && (q || msgs.some(m => FALLBACK.has(m))) && !/reply token/i.test(r.msg); i++) {
    const hong = new Set([...String(r.msg).matchAll(/messages\[(\d+)\]/g)].map(x => +x[1])), co = [...hong].some(k => msgs[k] && FALLBACK.has(msgs[k]));
    console.warn('LINE ' + kind + ' thử lại: ' + r.msg.slice(0, 300)); msgs = msgs.map((m, k) => (!co || hong.has(k)) && FALLBACK.get(m) || m); if (!co) q = null;
    r = await lineApi(token, 'POST', 'message/' + kind, pack(msgs, q));
  }
  if (!r.ok) console.error('LINE ' + kind + ': ' + r.code + ' ' + r.msg);
  return r;
}
/** Tải ảnh khách gửi trong LINE */
export async function lineContent(token, mid) {
  const r = await fetch('https://api-data.line.me/v2/bot/message/' + encodeURIComponent(mid) + '/content', { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('LINE không trả ảnh (' + r.status + ')');
  return { mime: (r.headers.get('Content-Type') || 'image/jpeg').split(';')[0], bytes: new Uint8Array(await r.arrayBuffer()) };
}
