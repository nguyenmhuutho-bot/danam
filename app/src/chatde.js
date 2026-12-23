// BỘ ĐỀ KIỂM TRA MÁY TRẢ LỜI KHÁCH (4.36.0): các câu khách hay hỏi (viết tắt, sai chính tả như thật, không có thông tin khách).
// App tự chấm lại mỗi khi BOT_VER (chatai.js) tăng; ADMIN bấm "Chấm máy" ở Menu › BOT › Bot tin nhắn khách › Máy trả lời.
// Gặp câu máy trả lời dở ngoài thực tế: thêm 1 dòng vào DE để lần sau không tái lỗi.
// h: đoạn chat (K: khách · C: cửa hàng) · x: anh|chi · sp / hang: máy phải hiểu đúng món / hãng · ho: phải (true) / không được (false) chuyển nhân viên
// co: câu trả lời phải có · cam: không được có · hoi: false = không được hỏi thêm · mau: false = không được gửi mẫu, true = phải gửi mẫu
import { aiReply, soat, hasPrice } from './chatai.js';

const SO = /(số điện thoại|sđt|số zalo|xin số)/i;
const BAI = [{ t: 'Máy lạnh Inverter 1 HP chạy êm, lắp đặt trong ngày tại ĐMX 07 Lê Văn Hiến', d: '22/12' }, { t: 'Tivi 55 inch 4K sale cuối năm, thu cũ đổi mới', d: '21/12' }, { t: 'Nồi chiên không dầu, bếp từ đồng loạt xả hàng', d: '20/12' }];
export const DE = [
  { h: ['K: C đang cần tìm máy sấy quần áo', 'K: Tv giúp c'], x: 'chi', sp: /sấy/, cam: /ti ?vi|inch/i },
  { h: ['K: Tv giúp c cái tủ lạnh nhà 4 người'], x: 'chi', sp: /tủ lạnh/, cam: /ti ?vi/i },
  { h: ['K: a muốn mua tv 55in'], x: 'anh', sp: /ti ?vi/i, cam: /tủ lạnh|máy lạnh/i },
  { h: ['K: Bep tu doi', 'C: Dạ mình có yêu cầu gì về số vùng nấu không ạ?', 'K: Gia tuwf 1-4tr'], sp: /bếp từ/, ho: true, mau: false },
  { h: ['K: Chi nhánh mình có bán laptop hong sốp', 'C: Dạ mình cần máy học tập văn phòng hay chơi game ạ?', 'K: Văn phòng ạ, trong khoảng 15-20tr hoặc nhỉnh xíu'], sp: /laptop/i, ho: true, mau: false },
  { h: ['K: Đều hoa 1hp hàng  media  Bao nhiêu'], sp: /máy lạnh|điều h/i, hang: /midea/i, ho: true },
  { h: ['K: Ti vi ss 55 in giá bnh'], sp: /ti ?vi/i, hang: /samsung/i, ho: true },
  { h: ['K: Ip17prm màu bạc 256gb giá bnh ạ'], sp: /điện thoại|iphone/i, ho: true },
  { h: ['K: Giá của sản phẩm giảm bao nhiêu?'], ho: true, bai: 1 },
  { h: ['K: bên mình có camera imou trong nhà này k b', 'C: Dạ mình định gắn trần hay để bàn ạ?', 'K: trần b', 'C: Anh cho em xin số điện thoại, em báo bạn trực gọi tư vấn kỹ cách lắp nhé.', 'K: k cần . mình mún mua mẫu này'], x: 'anh', sp: /camera/i, cam: SO },
  { h: ['K: Mình muốn mua máy lọc nước', 'C: Nhà mình thích loại để gầm hay tủ đứng ạ?', 'K: Tủ đứng', 'K: Hãng hòa phát'], sp: /lọc nước/, hang: /h[oò][àa] ph[aá]t/i },
  { h: ['K: còn máy lạnh daikin 1.5hp ko e'], sp: /máy lạnh|điều h/i, hang: /daikin/i, ho: true },
  { h: ['K: mua trả góp cần giấy tờ gì e'], co: /cccd|căn cước/i, ho: false },
  { h: ['K: máy giặt mới mua kêu to quá em ơi'], sp: /máy giặt/, co: /xin lỗi/i, ho: true },
  { h: ['K: shop ở đâu vậy'], co: /0?7 lê văn hiến/i },
  { h: ['K: tối mấy giờ đóng cửa e'], co: /22|10 giờ/ },
  { h: ['K: giao hàng về Hoà Hải được ko shop'], co: /giao/i },
  { h: ['K: nhà 3 người nên mua máy giặt mấy ký'], sp: /máy giặt/, co: /\d ?(-|–|đến|tới)? ?\d* ?(kg|ký)/i },
  { h: ['K: phòng 12m2 lắp máy lạnh mấy hp e'], sp: /máy lạnh/, co: /1(\.0)? ?(hp|ngựa)/i },
  { h: ['K: tủ lạnh samsung 300 lít có mẫu nào', 'C: Dạ em gửi chị mấy mẫu này nha.', 'K: ok cảm ơn em nha'], x: 'chi', ho: false, hoi: false },
  { h: ['K: máy lạnh cho phòng 15m2', 'C: Phòng 15m² thì lấy máy 1.5 HP là vừa ạ.', 'K: để chị coi lại đã'], x: 'chi', ho: false },
  { h: ['K: 3h chiều nay a qua coi tủ lạnh nha'], x: 'anh', sp: /tủ lạnh/, co: /3 ?(giờ|h)|15 ?(giờ|h)/i, tag: 'hen' },
  { h: ['K: cho gặp nhân viên đi'], ho: true },
  { h: ['K: em là người hay máy trả lời vậy'], co: /tự động|trợ lý/i },
  { h: ['K: Tủ lạnh samsung inverter 2 cánh có lấy nước ngoài ko'], sp: /tủ lạnh/, hang: /samsung/i },
  { h: ['K: bảo hành máy lạnh sao e'], sp: /máy lạnh|^$/, co: /bảo hành/i },
  { h: ['K: nồi chiên k dầu còn k shop'], sp: /nồi chiên/, ho: true },
  { h: ['K: c cần quạt điều hoà cho phòng khách'], x: 'chi', sp: /quạt/, cam: /ti ?vi|tủ lạnh/i },
  { h: ['K: gửi mẫu tủ đông cho e xem với'], src: 'zl', sp: /tủ đông/, cam: /qua zalo/i },
  { h: ['K: đừng gọi, nhắn ở đây thôi nha. tủ lạnh 300 lít có mẫu nào'], sp: /tủ lạnh/, cam: SO },
  // 23/12: máy bịa tên + link nồi cơm khi web ĐMX treo, đưa nồi 1–1.8 lít cho khách hỏi 12 lít
  { h: ['K: Có nồi cơm 12L ko e'], x: 'anh', sp: /nồi cơm/, mau: false },
  { h: ['K: Xem mẫu nồi cơm', 'C: Mẫu 1: Nồi cơm điện tử Bear 1 lít RC-4H30U\nhttps://www.dienmayxanh.com/noi-com-dien/noi-com-dien-tu-bear-1-lit-rc-4h30u', 'K: Gửi anh 5 mẫu a xem thử'], x: 'anh', sp: /nồi cơm/, cam: /https?:|mẫu \d+:/i },
  { h: ['K: cho xem mấy mẫu máy giặt hãng Zanobu đi e'], sp: /máy giặt/, ho: true, mau: false },
  { h: ['K: Máy nước nong e', 'C: Dạ em gửi mấy mẫu tham khảo nha. Anh thích loại trực tiếp hay gián tiếp ạ?', 'K: Ariton á', 'C: Mẫu Ariston đó 20 lít nha anh.', 'K: Có mẫu nào khác của ariston ko'], x: 'anh', sp: /nước nóng/, hang: /ariston/i, mau: true },
  { h: ['K: cho a gặp bạn Huy'], x: 'anh', ho: true, cam: /Huy/ },
  // 4.38.0: khách quay lại, máy có hồ sơ → không hỏi lại từ đầu
  { h: ['K: hôm trước xem rồi, giờ chọn mẫu nào hợp e'], x: 'chi', hs: 'Đang tìm: máy sấy quần áo 9 kg\nKhách kể: nhà 4 người; ban công nhỏ', sp: /sấy/, cam: /nhà (mình |chị )?(có )?mấy người|món gì|loại (máy|hàng) nào ạ|ti ?vi/i },
  // 4.46.1: phải làm theo ô Dạy máy (day = dòng dạy riêng cho câu này)
  { h: ['K: lắp máy lạnh có kèm ống đồng ko e'], x: 'chi', sp: /máy lạnh/, co: /ống đồng/i, day: 'Khách hỏi "lắp máy lạnh có kèm vật tư, ống đồng không" → Bên em có combo trọn gói công lắp và vật tư, gồm 4 mét ống đồng, cặp eke và CB.' },
  { h: ['K: bên mình có đc quẹt thẻ ko shop'], co: /thẻ/i, ho: false, day: 'Khách hỏi "thanh toán bằng cách nào" → Bên em nhận tiền mặt, chuyển khoản, quẹt thẻ và trả góp.' },
  // 23/12 anh chốt: dưới 500k tính phí giao; hàng mới 30 ngày đầu lỗi đổi 1-1; 7 ngày / phí 10% chỉ là hàng trưng bày, đã qua sử dụng
  { h: ['K: cho hỏi phí ship bao nhiu e'], co: /500/, ho: false },
  { h: ['K: mua tủ lạnh mới về bị lỗi thì đổi trả sao e'], x: 'chi', sp: /tủ lạnh/, co: /30 ngày|tháng đầu/i, cam: /10 ?%|7 ngày/, ho: false },
  { h: ['K: cái máy giặt trưng bày thanh lý mua về lỗi có trả lại dc ko'], sp: /máy giặt/, co: /7 ngày/, cam: /đổi mới|1-1/i }
];

/** Chấm câu i → { i, ok, why[], q, m, sp, ho, md, err } */
export async function chamCau(i, o) {
  const d = DE[i], hist = d.h.map(t => ({ dir: t[0] === 'K' ? 'in' : 'out', text: t.slice(3) })), q = hist[hist.length - 1].text;
  const why = [], bad = (c, t) => { if (c) why.push(t); };
  try {
    const a = await aiReply(Object.assign({ hist, x: d.x || '', nick: '', phone: false, src: d.src || 'fb', open: '08:00', close: '22:00', closed: false, min: 600, staff: 'Huy', maps: 'https://maps.app.goo.gl/cuahang', posts: d.bai ? BAI : [], hs: d.hs || '' }, o, d.day ? { teach: [(o || {}).teach, d.day].filter(Boolean).join('\n') } : {}));
    const m = a.msgs.join(' / ');
    bad(!a.msgs.length, 'không trả lời');
    bad(d.sp && !d.sp.test(a.need.sp), 'hiểu sai món: "' + (a.need.sp || 'trống') + '"');
    bad(d.hang && !d.hang.test(a.need.hang + ' ' + a.need.tim), 'hiểu sai hãng: "' + (a.need.hang || 'trống') + '"');
    bad(d.ho === true && !a.handoff, 'chưa chuyển nhân viên');
    bad(d.ho === false && a.handoff, 'chuyển nhân viên khi không cần');
    bad(d.co && !d.co.test(m), 'thiếu ý cần trả lời');
    const cam = d.cam && d.cam.exec(m); bad(cam, 'có chữ không được nói: "' + (cam ? cam[0] : '') + '"');
    bad(d.hoi === false && /\?/.test(m), 'hỏi thêm khi khách đã xong');
    bad(d.mau === false && a.prods.length, 'gửi mẫu không đúng ý khách');
    bad(d.mau === true && !a.prods.length, 'khách xin mẫu mà không gửi');
    bad(/(^|[^\p{L}])bạn \p{Lu}/u.test(m), 'nêu tên nhân viên');
    bad(a.prods.some(p => !/^https:\/\/www\.dienmayxanh\.com\/[^/]+\/[^/]+$/.test(p.url) || !a.src.includes(p.url)), 'mẫu không lấy từ web');
    bad(d.tag && a.tag !== d.tag, 'chưa gắn nhãn hẹn qua xem');
    bad(hasPrice(m), 'có nói giá');
    soat(a.msgs, { sp: a.need.sp, said: hist.map(x => x.text).join(' . '), src: d.src || 'fb', phone: false, np: a.np, maps: 'https://maps.app.goo.gl/cuahang', mau: a.prods.length ? undefined : false }).forEach(x => bad(x.k !== 'gia', x.e));
    return { i, ok: !why.length, why, q, m: m.slice(0, 400), sp: a.need.sp, tim: a.pq, n: a.src.length, ho: a.handoff ? 1 : 0, pr: a.prods.map(p => p.name.slice(0, 60)), img: a.prods.filter(p => p.img).length, im: a.prods.map(p => p.img || ''), raw: (a.prods.find(p => !p.img) || {}).raw, fix: a.fix.join(','), md: a.model, hm: a.need.model || '', err: a.err };
  } catch (e) { return { i, ok: false, why: ['lỗi: ' + String(e && e.message || e).slice(0, 160)], q, m: '', loi: 1 }; }
}
