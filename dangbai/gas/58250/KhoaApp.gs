/**
 * 58250 - AI · KHOÁ TRANG CŨ TỪ 06:00 28/12/2026, chuyển hết sang app 58250
 * --------------------------------------------
 * Cài 1 lần (không sửa file cũ nào):
 *  1. ＋ (Tệp) > Tập lệnh > đặt tên "KhoaApp" > dán toàn bộ file này > Lưu. File phải nằm CUỐI danh sách tệp.
 *  2. Triển khai > Quản lý các bản triển khai > ✏️ > Phiên bản mới > Triển khai (link giữ nguyên).
 *  3. Thử: mở link trang cũ, thêm ?khoa=1 vào cuối. Thấy "đã chuyển sang app 58250" là được.
 *
 * Trước ngày khoá: mọi thứ chạy như cũ. Từ ngày khoá: trang chỉ còn báo chuyển, mọi lệnh gọi từ trang bị chặn,
 * bot LINE + tin nhắc tự động của GAS im. Riêng weeklyCleanup (dọn ảnh cũ trong Drive) vẫn chạy vì app dùng chung thư mục ảnh.
 * Mở khoá lại: xoá file này rồi triển khai phiên bản mới. Không xoá dữ liệu nào.
 */
(function (g) {
  var TU = new Date('2026-12-28T06:00:00+07:00').getTime();
  var APP = 'https://dmx58250.nguyenmhuutho.workers.dev';
  var MSG = 'Trang này đã khoá từ 28/12/2026. Mở app 58250 để làm tiếp.';
  var GIU = { weeklyCleanup: 1 };
  var HEN = { cronCheck: 1, planToday: 1, sysWatch: 1, sysBackup: 1, llvTick: 1 };   // hẹn giờ: im lặng, không báo lỗi về mail

  function trang() {
    return HtmlService.createHtmlOutput('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><style>' +
      '*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#f4f5f7;color:#0B1B3F;font:16px/1.55 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px}' +
      '.the{width:100%;max-width:440px;background:#fff;border-radius:20px;padding:24px 20px;box-shadow:0 2px 14px rgba(11,27,63,.1)}h1{font-size:22px;line-height:1.3;margin:0 0 8px}p{margin:0 0 14px;color:#4a5568}' +
      '.nut{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:14px;background:#0B1B3F;color:#fff;font-weight:700;text-decoration:none;margin:12px 0}.nut.phu{background:#fff;color:#0B1B3F;border:1.5px solid #c9d1e0}' +
      '</style></head><body><div class="the"><h1>58250 - AI đã chuyển sang app 58250</h1>' +
      '<p>Từ 28/12/2026 trang này không dùng nữa. Share, vệ sinh, TikTok, lịch làm việc đều làm trong app.</p>' +
      '<a class="nut" href="' + APP + '/" target="_top">Mở app 58250</a>' +
      '<a class="nut phu" href="' + APP + '/cai" target="_top">Cài app lên điện thoại</a>' +
      '<p style="margin:0">Cài xong thì xoá biểu tượng cũ. Chưa đăng nhập được thì báo quản lý.</p></div></body></html>')
      .setTitle('Đã chuyển sang app 58250').addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
  }
  function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

  if (Date.now() < TU) {   // chưa tới ngày: chỉ cho xem trước trang khoá bằng ?khoa=1
    var cu = g.doGet;
    g.doGet = function (e) { return e && e.parameter && e.parameter.khoa === '1' ? trang() : cu(e); };
    return;
  }
  Object.getOwnPropertyNames(g).forEach(function (n) {   // mọi hàm trang gọi được (tên không kết thúc bằng _)
    if (!/^[a-z]\w*$/.test(n) || /_$/.test(n) || GIU[n]) return;
    var f; try { f = g[n]; } catch (x) { return; }
    if (typeof f !== 'function' || /\[native code\]/.test(Function.prototype.toString.call(f))) return;
    try { g[n] = HEN[n] ? function () { } : function () { throw new Error(MSG); }; } catch (x) { }
  });
  g.doGet = trang;
  g.doPost = function (e) {
    var b = {}; try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { }
    if (b.liffAck) return json({ s: 'err', msg: 'Thông báo này của bot cũ, không còn ghi nhận.' });
    if (b.cvql) return json({ ok: false, err: MSG });
    return ContentService.createTextOutput('OK');
  };
})(globalThis);
