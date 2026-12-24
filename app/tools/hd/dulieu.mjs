// Dữ liệu GIẢ cho máy thử hướng dẫn (tên, SĐT, số tiền đều bịa). node dulieu.mjs sql → in SQL nền · node dulieu.mjs api <url> → nạp phần còn lại qua API.
const NAY = '2026-12-24', MS = (d, g) => Date.parse(d + 'T' + (g || '00:00') + ':00+07:00'), q = s => s == null ? 'NULL' : typeof s === 'number' ? String(s) : "'" + String(s).replace(/'/g, "''") + "'";
const N = i => new Date(Date.parse(NAY + 'T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), dm = d => d.slice(8) + '/' + d.slice(5, 7), dmy = d => dm(d) + '/' + d.slice(0, 4);
const NV = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Khoa', 'Lan', 'Minh', 'Phúc'], PG = 'Mai', now = MS(NAY, '10:05'), ma = i => String(90101 + i);
const S = [], O = (t, c, ...v) => S.push(`INSERT OR REPLACE INTO ${t}(${c}) VALUES(${v.map(q).join(',')});`), kv = (k, v) => O('kv', 'k,v', k, JSON.stringify(v));

function sql() {
  O('props', 'k,v', 'STAFF', JSON.stringify(NV.concat(PG)));
  kv('pg_cfg', { [PG]: { hang: 'Hãng A' } }); kv('pgs_ct', { [PG]: 60 }); kv('gas_links', { pmh: 'https://example.com/phieu', kk: '', hd: 'https://example.com/hop-dong' });
  [['TOKADMIN', 'admin', 'ADMIN'], ['TOKNV', 'staff', 'An'], ['TOKPG', 'staff', PG], ['TOKLD', 'staff', 'Bình']].forEach(([t, r, n]) => O('sessions', 'token,role,name,created,last,read_id,ua', t, r, n, now, now, 0, 't'));
  // lịch: thứ 5 này An làm ca 2,3,5,6 (có ca 6 để gửi Cuối ca Kho)
  const CA = ['2,3,4', '4,5,6', '1,2,3', '2,3,5,6', '3,4,5', '1,2,3,4,5', '4,5,6', '', '2,3,4'];
  for (let i = -10; i < 11; i++) NV.forEach((n, j) => O('llv_mwg', 'day,user,name,full,dept,cas,at', N(i), ma(j), n, 'Nguyễn ' + n, 'BP All In One', i === 0 && !j ? '2,3,5,6' : CA[(i + 33 + j * 2) % 9], now));
  const PK = ['S', 'C', 'S', 'G', 'C', 'S', 'OFF']; for (let i = -10; i < 4; i++) { const d = N(i), w = (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7; O('llv_pg', 'week,name,day,kind,at,by', N(i - w), PG, d, PK[w], now, PG); }
  // Dashboard: đơn vị triệu
  const NG = [['Tivi', 62, 980], ['Tủ lạnh', 54, 860], ['Máy lạnh', 48, 720], ['Máy giặt', 40, 560], ['Điện thoại', 71, 690], ['Gia dụng', 130, 390]], T = [['Tivi', 'DT', 0, 980, 1200], ['Tủ lạnh, đông', 'DT', 1, 860, 1000], ['Máy lạnh', 'DT', 0, 720, 1100], ['Máy giặt', 'DT', 0, 560, 640], ['Điện thoại', 'SL', 1, 71, 110], ['Nồi cơm', 'SL', 0, 38, 60], ['Lọc nước', 'SL', 0, 22, 24], ['Quạt điều hòa', 'SL', 0, 9, 30], ['Loa, karaoke', 'DT', 0, 46, 60], ['Trả chậm', 'DT', 0, 410, 700], ['Phụ kiện', 'DT', 0, 32, 40], ['Bảo hiểm', 'SL', 0, 52, 50]];
  const D = (p, d) => O('dash_doc', 'path,d,at,del', p, JSON.stringify(d), now, 0), he = 31 / 23, cap = '2026-12-24T02:10:00.000Z', DT = [520, 610, 395, 470, 330, 560, 445, 505, 365], DAT = [6, 8, 3, 5, 2, 7, 4, 6, 3];
  D('meta/luyKeST', { dtqdLuyKe: 4200, duKienThang: 5661, pctHTTarget: 94, targetThang: 6000, quyThoiGian: { ngay: 23, tong: 31, pct: 74 }, denHetNgay: '23/12', capNhat: dmy(NAY) + ' 09:10', ngayDL: dmy(NAY), ngayConLai: 8, soNV: 9, targetMoiNV: 666.7, canMoiNgay: 225, soBill: 1240, soKhach: 2310, tyTrongTraCham: 31, pctHTLNQD: 91, monDat: 4, monCanDich: 4, monChuaDat: 4, monTong: 12, nganhHang: NG.map(x => [x[0], x[1], x[2], Math.round(x[2] / 42), Math.round(x[2] * 1.2)]), bangNV: cap });
  D('meta/thiDuaLuyKe', { rows: T.map(x => [x[0], x[1], !!x[2], x[3], x[4], Math.round(x[3] / x[4] * 1000) / 10, Math.round(x[3] / x[4] * he * 1000) / 10]), ngayConLai: 8, capNhat: cap });
  NV.forEach((n, i) => { D('nhanVien/' + ma(i), { ma: ma(i), ten: 'Nguyễn ' + n, hien: true, dt: DT[i], dtDuKien: Math.round(DT[i] * he), targetDT: 667, target: Math.round(DT[i] / 6.67), hang: i + 1, bill: 90 + i * 7, banKem: 1.4, nangSuat: 4.1, monDat: DAT[i], monTong: 12, capNhat: cap }); D('thiDuaNV/' + ma(i), { rows: T.map((x, k) => [x[0], k % 12 < DAT[i] ? 78 + (k * 7 + i * 3) % 30 : 12 + (k * 11 + i * 5) % 58]), capNhat: cap }); });
  const buoi = (d, gio, h) => ({ ngay: dmy(d), gio, tongDT: Math.round(196 * h), nganh: NG.map((x, i) => ({ ten: x[0], sl: Math.round(x[1] / 23 * h) || 1, dt: Math.round(x[2] / 23 * h), tt: 16, tb3t: 0 })), nv: NV.map((n, i) => ({ ma: ma(i), ten: 'Nguyễn ' + n, sl: 3 + i % 4, dt: Math.round(DT[i] / 23 * h * 10) / 10, tt: 11 })), ct: T.map((x, i) => ({ ten: x[0], loai: x[1], thucHien: Math.round(x[3] / 23 * h * 10) / 10, targetNgay: Math.round(x[4] / 31 * 10) / 10 })) });
  D('meta/baoCaoNgay', { cuoiNgay: buoi(N(-1), '21:50', 1.05), realtime: buoi(NAY, '09:55', 0.35) });
  for (let i = -23; i < 0; i++) { const h = 0.8 + ((i + 30) * 7 % 9) / 20, b = buoi(N(i), '21:50', h); kv('wk:' + N(i), { st: b.tongDT, nganh: Object.fromEntries(b.nganh.map(x => [x.ten, { dt: x.dt, sl: x.sl }])), nv: Object.fromEntries(b.nv.map((x, j) => [x.ma, { dt: Math.round(x.dt * (0.8 + (i * i + j) % 5 / 10)), sl: x.sl, ten: x.ten }])), ct: Object.fromEntries(b.ct.map(x => [x.ten, { th: x.thucHien, tg: x.targetNgay, loai: x.loai }])), tdnv: Object.fromEntries(NV.map((n, j) => [ma(j), { n: 12, dat: DAT[j] - (i < -9 ? 1 : 0), dk: 80 }])) }); }
  // công nợ, vi phạm, đơn PG
  kv('cn_cfg', { id: 'mau', gid: '0' });
  [['01896SO26120000001', 'An', 'Chị Hoa', 3490000, 27], ['01896SO26120000002', 'An', 'Anh Tú', 12900000, 14], ['01896SO26120000003', 'Chi', 'Cô Bảy', 890000, 40]].forEach(([m, n, k, no, g]) => O('cn_don', 'mdh,nv,nvt,khach,kho,no,xuat,gio,han,dau', m, n, n, k, '7 Lê Văn Hiến', no, now - g * 36e5, 1, now - g * 36e5 + 864e5, now - g * 36e5));
  kv('cn_moi', { ts: now - 36e5 });
  [[1, -1, 'tre', 'Trễ hạn', 'An', 'Share sáng nộp trễ'], [2, -4, 'loi', 'Vi phạm', 'Chi', 'Để quầy bừa']].forEach(([i, d, t, l, n, c]) => S.push(`INSERT INTO rows(sheet,d,c) VALUES('ViPham',${q(N(d))},${q(JSON.stringify([String(i), N(d), '12:05', t, l, n, c, 'Hệ thống', 'auto', '', '[]', '']))});`));
  [[N(-1), 'D1', 'An', 'chinh', 'Tủ lạnh', 'Tủ lạnh 200 lít', 5990000], [N(-1), 'D2', 'Chi', 'chinh', 'Máy giặt', 'Máy giặt 9 kg', 6490000], [NAY, 'D3', 'An', 'chinh', 'Tủ lạnh', 'Tủ lạnh 330 lít', 9990000]].forEach(([d, m, nv, lo, nh, t, g], i) => O('pg_don', 'ma,n,at,day,pg,nv,loai,nhom,ten,gia', m, 1, MS(d, '09:3' + i), d, PG, nv, lo, nh, t, g));
  // CVQL: đơn chưa gán, tiền NV giữ
  kv('cvql_don', { at: now, kho: '1896', list: [['01896SO26120000021', '14:00-16:00', '12 Lê Văn Hiến', 'An'], ['01896SO26120000022', '16:00-18:00', '45 Mỹ Đa Đông', 'Lan']].map((x, i) => ({ n: i + 1, code: x[0], gio: x[1], kx: '7 Lê Văn Hiến', addr: x[2], nvb: x[3] })), staff: NV.slice(0, 5).map((n, i) => ({ code: ma(i), name: 'Nguyễn ' + n, info: '' })) }); kv('cvql_seen', now);
  kv('cvql_tien', { at: now, total: 18300000, holders: [{ code: ma(0), name: 'Nguyễn An', amt: 11200000, app: 'An' }, { code: ma(3), name: 'Nguyễn Dũng', amt: 7100000, app: 'Dũng' }] });
  // tin nhắn khách (bịa)
  const C = (id, src, name, tin, xt) => { const t = tin.map((x, i) => [now - x[2] * 6e4, ...x]), l = t[t.length - 1], ch = l[1] === 'in'; O('chat_conv', 'id,src,uid,name,last_at,last_text,last_dir,last_in,wait_since,unread,st,assignee,phone,created', id, src, id.slice(3), name, l[0], l[2], l[1], t.filter(x => x[1] === 'in').pop()[0], ch ? l[0] : null, ch ? 1 : 0, (xt || {}).st || 'open', (xt || {}).nv || null, (xt || {}).dt || null, t[0][0]); t.forEach((x, i) => S.push(`INSERT OR IGNORE INTO chat_msg(conv,mid,dir,text,at,by_) VALUES(${[id, id + i, x[1], x[2], x[0], x[1] === 'in' ? null : 'An'].map(q).join(',')});`)); };
  C('fb:1', 'fb', 'Chị Hương', [['in', 'Chào shop', 14], ['in', 'Máy lạnh cho phòng 15 m² thì lấy loại nào em', 12]]); C('zl:2', 'zl', 'Anh Nam', [['in', 'Chiều nay giao máy giặt giúp anh nhé', 70], ['out', 'Dạ em báo giao trước 16 giờ cho mình ạ', 62]], { nv: 'An', dt: '0905000222' }); C('fb:3', 'fb', 'Cô Tâm', [['in', 'Cảm ơn em nhiều', 1500], ['out', 'Dạ em cảm ơn cô ạ', 1490]], { st: 'done' });
  // tờ rơi: 1 đợt, 1 roadshow
  const nid = n => 'nv' + (NV.indexOf(n) + 1); NV.forEach((n, i) => O('tr_doc', 'col,id,ver,d', 'staff', nid(n), now - 9e6 + i, JSON.stringify({ name: n, active: true, color: ['#2b59ff', '#0e9f8e', '#d97706', '#db2777', '#7c3aed', '#16a34a', '#0891b2', '#ea580c', '#475569'][i], createdAt: now - 9e8 }))); O('tr_doc', 'col,id,ver,d', 'staff', 'nvpg', now - 8e6, JSON.stringify({ name: PG, active: true, color: '#be185d', createdAt: now - 9e8 }));
  O('tr_doc', 'col,id,ver,d', 'campaigns', 'c1', now - 7e6, JSON.stringify({ name: 'Khuyến mãi Noel', start: N(-3), deadline: N(4), total: 1800, wards: ['Khuê Mỹ'], staffIds: NV.map(nid), mode: 'ca', plan: Object.fromEntries(['1', '2', '3', '4', '5', '6', '7'].map((no, i) => ['khue-my_' + no, { staff: nid(['An', 'An', 'An', 'Chi', 'Dũng', 'Lan', 'Minh'][i]), items: { m: 60 + i * 10 }, day: N([0, 1, 3, 0, 0, -1, 1][i]) }])), createdAt: now - 7e7, updatedAt: now - 7e6 }));
  O('tr_doc', 'col,id,ver,d', 'roadshow', 'r1', now - 6e6, JSON.stringify({ date: N(1), time: '16:00', areas: ['Khuê Mỹ'], km: 4, staffIds: ['An', 'Dũng', 'Lan'].map(nid), status: 'len', createdAt: now - 6e6 }));
  O('tr_doc', 'col,id,ver,d', 'lead', 'l1', now - 5e6, JSON.stringify({ name: 'Chị Thu', phone: '0905000333', needs: ['Máy lạnh'], staffId: 'nv1', at: now - 5e6, visit: true, ward: 'Khuê Mỹ' }));
  // xếp ca: 9 bạn nên hạ quân số
  kv('xc_cfg', { q: [5, 6], cungMin: [2, 3], off: 1, moc: 100, cung: ['An', 'Bình', 'Chi', 'Dũng', 'Giang'] });
  // cam kết
  kv('ck_cfg', { tu: '2026-12-01' });
  kv('kh_cfg', { folder: 'mau', ch: 'mau', tn: 'mau', ngoai: 'mau', trong: 'mau' });
  kv('chat_sec', { fb: { pageToken: 'mau', appSecret: 'mau', pageId: '1', pageName: 'ĐMX 07 Lê Văn Hiến' } });   // giả, chỉ để màn Tin nhắn hiện là đã kết nối
  // cam kết: kỳ thứ 2 đến thứ 5 (An chưa gửi, Chi + Giang đã gửi), kỳ trước Giang chưa đạt, chờ quản lý gặp
  const cm = L => L.map(([t, sl, dk, min, b]) => ({ t, n: t, sl, dk, min, b, gioi: 'Bình' })), CM = cm([['Máy lạnh', 0, 72, 12, 1], ['Quạt điều hòa', 1, 40, 2, 1], ['Nồi cơm', 1, 85, 3, 1]]), ck = (ky, den, n, yeu, st, dt, mon, x) => O('ck', 'ky,nv,ma,den,yeu,goi,han,st,dt,mon,viec,ly,at,kq,lan,ls', ky, n, ma(NV.indexOf(n)), den, yeu, JSON.stringify({ p: 74, dat: 3, n: 12, day: N(-4), nl: 4, tg: 667, dt: { min: 70, tb: 17, cu: 62 }, mon: CM, gioi: 'Bình' }), MS(NAY, '12:00'), st, dt, JSON.stringify(mon), JSON.stringify(st === 'cho' ? [] : ['Mời 10 khách mỗi ngày']), '', now - 1e8, JSON.stringify(x || {}), x ? x.lan : 0, '');
  const M1 = [{ t: 'Máy lạnh', n: 'Máy lạnh', sl: 0, so: 12 }];
  ck(N(-3), NAY, 'An', 'td', 'cho', null, []); ck(N(-3), NAY, 'Chi', 'ca', 'gui', 70, M1); ck(N(-3), NAY, 'Giang', 'dt', 'gui', 75, []);
  ck(N(-6), N(-4), 'Giang', 'dt', 'truot', 60, [], { dt: 44, mon: [], ngay: {}, dtOk: false, ok: [], lan: 1 }); ck(N(-6), N(-4), 'Chi', 'dt', 'dat', 50, [], { dt: 56, mon: [], ngay: {}, dtOk: true, ok: [], lan: 0 });
  kv('ck_mo', N(-3)); O('ck_xl', 'id,ky,nv,muc,lan,st,ngay,d,at,ls', 'CK1', N(-6), 'Giang', 1, 1, 'mo', NAY, '{}', now - 9e7, '');
  O('acct', 'name,role', 'Chi', 0); S.push(`INSERT OR REPLACE INTO pwreq(name,at,st) VALUES('Chi',${now - 6e5},0);`);
  S.push(`INSERT INTO gopy(at,who,anon,cat,body) VALUES(${now - 36e5},'Lan',0,'Khác','Cho thêm 1 bình nước ở kho ạ');`);
  // bot LINE
  S.push(`INSERT OR REPLACE INTO line_chat(id,type,name,last,test) VALUES('Cmau1','group','Nhóm thử',${now},1),('Cmau2','group','Nhóm cửa hàng',${now},0);`);
  NV.slice(0, 4).forEach((n, i) => O('line_user', 'uid,name,staff,perm,first,last', 'Umau' + i, n, n, i ? 0 : 1, now - 9e8, now));
  console.log(S.join('\n'));
}

async function api(U) {
  const P = async (tok, p, b) => { const r = await fetch(U + p, { method: b ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: b && JSON.stringify(b) }), j = await r.json().catch(() => ({})); if (!r.ok) console.log('LỖI', p, j.error); return j; }, A = 'TOKADMIN', V = 'TOKNV', gio = t => fetch(U + '/__gio?t=' + t);
  const cron = async () => { const r = await fetch(U + '/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*'); if (!r.ok) console.log('LỖI cron', r.status); };
  await gio(NAY + 'T10:05');
  await P(A, '/api/cca/cfg', { nguoi: { kho: ['An', 'Dũng', 'Khoa', 'Minh', 'Phúc'], tn: ['Chi', 'Giang', 'Lan'] } });
  await P(A, '/api/rpc', { fn: 'vsAdmSave', args: [{ rows: 12, cols: 9, base: [], groups: [{ t: 'Sàn, kệ', items: ['Sàn sạch, khô', 'Kệ không bụi'] }], zones: [['Khu tivi', 'An', [1, 1, 4, 5]], ['Khu tủ lạnh', 'Chi', [1, 6, 4, 4]], ['Khu máy lạnh', 'Dũng', [5, 1, 4, 5]], ['Gia dụng', 'Lan', [5, 6, 4, 4]], ['Quầy thu ngân', 'Giang', [9, 1, 4, 9]]].map(([name, p, c]) => ({ name, persons: [p], groups: [0], cells: [c] })) }] });
  for (const [m, t, g] of [['101', 'Tivi LED', 'Tivi'], ['102', 'Tivi OLED', 'Tivi'], ['201', 'Tủ lạnh', 'Tủ lạnh'], ['202', 'Tủ đông', 'Tủ lạnh'], ['301', 'Máy lạnh', 'Máy lạnh'], ['302', 'Quạt điều hoà', 'Máy lạnh']]) await P(A, '/api/kk/dm', { them: { ma: m, ten: t, nganh: g } });
  await P(A, '/api/xc/xep', { week: N(4) });
  const k = await P(A, '/api/kk/tao', { ngay: NAY, hanNgay: N(1), hanGio: '21:00', nhom: ['101', '102', '201', '202', '301', '302'], ghi: '' }); await P(A, '/api/kk/chia', { ky: k.id, map: { 101: 'An', 102: 'An', 201: 'Chi', 202: 'Lan', 301: 'An', 302: 'Minh' } });
  await P(A, '/api/qst/cfg', { tq: 'Lan' }); await P(A, '/api/qst/thu', { kieu: 'thang', muc: 'Thu khác', nd: 'Quỹ tháng 12', tien: 2500000, ht: 'tm', anh: [] }); await P(V, '/api/qst/chi', { kieu: 'ung', muc: 'Chi khác', nd: 'Mua nước lau sàn', tien: 120000, anh: [] }); await P(A, '/api/qst/thu', { kieu: 'thuong', muc: 'Thưởng thi đua', nd: 'Thưởng thi đua tivi', ky: '2026-12', han: N(5), rows: [{ nv: 'An', goc: 1000000, thue: 10 }] });
  for (const [n, t, d, g, m] of [['Giấy, bút', 'Giấy A4', 'Ram', 62000, 10], ['Giấy, bút', 'Bút bi', 'Cây', 4000, 0], ['Dụng cụ VS', 'Nước lau sàn', 'Chai', 35000, 5], ['Dụng cụ VS', 'Khăn lau', 'Cái', 12000, 0]]) await P(A, '/api/vpp/sp', { nhom: n, ten: t, dvt: d, gia: g, dm: m }); await P('TOKLD', '/api/vpp/sl', { sp: 1, sl: 2 });
  await P(V, '/api/snv/tao', { loai: 'km', mdh: '01896SO26120000011', ten: 'Chị Hoa', sdt: '0905000111', nd: 'Nợ 1 nồi cơm', ngay: NAY }); await P(V, '/api/snv/tao', { loai: 'gia', mdh: '01896SO26120000012', ten: 'Anh Tú', sdt: '0905000112', nd: 'Tủ lạnh', tu: N(-5) });
  await P(V, '/api/bg/luu', { id: '', lan: 0, sua: 0, kh: { ten: 'Chị Lan', sdt: '0905000113' }, sp: [{ ten: 'Máy lạnh Daikin Inverter 1 HP', gia: 11990000, giam: 10490000, sl: 1, km: ['Miễn phí giao hàng'] }], vt: ['ml'], toi: { ten: 'An', sdt: '0905000100' } });
  await P(A, '/api/dk/save', { d: { name: 'Lau kính mặt tiền', cyc: 'd', who: 'all', dl: '21:00', img: true }, on: true });
  await P(A, '/api/nsend', { title: 'Họp nhanh 8 giờ sáng mai', body: 'Mọi người có mặt đủ giúp nhé.', to: 'all' }); await P(A, '/api/nsend', { title: 'Chụp lại kệ trưng bày tivi', body: 'Gửi ảnh trước 20:00.', to: ['An', 'Bình'], due: '20:00', need_img: true });
  await P(A, '/api/gn', { name: 'An', loi: 'Tác phong', muc: 'nhac', note: 'Chưa đeo bảng tên', due: N(1) + ' 12:00', img: 1 });
  await P(A, '/api/ev/cfg', { name: 'Noel giá sốc', from: N(-4), to: N(7), tg: 3000, mt: 3300, wk: 140, td: 120, see: true });
  console.log('Đã nạp dữ liệu giả');
}
const [c, u] = process.argv.slice(2); c === 'api' ? await api(u) : sql();
