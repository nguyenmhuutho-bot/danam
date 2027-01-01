-- 4.122.0 (01/01): hộp thư chỉ tải lại khi có gì đổi. Số bản = ndem.at (src/demtin.js), trigger ở 0045 đã lo tin thêm / xoá / đã xem; thêm 2 chỗ còn thiếu: tin được đóng, việc được bấm xong.
CREATE TRIGGER IF NOT EXISTS ndem_dong AFTER UPDATE OF closed ON notifs WHEN NEW.closed IS NOT OLD.closed BEGIN DELETE FROM ndem WHERE (who='@admin' AND NEW.to_admin=1) OR (who<>'@admin' AND (NEW.to_staff='*' OR instr(NEW.to_staff,'|'||who||'|')>0)); END;
CREATE TRIGGER IF NOT EXISTS ndem_xong AFTER UPDATE OF done,files ON nstat BEGIN DELETE FROM ndem WHERE who=NEW.who; END;
-- Việc được giao còn mở (có hạn / cần ảnh): tìm việc cũ hơn 7 ngày chưa xong mà không dò cả bảng
CREATE INDEX IF NOT EXISTS notifs_viec ON notifs(at) WHERE closed=0 AND (due>'' OR need_img=1);
