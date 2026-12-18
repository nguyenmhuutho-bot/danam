-- Bản 3.0 (18/12): thông báo có Đã xem / Hoàn tất, tin khẩn, giao việc; Góp ý; hẹn giờ gửi
ALTER TABLE notifs ADD COLUMN urgent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE notifs ADD COLUMN img TEXT;
ALTER TABLE notifs ADD COLUMN sender TEXT;
ALTER TABLE notifs ADD COLUMN due TEXT;
ALTER TABLE notifs ADD COLUMN need_img INTEGER NOT NULL DEFAULT 0;
ALTER TABLE notifs ADD COLUMN closed INTEGER NOT NULL DEFAULT 0;
-- Ai đã xem / hoàn tất tin nào (who = tên NV hoặc '@admin')
CREATE TABLE IF NOT EXISTS nstat (
  nid INTEGER NOT NULL,
  who TEXT NOT NULL,
  seen INTEGER,
  done INTEGER,
  files TEXT,
  PRIMARY KEY (nid, who)
);
CREATE INDEX IF NOT EXISTS nstat_who ON nstat(who);
-- Góp ý của NV
CREATE TABLE IF NOT EXISTS gopy (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  who TEXT,              -- tên NV (ẩn danh vẫn lưu để chỉ máy gửi thấy, ADMIN không thấy)
  anon INTEGER NOT NULL DEFAULT 0,
  tok TEXT,              -- phiên gửi (để báo trả lời)
  cat TEXT NOT NULL,
  body TEXT NOT NULL,
  img TEXT,
  st INTEGER NOT NULL DEFAULT 0,   -- 0 mới · 1 đang xử lý · 2 đã xử lý
  reply TEXT,
  reply_at INTEGER
);
-- Tin hẹn giờ
CREATE TABLE IF NOT EXISTS sched (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  by TEXT,
  payload TEXT NOT NULL
);
