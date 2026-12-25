// Máy thử hướng dẫn: đồng hồ máy chủ đứng ở giờ mẫu (24/12/2026 10:05). GET /__gio?t=2026-12-24T21:10 để đổi giờ. Chỉ dùng tại máy, KHÔNG triển khai.
globalThis.MO_THU = '2026-01-01';   // app thật mở việc báo cáo từ 28/12/2026 (chuaMo_ trong gas/staff.js); máy thử chạy ngày 24/12 nên phải mở sẵn
const G = globalThis.Date; let moc = G.parse('2026-12-24T10:05:00+07:00'), goc = 0;
const nay = () => { const n = G.now(); if (!goc && n) goc = n; return moc + (goc ? n - goc : 0); };
globalThis.Date = class Date extends G { constructor(...a) { if (a.length) super(...a); else super(nay()); } static now() { return nay(); } };
export const dat = s => { moc = G.parse(s + ':00+07:00'); goc = 0; return nay(); };
