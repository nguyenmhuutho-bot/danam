-- Livestream PG (30/12): mỗi ngày 4 phiên, s = khung 1–4, gio = giờ live thật (khung 16:00 có thể dời 17:30), nv '' = chưa có người, tay = quản lý chọn, nhac = các lượt đã nhắc
CREATE TABLE IF NOT EXISTS lv (
  day TEXT NOT NULL, s INTEGER NOT NULL, gio TEXT NOT NULL, nv TEXT NOT NULL DEFAULT '', mon TEXT NOT NULL DEFAULT '', cd INTEGER NOT NULL DEFAULT 0,
  tay INTEGER NOT NULL DEFAULT 0, nhac INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0, xem INTEGER, files TEXT NOT NULL DEFAULT '[]', ghi TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (day, s)
) WITHOUT ROWID;
