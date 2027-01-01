// In popup giá (app 4.39.0): máy chủ chỉ đọc ảnh bảng giá bằng Gemini, không lưu gì; giữ mật khẩu Wi‑Fi Demo để in và IP máy in (kv in_wifi {mk, ip}, KHÔNG ghi vào repo). Danh sách, vẽ popup, dựng PDF đều ở máy người dùng (public/popup.js).
// 4.54.0: bảng giá siêu thị chia 2-3 ô giá (Chỉ giao hàng · Giao + lắp đặt · Giao + lắp đặt + dịch vụ) thì LUÔN lấy ô Giao + lắp đặt (anh chốt 24/12). AI chỉ chép các ô, code chọn ô (chonO).
// Chỉ dùng model lite: bản flash chỉ 20 lượt/ngày, để dành cho Dashboard đọc ảnh. Đếm lượt ở kv popup_ai {d, n}.
import { nowInfo_ } from './gas/core.js';

const TOI_DA = 80;   // ảnh/ngày cả siêu thị: bot tin nhắn khách dùng chung lượt miễn phí
// Mã nhóm khớp DS trong public/pophinh.js, thêm nhóm thì thêm cả 2 nơi
const NHOM = 'tivi = Tivi, quatdh = Quạt điều hoà, maylanh = Máy lạnh, tudong = Tủ đông, tumat = Tủ mát, sbs = Tủ lạnh 2 cánh lớn, tulanh = Tủ lạnh, giattren = Máy giặt cửa trên, maygiat = Máy giặt cửa trước, maysay = Máy sấy quần áo, ruachen = Máy rửa chén, nuocnong = Máy nước nóng, locnuoc = Máy lọc nước, lockk = Máy lọc không khí, quat = Quạt, robot = Robot hút bụi, hutbui = Máy hút bụi, apsuat = Nồi áp suất, noichien = Nồi chiên, noicom = Nồi cơm điện, bepga = Bếp ga, hutmui = Máy hút mùi, bep = Bếp điện, bếp từ, loviso = Lò vi sóng, lonuong = Lò nướng, ep = Máy ép, xay = Máy xay, caphe = Máy pha cà phê, binhthuy = Bình thuỷ điện, sieutoc = Bình đun siêu tốc, binhgn = Bình giữ nhiệt, banui = Bàn ủi, saytoc = Máy sấy tóc, camngoai = Camera ngoài trời, camera = Camera trong nhà, tainghe = Tai nghe, loa = Loa, sacdp = Pin sạc dự phòng, dongho = Đồng hồ, tablet = Máy tính bảng, laptop = Laptop, mayin = Máy in, dienthoai = Điện thoại, chao = Chảo, noi = Nồi, bộ nồi, den = Đèn', MA = new Set(NHOM.split(', ').map(x => x.split(' = ')[0]).filter(x => /^[a-z]+$/.test(x)));
const CAU = 'Đây là ảnh bảng giá, tờ khuyến mãi hoặc màn hình có sản phẩm điện máy. Liệt kê từng sản phẩm có giá, theo thứ tự trên xuống. Trả JSON {"sp":[{"ten":"","goc":0,"giam":0,"o":[],"nhom":""}]}.\n' +
  '- ten: tên sản phẩm đúng như trong ảnh, giữ nguyên mã máy (chữ và số), bỏ mã hàng nội bộ và số thứ tự.\n- goc: giá chưa giảm / giá niêm yết / giá bị gạch, số nguyên đồng.\n- giam: giá sau giảm / giá khuyến mãi / giá bán cuối cùng, số nguyên đồng. Ảnh chỉ có 1 giá thì ghi vào giam, goc = 0. Bảng chia nhiều ô giá thì giam = giá in to của ô "Giá giao + lắp đặt" (ô có lắp đặt nhưng KHÔNG kèm dịch vụ bảo hành).\n' +
  '- o: CHỈ dùng khi bảng chia giá của cùng 1 sản phẩm thành 2-3 ô / cột theo cách mua, ví dụ "Giá chỉ giao hàng", "Giá giao + lắp đặt", "Giá giao + lắp đặt + dịch vụ bảo hành bảo dưỡng". Khi đó chép ĐỦ mọi ô theo thứ tự trái sang phải: {"cot":"tên ô đúng như trong ảnh","goc":giá bị gạch nằm trong chính ô đó hoặc 0,"gia":giá in to của ô đó}. Không gộp thành nhiều sản phẩm. Không lấy tiền ở các dòng bên dưới (phí giao hàng + lắp đặt, từng dịch vụ, trả chậm). Bảng thường thì o = [].\n' +
  '- Bỏ qua quà tặng, khuyến mãi, trả chậm, công lắp đặt.\n- nhom: mã nhóm hàng của sản phẩm, chọn đúng 1 mã trong danh sách: ' + NHOM + '. Tên chỉ có mã máy thì xét mã máy, hãng và chữ khác trong ảnh; không chắc hoặc không có nhóm hợp thì để trống.\nBảng ghi giá theo nghìn hoặc triệu thì đổi ra đồng (12.490 trong cột "nghìn đồng" = 12490000). Số nào mờ, bị che hoặc không chắc thì ghi 0, TUYỆT ĐỐI không đoán. Không lấy số tiền góp mỗi tháng, số tiền giảm, số lượng tồn làm giá. Không có sản phẩm nào thì sp = [].';
const tien = v => { const n = typeof v === 'number' ? v : +String(v == null ? '' : v).replace(/\D/g, ''); return n >= 1000 && n < 1e9 ? Math.round(n) : 0; };
const chu = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n);

const kd = s => chu(s, 80).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
/** Bảng chia nhiều ô giá → ô "Giao + lắp đặt" (có lắp đặt, KHÔNG kèm dịch vụ bảo hành). Giá gạch: của ô đó, không có thì lấy giá gạch in ở ô Chỉ giao hàng.
 *  Có ô đó mà không đọc được số thì để trống cho người nhập, không lấy ô khác thay. null = không phải bảng nhiều ô */
export function chonO(L) {
  L = (Array.isArray(L) ? L : []).map(x => ({ t: kd(x && x.cot), goc: tien(x && x.goc), gia: tien(x && x.gia) })).filter(x => x.t); if (L.length < 2) return null;
  L = L.filter(x => !/dich vu|bao hanh|bao duong/.test(x.t)); const c = L.find(x => /\blap\b/.test(x.t));
  if (!c) return { o: 'Không thấy ô Giá giao + lắp đặt trong bảng' };
  if (!c.gia) return { moi: 0, cu: 0, o: 'Chưa đọc được ô Giá giao + lắp đặt, nhập tay giúp' };
  const g = c.goc > c.gia ? c.goc : Math.max(0, ...L.map(x => x.goc)); return { moi: c.gia, cu: g > c.gia ? g : 0, o: 'Lấy ô Giá giao + lắp đặt' };
}

/** Kết quả AI → danh sách sạch. AI đảo 2 giá thì đặt lại: số lớn = chưa giảm */
export function sachSp(r) {
  const L = Array.isArray(r) ? r : (r && Array.isArray(r.sp) ? r.sp : []);
  return L.slice(0, 60).map(x => {
    const ten = chu(x && x.ten, 120), a = tien(x && x.goc), b = tien(x && x.giam), O = chonO(x && x.o), nh = MA.has(x && x.nhom) ? { nh: x.nhom } : {}; if (!ten) return null;
    if (O && O.moi != null) return { ten, cu: O.cu || (O.moi && a > O.moi ? a : 0), moi: O.moi, gc: '', o: O.o, ...nh };
    if (!(a || b)) return null;
    return { ten, cu: a && b && a !== b ? Math.max(a, b) : 0, moi: a && b ? Math.min(a, b) : a || b, gc: '', ...(O ? { o: O.o } : {}), ...nh };
  }).filter(Boolean);
}

export function popupRoutes(H) {
  const { session, body, kvGet, kvSet, fail, gemini } = H;
  return {
    /** Wi‑Fi + IP máy in để in từ điện thoại; chỉ người đã đăng nhập mới xem được, cấp 2 sửa */
    'GET /api/popup/wifi': async (env, req) => { await session(env, req); const w = (await kvGet(env, 'in_wifi')) || {}; return { mk: w.mk || '', ip: w.ip || '' }; },
    'POST /api/popup/wifi': async (env, req) => {
      await session(env, req, 2); const b = await body(req), w = (await kvGet(env, 'in_wifi')) || {};
      if (b.mk != null) { w.mk = String(b.mk).trim(); if (w.mk.length < 8 || w.mk.length > 63) fail(400, 'Mật khẩu Wi‑Fi từ 8 đến 63 ký tự.'); }
      if (b.ip != null) { w.ip = String(b.ip).trim(); if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(w.ip) || w.ip.split('.').some(x => +x > 255)) fail(400, 'IP máy in chưa đúng, VD: 192.168.1.20'); }
      await kvSet(env, 'in_wifi', w); return { mk: w.mk || '', ip: w.ip || '' };
    },
    /** Đọc 1 ảnh: {img: data URL} → {sp:[{ten, cu, moi, gc, nh}]}. Ai đăng nhập cũng dùng được */
    'POST /api/popup/doc': async (env, req) => {
      await session(env, req);
      const b = await body(req), m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.img || ''));
      if (!m) fail(400, 'Ảnh chưa đúng định dạng.'); if (m[2].length > 8e6) fail(400, 'Ảnh quá lớn.');
      const d = nowInfo_().date, k = (await kvGet(env, 'popup_ai')) || {}, n = k.d === d ? k.n : 0;
      if (n >= TOI_DA) fail(429, 'Hôm nay đã đọc đủ ' + TOI_DA + ' ảnh. Dùng file Excel hoặc Gõ / Dán nhé.');
      await kvSet(env, 'popup_ai', { d, n: n + 1 });
      return { sp: sachSp((await gemini(env, CAU, m[2], m[1], 2)).r) };
    }
  };
}
