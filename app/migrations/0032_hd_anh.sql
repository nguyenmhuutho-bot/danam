-- Hình hướng dẫn từng bước bot LINE gửi (app/tools/hd/anh.mjs dựng, anh-nap.mjs nạp). d = JPEG base64
CREATE TABLE IF NOT EXISTS hd_anh (k TEXT NOT NULL, v TEXT NOT NULL, ma TEXT NOT NULL UNIQUE, buoc INTEGER DEFAULT 0, d TEXT NOT NULL, PRIMARY KEY (k, v));
