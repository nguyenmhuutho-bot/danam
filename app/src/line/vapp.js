// Bot LINE · việc trong app làm được từ LINE (4.89.0): đổi người trực MXH, giao đơn công nợ, chuyển nhóm kiểm kê, cho OFF, hẹn giờ nhắn, "trễ thì ghi lỗi", "xong báo lại anh".
// Nhóm thử (X.test): kiểm như thật (ngày, tên, đơn có đúng không) nhưng không ghi vào app. Mỗi việc nhớ lại cách gỡ trong X.vua để "huỷ" trả về như cũ.
import { nm, dm, dueTxt, short, mondayOf, fold, norm, findDay } from './core.js';
import { timTen } from './tn.js';
import { XEM, thuNgay } from './xem.js';
import * as GT from './gt.js';
import * as VP from './vp.js';
import { rosterDay } from '../roster.js';
import { addDays_ } from '../gas/core.js';

const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [], VT = X => ({ who: X.quyen }), tay = X => X.now.date + ' ' + X.now.hm;
export const VIEC = ['truc', 'giaono', 'ckk', 'off', 'hen', 'phat'];

/** Đổi Linh trực MXH mai thay Vũ */
async function truc(X, o) {
  const d = o.d || X.now.date, w = mondayOf(d), n = o.ten[0]; if (d < X.now.date) return X.say('Ngày ' + dm(d) + ' đã qua, không đổi người trực được.');
  const P = await X.goi('GET /api/pc', Object.assign({ q: { week: w } }, VT(X))), D = (P.days || []).find(x => x.iso === d), cu = (D && D.mxh && D.mxh.n) || '', ok = ((D && D.options) || []).map(x => x.n);
  if (cu === n) return X.say(n + ' đang trực MXH ' + thuNgay(d) + ' rồi.');
  if (ok.indexOf(n) < 0) return X.say(ok.length ? n + ' không làm đúp ngày ' + dm(d) + ' nên không trực MXH được. Người trực được: ' + ok.join(', ') + '.' : 'Ngày ' + dm(d) + ' chưa có lịch hoặc không ai làm đúp nên chưa đổi được.');
  if (!X.test) await X.goi('POST /api/pc/pick', Object.assign({ body: { week: w, iso: d, n } }, VT(X)));
  X.vua = { truc: { w, d, cu, n } }; await X.nho({ k: 'xem', cd: 'phancong', ng: [n], nd: 'trực MXH' }); return X.tag('Đã đổi người trực BCNB - MXH ' + thuNgay(d) + ': ' + nm(n) + (cu ? ' thay ' + nm(cu) : '') + '.');
}
/** Đơn công nợ 688575 giao Huy theo */
async function giaono(X, o) {
  const n = o.ten[0], L = (await X.goi('GET /api/cn', VT(X))).ds || [], S = [], ko = []; o.ma.forEach(m => { const h = L.filter(x => String(x.mdh).endsWith(m)); if (h.length === 1) S.push(h[0]); else ko.push('…' + m + (h.length ? ' trùng ' + h.length + ' đơn' : ' không có trong sổ công nợ')); });
  const co = S.filter(x => x.nv === n), G = S.filter(x => x.nv !== n); if (!S.length) return X.say('Chưa giao được đơn: ' + ko.join('; ') + '.' + (L.length ? ' Đơn đang theo dõi: ' + L.slice(0, 6).map(x => '…' + String(x.mdh).slice(-6)).join(', ') + '.' : ''));
  if (!G.length) return X.say('Đơn này đang của ' + n + ' rồi.');
  if (!X.test) for (const x of G) await X.goi('POST /api/cn/act', Object.assign({ body: { id: x.mdh, a: 'gan', den: n } }, VT(X)));
  X.vua = { no: G.map(x => [x.mdh, x.nv || '']), ten: [n] }; await X.nho({ k: 'xem', cd: 'congno', ng: [n], nd: 'thu công nợ' });
  return X.tag('Đã giao đơn công nợ ' + G.map(x => '…' + String(x.mdh).slice(-6) + ' (' + (+x.no || 0).toLocaleString('de-DE') + 'đ' + (x.nv ? ', trước đó ' + x.nv : '') + ')').join(', ') + ' cho ' + nm(n) + ' theo.' + (ko.length || co.length ? '\nBỏ qua: ' + ko.concat(co.map(x => '…' + String(x.mdh).slice(-6) + ' đã là của ' + n)).join('; ') + '.' : ''));
}
/** Chuyển nhóm kiểm kê của Vũ cho Linh */
async function ckk(X, o) {
  const tu = o.tu, den = o.ten.filter(n => n !== tu); if (!den.length) return X.say('Chuyển nhóm kiểm kê của ' + tu + ' cho bạn nào?');
  const K = (await all(X.env, 'SELECT k.id, COUNT(*) n FROM kk_ky k JOIN kk_chia c ON c.ky=k.id WHERE k.dong=0 AND c.nv=? AND c.xong=0 GROUP BY k.id ORDER BY k.han LIMIT 1', tu))[0]; if (!K) return X.say(tu + ' không còn nhóm kiểm kê nào chưa xong.');
  if (!X.test) await X.goi('POST /api/kk/chuyen', Object.assign({ body: { ky: K.id, tu, den } }, VT(X)));
  X.vua = { bao: 'Nhóm kiểm kê đã chuyển, muốn trả lại thì nói "chuyển nhóm kiểm kê của ' + den[0] + ' cho ' + tu + '"' }; await X.nho({ k: 'xem', cd: 'kiemke', ng: den, nd: 'kiểm kê' });
  return X.tag('Đã chuyển ' + K.n + ' nhóm kiểm kê chưa xong của ' + nm(tu) + ' cho ' + den.map(nm).join(', ') + '.');
}
/** Cho Linh OFF thứ 7 tuần sau · bỏ OFF của Linh tuần sau */
async function off(X, o) {
  const n = o.ten[0], d = o.d; if (!d) return X.say('Cho ' + n + ' nghỉ ngày nào?'); if (d < X.now.date) return X.say('Ngày ' + dm(d) + ' đã qua.');
  const w = mondayOf(d), cu = ((await all(X.env, 'SELECT day FROM llv_busy WHERE week=? AND name=?', w, n))[0] || {}).day || ''; if (o.bo && !cu) return X.say(n + ' không có đăng ký OFF tuần ' + dm(w) + '.'); if (!o.bo && cu === d) return X.say(n + ' đã được OFF ' + thuNgay(d) + ' rồi.');
  const pg = (await X.H.kvGet(X.env, 'pg_cfg')) || {}; if (pg[n]) return X.say(n + ' là PG, lịch PG xếp trong app ở mục Lịch làm việc.');
  if (!X.test) await X.goi('POST /api/lich/busy', Object.assign({ body: o.bo ? { week: w, name: n, clear: 1 } : { week: w, name: n, day: d } }, VT(X)));
  X.vua = { off: { w, n, cu } }; await X.nho({ k: 'xem', cd: 'lich', ng: [n], nd: 'lịch nghỉ' });
  if (o.bo) return X.tag('Đã bỏ OFF ' + thuNgay(cu) + ' của ' + nm(n) + '.'); const r = (await rosterDay(X.env, d))[n];
  return X.tag('Đã ghi OFF ' + thuNgay(d) + ' cho ' + nm(n) + (cu ? ', thay ngày ' + dm(cu) : '') + '.' + (r && r.c === 'W' ? '\nLịch ngày này đã xếp cho bạn đi làm, cần sửa cả trên trang phân ca MWG.' : ''));
}
/** 8h tối nhắn ca tối tắt đèn bảng hiệu · sáng mai nhắc Hiền gọi khách bảo hành (gửi qua thông báo app đúng giờ) */
async function hen(X, o) {
  const nd = String(o.nd || '').trim(), nhom = !Array.isArray(o.to), at = Date.parse(o.luc.replace(' ', 'T') + ':00+07:00'), khi = dueTxt(o.luc, X.now.date), T = X.lam.TEN_CA; if (!nd) return X.say('Hẹn nhắn nội dung gì?');
  if (at < Date.now() + 90000 && !X.test || o.luc <= tay(X)) return X.lam.lam(X, { k: 'gui', to: o.to, nd }, '');
  let id = 0; if (!X.test) { await X.goi('POST /api/nsend', Object.assign({ body: { title: 'Quản lý nhắc', body: nd, to: o.to, at } }, VT(X))); id = ((await all(X.env, 'SELECT MAX(id) id FROM sched WHERE at=?', at))[0] || {}).id || 0; }
  X.vua = { hen: id || -1 }; const ros = nhom ? {} : await rosterDay(X.env, o.luc.slice(0, 10)), nghi = nhom ? [] : o.to.filter(n => ros[n] && ros[n].c === 'OFF'); await X.nho({ k: 'gui', cd: '', ng: nhom ? [] : o.to, nd });
  return X.tag('Đã hẹn ' + khi + ' nhắc ' + (nhom ? T[o.to] : o.to.map(nm).join(', ')) + ' qua app: ' + nd + (/[.!?]$/.test(nd) ? '' : '.') + (nghi.length ? '\nHôm đó ' + nghi.join(', ') + ' nghỉ.' : ''));
}
/** "trễ deadline ghi lỗi nhé": gắn vào yêu cầu giải trình / việc giao gần nhất */
async function phat(X) {
  const V = await X.tamGet('vua:' + X.chat + ':' + X.uid), L = V ? V.ds || [V] : []; let gt = L.map(v => v.gt).filter(Boolean), vi = L.flatMap(v => v.viec || []);
  if (!gt.length && !vi.length) { const M = (await GT.mo(X)).filter(g => g.n.some(x => x.st === 0)); if (M.length) gt = [M[M.length - 1].id]; }
  const G = gt.length ? await all(X.env, 'SELECT id,nd,due FROM line_gt WHERE st=0 AND id IN (' + gt.map(() => '?').join(',') + ')', ...gt) : [], W = vi.length ? await all(X.env, 'SELECT id,staff,text nd,due FROM line_viec WHERE done=0 AND id IN (' + vi.map(() => '?').join(',') + ')', ...vi) : [];
  if (!G.length && !W.length) return X.say('Không có yêu cầu giải trình hay việc giao nào đang mở để theo dõi trễ.');
  if (G.length && G.every(g => g.due && g.due <= tay(X)) && !W.length) return X.lam.lam(X, { k: 'gt', act: 'ghi' }, '');
  const han = hanMac(X); await X.env.DB.batch(G.map(g => X.env.DB.prepare("UPDATE line_gt SET phat=1, due=CASE WHEN due='' THEN ? ELSE due END WHERE id=?").bind(han, g.id)).concat(W.map(v => X.env.DB.prepare('UPDATE line_viec SET phat=1 WHERE id=?').bind(v.id))));
  X.vua = { thoi: [G.map(g => g.id), W.map(v => v.id)] }; const x = G[0] || W[0];
  return X.say('Đã đặt: ai trễ hạn ' + dueTxt(x.due || han, X.now.date) + ' thì ghi lỗi (' + short(x.nd, 80) + ').' + (x.due ? '' : ' Câu trước chưa có hạn nên lấy ' + han.slice(11) + '.'));
}
export const lamViec = (X, o) => ({ truc, giaono, ckk, off, hen, phat })[o.k](X, o);
/** Không nói hạn thì lấy 22:00 (sau 21:30 thì 22:00 hôm sau) */
export const hanMac = X => (X.now.min >= 1290 ? addDays_(X.now.date, 1) : X.now.date) + ' 22:00';

/** Trả lại như trước khi làm. v = phần nhớ của 1 việc → câu báo, hoặc '' nếu không phải việc ở đây */
export async function go(X, v) {
  const L = [], g = (k, b) => X.test ? null : X.goi(k, Object.assign({ body: b }, VT(X)));
  if (v.truc) { if (v.truc.cu) { await g('POST /api/pc/pick', { week: v.truc.w, iso: v.truc.d, n: v.truc.cu }); L.push('Đã trả người trực MXH ' + dm(v.truc.d) + ' về ' + v.truc.cu); } else L.push('Ngày ' + dm(v.truc.d) + ' trước đó chưa có người trực MXH nên không trả lại được'); }
  if (v.no) { const co = v.no.filter(x => x[1]); for (const x of co) await g('POST /api/cn/act', { id: x[0], a: 'gan', den: x[1] }); L.push(co.length ? 'Đã trả đơn công nợ về ' + [...new Set(co.map(x => x[1]))].join(', ') : 'Đơn này trước đó chưa giao cho ai nên giữ nguyên'); }
  if (v.off) { await g('POST /api/lich/busy', v.off.cu ? { week: v.off.w, name: v.off.n, day: v.off.cu } : { week: v.off.w, name: v.off.n, clear: 1 }); L.push(v.off.cu ? 'Đã trả OFF của ' + v.off.n + ' về ' + dm(v.off.cu) : 'Đã bỏ OFF vừa ghi của ' + v.off.n); }
  if (v.hen) { if (v.hen > 0) await X.env.DB.prepare('DELETE FROM sched WHERE id=?').bind(v.hen).run(); L.push('Đã bỏ tin hẹn giờ'); }
  if (v.thoi) { const D = X.env.DB; await D.batch(v.thoi[0].map(i => D.prepare('UPDATE line_gt SET phat=0 WHERE id=? AND phat=1').bind(i)).concat(v.thoi[1].map(i => D.prepare('UPDATE line_viec SET phat=0 WHERE id=? AND phat=1').bind(i)))); L.push('Đã bỏ phần trễ thì ghi lỗi, yêu cầu vẫn còn'); }
  if (v.theo) { const T = (await X.H.kvGet(X.env, 'line_theo')) || []; await X.H.kvSet(X.env, 'line_theo', T.filter(x => x.id !== v.theo)); }
  if (v.bao) L.push(v.bao);
  return L.join('. ');
}

/* ================== HIỂU CÂU (không cần AI) ================== */
const SAU = '(?:\\s+(?:luon|nhe|nha|em|bot|giup|anh|chi|cho|a|do|di|voi|het|so|vao|nua|lai|biet|minh))*[\\s.!)]*$';
const PHAT = new RegExp('(?:^|[\\s,.;:–-]+)(?:(?:va|neu|ai|ban nao|dua nao|roi|con|ma|den|toi)\\s+)*(?:(?:khong|ko|k|chua) (?:tra loi|phan hoi|giai trinh|lam|xong|nop)(?: (?:xong|kip|dung han|roi))?|tre|qua han|het han|qua gio|sau do)(?:\\s+(?:han|deadline|gio|thi|la|ma|tra loi|phan hoi|giai trinh|nop|xong|lam|do))*\\s*,?\\s*(?:(?:em|bot|cu|tu|thi)\\s+)*(?:ghi|tinh|phat|danh) (?:loi|vi pham)' + SAU);
const BAO = new RegExp('[\\s,.;:–-]+(?:(?:roi|xong|khi nao|nao|het|thi|va|co gi)\\s+)+(?:(?:em|bot|nho)\\s+)*(?:bao|noi|nhan)(?: lai)?(?: cho)?(?: (?:anh|chi|minh))' + SAU);
/** Tách phần đuôi "trễ thì ghi lỗi", "xong báo lại anh" → {t: phần đầu, phat, bao} */
export function tachDuoi(raw) {
  let t = String(raw || '').normalize('NFC'), phat = 0, bao = 0; if (/[:\n]/.test(t) || /^(em |bot |giup |anh |nho |hay )*(tao |dang |lam |gui |up )?(giup (anh |em )?)?(1 |mot |cai )*(thong bao|trien khai)\b/.test(fold(t))) return { t, phat, bao };   // nội dung thông báo thì giữ nguyên
  for (let i = 0; i < 2; i++) { const f = fold(t); let m = !phat && PHAT.exec(f); if (m && !/\bdi$/.test(f.slice(0, m.index).trim()) && !(m.index === 0 && /^\s*(ai|ban nao|dua nao)\b/.test(m[0]))) { phat = 1; t = t.slice(0, m.index); continue; } m = !bao && BAO.exec(f); if (m && m.index > 0) { bao = 1; t = t.slice(0, m.index); } }
  return { t: t.replace(/[\s,;:–-]+$/, ''), phat, bao };
}
/** Các việc mới nhận bằng từ khoá. E = {staff, tagged, now} */
export function hieuViec(t, E) {
  if (!E.now) return null; const s = norm(t).replace(/[?!.,;:]+/g, ' ').replace(/\s+/g, ' ').trim(), N = timTen(t, E.tagged, E.staff), fd = findDay(t, E.now.date, true); if (!N.ten.length || N.err || /\b(ai|bao nhieu|may|chua|khong|ko)\b/.test(s)) return null;
  if ((/\b(mxh|bcnb)\b/.test(s) || /\b(doi|thay) (ca |nguoi )?truc\b|\btruc (thay|the)\b/.test(s) && !/8 ?nttt|hinh anh/.test(s)) && /\b(doi|thay|the|cho|de|xep|chuyen)\b/.test(s) && !/\b(phan hoi|giai trinh|nhac|loi)\b/.test(s)) {
    let n = N.ten; if (/\bthay\b/.test(s) && n.length === 2) { const i = fold(t).search(/\bthay\b/), A = timTen(t.slice(0, i), [], E.staff).ten; if (!E.tagged || !E.tagged.length) n = A.length === 1 ? A : /\bthay (cho )?.*\b(bang|la)\b/.test(s) ? [N.ten[1]] : A.length ? [A[0]] : [N.ten[1]]; } else if (n.length === 2 && /\b(tu|cua)\b.*\b(sang|cho|qua)\b|\bdoi\b.*\b(sang|cho|qua|thanh)\b/.test(s)) n = [n[1]];
    return { k: 'truc', ten: n.slice(0, 1), d: fd ? fd.date : E.now.date };
  }
  const ma = (t.replace(/[.\s](?=\d{3}\b)/g, m => m).match(/\d{5,}/g) || []); if (/\b(cong no|don no)\b/.test(s) && ma.length && N.ten.length === 1 && /\b(giao|chuyen|gan|de|cho)\b/.test(s)) return { k: 'giaono', ma, ten: N.ten };
  if (/kiem ke/.test(s) && /^(em |giup |anh )*(chuyen|doi|dua|giao)\b/.test(s) && N.ten.length >= 2 && !(E.tagged && E.tagged.length)) return { k: 'ckk', tu: N.ten[0], ten: N.ten.slice(1) };
  if (N.ten.length === 1 && fd && /^(em |giup |anh )*(cho|xep|ghi|dang ky)\b.*\b(nghi|off)\b/.test(s) && !/\b(duyet|xin|loi|phep nam)\b/.test(s)) { let d = fd.date; if (/tuan (sau|toi)/.test(s) && mondayOf(d) === mondayOf(E.now.date)) d = addDays_(d, 7); return { k: 'off', ten: N.ten, d }; }
  if (N.ten.length === 1 && /^(em |giup |anh )*(bo|go|huy) (ngay |dang ky )?(off|nghi)\b/.test(s)) return { k: 'off', bo: 1, ten: N.ten, d: fd ? fd.date : /tuan (sau|toi)/.test(s) ? addDays_(E.now.date, 7) : E.now.date };
  return null;
}

/* ================== CHẠY TỚI HẠN (cron 5 phút, chỉ báo trong app, không nhắn nhóm) ================== */
/** mk({chat, uid}) → ngữ cảnh của người đã ra lệnh; bao(X, tiêu đề, nội dung) = báo riêng người đó trong app */
export async function cronPhat(env, t, mk, bao) {
  const st = t.date + ' ' + t.hm, MOI = 3, han = d => d.slice(11) + ' ' + dm(d.slice(0, 10)); if (t.min < 420 || t.min > 1410) return;
  const G = await all(env, 'SELECT * FROM line_gt WHERE phat=1 AND due<? LIMIT 1', st), lay = () => all(env, 'SELECT * FROM line_viec WHERE phat=1 AND due<? LIMIT ' + MOI, st); let W = await lay(); if (W.length) { await VP.syncApp(env); W = await lay(); }   // bạn nào bấm Hoàn tất trong app rồi thì thôi
  const ghi = async (X, ten, nd) => { const loai = X.types.find(y => y.id === 'loi') || X.types[0]; if (!loai || !ten.length) return []; X.tagged = ten; X.gom = []; X.vua = null; X.may = 1; await VP.record(X, loai, nd); await X.tamDel('anh:' + X.uid); return (X.vua && X.vua.vp) || []; };
  // mỗi lượt cron ghi tối đa 3 bạn (1 yêu cầu giải trình, hoặc các việc giao), còn lại lượt sau, để không vượt 50 truy vấn D1. Đánh dấu trước khi ghi để không bao giờ ghi 2 lần
  for (const g of G) {
    const N = g.st ? [] : (await all(env, 'SELECT staff FROM line_gtn WHERE gt=? AND st=0', g.id)).map(x => x.staff); if (!N.length) { await env.DB.prepare('UPDATE line_gt SET phat=2 WHERE id=?').bind(g.id).run(); continue; }
    const X = await mk(g), co = N.filter(n => X.map[n]), khong = N.filter(n => !X.map[n]), nay = co.slice(0, MOI), xong = co.length <= MOI; if (nay.length) await GT.daGhi(X, nay.map(n => ({ gt: g.id, staff: n }))); if (xong) await env.DB.prepare('UPDATE line_gt SET phat=2 WHERE id=?').bind(g.id).run();
    const M = await ghi(X, nay, 'Không giải trình trước ' + han(g.due) + ': ' + short(g.nd, 160)), du = xong && khong.length ? '\nChưa ghép LINE nên không ghi: ' + khong.join(', ') + '.' : ''; if (M.length || du) await bao(X, M.length ? 'Đã ghi lỗi ' + nay.length + ' bạn trễ giải trình' : 'Trễ giải trình', (nay.length ? nay.join(', ') + '\n' : '') + short(g.nd, 160) + '\nHạn ' + dueTxt(g.due, t.date) + '.' + (M.length ? ' Gỡ thì tag bot ghi: xoá lỗi ' + M[0] + '.' : '') + du);
  }
  if (G.length) return;
  if (W.length) await env.DB.prepare('UPDATE line_viec SET phat=2 WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(W.map(v => v.id))).run();
  const nhom = {}; W.filter(v => !v.done).forEach(v => { const k = v.byid + v.chat + v.text + v.due; (nhom[k] = nhom[k] || []).push(v); });
  for (const L of Object.values(nhom)) { const v = L[0], X = await mk(v), ten = L.map(x => x.staff), M = await ghi(X, ten, 'Trễ việc được giao, hạn ' + han(v.due) + ': ' + short(v.text, 160)); if (M.length) await bao(X, 'Đã ghi lỗi ' + ten.length + ' bạn trễ việc', ten.join(', ') + '\n' + short(v.text, 160) + '\nHạn ' + dueTxt(v.due, t.date) + '. Gỡ thì tag bot ghi: xoá lỗi ' + M[0] + '.'); }
}
/** "nhắc …, xong báo lại anh": nhớ các bạn đang vướng, 15 phút xem lại 1 lần; đủ hết hoặc tới 22:00 thì báo người đã dặn */
export async function theoMoi(X, cd, ten, nd) { const T = ((await X.H.kvGet(X.env, 'line_theo')) || []).slice(-9), id = Date.now(); T.push({ id, cd, ten, nd, chat: X.chat, byid: X.uid, at: id }); await X.H.kvSet(X.env, 'line_theo', T); return id; }
export async function cronTheo(env, H, t, mk, bao) {
  if (t.min % 15 >= 5 || t.min < 420) return; const T = (await H.kvGet(env, 'line_theo')) || []; if (!T.length) return; const con = [];
  for (const x of T.slice(0, 3)) {
    const X = await mk(x), so = String(x.cd).split(':'), K = so[0] === 'gt' ? { ai: (await all(env, 'SELECT n.staff FROM line_gtn n JOIN line_gt g ON g.id=n.gt WHERE n.gt=? AND n.st=0 AND g.st=0', +so[1])).map(r => r.staff) } : so[0] === 'viec' ? (await VP.syncApp(env), { ai: (await all(env, 'SELECT staff FROM line_viec WHERE done=0 AND id IN (SELECT value FROM json_each(?))', '[' + so[1] + ']')).map(r => r.staff) }) : await XEM[x.cd](X, { k: 'xem', cd: x.cd, a: '' }).catch(() => null); if (!K) { if (Date.now() - x.at < 12 * 36e5) con.push(x); continue; } const thieu = K.ai ? x.ten.filter(n => K.ai.indexOf(n) >= 0) : x.ten, cuoi = t.min >= 1320 || Date.now() - x.at > 12 * 36e5; if (thieu.length && !cuoi) { con.push(x); continue; }
    await bao(X, thieu.length ? 'Chưa xong: ' + thieu.length + '/' + x.ten.length + ' bạn' : 'Đã xong hết: ' + short(x.nd, 80), (thieu.length ? 'Chưa ' + x.nd + ': ' + thieu.join(', ') + '.' : x.ten.join(', ') + ' đã ' + x.nd + '.') + '\nEm báo lại theo lời dặn trong LINE.');
  }
  if (con.length + T.slice(3).length !== T.length) await H.kvSet(env, 'line_theo', con.concat(T.slice(3)));
}
