-- Báo giá (4.45.0): báo giá gửi khách, dựng PDF trên máy (public/bgpdf.js). Thông tin công ty, tài khoản, giá vật tư ở kv bg_cfg, bg_vt; tên + SĐT người báo giá kv bg_nv.
-- nv = tên tài khoản lập, nvt/nvs = tên + SĐT in trên báo giá · sp = [{ten,gia,giam,sl,km[]}] · vt = nhóm vật tư kèm theo ["ml","mg"…]
-- lan = bản sửa lần mấy (0 = bản đầu), gui = lúc gửi/tải bản hiện tại (0 = chưa gửi: sửa thì không tính là bản sửa)
-- st: cho khách chưa chốt | chot | khong · goi = ngày gọi lại, nhac = ngày nhắc gần nhất, nhan = số lần đã nhắc
CREATE TABLE IF NOT EXISTS bg (id TEXT PRIMARY KEY, so TEXT NOT NULL UNIQUE, nv TEXT NOT NULL, nvt TEXT NOT NULL DEFAULT '', nvs TEXT NOT NULL DEFAULT '', ten TEXT NOT NULL, sdt TEXT NOT NULL, cty TEXT NOT NULL DEFAULT '', mst TEXT NOT NULL DEFAULT '', dc TEXT NOT NULL DEFAULT '', sp TEXT NOT NULL, vt TEXT NOT NULL DEFAULT '[]', tong INTEGER NOT NULL DEFAULT 0, lan INTEGER NOT NULL DEFAULT 0, gui INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT 'cho', goi TEXT NOT NULL DEFAULT '', nhac TEXT NOT NULL DEFAULT '', nhan INTEGER NOT NULL DEFAULT 0, tao INTEGER NOT NULL, sua INTEGER NOT NULL, ngay TEXT NOT NULL, ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS bg_nv ON bg(nv, st, sua);
CREATE INDEX IF NOT EXISTS bg_st ON bg(st, sua);
CREATE INDEX IF NOT EXISTS bg_sdt ON bg(sdt, sua);
-- các bản đã gửi khách trước khi sửa (chép nguyên nội dung)
CREATE TABLE IF NOT EXISTS bg_ban (bg TEXT NOT NULL, lan INTEGER NOT NULL, d TEXT NOT NULL, PRIMARY KEY (bg, lan));
