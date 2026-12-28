-- 4.107: tin quan trọng quản lý bật "Cần xác nhận" (xn = 1): nhân viên phải bấm Đã nắm, chưa bấm thì app nhắc lại
ALTER TABLE notifs ADD COLUMN xn INTEGER;
CREATE INDEX IF NOT EXISTS notifs_xn ON notifs(at) WHERE xn=1;
