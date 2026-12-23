-- Thông tin bảo hành gửi khách (4.49.0): ảnh dựng trên máy (public/bgpdf.js), bảng chỉ lưu nội dung để tìm lại và nhắc hỏi thăm.
-- nv = tên tài khoản lập, nvt/nvs = tên + SĐT in trên ảnh · ngay = ngày mua · xuat = ngày xuất hàng khi cx = 1 (MỌI mốc bảo hành tính từ đây), ngày hẹn giao khi cx = 0 ('' = chưa hẹn) · sp = [{ten,sl,th (tháng bảo hành hãng, 0 = theo hãng),them:[{n,th}],pk,dmx (1 = đổi trả tại ĐMX),kd}]
-- gui = lúc gửi khách (0 = chưa) · hoi = ngày nhắc: cx = 1 hỏi thăm khách trước khi hết 30 ngày đầu, cx = 0 chốt ngày xuất ('' = không nhắc), nhac = ngày nhắc gần nhất, nhan = số lần đã nhắc · st: mo | bo (đã xoá)
CREATE TABLE IF NOT EXISTS pbh (id TEXT PRIMARY KEY, nv TEXT NOT NULL, nvt TEXT NOT NULL DEFAULT '', nvs TEXT NOT NULL DEFAULT '', ten TEXT NOT NULL, sdt TEXT NOT NULL, mdh TEXT NOT NULL DEFAULT '', ngay TEXT NOT NULL, xuat TEXT NOT NULL DEFAULT '', cx INTEGER NOT NULL DEFAULT 1, sp TEXT NOT NULL, bg TEXT NOT NULL DEFAULT '', gui INTEGER NOT NULL DEFAULT 0, hoi TEXT NOT NULL DEFAULT '', nhac TEXT NOT NULL DEFAULT '', nhan INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT 'mo', tao INTEGER NOT NULL, sua INTEGER NOT NULL, ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS pbh_nv ON pbh(nv, sua);
CREATE INDEX IF NOT EXISTS pbh_sua ON pbh(sua);
CREATE INDEX IF NOT EXISTS pbh_sdt ON pbh(sdt, sua);
CREATE INDEX IF NOT EXISTS pbh_mdh ON pbh(mdh);
CREATE INDEX IF NOT EXISTS pbh_hoi ON pbh(hoi);
