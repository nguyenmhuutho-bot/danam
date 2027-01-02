-- Nhà mới + roadshow (4.142.0): st = 'thay' là nhà mới chụp nhanh, cần quay lại phát thư ngỏ (chưa có SĐT, chưa tính vào chỉ tiêu).
-- rs = mã buổi roadshow (tr_doc) · ai = bạn chụp, có thể là PG; nv là bạn quay lại
ALTER TABLE nm ADD COLUMN rs TEXT NOT NULL DEFAULT '';
ALTER TABLE nm ADD COLUMN ai TEXT NOT NULL DEFAULT '';
