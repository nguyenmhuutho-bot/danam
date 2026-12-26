-- 4.95.0: vì sao khách đang chờ (dat Đặt hàng · kn Phàn nàn · gia Hỏi giá · goi Cần gọi · nv Cần nhân viên · cho Chờ), lúc bấm Nhận, giao tự động cho người trực
ALTER TABLE chat_conv ADD COLUMN cho TEXT;
ALTER TABLE chat_conv ADD COLUMN cho_at INTEGER;
ALTER TABLE chat_conv ADD COLUMN cho_n INTEGER;
ALTER TABLE chat_conv ADD COLUMN cho_k INTEGER;
ALTER TABLE chat_conv ADD COLUMN nhan INTEGER;
ALTER TABLE chat_conv ADD COLUMN giao INTEGER;
ALTER TABLE chat_conv ADD COLUMN in_text TEXT;
