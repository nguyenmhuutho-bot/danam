-- 4.113.0 (30/12): giảm lượt đọc phần thông báo.
-- Mục lục: theo loại tin (dọn tin khách, tìm tin cũ cùng loại), theo người gửi, tin khẩn còn mở
CREATE INDEX IF NOT EXISTS notifs_kind ON notifs(kind, at);
CREATE INDEX IF NOT EXISTS notifs_sender ON notifs(sender, id) WHERE sender IS NOT NULL;
CREATE INDEX IF NOT EXISTS notifs_gap ON notifs(lap) WHERE urgent=1 AND closed=0;
-- Số đỏ nhớ sẵn của từng người (who = tên NV hoặc '@admin', rid = read_id của phiên): n không tính tin im, m tính cả tin im.
-- Có dòng là số còn đúng: tin thêm / xoá / đổi người nhận, hoặc người đó xem tin thì trigger xoá dòng, lượt sau đếm lại. Quá 10 phút cũng đếm lại (unreadOf).
CREATE TABLE IF NOT EXISTS ndem (who TEXT NOT NULL, rid INTEGER NOT NULL, n INTEGER NOT NULL, m INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (who, rid)) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS ndem_them AFTER INSERT ON notifs BEGIN DELETE FROM ndem WHERE (who='@admin' AND NEW.to_admin=1) OR (who<>'@admin' AND (NEW.to_staff='*' OR instr(NEW.to_staff,'|'||who||'|')>0)); END;
CREATE TRIGGER IF NOT EXISTS ndem_xoa AFTER DELETE ON notifs BEGIN DELETE FROM ndem WHERE (who='@admin' AND OLD.to_admin=1) OR (who<>'@admin' AND (OLD.to_staff='*' OR instr(OLD.to_staff,'|'||who||'|')>0)); END;
CREATE TRIGGER IF NOT EXISTS ndem_sua AFTER UPDATE OF to_staff,to_admin,im,at ON notifs BEGIN DELETE FROM ndem; END;
CREATE TRIGGER IF NOT EXISTS ndem_xem AFTER INSERT ON nstat BEGIN DELETE FROM ndem WHERE who=NEW.who; END;
CREATE TRIGGER IF NOT EXISTS ndem_xem2 AFTER UPDATE OF seen ON nstat BEGIN DELETE FROM ndem WHERE who=NEW.who; END;
CREATE TRIGGER IF NOT EXISTS ndem_xem3 AFTER DELETE ON nstat BEGIN DELETE FROM ndem WHERE who=OLD.who; END;
