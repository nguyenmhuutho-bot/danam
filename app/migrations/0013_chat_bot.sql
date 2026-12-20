-- app 4.6.0: trả lời tự động theo tình huống. Worker cũng tự thêm các cột này nếu thiếu (cols() trong src/chat.js).
ALTER TABLE chat_conv ADD COLUMN xung TEXT;      -- 'anh' | 'chi' | '' (chưa rõ)
ALTER TABLE chat_conv ADD COLUMN xung_m INTEGER; -- 1 = nhân viên chọn tay
ALTER TABLE chat_conv ADD COLUMN nick TEXT;      -- tên gọi ngắn (VD "Thọ")
ALTER TABLE chat_conv ADD COLUMN bot TEXT;       -- trạng thái máy trả lời {k, step, stop, why}
