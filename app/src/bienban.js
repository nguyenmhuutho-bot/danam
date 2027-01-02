// Biên bản vi phạm 4 bậc (anh chốt 02/01): Mô tả sự việc → Xử lý kỷ luật → XLKL lần cuối → Trả PNS (PG: Trả hãng).
// Mỗi lỗi người ghi = 1 biên bản, hạn 22:00 hôm sau, 1 ảnh là xong. Lỗi nào cũng cộng chung; "nhắc nhở" và lỗi máy tự ghi không tính.
// Nộp trễ = thêm 1 biên bản ở chuỗi riêng (chuoi 'tre') bắt đầu từ bậc 1, biên bản cũ vẫn phải nộp. 3 tháng không vi phạm thì về bậc 1.
// Bậc 4 không phải viết: app chỉ báo quản lý kèm các biên bản trước, quản lý quyết định. Dữ liệu: bảng line_viec, kind='bb'.
import { addDays_, nowInfo_, Ctx } from './gas/core.js';

export const GIO_BB = '22:00';
const TEN = ['', 'Mô tả sự việc', 'Xử lý kỷ luật', 'Xử lý kỷ luật lần cuối', 'Trả PNS'], DAU = 'Viết biên bản: ';
export const tenBac = (b, pg) => b === 4 && pg ? 'Trả hãng' : TEN[b] || '';
export const noiDung = v => String(v.text || '').replace(DAU, '');
export const ngayVN = ms => new Date(ms + 252e5).toISOString().slice(0, 10);
const ba = d => { const x = new Date(d + 'T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + 3); return x.toISOString().slice(0, 10); };
const luc = t => t.date + ' ' + t.hm, dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), ngan = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
export const hanTxt = due => due.slice(11) + ' ngày ' + dm(due);

/** Bậc của từng dòng: L = [{id, at, chuoi, san, done}] của 1 người, cũ trước. Dòng đã huỷ (done=2) không tính → {id: bậc} */
export function xepBac(L) {
  const C = {}, ra = {};
  for (const r of L) {
    if (r.done === 2) continue;
    const d = ngayVN(r.at), c = C[r.chuoi] = C[r.chuoi] || { b: 0, d: '' };
    if (c.d && d >= ba(c.d)) c.b = 0;
    c.b = Math.min(4, Math.max(c.b + 1, r.san || 1)); c.d = d; ra[r.id] = c.b;
  }
  return ra;
}
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
const cua = (env, n) => all(env, "SELECT id, at, chuoi, san, done, bac, text, files FROM line_viec WHERE kind='bb' AND staff=? ORDER BY id", n);
export const laPg = async (env, n) => { const r = await env.DB.prepare("SELECT v FROM kv WHERE k='pg_cfg'").first(); try { return !!(JSON.parse((r && r.v) || '{}')[n]); } catch (e) { return false; } };

/** Bậc của biên bản sắp lập (chưa ghi) */
export async function bacToi(env, n, chuoi, san) {
  const L = await cua(env, n); return { L, bac: xepBac(L.concat({ id: 'x', at: Date.now(), chuoi: chuoi || 'loi', san: san || 0, done: 0 })).x };
}
/** Lập 1 biên bản và báo người đó. o = {staff, nd, vp, san, chuoi, goc, due, by, byid, chat}. Trả {id, bac, due, pg, ten} */
export async function lapBb(env, notify, o) {
  const t = nowInfo_(), chuoi = o.chuoi || 'loi', { L, bac } = await bacToi(env, o.staff, chuoi, o.san), pg = await laPg(env, o.staff), ten = tenBac(bac, pg);
  const due = o.due || addDays_(t.date, 1) + ' ' + GIO_BB, tre = chuoi === 'tre';
  const r = bac === 4
    ? await notify(env, { kind: 'gn', title: (tre ? 'Nộp trễ biên bản' : 'Vi phạm') + ' lần ' + 4 + ' trở lên', body: o.nd + '\nQuản lý sẽ làm việc trực tiếp với bạn.', url: '/#vp', staff: [o.staff], admin: false, force: true })
    : await notify(env, { kind: 'gn', title: (tre ? 'Nộp trễ, viết thêm biên bản: ' : 'Viết biên bản: ') + ten, body: 'Nội dung: ' + o.nd + '\nChụp 1 ảnh nộp trên app trước ' + hanTxt(due) + '.', url: '/#vp', staff: [o.staff], admin: false, force: true });
  const m = await env.DB.prepare("INSERT INTO line_viec(kind,staff,by,byid,chat,text,due,at,done,nid,vp,chuoi,bac,san,goc) VALUES('bb',?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(o.staff, o.by || 'Hệ thống', o.byid || '', o.chat || '', DAU + o.nd, due, Date.now(), bac === 4 ? 1 : 0, (r && r.id) || 0, o.vp || 0, chuoi, bac, o.san || 0, o.goc || 0).run();
  if (bac === 4) {
    const cu = L.filter(x => x.done !== 2 && x.chuoi === chuoi).slice(-3);
    await notify(env, { kind: 'bot', title: o.staff + ' tới bậc 4/4: ' + ten, body: o.nd + '\nCác biên bản trước:\n' + cu.map(x => dm(ngayVN(x.at)) + ' · ' + tenBac(x.bac, pg) + ': ' + ngan(noiDung(x), 80) + (x.files === '[]' ? ' (chưa nộp)' : '')).join('\n') + '\nQuản lý xem và quyết định.', url: '/#vp', admin: true, staff: false });
  }
  return { id: m.meta.last_row_id, bac, due, pg, ten };
}
/** Xếp lại bậc 1 người sau khi có dòng bị huỷ. Từ bậc 4 lùi về thì phải viết, hạn 22:00 hôm sau */
async function xepLai(env, n) {
  const L = await cua(env, n), B = xepBac(L), han = addDays_(nowInfo_().date, 1) + ' ' + GIO_BB, D = [];
  for (const r of L) if (B[r.id] && B[r.id] !== r.bac) D.push(r.bac === 4 ? env.DB.prepare('UPDATE line_viec SET bac=?, done=0, nh=0, due=? WHERE id=?').bind(B[r.id], han, r.id) : env.DB.prepare('UPDATE line_viec SET bac=? WHERE id=?').bind(B[r.id], r.id));
  if (D.length) await env.DB.batch(D);
}
/** Huỷ biên bản theo mã vi phạm (xoá lỗi, chấp nhận khiếu nại), kèm các biên bản phát sinh vì nộp trễ nó */
export async function huyBb(env, vps, ly) {
  vps = [].concat(vps).map(Number).filter(Boolean); if (!vps.length) return 0;
  let L = await all(env, "SELECT id, staff, vp, nid FROM line_viec WHERE kind='bb' AND done<>2 AND vp IN (SELECT value FROM json_each(?))", JSON.stringify(vps)), con = L;
  for (let i = 0; i < 5 && con.length; i++) { con = await all(env, "SELECT id, staff, vp, nid FROM line_viec WHERE kind='bb' AND done<>2 AND goc IN (SELECT value FROM json_each(?))", JSON.stringify(con.map(x => x.id))); L = L.concat(con); }
  if (!L.length) return 0;
  const ids = JSON.stringify(L.map(x => x.id)), phu = L.map(x => x.vp).filter(v => v && vps.indexOf(v) < 0), t = luc(nowInfo_());
  await env.DB.batch([env.DB.prepare('UPDATE line_viec SET done=2, donet=? WHERE id IN (SELECT value FROM json_each(?))').bind(t, ids)].concat(
    phu.length ? [env.DB.prepare("UPDATE rows SET c=json_set(c,'$[11]',?) WHERE sheet='ViPham' AND CAST(json_extract(c,'$[0]') AS INTEGER) IN (SELECT value FROM json_each(?))").bind('Huỷ theo lỗi gốc · ' + (ly || t), JSON.stringify(phu))] : []));
  for (const n of new Set(L.map(x => x.staff))) await xepLai(env, n);
  return L.length;
}
/** Quá hạn mà chưa nộp: ghi lỗi nộp trễ và lập thêm 1 biên bản. Chỉ làm 1 lần cho mỗi biên bản (nh=2). Trả null nếu đã làm */
export async function quaHan(env, notify, v) {
  const ok = await env.DB.prepare("UPDATE line_viec SET nh=2 WHERE id=? AND kind='bb' AND nh<2 RETURNING id").bind(v.id).first(); if (!ok) return null;
  const t = nowInfo_(), G = new Ctx(env), nd = 'Nộp trễ biên bản (hạn ' + hanTxt(v.due) + '): ' + ngan(noiDung(v).replace(/^Nộp trễ biên bản \([^)]*\): /, ''), 200);
  const r = await env.DB.prepare("SELECT MAX(CAST(json_extract(c,'$[0]') AS INTEGER)) m FROM rows WHERE sheet='ViPham'").first(), vp = ((r && r.m) || 0) + 1;
  await G.append('ViPham', [vp, t.date, t.hm, 'tre', 'Nộp trễ biên bản', v.staff, nd, 'Hệ thống', 'auto', '', '[]', ''], t.date);
  const sau = addDays_(v.due.slice(0, 10), 1) + ' ' + GIO_BB;
  const b = await lapBb(env, notify, { staff: v.staff, nd, vp, chuoi: 'tre', goc: v.id, due: sau > luc(t) ? sau : '', chat: v.chat });
  await notify(env, { kind: 'bot', title: v.staff + ' chưa nộp biên bản đúng hạn', body: noiDung(v) + '\nHạn ' + hanTxt(v.due) + '. ' + (b.bac === 4 ? 'Đã tới bậc 4/4 của lỗi nộp trễ.' : 'Đã yêu cầu viết thêm 1 biên bản ' + b.ten.toLowerCase() + ' vì nộp trễ, hạn ' + hanTxt(b.due) + '.'), url: '/#vp', admin: true, staff: false });
  return b;
}
/** Trang Hôm nay và màn Vi phạm: dữ liệu gọn của 1 biên bản */
const gonBb = (v, pg) => ({ id: v.id, n: v.staff, vp: v.vp, nd: noiDung(v), by: v.by, bac: v.bac, t: tenBac(v.bac, pg), tre: v.chuoi === 'tre' ? 1 : 0, due: v.due, at: v.at, done: v.done, donet: v.donet, f: JSON.parse(v.files || '[]')[0] || '' });
export async function canNop(env, n) { return (await all(env, "SELECT * FROM line_viec WHERE kind='bb' AND staff=? AND (done=0 OR done=1 AND bac<4 AND substr(donet,1,10)=?) ORDER BY due, id", n, nowInfo_().date)).map(v => gonBb(v, false)); }

export function bbRoutes(H) {
  const { session, body, notify, fail, kvGet } = H;
  return {
    /** Mọi biên bản chưa huỷ trong 12 tháng (quản lý: cả siêu thị) + link mẫu in (kv bb_mau {mt, kl}) */
    _ds: async (env, n) => {
      const pg = (await kvGet(env, 'pg_cfg')) || {}, tu = Date.now() - 366 * 864e5;
      const L = n ? await all(env, "SELECT * FROM line_viec WHERE kind='bb' AND staff=? AND done<>2 AND at>? ORDER BY id DESC", n, tu) : await all(env, "SELECT * FROM line_viec WHERE kind='bb' AND done<>2 AND at>? ORDER BY id DESC LIMIT 300", tu);
      // hết 3 tháng không vi phạm thì bậc hiện tại về 0
      const nay = nowInfo_().date; return { ds: L.map(v => Object.assign(gonBb(v, pg[v.staff]), { het: nay >= ba(ngayVN(v.at)) ? 1 : 0 })), mau: (await kvGet(env, 'bb_mau')) || {} };
    },
    /** NV nộp ảnh biên bản của mình; nộp lại được trong ngày nộp */
    'POST /api/bb/nop': async (env, req) => {
      const s = await session(env, req), b = await body(req), f = String(b.file || ''), t = nowInfo_();
      if (!/^[\w-]{10,}$/.test(f)) fail(400, 'Cần 1 ảnh biên bản.');
      const v = await env.DB.prepare("SELECT * FROM line_viec WHERE id=? AND kind='bb'").bind(Number(b.id) || 0).first();
      if (!v || v.done === 2 || v.staff !== s.name || s.role === 'admin') fail(404, 'Không thấy biên bản này của bạn.');
      if (v.bac === 4) fail(400, 'Bậc này quản lý làm việc trực tiếp, không cần nộp.');
      const lai = v.done === 1; if (lai && v.donet.slice(0, 10) !== t.date) fail(400, 'Biên bản này đã nộp rồi.');
      const tre = !lai && luc(t) > v.due; if (tre) await quaHan(env, notify, v);
      await env.DB.batch([env.DB.prepare('UPDATE line_viec SET done=1, donet=CASE WHEN done=1 THEN donet ELSE ? END, files=? WHERE id=?').bind(luc(t), JSON.stringify([f]), v.id)].concat(
        v.nid ? [env.DB.prepare('INSERT INTO nstat(nid,who,seen,done) VALUES(?,?,?,?) ON CONFLICT(nid,who) DO UPDATE SET done=COALESCE(nstat.done,excluded.done), seen=COALESCE(nstat.seen,excluded.seen)').bind(v.nid, v.staff, Date.now(), Date.now())] : []));
      await notify(env, { kind: 'bot', title: v.staff + (lai ? ' nộp lại' : ' đã nộp') + ' biên bản' + (tre ? ' (trễ)' : ''), body: tenBac(v.bac) + ' (bậc ' + v.bac + '/4): ' + noiDung(v), url: '/#vp', img: f, admin: true, staff: false });
      return { ok: true, tre };
    }
  };
}
