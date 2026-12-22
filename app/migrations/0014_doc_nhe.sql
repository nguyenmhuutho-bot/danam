-- app 4.25.2: mục lục nhỏ để số đỏ Tin nhắn không phải đọc hết danh sách khách.
CREATE INDEX IF NOT EXISTS chat_conv_unread ON chat_conv(unread) WHERE unread>0;
-- Mục lục chat_conv_draft (máy soạn sẵn) đã tạo trên D1 thật. Cột draft do worker tự thêm (cols() trong src/chat.js) nên dựng D1 mới thì chạy tay SAU lần chạy đầu:
-- CREATE INDEX IF NOT EXISTS chat_conv_draft ON chat_conv(draft) WHERE draft IS NOT NULL;
