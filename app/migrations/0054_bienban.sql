-- Biên bản 4 bậc (02/01): dòng kind='bb' của line_viec thêm chuỗi, bậc, mức sàn, biên bản gốc (khi phát sinh vì nộp trễ)
ALTER TABLE line_viec ADD COLUMN chuoi TEXT NOT NULL DEFAULT '';
ALTER TABLE line_viec ADD COLUMN bac INTEGER NOT NULL DEFAULT 0;
ALTER TABLE line_viec ADD COLUMN san INTEGER NOT NULL DEFAULT 0;
ALTER TABLE line_viec ADD COLUMN goc INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS i_line_viec_nv ON line_viec (kind, staff);
