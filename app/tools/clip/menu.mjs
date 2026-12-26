// Chụp thêm cho kb-menu.mjs: ảnh bảo hành gửi khách, trang Phiếu mua hàng (phieu/gas/Index.html với máy chủ giả, mã giả). node menu.mjs [0,1]
import { createRequire } from 'module'; import fs from 'fs';
const goc = new URL('../../../', import.meta.url).pathname, { chromium } = createRequire(import.meta.url)('playwright'); const U = process.env.MT || 'http://localhost:8799', RA = 'p', R = {}; fs.mkdirSync(RA, { recursive: true });
const b = await chromium.launch(), IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const luu = async (p, ten, sel) => { const l = sel ? await p.locator(sel).first().boundingBox() : null; R[ten] = l ? [l.x - 6, l.y - 6, l.width + 12, l.height + 12].map(Math.round) : null; await p.screenshot({ path: `${RA}/${ten}.jpg`, type: 'jpeg', quality: 94 }); console.log(ten, R[ten]); };
const ctx = () => b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: 3, userAgent: IOS });
const viec = [async () => {
  const c = await ctx(), p = await c.newPage(); await p.clock.install({ time: new Date('2026-12-24T10:05:00+07:00') }); await c.addInitScript(() => { localStorage.setItem('tok', 'TOKNV'); localStorage.setItem('coach3', '1'); localStorage.setItem('hd1', '1'); sessionStorage.setItem('pwLater', '1'); });
  await p.goto(U); await p.waitForTimeout(3500); await p.evaluate(() => document.querySelectorAll('.urg').forEach(x => x.remove())); await p.evaluate(() => modOpen ? modOpen('PBH') : PBH.open()).catch(() => p.evaluate(() => PBH.open()));
  await p.locator('[data-pb=tay]').click(); await p.waitForTimeout(800); await p.fill('#pbh-sdt', '0905000113'); await p.fill('#pbh-ten', 'Chị Lan'); await p.fill('#pbh-sp [data-s=ten]', 'Nồi cơm Toshiba RC-18'); await p.locator('#pbh-ngay').click().catch(() => {}); await p.waitForTimeout(2500);
  const t = p.locator('#pbh-sp button:has-text("12 tháng")'); if (await t.count()) await t.first().click(); await p.waitForTimeout(300); await luu(p, 'pbh_sp', '#pbh-sp .bg4-sp');
  await p.locator('[data-l=luu]').click(); await p.waitForTimeout(1200); await p.screenshot({ path: 'k/pbh1.jpg', type: 'jpeg' }); await p.waitForSelector('[data-a=zalo]:not([disabled])', { timeout: 9000 }); await p.waitForTimeout(900); await luu(p, 'pbh_zalo', '[data-a=zalo]'); await luu(p, 'pbh_anh', '.pbh-an');
}, async () => {
  const c = await ctx(), p = await c.newPage(); await p.clock.install({ time: new Date('2026-12-28T10:05:00+07:00') });
  await c.addInitScript(() => {
    const H = '2026-12-28', tg = (tab, loai, con) => ({ tab, loai, tong: 10, con, conHomNay: con, dung: 0, ngay: [{ ngay: H, tong: 10, con }] }), tong = [tg('Trang tính1', 'Tivi', 6), tg('Trang tính1', 'Tủ lạnh', 4), tg('DGD', 'Nồi cơm', 5), tg('DGD', 'Quạt', 3)];
    const nv = [{ ma: '10001', ten: 'Nguyễn Văn An' }], F = { appInit: () => ({ ver: '', homNay: H, nv, tong, daLay: [] }), appTongHop: () => ({ homNay: H, tong }), appLay: (ma, ten, loai, tab, don) => { const phieu = { id: 'x', own: true, xem: true, ma: 'MAUVIDU123', don, tab, loai, ngay: H, stt: 3, maNV: ma, tenNV: ten, gio: '28/12/2026 10:05:00' }; return { phieu, homNay: H, tong, daLay: [phieu] }; } };
    const mk = ok => new Proxy({}, { get: (_, k) => k === 'withSuccessHandler' ? f => mk(f) : k === 'withFailureHandler' ? () => mk(ok) : (...a) => setTimeout(() => ok(F[k](...a)), 50) }); window.google = { script: { run: mk(() => {}) } };
  });
  await c.route('http://pmh.local/', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(goc + '/phieu/gas/Index.html', 'utf8') }));
  await p.goto('http://pmh.local/'); await p.waitForTimeout(1500); await p.addStyleTag({ content: '*{animation:none!important}' }); await luu(p, 'pm_hd', '.guide');
  const toi = async s => { await p.locator(s).first().evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); };
  await p.fill('#ma', '10001'); await p.locator('#ten').click(); await toi('#form'); await luu(p, 'pm_ma', '#form .two');
  await p.locator('#loai').click(); await p.waitForTimeout(600); await luu(p, 'pm_loai', '#pickList .opt'); await p.locator('#pickList .opt').first().click(); await p.waitForTimeout(400);
  await p.fill('#don', '01896SO26120000015'); await p.waitForTimeout(300); await toi('#form'); await luu(p, 'pm_don', '.donWrap'); await luu(p, 'pm_lay', '#btnLay');
  await p.locator('#btnLay').click(); await p.waitForTimeout(3600); await toi('#kq'); await luu(p, 'pm_kq', '#kqQr'); await luu(p, 'pm_hoan', '#btnHoan');
}];
for (const r of await Promise.allSettled(viec.filter((f, i) => !process.argv[2] || process.argv[2].split(',').includes(String(i))).map(f => f()))) if (r.status === 'rejected') console.log('LỖI', r.reason.message.slice(0, 500));
fs.writeFileSync(RA + '/o4.json', JSON.stringify({ ...(fs.existsSync(RA + '/o4.json') ? JSON.parse(fs.readFileSync(RA + '/o4.json')) : {}), ...R })); await b.close();
