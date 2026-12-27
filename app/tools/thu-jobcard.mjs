// Thử phần Jobcard với Google Sheet giả (không mạng, không đụng sheet thật): node app/tools/thu-jobcard.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { jcRoutes, imeiOf, khoaOf, docBang, chu } from '../src/jobcard.js';

let ok = 0, sai = 0; const la = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { sai++; console.log('SAI ' + t + '\n  ra   ' + x + '\n  cần  ' + y); } };
const db = new DatabaseSync(':memory:'), mig = f => readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8');
db.exec(mig('0041_jobcard.sql')); db.exec('CREATE TABLE kv(k TEXT PRIMARY KEY, v TEXT); CREATE TABLE notifs(id INTEGER PRIMARY KEY, at INTEGER, kind TEXT, title TEXT, to_admin INTEGER); CREATE TABLE nstat(nid INTEGER, name TEXT)');
const pre = (sql, a = []) => ({ bind: (...b) => pre(sql, b), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) || null, run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...a).changes) } }) });
const env = { DB: { prepare: s => pre(s), batch: async l => { for (const x of l) await x.run(); } } };
const kvGet = async (e, k) => { const r = db.prepare('SELECT v FROM kv WHERE k=?').get(k); return r ? JSON.parse(r.v) : null; }, kvSet = async (e, k, v) => { db.prepare('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v)); };
await kvSet(env, 'google_at', { t: 'gia', exp: Date.now() + 9e6 });

/* 2 sheet giả, đúng bố cục thật */
const TRA = 'sheetTra_gia_0000000001', TL = 'sheetTl_gia_00000000002', S = {
  [TRA]: { mt: 1, v: [[], ['STT', 'JOBCARD', 'LOẠI JOBCARD', 'MODELL', 'IMEI', 'Mã kho hiện tại', 'KHO HIỆN TẠI', 'Phí Phải Thu KH', 'Thông tin xử lý CV', 'SỐ LẦN GỬI', 'TÌNH TRẠNG XỬ LÝ', 'GHI CHÚ'],
    [1, 'JDG000000000000001', 'Bảo hành hãng', 'Nồi chiên A', 0, 899, 'Kho khác', 0, 'KHÁCH ĐÃ NHẬN SẢN PHẨM', 'LẦN 2', '', ''],
    [2, 'JDG018960000000001', 'Sửa chữa dịch vụ', 'Bình đun B', 0, 1896, 'Kho mình', 150000, 'KHÁCH ĐÃ NHẬN SẢN PHẨM', 'LẦN 2', '', ''],
    [3, 'JDG018960000000002', 'Bảo hành hãng', 'Máy xay C (Imei)', 'IMGIA0001', 1896, 'Kho mình', 0, 'KHÁCH ĐÃ NHẬN SẢN PHẨM', 'LẦN 1', '', ''],
    [4, 'JDG018960000000003', 'Bảo hành hãng', 'Quạt D', '', 1896, 'Kho mình', 0, 'KHÁCH ĐÃ NHẬN SẢN PHẨM', 'LẦN 1', 'ĐÃ TRẢ KHÁCH', '']], ds: ['ĐÃ TRẢ KHÁCH', 'KHÁCH CHƯA NHẬN SẢN PHẨM'], cot: 'K' },
  [TL]: { mt: 1, v: [['SIÊU THỊ THAO TÁC'], ['1.', 'KHÁCH ĐÃ NHẬN LIÊN HỆ HỖ TRỢ HỦY THANH LÝ'], ['2.', 'SẢN PHẨM Ở SIÊU THỊ THÌ CHUYỂN KHO'], [], [], ['STT', 'JOBCARD', 'LOẠI JOBCARD', 'MODELL', 'IMEI', 'MÃ KHO SIÊU THỊ', 'KHO HIỆN TẠI', 'PHÍ', 'TÌNH TRẠNG XỬ LÝ', 'MÃ BILL VẬN CHUYỂN'],
    [1, 'JDG018960000000009', 'Sửa chữa dịch vụ', 'Lò vi sóng E', 'IMGIA0009', 1896, 'Kho mình', 0, '', ''],
    [2, 'JDG018960000000010', 'Sửa chữa dịch vụ', 'Ấm F', '', '01896', 'Kho mình', 0, '', '']], ds: ['ĐÃ TRẢ KHÁCH ', 'ĐÃ CHUYỂN KHO', 'Hủy Thanh Lý'], cot: 'I' }
};
let GHI = [], truocGhi = null, hong = null;
globalThis.fetch = async (u, o) => {
  u = decodeURIComponent(String(u)); const id = Object.keys(S).find(x => u.includes(x)), s = S[id], J = x => new Response(JSON.stringify(x));
  if (!s) return new Response('no', { status: 404 });
  if (hong) return new Response(hong, { status: +hong });
  if (u.includes('/drive/v3/files/')) return J({ modifiedTime: new Date(s.mt * 1000).toISOString() });
  if (u.includes('fields=sheets.properties')) return J({ sheets: [{ properties: { sheetId: 0, title: "Trang 'tính1" } }] });
  if (u.includes('dataValidation')) return J({ sheets: [{ data: [{ rowData: [{ values: [{ dataValidation: { condition: { type: 'ONE_OF_LIST', values: s.ds.map(x => ({ userEnteredValue: x })) } } }] }] }] }] });
  if (u.includes('values:batchUpdate')) { if (truocGhi) truocGhi(s); const b = JSON.parse(o.body); b.data.forEach(d => { const m = /!([A-Z])(\d+)$/.exec(d.range), r = s.v[+m[2] - 1]; r[m[1].charCodeAt(0) - 65] = d.values[0][0]; GHI.push([m[1] + m[2], d.values[0][0]]); }); s.mt++; return J({}); }
  return J({ values: s.v });
};
const cua = (id, ma) => S[id].v.find(r => r[1] === ma);

const Loi = class extends Error { constructor(m, st) { super(m); this.st = st; } }, TIN = []; let AI = { role: 'staff', name: 'An', level: 0 };
const R = jcRoutes({ session: async (e, q, lv) => { if (AI.level < (lv || 0)) throw new Loi('quyền', 403); return AI; }, body: async r => r, kvGet, kvSet, staffNames: async () => ['An', 'Bình', 'Mai'], fail: (st, m) => { throw new Loi(m, st); }, notify: async (e, n) => { TIN.push(n); }, toQL: async (e, n) => { TIN.push(Object.assign({ ql: 1 }, n)); } });
const act = b => R['POST /api/jc/act'](env, b), hu = async (t, fn, re) => { try { await fn(); sai++; console.log('SAI ' + t + ': không bị chặn'); } catch (e) { if (re.test(e.message)) ok++; else { sai++; console.log('SAI ' + t + ': ' + e.message); } } };
const anh = (id, by) => db.prepare('INSERT INTO jc_anh VALUES(?,?,0)').run(id, by), dong = id => db.prepare('SELECT * FROM jc WHERE id=?').get(id), QL = { role: 'admin', name: '', level: 2 }, AN = AI;
const doc = async () => { AI = QL; const r = await R['POST /api/jc/doc'](env, {}); AI = AN; return r.moi; };

la('IMEI', ['', '0', 0, '0,00E+00', '0.00E+00', 'MGWTO03125', '2409470072812134300656'].map(imeiOf), ['', '', '', '', '', 'MGWTO03125', '2409470072812134300656']);
la('khoá', [khoaOf('tl', 'ĐÃ TRẢ KHÁCH '), khoaOf('tl', 'Hủy Thanh Lý'), khoaOf('tra', 'khách chưa nhận sản phẩm'), khoaOf('tra', ''), khoaOf('tra', 'chữ lạ')], ['tra', 'huy', 'hen', '', 'khac']);
la('thiếu cột', docBang('tra', [['STT', 'JOBCARD', 'MODELL']]), null);
await kvSet(env, 'pg_cfg', { Mai: {} }); await kvSet(env, 'jc_cfg', { tra: { id: TRA, gid: 0 }, tl: { id: TL, gid: 0 } });
la('Cuối ca khi chưa có máy', await R._ds(env), { n: 0, ds: [] });
la('đọc lần đầu', await doc(), 4);
la('chỉ máy của mình', db.prepare('SELECT id,st FROM jc ORDER BY id').all().map(x => x.id + ':' + x.st), ['tl_JDG018960000000009:', 'tl_JDG018960000000010:', 'tra_JDG018960000000001:', 'tra_JDG018960000000002:', 'tra_JDG018960000000003:xong']);
la('chữ có IMEI', chu(dong('tra_JDG018960000000002')), 'JDG018960000000002 - Máy xay C (Imei) - IMGIA0001 - KHÁCH ĐÃ NHẬN SẢN PHẨM');
la('chữ không IMEI', chu(dong('tra_JDG018960000000001')), 'JDG018960000000001 - Bình đun B - KHÁCH ĐÃ NHẬN SẢN PHẨM');
la('Cuối ca đếm', (await R._ds(env)).n, 4);

AI = { role: 'staff', name: 'Mai', level: 0 }; await hu('PG', () => R['GET /api/jc'](env, {}), /nhân viên siêu thị/); AI = AN;
await hu('thiếu ảnh', () => act({ id: 'tra_JDG018960000000001', a: 'tra' }), /1 ảnh/);
await hu('ảnh lạ', () => act({ id: 'tra_JDG018960000000001', a: 'tra', anh: ['anhkhongco1234'] }), /chưa tải/);
la('chưa ghi gì', GHI, []);
anh('anhcuaan00001', 'An'); await act({ id: 'tra_JDG018960000000001', a: 'tra', anh: ['anhcuaan00001'] });
la('ghi đúng ô', GHI, [['K4', 'ĐÃ TRẢ KHÁCH']]); la('xong', [dong('tra_JDG018960000000001').st, dong('tra_JDG018960000000001').by_], ['xong', 'An']);
await hu('bấm lại', () => act({ id: 'tra_JDG018960000000001', a: 'tra', anh: ['anhcuaan00001'] }), /xử lý xong/);
await hu('ảnh dùng lại', () => act({ id: 'tra_JDG018960000000002', a: 'tra', anh: ['anhcuaan00001'] }), /Jobcard khác/);

GHI = []; await hu('hẹn không lý do', () => act({ id: 'tra_JDG018960000000002', a: 'hen' }), /vì sao/);
await act({ id: 'tra_JDG018960000000002', a: 'hen', ghi: 'Hẹn thứ 7' }); la('hẹn', GHI, [['K5', 'KHÁCH CHƯA NHẬN SẢN PHẨM'], ['L5', 'Hẹn thứ 7']]);
S[TRA].v.splice(2, 0, [0, 'JDG000000000000099', '', 'Máy chèn', 0, 899, '', 0, '', '', '', '']);   // sheet bị chèn dòng: vẫn phải ghi đúng máy
GHI = []; anh('anhcuaan00002', 'An'); await act({ id: 'tra_JDG018960000000002', a: 'tra', anh: ['anhcuaan00002'] }); la('chèn dòng vẫn đúng', GHI, [['K6', 'ĐÃ TRẢ KHÁCH']]);

GHI = []; anh('anhcuaan00003', 'An'); await hu('chuyển kho thiếu bill', () => act({ id: 'tl_JDG018960000000009', a: 'kho', anh: ['anhcuaan00003'] }), /mã bill/);
await act({ id: 'tl_JDG018960000000009', a: 'kho', anh: ['anhcuaan00003'], bill: '01896nb 26120009999' }); la('chuyển kho', GHI, [['I7', 'ĐÃ CHUYỂN KHO'], ['J7', '01896NB26120009999']]);
/* người khác đã chọn trong sheet: không ghi đè */
GHI = []; cua(TL, 'JDG018960000000010')[8] = 'Hủy Thanh Lý'; anh('anhcuaan00004', 'An');
await hu('không ghi đè', () => act({ id: 'tl_JDG018960000000010', a: 'tra', anh: ['anhcuaan00004'] }), /giữ nguyên/); la('không ghi', [GHI, dong('tl_JDG018960000000010').kq], [[], 'huy']);
la('hết thì về 0', await R._ds(env), { n: 0, ds: [] });

AI = QL; GHI = []; await act({ id: 'tl_JDG018960000000009', a: 'lai', ghi: 'Chọn nhầm' }); AI = AN;
la('làm lại', [GHI, dong('tl_JDG018960000000009').st], [[['I7', ''], ['J7', '']], '']);
/* đúng lúc ghi thì sheet đổi dòng: phát hiện, báo quản lý, không tính xong */
truocGhi = s => { s.v.splice(6, 0, [0, 'JDG000000000000077', '', 'Chen ngang', 0, 899, '', 0, '', '']); truocGhi = null; }; TIN.length = 0; anh('anhcuaan00005', 'An');
await hu('lệch dòng lúc ghi', () => act({ id: 'tl_JDG018960000000009', a: 'huy', anh: ['anhcuaan00005'] }), /đổi dòng/); la('chưa xong', [dong('tl_JDG018960000000009').st, TIN.length, TIN[0].ql], ['', 1, 1]);
hong = '403'; await hu('không có quyền sửa', () => act({ id: 'tl_JDG018960000000009', a: 'huy', anh: ['anhcuaan00005'] }), /403|quyền/); hong = null; la('vẫn chưa xong', dong('tl_JDG018960000000009').st, '');
S[TL].ds = ['Khác']; await hu('mất lựa chọn', () => act({ id: 'tl_JDG018960000000009', a: 'huy', anh: ['anhcuaan00005'] }), /không còn lựa chọn/);

/* đồng bộ: sheet xoá trống thì mở lại, máy biến mất thì thôi, đang dán lại (trống) thì không coi là hết */
db.exec('UPDATE jc SET at=at-600000 WHERE at>0'); cua(TRA, 'JDG018960000000001')[10] = ''; S[TRA].mt++; la('mở lại', [await doc(), dong('tra_JDG018960000000001').st, dong('tra_JDG018960000000001').anh], [1, '', '[]']);
S[TRA].v.splice(S[TRA].v.indexOf(cua(TRA, 'JDG018960000000001')), 1); S[TRA].mt++; await doc(); la('biến mất', dong('tra_JDG018960000000001').st, 'het');
const L = S[TL].v; S[TL].v = L.slice(0, 6); S[TL].mt++; await hu('đang dán lại', doc, /trống|dán lại/); la('giữ nguyên', dong('tl_JDG018960000000009').st, ''); S[TL].v = L;
AI = QL; await act({ id: 'tl_JDG018960000000009', a: 'gan', den: 'Bình' }); la('giao', [dong('tl_JDG018960000000009').nv, TIN.at(-1).staff], ['Bình', ['Bình']]); await hu('giao PG', () => act({ id: 'tl_JDG018960000000009', a: 'gan', den: 'Mai' }), /phụ trách/);
la('việc của tôi', [(await R._mini(env, { role: 'staff', name: 'Bình', level: 0 })).m, (await R._mini(env, { role: 'staff', name: 'An', level: 0 })).m, await R._mini(env, { role: 'staff', name: 'Mai', level: 0 })], [1, 0, null]);
await hu('link sai', () => R['POST /api/jc/cfg'](env, { loai: 'tl', link: 'abc' }), /đúng link/);
console.log(sai ? sai + ' SAI, ' + ok + ' đạt' : 'Đạt cả ' + ok); process.exit(sai ? 1 : 0);
