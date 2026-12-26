// Chụp màn Leader ngày, Leader hình ảnh, tin của PG (hình thêm cho kb-ngan.mjs). Cần phiên TOKLN = người trực BCNB - MXH, TOKLD = Leader hình ảnh trên máy thử.
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright'); const U = process.env.MT || 'http://localhost:8799', RA = 'p'; fs.mkdirSync(RA, { recursive: true });
const b = await chromium.launch(), IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', R = {};
const M = ['#2F6FDE', '#1C9A76', '#D9822B', '#7A56C9'], ke = i => `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#E9EDF3"/><rect y="236" width="300" height="64" fill="#C9D2DE"/>${[0, 1].map(r => `<rect x="24" y="${104 + r * 96}" width="252" height="10" fill="#8794A8"/>` + [0, 1, 2].map(c => `<rect x="${36 + c * 80}" y="${44 + r * 96}" width="64" height="58" rx="5" fill="${M[(i + r + c) % 4]}"/>`).join('')).join('')}</svg>`;
const luu = async (p, ten, sel) => { const l = sel ? await p.locator(sel).first().boundingBox() : null; R[ten] = l ? [l.x, l.y, l.width, l.height].map(Math.round) : null; await p.screenshot({ path: `${RA}/${ten}.jpg`, type: 'jpeg', quality: 94 }); console.log(ten, R[ten]); };
async function mo(tok, xong) {   // xong: các việc hiện như đã làm (chỉ sửa dữ liệu trả về trong lúc chụp)
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: 3, userAgent: IOS }), p = await c.newPage();
  await c.addInitScript(t => { localStorage.setItem('tok', t); localStorage.setItem('coach3', '1'); localStorage.setItem('hd1', '1'); sessionStorage.setItem('pwLater', '1'); }, tok);
  let i = 0; await c.route('**drive.google.com/thumbnail**', r => r.fulfill({ contentType: 'image/svg+xml', body: ke(i++) }));
  await c.route(/\/api\/cca\/team/, r => r.fulfill({ json: { d: '2026-12-24', so: 5, chua: [], ds: [{ n: 'An', at: '09:20', files: ['a', 'b'] }, { n: 'Chi', at: '09:35', files: ['c'] }, { n: 'Dũng', at: '09:50', files: ['d', 'e'] }] } }));
  const tra = j => { j.bang = j.bang.slice(0, 1); j.bang[0].ds.forEach(v => { if ((xong || []).includes(v.id)) { v.st = 'x'; v.nv = j.me; v.at = j.now; } }); j.bang[0].x = j.bang[0].ds.filter(v => v.st).length; return j; };
  await c.route(/\/api\/cca(\?|$)/, async r => { const s = await r.fetch(); return r.fulfill({ json: tra(await s.json()) }); });
  await p.clock.install({ time: new Date('2026-12-24T10:05:00+07:00') }); await p.goto(U); await p.waitForTimeout(3500); await p.evaluate(() => document.querySelectorAll('.urg').forEach(x => x.remove())); await p.waitForTimeout(500); return p;
}
const bang = async (p, bp, cho = '[data-cc=st]') => { await p.evaluate(b => CCA.open(b), bp); await p.waitForSelector(cho, { timeout: 8000 }); await p.waitForTimeout(900); };
const toi = async (p, sel) => { await p.locator(sel).first().evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); };
const chon = id => `[data-cc=st][data-st=x][data-id=${id}]`;
const CA = async (tok, bp, pre, viec) => {
  let p = await mo(tok); await luu(p, pre + '_chip', '#ldChip'); await toi(p, '#tab-cv [data-cca-open]'); await luu(p, pre + '_dong', '#tab-cv [data-cca-open]');
  await bang(p, bp); for (const id of viec) { await toi(p, chon(id)); await luu(p, pre + '_' + id, chon(id)); }
  for (const [t, s] of [['chat', '[data-cc=chat]'], ['team', '[data-cc=team]']]) if (await p.locator(s).count()) { await toi(p, s); await luu(p, pre + '_' + t, s); if (t === 'team') { await p.locator(s).click(); await p.waitForTimeout(1500); await luu(p, pre + '_dat', '[data-t=x]'); } }
  p = await mo(tok, ['l1', 'l2', 'l3', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7']); await bang(p, bp, '[data-cc=gui]'); await luu(p, pre + '_gui', '[data-cc=gui]');
};
const viec = [() => CA('TOKLN', 'ld', 'ln', ['l1', 'l2', 'l3']), () => CA('TOKLD', 'ha', 'lh', ['h2', 'h4', 'h6', 'h7']),
  async () => { const p = await mo('TOKPG'); await luu(p, 'home_pg'); await p.locator('.tb4 [data-tab=tb]').click(); await p.waitForTimeout(800); await p.locator('#tab-tb [data-s=chung]').click(); await p.waitForTimeout(800); await p.locator('#tab-tb .nt:has-text("Họp nhanh")').click(); await p.waitForTimeout(1200); await luu(p, 'pg_tin', '#tab-tb .nt .a3-btn'); },
  async () => { const p = await mo('TOKPG'); await p.locator('#tab-cv .vi5-m[data-go="task:tiktok"]').click(); await p.waitForTimeout(900); await p.fill('#ttInput', 'https://vt.tiktok.com/ZSvidu123/'); await p.waitForTimeout(300); await p.locator('#ttBtn').click(); for (const i of [1, 2, 3]) { await p.waitForTimeout(600); await luu(p, 'pg_tt' + i); } }];
for (const r of await Promise.allSettled(viec.filter((f, i) => !process.argv[2] || process.argv[2].split(',').includes(String(i))).map(f => f()))) if (r.status === 'rejected') console.log('LỖI', r.reason.message.slice(0, 400));
fs.writeFileSync(RA + '/o3.json', JSON.stringify({ ...(fs.existsSync(RA + '/o3.json') ? JSON.parse(fs.readFileSync(RA + '/o3.json')) : {}), ...R })); await b.close();
