-- Tuyến tờ rơi (chuyển từ GAS "Tờ rơi - Dữ liệu"): mỗi tài liệu 1 dòng.
-- col = loại (settings, staff, campaigns, track, photos, log, lead, ...), d = JSON (NULL = đã xoá, giữ dấu để máy khác đồng bộ)
CREATE TABLE IF NOT EXISTS tr_doc (
  col TEXT NOT NULL,
  id TEXT NOT NULL,
  ver INTEGER NOT NULL,
  d TEXT,
  PRIMARY KEY (col, id)
);
CREATE INDEX IF NOT EXISTS tr_doc_ver ON tr_doc(ver);
