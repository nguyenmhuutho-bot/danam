// Thử hộp thư chỉ tải khi có đổi (/api/inbox?v=, ?before=): ghi ngẫu nhiên vào bảng tin trên SQLite thật (đủ migration). Máy chủ báo "chưa đổi" thì tin đang giữ phải y hệt khi tải đủ. node app/tools/thu-hopthu.mjs
import { DatabaseSync } from 'node:sqlite'; import fs from 'fs'; import { v3Routes } from '../src/v3.js';
const D = new URL('../migrations/', import.meta.url), db = new DatabaseSync(':memory:'); fs.readdirSync(D).sort().forEach(f => db.exec(fs.readFileSync(new URL(f, D), 'utf8')));
const DB = { prepare: q => { const o = a => ({ bind: (...b) => o(b), first: async () => db.prepare(q).get(...a) || null, all: async () => ({ results: db.prepare(q).all(...a) }), run: async () => db.prepare(q).run(...a) }); return o([]); }, batch: async l => { for (const x of l) await x.run(); } };
let t = 1.8e12, sd = 11, loi = 0, same = 0, du = 0; Date.now = () => t;
const R = n => (sd = (Math.imul(sd, 1103515245) + 12345) & 0x7fffffff, (sd >>> 8) % n), run = (q, ...a) => db.prepare(q).run(...a), TEN = ['An', 'Bình', 'Huy (497)', 'Huy'], NG = { '@admin': { role: 'admin', level: 2 } }; TEN.forEach((n, i) => { NG[n] = { role: 'staff', name: n, level: i === 1 ? 1 : 0 }; });
let ai; const whoOf = s => s.role === 'admin' ? '@admin' : s.name, H = { session: async () => ({ read_id: 0, ...NG[ai] }), body: async () => ({}), kvGet: async () => null, kvSet: async () => {}, staffNames: async () => TEN, whoOf, now: () => t, fail: (c, m) => { throw new Error(m); }, clip: x => x,
  visibleSql: s => s.role === 'admin' ? { where: 'to_admin=1', args: [] } : { where: "(to_staff='*' OR to_staff LIKE ?)", args: ['%|' + s.name + '|%'] } };
const inbox = v3Routes(H)['GET /api/inbox'], goi = (o, q = '') => { ai = o; return inbox({ DB }, {}, new URL('http://x/api/inbox' + q)); };
// số ✓ / 👁, tin Leader gửi cho người khác không nằm trong số bản (trang tự tải đủ khi quản lý, Leader mở tab Thông báo hoặc quá 3 phút)
const gon = L => JSON.stringify(L.filter(x => !x.mineOnly).map(x => { const y = { ...x }; delete y.stat; return y; }));
const id1 = () => { const m = db.prepare('SELECT MAX(id) m FROM notifs').get().m || 1; return Math.max(1, m - R(60)); }, nguoi = () => ['@admin', ...TEN][R(5)];
const them = () => run('INSERT INTO notifs(at,kind,title,url,to_admin,to_staff,im,sender,urgent,due,need_img,lap) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', t, ['chat', 'cn', 'nhac', 'msg'][R(4)], 'x' + R(3), '/', R(2), ['', '*', '|An|', '|Bình|Huy|', '|Huy (497)|'][R(5)], R(4) ? null : 1, R(5) ? null : 'Bình', R(2), R(12) ? null : '17:00', R(15) ? 0 : 1, null);
const VIEC = [them, them, () => run('INSERT INTO nstat(nid,who,seen) VALUES(?,?,?) ON CONFLICT(nid,who) DO UPDATE SET seen=COALESCE(nstat.seen,excluded.seen)', id1(), nguoi(), t),
  () => run('INSERT INTO nstat(nid,who,seen,done,files) VALUES(?,?,?,?,?) ON CONFLICT(nid,who) DO UPDATE SET done=excluded.done,files=excluded.files', id1(), nguoi(), t, t, '["a' + R(9) + '"]'), () => run('UPDATE nstat SET done=NULL WHERE nid=? AND who=?', id1(), nguoi()),
  () => run('UPDATE notifs SET closed=1 WHERE id=?', id1()), () => run('DELETE FROM notifs WHERE id=?', id1()), () => { t += R(200) * 6e4; }, () => { t += 6e4; }];
const giu = {};
for (let i = 0; i < 9000; i++) {
  t += 1; if (R(3)) VIEC[R(VIEC.length)](); const o = nguoi(), g = giu[o], r = await goi(o, g ? '?v=' + g.v : '');
  if (r.same) { same++; const that = await goi(o), cu = t - 7 * 864e5, moi = L => L.filter(x => x.at > cu); if (gon(moi(g.items)) !== gon(moi(that.items))) { if (loi++ < 5) console.log('SAI bước', i, o); } } else { du++; giu[o] = r; }
}
// xem tin cũ hơn: ghép các lượt lại phải đủ mọi tin 30 ngày, không trùng, không sót
for (const o of ['@admin', ...TEN]) {
  let r = await goi(o), L = new Map(r.items.map(x => [x.id, x])), luot = 0; while (r.con && luot++ < 60) { r = await goi(o, '?before=' + r.tu); for (const x of r.items) { if (!x.mineOnly && L.has(x.id) && !x.due && !x.need_img && L.get(x.id).mineOnly !== 1) { loi++; console.log('TRÙNG', o, x.id); } L.set(x.id, x); } }
  ai = o; const v = H.visibleSql(await H.session()), het = db.prepare('SELECT id FROM notifs WHERE at>? AND ' + v.where).all(t - 30 * 864e5, ...v.args), sot = het.filter(x => !L.has(x.id)).length; if (sot) { loi++; console.log('SÓT', o, sot + '/' + het.length); } else console.log('✓ ' + o + ': đủ ' + het.length + ' tin, ' + (luot + 1) + ' lượt');
}
// việc được giao 10 ngày trước chưa xong vẫn phải hiện ngay, xong rồi thì thôi
{ const a = t; t -= 10 * 864e5; const k = Number(run("INSERT INTO notifs(at,kind,title,to_admin,to_staff,due) VALUES(?,'msg','Giao',1,'|An|','17:00')", t).lastInsertRowid); t = a; db.exec('DELETE FROM ndem');
  const coo = async () => (await goi('An')).items.some(x => x.id === k); if (!(await coo())) { loi++; console.log('SAI mất việc cũ chưa xong'); } run('INSERT INTO nstat(nid,who,done) VALUES(?,?,?)', k, 'An', t); if (await coo()) { loi++; console.log('SAI việc cũ đã xong còn hiện'); } }
const ke = q => db.prepare('EXPLAIN QUERY PLAN ' + q).all().map(x => x.detail).join(' | '); console.log(ke("SELECT id FROM notifs n INDEXED BY notifs_viec WHERE n.closed=0 AND (n.due>'' OR n.need_img=1) AND n.at>1 AND n.at<=2 ORDER BY n.id DESC"));
console.log(loi ? loi + ' SAI' : 'Đạt cả 9000 bước, ' + Math.round(same / (same + du) * 100) + '% khỏi tải lại'); process.exit(loi ? 1 : 0);
