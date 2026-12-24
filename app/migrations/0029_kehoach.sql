-- Kế hoạch tháng (app 4.62.0): mỗi tháng 3 phần ch (Cơ hội) · tn (Tài nguyên) · pc (Phần cứng)
CREATE TABLE IF NOT EXISTS kh_ban (
  th TEXT NOT NULL,            -- YYYY-MM
  k TEXT NOT NULL,             -- ch | tn | pc
  d TEXT NOT NULL,             -- JSON nội dung
  st TEXT NOT NULL,            -- nhap | cho (chờ duyệt) | tra (trả lại) | duyet (đã duyệt, đã ghi Drive)
  ver INTEGER NOT NULL,        -- tăng mỗi lần lưu, chống 2 người ghi đè nhau
  by_ TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL,
  gui TEXT NOT NULL DEFAULT '', gui_at INTEGER NOT NULL DEFAULT 0,
  ly TEXT NOT NULL DEFAULT '', -- lý do trả lại
  ghi_at INTEGER NOT NULL DEFAULT 0, ghi_ver INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (th, k)
);
-- Quản lý tick tay việc app không có số: ma = c:<i> hoặc l:<i> theo id của dòng
CREATE TABLE IF NOT EXISTS kh_tick (th TEXT NOT NULL, ma TEXT NOT NULL, by_ TEXT NOT NULL, at INTEGER NOT NULL, gc TEXT NOT NULL DEFAULT '', PRIMARY KEY (th, ma));
CREATE TABLE IF NOT EXISTS kh_anh (id TEXT PRIMARY KEY, by_ TEXT NOT NULL, at INTEGER NOT NULL);
