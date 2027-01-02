// Thử mục Nhà mới với file Vùng giả (không mạng, không đụng file thật): node app/tools/thu-nhamoi.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { nmRoutes, docTrang, dongTrong, canOf, sdtOf, cach, henLai } from '../src/nhamoi.js';

let ok = 0, sai = 0; const la = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { sai++; console.log('SAI ' + t + '\n  ra   ' + x + '\n  cần  ' + y); } };
/* giờ giả: dời Date theo NOW */
let NOW = Date.parse('2027-01-03T10:00:00+07:00'); const D0 = Date; globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(NOW); } static now() { return NOW; } }; const gio = s => { NOW = D0.parse(s + ':00+07:00'); };
const db = new DatabaseSync(':memory:'), mig = f => db.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8')); mig('0051_nhamoi.sql'); mig('0052_nhamoi_roadshow.sql'); mig('0053_nhamoi_vang.sql'); mig('0005_toroi.sql'); mig('0006_lich.sql');
db.exec('CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE props(k TEXT PRIMARY KEY, v TEXT)'); let DOC = 0;
const pre = (sql, a = []) => ({ bind: (...b) => pre(sql, b), all: async () => { DOC++; return { results: db.prepare(sql).all(...a) }; }, first: async () => { DOC++; return db.prepare(sql).get(...a) || null; }, run: async () => { DOC++; return { meta: { changes: Number(db.prepare(sql).run(...a).changes) } }; } });
const env = { DB: { prepare: s => pre(s), batch: async l => { for (const x of l) await x.run(); } } };
const kvGet = async (e, k) => (await env.DB.prepare('SELECT v FROM kv WHERE k=?').bind(k).first().then(r => r ? JSON.parse(r.v) : null)), kvSet = async (e, k, v) => { await env.DB.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, JSON.stringify(v)).run(); };
const Loi = class extends Error { constructor(m, st) { super(m); this.st = st; } }, QL = { role: 'admin', name: '', level: 2 }, AN = { role: 'staff', name: 'An', level: 0 }, BI = { role: 'staff', name: 'Bình', level: 0 }, MAI = { role: 'staff', name: 'Mai (Hãng A)', level: 0 }; let AI = QL, TIN = [], BAO = [];
const NV = ['An', 'Bình', 'Mai (Hãng A)', 'Trưởng']; db.prepare('INSERT INTO props VALUES(?,?)').run('STAFF', JSON.stringify(NV));
const R = nmRoutes({ session: async (e, q, lv) => { if (AI.level < (lv || 0)) throw new Loi('quyền', 403); return AI; }, body: async r => r, kvGet, kvSet, staffNames: async () => NV, fail: (st, m) => { throw new Loi(m, st); }, toQL: async (e, o) => { BAO.push(o); }, notify: async (e, o) => { TIN.push(o); } });
const goi = (ai, k, b = {}) => { AI = ai; return R[k](env, b, new URL('https://x/?gd=' + (b.gd || '') + '&id=' + (b.id || ''))); }, chan = async (t, fn, re) => { try { await fn(); sai++; console.log('SAI ' + t + ': không bị chặn'); } catch (e) { la(t, re.test(e.message) || e.message, true); } };

/* ---- Google giả: 1 file 2 trang, hành xử như API thật (giá trị RAW, ô trống cuối dòng bị cắt) ---- */
const SHOP = '1896 - ĐMM_DNA_NHS - 7 Lê Văn Hiến', NHAP = [['ĐÀ NẴNG'], ['Mỗi nhà'], ['Cột'], ['Shop', 'Ngày đi', 'Địa chỉ nhà (thôn/đường, xã/phường)', 'Link hình phát thư ngỏ combo', '4 số cuối SĐT chủ nhà', 'Nhà đang ở giai đoạn', 'Kết quả', 'Mã đơn hàng combo', 'Doanh thu mang lại (đ)', 'Ghi chú', 'Kiểm tra (tự động)', 'DM phúc tra', 'DM ghi chú'], ['Ví dụ: chọn shop', '02/01/2027', 'Thôn 3', 'Link hình', '0123']];
let QUYEN = 1, GHI = [], MO = [], XEN = null, UP = 0, GOOGLE = 0; const kt = r => { if (!r.slice(0, 10).some(x => x !== '' && x != null)) return ''; const t = NHAP.slice(5); return t.filter(x => x[0] === r[0] && x[4] === r[4]).length > 1 && t.find(x => x[0] === r[0] && x[4] === r[4]) !== r ? 'Trùng nhà' : 'Hợp lệ'; };
const doc = () => NHAP.map((r, i) => { if (i < 5) return r; const x = [...r]; while (x.length < 13) x.push(''); x[10] = kt(x.map(y => y ?? '')) && kt(r); while (x.length && (x[x.length - 1] === '' || x[x.length - 1] == null)) x.pop(); return x.map(y => y ?? ''); });
globalThis.fetch = async (u, o = {}) => {
  u = decodeURIComponent(String(u)); GOOGLE++; const j = (x, st = 200) => new Response(JSON.stringify(x), { status: st });
  if (/values:batchGet/.test(u)) return j({ valueRanges: [{ values: doc() }, { values: [['Shop'], ['TỔNG'], ['1528 - AKH'], [SHOP]] }] });
  if (/values:batchUpdate/.test(u)) { if (!QUYEN) return j({ error: 1 }, 403); const b = JSON.parse(o.body); la('ghi RAW', b.valueInputOption, 'RAW'); b.data.forEach(d => { const m = /^'Nhập Đà Nẵng'!([A-Z])(\d+)$/.exec(d.range), r = +m[2] - 1, c = m[1].charCodeAt(0) - 65; if (c > 9 || r < 5) { sai++; console.log('SAI ghi ra ngoài vùng cho phép ' + d.range); } while (NHAP.length <= r) NHAP.push([]); NHAP[r][c] = d.values[0][0]; GHI.push(d.range.split('!')[1]); }); if (XEN) { XEN(); XEN = null; } return j({}); }
  if (/\/values\//.test(u)) { const r = +/!A(\d+):/.exec(u)[1]; return j({ values: [doc()[r - 1] || []] }); }
  if (/\/permissions/.test(u)) { MO.push(/files\/([^/]+)/.exec(u)[1]); la('chỉ mở quyền xem', JSON.parse(o.body).role, 'reader'); return j({}); }
  if (/upload\/drive/.test(u)) return j({ id: 'ANH' + String(++UP).padStart(22, '0') }); if (/drive\/v3\/files\?fields/.test(u)) return j({ files: [{ id: 'FD' }] });
  throw new Error('gọi lạ ' + u);
};
db.prepare('INSERT INTO kv VALUES(?,?)').run('google_at', JSON.stringify({ t: 't', exp: 9e15 })); db.prepare('INSERT INTO props VALUES(?,?)').run('FOLDER_ID', JSON.stringify('GOC'));
await kvSet(env, 'pg_cfg', { 'Mai (Hãng A)': {} }); await kvSet(env, 'tk_ql', [{ n: 'Trưởng' }]);

/* hàm nhỏ */
la('sđt', ['0905 123 456', '+84905123456', '090512345'].map(sdtOf), ['0905123456', '0905123456', '']);
la('dòng trống đầu tiên bỏ qua ví dụ', dongTrong(docTrang(doc())), 5); la('đổi cột thì dừng', docTrang([['Shop', 'Ngày đi', 'Link hình']]), null);
la('chia theo ngày làm', [canOf({ b: '2027-01-08' }, { A: ['2027-01-02', '2027-01-04'] }, 'A', '2027-01-03'), canOf({ b: '2027-01-08', ct: { A: 5 } }, { A: ['2027-01-02', '2027-01-04'] }, 'A', '2027-01-03'), canOf({ b: '2027-01-08', ct: { A: 0 } }, { A: ['2027-01-02'] }, 'A', '2027-01-09')], [{ ct: 2, can: 1 }, { ct: 5, can: 3 }, { ct: 0, can: 0 }]);

/* chưa cài */
await chan('chưa cài đợt', () => goi(QL, 'GET /api/nm'), /Chưa cài/); la('chưa cài thì trang chủ trống', await R._mini(env, AN), null);
await kvSet(env, 'nm_cfg', { s: 'F', nhap: 'Nhập Đà Nẵng', th: 'Đà Nẵng', tu: '2027-01-01', a: '2027-01-02', b: '2027-01-08', c1: '2027-01-09', c2: '2027-01-20', c: '2027-01-27' });
db.prepare("INSERT INTO llv_mwg(day,user,name,cas,at) VALUES('2027-01-04','1','An','',1)").run();
let d = await goi(QL, 'GET /api/nm'); la('chỉ chia cho NV', d.nv.map(x => [x.n, x.ct, x.can]), [['An', 6, 2], ['Bình', 7, 2]]);
await chan('PG không vào', () => goi(MAI, 'GET /api/nm'), /nhân viên siêu thị/); la('PG chỉ biết đang có đợt', await R._mini(env, MAI), { pg: 1, ct: 2, chup: 0 });

/* NV báo nhà */
const up = async (ai, h, vt) => (await goi(ai, 'POST /api/nm/up', { img: 'data:image/jpeg;base64,' + btoa('anh'), h: h || '', vt: vt || '' })).id, H1 = 'a'.repeat(64);
const nha = (o = {}) => Object.assign({ day: '2027-01-03', dc: 'Lô 12 Hói Kiểng 18, Hòa Quý', ten: 'Chú Ba', sdt: '0905 110 123', gd: 'Xây thô', kq: 'Đang tư vấn', ghi: 'Cần 2 máy lạnh' }, o), luu = (ai, o) => goi(ai, 'POST /api/nm/luu', o);
const a1 = await up(AN, H1, '16.012345,108.251234,12'), v1 = await luu(AN, nha({ anh: a1 }));
la('nhà mới chờ duyệt', [v1.st, v1.nv, v1.vt, v1.sdt], ['cho', 'An', '16.012345,108.251234,12', '0905110123']);
la('báo quản lý 1 tin', [BAO.length, BAO[0].title], [1, '1 nhà mới chờ duyệt']); la('chưa duyệt thì file chưa có gì', GHI.length, 0);
await chan('hình dùng lại', () => up(BI, H1), /Hình này đã dùng/);
const a2 = await up(BI);
for (const [t, o, re] of [['thiếu hình', { anh: '' }, /Chụp hình/], ['hình của người khác', { anh: a1 }, /SĐT này|đã dùng/], ['trùng SĐT', {}, /An đã báo/], ['sđt thiếu số', { sdt: '0905' }, /10 số/], ['SĐT trong ghi chú', { sdt: '0905999888', ghi: 'gọi 0905 123 456' }, /đừng ghi SĐT/], ['ngày tương lai', { sdt: '0905999888', day: '2027-01-04' }, /Ngày đi/], ['hẹn thiếu ngày', { sdt: '0905999888', kq: 'Hẹn ngày chốt' }, /ngày hẹn/], ['chốt thiếu đơn', { sdt: '0905999888', kq: 'Đã chốt combo' }, /mã đơn/], ['chốt thiếu tiền', { sdt: '0905999888', kq: 'Đã chốt combo', don: '01896SO2701000001' }, /số tiền/]]) await chan(t, () => luu(BI, nha(Object.assign({ anh: a2 }, o))), re);
const v2 = await luu(BI, nha({ anh: a2, sdt: '0777770123', dc: '=Lô 5 Đa Phước 6, Khuê Mỹ', kq: 'Hẹn ngày chốt', hen: '2027-01-05' })); la('nhắc trùng 4 số cuối', v2.trung, 1); la('trong 1 giờ không báo thêm', BAO.length, 1);
la('NV chỉ thấy nhà mình', (await goi(AN, 'GET /api/nm')).ds.map(x => x.nv), ['An']); await chan('NV không mở nhà người khác', () => goi(AN, 'POST /api/nm/act', { id: v2.id, up: v2.up, a: 'xoa' }), /Không tìm thấy/);
await chan('NV không tự duyệt', () => goi(AN, 'POST /api/nm/act', { id: v1.id, up: v1.up, a: 'duyet' }), /Chỉ quản lý/);

/* duyệt → lên file, dòng người khác giữ nguyên */
NHAP.push(['1528 - AKH', 46389, 'Nhà shop khác', 'https://drive.google.com/file/d/KHAC00000000000000000000/view', '9999', 'Xây thô', 'Đang tư vấn']); const khac = JSON.stringify(NHAP[5]);
const act = async (ai, id, a, o) => { const v = (await goi(QL, 'GET /api/nm')).ds.find(x => x.id === id); return goi(ai, 'POST /api/nm/act', Object.assign({ id, up: v.up, a }, o)); };
let r = await act(QL, v1.id, 'duyet'); la('ghi vào dòng kế tiếp', [r.loi, r.dong, r.len, r.kt], ['', 7, 1, 'Hợp lệ']);
la('10 ô đúng mẫu, không có tên và SĐT đủ', NHAP[6], [SHOP, 46390, 'Lô 12 Hói Kiểng 18, Hòa Quý', 'https://drive.google.com/file/d/' + a1 + '/view', '0123', 'Xây thô', 'Đang tư vấn', , , 'Cần 2 máy lạnh'].map(x => x)); la('dòng shop khác giữ nguyên', JSON.stringify(NHAP[5]), khac); la('chỉ mở đúng hình đã duyệt', MO, [a1]);
r = await act(QL, v2.id, 'duyet'); la('trùng 4 số cuối: Vùng không tính, app hiện đúng', [r.dong, r.kt], [8, 'Trùng nhà']); la('ghi kèm ngày hẹn', NHAP[7][9], 'Hẹn 05/01, Cần 2 máy lạnh'); la('dấu = không thành công thức', NHAP[7][2], '=Lô 5 Đa Phước 6, Khuê Mỹ');
la('quản lý hết việc', (await R._mini(env, QL)), { ql: 1, n: 0, chua: 0, c: 2, ch: 0, ct: 13 });

/* cập nhật kết quả: chờ duyệt lại, chỉ sửa ô đã đổi; dòng bị xếp chỗ khác vẫn đúng */
gio('2027-01-04T10:00'); const cn = async (ai, id, o) => { const v = (await goi(QL, 'GET /api/nm')).ds.find(x => x.id === id); return luu(ai, Object.assign({}, v, { id, up: v.up }, o)); };
r = await cn(AN, v1.id, { kq: 'Đã chốt combo', don: '01896so2701000001', dt: 25000000 }); la('sửa xong về chờ duyệt', [r.st, r.len, r.dong], ['cho', 0, 7]); la('file giữ số cũ tới khi duyệt', NHAP[6][6], 'Đang tư vấn');
NHAP.splice(5, 0, ['1528 - AKH', 46390, 'Chèn thêm']); GHI = []; r = await act(QL, v1.id, 'duyet'); la('dòng bị đẩy xuống vẫn đúng', [r.dong, GHI], [8, ['G8', 'H8', 'I8']]); la('số chốt', NHAP[7].slice(6, 9), ['Đã chốt combo', '01896SO2701000001', 25000000]);
la('không đổi gì thì không chờ duyệt lại', (await cn(AN, v1.id, {})).giu, 1);
await cn(BI, v2.id, { kq: 'Không mua' }); NHAP[8][6] = 'Đang tư vấn'; r = await act(QL, v2.id, 'duyet'); la('người khác vừa sửa ô đó thì không đè', [/vừa có người sửa/.test(r.loi), NHAP[8][6], r.st, r.len], [true, 'Đang tư vấn', 'ok', 0]);
NHAP[8][6] = 'Hẹn ngày chốt'; r = await act(QL, v2.id, 'ghi'); la('ghi lại', [r.loi, r.len, NHAP[8][6], NHAP[8][9]], ['', 1, 'Không mua', 'Cần 2 máy lạnh']);

/* 2 người ghi trùng 1 dòng */
const v3 = await luu(AN, nha({ anh: await up(AN), sdt: '0911111111', day: '2027-01-04' })); XEN = () => { NHAP[9] = ['1528 - AKH', 46390, 'Shop khác ghi đè']; }; r = await act(QL, v3.id, 'duyet'); la('bị ghi đè thì không tính là xong', [/cùng dòng 10/.test(r.loi), r.len, r.st], [true, 0, 'ok']);
r = await act(QL, v3.id, 'ghi'); la('ghi lại sang dòng mới, không đụng dòng shop khác', [r.dong, NHAP[9][2]], [11, 'Shop khác ghi đè']);

/* trả lại, không có quyền sửa file */
const v4 = await luu(BI, nha({ anh: await up(BI), sdt: '0922222222', day: '2027-01-04' })); await chan('trả lại phải có lý do', () => act(QL, v4.id, 'tra', { ly: '' }), /cần sửa gì/); TIN = []; r = await act(QL, v4.id, 'tra', { ly: 'Chụp lại hình' }); la('báo đúng bạn', [TIN[0].staff, r.st], [['Bình'], 'tra']); la('bạn đó có việc sửa', (await R._mini(env, BI)).tra, [[v4.id, v4.dc]]); la('không tính vào số nhà', (await R._mini(env, BI)).c, 1);
await cn(BI, v4.id, {}); QUYEN = 0; r = await act(QL, v4.id, 'duyet'); la('không quyền: vẫn duyệt, chờ dán tay', [r.st, r.len, /Copy dòng/.test(r.loi), (await goi(QL, 'GET /api/nm')).sua], ['ok', 0, true, 0]);
const c = await goi(QL, 'GET /api/nm/dong'); la('dòng để dán', [c.n, c.t.split('\t').length, c.t.split('\t')[1], c.t.split('\t')[4]], [1, 10, '04/01/2027', '2222']);
const o = c.t.split('\t'); NHAP.push([o[0], 46391, ...o.slice(2)]); NHAP.at(-1)[11] = 'Sai'; NHAP.at(-1)[12] = 'Nhà đã ở'; BAO = []; TIN = []; await goi(QL, 'POST /api/nm/doc', {}); const w = (await goi(QL, 'GET /api/nm')).ds.find(x => x.id === v4.id); la('dán tay xong app nhận ra, thấy DM báo sai', [w.len, w.dong, w.dm, w.dmg], [1, 12, 'Sai', 'Nhà đã ở']); la('báo quản lý và bạn đó', [BAO.map(x => x.title), TIN.map(x => x.staff[0])], [['DM báo sai 1 nhà mới'], ['Bình']]); BAO = []; await goi(QL, 'POST /api/nm/doc', {}); la('không báo lại', BAO.length, 0); QUYEN = 1;
const iv = NHAP.findIndex(x => String(x[3]).includes(w.anh)); NHAP[iv] = []; await goi(QL, 'POST /api/nm/doc', {}); la('dòng bị xoá trên file', (await goi(QL, 'GET /api/nm')).ds.find(x => x.id === v4.id).dong, 0); await act(QL, v4.id, 'xoa'); la('xoá khỏi app', (await goi(QL, 'GET /api/nm')).ds.length, 3);

/* nhắc theo giờ */
const cr = async s => { gio(s); TIN = []; BAO = []; DOC = 0; GOOGLE = 0; await R._cron(env); return [TIN.map(x => x.staff[0] + ': ' + x.title), BAO.map(x => x.title)]; };
await cr('2027-01-05T10:30'); la('ngoài 4 mốc không đọc D1, không gọi Google', [DOC, GOOGLE], [0, 0]);
await cn(BI, v2.id, { kq: 'Hẹn ngày chốt', hen: '2027-01-06' }); await act(QL, v2.id, 'duyet');
la('9:00 nhắc hẹn', (await cr('2027-01-06T09:02'))[0], ['Bình: Hẹn chốt combo 1 nhà hôm nay']); la('lượt này không gọi Google', GOOGLE, 0);
la('17:00 nhắc bạn còn thiếu', (await cr('2027-01-06T17:00'))[0], ['An: Còn thiếu 2 nhà mới hôm nay', 'Bình: Còn thiếu 4 nhà mới hôm nay']);
la('21:00 tổng kết', (await cr('2027-01-06T21:03'))[1], ['Nhà mới: 3/13 nhà, chốt 1']); la('mỗi lượt dưới 50 truy vấn', DOC < 50, true);
la('sau 08/01 thôi nhắc tìm nhà', (await cr('2027-01-10T17:00'))[0], []); await cr('2027-01-28T21:00'); la('hết đợt tự ngừng', [BAO.length, GOOGLE, DOC], [0, 0, 1]); la('hết đợt trang chủ trống', await R._mini(env, AN), null);
gio('2027-01-05T10:00'); DOC = 0; await R._mini(env, AN); la('trang chủ chỉ 1 truy vấn', DOC, 1);

/* roadshow: chụp nhanh, quay lại sau */
const tr = (col, id, d) => db.prepare('INSERT OR REPLACE INTO tr_doc(col,id,ver,d) VALUES(?,?,1,?)').run(col, id, JSON.stringify(d)); [['s1', 'An'], ['s2', 'Bình'], ['s3', 'Mai']].forEach(([i, n]) => tr('staff', i, { name: n }));
la('đo khoảng cách', [cach('16.03,108.24', '16.03009,108.24') , cach('16.03,108.24', '16.03,108.24,9')], [10, 0]);
const thay = (ai, o) => goi(ai, 'POST /api/nm/thay', o), VT = '16.050000,108.250000,8';
const m0 = await up(MAI, '', VT); await chan('PG không có lịch chạy thì không chụp', () => thay(MAI, { anh: m0 }), /có lịch roadshow/);
tr('roadshow', 'dl1-2027-01-05', { dl: 'dl1', date: '2027-01-05', time: '15:30', areas: ['Khuê Mỹ'], staffIds: ['s2', 's3'] }); tr('roadshow', 'dl1-2027-01-07', { dl: 'dl1', date: '2027-01-07', time: '15:30', areas: ['Mỹ An'], staffIds: ['s1'] });
const so0 = (await goi(QL, 'GET /api/nm')).ds.length, c0 = (await R._mini(env, QL)).c; TIN = []; const t1 = await thay(MAI, { anh: m0 });
la('PG chụp, giao NV cùng buổi', [t1.nv, t1.dc, t1.gan], ['Bình', 'Nhà thấy lúc 10:00, vùng Khuê Mỹ', null]); la('báo NV được giao', TIN.map(x => x.staff[0]), ['Bình']); la('mã buổi, người thấy', (x => [x.st, x.rs, x.ai])((await goi(QL, 'GET /api/nm')).ds.find(x => x.id === t1.id)), ['thay', 'dl1-2027-01-05', 'Mai (Hãng A)']);
la('chưa tính vào số nhà', (await R._mini(env, QL)).c, c0); la('chưa vào chờ duyệt', (await R._mini(env, QL)).n, 0); la('NV có việc quay lại', (await R._mini(env, BI)).thay, [[t1.id, t1.dc, '2027-01-05', '']]);
const t2 = await thay(MAI, { anh: await up(MAI, '', '16.050050,108.250000,8') }); la('nhà cách 6 m thì nhắc trùng', [t2.gan.nv, t2.gan.m], ['Bình', 6]); la('trong ngày không báo lại', TIN.length, 1); la('PG đếm số đã chụp hôm nay', await R._mini(env, MAI), { pg: 1, ct: 2, chup: 2 }); await cr('2027-01-05T21:00'); la('21:00 quản lý thấy PG chụp mấy nhà', /PG chạy hôm nay chụp: Mai \(Hãng A\) 2\/2/.test(BAO[0].body), true); await cr('2027-01-07T21:00'); la('ngày PG không chạy thì không nhắc tới PG', /PG chạy/.test(BAO[0].body), false); gio('2027-01-05T10:00'); la('PG xem nhà mình chụp', (await goi(MAI, 'GET /api/nm/thay')).ds.length, 2);
await chan('không vị trí, không địa chỉ', async () => thay(AN, { anh: await up(AN) }), /Ghi địa chỉ/); await chan('SĐT trong địa chỉ', async () => thay(AN, { anh: await up(AN), dc: 'Lô 5 0905123456' }), /SĐT/); await chan('dùng lại ảnh của bạn khác', () => thay(AN, { anh: m0 }), /tải lên xong/);
const t3 = await thay(AN, { anh: await up(AN), dc: 'Lô 5 đường Thử, Hòa Hải' }); la('NV không có lịch chạy vẫn chụp nhanh được', [t3.nv, t3.dc], ['An', 'Lô 5 đường Thử, Hòa Hải']);
la('NV chỉ thấy buổi của mình', (await goi(AN, 'GET /api/nm')).rs.map(x => x.id), ['dl1-2027-01-07']); la('quản lý thấy mọi buổi', (await goi(QL, 'GET /api/nm')).rs.map(x => [x.id, x.w, x.n.length]), [['dl1-2027-01-05', 'Khuê Mỹ', 2], ['dl1-2027-01-07', 'Mỹ An', 1]]);
const cf = async (ai, id, o) => { const v = (await goi(QL, 'GET /api/nm')).ds.find(x => x.id === id); return luu(ai, nha(Object.assign({ id, up: v.up, day: '2027-01-05' }, o))); };
await chan('phải chụp hình mới', () => cf(BI, t1.id, { sdt: '0933333333' }), /Chụp hình lúc phát/); await chan('bạn khác không báo thay', async () => cf(AN, t1.id, { sdt: '0933333333', anh: await up(AN) }), /Không tìm thấy/); await chan('không duyệt nhà chưa quay lại', () => act(QL, t1.id, 'duyet'), /chờ duyệt/);
r = await cf(BI, t1.id, { sdt: '0933333333', anh: await up(BI, '', VT) }); la('quay lại xong thành nhà chờ duyệt, vẫn nhớ buổi', [r.st, r.rs, r.nv, (await R._mini(env, QL)).c], ['cho', 'dl1-2027-01-05', 'Bình', c0 + 1]);
r = await act(QL, t2.id, 'chuyen', { nv: 'An' }); la('chuyển bạn khác', [r.nv, (await R._mini(env, AN)).thay.length], ['An', 2]); await chan('NV không tự chuyển', () => act(AN, t2.id, 'chuyen', { nv: 'Bình' }), /Chỉ quản lý/); await chan('không chuyển cho PG', () => act(QL, t2.id, 'chuyen', { nv: 'Mai (Hãng A)' }), /bạn khác/); await act(AN, t3.id, 'xoa');
la('9:00 nhắc quay lại', (await cr('2027-01-07T09:01'))[0].filter(x => /Quay/.test(x)), ['An: Quay lại 1 nhà đang xây']); await cr('2027-01-07T21:00'); la('21:00 quản lý thấy nhà để lâu', /Cần quay lại 1 nhà, 1 nhà để từ 2 ngày/.test(BAO[0].body), true); await act(AN, t2.id, 'xoa'); await act(QL, t1.id, 'xoa'); la('dọn xong', (await goi(QL, 'GET /api/nm')).ds.length, so0); gio('2027-01-05T10:00');

/* chưa gặp chủ nhà */
const CC = { b: '2027-01-08', c: '2027-01-27' }, hl = (s, lam) => henLai(D0.parse(s + ':00+07:00'), CC, lam);
la('hẹn lại: sáng → chiều tối mai · chiều thứ 3 → sáng mai · chiều thứ 5 → thứ 7 · chiều thứ 7 → chủ nhật · mai OFF thì lùi', [hl('2027-01-05T09:00'), hl('2027-01-05T16:00'), hl('2027-01-07T16:00'), hl('2027-01-09T16:00'), hl('2027-01-05T09:00', ['2027-01-07']), hl('2027-01-27T09:00')], ['2027-01-06 chiều tối', '2027-01-06 buổi sáng', '2027-01-09 cuối tuần', '2027-01-10 cuối tuần', '2027-01-07 chiều tối', '2027-01-28']);
const xem = async id => (await goi(QL, 'GET /api/nm')).ds.find(x => x.id === id), vang = async (ai, id, o) => { const v = await xem(id); return goi(ai, 'POST /api/nm/vang', Object.assign({ id, up: v.up }, o)); };
const c1_ = (await R._mini(env, QL)).c, g1 = await thay(AN, { anh: await up(AN, '', VT) });
await chan('chưa chọn lý do', () => vang(AN, g1.id, {}), /vì sao/); await chan('lần đầu phải có hình để thư ngỏ', () => vang(AN, g1.id, { ly: 'khong' }), /để lại thư ngỏ/); await chan('chủ hẹn phải có ngày', () => vang(AN, g1.id, { ly: 'hen' }), /ngày chủ nhà hẹn/); await chan('SĐT thợ trong ghi chú', () => vang(AN, g1.id, { ly: 'tho', ghi: 'thợ 0905123456' }), /đừng ghi SĐT/); await chan('bạn khác không ghi thay', () => vang(BI, g1.id, { ly: 'tho' }), /Không tìm thấy/);
const ath = await up(AN, '', VT); r = await vang(AN, g1.id, { ly: 'tho', anh: ath, dc: 'Lô 30 Đa Phước 9, Khuê Mỹ', vt: '16.050100,108.250000' });
la('lần 1', [r.st, r.tho, r.anh === ath, r.dc, r.lai, JSON.parse(r.di).length, /tới lần 1, chưa gặp chủ: chỉ gặp thợ, đúng chỗ nhà, quay lại 06\/01 chiều tối/.test(r.ls[0])], ['thay', 1, true, 'Lô 30 Đa Phước 9, Khuê Mỹ', '2027-01-06 chiều tối', 1, true]);
la('chưa tới hẹn thì trang chủ không nhắc', (await R._mini(env, AN)).thay, []); la('không tính vào chỉ tiêu', (await R._mini(env, QL)).c, c1_);
await cr('2027-01-05T21:00'); la('21:00 báo lượt chưa gặp', /chưa gặp chủ: 1 lượt/.test(BAO[0].body), true); la('17:00 hôm hẹn nhắc ghé chiều tối', (await cr('2027-01-06T17:01'))[0].filter(x => /Chiều tối/.test(x)), ['An: Chiều tối nay ghé lại 1 nhà']); la('hôm hẹn có việc', (await R._mini(env, AN)).thay.length, 1);
r = await vang(AN, g1.id, { ly: 'khong', vt: '16.07,108.25' }); la('lần 2, đứng xa nhà thì ghi rõ', [r.lai, /đứng cách nhà 2,2 km/.test(r.ls[0])], ['2027-01-09 cuối tuần', true]); gio('2027-01-07T09:30');
r = await vang(AN, g1.id, { ly: 'hen', hen: '2027-01-09' }); la('lần 3 nhưng chủ đã hẹn thì vẫn giữ', [r.st, r.lai], ['thay', '2027-01-09 chủ hẹn']); r = await vang(AN, g1.id, { ly: 'khong' }); la('quá 3 lần thì thôi nhắc', [r.st, r.lai, JSON.parse(r.di).length], ['het', '', 4]); await chan('hết lượt', () => vang(AN, g1.id, { ly: 'khong' }), /đủ 3 lần/);
la('hết lượt: không còn trong việc', [(await R._mini(env, AN)).thay.length, (await R._mini(env, QL)).c], [0, c1_]);
r = await cf(AN, g1.id, { sdt: '0944444444', anh: ath }); la('chủ gọi lại vẫn báo được, dùng hình để thư ngỏ', [r.st, r.lai, r.anh === ath, (await R._mini(env, QL)).c], ['cho', '', true, c1_ + 1]); await chan('đã gặp thì không ghi chưa gặp', () => vang(AN, g1.id, { ly: 'khong' }), /đã báo gặp/);
await act(QL, g1.id, 'xoa'); gio('2027-01-05T10:00');

/* chia việc */
TIN = []; await goi(QL, 'POST /api/nm/chia', { nv: { An: { ct: 10, khu: 'Hòa Hải: Thổ Sơn 1' }, 'Bình': { ct: 0 } }, bao: 1 }); la('chỉ báo bạn được giao', TIN.filter(x => /tìm/.test(x.title)).map(x => x.staff[0] + ' ' + /tìm (\d+)/.exec(x.title)[1]), ['An 10']); la('khu hiện ở trang chủ', [(await R._mini(env, AN)).khu, (await R._mini(env, AN)).ct, (await R._mini(env, BI)).tim], ['Hòa Hải: Thổ Sơn 1', 10, 0]);
TIN = []; await goi(QL, 'POST /api/nm/chia', { nv: {}, pg: '3', bao: 1 }); la('báo PG đúng buổi của mình', TIN.filter(x => /Mai/.test(x.staff[0])).map(x => [x.title, /Buổi của bạn: 05\/01\./.test(x.body)]), [['Chạy roadshow nhớ chụp 3 nhà đang xây mỗi buổi', true]]); la('đổi số nhà PG', (await goi(QL, 'GET /api/nm')).pg, { n: ['Mai (Hãng A)'], so: 3, tu: '2027-01-02' }); gio('2027-01-09T10:00'); la('hết đợt tìm nhà thì PG hết phần', (await R._mini(env, MAI)).ct, 0); gio('2027-01-05T10:00'); await chan('số PG sai', () => goi(QL, 'POST /api/nm/chia', { nv: {}, pg: 'x' }), /PG chụp/);
await chan('NV không chia việc được', () => goi(AN, 'POST /api/nm/chia', {}), /quyền/);
console.log(sai ? sai + ' chỗ SAI, đạt ' + ok : 'Đạt cả ' + ok); process.exit(sai ? 1 : 0);
