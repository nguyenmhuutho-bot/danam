-- Quỹ ST (4.30.0): thu, chi, tạm ứng của siêu thị. Khác "Kiểm quỹ" (tiền NV giữ, CVQL).
-- qst_gd = từng khoản + trạng thái. thu: no → nop → xong · chi: cho → duyet → chi → xong (tạm ứng: chi → ung → hd → xong) · tc từ chối · huy · cu = đã nhận thưởng trước khi dùng app
-- kieu: thuong (công ty chuyển về NV) | gop (cả nhóm góp) | thang (thu thẳng) | hoan (đã mua, lấy lại tiền) | ung (tạm ứng)
-- goc = số nhận trước thuế, thue = tiền thuế, tien = số vào/ra quỹ, thuc = thực chi của tạm ứng, sua = lần đổi gần nhất (ms, chống bấm trùng), ls = lịch sử
CREATE TABLE IF NOT EXISTS qst_gd (id TEXT PRIMARY KEY, loai TEXT NOT NULL, kieu TEXT NOT NULL, muc TEXT NOT NULL, nd TEXT NOT NULL DEFAULT '', nv TEXT NOT NULL DEFAULT '', ky TEXT NOT NULL DEFAULT '', goc INTEGER NOT NULL DEFAULT 0, thue INTEGER NOT NULL DEFAULT 0, tien INTEGER NOT NULL, thuc INTEGER, st TEXT NOT NULL, han INTEGER NOT NULL DEFAULT 0, ht TEXT NOT NULL DEFAULT '', anh TEXT NOT NULL DEFAULT '[]', bill TEXT NOT NULL DEFAULT '[]', tao INTEGER NOT NULL, by_ TEXT NOT NULL, sua INTEGER NOT NULL, ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS qst_gd_st ON qst_gd(st);
CREATE INDEX IF NOT EXISTS qst_gd_nv ON qst_gd(nv, tao);
CREATE INDEX IF NOT EXISTS qst_gd_ky ON qst_gd(kieu, ky);
-- qst_so = sổ quỹ: mỗi lần tiền vào (+) / ra (−) 1 dòng, KHÔNG sửa, KHÔNG xoá; huỷ = thêm dòng ngược. Số dư = tổng cột tien. t: thu | chi | dc (số dư đầu, điều chỉnh)
CREATE TABLE IF NOT EXISTS qst_so (id INTEGER PRIMARY KEY AUTOINCREMENT, gd TEXT NOT NULL DEFAULT '', ngay TEXT NOT NULL, t TEXT NOT NULL, muc TEXT NOT NULL DEFAULT '', nd TEXT NOT NULL DEFAULT '', nv TEXT NOT NULL DEFAULT '', tien INTEGER NOT NULL, ht TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, by_ TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS qst_so_ngay ON qst_so(ngay);
CREATE INDEX IF NOT EXISTS qst_so_gd ON qst_so(gd);
-- chốt tháng: cuoi = số dư sổ cuối tháng, so = số dư sổ lúc đếm, dem = tiền đếm thật
CREATE TABLE IF NOT EXISTS qst_chot (thang TEXT PRIMARY KEY, cuoi INTEGER NOT NULL, so INTEGER NOT NULL, dem INTEGER NOT NULL, ghi TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, by_ TEXT NOT NULL);
-- ảnh hoá đơn / bill đã tải lên (Drive, không chia sẻ công khai): chỉ nhận id có trong bảng này, xem ảnh qua máy chủ app
CREATE TABLE IF NOT EXISTS qst_anh (id TEXT PRIMARY KEY, by_ TEXT NOT NULL, at INTEGER NOT NULL);
