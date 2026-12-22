-- Kiểm kê 4.29.0: nhóm được app chọn ngẫu nhiên để quản lý kiểm lại.
-- soat: '' không chọn · '1' được chọn, chờ kiểm lại · 'ok|<người kiểm>|<ms>' đã kiểm lại đúng
ALTER TABLE kk_chia ADD COLUMN soat TEXT NOT NULL DEFAULT '';
