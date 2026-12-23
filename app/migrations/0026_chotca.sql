-- Chốt ca Kho, Thu ngân (4.50.0): thay 2 tab "KHO - CUỐI NGÀY", "THU NGÂN - CUỐI NGÀY" của Sheet LAYOUT. Danh sách việc + người ở kv cca_cfg.
-- day = ngày làm việc (sau 0 giờ tới 5 giờ sáng vẫn tính ngày hôm trước) · bp: kho | tn · vid = mã việc trong cca_cfg
-- st: x xong | c chưa (bắt buộc ghi lý do) | k không có | '' phải làm lại (quản lý yêu cầu chụp lại) · ten = tên việc lúc tick · tu = còn tồn từ ngày nào · ls = lịch sử
CREATE TABLE IF NOT EXISTS cca_viec (bp TEXT NOT NULL, day TEXT NOT NULL, vid TEXT NOT NULL, ten TEXT NOT NULL DEFAULT '', st TEXT NOT NULL DEFAULT '', nv TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL DEFAULT 0, ghi TEXT NOT NULL DEFAULT '', tu TEXT NOT NULL DEFAULT '', ls TEXT NOT NULL DEFAULT '', PRIMARY KEY (bp, day, vid)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS cca_viec_v ON cca_viec(bp, vid, day);
-- 1 dòng = bảng đã bấm Gửi báo cáo
CREATE TABLE IF NOT EXISTS cca_bang (bp TEXT NOT NULL, day TEXT NOT NULL, nv TEXT NOT NULL, at INTEGER NOT NULL, tre INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (bp, day)) WITHOUT ROWID;
-- ảnh trên Drive riêng tư · h = dHash 64 bit, sha = SHA-256 file gốc (chặn nộp lại ảnh cũ) · co = lý do gắn cờ "Cần xem" · ai = máy đọc được gì (JSON) · bo = NV đã bỏ ảnh · soat: '' | ok|người|ms | lai|người|ms, ly = vì sao chụp lại
CREATE TABLE IF NOT EXISTS cca_anh (id TEXT PRIMARY KEY, bp TEXT NOT NULL, day TEXT NOT NULL, vid TEXT NOT NULL, by_ TEXT NOT NULL, at INTEGER NOT NULL, h TEXT NOT NULL DEFAULT '', sha TEXT NOT NULL DEFAULT '', co TEXT NOT NULL DEFAULT '', ai TEXT NOT NULL DEFAULT '', bo INTEGER NOT NULL DEFAULT 0, soat TEXT NOT NULL DEFAULT '', ly TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS cca_anh_d ON cca_anh(day, bp, vid);
CREATE INDEX IF NOT EXISTS cca_anh_v ON cca_anh(bp, vid, day);
CREATE INDEX IF NOT EXISTS cca_anh_s ON cca_anh(sha);
