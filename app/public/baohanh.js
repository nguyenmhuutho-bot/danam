/* Thông tin bảo hành gửi khách sau khi mua (4.49.0): chụp phiếu bán hàng → điền sẵn → ảnh gửi Zalo. Máy chủ app/src/baohanh.js (/api/pbh*).
   Tên + SĐT khách được đọc NGAY TRÊN MÁY (tesseract, không gửi đi đâu) rồi che khỏi ảnh; ảnh đã che mới gửi máy chủ cho AI đọc mã đơn, ngày, sản phẩm. Không tìm được chỗ che thì bắt người bán kéo khung che, KHÔNG gửi ảnh chưa che.
   Dùng lại CSS qs- (quyst.js), bg4- (baogia.js: BGO.css) và chữ, logo, mã QR của bgpdf.js. CSS riêng bắt đầu bằng pbh-. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const so = s => String(s || '').replace(/\D/g, ''), dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '', dmy = d => d ? dm(d) + '/' + d.slice(0, 4) : '', short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const sdtT = s => String(s || '').replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3'), kd = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const phone = () => /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const wait = ms => new Promise(r => setTimeout(r, ms)), fresh = () => window.B4 && B4.load && B4.load(), VN = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const congNgay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const congThang = (d, n) => { const [y, m, g] = d.split('-').map(Number), c = new Date(Date.UTC(y, m - 1 + n, 1)), cuoi = new Date(Date.UTC(c.getUTCFullYear(), c.getUTCMonth() + 1, 0)).getUTCDate(); c.setUTCDate(Math.min(g, cuoi)); return c.toISOString().slice(0, 10); };
  const DAU = 30, HOTLINE = '1900 232 465', namT = n => n % 12 || n < 24 ? n + ' tháng' : n / 12 + ' năm';
  /** Hàng không bảo hành, đổi trả tại ĐMX (web ghi chỉ bảo hành tại hãng) */
  const DUNGCU = s => /^(bo )?(noi (?!com|chien|ap suat|lau dien|nau)|chao|dao |keo |thot|binh (giu nhiet|nuoc)|ly |ca |hop |to |chen |dia |muong|gia do|cay lau|quat giay)/.test(kd(s).toLowerCase());

  const CSS = '<style data-keep id="pbhcss">.pbh-cx>div{display:flex;gap:8px}.pbh-cx .a3-in{flex:1;min-width:0;margin:0}.pbh-cx .a3-btn{flex:none;width:auto;margin:0;padding:0 18px}' +
    '.pbh-ch{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:6px}.pbh-ch button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:104px;border-radius:20px;font-size:15.5px;font-weight:800;background:var(--a-card);color:var(--a-ink);box-shadow:inset 0 0 0 1.5px var(--a-line)}.pbh-ch button.on{background:#0B1B3F;color:#fff;box-shadow:none}html[data-theme=dark] .pbh-ch button.on{background:#F5C330;color:#0B1B3F}.pbh-ch .ic{width:28px;height:28px}' +
    '.pbh-dg{position:relative;border-radius:16px;overflow:hidden;background:#0B1B3F;margin-bottom:12px;touch-action:pan-y}.pbh-dg>img,.pbh-dg>canvas{display:block;width:100%;height:auto;max-height:58vh;object-fit:contain}.pbh-qt{position:absolute;left:0;right:0;top:0;height:64px;margin-top:-64px;background:linear-gradient(transparent,rgba(245,195,48,.55));animation:pbhq 1.6s linear infinite}@keyframes pbhq{to{top:calc(100% + 64px)}}@media (prefers-reduced-motion:reduce){.pbh-qt{animation:none;top:50%}}' +
    '.pbh-bu{display:flex;align-items:center;gap:10px;min-height:36px;font-size:15px;font-weight:700;color:var(--a-mut)}.pbh-bu i{flex:none;width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--a-line);display:grid;place-items:center;color:#fff}.pbh-bu .ic{width:14px;height:14px;display:none}.pbh-bu.on{color:var(--a-ink)}.pbh-bu.on i{box-shadow:inset 0 0 0 3px #F5B800}.pbh-bu.ok{color:var(--a-ink)}.pbh-bu.ok i{background:#16A34A;box-shadow:none}.pbh-bu.ok .ic{display:block}' +
    '.pbh-ke{position:absolute;left:0;right:0;background:#0B1B3F;touch-action:none;cursor:grab;display:grid;place-items:center;color:#fff;font-size:13px;font-weight:700}.pbh-ke i{position:absolute;left:50%;width:64px;height:44px;margin-left:-32px;touch-action:none;cursor:ns-resize}.pbh-ke i:after{content:"";position:absolute;left:8px;right:8px;top:19px;height:6px;border-radius:3px;background:#F5C330}.pbh-ke i.t{top:-22px}.pbh-ke i.b{bottom:-22px}' +
    '.pbh-xl{box-shadow:inset 0 0 0 2px #F5B800!important}.pbh-w{display:flex;align-items:flex-start;gap:8px;margin:10px 2px 0;font-size:13.5px;font-weight:600;line-height:1.45;color:var(--a-mut)}.pbh-w .ic{flex:none;width:17px;height:17px;margin-top:1px}.pbh-w.ok{color:#15803D}html[data-theme=dark] .pbh-w.ok{color:#86EFAC}.pbh-w.r{color:#B45309}html[data-theme=dark] .pbh-w.r{color:#FCD34D}.pbh-w a{color:inherit;text-decoration:underline;text-underline-offset:3px}' +
    '.pbh-th{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.pbh-th .a3-chip{min-height:44px;margin:0}.pbh-th input{width:92px;min-height:44px}.pbh-tm{display:flex;align-items:center;gap:8px;min-height:40px;font-size:14px;font-weight:600}.pbh-tm span{flex:1}.pbh-tm button{width:44px;height:44px;margin-right:-12px;display:grid;place-items:center;color:var(--a-mut)}.pbh-tm .ic{width:16px;height:16px}' +
    '.pbh-an{display:block;width:100%;padding:0;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px var(--a-line),0 14px 18px -16px rgba(15,23,42,.45);margin-bottom:12px}.pbh-an canvas{display:block;width:100%;height:auto}.pbh-gh{font-size:14px;font-weight:600;line-height:1.5;margin:0 2px 12px;padding:12px 14px;border-radius:16px;background:#DCFCE7;color:#14532D}html[data-theme=dark] .pbh-gh{background:rgba(22,163,74,.22);color:#BBF7D0}' +
    '.pbh-i{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:#0E7490;background:#CFFAFE}.pbh-i .ic{width:20px;height:20px}html[data-theme=dark] .pbh-i{background:rgba(14,116,144,.35);color:#A5F3FC}' +
    '</style>';
  const css = () => { if (Q()) Q().css(); if (window.BGO && BGO.css) BGO.css(); if (!document.getElementById('pbhcss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const box = l => '<div class="qs-c">' + l.join('') + '</div>', H3 = t => '<div class="qs-h"><h3>' + t + '</h3></div>';
  const kv = (k, x) => x ? '<div class="qs-kv"><span>' + k + '</span><b>' + x + '</b></div>' : '';
  let PJ = null;
  const pdfJs = () => window.BGPDF && BGPDF._t.IMG ? BGPDF.nap() : PJ = PJ || new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/bgpdf.js?v=4.49.0'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Mạng yếu, chưa tải được mẫu ảnh. Thử lại nhé.')); }; document.head.appendChild(s); }).then(() => BGPDF.nap()).catch(e => { PJ = null; throw e; });

  /* ================= Đọc chữ ngay trên máy (tesseract.js 5.1.1, Apache-2.0): tải 1 lần ~3 MB, kiểm đúng mã băm rồi mới chạy, máy nhớ lại ================= */
  const CDN = 'https://cdn.jsdelivr.net/npm/', TEP = [
    ['tesseract.js-core@5.1.1/tesseract-core-simd-lstm.wasm.js', 'ce20eda9533cbed1e6c2b4276fbae1e0adc61b6754b5513084be601787b457cf'],
    ['tesseract.js@5.1.1/dist/worker.min.js', 'aca1229639fc9907d86f96e825955a2b7c5716d17f3bc3acd71f9c7ab66181fc'],
    ['@tesseract.js-data/vie@1.0.0/4.0.0_best_int/vie.traineddata.gz', '2284f610f262a1b19ec8df9f196b9ff6ce38ddb4a66329e998941df4b8961c8d']];
  async function tep([u, bam]) {
    const kho = await caches.open('doc-chu-v1').catch(() => null), dung = async r => { const b = await r.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join(''); return h === bam ? b : null; };
    const c = kho && await kho.match(CDN + u).catch(() => null), cu = c && await dung(c); if (cu) return cu;
    const r = await fetch(CDN + u); if (!r.ok) throw new Error('Mạng yếu'); const b = await dung(r); if (!b) throw new Error('Bộ đọc chữ bị sai'); if (kho) await kho.put(CDN + u, new Response(b.slice(0))).catch(() => {}); return b;
  }
  let TS = null, TW = null;
  const tatDoc = () => { if (TW) TW.terminate(); TS = TW = null; };   // đóng màn thì trả lại bộ nhớ
  const boDoc = () => TS = TS || (async () => {
    const [core, may, vie] = await Promise.all(TEP.map(tep)), u = URL.createObjectURL(new Blob([core, '\n;self.exports=undefined;\n', may], { type: 'text/javascript' })), w = TW = new Worker(u); let n = 0; const cho = {};
    w.onmessage = e => { const m = e.data, c = cho[m.jobId]; if (!c || m.status === 'progress') return; delete cho[m.jobId]; m.status === 'resolve' ? c[0](m.data) : c[1](new Error(String(m.data))); };
    w.onerror = e => { Object.values(cho).forEach(c => c[1](new Error(e.message || 'Bộ đọc chữ lỗi'))); TS = null; };
    const goi = (action, payload) => new Promise((ok, no) => { const jobId = 'j' + (++n); cho[jobId] = [ok, no]; w.postMessage({ workerId: 'w', jobId, action, payload }); });
    await goi('load', { options: { lstmOnly: true, corePath: '', logging: false } }); await goi('loadLanguage', { langs: [{ code: 'vie', data: new Uint8Array(vie) }], options: { cacheMethod: 'none', gzip: true, lstmOnly: true } }); await goi('initialize', { langs: 'vie', oem: 1, config: {} }); await goi('setParameters', { params: { tessedit_pageseg_mode: '6' } }); URL.revokeObjectURL(u);
    return async cv => { const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)), d = await goi('recognize', { image: new Uint8Array(await b.arrayBuffer()), options: {}, output: { text: false, blocks: true, hocr: false, tsv: false } }), L = []; (d.blocks || []).forEach(k => k.paragraphs.forEach(p => p.lines.forEach(l => L.push({ t: l.text.trim(), y0: l.bbox.y0, y1: l.bbox.y1 })))); return L.sort((a, b) => a.y0 - b.y0); };
  })().catch(e => { TS = null; throw e; });
  /** Các dòng chữ → { ten, sdt, che: [[y0, y1]] } hoặc null nếu không chắc chỗ có thông tin khách */
  function timKhach(L, H) {
    const K = L.map(l => kd(l.t).toLowerCase().replace(/^[^a-z0-9]+/, '')), cao = l => l.y1 - l.y0, tb = L.length ? L.map(cao).sort((a, b) => a - b)[L.length >> 1] : 20;
    const sau = (i) => L[i].t.replace(/^[^:;]{4,18}[:;]\s*/, '').trim(), so10 = t => (so(String(t).replace(/[oO]/g, '0').replace(/[lI|]/g, '1')).match(/^(?:84|0)\d{9}/) || [''])[0].replace(/^84(?=\d{9}$)/, '0');
    const iT = K.findIndex(k => /^kh[a-z]{1,3}h h[a-z]{2,3}\w?\s*[:;.]/.test(k) && k.length > 14), iS = K.findIndex((k, i) => i > iT && /^[dđ][a-z]{2,3}n th[a-z]{2,3}i?\s*[:;.]?/.test(k)); if (iT < 0 || iS < 0 || iS - iT > 6) return null;
    const sdt = so10(sau(iS)), het = K.findIndex((k, i) => i > iS && /^(gi[a-z] giao|h[a-z]nh th[a-z]c|[dđ][a-z]n gi[a-z]\b|s[a-z] l[a-z]+ng|th[a-z]nh ti[a-z]n)/.test(k)), che = [];
    let cuoi = het > 0 ? L[het].y0 - tb * .1 : 0; if (!cuoi) { let i = iS; while (i + 1 < L.length && i < iS + 3 && /dia ?chi/.test(K[i + 1])) i++; cuoi = L[i].y1 + tb * 1.6; }
    che.push([Math.max(0, L[iT].y0 - tb * .35), Math.max(cuoi, L[iS].y1 + tb * .3)]);
    const ky = K.findIndex((k, i) => i > iS && (/thu ng[a-z]n|\(?k[yi],? h[a-z] t[a-z]n/.test(k) || /^kh[a-z]{1,3}h h[a-z]{2,3}\w?\b/.test(k) && !/[:;]/.test(k.slice(0, 14)))); if (ky > 0) che.push([Math.max(0, L[ky].y0 - tb * .4), H]);   // chỗ ký tên
    L.forEach((l, i) => { if (i !== iS && so10((/0[\d .]{9,13}/.exec(l.t) || [''])[0]) && !/so\d{8}/.test(K[i])) che.push([Math.max(0, l.y0 - tb * .3), l.y1 + tb * .3]); });   // số điện thoại viết thêm ở chỗ khác
    const ten = sau(iT).replace(/[^\p{L}\s.()-]/gu, ' ').replace(/\s+/g, ' ').trim(); return { ten: ten.length > 1 && /\p{L}{2}/u.test(ten) ? ten : '', sdt, che };
  }
  const veAnh = async src => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c; };
  const cheAnh = (cv, l) => { const c = cv.getContext('2d'); c.fillStyle = '#0B1B3F'; l.forEach(([a, b]) => c.fillRect(0, Math.floor(a), cv.width, Math.ceil(b - a))); return cv; };

  /** Chụp / chọn ảnh → đọc → mở phần nhập đã điền sẵn */
  function chupPhieu(may, after) {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; if (may) f.capture = 'environment'; f.style.display = 'none'; document.body.appendChild(f);
    const doc = boDoc(); doc.catch(() => {}); f.oncancel = () => f.remove();
    f.onchange = async () => { const y = f.files[0]; f.remove(); if (y) docPhieu(y, doc, after); }; f.click();
  }
  async function docPhieu(tepAnh, doc, after) {
    let dong = false; const B = ['Đọc tên, số điện thoại trên máy này', 'Che thông tin khách', 'Đọc mã đơn, ngày, sản phẩm'];
    const s = sheet('Đọc phiếu', '<div class="pbh-dg"></div><div id="pbh-b">' + B.map(b => '<div class="pbh-bu"><i>' + ic('check') + '</i>' + b + '</div>').join('') + '</div><div class="bg4-lk"><button type="button" class="qs-lk" data-tay>Nhập tay luôn</button></div>', { onClose: () => { dong = true; } });
    const q = x => s.body.querySelector(x), buoc = n => s.body.querySelectorAll('.pbh-bu').forEach((b, i) => { b.className = 'pbh-bu' + (i < n ? ' ok' : i === n ? ' on' : ''); }), V = { kh: { ten: '', sdt: '' }, mdh: '', ngay: '', sp: [], canh: [] };
    const xong = async o => { if (dong) return; s.close(); await wait(220); lapSheet(null, after, Object.assign(V, o)); }; q('[data-tay]').onclick = () => xong({ canh: [], tay: 1 }); buoc(0);
    try {
      const cv = await veAnh(await window.compress(tepAnh, 2200, .92)), dg = q('.pbh-dg'); dg.appendChild(cv); dg.insertAdjacentHTML('beforeend', '<div class="pbh-qt"></div>');
      let k = null; try { const d = await Promise.race([doc.catch(() => boDoc()), wait(45000).then(() => { throw new Error('lâu quá'); })]); k = timKhach(await d(cv), cv.height); } catch (e) { console.warn('đọc chữ', e); } if (dong) return;
      if (k) { V.kh.ten = k.ten; V.kh.sdt = k.sdt; } else { V.tuNhap = 1; k = { che: await cheTay(s, cv) }; if (dong) return; } buoc(1); cheAnh(cv, k.che); await wait(350); buoc(2);
      const r = await J('/api/pbh/doc', { img: cv.toDataURL('image/jpeg', .85) }); if (dong) return; buoc(3); await wait(250);
      const canh = r.canh.slice(); if (!V.kh.ten) canh.push('ten'); if (!/^0\d{9}$/.test(V.kh.sdt)) canh.push('sdt'); xong({ mdh: r.mdh, ngay: r.ngay, xuat: r.xuat, cx: r.cx, sp: r.sp.map(x => spMoi(x)), qua: r.qua, canh, doc: 1 });
    } catch (e) { if (dong) return; toast(e.message, 'err'); xong({ canh: ['sp'], tay: 1 }); }
  }
  /** Máy không thấy dòng tên, SĐT: người bán kéo khung che lên chỗ đó. Trả về vùng che theo điểm ảnh */
  function cheTay(s, cv) {
    return new Promise(ok => {
      const dg = s.body.querySelector('.pbh-dg'), b = s.body.querySelector('#pbh-b'); s.body.querySelector('.pbh-qt').remove(); cv.style.maxHeight = 'none'; let y0 = .2, y1 = .32;
      dg.insertAdjacentHTML('beforeend', '<div class="pbh-ke"><i class="t"></i>Che tên, SĐT khách<i class="b"></i></div>'); const o = dg.querySelector('.pbh-ke'), ve = () => { o.style.top = y0 * 100 + '%'; o.style.height = (y1 - y0) * 100 + '%'; }; ve();
      b.hidden = true; dg.insertAdjacentHTML('beforebegin', '<p class="qs-sm" id="pbh-m">Ảnh mờ, máy chưa thấy dòng tên và số điện thoại. Kéo khung xanh che kín 2 dòng đó rồi bấm Đọc tiếp.</p>'); dg.insertAdjacentHTML('afterend', '<button type="button" class="a3-btn" data-che>Đọc tiếp</button>');
      o.addEventListener('pointerdown', e => {
        e.preventDefault(); o.setPointerCapture(e.pointerId); const k = e.target.className, H = dg.clientHeight, y = e.clientY, a = y0, c = y1; const di = m => { const d = (m.clientY - y) / H; if (k === 't') y0 = Math.max(0, Math.min(y1 - .03, a + d)); else if (k === 'b') y1 = Math.min(1, Math.max(y0 + .03, c + d)); else { const n = Math.max(0, Math.min(1 - (c - a), a + d)); y0 = n; y1 = n + c - a; } ve(); }, th = () => { o.removeEventListener('pointermove', di); o.removeEventListener('pointerup', th); o.removeEventListener('pointercancel', th); };
        o.addEventListener('pointermove', di); o.addEventListener('pointerup', th); o.addEventListener('pointercancel', th);
      });
      s.body.querySelector('[data-che]').onclick = e => { e.target.remove(); o.remove(); s.body.querySelector('#pbh-m').remove(); b.hidden = false; cv.style.maxHeight = ''; ok([[y0 * cv.height, y1 * cv.height]]); };
    });
  }

  /* ================= Màn chính ================= */
  let MAIN = null, D = null, SEG = '';
  const load = async () => { D = await J('/api/pbh'); }, reload = () => load().then(() => MAIN && MAIN.draw()).catch(e => toast(e.message, 'err'));
  const canHoi = (g, nay) => g.cx && g.gui && g.hoi && g.hoi <= nay, canXuat = (g, nay) => !g.cx && g.hoi && g.hoi <= nay, sau = r => { reload(); xemSheet(r.id, reload, r); };
  const pill = (g, nay) => canXuat(g, nay) ? '<span class="qs-p r">Chốt ngày xuất</span>' : !g.gui ? '<span class="qs-p y">Chưa gửi</span>' : !g.cx ? '<span class="qs-p y">Chờ xuất</span>' : canHoi(g, nay) ? '<span class="qs-p r">Hỏi thăm</span>' : '<span class="qs-p g">Đã gửi</span>';
  const dong = (g, nay, nv) => '<button type="button" class="qs-g" data-pb="xem" data-id="' + esc(g.id) + '"><span class="qs-t"><b>' + esc(g.ten) + '</b><small>' + esc([nv ? short(g.nv) : '', g.cx ? 'mua ' + dm(g.ngay) : g.xuat ? 'hẹn giao ' + dm(g.xuat) : 'chưa hẹn giao', g.mon].filter(Boolean).join(' · ')) + '</small></span><span class="qs-r">' + pill(g, nay) + '</span></button>';
  const nhom = (l, nay, nv) => [['Cần chốt ngày xuất', g => canXuat(g, nay)], ['Cần hỏi thăm', g => canHoi(g, nay)], ['Chưa gửi khách', g => !g.gui && !canXuat(g, nay)], ['Chờ xuất hàng', g => !g.cx && g.gui && !canXuat(g, nay)], ['Đã gửi', g => g.cx && g.gui && !canHoi(g, nay)]].map(([t, f]) => { const x = l.filter(f); return x.length ? H3(t + ' · ' + x.length) + box(x.map(g => dong(g, nay, nv))) : ''; }).join('');
  const nhap = () => { try { const n = JSON.parse(localStorage.getItem('pbhN')); return n && Date.now() - n.at < 2 * 864e5 ? n : null; } catch (e) { return null; } }, giuNhap = V => { try { V ? localStorage.setItem('pbhN', JSON.stringify(Object.assign({ at: Date.now() }, V))) : localStorage.removeItem('pbhN'); } catch (e) {} };

  /** id: mã phiếu, hoặc 'bg-<mã báo giá>' = lập từ báo giá khách đã chốt */
  async function open(id) {
    css(); const tu = /^bg-(.+)$/.exec(id || ''), di = () => { if (tu) tuBaoGia(tu[1]); else if (id) xemSheet(id, reload); };
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { await reload(); return di(); }
    SEG = ''; const s = A().sheet({ title: 'Bảo hành cho khách', html: '<div class="sk" style="height:150px"></div>', onClose: () => { if (MAIN === s) MAIN = null; tatDoc(); fresh(); } });
    MAIN = s; s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = mainHtml(); s.body.scrollTop = y; };
    s.body.addEventListener('click', click); s.body.addEventListener('input', tim); if (id && !tu) di();
    try { await load(); s.draw(); pdfJs().catch(() => {}); TEP.forEach(x => tep(x).catch(() => {})); if (tu) di(); } catch (e) { err(s.body, e); }
  }
  async function tuBaoGia(id) {
    try { const r = await J('/api/pbh/bg?id=' + encodeURIComponent(id)); if (r.cu) return xemSheet(r.cu, reload); lapSheet(null, sau, { kh: r.kh, mdh: '', ngay: VN(), sp: r.sp.map(x => spMoi(x)), bg: r.bg, canh: [] }); } catch (e) { toast(e.message, 'err'); }
  }
  function mainHtml() {
    const d = D, seg = d.ql ? SEG || 'ca' : 'toi', l = seg === 'ca' ? d.ca : d.ds, n = nhap();
    return '<div class="pbh-ch"><button type="button" class="on" data-pb="chup">' + ic('cam') + 'Chụp phiếu</button><button type="button" data-pb="anh">' + ic('img') + 'Chọn ảnh đã chụp</button></div>' +
      '<div class="bg4-lk" style="margin:0 0 12px"><button type="button" class="qs-lk" data-pb="tay">' + (n ? 'Nhập tiếp phiếu đang dở' : 'Nhập tay') + '</button></div>' +
      (d.ql ? '<div class="a3-seg"><button type="button" class="' + (seg === 'ca' ? 'on' : '') + '" data-pb="seg" data-s="ca">Cả siêu thị</button><button type="button" class="' + (seg === 'toi' ? 'on' : '') + '" data-pb="seg" data-s="toi">Của tôi</button></div>' : '') +
      '<input class="a3-in" type="search" id="pbhQ" autocomplete="off" placeholder="' + (d.ql ? 'Tìm SĐT, tên khách, mã đơn, tên máy' : 'Khách gọi lại: nhập SĐT hoặc mã đơn') + '" aria-label="Tìm phiếu bảo hành"><div id="pbhR"></div>' +
      '<div id="pbhT">' + (l.length ? nhom(l, d.nay, seg === 'ca') : '<div class="a3-empty">' + ic('qt') + 'Chưa có phiếu nào.<br>Chụp phiếu bán hàng, app điền sẵn và ra ảnh bảo hành để gửi khách.</div>') + '</div>';
  }
  let TT = 0;
  function tim(e) {
    if (e.target.id !== 'pbhQ') return; const q = e.target.value.trim(), t = ++TT, R = MAIN.body.querySelector('#pbhR'), T = MAIN.body.querySelector('#pbhT'); if (q.length < 3) { R.innerHTML = ''; T.hidden = false; return; }
    setTimeout(async () => { if (t !== TT) return; try { const r = await J('/api/pbh/tim?q=' + encodeURIComponent(q)); if (t !== TT) return; T.hidden = true; R.innerHTML = r.ds.length ? H3('Tìm thấy ' + r.ds.length) + box(r.ds.map(g => dong(g, D.nay, true))) : '<div class="a3-empty">Không thấy phiếu nào khớp.' + (D.ql ? '' : '<br>Khách của người khác thì nhập đủ số điện thoại hoặc mã đơn.') + '</div>'; } catch (x) { toast(x.message, 'err'); } }, 350);
  }
  function click(e) {
    const b = e.target.closest('[data-pb]'); if (!b) return; const a = b.dataset.pb;
    if (a === 'chup' || a === 'anh') return chupPhieu(a === 'chup', sau); if (a === 'tay') { const n = nhap(); return lapSheet(null, sau, n || { kh: { ten: '', sdt: '' }, mdh: '', ngay: VN(), sp: [], canh: [] }); }
    if (a === 'xem') return xemSheet(b.dataset.id, reload); if (a === 'seg') { SEG = b.dataset.s; MAIN.body.scrollTop = 0; return MAIN.draw(); }
  }

  /* ================= Nhập / kiểm lại ================= */
  const spMoi = x => ({ ten: x && x.ten || '', sl: x && x.sl || 1, th: 0, them: [], pk: '', dmx: x && x.ten && DUNGCU(x.ten) ? 0 : 1, kd: '', tt: x && x.ten ? 'cho' : '' });
  /** v = phiếu đang sửa · V0 = dữ liệu điền sẵn (từ ảnh, báo giá, bản nháp) */
  function lapSheet(v, after, V0) {
    const V = v ? { sua: v.sua, kh: Object.assign({}, v.kh), mdh: v.mdh, ngay: v.ngay, xuat: v.xuat, cx: v.cx, sp: v.sp.map(x => Object.assign({ tt: 'co' }, x, { them: x.them.slice() })), canh: [] } : V0; if (!V.sp.length) V.sp.push(spMoi()); if (!V.ngay) V.ngay = V.doc ? '' : VN(); if (V.cx == null) V.cx = 1; if (V.cx && !V.xuat) V.xuat = V.ngay;
    V.toi = V.toi || { ten: short(D && D.me), sdt: '' }; let xong = false; const can = !v && !(D && D.toi), canh = V.canh || [];
    const inp = (k, lb, at, val) => '<label class="a3-lb" for="pbh-' + k + '">' + lb + '</label><input class="a3-in' + (canh.indexOf(k) >= 0 ? ' pbh-xl' : '') + '" id="pbh-' + k + '" data-k="' + k + '" autocomplete="off" ' + at + ' value="' + esc(val) + '">';
    const loi = V.doc && canh.length ? 'Đã đọc phiếu. Xem lại ô viền vàng: máy chưa đọc chắc.' : V.doc ? 'Đã đọc phiếu, so lại 1 lần rồi tạo ảnh.' : '';
    const s = sheet(v ? 'Sửa phiếu bảo hành' : 'Bảo hành cho khách', (loi ? '<p class="qs-al"' + (canh.length ? '' : ' style="background:#DCFCE7;color:#14532D"') + '>' + ic(canh.length ? 'alert' : 'check') + '<span>' + loi + (canh.indexOf('tong') >= 0 ? ' Tổng tiền các món chưa khớp phiếu, có thể đọc thiếu món.' : '') + '</span></p>' : '') +
      H3('Khách và đơn hàng') + '<div class="bg4-sp">' + inp('sdt', 'Số điện thoại mua hàng', 'inputmode="tel" maxlength="15" placeholder="10 số"', V.kh.sdt) + inp('ten', 'Tên khách', 'maxlength="80"', V.kh.ten) + inp('mdh', 'Mã đơn (không bắt buộc)', 'maxlength="20" autocapitalize="characters" placeholder="01896SO + 11 số"', V.mdh) + inp('ngay', 'Ngày mua', 'type="date" max="' + VN() + '"', V.ngay) + '<div id="pbh-xu"></div></div>' +
      H3('Sản phẩm') + '<div id="pbh-sp"></div><div id="pbh-qua"></div><button type="button" class="bg4-add" data-l="them">' + ic('plus') + 'Thêm sản phẩm</button>' +
      (can ? H3('In tên bạn trên ảnh') + '<div class="bg4-sp"><p class="bg4-nt" style="margin:0">Khách cần thì gọi số này. Chỉ nhập 1 lần.</p>' + inp('tten', 'Tên của bạn', 'maxlength="60"', V.toi.ten) + inp('tsdt', 'Số điện thoại của bạn', 'inputmode="tel" maxlength="15" placeholder="10 số"', V.toi.sdt) + '</div>' : '') +
      '<div class="bg4-ft"><div><p id="pbh-n"></p><button type="button" class="bg4-ok" data-l="luu">' + (v ? 'Lưu' : 'Tạo ảnh gửi khách') + '</button></div></div>', { full: true, onClose: () => { if (!xong && !v) { giu(); if (MAIN) MAIN.draw(); } } });
    const q = x => s.body.querySelector(x), giu = () => { if (!v && (V.kh.sdt || V.kh.ten || V.sp.some(x => x.ten))) giuNhap(V); };
    /** Bảo hành tính từ ngày xuất hàng: khách mua trước giao sau thì chọn Chưa xuất */
    const veXu = () => {
      q('#pbh-xu').innerHTML = '<label class="a3-lb">Giao hàng</label><div class="a3-seg" style="margin-bottom:4px">' + [[1, 'Đã xuất hàng'], [0, 'Chưa xuất']].map(([k, t]) => '<button type="button" class="' + (V.cx === k ? 'on' : '') + '" data-cx="' + k + '" aria-pressed="' + (V.cx === k) + '">' + t + '</button>').join('') + '</div>' +
        (V.cx ? inp('xuat', 'Ngày xuất hàng', 'type="date" max="' + VN() + '"', V.xuat) : inp('xuat', 'Ngày hẹn giao (chưa hẹn thì để trống)', 'type="date" min="' + VN() + '"', V.xuat)) + '<p class="bg4-nt" style="margin:8px 0 0">' + (V.cx ? 'Bảo hành tính từ ngày xuất hàng, không tính từ ngày mua.' : 'Ảnh ghi thời hạn "tính từ ngày xuất hàng". Tới ngày giao app nhắc bạn chốt ngày rồi gửi lại ảnh có ngày hết hạn.') + '</p>';
    };
    const tinh = () => { const n = V.sp.filter(x => x.ten).length, cho = V.sp.filter(x => x.tt === 'cho').length, th = V.sp.filter(x => x.ten && x.tt !== 'cho' && !x.th && x.dmx).length; q('#pbh-n').textContent = cho ? 'Đang tra hạn bảo hành…' : th ? 'Chọn thời hạn cho ' + th + ' món' : n + ' sản phẩm'; };
    const spH = (x, i) => '<div class="bg4-sp" data-i="' + i + '"><div class="bg4-sh"><span>Sản phẩm ' + (i + 1) + (x.sl > 1 ? ' · ' + x.sl + ' cái' : '') + '</span>' + (V.sp.length > 1 ? '<button type="button" data-l="bo" aria-label="Bỏ sản phẩm ' + (i + 1) + '">' + ic('x') + '</button>' : '') + '</div>' +
      '<input class="a3-in" data-s="ten" maxlength="160" autocomplete="off" aria-label="Tên sản phẩm" placeholder="Tên và mã máy, VD: Bình đun AVA KES4149" value="' + esc(x.ten) + '">' +
      (x.tt === 'cho' ? '<p class="pbh-w">' + ic('clock') + '<span>Đang tra hạn bảo hành trên dienmayxanh.com…</span></p>' : x.tt === 'web' ? '<p class="pbh-w ok">' + ic('check') + '<span>Theo <a href="' + esc(x.url) + '" target="_blank" rel="noopener">trang sản phẩm ĐMX</a>' + (x.th ? '' : ': không ghi số tháng, liên hệ hãng') + '</span></p>' : x.tt === 'khong' ? '<p class="pbh-w r">' + ic('alert') + '<span>Chưa thấy máy này trên web. Xem tem hoặc phiếu bảo hành rồi chọn giúp.</span></p>' : '') +
      '<label class="a3-lb">Bảo hành chính hãng</label><div class="pbh-th">' + [12, 24, 36].map(n => '<button type="button" class="a3-chip' + (x.th === n ? ' on' : '') + '" data-th="' + n + '" aria-pressed="' + (x.th === n) + '">' + n + ' tháng</button>').join('') + (x.dmx ? '' : '<button type="button" class="a3-chip' + (x.th ? '' : ' on') + '" data-th="0" aria-pressed="' + !x.th + '">Liên hệ hãng</button>') + '<input class="a3-in" data-s="th" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Số tháng khác" placeholder="Số khác" value="' + (x.th && [12, 24, 36].indexOf(x.th) < 0 ? x.th : '') + '"></div>' +
      x.them.map((t, j) => '<div class="pbh-tm"><span>' + esc(t.n) + ': ' + namT(t.th) + '</span><button type="button" data-l="botm" data-j="' + j + '" aria-label="Bỏ dòng ' + esc(t.n) + '">' + ic('x') + '</button></div>').join('') +
      '<label class="a3-lb">Phụ kiện kèm theo (không bắt buộc)</label><input class="a3-in" data-s="pk" maxlength="200" autocomplete="off" placeholder="VD: remote, sách hướng dẫn" value="' + esc(x.pk) + '">' +
      '<label class="bg4-sw" style="margin-top:4px"><span>Đổi trả tại Điện Máy Xanh<small>Tắt với nồi, chảo, bình giữ nhiệt: chỉ bảo hành tại hãng</small></span><input type="checkbox" class="a3-sw" data-dmx' + (x.dmx ? ' checked' : '') + '></label></div>';
    const veSp = () => { const a = document.activeElement, c = a && a.closest && a.closest('.bg4-sp[data-i]'), g = c && a.dataset.s ? [c.dataset.i, a.dataset.s, a.selectionStart] : null; q('#pbh-sp').innerHTML = V.sp.map(spH).join(''); q('#pbh-qua').innerHTML = (V.qua || []).length ? '<div class="bg4-sp"><p class="bg4-nt" style="margin:0 0 8px">Món 0 đồng trên phiếu, bấm nếu cần ghi bảo hành:</p><div class="bg4-km">' + V.qua.map((x, i) => '<button type="button" class="a3-chip" data-qua="' + i + '">+ ' + esc(x.ten) + '</button>').join('') + '</div></div>' : ''; if (g) { const n = q('.bg4-sp[data-i="' + g[0] + '"] [data-s=' + g[1] + ']'); if (n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(g[2], g[2]); } catch (e) {} } } tinh(); };
    /** Tra web: không đè lên phần người bán đã tự chọn */
    const tra = async x => {
      const ten = x.ten.trim(), L = x.L = (x.L || 0) + 1; if (ten.length < 4) { x.tt = ''; return veSp(); } x.tt = 'cho'; veSp(); let r = null; try { r = await J('/api/pbh/web?ten=' + encodeURIComponent(ten)); } catch (e) {} if (x.L !== L || !s.el.isConnected) return;
      if (r && r.co) { x.tt = 'web'; x.url = r.url; if (!x.tay) { x.th = r.th; x.them = r.them.slice(); x.dmx = r.dmx || r.th && !DUNGCU(ten) ? 1 : 0; x.kd = r.kd || ''; } if (!x.pk) x.pk = r.pk || ''; } else x.tt = 'khong'; veSp(); giu();
    };
    s.body.addEventListener('input', e => {
      const t = e.target, c = t.closest('.bg4-sp[data-i]'), x = c && V.sp[+c.dataset.i];
      if (t.dataset.k) { const k = t.dataset.k; t.classList.remove('pbh-xl'); if (k === 'tten') V.toi.ten = t.value; else if (k === 'tsdt') V.toi.sdt = t.value; else if (k === 'ten' || k === 'sdt') V.kh[k] = t.value; else { if (k === 'ngay' && V.cx && V.xuat === V.ngay) { V.xuat = q('#pbh-xuat').value = t.value; } V[k] = t.value; } if (k === 'sdt') khachCu(); }
      else if (t.dataset.s === 'th') { x.th = Math.min(300, +so(t.value) || 0); x.tay = 1; c.querySelectorAll('[data-th]').forEach(b => { const o = +b.dataset.th === x.th; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); }); tinh(); }
      else if (t.dataset.s) x[t.dataset.s] = t.value; else if (t.dataset.dmx != null) { x.dmx = t.checked ? 1 : 0; x.tay = 1; veSp(); } giu();
    });
    s.body.addEventListener('change', e => { if (e.target.dataset.s !== 'ten') return; const x = V.sp[+e.target.closest('[data-i]').dataset.i]; if (!x.tay) { x.th = 0; x.them = []; x.dmx = DUNGCU(x.ten) ? 0 : 1; } tra(x); });
    let tK = 0; const khachCu = async () => { const m = so(V.kh.sdt), t = ++tK; if (!/^0\d{9}$/.test(m) || V.kh.ten.trim()) return; const r = await J('/api/pbh/khach?sdt=' + m).catch(() => null); if (t === tK && r && r.ten && !V.kh.ten.trim()) { V.kh.ten = r.ten; q('#pbh-ten').value = r.ten; giu(); } };
    s.body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const c = b.closest('.bg4-sp[data-i]'), x = c && V.sp[+c.dataset.i], a = b.dataset.l;
      if (b.dataset.cx != null) { V.cx = +b.dataset.cx; V.xuat = V.cx ? VN() : ''; canh.splice(0, canh.length, ...canh.filter(k => k !== 'xuat')); veXu(); return giu(); }
      if (b.dataset.th != null) { x.th = +b.dataset.th; x.tay = 1; veSp(); return giu(); } if (b.dataset.qua != null) { const n = spMoi(V.qua.splice(+b.dataset.qua, 1)[0]); V.sp.push(n); tra(n); return giu(); }
      if (a === 'botm') { x.them.splice(+b.dataset.j, 1); x.tay = 1; veSp(); return giu(); } if (a === 'bo') { V.sp.splice(V.sp.indexOf(x), 1); veSp(); return giu(); }
      if (a === 'them') { V.sp.push(spMoi()); veSp(); const l = s.body.querySelectorAll('.bg4-sp[data-i]'), el = l[l.length - 1]; el.scrollIntoView({ block: 'center' }); el.querySelector('[data-s=ten]').focus({ preventScroll: true }); return giu(); }
      if (a === 'luu') Q().run(b, async () => {
        const sp = V.sp.filter(y => y.ten.trim()), th = sp.find(y => !y.th && y.dmx && y.tt !== 'cho'); if (sp.some(y => y.tt === 'cho')) throw new Error('Đang tra hạn bảo hành, chờ vài giây nhé.'); if (th) throw new Error('Chọn thời hạn bảo hành của ' + th.ten + '.');
        const r = await J('/api/pbh/luu', { id: v ? v.id : '', sua: V.sua, kh: V.kh, mdh: V.mdh, ngay: V.ngay, xuat: V.xuat, cx: V.cx, sp: sp.map(y => ({ ten: y.ten, sl: y.sl, th: y.th, them: y.them, pk: y.pk, dmx: y.dmx, kd: y.kd })), bg: V.bg, toi: can ? V.toi : undefined });
        if (can && D) D.toi = V.toi; xong = true; if (!v) giuNhap(null); s.close(); await wait(200); after(r);
      });
    });
    veXu(); veSp(); V.sp.filter(x => x.tt === 'cho' && x.ten).forEach(tra); khachCu();
  }

  /* ================= Vẽ ảnh gửi khách (rộng 1080, cao theo nội dung) ================= */
  function hinh(g) {
    const W = 1080, L = 56, R = W - 56, I = '#12263A', MO = '#3D566A', DAM = '#0A2A43', LAM = '#0062A6', NET = '#D5E1E9', T = BGPDF._t, O = [], m = document.createElement('canvas').getContext('2d'); let y = 0;
    const f = (w, z) => w + ' ' + z + 'px BVN', rong = (s, w, z) => { m.font = f(w, z); return m.measureText(s).width; };
    const chu = (x, yy, s, w, z, c, al) => { s = T.sach(s); O.push(k => { k.font = f(w, z); k.fillStyle = c || I; k.textAlign = al || 'left'; k.fillText(s, x, yy); }); };
    const o4 = (x, yy, w, h, c, r) => O.push(k => { k.fillStyle = c; k.beginPath(); if (r && k.roundRect) k.roundRect(x, yy, w, h, r); else k.rect(x, yy, w, h); k.fill(); }), net = yy => o4(L, yy, R - L, 2, NET);
    /** Đoạn chữ có chỗ đậm: runs = [[chữ, độ đậm, màu]], tự xuống dòng */
    const doan = (x, runs, max, z, lh, c) => {
      const D = [[]]; let w = 0; runs.forEach(([s, b, mau]) => (T.sach(s).match(/[^ ]+ *| +/g) || []).forEach(t => { if (w && w + rong(t.trimEnd(), b || 400, z) > max) { D.push([]); w = 0; } D[D.length - 1].push([t, b || 400, mau || c || I, w]); w += rong(t, b || 400, z); }));
      D.forEach(d => { d.forEach(([t, b, mau, dx]) => chu(x + dx, y + lh * .5 + z * .35, t, b, z, mau)); y += lh; });
    };
    // đầu ảnh
    const dau = 262; o4(0, 0, W, dau, DAM); let lx = L; ['dmx', 'tgdd'].forEach(n => { const im = T.IMG[n], h = 58, w = im.width * h / im.height, x = lx; O.push(k => { k.save(); k.beginPath(); if (k.roundRect) k.roundRect(x, 38, w, h, 9); else k.rect(x, 38, w, h); k.clip(); k.drawImage(im, x, 38, w, h); k.restore(); }); lx += w + 14; });
    chu(L, 178, 'Thông tin bảo hành', 800, 66, '#fff'); chu(L, 228, 'Điện Máy Xanh 07 Lê Văn Hiến, Đà Nẵng', 400, 29, '#C9DAE6'); y = dau + 32;
    // khách | ngày mua, ngày xuất. Mọi hạn bảo hành tính từ X = ngày xuất hàng; chưa xuất (cx = 0) thì chỉ ghi thời hạn, không ghi ngày
    const X = g.cx ? g.xuat : '', P = [];
    if (X && X !== g.ngay) P.push(['Ngày xuất hàng', X], 'Mua ' + dmy(g.ngay)); else if (X) P.push(['Ngày mua, xuất hàng', X]); else { P.push(['Ngày mua', g.ngay]); if (g.xuat) P.push('Hẹn giao ' + dmy(g.xuat)); } if (g.mdh) P.push('Đơn ' + g.mdh);
    const y1 = y; doan(L, [['Khách hàng']], 540, 28, 40, MO); doan(L, [[g.kh.ten, 700]], 540, 34, 46); doan(L, [[sdtT(g.kh.sdt)]], 540, 30, 44); const y2 = y;
    chu(R, y1 + 30, P[0][0], 400, 28, MO, 'right'); chu(R, y1 + 75, dmy(P[0][1]), 700, 34, I, 'right'); P.slice(1).forEach((t, i) => chu(R, y1 + 118 + i * 40, t, 400, 27, I, 'right')); y = Math.max(y2, y1 + 90 + (P.length - 1) * 40) + 22; net(y); y += 2;
    // từng máy
    g.sp.forEach(x => {
      y += 26; doan(L, [[x.ten + (x.sl > 1 ? ' (' + x.sl + '\u00a0cái)' : ''), 700]], R - L, 38, 50); y += 12; const h = 128; o4(L, y, R - L, h, '#E8F5FC', 16);
      if (x.th && !X) { chu(L + 28, y + 43, 'Bảo hành chính hãng', 400, 27, MO); chu(L + 28, y + 103, namT(x.th), 800, 58, LAM); chu(R - 28, y + 98, 'tính từ ngày xuất hàng', 600, 29, DAM, 'right'); }
      else if (x.th) { chu(L + 28, y + 43, 'Bảo hành chính hãng đến', 400, 27, MO); chu(L + 28, y + 103, dmy(congThang(X, x.th)), 800, 58, LAM); chu(R - 28, y + 98, namT(x.th), 700, 34, DAM, 'right'); }
      else { chu(L + 28, y + 43, 'Bảo hành theo hãng', 400, 27, MO); chu(L + 28, y + 95, 'Liên hệ trung tâm bảo hành hãng', 700, 38, LAM); }
      y += h + 12; x.them.forEach(t => doan(L, [[t.n + ': ', 600, I], [namT(t.th) + (X ? ', đến ' + dmy(congThang(X, t.th)) : '')]], R - L, 28, 42, MO)); if (x.pk) doan(L, [['Phụ kiện: ', 600, I], [x.pk]], R - L, 28, 42, MO); if (x.kd) doan(L, [[x.kd]], R - L, 28, 42, MO); y += 18; net(y); y += 2;
    });
    // quyền lợi khi lỗi
    const co = g.sp.filter(x => x.dmx), hang = g.sp.filter(x => !x.dmx), muc = t => { y += 28; doan(L, [[t, 700]], R - L, 32, 44, LAM); }, hai = (a, b, runs) => { y += 14; const t = y; doan(L, [[a, 700]], 300, 30, 43); doan(L, [[b]], 300, 26, 37, MO); const c = y; y = t; doan(L + 316, runs, R - L - 316, 30, 43); y = Math.max(y, c) + 14; };
    if (co.length) {
      muc('Khi máy lỗi do nhà sản xuất'); if (hang.length) doan(L, [['Áp dụng cho: ', 600, I], [co.map(x => x.ten).join(', ') + '.']], R - L, 27, 39, MO);
      hai('30 ngày đầu', X ? 'đến ' + dmy(congNgay(X, DAU)) : 'từ ngày xuất hàng', [['Đổi máy mới cùng model, '], ['miễn phí', 700], ['.']]); o4(L, y, R - L, 1, '#E1E9EE');
      hai('Đến tháng 12', X ? 'đến ' + dmy(congThang(X, 12)) : 'từ ngày xuất hàng', [['Bảo hành '], ['miễn phí, xong trong 15 ngày', 700], ['. Hoặc đổi máy cùng model, bù 10% giá trị hóa đơn mỗi tháng.']]);
      if (co.some(x => x.th > 12 || x.them.some(t => t.th > 12))) { o4(L, y, R - L, 1, '#E1E9EE'); hai('Từ tháng 13', X ? 'đến hết hạn ở trên' : 'đến hết thời hạn', [['Bảo hành theo chính sách của hãng.']]); }
    }
    if (hang.length) { muc('Bảo hành tại hãng'); doan(L, [[hang.map(x => x.ten).join(', '), 600, I], [': lỗi do nhà sản xuất thì liên hệ trung tâm bảo hành của hãng, siêu thị không đổi trả.']], R - L, 28, 41, MO); }
    muc('Quý khách lưu ý'); const gach = runs => { const t = y; doan(L + 32, runs, R - L - 32, 28, 41); O.push(k => { k.fillStyle = LAM; k.beginPath(); k.arc(L + 11, t + 20.5, 5, 0, 7); k.fill(); }); y += 5; };
    gach(X ? [['Thời hạn bảo hành, đổi trả tính từ ngày xuất hàng ' + dmy(X) + '.', 600]] : [['Thời hạn bảo hành, đổi trả tính từ ngày xuất hàng, ', 600], ['không tính từ ngày mua. Sau khi giao, người tư vấn gửi lại ảnh có ngày hết hạn cụ thể.']]);
    gach([['Giữ số điện thoại mua hàng. ', 600], ['Bảo hành, đổi trả cần mã xác nhận gửi về số này.']]);
    if (co.length) { gach([['Giữ thùng hộp, phụ kiện. Máy đổi trả phải còn nguyên vẹn, không trầy xước, cấn móp, bể vỡ.']]); gach([['Đổi máy nguyên thùng hộp: thêm 20% giá trị hóa đơn.']]); gach([['Trả hàng hoàn tiền: phí 20% trong tháng đầu, từ tháng 2 thêm 10% mỗi tháng.']]); }
    if (co.some(x => /tivi|ti vi|dien thoai|laptop|may tinh|dong ho|camera|loa |tai nghe|may loc nuoc/.test(kd(x.ten).toLowerCase()))) gach([['Lỗi phần mềm: khắc phục lỗi, không đổi máy.']]); y += 36;
    // chân ảnh
    const c0 = y, qr = g.oa && T.qr('https://zalo.me/' + g.oa), hC = 296, tl = 1080 - 56 * 2 - (qr ? 270 : 0); o4(0, c0, W, hC, '#FFE100'); chu(L, c0 + 56, 'Máy có vấn đề, gọi bảo hành (8:00 đến 21:00)', 400, 28); chu(L, c0 + 134, HOTLINE, 800, 68); y = c0 + 156;
    doan(L, [['Người tư vấn: '], [g.nv.ten + ', ' + sdtT(g.nv.sdt), 700]], tl, 28, 42); doan(L, [['Tra cứu: '], ['dienmayxanh.com/bao-hanh', 700]], tl, 28, 42);
    if (qr) { const a = 206, x = R - a, n = qr.length, u = Math.floor(a / n), e = (a - u * n) / 2, t = c0 + 30; o4(x - 12, t - 12 + 6, a + 24, a + 24, '#fff', 12); O.push(k => { k.fillStyle = '#000'; qr.forEach((r, i) => [...r].forEach((v, j) => { if (+v) k.fillRect(Math.round(x + e) + j * u, Math.round(t + 6 + e) + i * u, u, u); })); }); chu(x + a / 2, c0 + 280, 'Zalo cửa hàng', 600, 25, I, 'center'); }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.round(Math.max(c0 + hC, y + 26)); const k = cv.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, W, cv.height); if (y + 26 > c0 + hC) O.unshift(z => { z.fillStyle = '#FFE100'; z.fillRect(0, c0, W, cv.height - c0); }); k.textBaseline = 'alphabetic'; O.forEach(z => z(k)); return cv;
  }

  /* ================= Xem, gửi khách ================= */
  const tenFile = g => 'Bao-hanh-' + (kd(g.kh.ten).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'khach') + '-' + g.ngay;
  function xemSheet(id, after, co) {
    let g = null, doi = false, F = null, luot = 0; const s = sheet('Bảo hành cho khách', '<div class="sk" style="height:460px"></div>', { full: true, onClose: () => { if (doi) { fresh(); if (after) after(); } } }), q = x => s.body.querySelector(x);
    const nut = () => s.body.querySelectorAll('.bg4-gf [data-a]').forEach(b => { b.disabled = !F; });
    const dung = async () => {
      const t = ++luot; F = null; nut();
      try { await pdfJs(); if (t !== luot) return; const cv = hinh(g), b = q('.pbh-an'); b.innerHTML = ''; b.appendChild(cv); const p = await new Promise(r => cv.toBlob(r, 'image/png')); if (t !== luot) return; F = new File([p], tenFile(g) + '.png', { type: 'image/png' }); nut(); } catch (e) { if (t === luot) q('.pbh-an').innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
    };
    const draw = v => {
      const y = s.body.scrollTop; g = v; const hoi = canHoi(v, v.nay);
      s.body.innerHTML = '<div class="bg4-hd"><span>' + esc(short(v.chu)) + ' · ' + (!v.cx ? 'chưa xuất hàng' : v.xuat === v.ngay ? 'mua ' + dmy(v.ngay) : 'xuất ' + dmy(v.xuat)) + '</span>' + pill(v, v.nay) + '</div>' + (hoi ? '<div class="qs-al">' + ic('clock') + '<span>Gọi hỏi thăm khách trước ' + dmy(congNgay(v.xuat, DAU)) + ': sau ngày này máy lỗi không còn được đổi mới miễn phí.</span></div>' : '') +
        (v.cx ? '' : '<div class="qs-al">' + ic('clock') + '<span>' + (v.xuat ? 'Hẹn giao ' + dmy(v.xuat) + '. ' : 'Chưa có ngày giao. ') + 'Ảnh dưới chưa ghi ngày hết hạn.' + (v.cua ? ' Hàng xuất rồi thì chốt ngày để ra ảnh chính thức.' : '') + '</span></div>' + (v.cua ? '<div class="bg4-sp pbh-cx"><label class="a3-lb" for="pbh-cn" style="margin-top:0">Ngày xuất hàng</label><div><input class="a3-in" type="date" id="pbh-cn" min="' + v.ngay + '" max="' + v.nay + '" value="' + (v.xuat && v.xuat <= v.nay ? v.xuat : v.nay) + '"><button type="button" class="a3-btn" data-a="xuat">Chốt ngày</button></div></div>' : '')) +
        '<div id="pbh-g"></div><button type="button" class="pbh-an" aria-label="Phóng to ảnh"><div class="sk" style="height:460px"></div></button>' +
        '<div class="a3-chips" style="margin-bottom:12px">' + (v.cua ? (hoi ? '<button type="button" class="a3-chip" data-a="hoi" style="min-height:44px">Đã hỏi thăm khách</button>' : '') + '<button type="button" class="a3-chip" data-a="sua" style="min-height:44px">Sửa</button><button type="button" class="a3-chip" data-a="bo" style="min-height:44px">Xoá phiếu</button>' : '') + '</div>' +
        '<div class="a3c">' + kv('Khách', esc(v.kh.ten)) + kv('Điện thoại', '<a class="bg4-ck" href="tel:' + esc(v.kh.sdt) + '">' + esc(sdtT(v.kh.sdt)) + '</a>') + kv('Mã đơn', esc(v.mdh)) + kv('Ngày mua', dmy(v.ngay)) + kv(v.cx ? 'Ngày xuất' : 'Hẹn giao', v.xuat ? dmy(v.xuat) : '') + kv('Hỏi thăm', v.cx && v.hoi && !hoi ? dm(v.hoi) : '') + '</div>' + H3('Lịch sử') + '<ul class="qs-ls">' + v.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' +
        '<div class="bg4-gf"><button type="button" class="a3-btn" data-a="zalo" disabled>' + ic('chat') + 'Gửi Zalo khách</button><button type="button" class="a3-btn sec" data-a="anh" disabled>' + ic('img') + (phone() ? 'Chia sẻ ảnh' : 'Tải ảnh') + '</button></div>';
      s.body.scrollTop = y; dung();
    };
    const daGui = async () => { if (g.gui) return; await J('/api/pbh/gui', { id: g.id }); doi = true; g.gui = Date.now(); const p = q('.bg4-hd .qs-p'); if (p) p.outerHTML = pill(g, g.nay); };
    /** Chép ảnh rồi mở thẳng khung chat Zalo theo SĐT: khách chưa kết bạn vẫn gửi được. iPhone chỉ cho chép khi ảnh đã dựng sẵn */
    const zalo = async () => {
      let ok = false; const link = 'https://zalo.me/' + g.kh.sdt; try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': F })]); ok = true; } catch (e) { console.warn('chép ảnh', e); }
      const h = q('#pbh-g'); h.innerHTML = '<div class="pbh-gh"' + (ok ? '' : ' style="background:#FEF3C7;color:#78350F"') + '>' + (ok ? 'Đã chép ảnh. Trong khung chat Zalo: ' + (phone() ? 'chạm giữ ô nhập tin, chọn Dán, rồi gửi.' : 'bấm Ctrl + V rồi gửi.') : 'Máy này không cho chép ảnh. Dùng nút ' + (phone() ? 'Chia sẻ ảnh' : 'Tải ảnh') + '.') + '<br><a class="bg4-ck" style="color:inherit" href="' + esc(link) + '" target="_blank" rel="noopener">Zalo chưa mở? Bấm vào đây</a><br>Zalo báo "không hợp lệ" là số này chưa có Zalo hoặc khách tắt tìm bằng số điện thoại.</div>'; s.body.scrollTop = 0;
      if (ok) { h.querySelector('a').click(); await daGui(); }
    };
    const chia = async () => {
      if (phone() && navigator.canShare && navigator.canShare({ files: [F] })) { try { await navigator.share({ files: [F] }); } catch (e) { if (e && e.name === 'NotAllowedError') return toast('Ảnh đã xong, bấm lại nút vừa rồi để gửi'); if (e && e.name === 'AbortError') return; throw e; } }
      else { const u = URL.createObjectURL(F), a = document.createElement('a'); a.href = u; a.download = F.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60e3); } await daGui(); toast('Đã lưu là đã gửi khách');
    };
    s.body.addEventListener('click', e => {
      if (e.target.closest('.pbh-an') && F) { const z = sheet('Ảnh gửi khách', '<div class="bg4-zo"></div>', { full: true }); return z.body.firstChild.appendChild(hinh(g)); }
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'zalo') return Q().run(b, zalo); if (a === 'anh') return Q().run(b, chia);
      if (a === 'sua') { const mo = () => lapSheet(g, r => { doi = true; draw(r); if (r.gui) toast('Đã lưu, gửi lại ảnh mới cho khách nhé'); }); return D ? mo() : load().then(mo).catch(x => toast(x.message, 'err')); }
      if (a === 'xuat') return Q().run(b, async () => { const cu = g.gui, r = await J('/api/pbh/act', { id: g.id, a, ngay: q('#pbh-cn').value }); doi = true; draw(r); s.body.scrollTop = 0; toast(cu ? 'Đã chốt, gửi lại ảnh này cho khách' : 'Đã chốt, gửi ảnh này cho khách'); });
      if (a === 'hoi') return Q().run(b, async () => { const r = await J('/api/pbh/act', { id: g.id, a }); doi = true; draw(r); toast('Đã lưu'); });
      if (a === 'bo') Q().run(b, async () => { if (!(await window.ask({ t: 'Xoá phiếu của ' + g.kh.ten + '?', d: 'Khách gọi lại sẽ không còn tra được phiếu này trong app.', ok: 'Xoá' }))) return; await J('/api/pbh/act', { id: g.id, a }); doi = true; toast('Đã xoá'); s.close(); });
    });
    if (co) { doi = true; draw(co); } else J('/api/pbh/xem?id=' + encodeURIComponent(id)).then(draw).catch(e => err(s.body, e));
  }

  /* ---------- trang Hôm nay: chỉ hiện khi có khách cần hỏi thăm ---------- */
  function row(x) {
    if (!x || !x.n) return ''; css(); const g = x.g, m = x.n === 1, h = x.n - x.x, cho = m && !g.cx;
    const t = m ? (cho ? 'Chốt ngày xuất: ' : 'Hỏi thăm ') + esc(g.ten) : !x.x ? 'Hỏi thăm ' + h + ' khách đã mua' : !h ? 'Chốt ngày xuất cho ' + x.x + ' khách' : 'Bảo hành: ' + x.n + ' khách cần xử lý', c = m ? esc(g.mon) + (cho ? ', tới ngày giao' : ', sắp hết 30 ngày đổi mới') : !x.x ? 'Sắp hết 30 ngày đổi mới' : !h ? 'Giao xong thì gửi ảnh có hạn bảo hành' : x.x + ' chốt ngày xuất, ' + h + ' hỏi thăm';
    return '<button type="button" class="qs-row" data-pbh-open="' + (m ? esc(g.id) : '1') + '"><span class="pbh-i">' + ic('qt') + '</span><span class="qs-t"><b>' + t + '</b><small>' + c + '</small></span>' + ic('chev', 'ic chev') + '</button>';
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-pbh-open]'); if (b) open(b.dataset.pbhOpen === '1' ? '' : b.dataset.pbhOpen); });
  window.PBH = { open, row, _t: { timKhach, boDoc, hinh, congThang, DUNGCU, veAnh, cheAnh, pdfJs } };
})();
