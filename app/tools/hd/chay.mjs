// Chạy hướng dẫn trên trình duyệt thật: node chay.mjs <url> [--ghi <tệp mẫu>] [--anh <thư mục>] [--loc khoá,khoá] [--vai nv,pg,ld,ql] [--rong 390] [--cao 800] [--toi] [--lui]
// --ghi: máy thử trả lời thật, ghi lại thành dữ liệu ví dụ (hd-mau.json). Không có --ghi: chạy đúng như người dùng (dữ liệu ví dụ), báo lỗi nếu thiếu mẫu / không thấy ô / có gọi máy chủ.
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [URL0, ...a] = process.argv.slice(2), o = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1] && !a[i + 1].startsWith('--') ? a[i + 1] : true; };
const TOK = { ql: 'TOKADMIN', nv: 'TOKNV', pg: 'TOKPG', ld: 'TOKLD' }, GHI = o('ghi'), ANH = o('anh'), LOC = o('loc') && String(o('loc')).split(','), W = +o('rong', 390), HH = +o('cao', 800), LUI = !!o('lui'), CHEO = !!o('cheo');
const VAI = String(o('vai', 'nv,pg,ld,ql')).split(','); let hong = 0, tong = 0;
const mau = GHI && fs.existsSync(GHI) ? JSON.parse(fs.readFileSync(GHI, 'utf8')) : {};
const gio = async (g, c) => { const t = '2026-12-24T' + (g || '10:05'); await fetch(URL0 + '/__gio?t=' + t); if (GHI && c) { const l = Date.parse(t + ':00+07:00') - Date.now(); await c.addInitScript(l => { window.__lech = l; }, l); for (const p of c.pages()) await p.evaluate(l => { window.__lech = l; }, l).catch(() => {}); } };   // lúc ghi, giờ điện thoại phải trùng giờ máy thử (lệch ngày thì nút của hôm nay bị ẩn)
const b = await chromium.launch(); if (ANH) fs.mkdirSync(ANH, { recursive: true });
async function chay(vai) {
  const c = await b.newContext({ viewport: { width: W, height: HH }, isMobile: W < 700, hasTouch: W < 700, serviceWorkers: 'block', colorScheme: o('toi') ? 'dark' : 'light' }), p = await c.newPage(), loi = [], goi = [];
  p.on('pageerror', e => loi.push('LỖI JS ' + e.message.slice(0, 160)));
  await c.addInitScript(t => { if (!localStorage.getItem('tok')) { localStorage.setItem('tok', t); localStorage.setItem('coach3', '1'); localStorage.setItem('hd1', '1'); sessionStorage.setItem('pwLater', '1'); } }, TOK[CHEO ? 'ql' : vai]);
  if (GHI) await c.addInitScript(() => { const D = Date, n = () => D.now() + (window.__lech || 0); window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(n()); } static now() { return n(); } }; });
  await gio('', c); await p.goto(URL0); await p.waitForTimeout(900); await p.reload().catch(() => p.waitForTimeout(1500)); await p.waitForFunction(() => window.ME && window.APP3 && typeof S !== 'undefined' && S.state, null, { timeout: 15000 }); await p.waitForTimeout(700);
  await p.evaluate(() => { document.querySelectorAll('.urg').forEach(x => x.remove()); });
  await p.addScriptTag({ url: '/hd.js?v=thu' }); if (GHI) await p.evaluate(() => { HD5._t.MAU = {}; HD5._t.M.ghi = {}; HD5._t.bai(); }); 
  await p.waitForTimeout(400); await p.evaluate(() => HD5._t.bai());
  p.on('request', r => { const u = r.url().replace(URL0, ''); if (!GHI && u.startsWith('/api/') && !/^\/api\/(vpp\/anh|boot|trmap)/.test(u)) goi.push(u); });
  const L = (await p.evaluate(v => HD5BAI.filter(x => x.v.indexOf(v) >= 0).map(x => ({ k: x.k, gio: x.gio || '', n: x.n })), vai)).filter(x => !LOC || LOC.includes(x.k)); let truoc = await p.evaluate(() => JSON.stringify(localStorage));
  for (const T of L) {
    tong++; const ma = vai + '_' + T.k, t0 = Date.now(), log = []; if (GHI) { await gio(T.gio, c); await p.evaluate(() => { HD5._t.M.ghi = {}; HD5._t.M.thieu = {}; HD5._t.M.vai = ''; }); }
    await p.evaluate(([k, v]) => { window.__loi = ''; HD5.tour(k, v).catch(e => { window.__loi = 'tour: ' + (e.stack || e.message).slice(0, 300); }); }, [T.k, vai]);
    let n = 0, het = false;
    const cho = () => p.waitForFunction(() => { const X = HD5._t.ON; return X && !X.ban && document.querySelector('.hd5-b').style.opacity === '1'; }, null, { timeout: GHI ? 25000 : 9000 });
    try {
      for (let i = 0; i < 30; i++) {
        await cho(); n = await p.evaluate(() => HD5._t.ON.n);
        await p.waitForTimeout(ANH ? 480 : 30); if (ANH) await p.screenshot({ path: `${ANH}/${ma}_${String(i + 1).padStart(2, '0')}.png` });
        if (!GHI || ANH) await p.evaluate(async () => { const v = () => ['.hd5-o', '.hd5-b'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.top, r.left, r.width, r.height].map(Math.round); }).join(); let a = v(), n = 0; for (let t = 0; t < 40 && n < 2; t++) { await new Promise(r => setTimeout(r, 45)); const b = v(); n = b === a ? n + 1 : 0; a = b; } });   // chờ khung trượt xong mới đo
        const tr = await p.evaluate(() => { const o = document.querySelector('.hd5-o').getBoundingClientRect(), b = document.querySelector('.hd5-b').getBoundingClientRect(), k = document.querySelector('.hd5-o').classList.contains('k'); return { k, de: !k && o.top < b.bottom - 1 && b.top < o.bottom - 1, ra: b.top < 0 || b.bottom > innerHeight + 1 || b.left < 0 || b.right > innerWidth + 1, ngoai: !k && (o.bottom < 20 || o.top > innerHeight - 10) }; });
        const do2 = !GHI || ANH; if (do2 && tr.ra) log.push(i + 1 + ': bong bóng tràn màn'); if (do2 && tr.ngoai) log.push(i + 1 + ': ô khoanh ngoài màn'); if (do2 && tr.de) log.push(i + 1 + ': bong bóng đè ô');
        if (await p.evaluate(() => [...document.querySelectorAll('body *')].some(e => !e.children.length && e.textContent.indexOf('Đang xem hướng dẫn, chưa lưu gì') >= 0 && e.getClientRects().length))) log.push(i + 1 + ': hiện báo "chưa lưu gì" dù chưa bấm lưu');
        if (LUI && i) { await p.evaluate(() => { HD5._t.ON.lui(); }); await cho(); const j = await p.evaluate(() => [HD5._t.ON.i, document.querySelector('.hd5-o').classList.contains('k')]); if (j[0] !== i - 1) log.push(i + 1 + ': quay lại sai bước ' + j[0]); await p.evaluate(() => { HD5._t.ON.tiep(); }); await cho(); }
        if (i === n - 1) { het = true; break; } await p.evaluate(() => { HD5._t.ON.tiep(); });
      }
    } catch (e) { log.push('KẸT ở bước ' + await p.evaluate(() => HD5._t.ON && HD5._t.ON.i + 1).catch(() => '?')); }
    const r = await p.evaluate(() => { const X = HD5._t.ON, M = HD5._t.M, z = { loi: (X ? X.loi : ['không mở được']).concat(window.__loi || []), thieu: Object.keys(M.thieu).map(k => k + (M.thieu[k] === 1 ? '' : ' → ' + M.thieu[k])), ghi: M.ghi }; if (X) X.huy(); return z; });
    log.push(...r.loi, ...loi.splice(0), ...r.thieu.map(x => 'thiếu mẫu ' + x.slice(0, 140)), ...[...new Set(goi.splice(0))].map(x => 'GỌI MÁY CHỦ ' + x));
    if (GHI) { const s = vai + (T.gio ? '@' + T.gio : ''); mau[s] = Object.assign(mau[s] || {}, r.ghi); }
    if (!GHI) { const s = await p.evaluate(() => { const o = {}; const g = Object.keys(localStorage).sort(); return JSON.stringify(localStorage); }); if (s !== truoc) { const a = JSON.parse(truoc), b = JSON.parse(s); log.push('bộ nhớ máy đổi: ' + [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(k => a[k] !== b[k]).join(', ')); truoc = s; } }
    if (log.length) hong++; console.log((log.length ? '✗ ' : '✓ ') + ma, n + ' bước', ((Date.now() - t0) / 1000).toFixed(1) + 's', log.length ? '\n    ' + log.join('\n    ') : '');
  }
  await c.close();
}
await Promise.all(GHI ? [VAI.reduce((q, v) => q.then(() => chay(v)), Promise.resolve())] : VAI.map(chay)); await gio();
if (GHI) { fs.writeFileSync(GHI, JSON.stringify(mau)); console.log('Đã ghi', GHI, Math.round(fs.statSync(GHI).size / 1024) + ' KB'); }
await b.close(); console.log(tong - hong + '/' + tong + ' bài đạt'); process.exit(hong ? 1 : 0);
