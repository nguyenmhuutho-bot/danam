-- Nhà mới, chưa gặp chủ (4.143.0). st thêm 'het' = đi 3 lần không gặp, thôi nhắc (chủ gọi lại vẫn báo được).
-- tho = 1: hình đang lưu là hình lúc để lại thư ngỏ · di = JSON các lần tới mà chưa gặp [[lúc, lý do, tên bạn đi]] · lai = "ngày giờ nên quay lại", vd "2027-01-05 chiều tối"
ALTER TABLE nm ADD COLUMN tho INTEGER NOT NULL DEFAULT 0;
ALTER TABLE nm ADD COLUMN di TEXT NOT NULL DEFAULT '';
ALTER TABLE nm ADD COLUMN lai TEXT NOT NULL DEFAULT '';
