// Thử luật "đã bấm Hoàn tất thì thôi nhắc" (src/lap.js) trên máy thử vừa dựng: node app/tools/thu-lap.mjs http://localhost:<cổng> <thư mục máy thử>. Phải "Đạt cả". Khoảng 1 phút.
import { execFileSync } from 'node:child_process';
const U = process.argv[2], W = process.argv[3]; let hong = 0;
const ok = (t, c, x) => { if (!c) hong++; console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : '  → ' + JSON.stringify(x))); };
const goi = async (tok, p, d) => (await fetch(U + p, { method: d ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: d ? JSON.stringify(d) : undefined })).json();
const gio = t => fetch(U + '/__gio?t=' + t), cron = () => fetch(U + '/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*');
const sql = q => JSON.parse(execFileSync('python3', ['-c', 'import sqlite3,sys,glob,json\nf=[x for x in glob.glob(sys.argv[1]+"/app/.wrangler/state/v3/d1/**/*.sqlite",recursive=True) if "metadata" not in x][0]\nc=sqlite3.connect("file:"+f+"?mode=ro",uri=True);c.row_factory=sqlite3.Row\nprint(json.dumps([dict(r) for r in c.execute(sys.argv[2])]))', W, q]).toString());
const cua = (n, tu) => sql(`SELECT id,title,lap,at FROM notifs WHERE to_staff LIKE '%|${n}|%' AND lap>'' AND id>${tu} ORDER BY id`), dau = () => (sql('SELECT MAX(id) m FROM notifs')[0].m || 0), nhat = {};
/** Chạy 1 ngày: tok bấm Hoàn tất mọi tin nhắc vừa nhận; bạn khác không bấm */
async function ngay(d, n, tok, tu, den, buoc) {
  const goc = dau(); let da = goc; const bam = {}, sai = [];
  for (let m = tu; m <= den; m += buoc) {
    await gio(d + 'T' + String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')); await cron();
    for (const x of cua(n, da)) { const L = x.lap.split('|'); if (L.every(k => bam[k]) && !/^(Hôm nay|Kiểm kê: bạn|Cam kết)/.test(x.title)) sai.push(x.title); const r = await goi(tok, '/api/nstat', { id: x.id, done: 1 }); if (!r.ok) sai.push(r); L.forEach(k => { bam[k] = 1; }); da = x.id; }
  }
  return { goc, sai, bam: Object.keys(bam) };
}
// Sổ nhắc việc + Báo giá của An
const bg = (await goi('TOKNV', '/api/bg')).ds; await gio('2026-12-24T10:20'); const q = await goi('TOKNV', '/api/bg/gui', { id: bg[0].id, lan: 0 }); ok('Gửi báo giá cho khách', q.ok, q);
let g0 = dau(); await gio('2026-12-24T13:30'); await cron(); let Q = cua('An', g0).filter(x => /(^|\|)snv/.test(x.lap)); ok('An được nhắc Sổ nhắc việc', Q.length === 1, Q); if (Q[0]) await goi('TOKNV', '/api/nstat', { id: Q[0].id, done: 1 });
g0 = dau(); await gio('2026-12-24T20:05'); await cron(); ok('Bấm rồi thì trước hết ca thôi nhắc', !cua('An', g0).some(x => /(^|\|)snv/.test(x.lap)), cua('An', g0));
const bgN = async t => { g0 = dau(); await gio(t); await cron(); return cua('An', g0).filter(x => /(^|\|)bg/.test(x.lap)); };
let r = await ngay('2026-12-25', 'Mai', 'TOKPG', 455, 1375, 20); console.log('  Mai đã bấm:', r.bam.join(', '));
ok('Mai bấm Hoàn tất rồi thì không việc nào bị nhắc lại', !r.sai.length, r.sai); ok('Mai có nhiều loại việc để thử', r.bam.length >= 4, r.bam);
const dem = {}; sql(`SELECT to_staff s,lap FROM notifs WHERE lap>'' AND id>${r.goc}`).forEach(x => x.s.split('|').filter(n => n && n !== 'Mai').forEach(n => x.lap.split('|').forEach(k => { dem[n + ' ' + k] = (dem[n + ' ' + k] || 0) + 1; })));
ok('Bạn chưa bấm vẫn được nhắc tiếp', Object.values(dem).some(v => v > 1), dem); console.log('  Bạn khác được nhắc nhiều lần:', Object.keys(dem).filter(k => dem[k] > 1).join(', '));
let B = await bgN('2026-12-26T10:01'); ok('Nhắc An gọi lại khách báo giá', B.length === 1, B); B = await bgN('2026-12-27T10:01'); ok('Chưa bấm thì hôm sau nhắc tiếp', B.length === 1, B); if (B[0]) await goi('TOKNV', '/api/nstat', { id: B[0].id, done: 1 });
let g = dau(); await gio('2026-12-26T15:01'); await cron(); let L = cua('Mai', g).filter(x => /chưa có đơn/i.test(x.title)); ok('PG chưa có đơn được nhắc 15:00', L.length === 1, L);
if (L[0]) await goi('TOKPG', '/api/nstat', { id: L[0].id, done: 1 }); g = dau(); await gio('2026-12-26T19:01'); await cron(); ok('PG bấm rồi, 19:00 thôi nhắc', !cua('Mai', g).some(x => /chưa có đơn/i.test(x.title)), cua('Mai', g));
const phep = n => cua(n, g).filter(x => /đăng ký phép/i.test(x.title));
await gio('2026-12-28T09:00'); await goi('TOKLD', '/api/phep/huy', { id: 'p1' }); g = dau(); await gio('2026-12-28T12:01'); await cron(); ok('Bấm rồi thì thôi nhắc khách đó', !cua('An', g).some(x => /(^|\|)bg/.test(x.lap)), cua('An', g)); L = phep('Bình'); ok('12:00 nhắc Bình đăng ký phép', L.length === 1, L); const id = L[0].id; await goi('TOKLD', '/api/nstat', { id, seen: 1 });
g = dau(); await gio('2026-12-28T15:01'); await cron(); L = phep('Bình'); ok('Mới xem, chưa bấm thì 15:00 vẫn nhắc', L.length === 1, L); await goi('TOKLD', '/api/nstat', { id: L[0].id, done: 1 });
g = dau(); await gio('2026-12-28T18:01'); await cron(); ok('Bấm Hoàn tất rồi, 18:00 thôi nhắc Bình', !phep('Bình').length, phep('Bình')); ok('Giang chưa bấm, 18:00 vẫn nhắc', phep('Giang').length === 1, phep('Giang'));
await goi('TOKLD', '/api/nstat', { id: L[0].id, undo: 1 }); g = dau(); await gio('2026-12-29T22:01'); await cron(); ok('Bấm Hoàn tác thì 22:00 nhắc lại', phep('Bình').length === 1, phep('Bình'));
await gio('2026-12-24T10:05'); console.log(hong ? 'HỎNG ' + hong : 'Đạt cả'); process.exit(hong ? 1 : 0);
