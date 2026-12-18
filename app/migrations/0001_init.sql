-- Cài đặt chung (khoá VAPID, mật khẩu ADMIN đã băm, loại tin…)
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);

-- Nhân viên
CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);

-- Phiên đăng nhập (mỗi máy 1 phiên)
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  role TEXT NOT NULL,              -- admin | staff
  staff_id INTEGER,
  created INTEGER NOT NULL,
  last INTEGER NOT NULL,
  read_id INTEGER NOT NULL DEFAULT 0,   -- id thông báo cuối đã xem (tính số chưa đọc)
  ua TEXT
);

-- Thiết bị đã bật thông báo (Web Push)
CREATE TABLE IF NOT EXISTS devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL,             -- phiên đăng nhập
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created INTEGER NOT NULL,
  last_ok INTEGER,
  fails INTEGER NOT NULL DEFAULT 0,
  ua TEXT
);

-- Lịch sử thông báo
CREATE TABLE IF NOT EXISTS notifs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  url TEXT,
  to_admin INTEGER NOT NULL DEFAULT 1,
  to_staff TEXT NOT NULL DEFAULT ''   -- '*' = mọi NV, ',3,5,' = NV chọn, '' = không
);
CREATE INDEX IF NOT EXISTS notifs_at ON notifs(at);
