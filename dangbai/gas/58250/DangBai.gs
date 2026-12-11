/**
 * 58250 - AI · 📘 DUYỆT BÀI ĐĂNG GỢI Ý (gắn app "Đăng bài Fanpage" vào ADMIN 1)
 * --------------------------------------------
 * Cài đặt (1 lần):
 *  1. ＋ (Tệp) > Tập lệnh > đặt tên "DangBai" > dán toàn bộ file này.
 *  2. ＋ (Tệp) > HTML > đặt tên "DangBaiAdmin" > dán file DangBaiAdmin.html.
 *  3. Bot.gs › adminUi: thêm 'DangBaiAdmin' vào cuối danh sách
 *     ['ThongBaoAdmin', 'HeThongAdmin', 'MoRongAdmin', 'CVQLAdmin', 'LLVAdmin', 'VeSinhAdmin', 'DangBaiAdmin']
 *  4. Triển khai > Quản lý bản triển khai > ✏️ > Phiên bản mới > Triển khai (link web app giữ nguyên).
 *
 * Cách chạy: app "Đăng bài Fanpage" tự ghi tóm tắt vào tab "DangBai" của sheet dữ liệu này
 * (số bài chờ duyệt, bài đã duyệt chờ đăng, link trang duyệt). File này chỉ ĐỌC tab đó.
 * Bài đăng xong trên Facebook được app Đăng bài tự thêm vào "Bài share" ca sáng / chiều (sheet Posts).
 * Không sửa file cũ nào ngoài 1 dòng ở Bot.gs.
 */
function admin1DangBai(pw) {
  auth_(pw, 0);
  const sh = db_().getSheetByName('DangBai');
  if (!sh) return { none: true };
  const v = sh.getRange(1, 2, 2, 1).getDisplayValues();
  let o = {};
  try { o = JSON.parse(v[0][0] || '{}'); } catch (e) { o = {}; }
  o.upd = v[1][0] || '';
  return o;
}
