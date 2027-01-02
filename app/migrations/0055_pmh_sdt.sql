-- PMH lấy theo SĐT khách (cột don giờ giữ SĐT 10 số). Khách quay lại đợt sau vẫn lấy được cùng loại nên khoá trùng phải tính thêm đợt (het).
DROP INDEX IF EXISTS pmh_don;
CREATE UNIQUE INDEX IF NOT EXISTS pmh_don ON pmh(don, loai, het) WHERE st='lay';
