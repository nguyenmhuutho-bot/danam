// node chup.mjs <vai> <thư mục ra> [khoá,…]  : chụp từng bước bài hướng dẫn, kèm ô khoanh
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [vai, RA, loc] = process.argv.slice(2), U = (process.env.MT || 'http://localhost:8799'), W = 390, HH = 800; fs.mkdirSync(RA, { recursive: true });
const PUB = new URL('../../public/', import.meta.url).pathname; const w = {}; new Function('window', fs.readFileSync(PUB + 'hd-bai.js', 'utf8'))(w);
const L = w.HD5BAI.filter(x => x.v.includes(vai) && (!loc || loc.split(',').includes(x.k))).map(x => x.k), b = await chromium.launch();
async function chay(L) {
  const c = await b.newContext({ viewport: { width: W, height: HH }, isMobile: true, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: 3, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' }), p = await c.newPage();
  await c.addInitScript(t => { if (!localStorage.getItem('tok')) { localStorage.setItem('tok', t); localStorage.setItem('coach3', '1'); localStorage.setItem('hd1', '1'); sessionStorage.setItem('pwLater', '1'); } }, { nv: 'TOKNV', pg: 'TOKPG', ld: 'TOKLD' }[vai]);
  await c.addInitScript(() => { navigator.share = () => Promise.resolve(); navigator.canShare = () => true; });
  await p.goto(U); await p.waitForTimeout(900); await p.reload().catch(() => {}); await p.waitForFunction(() => window.ME && window.APP3 && typeof S !== 'undefined' && S.state, null, { timeout: 30000 }); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelectorAll('.urg').forEach(x => x.remove())); await p.addScriptTag({ url: '/hd.js?v=anh' }); await p.evaluate(() => HD5._t.bai());
  await p.addStyleTag({ content: '.hd5-b,.hd5-v,.hd5-x,.hd5-o{visibility:hidden!important;transition:none!important}' });
  for (const k of L) {
    const B = []; let n = 1, loi = '';
    try {
      p.evaluate(([k, v]) => { HD5.tour(k, v); }, [k, vai]);
      for (let i = 0; i < n; i++) {
        await p.waitForFunction(i => { const X = HD5._t.ON; return X && !X.ban && X.i === i && document.querySelector('.hd5-b').style.opacity === '1'; }, i, { timeout: 15000 }); await p.waitForTimeout(700);
        const x = await p.evaluate(() => { const X = HD5._t.ON, O = document.querySelector('.hd5-o'), r = O.getBoundingClientRect(); return { n: X.n, loi: X.loi.join('; '), t: document.querySelector('.hd5-b b').textContent, d: document.querySelector('.hd5-b p').textContent, r: O.classList.contains('k') ? null : [r.left, r.top, r.width, r.height].map(Math.round) }; });
        n = x.n; loi = x.loi || loi; x.f = `${vai}_${k}_${i + 1}.jpg`; await p.screenshot({ path: RA + '/' + x.f, type: 'jpeg', quality: 94 }); B.push(x); if (i < n - 1) await p.evaluate(() => { HD5._t.ON.tiep(); });
      }
    } catch (e) { loi = 'kẹt ' + (B.length + 1) + ' ' + e.message.slice(0, 90); }
    await p.evaluate(() => { if (HD5._t.ON) HD5._t.ON.huy(); }).catch(() => {});
    fs.writeFileSync(`${RA}/${vai}_${k}.json`, JSON.stringify(B, null, 1)); console.log(loi ? '✗' : '✓', vai, k, B.length, loi);
  }
  await c.close();
}
const N = 3; await Promise.all([...Array(N)].map((_, i) => chay(L.filter((x, j) => j % N === i)))); await b.close();
