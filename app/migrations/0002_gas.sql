-- Cấu hình chuyển từ Script Properties của GAS 58250 (giữ nguyên tên khoá)
CREATE TABLE IF NOT EXISTS props (k TEXT PRIMARY KEY, v TEXT);

-- Dữ liệu các tab Sheet cũ: mỗi dòng 1 hàng, c = mảng JSON các ô (chuỗi) đúng thứ tự cột của Sheet
CREATE TABLE IF NOT EXISTS rows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sheet TEXT NOT NULL,
  d TEXT NOT NULL DEFAULT '',   -- ngày (yyyy-MM-dd) để lọc nhanh
  c TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS rows_sd ON rows(sheet, d);

-- Tài khoản đăng nhập (theo tên nhân viên trong STAFF). Chưa có dòng = mật khẩu mặc định, quyền NV.
CREATE TABLE IF NOT EXISTS acct (
  name TEXT PRIMARY KEY,
  pw TEXT,                 -- JSON {salt,hash}; NULL = mặc định (tên không dấu + 1896)
  role INTEGER NOT NULL DEFAULT 0   -- 0 NV · 1 ADMIN 1 · 2 ADMIN 2
);

-- Phiên: gắn theo tên (bỏ staff_id cũ)
ALTER TABLE sessions ADD COLUMN name TEXT;
