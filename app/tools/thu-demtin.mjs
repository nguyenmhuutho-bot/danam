// Thử số đỏ nhớ sẵn: chạy ngẫu nhiên mọi kiểu ghi bảng thông báo trên SQLite thật (đủ migration), sau mỗi bước số nhớ sẵn phải bằng số đếm lại. node app/tools/thu-demtin.mjs
import { DatabaseSync } from 'node:sqlite'; import fs from 'fs'; import { demTin, SONG, HAN } from '../src/demtin.js';
const D = new URL('../migrations/', import.meta.url), db = new DatabaseSync(':memory:'); fs.readdirSync(D).sort().forEach(f => db.exec(fs.readFileSync(new URL(f, D), 'utf8')));
let dem = 0, nho = 0; const w = { prepare: q => ({ bind: (...a) => ({ first: async () => { if (/^INSERT/.test(q)) dem++; else if (/FROM ndem/.test(q)) nho++; return db.prepare(q).get(...a) || null; } }) }) };
let sd = 7; const R = n => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) % n, TEN = ['An', 'Bình', 'Huy (497)', 'Huy', 'H.Anh'], run = (q, ...a) => db.prepare(q).run(...a);
let t = 1.8e12, loi = 0, buoc = 0; const ai = i => i ? TEN[i - 1] : '@admin', vis = o => o === '@admin' ? { where: 'to_admin=1', args: [] } : { where: "(to_staff='*' OR to_staff LIKE ?)", args: ['%|' + o + '|%'] };
const that = (o, rid) => { const v = vis(o); return db.prepare('SELECT COALESCE(SUM(im IS NULL),0) n, COUNT(*) m FROM notifs WHERE id>? AND at>? AND ' + v.where + ' AND id NOT IN (SELECT nid FROM nstat WHERE who=? AND seen IS NOT NULL)').get(rid, t - HAN, ...v.args, o); };
const id1 = () => { const x = db.prepare('SELECT id FROM notifs ORDER BY id').all(); return x.length ? x[R(x.length)].id : 0; };
const VIEC = [
  () => run('INSERT INTO notifs(at,kind,title,url,to_admin,to_staff,im,sender,urgent) VALUES(?,?,?,?,?,?,?,?,?)', t, ['chat', 'cn', 'bc4'][R(3)], 'x' + R(3), R(2) ? '/#chat' : '/', R(2), ['', '*', '|An|', '|Bình|Huy|', '|Huy (497)|', '|H.Anh|An|'][R(6)], R(4) ? null : 1, R(5) ? null : 'An', R(2)),
  () => run('INSERT INTO nstat(nid,who,seen) VALUES(?,?,?) ON CONFLICT(nid,who) DO UPDATE SET seen=COALESCE(nstat.seen,excluded.seen)', id1(), ai(R(6)), t),
  () => run('INSERT INTO nstat(nid,who,seen,done) VALUES(?,?,NULL,?) ON CONFLICT(nid,who) DO UPDATE SET done=excluded.done', id1(), ai(R(6)), t),
  () => run("INSERT INTO nstat(nid,who,seen,done) SELECT id,?1,?2,?2 FROM notifs WHERE kind='cn' AND to_staff=?3 ON CONFLICT(nid,who) DO UPDATE SET seen=COALESCE(nstat.seen,excluded.seen),done=?2", 'An', t, '|An|'),
  () => run("DELETE FROM notifs WHERE kind='chat' AND urgent=0 AND url='/#chat'"), () => { const i = id1(); run('DELETE FROM nstat WHERE nid=?', i); run('DELETE FROM notifs WHERE id=?', i); },
  () => run('DELETE FROM notifs WHERE id IN (SELECT value FROM json_each(?))', JSON.stringify([id1(), id1()])), () => run('UPDATE notifs SET closed=1 WHERE id=?', id1()), () => run('UPDATE notifs SET to_staff=? WHERE id=?', '|Huy|', id1()), () => { t += R(4) * 2e5; }, () => { t += 6e4; }, () => 0, () => 0, () => 0
];
for (; buoc < 6000; buoc++) { VIEC[R(VIEC.length)](); const o = ai(R(6)), rid = R(3) ? 0 : 5, a = await demTin(w, vis(o), o, rid, t), b = that(o, rid); if (a.n !== b.n || a.m !== b.m) { if (loi++ < 5) console.log('SAI bước', buoc, o, JSON.stringify(a), JSON.stringify(b)); } }
// số cũ quá 10 phút thì đếm lại dù không ai báo (tự sửa nếu có chỗ sót)
db.exec("UPDATE ndem SET n=999"); const o = ai(1); await demTin(w, vis(o), o, 0, t); const c = await demTin(w, vis(o), o, 0, t + SONG + 1); if (c.n === 999) { loi++; console.log('SAI không tự đếm lại'); }
const hu = await demTin({ prepare: q => /ndem/.test(q) ? { bind: () => ({ first: async () => { throw new Error('no such table'); } }) } : w.prepare(q) }, vis(o), o, 0, t); if (hu.n !== that(o, 0).n) { loi++; console.log('SAI khi thiếu bảng'); }
console.log(loi ? loi + ' SAI' : 'Đạt cả ' + buoc + ' bước, ' + Math.round((nho - dem) / nho * 100) + '% lấy số nhớ sẵn'); process.exit(loi ? 1 : 0);
