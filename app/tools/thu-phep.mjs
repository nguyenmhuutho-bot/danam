// Thử máy chủ Đăng ký phép trên máy thử (tools/hd/may-thu.sh vừa dựng): node app/tools/thu-phep.mjs http://localhost:<cổng>. Phải "Đạt cả".
const U = process.argv[2]; let hong = 0, KEY = '';
const ok = (t, c, x) => { if (!c) hong++; console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : '  → ' + JSON.stringify(x))); };
const goi = async (tok, p, d) => { const r = await fetch(U + p, { method: d ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: d ? JSON.stringify(d) : undefined }); return r.json(); };
const may = async (p, d) => (await fetch(U + p, { method: d ? 'POST' : 'GET', headers: { 'X-Lich-Key': KEY, 'Content-Type': 'application/json' }, body: d ? JSON.stringify(d) : undefined })).json();
const gio = t => fetch(U + '/__gio?t=' + t), cron = () => fetch(U + '/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*'), QL = 'TOKADMIN', NV = 'TOKNV', V = '/api/phep/viec?t=T1', bao = d => may('/api/phep/bao', { tab: 'T1', ...d });
KEY = /\/s\/([0-9a-f]+)\//.exec((await goi(QL, '/api/lich/cfg')).install)[1];
const tin = async (tok, re) => ((await goi(tok, '/api/inbox')).items || []).filter(x => re.test(x.title)), don = (d, u, ng) => (d.ppl.find(p => p.u === u) || { don: [] }).don.find(x => x.d.endsWith(ng)) || {};
let r;
await gio('2026-12-27T10:00');
r = await goi(NV, '/api/phep/dk', { ds: ['2026-12-28'] }); ok('Ngày 27 nhân viên chưa đăng ký được', /mở từ ngày 28\/12/.test(r.error), r);
r = await goi('TOKPG', '/api/phep'); ok('PG không thấy ai', r.ppl.length === 0, r.ppl);
r = await goi(NV, '/api/phep'); ok('Nhân viên chỉ thấy mình', r.ppl.length === 1 && r.ppl[0].ten === 'An' && !r.may, r.ppl.map(p => p.ten));
r = await goi(NV, '/api/phep/duyet', { ids: ['p1'], ok: 1 }); ok('Nhân viên không duyệt được', /ADMIN/.test(r.error), r);
r = await goi(QL, '/api/phep/dk', { u: '90201', ds: ['2026-12-28'] }); ok('Quản lý chấm Tiếp Đón trước ngày 28, duyệt luôn', don(r, '90201', '28').st === 'duyet', r.error);
r = await goi(QL, '/api/phep'); ok('Có nhóm Quản lý, Trưởng ca', r.ppl.filter(p => p.g === 'ql').map(p => p.u).sort().join() === '58250,90301', r.ppl.map(p => [p.u, p.g]));
r = await goi(QL, '/api/phep/dk', { u: '58250', ds: ['2026-12-28'] }); ok('Người duyệt đăng ký cho mình mà chưa khai ai duyệt thì chặn', /Nhập mã người duyệt/.test(r.error), r);
r = await goi(QL, '/api/phep/may', { nd: '58250' }); ok('Không cho tự duyệt cho mình', /của người khác/.test(r.error), r); r = await goi(NV, '/api/phep/may', { nd: '70001' }); ok('Nhân viên không đổi được người duyệt', !!r.error, r);
r = await goi(QL, '/api/phep/may', { nd: '70001' }); ok('Lưu mã người duyệt', r.nd.ma === '70001', r); r = await goi(QL, '/api/phep/dk', { u: '58250', ds: ['2026-12-28'] }); const qlDon = don(r, '58250', '28'); ok('Đơn của quản lý duyệt luôn', qlDon.st === 'duyet', r.error);
await gio('2026-12-28T07:05'); await cron();
r = await goi(QL, '/api/phep'); ok('07:00 ngày 28 xếp hàng quét cả nhóm + Quản lý + Tiếp Đón', r.may.quet === 12, r.may);
r = await goi(NV, '/api/phep/dk', { ds: ['2026-12-28', '2026-12-29', '2026-12-30'] }); ok('Còn 2 phép mà chọn 3 ngày thì chặn', /Chỉ còn 2/.test(r.error), r);
r = await goi(NV, '/api/phep/dk', { ds: ['2027-01-02'] }); ok('Ngày ngoài tháng thì chặn', /trong tháng 12/.test(r.error), r);
r = await goi(NV, '/api/phep/dk', { ds: ['2026-12-28', '2026-12-29'] }); ok('Chọn 2 ngày được', r.ppl[0].don.length === 2 && r.ppl[0].don.every(x => x.st === 'cho'), r);
r = await goi(NV, '/api/phep/dk', { ds: ['2026-12-28'] }); ok('Đổi lại còn 1 ngày', r.ppl[0].don.length === 1, r);
r = await goi('TOKLD', '/api/phep/huy', { id: r.ppl[0].don[0].id }); ok('Bạn khác không bỏ được đơn của An', /người khác/.test(r.error), r);
r = await may('/api/phep/viec?t=T1'); ok('Có đơn duyệt rồi thì máy gửi đơn trước', r.don && r.don.u === '90201' && r.don.ngay === '28/12/2026' && r.don.duyet === '58250', r);
const d1 = r.don.id; r = await may('/api/phep/viec?t=T2'); ok('Tab khác không nhận việc khi đang có đơn dở', !r.don && !r.quet, r);
ok('Tab khác không báo thay được', (await may('/api/phep/bao', { tab: 'T2', id: d1, bam: 1 })).dung === 1);
ok('Xin bấm Cập nhật lần 1 được', (await bao({ id: d1, bam: 1 })).ok === 1); ok('Xin bấm lần 2 thì không cho', (await bao({ id: d1, bam: 1 })).dung === 1);
await bao({ id: d1, st: 'xong', ghi: 'Đăng ký thành công', n: 1 }); r = await goi(QL, '/api/phep'); ok('Đơn xong, số phép còn 0', don(r, '90201', '28').st === 'xong' && r.ppl.find(p => p.u === '90201').con === 0, r.ppl.find(p => p.u === '90201'));
r = await may(V); ok('Đơn của quản lý mang mã người duyệt riêng', r.don && r.don.u === '58250' && r.don.duyet === '70001', r); await bao({ id: r.don.id, bam: 1 }); await bao({ id: r.don.id, st: 'xong', ghi: 'Đăng ký thành công', n: 3 });
r = await may(V); ok('Hết đơn thì quét số phép', r.quet && r.quet.u, r); const u1 = r.quet.u; await bao({ quet: u1, n: 1.5 }); r = await goi(QL, '/api/phep'); ok('Ghi số phép (1,5 tính 1), hàng bớt 1', r.ppl.find(p => p.u === u1).con === 1 && r.may.quet === 11, r.may);
for (let i = 0; i < 14; i++) { r = await may(V); if (!r.quet) break; await bao({ quet: r.quet.u, n: r.quet.u === '90103' ? 0 : 2 }); }
ok('Quét xong báo quản lý', (await tin(QL, /Đã quét số phép/)).length === 1);
// duyệt hết, đơn lạ
r = await goi(QL, '/api/phep'); const cho = r.ppl.flatMap(p => p.don.filter(x => x.st === 'cho').map(x => x.id)); r = await goi(QL, '/api/phep/duyet', { ids: cho, ok: 1 }); ok('Duyệt hết', r.ppl.every(p => p.don.every(x => x.st !== 'cho')) && cho.length === 3, cho);
r = await may(V); const d2 = r.don.id; await bao({ id: d2, bam: 1 }); r = await may(V); ok('Trang tải lại sau khi đã bấm: không gửi lại, dừng cả hàng', !r.don, r);
r = await goi(QL, '/api/phep'); const lai = r.ppl.flatMap(p => p.don).find(x => x.id === d2); ok('Đơn đó thành Xem lại', lai.st === 'xem' && /Chờ xem/.test(r.may.dung), [lai, r.may]);
r = await goi(QL, '/api/phep/lai', { id: d2, k: 'gui' }); ok('Quản lý bấm Gửi lại thì máy chạy tiếp', r.may.dung === '' && r.ppl.flatMap(p => p.don).find(x => x.id === d2).st === 'duyet', r.may);
r = await may(V); await bao({ id: r.don.id, st: 'loi', ghi: 'Trên MWG đã hết phép.', k: 'web', n: 0 }); r = await may(V); ok('Lỗi do MWG từ chối thì vẫn làm đơn kế', !!r.don, r);
await bao({ id: r.don.id, st: 'loi', ghi: 'Không thấy ô Nhân viên', k: 'trang' }); r = await may(V); ok('Trang lạ thì dừng', !r.don, r);
await goi(QL, '/api/phep/may', { dung: 0 }); r = await may(V); await goi(QL, '/api/phep/may', { dung: 1 }); ok('Bấm Dừng lúc máy sắp bấm Cập nhật thì máy không bấm', (await bao({ id: r.don.id, bam: 1 })).dung === 1); r = await goi(QL, '/api/phep/may', { dung: 0 }); ok('Đơn đó về lại chờ gửi', r.ppl.flatMap(p => p.don).filter(x => x.st === 'duyet').length === 1, r.ppl.flatMap(p => p.don)); await may(V);
await gio('2026-12-28T10:20'); await cron(); r = await goi(QL, '/api/phep'); ok('Máy im giữa chừng, chưa bấm thì thành Chưa gửi được', r.ppl.flatMap(p => p.don).some(x => /ngừng giữa chừng/.test(x.ghi) && x.st === 'loi'), r.ppl.flatMap(p => p.don));
// nhắc
for (const [t, n] of [['2026-12-28T12:01', 1], ['2026-12-28T12:06', 1], ['2026-12-28T15:01', 2], ['2026-12-28T18:01', 3], ['2026-12-29T12:01', 3], ['2026-12-29T22:01', 4]]) { await gio(t); await cron(); const k = (await goi(QL, '/api/ntheo?n=' + encodeURIComponent('Giang'))), l = JSON.stringify(k).match(/đăng ký phép tháng 12/gi) || []; ok('Nhắc tới ' + t.slice(8) + ': ' + n + ' lần', l.length === n, l.length); }
ok('An đã đăng ký thì không bị nhắc', !(await tin(NV, /^(Đăng ký phép tháng|Lần nhắc cuối)/i)).length, await tin(NV, /phép/));
r = await goi(NV, '/api/b4/home'); ok('Trang Hôm nay của An có việc phép đã xong', r.phep && r.phep.don.length === 1, r.phep);
await gio('2026-12-30T08:01'); await cron();
r = await goi(NV, '/api/phep/dk', { ds: ['2026-12-31'] }); ok('08:00 ngày 30 khoá', /Đã khoá/.test(r.error), r); r = await goi(QL, '/api/phep/dk', { u: '90201', ds: ['2026-12-31'] }); ok('Quản lý cũng khoá', /Đã khoá/.test(r.error), r);
r = await may(V); ok('Khoá rồi máy không nhận việc', !r.don && !r.quet, r); ok('Báo tổng kết khi khoá', (await tin(QL, /Đã khoá đăng ký phép/)).length === 1);
await gio('2026-12-24T10:05'); console.log(hong ? 'HỎNG ' + hong : 'Đạt cả'); process.exit(hong ? 1 : 0);
