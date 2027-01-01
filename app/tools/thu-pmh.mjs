// Thử Phiếu mua hàng (không mạng, mã và tên bịa): node app/tools/thu-pmh.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { pmhRoutes, docMail, hetSau, hetCua } from '../src/pmh.js';
let ok = 0, sai = 0; const la = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { sai++; console.log('SAI ' + t + '\n  ra   ' + x + '\n  cần  ' + y); } };
const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../migrations/0048_pmh.sql', import.meta.url), 'utf8'));
const pre = (sql, a = []) => ({ bind: (...b) => pre(sql, b), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) || null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) });
const env = { DB: { prepare: s => pre(s) } }, KV = {}, MS = s => Date.parse(s + ':00+07:00');
let GIO = 0, AI, TIN = []; const That = Date; globalThis.Date = class extends That { constructor(...a) { a.length ? super(...a) : super(GIO); } static now() { return GIO; } }; const dat = s => { GIO = That.parse(s + ':00+07:00'); };
const R = pmhRoutes({ session: async (e, q, l) => { if (AI.level < (l || 0)) throw new Error('quyền'); return AI; }, body: async r => r, kvGet: async (e, k) => KV[k] === undefined ? null : KV[k], kvSet: async (e, k, v) => { KV[k] = v; }, fail: (s, m) => { throw new Error(m); }, staffNames: async () => ['An', 'Bi', 'Cam'], toQL: async (e, o) => TIN.push(o.title), ADMIN_SHOW: 'Thọ' });
const la_ = n => { AI = { role: 'staff', name: n, level: 0 }; }, ad = () => { AI = { role: 'admin', name: 'ADMIN', level: 2 }; }, goi = (k, b) => R['POST /api/pmh/' + k](env, b), man = () => R['GET /api/pmh'](env), tk = k => R['GET /api/pmh/tk'](env, null, new URL('https://x/?k=' + k)), hu = async (t, f, re) => { try { await f(); sai++; console.log('SAI ' + t + ': không chặn'); } catch (e) { if (re.test(e.message)) ok++; else { sai++; console.log('SAI ' + t + ': ' + e.message); } } };
const D = i => '01896SO2701' + String(i).padStart(7, '0');

/* hạn: 06:00 thứ 2 (01/01/2027 là thứ 6) */
la('thứ 6', hetSau(MS('2027-01-01T08:00')), MS('2027-01-04T06:00')); la('CN khuya', hetSau(MS('2027-01-03T23:59')), MS('2027-01-04T06:00')); la('thứ 2 05:59', hetSau(MS('2027-01-04T05:59')), MS('2027-01-04T06:00')); la('thứ 2 06:00', hetSau(MS('2027-01-04T06:00')), MS('2027-01-11T06:00')); la('mã ghi CN', hetCua('2027-01-03'), MS('2027-01-04T06:00'));

/* đọc mail */
const MAIL = 'Chào các siêu thị,\nNồi chiên 5L giá giờ vàng 990.000đ (giá gốc xem web)\nMáy xay: Philips\n1.290.000\nNgày 02/01/2027 : Mã Coupon 1 - dùng cho Nồi chiên 5L: AAAA2222\nNgày 01/01/2027 : Mã Coupon 2 - dùng cho Nồi chiên 5L: AAAA1112\nNgày 01/01/2027 : Mã Coupon 1 - dùng cho Nồi chiên 5L: AAAA1111\nNgày 01/01/2027 : Mã Coupon 1 - dùng cho Máy xay: Philips: BBBB1111\nNgày 01/01/2027 : Mã Coupon 1 - dùng cho\n  Quạt đứng: CCCC1111 Ngày 25/12/2026 : Mã Coupon 1 - dùng cho Quạt đứng: CCCC0000\nNgày 01/01/2027 : Mã Coupon 9 - dùng cho Quạt đứng\nLỗi APPOS: mã đã dùng thì báo lại';
const M = docMail(MAIL); la('đủ mã', M.ma.map(x => x.ma), ['AAAA2222', 'AAAA1112', 'AAAA1111', 'BBBB1111', 'CCCC1111', 'CCCC0000']); la('loại có dấu hai chấm', M.ma[3].loai, 'Máy xay: Philips'); la('giá', M.gia, { 'Nồi chiên 5L': 990000, 'Máy xay: Philips': 1290000, 'Quạt đứng': 0 }); la('dòng lỗi', M.loi.length, 1);
la('hướng dẫn không lộ mã', [/Lỗi APPOS: mã đã dùng/.test(M.hd), /AAAA|BBBB|CCCC/.test(M.hd)], [true, false]); la('mail thường', docMail('xin chào').ma, []); la('nhiều giá thì bỏ trống', docMail('Quạt 290.000 gốc 490.000\nNgày 01/01/2027 : Mã Coupon 1 - dùng cho Quạt: QQQQ1').gia, { Quạt: 0 });

/* nạp */
dat('2027-01-01T08:30'); ad(); la('trống', (await man()).loai, []); await R._cron(env); la('chưa 9 giờ', TIN, []); dat('2027-01-01T09:00'); await R._cron(env); await R._cron(env); la('thứ 6 báo 1 lần', TIN, ['Chưa có PMH tuần này']);
let P = await goi('doc', { text: MAIL }); la('xem trước', [P.moi, P.trung, P.cu, P.nLoi], [5, 0, 1, 1]); la('xem trước chưa ghi', db.prepare('SELECT COUNT(*) n FROM pmh').get().n, 0);
la('nạp', (await goi('nap', { text: MAIL, gia: P.ds.reduce((a, x) => (a[x.loai] = x.gia, a), {}), hd: P.hd })).moi, 5); la('không nạp trùng', (await goi('nap', { text: MAIL, gia: {}, hd: P.hd })).moi, 0); la('giữ giá cũ', (await man()).loai.map(x => [x.loai, x.gia, x.con]).sort(), [['Máy xay: Philips', 1290000, 1], ['Nồi chiên 5L', 990000, 3], ['Quạt đứng', 0, 1]]);
la_('An'); await hu('NV không nạp', () => goi('nap', { text: MAIL }), /quyền/); await hu('NV không xem thống kê', () => tk('tuan'), /quyền/);

/* lấy */
const N = 'Nồi chiên 5L'; await hu('mã đơn sai', () => goi('lay', { loai: N, don: '01896SO123' }), /11 số/); let r = await goi('lay', { loai: N, don: ' 01896so2701 0000001' }); la('cũ nhất trước', r.ma.ma, 'AAAA1111'); await hu('1 đơn 1 mã mỗi loại', () => goi('lay', { loai: N, don: D(1) }), /chỉ 1 mã/); la('loại khác thì được', (await goi('lay', { loai: 'Quạt đứng', don: D(1) })).ma.ma, 'CCCC1111'); await hu('hết mã', () => goi('lay', { loai: 'Quạt đứng', don: D(2) }), /Hết mã/);
la_('Bi'); const che = (await man()).ds.find(x => x.nv === 'An'); la('mã người khác bị che', [che.ma.includes('••••'), che.don.includes('••••'), che.xem], [true, true, false]); await hu('hoàn sai đơn', () => goi('hoan', { id: r.ma.id, don: D(9) }), /không khớp/);
la('hoàn đúng đơn', (await goi('hoan', { id: r.ma.id, don: D(1) })).man.loai.find(x => x.loai === N).con, 3); await hu('hoàn 2 lần', () => goi('hoan', { id: r.ma.id, don: D(1) }), /hoàn trả rồi/); la('mã hoàn cấp lại', (r = await goi('lay', { loai: N, don: D(3) })).ma.ma, 'AAAA1111');
r = await goi('dung', { id: r.ma.id, don: D(3), ghi: 'đã sử dụng' }); la('báo dùng thì đổi mã', r.ma.ma, 'AAAA1112'); await hu('báo lần 2', () => goi('dung', { id: db.prepare("SELECT id FROM pmh WHERE ma='AAAA1111'").get().id, don: D(3) }), /báo đã dùng trước/);
la_('An'); la('dùng chung cả đợt', (await goi('lay', { loai: N, don: D(4) })).ma.ma, 'AAAA2222'); la_('Bi'); r = await goi('dung', { id: db.prepare("SELECT id FROM pmh WHERE ma='AAAA1112'").get().id, don: D(3) }); la('hết mã để đổi', r.ma, null);

/* thống kê, hết đợt */
ad(); let T = await tk('tuan'); la('thống kê', T.ds.map(x => [x.nv, x.n, x.don, x.tien, x.hoan, x.bao]), [['An', 2, 2, 990000, 1, 0], ['Bi', 0, 0, 0, 0, 2]]); la('chưa lấy', T.khong, ['Bi', 'Cam']); la('tổng', [T.dung, T.tong], [2, 5]);
dat('2027-01-04T05:59'); la('trước 06:00 còn', (await man()).loai.length, 3); dat('2027-01-04T06:00'); la('06:00 thứ 2 ẩn hết', [(await man()).loai, (await man()).ds, (await man()).hd], [[], [], '']); await hu('không cấp mã quá hạn', () => goi('lay', { loai: 'Máy xay: Philips', don: D(8) }), /Chưa có PMH/); await hu('không hoàn sau đợt', () => goi('hoan', { id: 1, don: D(1) }), /không còn/);
la('tuần trước vẫn xem được', (await tk('truoc')).dung, 2); la('tháng này', (await tk('thang')).dung, 2); la('tháng trước', (await tk('thangt')).dung, 0); la('tuần mới trống', (await tk('tuan')).dung, 0); await hu('mail cũ', () => goi('nap', { text: MAIL }), /quá hạn/);
const SAU = 'Ngày 08/01/2027 : Mã Coupon 1 - dùng cho Loa: DDDD1111'; dat('2027-01-06T10:00'); await goi('nap', { text: SAU }); await hu('chưa tới ngày', () => goi('lay', { loai: 'Loa', don: D(8) }), /bắt đầu từ 08\/01/); TIN = []; dat('2027-01-08T09:05'); await R._cron(env); la('có mã rồi thì không báo', TIN, []); la('tới ngày thì lấy được', (await goi('lay', { loai: 'Loa', don: D(8) })).ma.nv, 'Thọ');
console.log(sai ? sai + ' SAI, ' + ok + ' đúng' : 'Đạt cả ' + ok); process.exit(sai ? 1 : 0);
