-- Đặt VPP (4.30.0): danh mục + định mức, đơn đặt văn phòng phẩm mỗi tháng, xuất Excel gửi nhà cung cấp
-- vpp_sp.dm = số lượng tối đa mỗi tháng (0 = không giới hạn), an = 1 thì ẩn khỏi danh sách đặt
CREATE TABLE IF NOT EXISTS vpp_sp (id INTEGER PRIMARY KEY AUTOINCREMENT, nhom TEXT NOT NULL DEFAULT '', ten TEXT NOT NULL, dvt TEXT NOT NULL DEFAULT '', gia INTEGER NOT NULL DEFAULT 0, dm INTEGER NOT NULL DEFAULT 0, tt INTEGER NOT NULL DEFAULT 0, an INTEGER NOT NULL DEFAULT 0);
-- st: gom (đang gom, chỉ 1 đơn) → dat (đã chốt, gửi nhà cung cấp) → xong (đã nhận hàng) · huy. ky = tháng tính định mức (lúc chốt)
CREATE TABLE IF NOT EXISTS vpp_don (id TEXT PRIMARY KEY, ky TEXT NOT NULL DEFAULT '', st TEXT NOT NULL, tong INTEGER NOT NULL DEFAULT 0, nhan INTEGER, tao INTEGER NOT NULL, dat INTEGER NOT NULL DEFAULT 0, dat_by TEXT NOT NULL DEFAULT '', xong INTEGER NOT NULL DEFAULT 0, xong_by TEXT NOT NULL DEFAULT '', ghi TEXT NOT NULL DEFAULT '', ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS vpp_don_st ON vpp_don(st);
CREATE INDEX IF NOT EXISTS vpp_don_ky ON vpp_don(ky);
CREATE UNIQUE INDEX IF NOT EXISTS vpp_don_gom ON vpp_don(st) WHERE st='gom';
-- từng món của đơn; ten, dvt, gia, nhom chép lại lúc chốt (sau này đổi giá không ảnh hưởng đơn cũ); nhan = số thực nhận
CREATE TABLE IF NOT EXISTS vpp_ct (don TEXT NOT NULL, sp INTEGER NOT NULL, sl INTEGER NOT NULL, nhan INTEGER, ten TEXT NOT NULL DEFAULT '', dvt TEXT NOT NULL DEFAULT '', gia INTEGER NOT NULL DEFAULT 0, nhom TEXT NOT NULL DEFAULT '', tt INTEGER NOT NULL DEFAULT 0, by_ TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (don, sp));
