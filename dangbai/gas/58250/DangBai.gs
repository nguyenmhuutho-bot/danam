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
 * (bài chờ duyệt, giờ trống hôm nay, link trang duyệt, mã kết nối). File này đọc tab đó;
 * bấm Bài sáng / Bài chiều / Đăng ngay ở ADMIN 1 → máy chủ gửi lệnh sang app Đăng bài (kèm mã kết nối).
 * Bài đăng xong trên Facebook được app Đăng bài tự thêm vào "Bài share" ca sáng / chiều (sheet Posts).
 * Không sửa file cũ nào ngoài 1 dòng ở Bot.gs.
 */
/** Đọc tóm tắt app Đăng bài (giữ mã kết nối ở máy chủ, không gửi xuống trình duyệt). */
function dbSum_() {
  const sh = db_().getSheetByName('DangBai');
  if (!sh) return null;
  const v = sh.getRange(1, 2, 2, 1).getDisplayValues();
  let o = {};
  try { o = JSON.parse(v[0][0] || '{}'); } catch (e) { o = {}; }
  o.upd = v[1][0] || '';
  return o;
}
function dbPublic_(o) {
  if (!o) return { none: true };
  const x = Object.assign({}, o); delete x.key; return x;
}
function admin1DangBai(pw) {
  auth_(pw, 0);
  return dbPublic_(dbSum_());
}
/** act: 'sang' | 'chieu' (giờ trống đầu tiên hôm nay của ca đó) | 'now' (đăng ngay) */
function admin1DangBaiAct(pw, id, act) {
  auth_(pw, 0);
  if (['sang', 'chieu', 'now'].indexOf(act) < 0) throw new Error('Lệnh không hợp lệ');
  const o = dbSum_();
  if (!o || !o.url || !o.key) throw new Error('Chưa kết nối được app Đăng bài. Mở app Đăng bài 1 lần rồi thử lại.');
  const res = UrlFetchApp.fetch(o.url, {
    method: 'post', contentType: 'text/plain', muteHttpExceptions: true, followRedirects: true,
    payload: JSON.stringify({ bridge: { key: o.key, id: String(id), act: act } })
  });
  let r = null;
  try { r = JSON.parse(res.getContentText()); } catch (e) {}
  if (!r) throw new Error('App Đăng bài không trả lời (mã ' + res.getResponseCode() + '). Thử lại sau ít phút.');
  const out = dbPublic_(r.sum ? Object.assign({ upd: nowInfo_().date + ' ' + nowInfo_().hm }, r.sum) : dbSum_());
  out.ok = !!r.ok; out.msg = r.msg || '';
  return out;
}
