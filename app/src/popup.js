// In popup giá (app 4.39.0): máy chủ chỉ đọc ảnh bảng giá bằng Gemini, không lưu gì. Danh sách, vẽ popup, dựng PDF đều ở máy người dùng (public/popup.js).
// Chỉ dùng model lite: bản flash chỉ 20 lượt/ngày, để dành cho Dashboard đọc ảnh. Đếm lượt ở kv popup_ai {d, n}.
import { nowInfo_ } from './gas/core.js';

const TOI_DA = 80;   // ảnh/ngày cả siêu thị: bot tin nhắn khách dùng chung lượt miễn phí
const CAU = 'Đây là ảnh bảng giá, tờ khuyến mãi hoặc màn hình có sản phẩm điện máy. Liệt kê từng sản phẩm có giá, theo thứ tự trên xuống. Trả JSON {"sp":[{"ten":"","goc":0,"giam":0,"qua":""}]}.\n' +
  '- ten: tên sản phẩm đúng như trong ảnh, giữ nguyên mã máy (chữ và số), bỏ mã hàng nội bộ và số thứ tự.\n- goc: giá chưa giảm / giá niêm yết / giá bị gạch, số nguyên đồng.\n- giam: giá sau giảm / giá khuyến mãi / giá bán cuối cùng, số nguyên đồng. Ảnh chỉ có 1 giá thì ghi vào giam, goc = 0.\n' +
  '- qua: quà tặng hoặc ghi chú ngắn của riêng sản phẩm đó, không có thì để trống.\nBảng ghi giá theo nghìn hoặc triệu thì đổi ra đồng (12.490 trong cột "nghìn đồng" = 12490000). Số nào mờ, bị che hoặc không chắc thì ghi 0, TUYỆT ĐỐI không đoán. Không lấy số tiền góp mỗi tháng, số tiền giảm, số lượng tồn làm giá. Không có sản phẩm nào thì sp = [].';
const tien = v => { const n = typeof v === 'number' ? v : +String(v == null ? '' : v).replace(/\D/g, ''); return n >= 1000 && n < 1e9 ? Math.round(n) : 0; };
const chu = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n);

/** Kết quả AI → danh sách sạch. AI đảo 2 giá thì đặt lại: số lớn = chưa giảm */
export function sachSp(r) {
  const L = Array.isArray(r) ? r : (r && Array.isArray(r.sp) ? r.sp : []);
  return L.slice(0, 60).map(x => {
    const ten = chu(x && x.ten, 120), a = tien(x && x.goc), b = tien(x && x.giam); if (!ten || !(a || b)) return null;
    return { ten, cu: a && b && a !== b ? Math.max(a, b) : 0, moi: a && b ? Math.min(a, b) : a || b, gc: chu(x.qua, 80) };
  }).filter(Boolean);
}

export function popupRoutes(H) {
  const { session, body, kvGet, kvSet, fail, gemini } = H;
  return {
    /** Đọc 1 ảnh: {img: data URL} → {sp:[{ten, cu, moi, gc}]}. Ai đăng nhập cũng dùng được */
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
