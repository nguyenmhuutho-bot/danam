// Dựng hình hướng dẫn "từng bước trong 1 hình" cho bot LINE (src/line/hd.js): node anh.mjs <url máy thử> <thư mục ra> [--loc khoá,…] [--vai nv,pg,ld]
// Chạy đúng các bài trong hd-bai.js với dữ liệu ví dụ (không có dữ liệu thật), cắt quanh ô khoanh, ghép 2–3 cột. Ra <vai>_<khoá>.jpg, rồi nạp bằng anh-nap.mjs.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [U, RA, ...a] = process.argv.slice(2), o = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const LOC = o('loc') && o('loc').split(','), VAI = o('vai', 'nv,pg,ld').split(','), TOK = { nv: 'TOKNV', pg: 'TOKPG', ld: 'TOKLD' }, W = 390, HH = 800, TEN = { nv: '', pg: ' · PG', ld: ' · Leader' };
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public'), f64 = f => fs.readFileSync(path.join(PUB, f)).toString('base64'), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FONT = [400, 600, 700, 800].map(w => `@font-face{font-family:BV;font-weight:${w};src:url(data:font/ttf;base64,${f64('bvn' + w + '.ttf')})}`).join('');
fs.mkdirSync(RA, { recursive: true }); const b = await chromium.launch(); let hong = 0; const FB = path.join(RA, 'buoc.json'), BUOC = fs.existsSync(FB) ? JSON.parse(fs.readFileSync(FB, 'utf8')) : {};

function trang(T, vai, B) {
  const cot = B.length > 6 ? 3 : 2, w = 520, tl = w / W;
  for (let i = 0; i < B.length; i += cot) { const R = B.slice(i, i + cot), h = Math.max(...R.map(x => Math.min(430, Math.max(230, x.r ? x.r.h + 76 : 0)))); R.forEach(x => { x.h = h; x.y = x.r ? Math.max(0, Math.min(HH - h, x.r.h + 40 > h ? x.r.y - 26 : x.r.y + x.r.h / 2 - h / 2)) : 0; }); }
  return `<!doctype html><meta charset="utf-8"><style>${FONT}*{box-sizing:border-box;margin:0}body{width:${cot * w + (cot + 1) * 26}px;font-family:BV,sans-serif;background:#EEF2F8;color:#0B1B3F}
  .h{background:#0B1B3F;color:#fff;padding:30px 34px 28px}.h small{display:block;font-size:22px;font-weight:600;color:#F5C330;margin-bottom:6px}.h b{display:block;font-size:42px;line-height:1.2;font-weight:800}
  .g{display:grid;grid-template-columns:repeat(${cot},${w}px);gap:26px;padding:26px}.c{background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 2px 10px rgba(11,27,63,.12)}
  .i{position:relative;overflow:hidden;border-bottom:1px solid #DDE4EF}.i img{position:absolute;left:0;width:${w}px}
  .t{display:flex;gap:16px;padding:18px 20px 22px}.t i{flex:none;width:50px;height:50px;border-radius:25px;background:#F5C330;font:800 27px/50px BV;text-align:center}.t b{display:block;font-size:27px;line-height:1.25;font-weight:800}.t p{font-size:22px;line-height:1.42;margin-top:5px;color:#26365C}
  .f{padding:4px 34px 28px;font-size:21px;font-weight:600;color:#4A5876}</style>
  <div class="h"><small>HƯỚNG DẪN APP 58250${TEN[vai]}</small><b>${esc(T.n)}</b></div><div class="g">${B.map((x, i) => `<div class="c">${x.r ? `<div class="i" style="height:${Math.round(x.h * tl)}px"><img src="data:image/png;base64,${x.p}" style="top:${-Math.round(x.y * tl)}px"></div>` : ''}<div class="t"><i>${i + 1}</i><div><b>${esc(x.t)}</b><p>${esc(x.d)}</p></div></div></div>`).join('')}</div>
  <div class="f">Số liệu trong hình là ví dụ. Xem lại ngay trong app: bấm dấu ? ở đầu trang, chọn "${esc(T.n)}".</div>`;
}
async function chay(vai, L) {
  const c = await b.newContext({ viewport: { width: W, height: HH }, isMobile: true, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: 1.5, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' }), p = await c.newPage(), q = await b.newPage({ viewport: { width: 1640, height: 900 } });
  await c.addInitScript(t => { if (!localStorage.getItem('tok')) { localStorage.setItem('tok', t); localStorage.setItem('coach3', '1'); localStorage.setItem('hd1', '1'); sessionStorage.setItem('pwLater', '1'); } }, TOK[vai]);
  await c.addInitScript(() => { navigator.share = () => Promise.resolve(); navigator.canShare = () => true; });   // như điện thoại: nút ghi "Gửi PDF", không phải "Tải PDF"
  await p.goto(U); await p.waitForTimeout(900); await p.reload().catch(() => p.waitForTimeout(1500)); await p.waitForFunction(() => window.ME && window.APP3 && typeof S !== 'undefined' && S.state, null, { timeout: 20000 }); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelectorAll('.urg').forEach(x => x.remove())); await p.addScriptTag({ url: '/hd.js?v=anh' }); await p.evaluate(() => HD5._t.bai());
  await p.addStyleTag({ content: '.hd5-b,.hd5-v,.hd5-x{visibility:hidden!important}.hd5-o{box-shadow:0 0 0 4px #E8A800,0 0 0 9px rgba(245,195,48,.45),0 0 0 200vmax rgba(8,16,38,.3)!important;transition:none!important}.hd5-o.k{box-shadow:none!important}.hd5-o:after{animation:none!important;opacity:0}' });
  for (const k of L) {
    const T = await p.evaluate(k => { const x = HD5BAI.find(y => y.k === k); return { k, n: x.n }; }, k), B = []; let loi = '';
    try {
      p.evaluate(([k, v]) => { HD5.tour(k, v); }, [k, vai]);
      for (let i = 0, n = 1; i < n; i++) {
        await p.waitForFunction(i => { const X = HD5._t.ON; return X && !X.ban && X.i === i && document.querySelector('.hd5-b').style.opacity === '1'; }, i, { timeout: 12000 }); await p.waitForTimeout(420);
        const x = await p.evaluate(() => { const X = HD5._t.ON, O = document.querySelector('.hd5-o'), r = O.getBoundingClientRect(); return { n: X.n, loi: X.loi.join('; '), t: document.querySelector('.hd5-b b').textContent, d: document.querySelector('.hd5-b p').textContent, r: O.classList.contains('k') ? null : { y: r.top, h: r.height } }; });
        n = x.n; loi = x.loi; x.p = (await p.screenshot()).toString('base64'); B.push(x); if (i < n - 1) await p.evaluate(() => { HD5._t.ON.tiep(); });
      }
    } catch (e) { loi = 'kẹt bước ' + (B.length + 1) + ' ' + e.message.slice(0, 80); }
    await p.evaluate(() => { if (HD5._t.ON) HD5._t.ON.huy(); });
    if (loi) { hong++; console.log('✗', vai, k, loi); continue; }
    await q.setContent(trang(T, vai, B)); await q.evaluate(() => document.fonts.ready); const e = await q.$('body'), f = path.join(RA, vai + '_' + k + '.jpg'); await e.screenshot({ path: f, type: 'jpeg', quality: 80 }); BUOC[vai + '_' + k] = B.length;
    const s = await e.boundingBox(); console.log('✓', vai, k, B.length + ' bước', Math.round(s.width) + 'x' + Math.round(s.height), Math.round(fs.statSync(f).size / 1024) + ' KB');
  }
  await c.close();
}
const bai = (() => { const w = {}; new Function('window', fs.readFileSync(path.join(PUB, 'hd-bai.js'), 'utf8'))(w); return w.HD5BAI; })(), VIEC = [];
VAI.forEach(v => { const l = bai.filter(x => x.v.includes(v) && (!LOC || LOC.includes(x.k))).map(x => x.k), n = l.length > 12 ? 2 : 1; for (let j = 0; j < n; j++) { const m = l.filter((x, i) => i % n === j); if (m.length) VIEC.push([v, m]); } });
await Promise.all(VIEC.map(x => chay(...x))); await b.close(); fs.writeFileSync(FB, JSON.stringify(BUOC)); process.exit(hong ? 1 : 0);
