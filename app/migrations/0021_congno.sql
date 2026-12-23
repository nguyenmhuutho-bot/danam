-- Công nợ (4.41.0): đơn đã xuất hàng nhưng chưa thu đủ tiền, đọc từ Google Sheet công nợ hệ thống (link ở kv cn_cfg, không ghi trong code).
-- nv = tên tài khoản app phụ trách ('' = chưa rõ), nvt = chữ "mã - họ tên" trong sheet, gan = 1: quản lý chọn tay người phụ trách
-- xuat = lúc xuất (ms), han = quá mốc này là quá 24 giờ · dau = app thấy lần đầu, thay = mốc "update đến" của bản sheet gần nhất còn đơn này
-- st: mo còn nợ | bill NV đã nộp bill, chờ sheet xác nhận | xong | bo quản lý thôi theo dõi · het = lúc đơn hết trong sheet (mo + het = thiếu bill)
CREATE TABLE IF NOT EXISTS cn_don (mdh TEXT PRIMARY KEY, nv TEXT NOT NULL DEFAULT '', nvt TEXT NOT NULL DEFAULT '', gan INTEGER NOT NULL DEFAULT 0, khach TEXT NOT NULL DEFAULT '', kho TEXT NOT NULL DEFAULT '', nhac TEXT NOT NULL DEFAULT '', no INTEGER NOT NULL DEFAULT 0, xuat INTEGER NOT NULL DEFAULT 0, gio INTEGER NOT NULL DEFAULT 0, han INTEGER NOT NULL, dau INTEGER NOT NULL, thay INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT 'mo', nop INTEGER NOT NULL DEFAULT 0, het INTEGER NOT NULL DEFAULT 0, xong INTEGER NOT NULL DEFAULT 0, anh TEXT NOT NULL DEFAULT '[]', ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS cn_don_st ON cn_don(st, xong);
CREATE INDEX IF NOT EXISTS cn_don_nv ON cn_don(nv, st);
-- ảnh bill đã tải lên: chỉ nhận id có trong bảng này, xem qua máy chủ app
CREATE TABLE IF NOT EXISTS cn_anh (id TEXT PRIMARY KEY, by_ TEXT NOT NULL, at INTEGER NOT NULL);
