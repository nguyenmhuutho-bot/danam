/**
 * Chạy 1 LẦN trong GAS "58250 - AI" để chuyển cấu hình sang app mới.
 * Ghi toàn bộ Script Properties (TRỪ mật khẩu / token / mã bí mật) vào tab "XuatCauHinh"
 * của file "58250 - AI - Dữ liệu". Không đổi gì khác, không cần triển khai lại.
 * Chạy xong có thể xoá file này.
 */
function xuatCauHinh() {
  const all = PropertiesService.getScriptProperties().getProperties();
  const secret = /TOKEN|PW|PASS|PIN|SECRET|KEY|WH_|LOCK|FAIL/i;
  const rows = Object.keys(all).sort().filter(k => !secret.test(k)).map(k => {
    const v = String(all[k]);
    const parts = [];
    for (let i = 0; i < v.length; i += 45000) parts.push(v.slice(i, i + 45000));
    return [k, parts.length].concat(parts);
  });
  const ss = SpreadsheetApp.openById(all.DB_ID);
  const sh = ss.getSheetByName('XuatCauHinh') || ss.insertSheet('XuatCauHinh');
  sh.clear();
  const w = Math.max.apply(null, rows.map(r => r.length));
  const data = rows.map(r => r.concat(Array(w - r.length).fill('')));
  sh.getRange(1, 1, data.length, w).setNumberFormat('@').setValues(data);
  Logger.log('Đã xuất ' + rows.length + ' mục cấu hình (bỏ qua ' + (Object.keys(all).length - rows.length) + ' mục bí mật).');
}
