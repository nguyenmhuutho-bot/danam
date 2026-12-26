import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright'); const U = (process.env.MT || 'http://localhost:8799'), RA = 'p'; fs.mkdirSync(RA, { recursive: true });
const b = await chromium.launch(), IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const R = {}; const luu = async (p, ten, sel) => { const l = sel ? await p.locator(sel).first().boundingBox() : null; R[ten] = l ? [l.x, l.y, l.width, l.height].map(Math.round) : null; await p.screenshot({ path: `${RA}/${ten}.jpg`, type: 'jpeg', quality: 94 }); console.log(ten, R[ten]); };
async function mo(ua, tok, quyen) {
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: 3, userAgent: ua }), p = await c.newPage();
  await c.addInitScript(([t, q]) => { localStorage.setItem('tok', t); localStorage.setItem('coach3', '1'); localStorage.setItem('hd1', '1'); sessionStorage.setItem('pwLater', '1');
    if (q) { const m = window.matchMedia.bind(window); window.matchMedia = s => /standalone/.test(s) ? { matches: true, addEventListener() {}, addListener() {} } : m(s); Object.defineProperty(Notification, 'permission', { get: () => q }); if (!('serviceWorker' in navigator)) Object.defineProperty(navigator, 'serviceWorker', { value: { ready: new Promise(() => {}), register: () => new Promise(() => {}), getRegistration: async () => null, addEventListener() {} } }); } }, [tok, quyen]);
  await p.clock.install({ time: new Date('2026-12-24T10:05:00+07:00') }); await p.goto(U); await p.waitForTimeout(3500); await p.evaluate(() => document.querySelectorAll('.urg').forEach(x => x.remove())); await p.waitForTimeout(700); return p;
}
const viec = [
  async () => { const p = await mo(IOS, 'TOKNV', 'default'); await luu(p, 'yc_ios', '#yc58 .ok'); },
  async () => { const p = await mo(IOS, 'TOKNV', 'denied'); await luu(p, 'chan_ios', '#yc58 ol'); await luu(p, 'chan_ios_ok', '#yc58 .ok'); },
  async () => { const p = await mo(AND, 'TOKNV', 'denied'); await luu(p, 'chan_and', '#yc58 ol'); },
  async () => { const p = await mo(IOS, 'TOKNV', 'granted'); await luu(p, 'home_nv'); },
  async () => { const p = await mo(IOS, 'TOKNV'); await p.locator('.tb4 [data-tab=tb]').click(); await p.waitForTimeout(800); await p.locator('#tab-tb [data-s=chung]').click(); await p.waitForTimeout(800); await luu(p, 'tin_ds', '#tab-tb .nt:has-text("Họp nhanh")'); await p.locator('#tab-tb .nt:has-text("Họp nhanh")').click(); await p.waitForTimeout(1200); await luu(p, 'tin_mo', '#tab-tb .nt .a3-btn'); await p.locator('#tab-tb .nt .a3-btn').click(); await p.waitForTimeout(700); await luu(p, 'tin_xong'); await p.waitForTimeout(1500); await p.locator('#tab-tb .a3-seg button').nth(2).click(); await p.waitForTimeout(900); await luu(p, 'tin_daxong');
    await p.locator('.tb4 [data-tab=cv]').click(); await p.waitForTimeout(700); await p.locator('#tab-cv .vi5-m[data-go="task:tiktok"]').click(); await p.waitForTimeout(900); await p.fill('#ttInput', 'https://vt.tiktok.com/ZSvidu123/'); await p.waitForTimeout(300); await p.locator('#ttBtn').click(); for (const i of [1, 2, 3, 4]) { await p.waitForTimeout(600); await luu(p, 'tt_' + i); } await p.waitForTimeout(2500); await luu(p, 'tt_5'); },
];
for (const r of await Promise.allSettled(viec.map(f => f()))) if (r.status === 'rejected') console.log('LỖI', r.reason.message.slice(0, 200));
fs.writeFileSync(RA + '/o1.json', JSON.stringify(R)); await b.close();
