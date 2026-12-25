// Trang nút "Đã nắm" chạy ở máy chủ Cloudflare gần Việt Nam (Worker chính đặt cạnh D1 bên Mỹ nên tải trang chậm hơn).
// Chỉ trả trang public/liff.html; ghi nhận thì chuyển thẳng cho Worker chính qua service binding.
import TRANG from '../public/liff.html';
const QUA = ['/api/line/ack', '/api/line/liff'];
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (QUA.includes(u.pathname)) return env.APP.fetch(req);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', { status: 405 });
    return new Response(TRANG, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' } });
  }
};
