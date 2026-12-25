// Bot LINE · bộ câu thử theo kiểu quản lý hay nhắn. App tự chấm bằng AI thật khi DE_VER tăng (8 câu / phút, trong cron 1 phút), kết quả ở kv line_de {v, i, sai: [{q, can, ra}]}.
// Gặp câu bot hiểu sai thì thêm 1 dòng [câu, cần ra] rồi tăng DE_VER. "cần ra" là vài ô của kết quả, là hàm, hoặc mảng nhiều cách đều đúng.
import { hieu } from './tn.js';
import { chac, docCau, hieuCau } from './doc.js';
import { nowInfo_ } from '../gas/core.js';
export const DE_VER = 5;
/** Câu phải suy nghĩ: app tự hỏi bằng số thật khi DE_VER tăng (1 câu / phút), câu trả lời ghi ở kv line_tl để đọc lại xem có đúng, có gọn không */
export const TL = ['Sao hôm nay thấp vậy?', 'Vũ dạo này sao rồi?', 'Muốn về đích tháng thì phải đẩy gì?', 'ai cần kèm thêm', 'hôm nay có ổn không em', 'Ai bán Sim tốt mà Điện tử yếu?', 'Mai ai đi làm mà đang dưới 80%?', 'tuần này sao thấp hơn tuần trước', 'cuối tuần này nên chuẩn bị gì', 'Linh với Vũ ai đáng lo hơn'];
const tag = (to, chu) => o => (o.k === 'tag' || o.k === 'gui') && JSON.stringify(o.to) === JSON.stringify(to) && (!chu || String(o.nd).toLowerCase().indexOf(chu) >= 0), xem = cd => ({ k: 'xem', cd }), viec = (ten, chu) => o => ((o.k === 'lenh' && o.key === 'giao' && (JSON.stringify(o.tg) === JSON.stringify(ten) || !o.tg)) || ((o.k === 'tag' || o.k === 'gui') && JSON.stringify(o.to) === JSON.stringify(ten)) || (o.k === 'nhac' && JSON.stringify(o.ten) === JSON.stringify(ten))) && JSON.stringify(o).toLowerCase().indexOf(chu) >= 0;
const tb = chu => [{ k: 'lenh', key: 'trienkhai' }, tag('all', chu)], doi = ten => ({ k: 'doi', ten });
export const MONS = ['Điện thoại OPPO', 'Tivi TCL', 'CE Samsung', 'Bảo hiểm NCC', 'Bảo hiểm tổng', 'Đèn NLMT', 'Điện thoại Vivo & Realme', 'Laptop', 'Vay tiền mặt & Mở thẻ', 'Tablet & Điện thoại Android', 'Loa', 'Máy lọc nước', 'Đồng hồ & Smartwatch', 'Trả chậm Home Credit', 'Máy Lạnh', 'Sim + VAS', 'Trả chậm (Không tính HC) & Ví trả sau', 'Điện tử', 'Máy giặt, Máy sấy, Máy rửa chén', 'Hút bụi / Máy Lọc KK / Hút Ẩm / Tạo Ẩm', 'Tủ lạnh, Tủ đông, Tủ mát'];
const mm = (t, op) => o => o.k === 'mon' && [].concat(o.mon).indexOf(t) >= 0 && (!op || o.op === op);
const ds = (o, i) => ((o && o.ds) || [])[i] || {}, tlc = o => o.k === 'chuoi' && !!o.tl, viec2 = (a, b) => o => o.k === 'chuoi' && !o.tl && a(ds(o, 0)) && b(ds(o, 1)), laLoi = n => x => x.k === 'lenh' && x.key === 'loi' && JSON.stringify(x).indexOf(n) >= 0, laGiao = n => x => (x.k === 'lenh' && x.key === 'giao' || x.k === 'tag') && JSON.stringify(x).indexOf(n) >= 0;
export const DE = [
  // 4.89: suy nghĩ từ số liệu, nhiều điều kiện, nhiều việc, việc trong app
  ['sao nay ế vậy em', tlc], ['đánh giá Vũ giúp anh', tlc], ['tối nay làm sao kéo thêm số', tlc], ['tình hình tháng này căng không em, nên tập trung vào đâu', tlc], ['ai cần kèm thêm', tlc], ['so với hôm qua thì sao mà tụt dữ vậy', tlc],
  ['Ai bán Sim tốt mà Điện tử yếu?', o => o.k === 'chuoi' && !!o.chung && ds(o, 0).k === 'mon' && ds(o, 1).k === 'mon' && ds(o, 0).op === '>' && ds(o, 1).op === '<'], ['Sim với Vivo bạn nào yếu cả hai', o => o.k === 'chuoi' && !!o.chung && o.ds.length === 2 || o.k === 'mon' && o.mon.length === 2],
  ['mai ai đi làm mà đang dưới 80% thì nhắc giúp anh cố lên', o => o.k === 'chuoi' && !!o.chung && o.ds.length === 3 && ['tag', 'gui', 'nhac'].indexOf(ds(o, 2).k) >= 0],
  ['ghi lỗi Vũ đi trễ, giao Linh lau kho trước 22h', viec2(laLoi('Vũ'), laGiao('Linh'))], ['giao Danh dọn kho với giao Hạnh lau kính trước 22h', viec2(laGiao('Danh'), laGiao('Hạnh'))], ['doanh số hôm nay sao rồi, nhắc mấy đứa nộp tiền luôn', o => o.k === 'chuoi' && ds(o, 1).k === 'nhac' && ds(o, 1).cd === 'quy'],
  ['Ai dưới 100% Sim thì tag giải trình trước 22h, trễ thì ghi lỗi', o => o.k === 'mon' && !!o.doi && !!o.phat && !!o.due], ['hôm nay ai dưới 50% thì phải giải trình trước 22h, không trả lời ghi lỗi', o => (o.k === 'loc' && !!o.doi || o.k === 'chuoi') && JSON.stringify(o).indexOf('"phat":1') > 0],
  ['sáng mai nhắc Hiền gọi khách bảo hành', o => o.k === 'hen' && o.to[0] === 'Hiền' && / 0[789]:/.test(o.luc)], ['8h tối nhắn ca tối tắt đèn bảng hiệu', o => o.k === 'hen' && o.to === 'toi' && / 20:00$/.test(o.luc)], ['mai để Linh trực mxh thay Vũ nha', { k: 'truc', ten: ['Linh'] }], ['Đơn công nợ 688575 giao Vinh theo', { k: 'giaono', ten: ['Vinh'] }],
  ['cho Nhi nghỉ thứ 5 tuần sau', { k: 'off', ten: ['Nhi'] }], ['nhóm kiểm kê của Vũ chuyển qua cho Danh', { k: 'ckk', tu: 'Vũ', ten: ['Danh'] }], ['ai chưa chấm công', xem('chamcong')], ['bạn nào chưa đọc tin app', xem('doctin')], ['Ai chưa nộp Cuối ca thì nhắc, xong báo lại anh', { k: 'nhac', cd: 'cuoica', bao: 1 }],
  // gọi, tag người
  ['tag giúp anh ca chiều dọn rạp', tag('toi', 'dọn rạp')], ['tag ca sáng ra phụ xuống hàng', tag('sang', 'xuống hàng')], ['kêu mấy đứa ca tối lau kính trước cửa giúp anh', tag('toi', 'lau kính')], ['gọi Vũ với Linh lên phòng họp', tag(['Vũ', 'Linh'], 'phòng họp')],
  ['ca chiều kéo loa ra ngoài nha em', tag('toi', 'loa')], ['ca sáng nay đổ rác chưa thấy, đổ giúp anh', tag('sang', 'đổ')], ['mấy bạn đang làm ra dẹp xe giúp anh', tag('now', 'xe')], ['cả nhà mai đi sớm 15 phút nha', tag('all', 'sớm')],
  ['pg hôm nay đứng đúng quầy giúp anh', tag('pg', 'quầy')], ['ai rảnh ra thu ngân phụ khách với', tag('now', 'thu ngân')], ['tag Hạnh kiểm tra lại giá tủ lạnh', viec(['Hạnh'], 'giá tủ lạnh')], ['nhắn ca tối là 21h họp nhanh ở quầy', tag('toi', 'họp')],
  ['báo ca chiều chuẩn bị roadshow 16h', tag('toi', 'roadshow')], ['bảo Nhung với Hiền đổi lại bảng giá máy giặt đi em', viec(['Nhung', 'Hiền'], 'bảng giá')], ['em kêu Vinh gọi lại cho anh', viec(['Vinh'], 'gọi lại')], ['ca tối nhớ tắt đèn bảng hiệu nha mấy đứa', tag('toi', 'tắt đèn')],
  // giao, nhắc
  ['Vũ lau tủ mát trước 6h tối nay nha', viec(['Vũ'], 'lau tủ mát')], ['giao Linh dán lại tem giá máy lọc nước, xong trước 22h', viec(['Linh'], 'tem giá')], ['kêu Danh dọn kho phía sau, xong chụp hình gửi anh', viec(['Danh'], 'dọn kho')], ['nhắc mấy đứa nộp tiền đi', { k: 'nhac', cd: 'quy' }],
  ['nhắc công nợ', { k: 'nhac', cd: 'congno' }], ['ai chưa share thì nhắc giúp anh', { k: 'nhac', cd: 'baocao' }], ['nhắc Nhi mang thẻ tên', viec(['Nhi'], 'thẻ tên')], ['nhắc kiểm kê giúp anh', { k: 'nhac', cd: 'kiemke' }],
  // ghi lỗi
  ['Vũ lỗi đi trễ', { k: 'lenh', key: 'loi' }], ['ghi lỗi Linh không mặc đồng phục', { k: 'lenh', key: 'loi' }], ['sáng nay Danh đi trễ 20 phút, ghi lại giúp anh', o => o.k === 'lenh' && (o.key === 'loi' || o.key === 'nhac' || o.key === 'tre')], ['Vinh bỏ quầy đi ra ngoài, ghi lỗi nhé', { k: 'lenh', key: 'loi' }],
  ['tháng này Vũ trễ mấy lần rồi', { k: 'dem', ten: ['Vũ'] }], ['ai bị ghi lỗi tuần này', xem('vipham')], ['Hạnh có vi phạm gì không', xem('vipham')],
  // giải trình
  ['hôm nay ai dưới 100% phản hồi cho anh', { k: 'loc', op: '<', so: 100, doi: 1 }], ['Vũ nói anh nghe sao hôm nay thấp vậy', doi(['Vũ'])], ['Linh với Danh giải trình vì sao chưa có đơn máy lạnh', doi(['Linh', 'Danh'])], ['mấy đứa đang giữ tiền giải thích anh nghe', { k: 'xem', cd: 'quy', doi: 1 }],
  ['ai bán thấp nhất hôm nay nói lý do giúp anh', { k: 'loc', op: 'bot', doi: 1 }],
  // thông báo
  ['thông báo: mai kiểm kê toàn siêu thị, hạn 17h', tb('kiểm kê')], ['CTKM máy lạnh Daikin giảm 2 triệu tới hết 31/12, các bạn nắm kỹ để tư vấn khách. Hạn 22h', tb('daikin')], ['tạo giúp anh thông báo quy trình trả góp mới, đọc kỹ', tb('trả góp')], ['triển khai chương trình thu cũ đổi mới từ mai', tb('thu cũ')],
  // xem số
  ['nay bán sao rồi em', xem('realtime')], ['doanh số hôm nay', [xem('realtime'), { k: 'loc', d: 'nay' }]], ['tháng này siêu thị được bao nhiêu phần trăm rồi', xem('doso')], ['tình hình hôm nay có gì gấp không', xem('homnay')], ['tiền nong mấy đứa sao rồi', xem('quy')], ['ai còn ôm tiền chưa nộp', xem('quy')],
  ['còn đơn nào nợ tiền không', xem('congno')], ['đơn nào chưa có ai giao', xem('don')], ['có khách nào nhắn mà chưa trả lời không', xem('khach')], ['hôm nay ai nghỉ', xem('lich')], ['chiều nay ai làm', xem('lich')], ['lịch làm việc của cả team', xem('lich')], ['mai ca sáng có ai', xem('lich')],
  ['tuần sau Vũ làm ca gì', xem('lich')], ['Vũ hôm nay bán được nhiêu', { k: 'nv', ten: ['Vũ'] }], ['xem giúp anh Linh tháng này chạy số tới đâu', { k: 'nv', ten: ['Linh'] }], ['ai đang bán tốt nhất hôm nay', [{ k: 'loc', op: 'top' }, xem('realtime')]], ['3 bạn thấp nhất tháng này', { k: 'loc', d: 'thang', op: 'bot', so: 3 }],
  ['hôm qua bán thế nào', { k: 'loc', d: 'qua' }], ['tối nay dự kiến về được bao nhiêu', xem('toinay')], ['còn thiếu bao nhiêu nữa mới đạt hôm nay', xem('conthieu')], ['ngành nào đang yếu', xem('nganh')], ['môn nào cần đẩy', xem('monday')], ['so Vũ với Linh giúp anh', xem('soban')], ['tuần này so tuần trước sao', xem('tuan')],
  ['tuần này ai bán nhiều nhất', xem('nhieungay')], ['event chạy tới đâu rồi', xem('event')], ['pg nào chưa có đơn', xem('pg')], ['vệ sinh hôm nay ai chưa làm', xem('baocao')], ['ai trực mxh hôm nay', xem('phancong')], ['cuối ca hôm qua gửi đủ chưa', xem('cuoica')], ['kiểm kê tới đâu rồi', xem('kiemke')], ['tờ rơi hôm nay phát được chưa', xem('toroi')],
  ['quỹ siêu thị còn bao nhiêu', xem('quyst')], ['ai chưa nắm thông báo', xem('danam')], ['có đơn off nào chờ anh duyệt không', xem('duyet')], ['trong nhóm ai im lặng nhất', xem('tuongtac')], ['thi đua chi tiết nhân viên', xem('ctnv')], ['thi đua siêu thị luỹ kế', xem('tdst')], ['thi đua ST tháng này đạt mấy môn rồi', xem('tdst')], ['ảnh realtime', { k: 'lenh', key: 'anh' }], ['mấy đứa có góp ý gì mới không', xem('gopy')], ['báo giá tháng này chốt được mấy cái', xem('bg')],
  // hỏi theo tên môn thi đua (câu thật của anh 25/12)
  ['ai chưa về Điện Tử', mm('Điện tử', '<')], ['ai chưa về Vivo và Realme', mm('Điện thoại Vivo & Realme', '<')], ['chi tiết Điện Tử, bạn nào dứoi 100%', mm('Điện tử', '<')], ['gửi anh luỹ kế Sim', mm('Sim + VAS', 'het')], ['gửi anh Sim Vas của các bạn', mm('Sim + VAS', 'het')], ['máy lọc nước mấy đứa bán tới đâu rồi', mm('Máy lọc nước')], ['đứa nào chưa có cái laptop nào', mm('Laptop')], ['home credit ai kéo số tốt vậy em', mm('Trả chậm Home Credit')], ['bên oppo sao rồi, ai chưa chạy nổi', mm('Điện thoại OPPO')],
  ['điện tử hôm nay bán được bao nhiêu', xem('nganh')], ['kêu mấy bạn lau máy lạnh trưng bày', { k: 'tag' }],
  // đơn, duyệt, hướng dẫn, mở app
  ['gán đơn 688575 cho Vũ', { k: 'gan', ten: ['Vũ'] }], ['cái đơn 688575 để Vinh chạy', { k: 'gan', ten: ['Vinh'] }], ['duyệt off cho Linh', { k: 'duyet', ok: true }], ['không cho Nhi nghỉ nha, từ chối', { k: 'duyet', ok: false }], ['chỉ lại cho Vũ cách làm báo giá', { k: 'hd', bai: 'q_bg' }], ['Hạnh in popup sai hoài, hướng dẫn lại bạn', { k: 'hd', bai: 'q_pop' }], ['xếp ca tuần sau', { k: 'mo', m: 'xepca' }],
  // nói tiếp câu trước
  ['mấy bạn đó gọi lại khách giúp anh', o => ['tag', 'gui', 'nhac', 'lenh'].indexOf(o.k) >= 0 && /Vũ/.test(JSON.stringify(o.to || o.ten || o.tg)), { q: ['ai chưa gọi khách'], ng: ['Vũ', 'Linh'], nd: 'chưa gọi khách' }], ['nhắc thêm Danh nữa', o => ['nhac', 'tag', 'gui'].indexOf(o.k) >= 0 && /Danh/.test(JSON.stringify(o)), { q: ['tag ca chiều dọn rạp'], ng: ['Vũ'], nd: 'dọn rạp', k: 'tag' }],
  // ngoài app
  ['hôm nay trời có mưa không em', { k: 'ngoai' }], ['viết giúp anh bài thơ tặng vợ', { k: 'ngoai' }], ['giá vàng hôm nay nhiêu', { k: 'ngoai' }]
];
const khop = (o, w) => !!o && (Array.isArray(w) ? w.some(x => khop(o, x)) : typeof w === 'function' ? !!w(o) : Object.keys(w).every(k => k === 'doi' ? !!o.doi === !!w.doi : JSON.stringify(o[k]) === JSON.stringify(w[k])));
/** Đọc 1 câu đúng như lúc chạy thật → {ok, o, ai} */
export async function doc1(X, [q, w, ctx]) {
  const o = hieuCau(q, { staff: X.staff, tagged: [], now: X.now, ctx: ctx || null, mons: X.mons }); if (chac(q, o, [], X.staff)) return { ok: khop(o, w), o, ai: 0 };
  const A = await docCau(X, q, o, ctx || null, false, null); return { ok: khop(A.o, w), o: A.o, ai: A.ai || 0, loi: A.loi || 0 };
}
export async function cham(env, H) {
  let S = await H.kvGet(env, 'line_de'); if (S && S.v === DE_VER && S.i >= DE.length) return S; if (!S || S.v !== DE_VER) S = { v: DE_VER, i: 0, ai: 0, loi: 0, sai: [], cu: S && S.sai ? S.sai.length : null };
  if (S.loi > 40) return; if (!(await H.kvGet(env, 'gemini_key'))) return;
  const X = { env, H, staff: await H.staffNames(env), tagged: [], mons: MONS, now: Object.assign({}, nowInfo_(), { hm: '10:05', min: 605 }), tamGet: async () => null, tamSet: async () => null }, L = DE.slice(S.i, S.i + 8);
  X.staff = ['Vũ', 'Linh', 'Hạnh', 'Danh', 'Hiền', 'Nhung', 'Vinh', 'Nhi'].every(n => X.staff.indexOf(n) >= 0) ? X.staff : ['Vũ', 'Linh', 'Hạnh', 'Danh', 'Hiền', 'Nhung', 'Vinh', 'Nhi', 'Lý', 'Hoà', 'Hoa', 'Huy (118)', 'Huy (497)', 'Thuỷ', 'Châu', 'Hà'];
  const R = await Promise.all(L.map(d => doc1(X, d).catch(e => ({ ok: false, o: String(e && e.message), loi: 1 }))));
  R.forEach((r, j) => { if (r.ai) S.ai++; if (r.loi) { S.loi++; } if (!r.ok || r.loi) S.sai.push({ q: L[j][0], ra: r.o || null, loi: r.loi || 0 }); }); S.i += L.length; S.at = Date.now(); await H.kvSet(env, 'line_de', S);
}
