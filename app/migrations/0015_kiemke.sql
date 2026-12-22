-- Kiểm kê (4.28.0): kỳ kiểm, nhóm hàng chia cho NV, danh mục ngành/nhóm hàng (mã theo ERP). Thay GAS kiemke/.
CREATE TABLE IF NOT EXISTS kk_ky (id TEXT PRIMARY KEY, ngay TEXT NOT NULL, han INTEGER NOT NULL, ghi TEXT DEFAULT '', tao INTEGER, by_ TEXT, dong INTEGER NOT NULL DEFAULT 0, sua INTEGER DEFAULT 0, nhac INTEGER DEFAULT 0, tre INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS kk_ky_dong ON kk_ky(dong);
-- bao = tên NV đã được báo gần nhất (khác nv = chưa báo); xong = giờ hoàn tất (ms); xn = câu xác nhận; ls = lịch sử
CREATE TABLE IF NOT EXISTS kk_chia (ky TEXT NOT NULL, ma TEXT NOT NULL, stt INTEGER, nganh TEXT DEFAULT '', ten TEXT DEFAULT '', nv TEXT DEFAULT '', bao TEXT DEFAULT '', xong INTEGER NOT NULL DEFAULT 0, xn TEXT DEFAULT '', ls TEXT DEFAULT '', PRIMARY KEY (ky, ma));
-- dung = 1: nhóm siêu thị đang kiểm (tick sẵn khi tạo kỳ) · 0: nhóm có trong ERP nhưng chưa dùng
CREATE TABLE IF NOT EXISTS kk_nhom (ma TEXT PRIMARY KEY, ten TEXT NOT NULL, nganh TEXT NOT NULL DEFAULT '', erp TEXT DEFAULT '', dung INTEGER NOT NULL DEFAULT 1);
