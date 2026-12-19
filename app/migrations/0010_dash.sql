-- Dashboard 1896 (chuyển từ trang Claude sang app 20/12): mỗi "tài liệu" của trang cũ (meta/luyKeST, nhanVien/113118, …) là 1 dòng.
-- del = 1: đã xoá (giữ dòng để máy khác đồng bộ được việc xoá), at = thời điểm ghi (ms).
CREATE TABLE IF NOT EXISTS dash_doc (
  path TEXT PRIMARY KEY,
  d TEXT NOT NULL DEFAULT '{}',
  at INTEGER NOT NULL,
  del INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS dash_doc_at ON dash_doc(at);
