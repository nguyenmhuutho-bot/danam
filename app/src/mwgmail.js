/** Phần chạy trên portal MWG (lich.js › userscript): đọc mail "MÃ COUPON ÁP DỤNG CHO ..." của 19497 gửi về app (/api/pmh/may, src/pmh.js).
    Chỉ làm trong tab do tiện ích 58250 mở (K58.mail = mã máy); người dùng tự mở portal thì đứng im. Chỉ bấm mở đúng mail coupon, không bấm gì khác, không gửi tên hay nội dung mail khác.
    Trang là SPA, chưa biết cấu trúc nên chỉ dựa vào CHỮ trên màn hình. Chuỗi String.raw: không dùng dấu huyền và ${ } bên trong. */
export const MAIL = String.raw`
  if (/^portal\./.test(location.host)) {
    if (typeof K58 === 'undefined' || !K58.mail || window.__pm58) return; window.__pm58 = 1;
    const nfc = s => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim(), cho = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(), con = () => Date.now() - T0 < 210000;
    const doi = async (f, ms) => { const t = Date.now(); for (;;) { const v = f(); if (v) return v; if (Date.now() - t > ms) return null; await cho(400); } };
    const TD = /^MÃ COUPON ÁP DỤNG CHO/i, GIO = /(\d{1,2}:\d{2})\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/, MA = /Mã\s*Coupon\s*\d+\s*[-–—]/gi, dem = s => (String(s || '').normalize('NFC').match(MA) || []).length;
    const gui = d => new Promise(ok => GM_xmlhttpRequest({ method: 'POST', url: API.replace('/lich/import', '/pmh/may'), headers: { 'Content-Type': 'application/json', 'X-Lich-Key': KEY }, data: JSON.stringify(Object.assign({ id: K58.mail }, d)), onload: r => ok(r.status < 300 || !r.status), onerror: () => ok(false) }));
    const bao = async d => { for (let i = 0; i < 4; i++) { if (await gui(d)) break; await cho(5000); } if (K58.goi) K58.goi(); };
    /** Dòng trong danh sách: có giờ nhận và chỉ của 1 mail. Trả phần tử chữ tiêu đề để bấm */
    const dsMail = () => {
      const ra = [];
      for (const e of document.querySelectorAll('body *')) {
        if (e.children.length > 3 || !TD.test(nfc(e.textContent)) || [...e.children].some(c => TD.test(nfc(c.textContent)))) continue;
        const td = nfc(e.textContent); if (td.length > 250) continue;
        for (let p = e, i = 0; p && i < 8; p = p.parentElement, i++) { const t = nfc(p.textContent); if (t.length > 500) break; const g = GIO.exec(t); if (g && /19497/.test(t)) { ra.push({ e, td, luc: g[0], at: new Date(+g[4], g[3] - 1, +g[2]).getTime() }); break; } }
      }
      return ra;
    };
    /** Giờ nhận của mọi dòng đang hiện (để biết đã kéo tới mail cũ chưa) + khung kéo của danh sách */
    const dong = () => [...document.querySelectorAll('body *')].filter(e => !e.children.length || e.childElementCount < 3).filter(e => { const t = nfc(e.textContent); return t.length < 40 && GIO.test(t); });
    const khung = () => { for (let p = dong()[0]; p; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; return document.scrollingElement; };
    const keo = async v => { const k = khung(), cu = k.scrollTop; k.scrollTop = v === 0 ? 0 : cu + Math.max(200, k.clientHeight * 0.8); k.dispatchEvent(new Event('scroll', { bubbles: true })); await cho(1500); return khung().scrollTop !== cu; };
    const CU = Date.now() - 5 * 864e5, khoa = x => x.td + '|' + x.luc;
    async function gom() {
      const S = new Map(); let het = 0;
      for (let i = 0; i < 20 && con(); i++) {
        dsMail().forEach(x => { if (x.at > CU) S.set(khoa(x), { td: x.td, luc: x.luc }); });
        if (dong().some(e => { const g = GIO.exec(nfc(e.textContent)); return new Date(+g[4], g[3] - 1, +g[2]).getTime() < CU; })) break;
        if (await keo()) het = 0; else if (++het > 1) break;
      }
      await keo(0); return [...S.values()];
    }
    async function tim(k) {
      if (!dong().length) { history.back(); await doi(() => dong().length, 15000); }   // cửa sổ hẹp: mail che mất danh sách
      const co = () => dsMail().find(x => khoa(x) === k); let x = co(); if (x) return x;
      await keo(0); for (let i = 0; i < 20 && con(); i++) { if ((x = co())) return x; if (!(await keo())) { await cho(1000); return co(); } } return null;
    }
    /** Nội dung mail đang mở: khung nhỏ nhất chứa đủ mọi dòng mã và phần lưu ý (kể cả khi mail nằm trong khung con) */
    const noiDung = () => {
      const D = [document]; document.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument && f.contentDocument.body) D.push(f.contentDocument); } catch (e) {} });
      for (const d of D) {
        const all = d.body.innerText || '', n = dem(all); if (!n) continue;
        const luu = /LƯU Ý QUAN TRỌNG/i.test(all.normalize('NFC')); let p = [...d.querySelectorAll('body *')].find(e => dem(e.textContent) && ![...e.children].some(c => dem(c.textContent)));
        while (p && p !== d.body && !(dem(p.innerText) >= n && (!luu || /LƯU Ý QUAN TRỌNG/i.test(p.innerText.normalize('NFC'))))) p = p.parentElement;
        return (p || d.body).innerText;
      }
      return '';
    };
    (async () => {
      if (!/^\/mail-da-nhan/.test(location.pathname)) {
        await cho(6000); if (document.querySelector('input[type=password]') || /login|dang-nhap|signin|authen/i.test(location.pathname)) return bao({ st: 'dn' });
        if (!/^\/mail-da-nhan/.test(location.pathname)) { if (sessionStorage.getItem('pm58')) return bao({ st: 'loi', loi: 'Portal không vào được trang mail đã nhận.' }); sessionStorage.setItem('pm58', '1'); location.href = '/mail-da-nhan'; return; }
      }
      if (!(await doi(() => dong().length, 45000))) return bao(document.querySelector('input[type=password]') || /login|dang-nhap|signin|authen/i.test(location.pathname) ? { st: 'dn' } : { st: 'loi', loi: 'Không thấy danh sách mail trên portal.' });
      await cho(1500);
      const L = await gom(), ds = [], hong = []; let truoc = noiDung();
      for (const m of L) {
        if (!con()) { hong.push(m.td); continue; }
        const x = await tim(khoa(m)); if (!x) { hong.push(m.td); continue; }
        x.e.click();
        // chờ nội dung đổi sang mail vừa bấm và đứng yên
        const t = await doi(() => { const a = noiDung(); return a && a !== truoc ? a : null; }, 20000); if (!t) { hong.push(m.td); continue; }
        let a = t; for (let i = 0; i < 6; i++) { await cho(1200); const b = noiDung(); if (b === a) break; a = b; }
        truoc = a; ds.push({ td: m.td, text: a });
      }
      await bao({ st: L.length ? 'co' : 'khong', ds, hong });
    })().catch(e => bao({ st: 'loi', loi: 'Trang mail: ' + e.message }));
    return;
  }
`;
