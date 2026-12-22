-- app 4.25.2: mục lục nhỏ để cron mỗi phút và số đỏ Tin nhắn không phải đọc hết danh sách khách.
CREATE INDEX IF NOT EXISTS chat_conv_draft ON chat_conv(draft) WHERE draft IS NOT NULL;
CREATE INDEX IF NOT EXISTS chat_conv_unread ON chat_conv(unread) WHERE unread>0;
