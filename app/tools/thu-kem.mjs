// Thử phần tính của Kèm cặp (phân tích, đo thay đổi) bằng số giả: node app/tools/thu-kem.mjs → phải "Đạt cả"
import { tinhPT, doThayDoi, ban, layOf, DON } from '../src/kem.js';
import { addDays_ } from '../src/gas/core.js';
let loi = 0, n = 0; const la = (t, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { loi++; console.log('SAI ' + t + ': ' + JSON.stringify(a) + ' (đúng: ' + JSON.stringify(b) + ')'); } };
const gan = (t, a, b, e) => { n++; if (a == null || Math.abs(a - b) > (e || 0.3)) { loi++; console.log('SAI ' + t + ': ' + a + ' (đúng ~' + b + ')'); } };
/** Dựng lũy kế: moi(d) = số bán mỗi ngày {dt, bill, mon}; về 0 đầu tháng */
function luy(a, b, moi) { const o = {}; let c = null; for (let d = a; d <= b; d = addDays_(d, 1)) { if (!c || d.endsWith('-01')) c = { dt: 0, bill: 0, m: 0 }; const x = moi(d); c.dt += x[0]; c.bill += x[1]; c.m += x[2]; o[d] = { dt: c.dt, bill: c.bill, m: { 'Bảo hiểm tổng': [0, Math.round(c.m * 100) / 100] } }; } return o; }
const lam = d => ({ c: new Date(d + 'T00:00:00Z').getUTCDay() === 3 ? 'OFF' : 'W', ranges: [] });   // nghỉ mỗi thứ 4
const k = x => Object.assign({ ma: '1', mon: 'Bảo hiểm tổng', sl: 0, tu: '2027-01-11', den: '2027-01-24', so: 9, goc: {}, buoi: [] }, x);
const team = f => ({ 2: luy('2026-12-23', '2027-02-10', f), 3: luy('2026-12-23', '2027-02-10', f) });
const deu = d => [30, 5, 1];
// 1. bán gấp 3 trong lúc kèm, team không đổi → rõ
let C = Object.assign(team(deu), { 1: luy('2026-12-23', '2027-01-24', d => d < '2027-01-11' ? [20, 4, 0.2] : [24, 5, 0.7]) }), r = doThayDoi(k(), C, lam, '2027-01-25');
gan('trước', r.tr, 0.2 * 14 / 12 * 6); gan('trong', r.sau, 0.7 * 14 / 12 * 6); gan('tổng', r.v, 9.8); la('mức', r.muc, 'ro'); la('đà team', r.da, 1); la('đủ số cũ', r.uoc, undefined); la('số tuần', r.tuan.length, 4); gan('dt', r.dt[1], 24 * 7, 1); la('đủ ngày', [r.den, r.nl], ['2027-01-24', 12]);
// 2. cả team cùng tăng gấp 3 → chưa thấy khác
C = Object.assign(team(d => d < '2027-01-11' ? [30, 5, 1] : [60, 10, 3]), { 1: C[1] }); r = doThayDoi(k(), C, lam, '2027-01-25'); la('team cũng tăng', r.da > 2.5 && r.muc !== 'ro', true);
// 3. trước không bán được gì, giờ có → mới có
C = Object.assign(team(deu), { 1: luy('2026-12-23', '2027-01-24', d => [20, 4, d < '2027-01-11' ? 0 : 0.5]) }); la('từ 0 lên', doThayDoi(k(), C, lam, '2027-01-25').muc, 'moi');
// 4. mới 2 ngày → chưa đủ số; giữa kỳ chỉ có tuần 3
C[1] = luy('2026-12-23', '2027-01-12', deu); r = doThayDoi(k(), C, lam, '2027-01-13'); la('ít ngày', r.muc, 'it'); la('tuần 4 trống', r.tuan[3], null);
// 5. sau kèm 14 ngày: giữ được / về mức cũ
const sau = v => { C[1] = luy('2026-12-23', '2027-02-10', d => [20, 4, d < '2027-01-11' ? 0.2 : d <= '2027-01-24' ? 0.7 : v]); return doThayDoi(k(), C, lam, '2027-02-08').giu; };
la('giữ', [sau(0.7).muc, sau(0.7).xong], ['giu', 1]); la('giảm một phần', sau(0.4).muc, 'phan'); la('về cũ', sau(0.2).muc, 'cu');
// 6. tính qua đầu tháng (lũy kế về 0) và thiếu ngày giữa chừng
C[1] = luy('2026-12-23', '2027-01-10', () => [10, 2, 1]); delete C[1]['2026-12-31']; const b = ban(C, '1', '2026-12-28', '2027-01-03', layOf('@dt')); la('qua tháng', [b.v, b.ng.length], [60, 6]);
C[1] = luy('2026-12-23', '2027-01-24', d => [10, d < '2027-01-11' ? 1 : 3, 1]); la('cách mời khách', doThayDoi(k({ mon: DON }), C, lam, '2027-01-25').muc, 'ro');
C[1]['2027-01-24'] = Object.assign({}, C[1]['2027-01-24'], { m: { 'Bảo hiểm tổng hợp': [0, 24] } }); la('không có số bill cũ', ban({ 1: { '2027-01-01': {}, '2027-01-05': { bill: 9 } } }, '1', '2027-01-03', '2027-01-05', layOf(DON)), null);
// 7. phân tích: gợi ý môn hụt nhiều nhất, bỏ môn siêu thị đã về số; bạn quá ít đơn thì học mời khách
const ST = { soNV: 4, ngay: 25, tong: 31, mon: [['Tivi', 0, 500, 400], ['Bảo hiểm tổng', 0, 40, 200], ['Máy Lạnh', 1, 10, 40]] }, P = (ten, bill, a, c, e) => ({ day: '2027-01-25', d: { ten, dt: bill * 5, p: 80, dat: 1, n: 3, bill, bk: 70, tg: 1000, m: { Tivi: [0, a], 'Bảo hiểm tổng': [0, c], 'Máy Lạnh': [0, e] } } });
const A = tinhPT({ 1: P('A', 100, 5, 2, 8), 2: P('B', 110, 200, 30, 6), 3: P('C', 120, 100, 28, 7), 4: P('D', 20, 1, 0, 0) }, ST, m => 'ABCD'[m - 1], false), a = A.L[0];
la('môn của A', [a.yeu[0].n, a.yeu[0].gioi], ['Bảo hiểm', 'B']); la('không gợi ý Tivi', A.L.some(x => x.yeu.some(y => y.n === 'Tivi')), false); la('D học mời khách', [A.L[3].yeu[0].t, A.L[3].yeu[0].gioi], [DON, 'C']); la('mục tiêu nằm giữa', a.yeu[0].so > a.yeu[0].truoc && a.yeu[0].so <= Math.ceil((a.yeu[0].truoc + a.yeu[0].kyGiua) / 2), true); la('A mạnh', a.manh.length > 0, true);
console.log(loi ? loi + '/' + n + ' câu sai' : 'Đạt cả (' + n + ')'); process.exit(loi ? 1 : 0);
