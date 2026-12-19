-- Bản chốt lịch tuần (08:01 Chủ nhật, sau khi khoá PG): pg = {tên:{ngày:loại}}, cfg = cấu hình PG lúc chốt
CREATE TABLE IF NOT EXISTS llv_snap (
  week TEXT PRIMARY KEY, at INTEGER NOT NULL, pg TEXT NOT NULL, cfg TEXT NOT NULL
);
