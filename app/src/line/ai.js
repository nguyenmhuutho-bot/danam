// Bot LINE · câu lạ (từ khoá trong tn.js không nhận ra) thì nhờ Gemini đọc và CHỌN việc trong danh sách chức năng của app.
// Từ 4.89.0 một câu tách được nhiều việc ("ds"), hoặc cần suy nghĩ từ số liệu ("tl", tl.js lo phần trả lời).
// AI chỉ trả về tên việc + phần trích từ câu. docAi() kiểm lại tên người, mã số, giờ hạn, nội dung với dữ liệu thật rồi mới đổi sang dạng o của lam(). Ngoài danh sách = từ chối.
import { norm, fold, dm, dueTxt, nm } from './core.js';
import { timTen, tenDau } from './tn.js';
import { addDays_, dateLabel_, isoDow_ } from '../gas/core.js';
import { HOI } from './so.js';
import { HD } from './hd.js';

/** Màn chỉ làm được trong app: bot gửi nút mở đúng màn */
export const MO = { popup: ['In popup giá', '/#popup'], xepca: ['Xếp ca tự động', '/#xepca'], bg: ['Lập báo giá', '/#bg'], kiemke: ['Kiểm kê', '/#kk'], vpp: ['Đặt VPP', '/#vpp'], quyst: ['Quỹ siêu thị', '/#qst'], lich: ['Lịch làm việc', '/#lich'], phancong: ['Phân công', '/#pc'], baohanh: ['Bảo hành khách', '/#pbh'], toroi: ['Tờ rơi', '/#tr=ks'], cuoica: ['Cuối ca', '/#chotca'], camket: ['Cam kết', '/#camket'], snv: ['Sổ nhắc việc', '/#snv'], congno: ['Công nợ', '/#cn'], khach: ['Tin nhắn khách', '/#chat'], kehoach: ['Kế hoạch tháng', '/#kehoach'], vtb: ['VTB - CV QL', '/#vtb'], solieu: ['Số liệu', '/#db'], line: ['Cài đặt Bot LINE', '/#line'] };
const MOT = { popup: 'in popup, in giá, in tem', xepca: 'xếp ca tuần mới', bg: 'lập báo giá cho khách', kiemke: 'tạo, chia kỳ kiểm kê', vpp: 'đặt văn phòng phẩm', quyst: 'chi, thu, duyệt chi quỹ', lich: 'sửa lịch, đăng ký OFF', phancong: 'đổi người chụp 8NTTT', baohanh: 'gửi thông tin bảo hành cho khách', toroi: 'chia tuyến, đợt phát', cuoica: 'gửi bảng cuối ca', camket: 'xử lý cam kết', snv: 'thêm việc phải nhớ với khách', congno: 'chụp bill, thôi theo dõi đơn nợ', khach: 'trả lời khách', kehoach: 'soạn, duyệt kế hoạch tháng', vtb: 'nhờ vùng', solieu: 'up ảnh số liệu', line: 'cài đặt bot' };
const TO = ['all', 'now', 'sang', 'toi', 'nv', 'pg', 'ca1', 'ca2', 'ca3', 'ca4', 'ca5', 'ca6'], co = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** Che SĐT, mã đơn, số dài trước khi gửi ra ngoài */
export function che(t) {
  const S = []; const s = String(t).replace(/\b0\d{4}SO\d+\b|(?:\+84|\b0)(?:[\s.\-]?\d){8,10}\b|\d{5,}/gi, x => { S.push(x); return '[SO' + S.length + ']'; });
  return { s, S, mo: v => String(v == null ? '' : v).replace(/\[SO(\d+)\]/g, (a, i) => S[i - 1] || '') };
}

export function cauLenh(X, q, ctx, gt, cho) {
  const C = ctx || {}, cu = [].concat(C.q || []).slice(-3);
  return `Bạn đọc câu quản lý siêu thị nhắn cho bot trong nhóm LINE và đổi thành các việc bot làm được. Bot CHỈ làm việc trong app của siêu thị. Bạn không trả lời câu hỏi, không tự nghĩ tên người, số liệu hay nội dung.
Bây giờ: ${dateLabel_(X.now.date)} (${X.now.date}) ${X.now.hm}.
Nhân viên (chép đúng y tên trong danh sách): ${X.staff.join(', ')}.
Chữ [SO1], [SO2]… là số đã che, giữ nguyên.

"viec" là 1 trong các chữ sau:
- xem: xem số liệu, tình hình 1 mục ("muc"), kèm "ten" nếu hỏi riêng ai. muc:
${Object.keys(HOI).map(k => '    ' + k + ': ' + HOI[k]).join('\n')}
- loc: lọc nhân viên theo % doanh thu ("op": "<" dưới, ">" từ, "bot" thấp nhất, "top" cao nhất, "het" tất cả; "so": số % hoặc số người; câu có "hôm nay" thì ngay = hom nay dù có chữ dự kiến, "luỹ kế" thì ngay = thang; "ngay": hom nay | hom qua | thang | YYYY-MM-DD)
- mon: xem số thi đua của từng nhân viên ở 1 môn. "mon": chép đúng 1 tên trong: ${(X.mons || []).join(' | ') || '(chưa có)'}. Kèm "op", "so" như loc, để trống op nếu xem hết. Câu nhắc tên hoặc 1 phần tên môn (Sim, Realme, Home Credit…) mà hỏi ai, bạn nào, các bạn, luỹ kế, chi tiết, về số thì chọn mon, KHÔNG chọn loc hay nganh
- giaitrinh: đòi người ta giải trình, trả lời, nói lý do. Kèm "ten", hoặc "nhom", hoặc "muc" (những bạn đang vướng ở mục đó), hoặc "op" + "so" + "ngay" (những bạn dưới bao nhiêu %)
- xemgiaitrinh: hỏi về các yêu cầu giải trình đang mở ("muc": chua ai chưa trả lời | roi ai trả lời rồi | tong tất cả | dong đóng lại | bo bỏ qua "ten")
- loi: ghi lỗi, ghi vi phạm cho "ten", "nd" là lỗi gì
- nhacnho: ghi 1 lần nhắc nhở vào sổ cho "ten", chỉ khi câu nói rõ là ghi nhắc nhở
- giao: giao 1 việc cho "ten", "nd" là việc gì, "han" nếu có
- xong: xác nhận "ten" đã làm xong việc được giao hoặc đã nộp biên bản, đóng việc đó giúp
- nhac: nhắc làm việc. Nhắc về 1 mục thì "muc" (công nợ, giữ tiền, vệ sinh…), nhắc việc riêng thì "ten" + "nd"
- tag: tag tên, gọi, kêu các bạn trong nhóm kèm lời nhắn hoặc việc cần làm ngay. Câu có chữ tag, gọi, kêu mà không nói giao việc thì chọn tag. "ten" hoặc "nhom" như gui, "nd" là việc hoặc lời nhắn
- gui: gửi, nhắn, dặn, báo 1 tin cho "ten" hoặc "nhom" (all cả siêu thị | now đang trong ca | sang ca sáng | toi ca tối, ca chiều | nv | pg | ca1…ca6), "nd" là nội dung tin
- thongbao: đăng thông báo cho cả nhóm LINE bấm Đã nắm, "nd" giữ nguyên xuống dòng, "han" nếu có. Câu là nội dung, chương trình, có khi kèm hạn, mà không nhắc tên ai và không có chữ giao thì chọn thongbao
- hen: hẹn giờ mới nhắn, mới nhắc ("8h tối nhắn…", "sáng mai nhắc…"): "ten" hoặc "nhom", "nd", và "han" = lúc gửi (sáng 08:00, trưa 11:30, chiều 14:00, tối 19:00 nếu không nói giờ)
- gan: gán đơn giao "ma" cho "ten"
- giaono: giao đơn công nợ "ma" cho "ten" theo dõi, thu tiền
- doitruc: đổi người trực BCNB - MXH ngày "ngay" thành "ten" (chỉ người trực mới)
- chuyenkk: chuyển nhóm kiểm kê chưa xong của "tu" cho "ten"
- chooff: cho "ten" nghỉ OFF ngày "ngay"; bỏ ngày OFF thì muc = bo
- duyet, tuchoi: duyệt hoặc từ chối đơn OFF / khiếu nại đang chờ ("muc": off | kn, "ten", "nd" là lý do từ chối, "so": mã khiếu nại)
- huongdan: gửi hình hướng dẫn cách làm 1 việc trong app cho "ten" (bạn làm sai, chưa biết làm, quản lý bảo chỉ lại). muc: ${Object.keys(HD).map(k => k + ' ' + HD[k][0]).join(' | ')}
- huy: gỡ việc bot vừa làm
- mo: việc phải mở app mới làm được, "muc": ${Object.keys(MOT).map(k => k + ' ' + MOT[k]).join(' | ')}
- ngoai: không nằm trong các việc trên (thời tiết, kiến thức chung, chuyện phiếm, tính toán, viết văn, dịch, tin tức…)

Trả đúng 1 JSON: {"tl":0,"chung":0,"ds":[{"viec":"","muc":"","ten":[],"tu":"","nhom":"","nd":"","han":"","ngay":"","op":"","so":0,"mon":"","ma":[],"phat":0}]}
Trường nào không dùng thì bỏ ra.
"ds" thường chỉ 1 việc. Câu có nhiều việc khác nhau thì tách đủ theo thứ tự, tối đa 4. Nội dung 1 tin nhắn, 1 thông báo có nhiều ý vẫn là 1 việc.
"tl" = 1 khi phải suy nghĩ từ số liệu mới trả lời được: vì sao, có ổn không, đánh giá, dạo này sao, nên làm gì, ai nên kèm, phải đẩy gì. Lúc đó "ds" là 2 đến 4 mục số liệu cần lấy để trả lời (viec xem, loc, mon). Câu chỉ xem 1 mục thì tl = 0.
"chung" = 1 khi tìm những bạn thoả CÙNG LÚC nhiều điều kiện (giỏi cái này MÀ yếu cái kia, mai đi làm MÀ dưới 80%): mỗi điều kiện 1 việc xem / loc / mon.
Việc cần làm với những bạn tìm được ở việc trước thì "ten": ["KQ"].
"phat" = 1 ở việc giaitrinh, giao khi câu nói trễ hạn thì ghi lỗi.
Luật:
- "ten" chỉ gồm người câu này nhắc tới, hoặc người ở câu trước khi câu này nói tiếp ("mấy bạn đó", "bỏ Linh ra"). Không ai được nhắc tới thì để [].
- "nd" chép lại chữ trong câu, chỉ bỏ phần gọi bot, tên người nhận và phần hạn; được sửa chính tả, không thêm ý.
- "han" dạng YYYY-MM-DD HH:MM, chỉ khi câu có nói giờ hoặc ngày hạn.
- "ngay" với xem: YYYY-MM-DD, hoặc: hom nay | hom qua | tuan | tuan truoc | tuan sau | thang | thang truoc.
- Đọc hết câu rồi mới chọn. Có chữ "ca chiều", "ca tối", "ca sáng" chưa chắc là hỏi lịch: đi kèm một việc phải làm thì đó là người nhận.
- Hỏi để biết thì dùng xem / loc. Bảo ai làm gì thì dùng tag, giao, nhac, gui, giaitrinh.
- KHÔNG được hỏi lại. Câu có 2 cách hiểu thì chọn cách hợp lý nhất với một quản lý siêu thị. Bảo làm việc mà không nói ai làm thì để "ten" [] và "nhom" "now".
- Câu có đoạn (Bot hỏi lại: …; trả lời: …) thì ghép câu trả lời vào câu đầu thành 1 việc đủ ý, "nd" không chép đoạn trong ngoặc đó.
- Câu có đoạn (Quản lý sửa lại cách hiểu: …) thì làm theo ý sửa đó, nội dung vẫn lấy từ câu đầu, "nd" không chép đoạn trong ngoặc.
Ví dụ:
"tag giúp anh ca chiều dọn rạp" → {"ds":[{"viec":"tag","nhom":"toi","nd":"dọn rạp"}]}
"kêu mấy đứa ca sáng ra phụ xuống hàng" → {"ds":[{"viec":"tag","nhom":"sang","nd":"ra phụ xuống hàng"}]}
"ai rảnh ra quầy thu ngân phụ với" → {"ds":[{"viec":"tag","nhom":"now","nd":"ai rảnh ra quầy thu ngân phụ với"}]}
"mai cả nhà đi sớm 15 phút nha" → {"ds":[{"viec":"tag","nhom":"all","nd":"mai đi sớm 15 phút"}]}
"chiều nay ai làm" → {"ds":[{"viec":"xem","muc":"lich","ngay":"hom nay"}]}
"tiền nong mấy đứa sao rồi" → {"ds":[{"viec":"xem","muc":"quy"}]}
"mấy đứa nào chưa kéo nổi sim" → {"ds":[{"viec":"mon","mon":"Sim + VAS","op":"<","so":100}]}
"nay bán buôn sao em" → {"ds":[{"viec":"xem","muc":"realtime"}]}
"mấy bạn đó hôm qua sao" → {"ds":[{"viec":"loc","op":"het","ngay":"hom qua","ten":[những người ở câu trước]}]}
"sao nay ế vậy em" → {"tl":1,"ds":[{"viec":"xem","muc":"conthieu","ngay":"hom nay"},{"viec":"xem","muc":"sosanh"},{"viec":"xem","muc":"nganh","ngay":"hom nay"},{"viec":"loc","op":"het","ngay":"hom nay"}]}
"Vũ dạo này sao rồi" → {"tl":1,"ds":[{"viec":"xem","muc":"nv","ten":["Vũ"]},{"viec":"xem","muc":"nhieungay","ten":["Vũ"]},{"viec":"xem","muc":"monday","ten":["Vũ"]}]}
"ai bán Sim tốt mà Điện tử yếu" → {"chung":1,"ds":[{"viec":"mon","mon":"Sim + VAS","op":">","so":100},{"viec":"mon","mon":"Điện tử","op":"<","so":100}]}
"mai ai đi làm mà đang dưới 80% thì nhắc giúp anh cố lên" → {"chung":1,"ds":[{"viec":"xem","muc":"lich","ngay":"${addDays_(X.now.date, 1)}"},{"viec":"loc","op":"<","so":80,"ngay":"hom nay"},{"viec":"tag","ten":["KQ"],"nd":"cố lên"}]}
"ghi lỗi Vũ đi trễ, giao Linh lau kho trước 20h" → {"ds":[{"viec":"loi","ten":["Vũ"],"nd":"đi trễ"},{"viec":"giao","ten":["Linh"],"nd":"lau kho","han":"${X.now.date} 20:00"}]}
"sáng mai nhắc Vũ gọi khách bảo hành" → {"ds":[{"viec":"hen","ten":["Vũ"],"nd":"gọi khách bảo hành","han":"${addDays_(X.now.date, 1)} 08:00"}]}
${X.mau ? 'Quản lý đã dạy, gặp câu tương tự thì hiểu theo:\n' + X.mau + '\n' : ''}${cu.length ? 'Các câu trước (cũ tới mới): ' + JSON.stringify(cu) + '\n' : ''}${C.tl ? 'Câu trước bot trả lời bằng lời, có nhắc: ' + (C.ng || []).join(', ') + '\n' : ''}${C.mon && C.mon.length ? 'Môn ở câu trước: ' + C.mon.join(', ') + '\n' : ''}${C.ng && C.ng.length ? 'Người ở câu trước: ' + C.ng.join(', ') + '\n' : ''}${gt ? 'Đang có yêu cầu giải trình chưa đóng.\n' : ''}${cho ? 'Đang chờ quản lý bấm Gửi (nếu câu này sửa lại thì trả về việc đó đầy đủ sau khi sửa): ' + JSON.stringify(cho) + '\n' : ''}Câu cần đọc: ${JSON.stringify(q)}`;
}

const HL = t => ({ k: 'hoilai', t }), chuoi = (v, n) => String(v == null ? '' : v).normalize('NFC').replace(/\r/g, '').trim().slice(0, n || 200);
const goc1 = n => norm(n.replace(/\s*\(.*\)\s*$/, '')), tu = s => fold(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
/** r = JSON của AI → o cho lam(), đã kiểm. E = {staff, tagged, now, ctx, gt, cho} */
export function docAi(r, q, E) {
  r = r && !Array.isArray(r) && typeof r === 'object' ? r : {}; const now = E.now, C = E.ctx || {}, cho = E.cho || null, tg = E.tagged || [], v = chuoi(r.viec, 20).toLowerCase(), muc = chuoi(r.muc, 20).toLowerCase(), fq = ' ' + tu(q).join(' ') + ' ';
  const kq = [].concat(r.ten || []).some(x => /^KQ$/i.test(String(x).trim())); if (kq) { const o = docAi(Object.assign({}, r, { ten: [] }), q, Object.assign({}, E, { tagged: ['KQ'] })); return o; }
  if (v === 'ngoai') return { k: 'ngoai' }; if (v === 'huy') return { k: 'huy' };
  if (v === 'hoi') { const h = chuoi(r.hoi, 160).replace(/\s+/g, ' '); return HL(h && !/https?:/.test(h) ? h : 'Câu này chưa đủ ý. Nói rõ thêm ai, việc gì giúp bot nhé.'); }
  /* tên người: phải có thật và câu (hoặc câu trước) có nhắc */
  const T = timTen(q, [], E.staff), truoc = [].concat(C.ng || [], (cho && cho.ten) || []); let ten = tg.length ? tg.slice() : [], la = [];
  if (!tg.length) for (const x of [...new Set([].concat(r.ten || []).map(y => chuoi(y, 40)).filter(Boolean))].slice(0, 40)) {
    const n = E.staff.find(y => y === x) || E.staff.filter(y => fold(y) === fold(x))[0]; if (!n) { la.push(x); continue; }
    if (T.ten.indexOf(n) >= 0 || truoc.indexOf(n) >= 0) { ten.push(n); continue; }
    const g = goc1(n); if (fq.indexOf(' ' + g + ' ') < 0) { la.push(x); continue; }
    const cung = E.staff.filter(y => goc1(y) === g); if (cung.length > 1 && ['tag', 'gui', 'nhac', 'giaitrinh', 'huongdan', 'hen'].indexOf(v) >= 0) { cung.forEach(y => { if (ten.indexOf(y) < 0) ten.push(y); }); continue; }   // trùng tên: lời nhắn thì gọi cả hai
    if (cung.length > 1) return HL(T.err || 'Có nhiều bạn tên ' + x.replace(/\s*\(.*$/, '') + '. Ghi kèm 3 số cuối mã hoặc tag thẳng bạn đó.'); ten.push(n);
  }
  const canTen = ['loi', 'nhacnho', 'giao', 'gui', 'tag', 'gan', 'giaitrinh', 'nhac', 'huongdan', 'hen', 'giaono', 'doitruc', 'chuyenkk', 'chooff'].indexOf(v) >= 0; if (canTen && la.length) return HL('Chưa rõ "' + la.join(', ') + '" là bạn nào. Gõ lại tên hoặc tag thẳng bạn đó.');
  /* nội dung: phải lấy từ câu */
  const nd = chuoi(r.nd, 1500), W = tu(nd), nguon = new Set(tu(q + ' ' + (C.nd || '') + ' ' + ((cho && cho.nd) || ''))), ndOk = W.length > 0 && W.filter(w => nguon.has(w)).length / W.length >= 0.7;
  /* hạn */
  let due = ''; let h = chuoi(r.han, 20).replace('T', ' '); if (/^\d{4}-\d{2}-\d{2}$/.test(h)) h += ' 22:00'; if (h) { if (!/^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/.test(h) || isNaN(Date.parse(h.slice(0, 10)))) return HL('Hạn mấy giờ, ngày nào?'); if (h <= now.date + ' ' + now.hm) { if (['tag', 'gui', 'nhac', 'hen'].indexOf(v) < 0) return HL('Hạn ' + dueTxt(h, now.date) + ' đã qua. Cho hạn khác giúp bot.'); } else if (h.slice(0, 10) <= addDays_(now.date, 60)) due = h; }
  const hanChu = due ? ' trước ' + due.slice(11) + ' ' + dm(due.slice(0, 10)) : '', hanTb = hanChu.replace(' trước ', ', hạn '), nhom = TO.indexOf(chuoi(r.nhom, 6)) >= 0 ? chuoi(r.nhom, 6) : '', so = Math.max(0, Math.min(1e6, Math.round(+r.so) || 0));
  const ng = norm(chuoi(r.ngay, 20)), iso = /^\d{4}-\d{2}-\d{2}$/.test(ng) && !isNaN(Date.parse(ng)) ? ng : ng === 'hom nay' ? now.date : ng === 'hom qua' ? addDays_(now.date, -1) : '';
  const loc = () => { const op = ['<', '>', 'bot', 'top', 'het'].indexOf(r.op) >= 0 ? r.op : ''; if (!op) return null; if (iso > now.date) return HL('Ngày đó chưa có số.'); const d = /^thang/.test(ng) ? 'thang' : !iso || iso === now.date ? 'nay' : iso === addDays_(now.date, -1) ? 'qua' : iso; if ((op === '<' || op === '>') && !so) return HL('Lọc theo bao nhiêu phần trăm?'); if (op === 'het' && ten.length === 1 && d === 'nay') return { k: 'nv', ten }; return Object.assign({ k: 'loc', d, op, so: op === 'het' ? 0 : op === 'bot' || op === 'top' ? Math.min(40, so || 3) : Math.min(500, so) }, ten.length ? { ten } : {}); };
  const xem = () => {
    if (!co(HOI, muc)) return null; const o = { k: 'xem', cd: muc, a: '' }; if (ten.length) o.ten = ten;
    if (muc === 'nv') return ten.length ? { k: 'nv', ten } : HL('Xem số của bạn nào?'); if (muc === 'hoso') return ten.length ? { k: 'nv', ten: [ten[0]], day: 1 } : HL('Xem hồ sơ bạn nào?');
    if (['realtime', 'cuoingay'].indexOf(muc) >= 0) { if (ten.length) return { k: 'nv', ten }; if (iso && iso < now.date) return { k: 'loc', d: iso === addDays_(now.date, -1) ? 'qua' : iso, op: 'het', so: 0 }; }
    if (muc === 'doso' && ten.length) return { k: 'nv', ten };
    if (muc === 'lich') o.a = ten.length ? ten[0] + (ng === 'tuan sau' ? ' tuần sau' : '') : /^tuan/.test(ng) ? ng : iso ? iso.slice(8) + '/' + iso.slice(5, 7) : '';
    if (muc === 'lich') { if (/^tuan/.test(ng)) o.tu = addDays_(now.date, 1 - isoDow_(now.date) + (ng === 'tuan sau' ? 7 : ng === 'tuan truoc' ? -7 : 0)); else o.d = iso || now.date; if (nhom && nhom !== 'all') o.nhom = nhom; }
    if (muc === 'vipham' || muc === 'tuongtac') o.a = muc === 'vipham' && ten.length ? ten[0] + (ng === 'tuan' ? ' tuan' : '') : ng === 'hom qua' ? 'homqua' : ng === 'hom nay' ? 'homnay' : /^(tuan|tuan truoc|thang truoc)$/.test(ng) ? ng : '';
    if (muc === 'soban' && ten.length < 2) return HL('So những bạn nào với nhau?');
    if (muc === 'nganh') o.d = /^thang/.test(ng) ? 'thang' : iso && iso <= now.date ? iso : now.date; if (muc === 'conthieu') o.ky = /^thang/.test(ng) ? 'thang' : 'nay';
    if (muc === 'sosanh') { o.d = now.date; o.d2 = iso && iso < now.date ? iso : addDays_(now.date, -1); }
    if (muc === 'nhieungay') { const t2 = addDays_(now.date, 1 - isoDow_(now.date)), tr = ng === 'tuan truoc'; Object.assign(o, { tu: tr ? addDays_(t2, -7) : t2, den: tr ? addDays_(t2, -1) : now.date, nhan: tr ? 'TUẦN TRƯỚC' : 'TUẦN NÀY', op: r.op === 'top' || r.op === 'bot' ? r.op : 'het', so: r.op === 'top' || r.op === 'bot' ? Math.min(40, so || 3) : 0 }); }
    if (muc === 'phancong') o.a = ng === 'tuan sau' ? 'sau' : iso; if (muc === 'tuan') o.a = ng === 'tuan truoc' ? 'truoc' : ''; return o;
  };
  if (v === 'xem') return xem() || HL('Muốn xem mục nào? Nói "em làm được gì" để xem các mục.');
  if (v === 'mon') { const f = x => tu(x).join(' '), t = (E.mons || []).find(m => f(m) === f(r.mon)); if (!t || !tu(t).some(w => w.length > 2 && fq.indexOf(' ' + w + ' ') >= 0)) return HL('Xem môn thi đua nào? Nói "danh sách môn" để xem tên.'); const op = ['<', '>', 'bot', 'top'].indexOf(r.op) >= 0 ? r.op : 'het'; return Object.assign({ k: 'mon', mon: [t], op, so: op === 'bot' || op === 'top' ? Math.min(20, so || 3) : so || 100 }, ten.length ? { ten } : {}); }
  if (v === 'loc') return loc() || HL('Lọc theo bao nhiêu phần trăm?');
  if (v === 'huongdan') return co(HD, muc) ? { k: 'hd', bai: muc, ten, nhom, s: norm(HD[muc][0]) } : { k: 'hd', bai: '', ten, la: 1 };
  // "bảo Nhung đổi lại bảng giá": có tên người phải làm thì là nhờ bạn đó, không phải Anh muốn mở màn
  if (v === 'mo') { const m = /^(?:(?:em|giup anh|giup|anh)\s+)*(?:bao|keu|nhac|nho|noi|goi|dan|de|nhan)(?:\s+(?:voi|cho|giup))*\s+/.exec(fold(q)), p = m && tenDau(q.slice(m[0].length), E.staff || []); if (p && p.ten.length && String(p.con || '').trim().length > 2) return { k: 'tag', to: p.ten, nd: p.con.trim().replace(/(\s+(đi|nha|nhé|với|giúp anh))*\s+em$/iu, '') }; }
  if (v === 'mo') return co(MO, muc) ? { k: 'mo', m: muc } : { k: 'ngoai' };
  if (v === 'giaitrinh') {
    if (ten.length) return { k: 'doi', ten, due, nd: ndOk ? nd : C.nd || q, so: 0 }; if (nhom) return { k: 'doi', nhom, due, nd: ndOk ? nd : q };
    const o = r.op ? loc() : xem(); if (o && o.k === 'hoilai') return o; return o && (o.k === 'loc' || o.k === 'xem') && ['lich', 'phancong', 'tuan', 'gopy', 'kehoach', 'vtb', 'viec', 'tuongtac', 'danam', 'ctnv', 'duyet', 'bg', 'nganh', 'toinay', 'monday', 'sosanh', 'soban'].indexOf(o.cd) < 0 ? Object.assign(o, { doi: 1, due, nd: ndOk ? nd : q }) : HL('Cần bạn nào giải trình?');
  }
  if (v === 'xemgiaitrinh') { const act = ['chua', 'roi', 'tong', 'dong', 'bo'].indexOf(muc) >= 0 ? muc : 'tong'; if (act === 'bo') return ten.length ? { k: 'gt', act, ten } : HL('Bỏ qua bạn nào?'); return { k: 'gt', act }; }
  if (v === 'loi' || v === 'nhacnho') { if (!ten.length) return HL('Ghi cho bạn nào?'); if (!ndOk) return HL('Ghi ' + ten.join(', ') + ' lỗi gì?'); return { k: 'lenh', key: v === 'loi' ? 'loi' : 'nhac', args: nd, tg: ten, due }; }
  if (v === 'giao' && !ten.length && ndOk && !nhom && (due || /\n/.test(q) || nd.length > 70) && !/\b(giao|phan cong)\b/.test(norm(q))) return { k: 'lenh', key: 'trienkhai', args: nd + hanTb };   // có nội dung, không nhắc ai = thông báo cả nhóm; câu ngắn không hạn thì gọi các bạn trong ca (dòng dưới)
  if (v === 'tag' || (v === 'giao' || v === 'nhac' && !co(HOI, muc)) && !ten.length && ndOk) return { k: 'tag', to: ten.length ? ten : nhom || (C.ng && C.ng.length && /\b(may (ban|dua) (do|nay|kia)|(tui|bon|cac ban) (do|nay)|nhung ban do)\b/.test(fq) ? C.ng : 'now'), nd: ndOk ? nd + (due && !/\d/.test(nd) ? hanChu : '') : '' };   // không nói ai thì gọi các bạn đang trong ca
  if (v === 'giao') { if (!ten.length) return HL('Giao cho bạn nào?'); if (!ndOk) return HL('Giao ' + ten.join(', ') + ' việc gì?'); return { k: 'lenh', key: 'giao', args: nd + hanChu, tg: ten }; }
  if (v === 'xong') return ten.length === 1 ? { k: 'lenh', key: 'xong', args: '', tg: ten } : HL('Việc của bạn nào đã xong?');
  if (v === 'thongbao') return ndOk ? { k: 'lenh', key: 'trienkhai', args: nd + hanTb } : HL('Thông báo nội dung gì?');
  if (v === 'gui') { return ndOk ? { k: 'gui', to: ten.length ? ten : nhom || 'now', nd: nd + (due && !/\d/.test(nd) ? hanChu : '') } : HL('Gửi nội dung gì?'); }
  if (v === 'nhac') { if (co(HOI, muc) && !(ten.length && ndOk && ['quy', 'congno', 'kiemke', 'camket', 'snv', 'dk', 'cuoica'].indexOf(muc) < 0)) return { k: 'nhac', cd: muc, ten, nd: ndOk ? nd : '' }; if (!ten.length) return HL('Nhắc ai, việc gì?'); return ndOk ? { k: 'nhac', cd: '', ten, nd } : HL('Nhắc ' + ten.join(', ') + ' việc gì?'); }
  if (v === 'hen') { if (!ten.length && !nhom) return HL('Hẹn nhắc ai?'); if (!ndOk) return HL('Hẹn nhắc nội dung gì?'); return due ? { k: 'hen', to: ten.length ? ten : nhom, nd, luc: due } : { k: 'gui', to: ten.length ? ten : nhom, nd }; }
  if (v === 'doitruc') { if (iso && iso < now.date) return HL('Ngày đó đã qua.'); return ten.length ? { k: 'truc', ten: ten.slice(0, 1), d: iso || now.date } : HL('Đổi cho bạn nào trực?'); }
  if (v === 'chooff') return !ten.length ? HL('Cho bạn nào nghỉ?') : ten.length > 1 ? HL('Mỗi lần cho 1 bạn nghỉ thôi, mỗi ngày tối đa 1 bạn.') : !iso && muc !== 'bo' ? HL('Cho ' + ten[0] + ' nghỉ ngày nào?') : Object.assign({ k: 'off', ten, d: iso || now.date }, muc === 'bo' ? { bo: 1 } : {});
  if (v === 'chuyenkk') { const tu1 = E.staff.find(y => fold(y) === fold(chuoi(r.tu, 40))); if (!tu1 || fq.indexOf(' ' + goc1(tu1) + ' ') < 0) return HL('Chuyển nhóm kiểm kê của bạn nào?'); const den = ten.filter(n => n !== tu1); return den.length ? { k: 'ckk', tu: tu1, ten: den } : HL('Chuyển nhóm kiểm kê của ' + tu1 + ' cho bạn nào?'); }
  if (v === 'giaono') { const ma = [].concat(r.ma || []).map(x => String(x).replace(/\D/g, '')).filter(x => x.length >= 4 && String(q).replace(/[\s.]/g, '').indexOf(x) >= 0); return !ma.length ? HL('Giao đơn công nợ nào? Gõ 6 số cuối mã đơn.') : ten.length !== 1 ? HL('Giao đơn này cho bạn nào theo?') : { k: 'giaono', ma, ten }; }
  if (v === 'gan') { const ma = [].concat(r.ma || []).map(x => String(x).replace(/\D/g, '')).filter(x => x.length >= 4 && String(q).replace(/[\s.]/g, '').indexOf(x) >= 0); if (!ma.length) return HL('Gán đơn nào? Gõ 6 số cuối mã đơn.'); return { k: 'gan', ma, ten }; }
  if (v === 'duyet' || v === 'tuchoi') return { k: 'duyet', ok: v === 'duyet', loai: muc === 'kn' || muc === 'off' ? muc : '', ten, so: new RegExp('(^|\\D)' + so + '(\\D|$)').test(q) ? so : 0, het: /\b(het|tat ca|ca)\b/.test(norm(q)), ly: v === 'tuchoi' && ndOk ? nd : '' };
  return null;
}
/** Câu chỉ có tên người ("Vũ em", "cho Vũ với Linh nhé") → danh sách tên, còn lại → [] */
export function chiTen(t, tagged, staff) {
  const T = timTen(t, tagged, staff); return !T.err && T.ten.length && !norm(T.con).replace(/@\S*/g, ' ').replace(/\b(giao|gui|cho|ban|em|anh|chi|nhe|nha|di|a|va|voi|giup|do|la)\b|[,.!&+]/g, ' ').trim() ? T.ten : [];
}
/** Bot vừa hỏi lại "Giao cho bạn nào?", câu sau chỉ có tên → ghép vào việc cũ, khỏi hỏi AI. hoi = {q, h, r} */
export function ghepTen(hoi, ten, E) {
  const r = hoi.r; if (!r || !ten.length || [].concat(r.ten || []).length || !r.viec || r.viec === 'hoi') return null;
  return docAi(Object.assign({}, r, { ten }), hoi.q + '\n' + ten.join(', '), Object.assign({}, E, { tagged: ten }));
}
/** Bot làm luôn, không bắt xác nhận (anh chốt 25/12). Riêng duyệt / từ chối HẾT đơn do AI đoán thì vẫn chờ chữ ok */
export const canBam = o => o.k === 'duyet' && !!o.het;

/** Câu có chữ ra lệnh mà từ khoá lại hiểu thành câu xem số → nên để AI đọc lại */
export function ngo(t, o) {
  if (!o || ['xem', 'nv', 'loc'].indexOf(o.k) < 0) return false; const s = norm(t).replace(/tin nhan|nhan vien|khach nhan|nhan nhieu|nhan tin (cho|chua)/g, ' ');
  return /\b(nhan|gui|dan|keu|nhac|bao|hoi|giuc|thuc) (giup |ho |dum |lai )?(anh |em |chi )?(cho |voi )?(may (dua|ban|em)|cac|ca|moi|tui|nhung|team|dua|ban|anh em)\b/.test(s) && !/gui (kiem quy|bao cao|so|lich|doanh)/.test(s) || /\b(tao|soan|dang|viet) (giup |cho )?(anh |chi )?(1 |mot |cai )*(tin|thong bao|bai)\b/.test(s) || /\b(pho bien|truyen dat|nhan nhu|loan bao|noi lai (cho|voi))\b/.test(s) || /\b(huong dan|(chi|bay|day) (lai|cho|giup|dum))\b/.test(s) || /^(em |bot |nho |nho em )*giao (giup|ho|dum)\b/.test(s) || s.split(' ').length > 22;
}
export const HU = 'Việc này ngoài app, bot không làm được. Bot chỉ xem số, nhắc, giao việc, thông báo trong app của siêu thị. Nói "em làm được gì" để xem hết.';

/** JSON của AI → 1 việc (o) hoặc cả chuỗi {k: 'chuoi', ds, tl, chung}. E như docAi */
export function docDs(r, q, E) {
  const XEMK = ['xem', 'nv', 'loc', 'mon'], L = (r && Array.isArray(r.ds) ? r.ds : [r]).filter(x => x && typeof x === 'object').slice(0, 4), tl = r && +r.tl ? 1 : 0, chung = r && +r.chung ? 1 : 0; if (!L.length) return { o: null, r: null };
  if (L.length === 1 && !tl) { const o = docAi(L[0], q, E); if (o && +L[0].phat) o.phat = 1; return { o, r: L[0] }; }
  const E2 = Object.assign({}, E, L.length > 1 && E.cauTen ? { tagged: [] } : {}), la = o => XEMK.indexOf(o.k) >= 0 && !o.doi;
  const P = L.map(x => { const o = docAi(x, q, E2); if (o && o.k === 'hoilai') o.r = x; else if (o && +x.phat) o.phat = 1; return { x, o }; }).filter(p => p.o); if (!P.length) return { o: null, r: L[0] };
  // mục xem hiểu chưa rõ thì bỏ, việc phải làm mà thiếu ý thì giữ để nói lại
  const co = P.filter(p => P.length < 2 || p.o.k !== 'ngoai' && !(p.o.k === 'hoilai' && ['xem', 'loc', 'mon'].indexOf(String(p.x.viec)) >= 0)); if (!co.length) return { o: P[0].o, r: P[0].x };
  const O = co.map(p => p.o); if (O.length === 1 && !(tl && la(O[0]))) return { o: O[0], r: co[0].x }; return { o: { k: 'chuoi', ds: O, tl: tl && O.some(la) ? 1 : 0, chung: chung && O.filter(la).length > 1 ? 1 : 0 }, r: co[0].x };
}
/** Hỏi Gemini. → {o} hoặc {loi: 1} */
export async function hieuAi(X, q, ctx, gt, cho, ms) {
  if (X.luotAi && !await X.luotAi()) return { loi: 1, het: 1 };
  if (X.mau) X.mau = che(X.mau).s; const M = che(q.slice(0, 1200)), c2 = cho ? { ten: cho.ten || (Array.isArray(cho.to) ? cho.to : cho.tg), nd: cho.nd || cho.args } : null; let r;
  const sach = o => o == null ? o : JSON.parse(che(JSON.stringify(o)).s), C = sach(ctx ? { q: ctx.q, ng: ctx.ng, tl: ctx.tl ? 1 : 0, mon: ctx.mon } : null);
  try { r = await Promise.race([X.H.DASH._gemini(X.env, cauLenh(X, M.s, C, gt, cho && sach(cho)), '', '', 2).then(x => x.r), new Promise((a, b) => setTimeout(() => b(new Error('quá giờ')), ms || 20000))]); } catch (e) { console.warn('line ai', e && e.message); return { loi: 1 }; }
  if (Array.isArray(r)) r = { ds: r }; if (r && typeof r === 'object') (Array.isArray(r.ds) ? r.ds : [r]).forEach(x => { if (!x || typeof x !== 'object') return; ['nd', 'hoi'].forEach(k => { if (x[k]) x[k] = M.mo(x[k]); }); x.ma = [].concat(x.ma || []).map(M.mo); });
  const D = docDs(r, q, { staff: X.staff, tagged: X.tagged, now: X.now, ctx, gt, cho: c2, mons: X.mons, cauTen: X.cauTen }), o = D.o; if (o && o.k === 'hoilai' && !o.r) o.r = D.r; return { o, r: D.r, che: M.s };
}
/** Thẻ xem trước của việc đang chờ bấm */
export function theCho(X, o, id, ca) {
  const V = { gui: 'GỬI TIN', nhac: 'NHẮC VIỆC', doi: 'ĐÒI GIẢI TRÌNH', loc: 'ĐÒI GIẢI TRÌNH', xem: 'ĐÒI GIẢI TRÌNH', lenh: 'THÔNG BÁO CẢ NHÓM', duyet: o.ok ? 'DUYỆT TẤT CẢ' : 'TỪ CHỐI TẤT CẢ' }, ten = Array.isArray(o.to) ? o.to : o.ten || [], to = !Array.isArray(o.to) && o.to || o.nhom;
  const L = { '<': 'Bạn dưới ' + o.so + '%', '>': 'Bạn từ ' + o.so + '%', bot: o.so + ' bạn thấp nhất', top: o.so + ' bạn cao nhất', het: 'Cả siêu thị' }, ai = ten.length ? ten.length + ' bạn' : to ? ca[to][0].toUpperCase() + ca[to].slice(1) : o.k === 'loc' ? L[o.op] : o.k === 'lenh' ? 'Cả nhóm' : o.k === 'duyet' ? 'Mọi đơn chờ' : 'Bạn đang vướng', nd = o.k === 'lenh' ? o.args : o.nd || '';
  return { t: 'XEM TRƯỚC · ' + V[o.k], big: ai, sub: 'Chưa gửi. Tag bot ghi "ok" để gửi, "thôi" để bỏ.' + (o.k === 'lenh' ? ' Giao riêng ai thì ghi tên bạn đó.' : ''), note: [nd, o.cd ? 'Mục: ' + (HOI[o.cd] || o.cd) : '', o.due ? 'Hạn ' + dueTxt(o.due, X.now.date) : ''].filter(Boolean).join('\n') || ' ', rows: ten.length ? ten.slice(0, 10).map(n => ({ n, pic: X.pic[n] || '' })) : [], trong: 'Kiểm tra nội dung rồi hãy ghi ok.' };
}
