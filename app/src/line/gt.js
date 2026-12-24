// Bot LINE · yêu cầu giải trình: bot tag, chờ trả lời (bấm Trả lời vào tin của bot hoặc tag bot), nhớ ai chưa trả lời, hạn, ghi lỗi.
import { nm, dueTxt, short, dm } from './core.js';
import { traLoiNgan } from './tn.js';
import { tenPic, hms } from './xem.js';

const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [], NGAY = 864e5, GIU = 3;
/** Yêu cầu đang mở của nhóm (chat riêng: mọi nhóm), kèm từng người */
export async function mo(X) {
  const rieng = X.chat === X.uid, L = await all(X.env, 'SELECT * FROM line_gt WHERE st=0 AND at>?' + (rieng ? '' : ' AND chat=?') + ' ORDER BY id', ...[Date.now() - GIU * NGAY].concat(rieng ? [] : [X.chat])); if (!L.length) return [];
  const N = await all(X.env, 'SELECT * FROM line_gtn WHERE gt IN (' + L.map(() => '?').join(',') + ')', ...L.map(g => g.id)); return L.map(g => Object.assign(g, { n: N.filter(x => x.gt === g.id) }));
}
export const loiMoi = (due, X) => 'Bấm Trả lời vào tin này, ghi rõ lý do và hướng làm' + (due ? ', trước ' + dueTxt(due, X.now.date) : '') + '.';
/** Lưu yêu cầu sau khi bot đã gửi tin (mids = mã các tin bot vừa gửi) */
export async function tao(X, ten, nd, due, mids) {
  // người đang bị hỏi cùng chuyện thì thay yêu cầu cũ, không nhân đôi
  const cu = (await mo(X)).filter(g => g.nd === nd && g.chat === X.chat); for (const g of cu) await X.env.DB.prepare('DELETE FROM line_gtn WHERE gt=? AND st=0 AND staff IN (' + ten.map(() => '?').join(',') + ')').bind(g.id, ...ten).run();
  const r = await X.env.DB.prepare('INSERT INTO line_gt(chat,by,byid,nd,due,at,mids) VALUES(?,?,?,?,?,?,?)').bind(X.chat, X.me.staff || X.me.name || 'Quản lý', X.uid, short(nd, 200), due || '', Date.now(), JSON.stringify(mids || [])).run(), id = r.meta.last_row_id;
  await X.env.DB.batch(ten.map(n => X.env.DB.prepare('INSERT OR IGNORE INTO line_gtn(gt,staff) VALUES(?,?)').bind(id, n))); return id;
}
const themTin = (X, id, mids) => mids && mids.length ? X.env.DB.prepare("UPDATE line_gt SET mids=(SELECT json_group_array(value) FROM (SELECT value FROM json_each(line_gt.mids) UNION SELECT value FROM json_each(?))) WHERE id=?").bind(JSON.stringify(mids), id).run() : null;

/** NV nhắn: trả lời vào tin bot (quoted) hoặc tag bot. true = đã tính là giải trình */
export async function nhan(X, text, quoted, goi) {
  if (!X.me.staff) return false;
  const L = (await mo(X)).filter(g => g.n.some(x => x.staff === X.me.staff && (x.st === 0 || x.st === 3))), g = (quoted && L.find(x => JSON.parse(x.mids || '[]').indexOf(quoted) >= 0)) || (goi && L[L.length - 1]); if (!g) return false;
  const n = X.me.staff, c = g.n.find(x => x.staff === n);
  if (traLoiNgan(text)) { if (!await X.once('gtngan:' + g.id + ':' + n, 1800)) { const r = await X.tag('Bạn ' + nm(n) + ' ghi rõ lý do và hướng làm về: ' + g.nd + '.\nBấm Trả lời vào tin này để ghi.'); await themTin(X, g.id, r.mids); } return true; }
  await X.env.DB.prepare('UPDATE line_gtn SET txt=?, at=?, st=CASE WHEN st=3 THEN 3 ELSE 1 END WHERE gt=? AND staff=?').bind(text.slice(0, 1000), Date.now(), g.id, n).run();
  const con = g.n.filter(x => x.st === 0 && x.staff !== n), tong = g.n.filter(x => x.st !== 2).length, tre = g.due && X.now.date + ' ' + X.now.hm > g.due;
  await X.say('Đã ghi nhận giải trình của ' + n + (tre ? ' (trễ hạn)' : '') + ' về: ' + g.nd + '.' + (tong > 1 ? con.length ? '\nCòn thiếu: ' + con.map(x => x.staff).join(', ') + ' (' + (tong - con.length) + '/' + tong + ').' : '\nCả ' + tong + ' bạn đã trả lời đủ.' : '')); return true;
}

/** Câu của quản lý về giải trình */
export async function hoi(X, o) {
  const L = await mo(X), t = X.now.date + ' ' + X.now.hm, bb = ['chua', 'tong', 'tre'].indexOf(o.act) >= 0 ? await all(X.env, "SELECT id,staff,text,due FROM line_viec WHERE kind='bb' AND done=0 AND due<? ORDER BY due", t) : [];
  const A = L.flatMap(g => g.n.filter(x => x.st !== 2).map(x => Object.assign({ g }, x))), thieu = A.filter(x => x.st === 0), roi = A.filter(x => x.at), dem = 'Đã giải trình ' + roi.length + '/' + A.length;
  const khong = () => X.say('Không có yêu cầu giải trình nào đang mở.' + (bb.length ? '' : ' Ví dụ: "ai dưới 80% phản hồi cho anh".'));
  if (o.act === 'ai') {
    const R = await all(X.env, 'SELECT n.*,g.nd,g.at gat,g.due FROM line_gtn n JOIN line_gt g ON g.id=n.gt WHERE n.staff IN (' + o.ten.map(() => '?').join(',') + ') AND g.at>?' + (X.chat === X.uid ? '' : ' AND g.chat=?') + ' ORDER BY g.id DESC LIMIT 6', ...o.ten.concat([Date.now() - 7 * NGAY]).concat(X.chat === X.uid ? [] : [X.chat]));
    if (!R.length) return X.say(o.ten.join(', ') + ' không có yêu cầu giải trình nào trong 7 ngày qua.');
    return X.tag(R.slice(0, 3).map(r => r.at ? nm(r.staff) + ' trả lời lúc ' + hms(r.at) + ' ' + dm(new Date(r.at + 252e5).toISOString().slice(0, 10)) + ' (' + r.nd + '):\n"' + short(r.txt, 500) + '"' : nm(r.staff) + ' chưa trả lời: ' + r.nd + (r.due ? ' (hạn ' + dueTxt(r.due, X.now.date) + ')' : '')).join('\n\n'));
  }
  if (!L.length && !bb.length) return khong();
  if (o.act === 'chua' || o.act === 'tong') {
    const ds = thieu.map(x => Object.assign(tenPic(X, x.staff), { v: x.g.due && x.g.due < t ? 'quá hạn' : 'chưa', c: x.g.due && x.g.due < t ? 'd' : 'v', s: x.g.nd + (x.g.due ? ' · hạn ' + dueTxt(x.g.due, X.now.date) : ' · hỏi lúc ' + hms(x.g.at)) })).concat(bb.map(v => Object.assign(tenPic(X, v.staff), { v: 'biên bản', c: 'd', s: short(v.text, 60) + ' · hạn ' + dueTxt(v.due, X.now.date) }))), ten = [...new Set(thieu.map(x => x.staff).concat(bb.map(v => v.staff)))];
    if (o.act === 'tong') roi.forEach(x => ds.push(Object.assign(tenPic(X, x.staff), { v: hms(x.at), c: 'x', s: short(x.txt, 90) })));
    const r = await X.tra({ the: { t: 'GIẢI TRÌNH', big: ten.length ? ten.length + ' bạn chưa' : 'Đủ hết', sub: A.length ? dem + (roi.length ? ': ' + [...new Set(roi.map(x => x.staff))].join(', ') : '') : 'Biên bản chưa nộp', xanh: !ten.length, mood: ten.length ? 'gian' : 'tim', rows: ds, trong: 'Mọi người đã trả lời.', btns: ten.length ? [{ l: 'Đã trả lời', h: 'ai giải trình rồi' }, { l: 'Ghi lỗi', h: 'ai chưa giải trình thì ghi lỗi' }] : [{ l: 'Xem trả lời', h: 'ai giải trình rồi' }, { l: 'Đóng yêu cầu', h: 'đóng giải trình' }] }, ai: ten }, thieu.length ? 'Các bạn chưa giải trình. Bấm Trả lời vào tin này, ghi rõ lý do.' : ten.length ? 'Các bạn nộp biên bản: gõ #bb rồi gửi ảnh.' : '');
    for (const g of L.filter(g => g.n.some(x => x.st === 0))) await themTin(X, g.id, r.mids); return r;
  }
  if (o.act === 'roi') return X.tra({ the: { t: 'ĐÃ GIẢI TRÌNH', big: roi.length + '/' + A.length + ' bạn', sub: thieu.length ? 'Còn thiếu: ' + [...new Set(thieu.map(x => x.staff))].join(', ') : 'Đã trả lời đủ', xanh: !thieu.length, rows: roi.sort((a, b) => a.at - b.at).map(x => Object.assign(tenPic(X, x.staff), { v: hms(x.at), c: x.g.due && new Date(x.at + 252e5).toISOString().slice(0, 16).replace('T', ' ') > x.g.due ? 'd' : 'x', s: short(x.txt, 300) })), trong: 'Chưa bạn nào trả lời.', btns: thieu.length ? [{ l: 'Ai chưa?', h: 'ai chưa giải trình' }, { l: 'Đóng yêu cầu', h: 'đóng giải trình' }] : [{ l: 'Đóng yêu cầu', h: 'đóng giải trình' }] }, ai: [] });
  if (o.act === 'tre') { const T = thieu.filter(x => x.g.due && x.g.due < t).map(x => nm(x.staff) + ' chưa trả lời (' + x.g.nd + ', hạn ' + dueTxt(x.g.due, X.now.date) + ')').concat(roi.filter(x => x.g.due && new Date(x.at + 252e5).toISOString().slice(0, 16).replace('T', ' ') > x.g.due).map(x => nm(x.staff) + ' trả lời trễ lúc ' + hms(x.at)), bb.map(v => nm(v.staff) + ' chưa nộp biên bản')); return X.tag(T.length ? 'Trễ giải trình:\n' + T.join('\n') : 'Không ai trễ giải trình.' + (thieu.length ? ' Còn ' + thieu.length + ' bạn chưa trả lời nhưng chưa tới hạn.' : '')); }
  if (!L.length) return khong();
  if (o.act === 'han') { await X.env.DB.batch(L.map(g => X.env.DB.prepare('UPDATE line_gt SET due=? WHERE id=?').bind(o.due, g.id))); const ten = [...new Set(thieu.map(x => x.staff))], r = await X.tag((ten.length ? ten.map(nm).join(' ') + '\n' : '') + 'Hạn giải trình: ' + dueTxt(o.due, X.now.date) + '.' + (ten.length ? ' Bấm Trả lời vào tin này để ghi lý do.' : '')); for (const g of L) await themTin(X, g.id, r.mids); return r; }
  if (o.act === 'bo') { const co = thieu.filter(x => o.ten.indexOf(x.staff) >= 0); if (!co.length) return X.say(o.ten.join(', ') + ' không nằm trong danh sách chưa giải trình.'); await X.env.DB.batch(co.map(x => X.env.DB.prepare('UPDATE line_gtn SET st=2 WHERE gt=? AND staff=?').bind(x.gt, x.staff))); const con = [...new Set(thieu.filter(x => o.ten.indexOf(x.staff) < 0).map(x => x.staff))]; return X.say('Đã bỏ qua ' + o.ten.join(', ') + '.' + (con.length ? ' Còn thiếu: ' + con.join(', ') + '.' : ' Không còn ai thiếu.')); }
  if (o.act === 'dong') { await dong(X, L.map(g => g.id)); const con = [...new Set(thieu.map(x => x.staff))]; return X.say('Đã đóng yêu cầu giải trình. ' + dem + '.' + (con.length ? ' Chưa trả lời: ' + con.join(', ') + '.' : '')); }
  return khong();
}
export const dong = (X, ids) => X.env.DB.batch(ids.map(i => X.env.DB.prepare('UPDATE line_gt SET st=1 WHERE id=?').bind(i)));
export const daGhi = (X, L) => X.env.DB.batch(L.map(x => X.env.DB.prepare('UPDATE line_gtn SET st=3 WHERE gt=? AND staff=?').bind(x.gt, x.staff)));
