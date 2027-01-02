// Bot LINE · ghi nhận vi phạm (#loi, #nhacnho, #tre, #xlkl), ảnh bằng chứng, việc theo dõi (biên bản XLKL, #giao), hồ sơ 1 người (#nv).
// X = ngữ cảnh 1 tin (line.js › mkCtx): env, G, H, cfg, now, uid, me, chat, tagged, staff, map, token, say(), reply(), tam*
import { addDays_, mienViec_ } from '../gas/core.js';
import { readDayR_, getConfig_ } from '../gas/staff.js';
import { renderTpl_ } from '../gas/auto.js';
import { rosterDay } from '../roster.js';
import * as google from '../google.js';
import { C, dm, nm, norm, short, parseStaff, parseMany, parseDue, dueTxt, period, flexMsg, lineContent, lh3, monthEnd } from './core.js';
import { the } from './the.js';
import { ttStats } from './tb.js';
import { loiMoi } from './gt.js';
import { lapBb, bacToi, huyBb, quaHan, laPg, tenBac, hanTxt, GIO_BB } from '../bienban.js';

const EVID_MIN = 3, EVID_MAX = 5, NOP_MIN = 10;
const REC_DEF = '{icon} {loai} #{ma} · {tag}\n{noi_dung}\nT{thang}: {thong_ke}';
export const TYPES_DEF = [{ id: 'loi', keys: ['#ghinhanloi', '#loi'], label: 'Lỗi', icon: '❌', on: true }, { id: 'nhac', keys: ['#nhacnho'], label: 'Nhắc nhở', icon: '⚠️', on: true }];
const AUTO_TYPE = { id: 'tre', label: 'Trễ hạn (máy ghi)', icon: '⏰' };

/* ================== GHI NHẬN ================== */
/** Vi phạm từ mốc bắt đầu tính dữ liệu (cfg.tu); trước mốc thì tính như thường để thử */
export async function vpLive(X, from) {
  const lo = X.now.date >= X.cfg.tu ? X.cfg.tu : '0000';
  return (await X.vpRows({ from: from && from > lo ? from : lo })).filter(v => !v.deleted);
}
export async function record(X, type, args) {
  const p = parseMany(args, X.tagged, X.staff);
  const vd = '\nVD: "' + (type.id === 'nhac' ? 'ghi nhắc nhở ' : 'ghi lỗi ') + (X.staff[0] || 'Vũ') + ' quên lau quầy"';
  if (p.err) return X.say('⚠️ ' + p.err + vd);
  if (!p.content) return X.say('⚠️ Thiếu nội dung.' + vd);
  if (p.content.length > 500) return X.say('⚠️ Nội dung quá dài (tối đa 500 ký tự).');
  if (p.staff.length > 10) return X.say('⚠️ Mỗi lệnh tối đa 10 người.');
  if (await X.once('vp:' + X.uid + ':' + type.id + ':' + p.staff.join() + ':' + norm(p.content), 120)) return X.say('Lỗi này vừa ghi rồi, em không ghi thêm.');
  const { G, now } = X, ym = now.date.slice(0, 7), by = X.me.staff || X.me.name || 'LINE', nhieu = p.staff.length > 1, need = bbOn(X, type), san = /xlkl|kỷ luật/i.test(type.label) ? 2 : 0;
  const all = (await vpLive(X, ym + '-01')).filter(v => v.date.slice(0, 7) === ym), tpl = ((await G.jsonProp('BOT_TPL', {})) || {}).rec || REC_DEF, ids = [], out = [], bb = {}, BB = [];
  for (const n of p.staff) {
    const r = await G.db.prepare("SELECT MAX(CAST(json_extract(c,'$[0]') AS INTEGER)) m FROM rows WHERE sheet=?").bind(X.VP).first();
    const id = ((r && r.m) || 0) + 1, live = all.filter(v => v.staff === n), cnt = {};
    await G.append(X.VP, [id, now.date, now.hm, type.id, type.label, n, p.content, by, X.uid, X.chat, '[]', ''], now.date); ids.push(id);
    live.concat([{ type: type.id }]).forEach(v => { cnt[v.type] = (cnt[v.type] || 0) + 1; });
    const tk = X.types.map(t => t.icon + (cnt[t.id] || 0)).join(' '), thang = String(+ym.slice(5));
    // Tái phạm: chỉ đếm lỗi do người ghi (không tính trễ hạn máy tự ghi, không tính nhắc nhở)
    const tay = live.filter(v => v.byId !== 'auto' && v.type !== 'nhac'), cu = tay.filter(v => v.type === type.id).pop() || tay[tay.length - 1];
    const lai = type.id !== 'nhac' && cu ? '\n🔁 Lần thứ ' + (tay.length + 1) + ' trong tháng. Lần trước ' + dm(cu.date) + ': ' + short(cu.content, 80) : '';
    out.push((nhieu ? '#' + id + ' · ' + nm(n) + ' · Tháng ' + thang + ': ' + tk : renderTpl_(tpl, {
      icon: type.icon, loai: type.label, ma: String(id), tag: nm(n), nguoi: n, noi_dung: p.content, nguoi_ghi: by, gio: now.hm, ngay: dm(now.date), thang, thong_ke: tk, phut_anh: String(EVID_MIN)
    })) + lai);
    if (need) {   // nhóm thử: chỉ tính bậc cho xem, không lập biên bản thật
      const b = X.test ? { bac: (await bacToi(X.env, n, 'loi', san)).bac, due: addDays_(now.date, 1) + ' ' + GIO_BB, pg: await laPg(X.env, n) } : await lapBb(X.env, (e, o) => X.notify(o), { staff: n, nd: p.content, vp: id, san, by, byid: X.uid, chat: X.chat });
      if (b.id && b.bac < 4) bb[n] = b.id; BB.push(Object.assign({ n, ma: id, ten: tenBac(b.bac, b.pg) }, b));
    }
    else await X.notify({ kind: 'gn', title: type.label + ' #' + id, body: p.content, url: '/#vp', staff: [n], admin: false, force: true }).catch(e => console.warn('vp notify', e && e.message));
  }
  if (X.dem != null) for (const n of p.staff) out.push('🔢 ' + await demTxt(X, n, X.dem, 'thang'));
  await X.tamSet('anh:' + X.uid, { t: 'vp', id: ids[0], ids }, EVID_MIN * 60); X.vua = { vp: ids, ten: p.staff, nd: p.content };
  if (need) { const kq = await X.say(bbTin(BB, p.content, out.slice(p.staff.length)) + (X.doi ? '\nCần giải trình. ' + loiMoi(X.doi.due, X) : '')); await nhoTin(X, kq, bb); return kq; }
  const kq = await X.say((nhieu ? now.hm + ' · ' + dm(now.date) + '\n' + type.icon + ' ' + type.label + ' · ' + ids.length + ' người\nNội dung: ' + p.content + '\n\n' : '') + out.join('\n') + (X.doi ? '\nCần giải trình. ' + loiMoi(X.doi.due, X) : ''));
  await nhoTin(X, kq, bb); return kq;
}
/** Loại lỗi nào phải viết biên bản: mọi loại trừ nhắc nhở (bật tắt từng loại ở app › Bot LINE). X.may = máy tự ghi khi trễ hạn, không tính bậc */
export const bbOn = (X, type) => !X.may && (X.cfg.bb ? X.cfg.bb.indexOf(type.id) >= 0 : type.id !== 'nhac' && !/nhắc nhở/i.test(type.label));
/** Tin trong nhóm: nội dung vi phạm, bậc, hạn nộp, lần sau là gì */
function bbTin(L, nd, them) {
  const viet = L.filter(b => b.bac < 4), het = L.filter(b => b.bac === 4), m = L.length === 1 && L[0];
  const dau = m ? (m.bac === 4 ? '🚫 ' : '📝 ') + m.ten.toUpperCase() + ' (bậc ' + m.bac + '/4) · #' + m.ma + ' · ' + nm(m.n) + '\nNội dung: ' + nd : '📝 BIÊN BẢN · ' + L.length + ' người\nNội dung: ' + nd + '\n' + L.map(b => '#' + b.ma + ' · ' + nm(b.n) + ' · ' + b.ten + ' (bậc ' + b.bac + '/4)').join('\n');
  return dau + (viet.length ? '\nViết biên bản, nộp 1 ảnh trên app trước ' + hanTxt(viet[0].due) + '. Nộp trễ phải viết thêm 1 biên bản.' + (m ? '\nLần sau: ' + tenBac(m.bac + 1, m.pg) + '.' : '') : '') + (het.length ? '\nĐã qua 3 bậc biên bản' + (m ? '' : ': ' + het.map(b => b.n).join(', ')) + '. Quản lý xem và quyết định.' : '') + (them.length ? '\n' + them.join('\n') : '');
}
/** Đếm trong sổ: người n, nội dung có đủ các chữ {tu}; trễ = muộn, không tính dòng máy tự ghi */
async function demTxt(X, n, tu, ky) {
  const P = period(ky, X.now.date, 'thang'), w = norm(tu).split(' ').filter(x => x && !/^(di|lam)$/.test(x)), co = (c, x) => /^(tre|muon)$/.test(x) ? /\b(tre|muon)\b/.test(c) : (' ' + c).indexOf(' ' + x) >= 0;
  const L = (await vpLive(X, P.from)).filter(v => v.staff === n && v.byId !== 'auto' && v.date >= P.from && v.date <= P.to && w.every(x => co(norm(v.content + ' ' + v.label), x)));
  const g = !w.length ? 'lỗi' : w.every(x => /^(tre|muon)$/.test(x)) ? 'lỗi đi trễ' : 'lỗi này', kt = P.label.replace(/^T/, 't');
  return L.length ? nm(n) + ' ' + g + ' ' + L.length + ' lần trong ' + kt + ':\n' + L.slice(-8).map(v => '• ' + dm(v.date) + ' ' + v.time + ' · ' + short(v.content, 60)).join('\n') : nm(n) + ' chưa có ' + g + ' nào trong ' + kt + '.';
}
export async function dem(X, o) { const out = []; for (const n of o.ten.slice(0, 5)) out.push(await demTxt(X, n, o.tu, o.ky)); X.tagged = []; return X.say(out.join('\n\n')); }
/** xoá lỗi 12 · xoá lỗi Vũ quên lau quầy */
export async function del(X, args) {
  args = String(args || '').trim();
  if (!args) return X.say('⚠️ Xoá ghi nhận nào? VD: "xoá lỗi 12" hoặc "xoá lỗi Vũ quên lau quầy"');
  const rows = (await X.vpRows({ from: addDays_(X.now.date, -120) })).filter(v => !v.deleted).sort((a, b) => b.id - a.id);
  const idm = /^#?(\d+)$/.exec(args); let hit = null;
  if (idm) hit = rows.filter(v => v.id === +idm[1])[0];
  else {
    const p = parseStaff(args, X.tagged, X.staff); if (p.err) return X.say('⚠️ ' + p.err);
    const c = norm(p.content), mine = rows.filter(v => v.staff === p.staff);
    hit = mine.filter(v => norm(v.content) === c)[0] || (c && mine.filter(v => norm(v.content).indexOf(c) >= 0)[0]);
    if (!hit && !c && mine[0]) return X.say('🔎 Ghi nhận gần nhất của ' + p.staff + ':\n' + mine.slice(0, 5).map(v => '#' + v.id + ' · ' + dm(v.date) + ' · ' + v.label + ': ' + short(v.content, 60)).join('\n') + '\nNói "xoá lỗi ' + mine[0].id + '" để xoá.');
  }
  if (!hit) return X.say('🔎 Không thấy ghi nhận khớp. Nói "lỗi của Vũ" để xem mã số.');
  await vpMark(X.G, hit._row, 'Xoá bởi ' + (X.me.staff || X.me.name || 'LINE') + ' · ' + X.now.hm + ' ' + X.now.date);
  const bo = X.test ? 0 : await huyBb(X.env, hit.id, 'xoá lỗi');
  return X.say('🗑 Đã xoá #' + hit.id + ' · ' + hit.staff + ' · ' + hit.content + (bo ? '\nĐã bỏ biên bản kèm theo và tính lại bậc.' : ''));
}
export const vpMark = (G, row, txt) => G.db.prepare("UPDATE rows SET c=json_set(CASE WHEN json_array_length(c)<11 THEN json_set(c,'$[10]','[]') ELSE c END,'$[11]',?) WHERE id=?").bind(txt, row).run();

/* ---------- sổ vi phạm ---------- */
export async function vipham(X, args) {
  let staff = X.tagged[0] || '', rest = String(args || '');
  if (!staff && rest.trim()) { const P0 = period(rest, X.now.date, 'thang'); if (!P0 || !/^(thang|tuan|hom)/.test(norm(rest))) { const p = parseStaff(rest, null, X.staff); if (p.err && !P0) return X.say('⚠️ ' + p.err); if (!p.err) { staff = p.staff; rest = p.content; } } }
  const P = period(rest, X.now.date, 'thang') || period('thang', X.now.date), all = await vpLive(X);
  const inP = v => v.date >= P.from && v.date <= P.to;
  const types = X.types.concat(all.some(v => v.type === 'tre' && inP(v)) ? [AUTO_TYPE] : []);
  if (staff) return X.reply([flexMsg([vpCard(staff, types, all.filter(v => v.staff === staff), P)])]);
  const by = {};
  all.filter(v => v.date <= P.to).forEach(v => { const o = by[v.staff] = by[v.staff] || { n: v.staff, c: {}, t: 0, all: 0 }; o.all++; if (inP(v)) { o.c[v.type] = (o.c[v.type] || 0) + 1; o.t++; } });
  const L = Object.values(by).sort((a, b) => b.t - a.t || b.all - a.all || a.n.localeCompare(b.n, 'vi')).slice(0, 25);
  const rows = [{ cols: [{ t: 'Nhân viên', flex: 4, c: C.mut, size: 'xs', b: true }].concat(types.map(t => ({ t: t.icon, flex: 2, align: 'center', size: 'xs' }))).concat([{ t: 'Cộng dồn', flex: 3, align: 'end', c: C.mut, size: 'xs', b: true }]) }, { sep: true }];
  if (!L.length) rows.push({ note: 'Chưa có vi phạm nào.', c: C.grn });
  L.forEach(s => rows.push({ cols: [{ t: s.n, flex: 4, b: s.t > 0, c: s.t ? C.ink : C.mut }].concat(types.map(t => ({ t: String(s.c[t.id] || 0), flex: 2, align: 'center', c: s.c[t.id] ? C.red : C.mut, b: !!s.c[t.id] }))).concat([{ t: String(s.all), flex: 3, align: 'end', c: C.mut }]) }));
  return X.reply([flexMsg([{ title: 'SỔ VI PHẠM · ' + P.label.toUpperCase(), sub: types.map(t => t.icon + ' ' + t.label + ' ' + L.reduce((m, s) => m + (s.c[t.id] || 0), 0)).join(' · '), color: '#8a2a45', rows, foot: 'Nói: lỗi của Vũ · vi phạm tuần này · vi phạm tháng 1' }])]);
}
function vpCard(staff, types, rowsAll, P) {
  const ic = {}; types.concat([AUTO_TYPE]).forEach(t => { ic[t.id] = t.icon; });
  const L = rowsAll.filter(v => v.date >= P.from && v.date <= P.to).sort((a, b) => b.id - a.id), rows = [];
  if (!L.length) rows.push({ note: 'Không có ghi nhận nào trong kỳ.', c: C.grn });
  L.slice(0, 20).forEach((v, i) => {
    if (i) rows.push({ sep: true });
    rows.push({ cols: [{ t: (ic[v.type] || '•') + ' ' + v.label + ' · #' + v.id, flex: 5, b: true, c: C.red }, { t: dm(v.date) + ' ' + v.time, flex: 3, align: 'end', c: C.mut, size: 'xs' }] }, { note: v.content + (v.files.length ? '  📎' + v.files.length : '') + '  — ' + v.by, c: C.ink });
  });
  return { title: staff.toUpperCase() + ' · ' + P.label, sub: types.map(t => t.icon + ' ' + L.filter(v => v.type === t.id).length).join(' · ') + ' · cộng dồn ' + rowsAll.length, color: '#8a2a45', rows, foot: 'Ghi sai thì nói: xoá lỗi + mã số' };
}

/* ================== ẢNH ================== */
async function evidFolder(G, now) {
  let root = await G.prop('EVID_FOLDER');
  if (!root) { root = await google.findOrCreateFolder(G, await google.rootFolder(G), 'Bằng chứng vi phạm'); await G.setProp('EVID_FOLDER', root); }
  return google.findOrCreateFolder(G, root, now.date.slice(0, 7));
}
async function saveLineImg(X, mid, pre) {
  const f = await lineContent(X.token, mid), png = /png/.test(f.mime);
  return google.upload(X.G, await evidFolder(X.G, X.now), pre + '_' + X.now.date + '_' + X.now.stamp + '_' + crypto.randomUUID().slice(0, 4) + (png ? '.png' : '.jpg'), png ? 'image/png' : 'image/jpeg', f.bytes, true);
}
/** Có ảnh trong nhóm: gắn vào ghi nhận / việc đang chờ; người còn việc chờ thì nhớ mã ảnh 10 phút để báo xong / nộp biên bản sau cũng được. true = đã dùng ảnh này */
export async function image(X) {
  const m = X.ev.message, w = await X.tamGet('anh:' + X.uid), set = m.imageSet, last = !set || !set.total || +set.index === +set.total;
  if (!w) {
    if (X.me.staff && await X.env.DB.prepare('SELECT 1 FROM line_viec WHERE done=0 AND staff=? LIMIT 1').bind(X.me.staff).first()) await X.tamSet('img:' + X.uid + ':' + m.id, m.id, NOP_MIN * 60);
    return false;
  }
  if (w.t === 'vp') {
    // ghi 1 lần nhiều người: ảnh gắn vào từng ghi nhận
    const ids = w.ids || [w.id], ten = ids.map(i => '#' + i).join(', '), rows = ((await X.env.DB.prepare("SELECT id, json_array_length(COALESCE(NULLIF(json_extract(c,'$[10]'),''),'[]')) n, COALESCE(json_extract(c,'$[11]'),'') del FROM rows WHERE sheet=? AND CAST(json_extract(c,'$[0]') AS INTEGER) IN (" + ids.map(() => '?').join(',') + ')').bind(X.VP, ...ids).all()).results || []).filter(r => !r.del);
    if (!rows.length) return true;
    if (rows[0].n >= EVID_MAX) { if (last) await X.say('📎 ' + ten + ' đã đủ ' + EVID_MAX + ' ảnh.'); return true; }
    const id = await saveLineImg(X, m.id, 'VP' + w.id); let n = 1;
    for (const row of rows) { const r = await X.env.DB.prepare("UPDATE rows SET c=json_set(c,'$[10]',json_insert(COALESCE(NULLIF(json_extract(c,'$[10]'),''),'[]'),'$[#]',?)||'') WHERE id=? RETURNING json_array_length(json_extract(c,'$[10]')) n").bind(id, row.id).first(); n = (r && r.n) || n; }
    if (last) await X.say('📎 ' + ten + ' · đã gắn ' + n + ' ảnh');
    return true;
  }
  const v = await X.env.DB.prepare('SELECT * FROM line_viec WHERE id=?').bind(w.id).first();
  if (!v || v.done === 2) return true;
  const id = await saveLineImg(X, m.id, 'VIEC' + v.id);
  await X.env.DB.prepare("UPDATE line_viec SET files=json_insert(files,'$[#]',?) WHERE id=?").bind(id, v.id).run();
  if (last) {
    if (!v.done) return (await viecDone(X, v, '')), true;
    await X.say('📎 Việc #' + v.id + ' · đã gắn ảnh');
  }
  return true;
}

/* ================== VIỆC THEO DÕI (giao việc; biên bản lập ở ../bienban.js) ================== */
export async function viecNew(X, o) {
  const by = X.me.staff || X.me.name || 'Quản lý', due = o.due;
  let nid = 0;
  try {
    const r = await X.notify({ kind: 'bot', title: 'Việc mới, hạn ' + dueTxt(due, X.now.date), body: o.text, url: '/#tb', staff: [o.staff], admin: false, force: true, sender: '@admin', due: due.slice(0, 10) === X.now.date ? due.slice(11) : dueTxt(due, X.now.date)});
    nid = r.id || 0;
  } catch (e) { console.warn('viec notify', e && e.message); }
  const r = await X.env.DB.prepare('INSERT INTO line_viec(kind,staff,by,byid,chat,text,due,at,nid,vp) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(o.kind, o.staff, by, X.uid, X.chat, o.text, due, Date.now(), nid, o.vp || 0).run();
  return { id: r.meta.last_row_id, due };
}
/** Nhớ tin bot vừa gửi là của việc nào {tên: số việc}: NV bấm Trả lời tin đó ghi "xong" là đúng việc, không cần số */
const nhoTin = async (X, r, m) => { if (r && r.mids && r.mids[0] && Object.keys(m).length) await X.tamSet('mid:' + r.mids[0], m, 3 * 86400); };
/** NV còn việc / biên bản đang chờ không */
export const coViec = async (X, kind) => !!(X.me.staff && await X.env.DB.prepare('SELECT 1 FROM line_viec WHERE done=0 AND staff=?' + (kind ? ' AND kind=?' : '') + ' LIMIT 1').bind(...[X.me.staff].concat(kind || [])).first());
/** giao Vinh, Nhi lau kính trước 18h */
export async function giao(X, args) {
  const vd = '\nVD: "giao ' + (X.staff[1] || 'Vinh') + ' dán lại keo bàn đón khách trước 18h"';
  const p = parseMany(args, X.tagged, X.staff); if (p.err) return X.say('⚠️ ' + p.err + vd);
  const d = parseDue(p.content, X.now, '22:00'), text = (d ? d.rest : p.content).trim();
  if (!text) return X.say('⚠️ Thiếu nội dung việc.' + vd);
  if (text.length > 500) return X.say('⚠️ Nội dung quá dài (tối đa 500 ký tự).');
  if (await X.once('giao:' + X.uid + ':' + p.staff.join() + ':' + norm(args), 120)) return X.say('Việc này vừa giao rồi, em không giao thêm.');
  const due = d ? d.due : (X.now.min >= 21 * 60 ? addDays_(X.now.date, 1) : X.now.date) + ' 22:00', L = [];
  if (due <= X.now.date + ' ' + X.now.hm) return X.say('⚠️ Hạn ' + dueTxt(due, X.now.date) + ' đã qua.' + vd);
  for (const n of p.staff) L.push({ n, v: await viecNew(X, { kind: 'giao', staff: n, text, due }) });
  X.vua = { viec: L.map(x => x.v.id), ten: L.map(x => x.n) }; if (X.phat) await X.env.DB.prepare('UPDATE line_viec SET phat=1 WHERE id IN (' + L.map(() => '?').join(',') + ')').bind(...X.vua.viec).run();
  const kq = await X.say('📌 Giao việc ' + L.map(x => '#' + x.v.id + ' · ' + nm(x.n)).join(', ') + '\n' + text + '\nHạn ' + dueTxt(due, X.now.date) + (d ? '' : ' (chưa ghi hạn, lấy mặc định)') + (X.phat ? '. Trễ hạn sẽ ghi lỗi.' : '') + '\nXong thì bấm Trả lời tin này ghi "xong", có ảnh thì gửi kèm.');
  await nhoTin(X, kq, Object.fromEntries(L.map(x => [x.n, x.v.id]))); return kq;
}
async function openOf(X, where, ...a) { await syncApp(X.env); return (await X.env.DB.prepare('SELECT * FROM line_viec WHERE done=0' + where + ' ORDER BY due, id').bind(...a).all()).results || []; }
/** NV bấm Hoàn tất trong app → việc bên LINE cũng xong */
export async function syncApp(env) {
  await env.DB.prepare("UPDATE line_viec SET done=1, donet=strftime('%Y-%m-%d %H:%M', (SELECT s.done FROM nstat s WHERE s.nid=line_viec.nid AND s.who=line_viec.staff)/1000,'unixepoch','+7 hours'), " +
    "files=COALESCE((SELECT s.files FROM nstat s WHERE s.nid=line_viec.nid AND s.who=line_viec.staff AND s.files IS NOT NULL),files) " +
    "WHERE done=0 AND kind<>'bb' AND nid>0 AND EXISTS(SELECT 1 FROM nstat s WHERE s.nid=line_viec.nid AND s.who=line_viec.staff AND s.done IS NOT NULL)").run();
}
/** NV báo xong / nộp biên bản (args = số việc hoặc trống) · quản lý đóng giúp: "Vinh xong rồi", "việc 12 xong" */
export async function xong(X, args, only) {
  const a = String(args || '').trim(), num = /^#?(\d+)\b/.exec(a); let L = [], ql = false;
  if (X.me.perm && !num && (a || X.tagged.length)) { const p = parseStaff(a, X.tagged, X.staff); if (p.err) return X.say('⚠️ ' + p.err); L = await openOf(X, ' AND staff=?', p.staff); ql = true; }
  else if (num) { L = await openOf(X, ' AND id=?', +num[1]); if (L[0] && L[0].staff !== X.me.staff) { if (!X.me.perm) return X.say('⚠️ Việc #' + num[1] + ' là của ' + L[0].staff + '.'); ql = true; } }
  else { if (!X.me.staff) return X.say('⚠️ Tài khoản LINE của bạn chưa ghép tên nhân viên. Báo quản lý ghép trong app.'); L = await openOf(X, ' AND staff=?', X.me.staff); }
  if (only) L = L.filter(v => v.kind === only);
  if (!L.length) return X.say(only === 'bb' ? 'Không có biên bản nào đang chờ nộp.' : 'Không có việc nào đang chờ' + (num ? ' với số #' + num[1] : '') + '.');
  if (L.length > 1) return X.say('Đang có ' + L.length + ' việc chờ, việc nào xong thì nói "việc ' + L[0].id + ' xong":\n' + L.map(v => '#' + v.id + ' · ' + short(v.text, 60) + ' (hạn ' + dueTxt(v.due, X.now.date) + ')').join('\n'));
  const v = L[0];
  if (ql) return viecDone(X, v, X.me.staff || 'Quản lý');
  // ảnh vừa gửi trước khi báo xong
  const im = await X.tamList('img:' + X.uid + ':');
  for (const x of im.slice(0, EVID_MAX)) {
    try { const id = await saveLineImg(X, x.v, 'VIEC' + v.id); await X.env.DB.prepare("UPDATE line_viec SET files=json_insert(files,'$[#]',?) WHERE id=?").bind(id, v.id).run(); } catch (e) { console.warn('viec img', e && e.message); }
    await X.tamDel(x.k);
  }
  await X.tamSet('anh:' + X.uid, { t: 'viec', id: v.id }, NOP_MIN * 60);
  if (!im.length && v.kind === 'bb') return X.say('📝 Gửi ảnh biên bản vào đây trong ' + NOP_MIN + ' phút, ảnh lên là tính đã nộp.');
  return viecDone(X, v, '', !im.length);
}
async function viecDone(X, v, ql, moiAnh) {
  const t = X.now.date + ' ' + X.now.hm, late = t > v.due; if (late && !ql && v.kind === 'bb') await quaHan(X.env, (e, o) => X.notify(o), v);
  await X.env.DB.prepare('UPDATE line_viec SET done=1, donet=? WHERE id=?').bind(t, v.id).run();
  if (v.nid) await X.env.DB.prepare('INSERT INTO nstat(nid,who,seen,done) VALUES(?,?,?,?) ON CONFLICT(nid,who) DO UPDATE SET done=COALESCE(nstat.done,excluded.done), seen=COALESCE(nstat.seen,excluded.seen)').bind(v.nid, v.staff, Date.now(), Date.now()).run();
  const f = await X.env.DB.prepare("SELECT json_extract(files,'$[0]') f FROM line_viec WHERE id=?").bind(v.id).first();
  if (!ql) await X.notify({ kind: 'bot', title: v.staff + (v.kind === 'bb' ? ' đã nộp biên bản' : ' đã xong việc') + (late ? ' (trễ)' : ''), body: v.text, url: '/#tb', img: (f && f.f) || '', admin: true, staff: false });
  return X.say((late ? '✅ Đã xong, trễ hạn ' : '✅ Đã xong ') + '#' + v.id + ' · ' + nm(v.staff) + '\n' + short(v.text, 120) + (ql ? '\n(' + ql + ' xác nhận)' : moiAnh ? '\nCó ảnh thì gửi luôn trong ' + NOP_MIN + ' phút.' : ''));
}
/** Việc đang chờ (quản lý thấy hết, NV thấy của mình) */
export async function viecList(X) {
  const L = X.me.perm ? await openOf(X, '') : X.me.staff ? await openOf(X, ' AND staff=?', X.me.staff) : [], t = X.now.date + ' ' + X.now.hm;
  if (!L.length) return X.say('Không có việc nào đang chờ.');
  const tre = L.filter(v => v.due < t).length;
  return X.reply([the({ t: 'VIỆC ĐANG CHỜ', big: L.length + ' việc', sub: tre ? tre + ' việc quá hạn' : 'Chưa việc nào quá hạn', mood: tre ? 'gian' : 'lo', rows: L.map(v => ({ n: '#' + v.id + ' ' + v.staff, i: v.staff[0], pic: X.pic && X.pic[v.staff] || '', v: dueTxt(v.due, X.now.date), c: v.due < t ? 'd' : 'n', s: short(v.text, 140) })), dv: 'việc', more: L.length > 14 ? '' : 'Xong thì tag bot ghi: việc ' + L[0].id + ' xong' }, X)]);
}

/* ================== HỒ SƠ 1 NGƯỜI ================== */
const CA = ['07:30–09', '9–12', '12–15', '15–18', '18–21', '21–22'];
export function caTxt(x) {
  if (!x) return 'chưa có lịch';
  if (x.c === 'OFF') return 'nghỉ (OFF)'; if (x.c === 'ST') return 'làm siêu thị khác';
  if (x.pg) return { S: 'ca sáng', C: 'ca chiều', G: 'ca gãy' }[x.kind] || 'đi làm';
  return 'ca ' + x.cas.join(', ') + ' (' + gop(x.ranges) + ')';
}
const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function gop(r) { const o = []; (r || []).slice().sort((a, b) => a[0] - b[0]).forEach(x => { const l = o[o.length - 1]; if (l && l[1] >= x[0]) l[1] = Math.max(l[1], x[1]); else o.push(x.slice()); }); return o.map(x => hm(x[0]) + '–' + hm(x[1])).join(' + '); }
export async function hoso(X, args) {
  if (!String(args || '').trim() && !X.tagged.length) return X.say('⚠️ Hồ sơ bạn nào? VD: "hồ sơ ' + (X.staff[0] || 'Vũ') + '"');
  const p = parseStaff(args, X.tagged, X.staff); if (p.err) return X.say('⚠️ ' + p.err); const n = p.staff;
  const { env, G, H, now } = X, ym = now.date.slice(0, 7), rows = [];
  const ln = (l, r, c) => rows.push({ cols: [{ t: l, flex: 3, c: C.mut }, { t: r, flex: 6, c: c || C.ink, b: true, align: 'end' }] });
  const day = await rosterDay(env, now.date), mai = (await rosterDay(env, addDays_(now.date, 1)))[n];
  ln('Hôm nay', caTxt(day[n]), day[n] && day[n].c === 'OFF' ? C.mut : C.ink); ln('Ngày mai', caTxt(mai));
  try {
    const m = await H.B4._nv(env, n);
    if (m) ln('Doanh số', (m.pct != null ? m.pct + '% target' : Math.round(m.dt) + ' tr') + (m.dk && m.tg ? ' · dự kiến ' + Math.round(m.dk / m.tg * 100) + '%' : '') + ' · hạng ' + m.hang + '/' + m.n, m.dk && m.tg ? (m.dk >= m.tg ? C.grn : m.dk >= m.tg * 0.8 ? C.amb : C.red) : C.ink);
    if (m && m.td) ln('Thi đua', m.td.dat + '/' + m.td.n + ' môn đạt');
  } catch (e) { console.warn('nv ds', e && e.message); }
  if (X.cfg.nhom.viec) try { const s = (await H.B4._cc(env, 'm', 0)).list.filter(x => x.n === n)[0]; if (s) ln('Chuyên cần', s.score + ' điểm · hạng ' + s.rank + ' · ' + s.pct + '% đúng hạn', s.score >= 90 ? C.grn : s.score >= 70 ? C.amb : C.red); } catch (e) { console.warn('nv cc', e && e.message); }
  try {
    const S = await ttStats(X, null, ym + '-01', now.date), i = S.people.findIndex(p => p.staff === n);
    if (i >= 0) ln('Tương tác tháng', S.people[i].total + ' tin · hạng ' + (i + 1) + '/' + S.people.length + (S.people[i].im ? ' · im ' + S.people[i].im + ' ngày làm' : ''));
  } catch (e) { console.warn('nv tt', e && e.message); }
  const vp = (await vpLive(X, ym + '-01')).filter(v => v.staff === n && v.date <= monthEnd(ym)), tay = vp.filter(v => v.byId !== 'auto');
  ln('Vi phạm tháng', vp.length ? X.types.map(t => { const k = vp.filter(v => v.type === t.id).length; return k ? t.icon + k : ''; }).filter(Boolean).concat(vp.length > tay.length ? ['⏰' + (vp.length - tay.length)] : []).join(' ') : 'không có', vp.length ? C.red : C.grn);
  tay.slice(-3).reverse().forEach(v => rows.push({ note: dm(v.date) + ' · ' + v.label + ': ' + short(v.content, 90), c: C.ink }));
  const no = (await openOf(X, ' AND staff=?', n)).map(v => (v.due < now.date + ' ' + now.hm ? '❗ ' : '') + short(v.text, 70) + ' (hạn ' + dueTxt(v.due, now.date) + ')');
  if (X.cfg.nhom.viec) try { const cf = await getConfig_(G), r = (await readDayR_(G, now.date))[n] || {}; if (!r.nghi) ['sang', 'chieu', 'vesinh', 'tiktok'].forEach(k => { if (!r[k] && !mienViec_(r, k)) no.push(cf.tasks[k].label + ' (hạn ' + cf.tasks[k].deadline + ')'); }); } catch (e) {}
  rows.push({ sep: true }, { note: no.length ? 'Việc còn nợ' : 'Không nợ việc nào', c: no.length ? C.red : C.grn });
  no.slice(0, 10).forEach(x => rows.push({ note: '• ' + x, c: C.ink }));
  return X.reply([flexMsg([{ title: n.toUpperCase(), sub: 'Tháng ' + +ym.slice(5) + ' · lúc ' + now.hm + ' ' + dm(now.date), rows }])]);
}
export { lh3 };
