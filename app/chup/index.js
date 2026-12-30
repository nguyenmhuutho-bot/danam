// Chụp 1 bài Fanpage công khai bằng khung nhúng chính thức của Facebook (không đăng nhập). POST {url: link bài}. Gói miễn phí: 10 phút trình duyệt/ngày, 1 lượt/10 giây.
export default {
  async fetch(req, env) {
    const b = await req.json().catch(() => ({})), u = String(b.url || '');
    if (!/^https:\/\/(www|m)\.facebook\.com\//.test(u)) return new Response('link sai', { status: 400 });
    return env.BROWSER.quickAction('screenshot', {
      url: 'https://www.facebook.com/plugins/post.php?show_text=true&width=500&locale=vi_VN&href=' + encodeURIComponent(u),
      viewport: { width: 500, height: 300, deviceScaleFactor: 2 }, screenshotOptions: { fullPage: true, type: 'jpeg', quality: 85 }, gotoOptions: { waitUntil: 'networkidle0', timeout: 30000 }
    });
  }
};
