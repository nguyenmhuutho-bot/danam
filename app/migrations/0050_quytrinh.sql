-- 4.127.0 (01/01): mục Quy trình. Nội dung quy trình là tài liệu nội bộ: chỉ nằm trong D1, không đưa vào repo.
-- st: ok NV xem được | cho mới có trên link, chờ quản lý gửi | an đã gỡ khỏi app. doi=1 bản gốc vừa đổi, chờ quản lý gửi lại. mat=1 không còn trên link.
-- cu=1 tóm tắt + chữ tìm kiếm là của bản trước. gui = lúc gửi NV gần nhất (0 = không cần bấm Đã nắm). ver = lần đổi nội dung gần nhất, máy dựa vào đó để tải lại.
CREATE TABLE IF NOT EXISTS qt(
  id TEXT PRIMARY KEY, path TEXT NOT NULL, ten TEXT NOT NULL, nhom TEXT NOT NULL DEFAULT '', trang INTEGER NOT NULL DEFAULT 0, ngay TEXT NOT NULL DEFAULT '',
  etag TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0, ql INTEGER NOT NULL DEFAULT 0, sc INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT 'cho',
  doi INTEGER NOT NULL DEFAULT 0, mat INTEGER NOT NULL DEFAULT 0, cu INTEGER NOT NULL DEFAULT 0, gui INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0, ver INTEGER NOT NULL DEFAULT 0,
  tk TEXT NOT NULL DEFAULT '', ct TEXT, chu TEXT);
CREATE TABLE IF NOT EXISTS qt_nam(id TEXT NOT NULL, gui INTEGER NOT NULL, nv TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(id, gui, nv));
CREATE TABLE IF NOT EXISTS qt_hoi(id INTEGER PRIMARY KEY AUTOINCREMENT, q TEXT NOT NULL, nv TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, tl TEXT NOT NULL DEFAULT '', tl_by TEXT NOT NULL DEFAULT '', tl_at INTEGER NOT NULL DEFAULT 0, doc TEXT NOT NULL DEFAULT '');
-- Tệp mới máy siêu thị lấy về, chờ viết tóm tắt (base64, mỗi mảnh 600 KB). Viết xong thì xoá.
CREATE TABLE IF NOT EXISTS qt_tep(id TEXT NOT NULL, manh INTEGER NOT NULL, tong INTEGER NOT NULL, du TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(id, manh));
