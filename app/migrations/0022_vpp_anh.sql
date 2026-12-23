-- Hình sản phẩm Đặt VPP (4.42.0): mỗi món 1 hình, lưu thẳng trong D1 (data URL), không đưa vào repo
-- k = mã ngẫu nhiên trong đường dẫn ảnh (đổi hình thì đổi mã, máy khách nhớ ảnh vĩnh viễn) · nho = hình trong danh sách · lon = hình phóng to
CREATE TABLE IF NOT EXISTS vpp_anh (sp INTEGER PRIMARY KEY, k TEXT NOT NULL UNIQUE, nho TEXT NOT NULL, lon TEXT NOT NULL, at INTEGER NOT NULL, by_ TEXT NOT NULL DEFAULT '');
