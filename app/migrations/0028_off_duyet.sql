-- OFF của NV: st = 1 được nghỉ · 0 chờ quản lý duyệt (doanh thu dự kiến dưới mốc)
ALTER TABLE llv_busy ADD COLUMN st INTEGER NOT NULL DEFAULT 1;
