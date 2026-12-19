-- Lịch làm việc trong app (19/12). Tuần = T2 → CN, week = ngày thứ 2 (yyyy-MM-dd).
-- NV siêu thị đăng ký bận: tối đa 1 ca/tuần (ca 1..6), ca = 0 nghĩa là "không bận".
CREATE TABLE IF NOT EXISTS llv_busy (
  week TEXT NOT NULL, name TEXT NOT NULL, day TEXT, ca INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL,
  PRIMARY KEY (week, name)
);
-- PG chọn ca: kind S sáng · C chiều · G gãy · OFF · ST siêu thị khác
CREATE TABLE IF NOT EXISTS llv_pg (
  week TEXT NOT NULL, name TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL, by TEXT,
  PRIMARY KEY (week, name, day)
);
-- Lịch chính thức lấy từ trang Quản lý phân ca MWG (nút Tampermonkey): mỗi người mỗi ngày 1 dòng, cas = "1,2,3"
CREATE TABLE IF NOT EXISTS llv_mwg (
  day TEXT NOT NULL, user TEXT NOT NULL, name TEXT, full TEXT, dept TEXT, cas TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL,
  PRIMARY KEY (day, user)
);
