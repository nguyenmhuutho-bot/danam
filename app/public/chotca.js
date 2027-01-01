/* Cuối ca (4.52.0, trước là Chốt ca): 4 bảng việc cuối ngày: Leader ngày (ld), Leader hình ảnh (ha), Kho (kho), Thu ngân (tn). Ai tới lượt chỉ thấy bảng của mình, người cùng bảng tick chung.
   Việc cần ảnh thì chụp ngay trong app; việc mail, tin nhắn (mh) nhận ảnh chụp màn hình trong ngày. Máy chủ app/src/chotca.js (/api/cca*).
   Dùng lại CSS qs- của quyst.js (window.QST); CSS riêng bắt đầu bằng cc5-. Link thông báo: /#chotca=<ld|ha|kho|tn>[_<ngày>] */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const vn = ms => new Date(ms + 7 * 3600e3).toISOString(), hm = ms => vn(ms).slice(11, 16);
  const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], thu = d => THU[new Date(d + 'T00:00:00Z').getUTCDay()];
  const them = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const TEN = { ld: 'Leader ngày', ha: 'Leader hình ảnh', kho: 'Kho', tn: 'Thu ngân' }, TO = ['kho', 'tn'], BPS = Object.keys(TEN), ph = h => +h.slice(0, 2) * 60 + +h.slice(3);
  const TT = { x: ['Xong', 'g'], c: ['Chưa', 'r'], k: ['Không có', ''] };
  const CSS = '<style data-keep id="cc5css">' +
    '.cc5-hd{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.cc5-hd b{display:block;font:800 26px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif}.cc5-hd small{margin-top:4px;line-height:1.4}.cc5-so{font:800 40px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#F5C330;white-space:nowrap}.cc5-so i{font-style:normal;font-size:22px;color:#fff;opacity:.75}' +
    '.cc5-pb{height:8px;border-radius:5px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:12px}.cc5-pb i{display:block;height:100%;border-radius:5px;background:#F5C330;transition:width .4s}' +
    '.cc5-ft2{margin:10px 0 0;font-size:13px;font-weight:600;line-height:1.45;opacity:.92}.cc5-ft2.r{color:#FFB3C0;opacity:1}.cc5-ft2.g{color:#86EFAC;opacity:1}' +
    '.cc5-v{padding:12px 14px;color:var(--a-ink)}.cc5-v+.cc5-v{border-top:1px solid var(--a-line)}.cc5-tt{display:flex;gap:10px;align-items:flex-start}.cc5-tt>div{flex:1;min-width:0}.cc5-tt b{display:block;font-size:15px;font-weight:700;line-height:1.35}.cc5-tt small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px;line-height:1.4}' +
    '.cc5-ton{display:inline-block;margin-top:6px;padding:3px 9px;border-radius:9px;font-size:12px;font-weight:800;background:#FEF3C7;color:#92400E}html[data-theme=dark] .cc5-ton{background:rgba(245,183,10,.22);color:#FCD34D}' +
    '.cc5-n{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:800 14px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;background:var(--a-bsoft);color:var(--a-ink)}.cc5-n.g{background:var(--a-green);color:#fff}html[data-theme=dark] .cc5-n.g{color:#062B14}.cc5-n.r{background:var(--a-red);color:#fff}.cc5-n .ic{width:15px;height:15px}' +
    '.cc5-sg{display:flex;gap:6px;margin:10px 0 0 36px}.cc5-sg button{flex:1;min-height:44px;border-radius:12px;font-size:14px;font-weight:800;background:var(--a-bg);color:var(--a-ink);box-shadow:inset 0 0 0 1px var(--a-line);display:flex;align-items:center;justify-content:center;gap:6px;padding:0 6px;white-space:nowrap}.cc5-sg button .ic{width:17px;height:17px}.cc5-sg button:active{transform:scale(.97)}' +
    '.cc5-sg .g.on{background:var(--a-green);color:#fff;box-shadow:none}html[data-theme=dark] .cc5-sg .g.on{color:#062B14}.cc5-sg .r.on{background:var(--a-red);color:#fff;box-shadow:none}.cc5-sg .k.on{background:var(--a-mut);color:var(--a-card);box-shadow:none}' +
    '.cc5-kq{margin:8px 0 0 36px;font-size:13px;line-height:1.45;color:var(--a-mut)}.cc5-kq b{font-size:13px;font-weight:800;display:inline}.cc5-kq .g{color:var(--a-green)}.cc5-kq .r{color:var(--a-red)}.cc5-kq button{min-height:44px;margin:-13px 0;padding:0 8px;font-weight:800;color:var(--a-ink);text-decoration:underline;text-underline-offset:3px}' +
    '.cc5-v .qs-ph{margin:10px 0 0 36px}.cc5-v .qs-ph em.co{background:rgba(180,83,9,.92)}.cc5-v .qs-ph em.la{background:rgba(200,30,60,.92)}.cc5-v .qs-ph em.ok{background:rgba(21,128,61,.92)}' +
    '.cc5-lk{min-height:44px;margin:2px 0 -8px 26px;padding:0 10px;font-size:13.5px;font-weight:800;color:var(--a-ink);text-decoration:underline;text-underline-offset:3px}.cc5-hd2{flex:none;width:44px;height:44px;margin:-9px -10px -9px 0;display:grid;place-items:center}.cc5-hd2 i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:800 14px/1 "Be Vietnam Pro",sans-serif;font-style:normal;box-shadow:inset 0 0 0 1.5px var(--a-mut);color:var(--a-ink)}' +
    '.cc5-ft{position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));padding:14px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--a-bg) 24%);z-index:2}.cc5-ft .a3-btn.sec:disabled{opacity:1;background:var(--a-line);color:var(--a-ink2)}' +
    '.cc5-ng{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}.cc5-ng b{font-size:15.5px;font-weight:800;color:var(--a-ink)}.cc5-ng>button{width:44px;height:44px;border-radius:50%;background:var(--a-card);display:grid;place-items:center;color:var(--a-ink)}.cc5-ng>button:disabled{opacity:.3}.cc5-ng .ic{width:20px;height:20px}.cc5-ng>button:first-child .ic{transform:rotate(180deg)}' +
    '.cc5-x{padding:12px 14px}.cc5-x+.cc5-x{border-top:1px solid var(--a-line)}.cc5-x>button:first-child{display:block;width:100%;border-radius:14px;overflow:hidden;background:var(--a-line);min-height:180px;margin:0 0 10px}.cc5-x img{display:block;width:100%;max-height:420px;object-fit:contain}.cc5-x b{display:block;font-size:15px;color:var(--a-ink)}.cc5-x small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px}.cc5-x .w{margin-top:6px;font-size:13px;font-weight:700;color:#92400E;line-height:1.4}html[data-theme=dark] .cc5-x .w{color:#FCD34D}.cc5-x .qs-2{margin:10px 0 0}' +
    '.cc5-pre{white-space:pre-wrap;font-size:14.5px;line-height:1.6;color:var(--a-ink);overflow-wrap:anywhere}.cc5-sw{display:flex;align-items:center;gap:12px;min-height:52px;color:var(--a-ink)}.cc5-sw>span{flex:1;font-size:14.5px;font-weight:700}.cc5-sw small{display:block;font-size:12.5px;font-weight:500;color:var(--a-mut);line-height:1.4;margin-top:2px}.cc5-sw+.cc5-sw{border-top:1px solid var(--a-line)}' +
    '.cc5-nv{display:flex;align-items:center;gap:8px;padding:8px 14px;color:var(--a-ink)}.cc5-nv+.cc5-nv{border-top:1px solid var(--a-line)}.cc5-nv b{flex:1;min-width:0;font-size:15px}.cc5-nv button{min-height:44px;padding:0 12px;border-radius:12px;font-size:13.5px;font-weight:700;box-shadow:inset 0 0 0 1px var(--a-line);color:var(--a-ink)}.cc5-nv button.on{background:#0B1B3F;color:#fff;box-shadow:none}html[data-theme=dark] .cc5-nv button.on{background:#F5C330;color:#0B1B3F}' +
    '.cc5-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.cc5-3 .a3-lb{margin-top:0}.cc5-3 .a3-in{min-width:0;padding:0 8px;-webkit-appearance:none;appearance:none}' +
    '.cc5-sg2 button{padding:0 9px;font-size:13px}.cc5-sg2 .ic{width:13px;height:13px;margin:0 -2px 0 4px;vertical-align:-2px;color:var(--a-green)}.cc5-cho{display:block;margin-top:6px;font-size:13px;font-weight:700;color:var(--a-ink)}.cc5-cho.r{color:var(--a-red)}' +
    '.cc5-jn{flex:none;min-width:30px;text-align:right;font:800 30px/.95 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-green)}.cc5-jn.r{color:var(--a-red)}.cc5-jl{margin:8px 0 0 36px}.cc5-jl button{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;padding:8px 0;text-align:left;font-size:13.5px;line-height:1.45;color:var(--a-ink);border-top:1px solid var(--a-line)}.cc5-jl span{flex:1;min-width:0;overflow-wrap:anywhere}.cc5-jl .ic{flex:none;width:16px;height:16px;opacity:.45}' +
    '.cc5-tm{padding:12px 14px}.cc5-tm+.cc5-tm{border-top:1px solid var(--a-line)}.cc5-tm b{font-size:15px;color:var(--a-ink)}.cc5-tm small{margin-left:8px;font-size:12.5px;color:var(--a-mut)}.cc5-tm>button{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%;margin-top:8px}.cc5-tm img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;background:var(--a-line)}.cc5-tm i{display:grid;place-items:center;aspect-ratio:1;border-radius:10px;background:var(--a-bg);color:var(--a-ink);font:800 15px/1 "Be Vietnam Pro",sans-serif}' +
    /* máy ảnh */
    '.cc5-cam{position:fixed;inset:0;z-index:120;background:#000;color:#fff;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);font-family:"Be Vietnam Pro",sans-serif}.cc5-cam .h{display:flex;align-items:center;gap:10px;padding:8px 8px 8px 16px}.cc5-cam .h div{flex:1;min-width:0}.cc5-cam .h b{display:block;font-size:16px;font-weight:800}.cc5-cam .h small{display:block;font-size:13px;opacity:.85;line-height:1.35;margin-top:2px}.cc5-cam .h button{width:44px;height:44px;display:grid;place-items:center;color:#fff}' +
    '.cc5-cam .m{flex:1;min-height:0;position:relative;display:grid;place-items:center;overflow:hidden;background:#0A0F1C}.cc5-cam video,.cc5-cam .m img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.cc5-cam .l{position:relative;font-size:14.5px;font-weight:600;text-align:center;padding:0 28px;line-height:1.5}' +
    '.cc5-cam .b{display:flex;align-items:center;justify-content:center;gap:10px;min-height:112px;padding:12px 16px}.cc5-cam .b .a3-btn{flex:1}.cc5-cam .b .a3-btn.go{background:#F5C330;color:#0B1B3F}.cc5-cam .b .a3-btn.lai{background:rgba(255,255,255,.16);color:#fff}html[data-theme=dark] .cc5-cam .b .a3-btn.lai{color:#fff!important}.cc5-sh{width:76px;height:76px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px #000,0 0 0 8px #fff;transition:transform .15s}.cc5-sh:active{transform:scale(.9)}.cc5-sh:disabled{opacity:.35}' +
    '.cc5-cam .e{margin:0 16px;padding:12px 14px;border-radius:14px;background:#7F1D1D;color:#fff;font-size:14px;font-weight:700;line-height:1.45}@media (prefers-reduced-motion:reduce){.cc5-pb i,.cc5-sh{transition:none}}' +
    '</style>';
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('cc5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const fresh = () => window.B4 && B4.load && B4.load();
  const box = l => '<div class="qs-c">' + l.join('') + '</div>';
  const H3 = (t, b) => '<div class="qs-h"><h3>' + t + '</h3>' + (b || '') + '</div>';

  /* ================= Đo ảnh: tối, mờ, dấu vân tay (dHash 64 bit) ================= */
  /** Độ sáng trung bình + độ nét của ô nét nhất trong lưới 4×4 (nền trơn không làm ảnh nét bị chê oan) */
  function doAnh(src, w, h) {
    const W = 480, H = Math.max(8, Math.round(h * W / w)), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H);
    const p = g.getImageData(0, 0, W, H).data, R = new Float32Array(W * H), L = new Float32Array(W * H); let s = 0;
    for (let i = 0; i < R.length; i++) { R[i] = p[i * 4] * .299 + p[i * 4 + 1] * .587 + p[i * 4 + 2] * .114; s += R[i]; }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; let t = 0; for (let a = -W; a <= W; a += W) t += R[i + a - 1] + R[i + a] + R[i + a + 1]; L[i] = t / 9; }   // lọc hạt nhiễu trước, không thì ảnh nhoè chụp thiếu sáng vẫn bị coi là nét
    let net = 0;
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      let n = 0, m = 0, q = 0;
      for (let y = Math.max(2, Math.floor(a * H / 4)); y < Math.min(H - 2, Math.floor((a + 1) * H / 4)); y++) for (let x = Math.max(2, Math.floor(b * W / 4)); x < Math.min(W - 2, Math.floor((b + 1) * W / 4)); x++) {
        const i = y * W + x, v = 4 * L[i] - L[i - 1] - L[i + 1] - L[i - W] - L[i + W]; n++; m += v; q += v * v;
      }
      if (n) net = Math.max(net, q / n - (m / n) * (m / n));
    }
    const sang = s / L.length, k = 128 / Math.max(20, Math.min(128, sang));   // chỗ thiếu đèn tương phản thấp hơn: bù theo độ sáng
    return { sang, net: net * k * k };
  }
  function dhash(src) {
    const B = 16, c = document.createElement('canvas'); c.width = 9 * B; c.height = 8 * B; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height);
    const p = g.getImageData(0, 0, c.width, c.height).data, L = [];
    for (let by = 0; by < 8; by++) for (let bx = 0; bx < 9; bx++) { let t = 0; for (let y = by * B; y < by * B + B; y++) for (let x = bx * B; x < bx * B + B; x++) { const k = (y * c.width + x) * 4; t += p[k] * .299 + p[k + 1] * .587 + p[k + 2] * .114; } L.push(t); }
    let h = ''; for (let y = 0; y < 8; y++) { let n = 0; for (let x = 0; x < 8; x++) { n = (n << 1) | (L[y * 9 + x] > L[y * 9 + x + 1] ? 1 : 0); if (x % 4 === 3) { h += n.toString(16); n = 0; } } }
    return h;
  }
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const TOI = 28, MO = 28;   // dưới mức này thì bắt chụp lại (ảnh thử: nét từ 59 trở lên, nhoè từ 26 trở xuống)

  /** Từ khung hình / file → ảnh đã đóng tên + giờ. mh = ảnh chụp màn hình: dải tên nằm dưới ảnh (không che chữ), nền tối không bị coi là ảnh tối */
  async function gomAnh(src, w, h, tem, goc, luc, mh) {
    const k = Math.min(1, 1600 / Math.max(w, h)); let c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    let g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
    const d = doAnh(c, c.width, c.height), hh = dhash(c), nen = goc || await new Promise(r => c.toBlob(b => b.arrayBuffer().then(r), 'image/jpeg', .85));
    const sha = hex(await crypto.subtle.digest('SHA-256', nen));
    const t = vn(luc), s = Math.max(22, Math.round(c.width / 34)), dai = Math.round(s * 2.9);
    if (mh) { const c2 = document.createElement('canvas'); c2.width = c.width; c2.height = c.height + dai; g = c2.getContext('2d'); g.drawImage(c, 0, 0); c = c2; }
    const y = c.height - dai, toi = !mh && d.sang < TOI;
    g.fillStyle = mh ? '#0B1B3F' : 'rgba(11,27,63,.78)'; g.fillRect(0, y, c.width, c.height - y); g.textBaseline = 'top';
    g.fillStyle = '#F5C330'; g.font = '800 ' + s + 'px "Be Vietnam Pro",sans-serif'; g.fillText(t.slice(11, 19) + '  ' + t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4), s * .6, y + s * .35, c.width - s * 1.2);
    g.fillStyle = '#fff'; g.font = '600 ' + Math.round(s * .82) + 'px "Be Vietnam Pro",sans-serif'; g.fillText(tem, s * .6, y + s * 1.6, c.width - s * 1.2);
    return { img: c.toDataURL('image/jpeg', .82), h: hh, sha, loi: toi ? 'Ảnh tối quá. Bật đèn hoặc đứng chỗ sáng rồi chụp lại.' : d.net < MO ? 'Ảnh bị mờ. Giữ chắc tay, chờ máy lấy nét rồi chụp lại.' : '', nh: toi ? 'Ảnh tối' : 'Ảnh mờ' };
  }

  /** Máy ảnh toàn màn; o.mh = việc nhận ảnh chụp màn hình (chọn trong máy, chỉ ảnh từ o.tu trở đi). gui(ảnh) → '' nếu nhận, chuỗi = lý do phải chụp lại, {van: lý do} = chưa đạt nhưng được nộp luôn. Trả true khi có ảnh được nhận */
  function mayAnh(o) {
    css();
    return new Promise(xong => {
      const w = document.createElement('div'); w.className = 'cc5-cam'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'Chụp ảnh ' + o.t);
      w.innerHTML = '<div class="h"><div><b>' + esc(o.t) + '</b><small>' + esc(o.g || (o.mh ? 'Ảnh chụp màn hình hôm nay' : 'Chụp rõ, đủ nội dung')) + '</small></div><button type="button" data-c="dong" aria-label="Đóng máy ảnh">' + ic('x') + '</button></div><div class="m"></div><div class="z"></div><div class="b"></div>';
      document.body.appendChild(w);
      const M = w.querySelector('.m'), B = w.querySelector('.b'), Z = w.querySelector('.z'); let S = null, x = null, song = true, van = '', busy = false, hu = 0; const LAI = o.mh ? 'Chọn lại' : 'Chụp lại';
      const tat = () => { if (S) { S.getTracks().forEach(t => t.stop()); S = null; } };
      const dong = r => { if (!song) return; song = false; tat(); document.removeEventListener('visibilitychange', an); w.remove(); xong(r); };
      const an = () => { if (document.visibilityState === 'hidden') tat(); else if (song && !x && !S && !w.dataset.f) mo(); };
      document.addEventListener('visibilitychange', an);
      const bao = m => { Z.innerHTML = m ? '<p class="e" role="alert">' + esc(m) + '</p>' : ''; };
      async function mo() {
        x = null; van = ''; bao('');
        M.innerHTML = '<p class="l">Đang mở máy ảnh…</p>'; B.innerHTML = '';
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return tay('');
        try {
          const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } });
          if (!song || document.visibilityState === 'hidden') { st.getTracks().forEach(t => t.stop()); return; }
          tat(); S = st;
          const v = document.createElement('video'); v.autoplay = v.muted = v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = S; M.innerHTML = ''; M.appendChild(v);
          B.innerHTML = '<button type="button" class="cc5-sh" data-c="chup" aria-label="Chụp" disabled></button>'; const n = B.firstChild; v.onloadeddata = () => { n.disabled = false; }; v.play().catch(() => {});
        } catch (e) { if (song) tay(e && e.name === 'NotAllowedError' ? 'App chưa được dùng máy ảnh.' : ''); }
      }
      /** Không mở được máy ảnh trong app → máy ảnh của điện thoại, chỉ nhận ảnh vừa chụp */
      function tay(m) { w.dataset.f = 1; M.innerHTML = '<p class="l">' + esc(m ? m + ' Bấm nút dưới để dùng máy ảnh của điện thoại.' : 'Bấm nút dưới để mở máy ảnh.') + '</p>'; B.innerHTML = '<button type="button" class="a3-btn go" data-c="file">' + ic('cam') + 'Mở máy ảnh</button>'; }
      /** Việc nhận ảnh chụp màn hình: chọn trong máy, hoặc mở máy ảnh chụp thẳng màn hình máy tính */
      function chonMh() {
        tat(); x = null; van = ''; bao(''); w.dataset.f = 1; M.innerHTML = '<p class="l">Chọn ảnh chụp màn hình trong hôm nay.<br>Làm trên máy tính thì mở máy ảnh, chụp thẳng màn hình.</p>';
        B.innerHTML = '<button type="button" class="a3-btn lai" data-c="may">' + ic('cam') + 'Máy ảnh</button><button type="button" class="a3-btn go" data-c="kho">' + ic('img') + 'Chọn ảnh</button>';
      }
      async function nhan(src, W, H, goc, luc) {
        x = await gomAnh(src, W, H, o.tem, goc, luc + (o.lech || 0), o.mh); x.luc = luc; tat();
        M.innerHTML = '<img alt="Ảnh vừa chụp">'; M.firstChild.src = x.img; bao(x.loi);
        if (x.loi) hu++;   // chê oan 2 lần thì vẫn cho nộp, gắn cờ để quản lý xem
        B.innerHTML = '<button type="button" class="a3-btn ' + (x.loi && hu < 2 ? 'go' : 'lai') + '" data-c="lai">' + LAI + '</button>' + (x.loi ? hu < 2 ? '' : '<button type="button" class="a3-btn go" data-c="dung">Vẫn nộp</button>' : '<button type="button" class="a3-btn go" data-c="dung">' + ic('check') + 'Dùng ảnh này</button>');
      }
      async function gui(v) {
        const n = B.querySelectorAll('button'); n.forEach(b => { b.disabled = true; }); const d = B.querySelector('.go'); if (d) d.textContent = 'Đang gửi…'; bao('');
        try {
          const r = await o.gui({ img: x.img, h: x.h, sha: x.sha, tuoi: Date.now() - x.luc, van: v ? 1 : 0, co: (x.loi ? [x.nh] : []).concat(v ? [van] : []) });
          if (r && r.chua) { van = r.chua; o.lan = (o.lan || 0) + 1; bao(van + '.' + (o.lan < 2 ? ' Chụp lại nhé.' : '')); B.innerHTML = '<button type="button" class="a3-btn ' + (o.lan < 2 ? 'go' : 'lai') + '" data-c="lai">' + LAI + '</button>' + (o.lan < 2 ? '' : '<button type="button" class="a3-btn go" data-c="van">Vẫn nộp</button>'); return; }
          dong(true);
        } catch (e) { bao(e.message); B.innerHTML = '<button type="button" class="a3-btn lai" data-c="lai">' + LAI + '</button>' + (/chụp/i.test(e.message) ? '' : '<button type="button" class="a3-btn go" data-c="' + (v ? 'van' : 'dung') + '">Gửi lại</button>'); }   // ảnh trùng thì chỉ chụp lại được, lỗi mạng thì gửi lại được
      }
      w.addEventListener('click', async e => {
        const b = e.target.closest('[data-c]'); if (!b || busy) return; const c = b.dataset.c;
        if (c === 'dong') return dong(false);
        if (c === 'lai' && o.mh) return chonMh();
        if (c === 'may') { delete w.dataset.f; return mo(); }
        if (c === 'lai') return w.dataset.f ? tay('') || (x = null, bao('')) : mo();
        busy = true;
        try {
          if (c === 'chup') { const v = M.querySelector('video'); if (v && v.videoWidth) { if (navigator.vibrate) navigator.vibrate(20); await nhan(v, v.videoWidth, v.videoHeight, null, Date.now()); } }
          else if (c === 'dung' || c === 'van') await gui(c === 'van');
          else if (c === 'file' || c === 'kho') { busy = false; chonFile(c === 'kho'); }
        } catch (er) { bao(er.message || 'Không chụp được, thử lại.'); } finally { busy = false; }
      });
      function chonFile(kho) {
        const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; if (!kho) f.capture = 'environment'; f.hidden = true; w.appendChild(f);
        f.onchange = async () => {
          const y = f.files[0]; f.remove(); if (!y) return; bao('');
          if (kho) { if (y.lastModified && y.lastModified + (o.lech || 0) < o.tu) return bao('Ảnh này từ ngày ' + dm(vn(y.lastModified)) + '. Chọn ảnh chụp trong hôm nay.'); }
          else if (Date.now() - (y.lastModified || 0) > 10 * 60000) return bao('Ảnh này chụp từ trước (' + (y.lastModified ? hm(y.lastModified) + ' ' + dm(vn(y.lastModified)) : 'không rõ giờ') + '). Mở máy ảnh và chụp mới.');
          const u = URL.createObjectURL(y), im = new Image();
          im.onload = async () => { try { await nhan(im, im.naturalWidth, im.naturalHeight, await y.arrayBuffer(), y.lastModified || Date.now()); } catch (e) { bao('Không đọc được ảnh, chụp lại.'); } finally { URL.revokeObjectURL(u); } };
          im.onerror = () => { URL.revokeObjectURL(u); bao('Không đọc được ảnh, chụp lại.'); }; im.src = u;
        };
        f.click();
      }
      if (o.mh) chonMh(); else mo();
    });
  }

  /* ================= Màn chính ================= */
  let MAIN = null, D = null, BPX = '', LECH = 0, SUA = '';
  /** Bảng mở sẵn: của tôi chưa gửi, hạn sớm nhất trước · quản lý: bảng quá hạn trước */
  const macDinh = () => { const L = D.bang.slice().sort((a, b) => (a.gui ? 1 : 0) - (b.gui ? 1 : 0) || (a.han < b.han ? -1 : a.han > b.han ? 1 : 0)), t = b => b.nguoi.indexOf(D.me) >= 0; return (L.find(b => b.lam && t(b)) || L.find(b => b.lam) || (D.d === D.nay && L.find(b => !b.gui && D.min >= ph(b.han))) || D.bang[0] || {}).bp || ''; };
  const nhan = r => { D = r; LECH = r.now - Date.now(); if (!D.bang.some(b => b.bp === BPX)) BPX = macDinh(); if (MAIN) MAIN.draw(); };
  const load = async d => nhan(await J('/api/cca' + (d ? '?d=' + d : '')));
  const cur = () => D && D.bang.find(b => b.bp === BPX);
  async function open(id) {
    css(); const m = /^(kho|tn|ld|ha)(?:_(\d{4}-\d{2}-\d{2}))?$/.exec(id || ''), d = m && m[2] || ''; BPX = m ? m[1] : '';
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) return load(d).catch(e => toast(e.message, 'err'));
    const s = A().sheet({ title: 'Cuối ca', html: '<div class="sk" style="height:130px"></div><div class="sk" style="height:260px"></div>', onClose: () => { clearInterval(s.iv); if (MAIN === s) MAIN = null; fresh(); } });
    MAIN = s; s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = html(); s.body.scrollTop = y; anhLoad(s.body); };
    s.body.addEventListener('click', click);
    s.iv = setInterval(() => { if (D && D.d === D.nay && document.visibilityState === 'visible' && !document.querySelector('.cc5-cam') && MAIN === s && [...document.querySelectorAll('.sh.on')].pop() === s.el) J('/api/cca').then(r => { if (MAIN === s && JSON.stringify(r.bang) !== JSON.stringify(D.bang)) nhan(r); }).catch(() => {}); }, 20000);   // bạn cùng tổ tick thì tự hiện
    try { await load(d); } catch (e) { err(s.body, e); }
  }
  /** Ảnh riêng tư: tải qua máy chủ kèm phiên */
  const IMG = {};
  function anhLoad(el) {
    el.querySelectorAll('img[data-anh]').forEach(async im => {
      const k = im.dataset.anh;
      try { let t = ''; try { t = localStorage.getItem('tok') || ''; } catch (e) {} IMG[k] = IMG[k] || fetch('/api/cca/anh?id=' + encodeURIComponent(k), { headers: { Authorization: 'Bearer ' + t } }).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b)); im.src = await IMG[k]; }
      catch (e) { delete IMG[k]; im.alt = 'Chưa tải được ảnh'; }
    });
  }
  const lichT = l => !l ? 'Mỗi ngày' : l[0] === 'w' ? l.slice(2).split(',').map(x => THU[x % 7]).join(', ') : 'Ngày ' + l.slice(2) + ' mỗi tháng';

  function viecHtml(b, v, i) {
    const lam = b.lam && !(b.gui && (v.st === 'x' || v.st === 'k')), t = TT[v.st], lai = v.anh.some(a => a.soat === 'lai');
    const so = v.st === 'x' || v.st === 'k' ? '<span class="cc5-n g">' + ic('check') + '</span>' : v.st === 'c' || lai ? '<span class="cc5-n r">!</span>' : '<span class="cc5-n">' + (i + 1) + '</span>';
    const thieu = v.a && (v.anh.length < v.a || lai), gon = (v.st === 'x' || v.st === 'k') && SUA !== v.id;   // chọn rồi thì thu gọn còn 1 dòng, bấm Sửa mới hiện nút lại
    const anh = v.anh.length ? '<div class="qs-ph">' + v.anh.map((a, j) => '<button type="button" data-cc="xem" data-id="' + v.id + '" data-i="' + j + '" aria-label="Xem ảnh ' + (j + 1) + '"><img data-anh="' + esc(a.id) + '" alt=""><em class="' + (a.soat === 'lai' ? 'la' : a.soat === 'ok' ? 'ok' : a.co && D.ql ? 'co' : '') + '">' + (a.soat === 'lai' ? 'Chụp lại' : a.soat === 'ok' ? 'Đã duyệt' : a.co && D.ql ? 'Cần xem' : hm(a.at)) + '</em></button>').join('') +
      (lam && v.anh.length < 8 && v.st !== 'k' ? '<button type="button" class="qs-add" data-cc="chup" data-id="' + v.id + '">' + ic(v.mh ? 'img' : 'cam') + (lai ? 'Chụp lại' : 'Thêm') + '</button>' : '') + '</div>' : '';
    const nut = k => '<button type="button" class="' + (k === 'x' ? 'g' : k === 'c' ? 'r' : 'k') + (v.st === k ? ' on' : '') + '" data-cc="st" data-st="' + k + '" data-id="' + v.id + '" aria-pressed="' + (v.st === k) + '">' + (k === 'x' && thieu ? ic(v.mh ? 'img' : 'cam') + (lai ? 'Chụp lại' : v.mh ? 'Gửi ảnh' : 'Chụp') : TT[k][0]) + '</button>';
    return '<div class="cc5-v" data-v="' + v.id + '"><div class="cc5-tt">' + so + '<div><b>' + esc(v.t) + '</b>' + (v.g ? '<small>' + esc(v.g) + '</small>' : '') + (v.lk === 'chat' && v.cho !== undefined && D.d === D.nay ? '<span class="cc5-cho' + (v.cho ? ' r' : '') + '">' + (v.cho ? 'Đang có ' + v.cho + ' khách chờ trả lời' : 'Không còn khách nào chờ') + '</span>' : '') + (v.a && lam && !v.st && v.a > 1 ? '<small>Cần ' + v.a + ' ảnh, đã có ' + v.anh.filter(a => a.soat !== 'lai').length + '</small>' : '') +
      (v.ton ? '<span class="cc5-ton">Tồn ' + v.ton.n + ' ngày, từ ' + dm(v.ton.tu) + (v.ton.ly ? ': ' + esc(v.ton.ly) : '') + '</span>' : '') + '</div>' + (v.jc ? '<span class="cc5-jn' + (v.jc.n ? ' r' : '') + '" aria-label="' + v.jc.n + ' máy">' + v.jc.n + '</span>' : '') + (v.hd ? '<button type="button" class="cc5-hd2" data-cc="hd" data-id="' + v.id + '" aria-label="Hướng dẫn"><i>?</i></button>' : '') + '</div>' +
      anh + v.anh.filter(a => a.soat === 'lai').map(a => '<p class="cc5-kq"><b class="r">Quản lý yêu cầu chụp lại:</b> ' + esc(a.ly) + '</p>').join('') +
      (v.jc && v.jc.ds.length ? '<div class="cc5-jl">' + v.jc.ds.map(x => '<button type="button" data-jc-open="' + esc(x.id) + '"><span>' + esc(x.chu) + '</span>' + ic('chev') + '</button>').join('') + (v.jc.n > v.jc.ds.length ? '<button type="button" data-jc-open="1"><span>Xem thêm ' + (v.jc.n - v.jc.ds.length) + ' máy</span>' + ic('chev') + '</button>' : '') + '</div>' : '') +
      (v.lk === 'pop' && lam && !gon ? '<button type="button" class="cc5-lk" data-cc="pop">Mở In popup giá</button>' : '') +
      (v.lk === 'chat' && b.lam ? '<button type="button" class="cc5-lk" data-cc="chat">Mở Tin nhắn khách</button>' : '') +
      (v.lk === 'anh' ? '<button type="button" class="cc5-lk" data-cc="team" data-id="' + v.id + '">Xem ảnh team đã nộp</button>' : '') +
      (v.jc ? lam && v.jc.n && !gon ? '<div class="cc5-sg"><button type="button" data-jc-open="' + (v.jc.n === 1 ? esc(v.jc.ds[0].id) : '1') + '">Xử lý</button>' + nut('c') + '</div>' : '' : lam && !gon ? '<div class="cc5-sg">' + nut('x') + nut('c') + (v.k ? nut('k') : '') + '</div>' : '') +
      (v.st && !(v.jc && !v.jc.n) ? '<p class="cc5-kq"><b class="' + t[1] + '">' + t[0] + '</b> · ' + esc(short(v.nv)) + ' ' + hm(v.at) + (v.ghi ? ' · ' + esc(v.ghi) : '') + (D.ql && v.ls.length > 1 ? ' <button type="button" data-cc="ls" data-id="' + v.id + '">Lịch sử</button>' : '') + (lam && gon ? ' <button type="button" data-cc="sua" data-id="' + v.id + '">Sửa</button>' : '') + '</p>' : '') + '</div>';
  }
  function html() {
    const b = cur(), nay = D.d === D.nay;
    const cf = D.ql ? '<p style="text-align:center;margin:8px 0 0"><button type="button" class="qs-lk" data-cc="cf">Cài đặt Cuối ca</button></p>' : '';
    if (!b) return '<div class="a3-empty">' + ic('lock') + (D.ql ? D.trong ? 'Chưa chọn ai thuộc Kho, ai thuộc Thu ngân.' : 'Ngày này không có bảng Cuối ca nào.' : 'Hôm nay bạn không có bảng Cuối ca nào.') + '</div>' + cf;
    const con = b.ds.filter(v => !v.st), tre = nay && !b.gui && D.min >= ph(b.han), som = nay && b.mo && D.min < ph(b.mo), N = {};
    b.ds.forEach(v => { (N[v.nh] = N[v.nh] || []).push(v); }); let i = 0;
    const dongG = b.gui ? '<p class="cc5-ft2 ' + (b.gui.tre ? 'r' : 'g') + '">' + esc(short(b.gui.nv)) + ' đã gửi lúc ' + hm(b.gui.at) + (b.gui.tre ? ', trễ hạn ' + b.han : '') + (con.length ? '. Còn ' + con.length + ' việc phải làm lại' : b.chua ? '. Còn ' + b.chua + ' việc chưa xong' : '') + '</p>'
      : D.d < D.tu ? '<p class="cc5-ft2">Bắt đầu tính từ ngày ' + dm(D.tu) + '</p>' : '<p class="cc5-ft2' + (tre || !nay ? ' r' : '') + '">' + (!nay ? 'Không gửi báo cáo' : tre ? 'Quá hạn ' + b.han + ', làm xong và gửi ngay' : 'Gửi báo cáo trước ' + b.han) + '</p>';
    return (D.ql && D.xem.length ? '<button type="button" class="qs-al" data-cc="soat">' + ic('eye') + '<span>' + D.xem.length + ' ảnh cần xem' + (D.xem.some(x => x.co) ? ', ' + D.xem.filter(x => x.co).length + ' ảnh máy thấy bất thường' : '') + '</span>' + ic('chev', 'ic chev') + '</button>' : '') +
      (D.bang.length > 1 ? '<div class="a3-seg cc5-sg2" style="position:static">' + D.bang.map(x => '<button type="button" class="' + (x.bp === BPX ? 'on' : '') + '" data-cc="bp" data-bp="' + x.bp + '">' + (x.bp === 'ha' && D.bang.length > 2 ? 'Hình ảnh' : x.t) + (x.gui ? ic('check') : '') + '</button>').join('') + '</div>' : '') +
      '<div class="cc5-ng"><button type="button" data-cc="ng" data-n="-1" aria-label="Ngày trước"' + (D.d <= D.tu ? ' disabled' : '') + '>' + ic('chev') + '</button><b>' + (nay ? 'Hôm nay, ' : '') + thu(D.d) + ' ' + dm(D.d) + '</b><button type="button" data-cc="ng" data-n="1" aria-label="Ngày sau"' + (nay ? ' disabled' : '') + '>' + ic('chev') + '</button></div>' +
      '<div class="qs-k"><div class="cc5-hd"><div><b>' + b.t + '</b><small>' + (b.ld ? esc(b.nguoi.join(', ')) + (b.nguoi.length > 1 ? ', làm chung 1 bảng' : '') : b.nguoi.length ? 'Ca tối: ' + esc(b.nguoi.map(short).join(', ')) : 'Tối nay chưa có ai ca tối') + '</small></div><span class="cc5-so">' + b.x + '<i>/' + b.n + '</i></span></div><div class="cc5-pb"><i style="width:' + (b.n ? Math.round(b.x / b.n * 100) : 0) + '%"></i></div>' + dongG + '</div>' +
      Object.keys(N).map(k => H3(esc(k)) + box(N[k].map(v => viecHtml(b, v, i++)))).join('') +
      (b.lam && !b.gui ? '<div class="cc5-ft"><button type="button" class="a3-btn' + (con.length || som ? ' sec" disabled' : '"') + ' data-cc="gui">' + (con.length ? 'Còn ' + con.length + ' việc chưa chọn' : som ? 'Gửi được từ ' + b.mo : ic('send') + 'Gửi báo cáo Cuối ca') + '</button></div>' : '') + cf;
  }
  const viec = id => cur().ds.find(v => v.id === id);
  const tick = async (v, st, ghi) => { SUA = ''; nhan(await J('/api/cca/viec', { bp: BPX, id: v.id, st, ghi: ghi || '' })); if (navigator.vibrate) navigator.vibrate(12); };
  /** Mở máy ảnh cho 1 việc; đủ ảnh thì tự tick Xong */
  async function chup(id, tuTick) {
    const bp = BPX, v = viec(id), o = { t: v.t, g: v.g, mh: v.mh, tu: Date.parse(D.nay + 'T00:00:00+07:00'), tem: D.me + ' · ' + cur().t + ' · ' + v.t, lech: LECH, gui: x => J('/api/cca/up', Object.assign({ bp, id }, x)) };
    if (!(await mayAnh(o))) return;
    await load(); if (BPX !== bp) return; const m = viec(id); if (!m) return;
    if (tuTick && m.anh.length < m.a) { toast('Đã nhận ' + m.anh.length + '/' + m.a + ' ảnh, chụp tiếp'); return chup(id, true); }
    if (m.st !== 'x' && m.anh.length >= m.a && !m.anh.some(a => a.soat === 'lai')) await tick(m, 'x');
    else toast('Đã nhận ảnh');
  }
  function click(e) {
    const b = e.target.closest('[data-cc]'); if (!b) return; const a = b.dataset.cc, id = b.dataset.id, R = Q().run;
    if (a === 'bp') { BPX = b.dataset.bp; return MAIN.draw(); }
    if (a === 'ng') return R(b, () => load(them(D.d, +b.dataset.n)));
    if (a === 'cf') return cfSheet(); if (a === 'soat') return soatSheet(); if (a === 'pop') return A().tileGo ? A().tileGo('q_pop') : window.POP5 && POP5.open();
    if (a === 'chat') { MAIN.close(); return void setTimeout(() => A().hash('/#chat'), 260); }
    if (a === 'gui') return R(b, async () => {
      const c = cur().ds.filter(v => v.st === 'c'); if (!(await window.ask({ t: 'Gửi báo cáo ' + cur().t + '?', d: c.length ? c.length + ' việc chưa xong, quản lý sẽ thấy lý do. Gửi rồi thì không sửa việc đã xong được nữa.' : 'Gửi rồi thì không sửa việc đã xong được nữa.', ok: 'Gửi' }))) return;
      const r = await J('/api/cca/gui', { bp: BPX }); nhan(r); const c2 = D.bang.find(x => x.lam && !x.gui && x.nguoi.indexOf(D.me) >= 0); if (window.UXFX) UXFX.ok('Đã gửi báo cáo'); else toast('Đã gửi báo cáo'); if (c2) setTimeout(() => toast('Bạn còn bảng ' + c2.t), 1800);
    });
    const v = viec(id); if (!v) return;
    if (a === 'sua') { SUA = id; return MAIN.draw(); }
    if (a === 'hd') return void sheet(v.t, '<div class="a3c cc5-pre">' + esc(v.hd) + '</div>');
    if (a === 'ls') return void sheet(v.t, '<ul class="qs-ls">' + v.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>');
    if (a === 'xem') return xemSheet(v, +b.dataset.i);
    if (a === 'team') return teamSheet(v);
    if (a === 'chup') return R(b, () => chup(id, v.st !== 'x' && v.st !== 'c'));
    if (a === 'st') {
      const st = b.dataset.st; if (st === v.st && st !== 'c') { SUA = ''; return MAIN.draw(); }
      if (st === 'c') return lySheet(v);
      return R(b, () => st === 'x' && v.a && (v.anh.length < v.a || v.anh.some(x => x.soat === 'lai')) ? chup(id, true) : tick(v, st));
    }
  }
  function lySheet(v) {
    const s = sheet('Vì sao chưa xong?', '<p class="qs-sm"><b>' + esc(v.t) + '</b>. ' + (v.nt ? 'Quản lý thấy lý do này trong báo cáo.' : 'Việc này tự chuyển sang ngày mai cho tới khi xong.') + '</p><textarea class="a3-ta" id="ccL" maxlength="200" style="min-height:88px" aria-label="Lý do chưa xong" placeholder="' + (v.lk === 'anh' ? 'VD: Ảnh của Nhi còn bụi trên kệ, đã nhắc chụp lại' : 'VD: ' + (cur().ld ? 'Đang chờ khách trả lời' : 'Hàng về trễ, mai nhận tiếp')) + '">' + esc(v.ghi || (v.ton && v.ton.ly) || '') + '</textarea><button type="button" class="a3-btn" data-x style="margin-top:14px">Lưu là chưa xong</button>');
    s.body.querySelector('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { const g = s.body.querySelector('#ccL').value.trim(); if (g.length < 3) throw new Error('Ghi lý do chưa xong.'); await tick(v, 'c', g); s.close(); });
  }
  /** Ảnh vệ sinh cả team nộp hôm đó; Leader hình ảnh xác nhận đạt / chưa đạt ngay tại đây */
  async function teamSheet(v) {
    const s = sheet('Ảnh team nộp ' + (D.d === D.nay ? 'hôm nay' : dm(D.d)), '<div class="sk" style="height:220px"></div>', { full: true }), lam = cur().lam && D.d === D.nay && !(cur().gui && (v.st === 'x' || v.st === 'k')), th = id => 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w300'; let T = null;
    try { T = await J('/api/cca/team?d=' + D.d); } catch (e) { return err(s.body, e); }
    s.body.innerHTML = '<p class="qs-sm">' + (T.so ? T.so + ' ảnh vệ sinh của ' + T.ds.length + ' bạn. Chạm ảnh để xem lớn.' : 'Chưa có bạn nào nộp ảnh vệ sinh.') + (T.chua.length ? '<br>Chưa nộp: <b>' + esc(T.chua.join(', ')) + '</b>' : '') + '</p>' +
      (T.ds.length ? box(T.ds.map((x, i) => '<div class="cc5-tm"><b>' + esc(x.n) + '</b><small>' + esc(x.at) + ' · ' + x.files.length + ' ảnh</small><button type="button" data-t="' + i + '" aria-label="Xem ảnh của ' + esc(x.n) + '">' + x.files.slice(0, x.files.length > 4 ? 3 : 4).map(f => '<img loading="lazy" src="' + th(f) + '" alt="">').join('') + (x.files.length > 4 ? '<i>+' + (x.files.length - 3) + '</i>' : '') + '</button></div>')) : '') +
      (lam ? '<div class="cc5-ft"><div class="qs-2"><button type="button" class="a3-btn sec" data-t="c">Có ảnh chưa đạt</button><button type="button" class="a3-btn" data-t="x">' + ic('check') + 'Đã đạt</button></div></div>' : '');
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-t]'); if (!b) return; const k = b.dataset.t;
      if (k === 'x') return Q().run(b, async () => { await tick(v, 'x'); s.close(); toast('Đã xác nhận ảnh team đạt'); });
      if (k === 'c') { s.close(); return void setTimeout(() => lySheet(v), 320); }
      const x = T.ds[+k]; window.openViewer(x.n + ' · Vệ sinh', 'Nộp lúc ' + x.at, x.files);
    });
  }
  /* ---------- xem ảnh: NV bỏ ảnh chụp nhầm, quản lý duyệt ---------- */
  function soatNut(a) { return D.ql && !a.soat ? '<div class="qs-2"><button type="button" class="a3-btn sec sm" data-s="lai" data-id="' + esc(a.id) + '">Không đạt</button><button type="button" class="a3-btn sm" data-s="ok" data-id="' + esc(a.id) + '">' + ic('check') + 'Đúng</button></div>' : ''; }
  const anhKhoi = (a, t, them2) => '<div class="cc5-x" data-k="' + esc(a.id) + '"><button type="button" data-s="to" data-id="' + esc(a.id) + '" aria-label="Phóng to ảnh"><img data-anh="' + esc(a.id) + '" alt=""></button><b>' + esc(t) + '</b><small>' + esc(short(a.by)) + ' chụp lúc ' + hm(a.at) + (a.day ? ' ngày ' + dm(a.day) : '') + '</small>' + (a.co && D.ql ? '<p class="w" style="margin-bottom:0">' + esc(a.co) + '</p>' : '') +
    (a.soat ? '<small>' + (a.soat === 'ok' ? 'Đã duyệt' : 'Không đạt: ' + esc(a.ly)) + (a.ai ? ' (' + esc(short(a.ai)) + ')' : '') + '</small>' : '') + soatNut(a) + (them2 || '') + '</div>';
  function soatClick(s, sau) {
    return e => {
      const b = e.target.closest('[data-s]'); if (!b) return; const id = b.dataset.id, k = b.dataset.s;
      if (k === 'to') { const i = b.querySelector('img'); if (i && i.src) phong(i.src); return; }
      if (k === 'ok') return Q().run(b, async () => { nhan(await J('/api/cca/soat', { id, ok: 1 })); sau(id); });
      if (k === 'bo') return Q().run(b, async () => { if (!(await window.ask({ t: 'Bỏ ảnh này?', d: 'Việc cần ảnh thì phải chụp lại.', ok: 'Bỏ ảnh', danger: true }))) return; nhan(await J('/api/cca/bo', { id })); s.close(); });
      const y = sheet('Ảnh sai chỗ nào?', '<p class="qs-sm">Người chụp nhận thông báo ngay' + (D.xem.some(x => x.id === id && x.day !== D.nay) ? '.' : ' và phải chụp lại.') + '</p><textarea class="a3-ta" id="ccY" maxlength="200" style="min-height:88px" aria-label="Lý do ảnh không đạt" placeholder="VD: Không thấy chữ ký trên tem"></textarea><button type="button" class="a3-btn" data-x style="margin-top:14px">Báo không đạt</button>');
      y.body.querySelector('[data-x]').onclick = z => Q().run(z.currentTarget, async () => { const ly = y.body.querySelector('#ccY').value.trim(); if (ly.length < 3) throw new Error('Ghi ảnh sai chỗ nào.'); const d = D.d; await J('/api/cca/soat', { id, ok: 0, ly }); await load(d); toast('Đã báo người chụp'); y.close(); sau(id); });
    };
  }
  function phong(src) { const w = document.createElement('div'); w.className = 'cc5-cam'; w.innerHTML = '<div class="h"><div></div><button type="button" aria-label="Đóng">' + ic('x') + '</button></div><div class="m" style="overflow:auto;-webkit-overflow-scrolling:touch;display:block"><img alt="Ảnh Cuối ca" style="position:static;width:180%;max-width:none;height:auto"></div>'; w.querySelector('img').src = src; w.querySelector('button').onclick = () => w.remove(); document.body.appendChild(w); }
  function xemSheet(v, i) {
    const lam = cur().lam && !(cur().gui && v.st === 'x');
    const s = sheet('Ảnh Cuối ca', box(v.anh.map(a => anhKhoi(a, v.t, lam && a.soat !== 'ok' ? '<button type="button" class="cc5-lk" style="margin-left:-10px" data-s="bo" data-id="' + esc(a.id) + '">Bỏ ảnh này</button>' : ''))), { full: true });
    s.body.addEventListener('click', soatClick(s, () => s.close())); anhLoad(s.body); setTimeout(() => { const el = s.body.querySelectorAll('.cc5-x')[i]; if (el && i) el.scrollIntoView(); }, 500);
  }
  function soatSheet() {
    const s = sheet('Ảnh cần xem', '', { full: true });
    const draw = () => { s.body.innerHTML = D.xem.length ? '<p class="qs-sm">Ảnh máy thấy bất thường nằm trên cùng, dưới là ảnh bốc ngẫu nhiên, mỗi ngày 2 ảnh.</p>' + box(D.xem.map(a => anhKhoi(a, TEN[a.bp] + ' · ' + a.t))) : '<div class="a3-empty">' + ic('check') + 'Đã xem hết ảnh.</div>'; anhLoad(s.body); };
    s.body.addEventListener('click', soatClick(s, () => { const y = s.body.scrollTop; draw(); s.body.scrollTop = y; })); draw();
  }

  /* ================= Cài đặt (quản lý) ================= */
  async function cfSheet() {
    let C = null; const s = sheet('Cài đặt Cuối ca', '<div class="sk" style="height:300px"></div>', { onClose: () => load(D && D.d).catch(() => {}) });
    const ap = r => { C.cfg = r.cfg; draw(); };
    function draw() {
      const c = C.cfg, y = s.body.scrollTop;
      s.body.innerHTML = H3('Kho, Thu ngân: ai làm phần nào') + box(C.nv.map(n => '<div class="cc5-nv"><b>' + esc(n) + '</b>' + TO.map(k => '<button type="button" class="' + (c.nguoi[k].indexOf(n) >= 0 ? 'on' : '') + '" data-f="ng" data-n="' + esc(n) + '" data-k="' + k + '" aria-pressed="' + (c.nguoi[k].indexOf(n) >= 0) + '">' + TEN[k] + '</button>').join('') + '</div>')) +
        '<p class="qs-sm">Tối nào có Ca 6 (21–22h) thì người đó chịu trách nhiệm. Chạm lại lần nữa để bỏ. Leader ngày, Leader hình ảnh tự lấy theo Phân công tuần.</p>' +
        H3('Giờ') + '<div class="a3c"><div class="cc5-3">' + [['mo', 'Được gửi từ'], ['nhac', 'Nhắc lúc'], ['han', 'Hạn chót']].map(x => '<div><label class="a3-lb" for="cc_' + x[0] + '">' + x[1] + '</label><input class="a3-in" type="time" id="cc_' + x[0] + '" value="' + c[x[0]] + '"></div>').join('') + '</div><button type="button" class="a3-btn sec sm" data-f="gio" style="margin-top:12px">Lưu giờ</button><p class="qs-sm" style="margin:12px 0 0">Leader gửi được cả ngày. Leader hình ảnh theo hạn chót này. Leader ngày: 30 phút sau khi hết ca, muộn nhất bằng hạn chót này.</p></div>' +
        H3('Kiểm ảnh') + '<div class="a3c"><label class="cc5-sw"><span>Máy đọc ảnh POS, ảnh kho<small>Gemini xem đúng phiếu tổng kết, đúng ngày, lối đi kho có trống không. Ảnh két sắt, giao dịch lỗi, mail và tin nhắn khách không bao giờ gửi đi.</small></span><input type="checkbox" class="a3-sw" data-f="ai"' + (c.ai ? ' checked' : '') + (C.key ? '' : ' disabled') + '></label>' + (C.key ? '' : '<p class="qs-sm" style="margin:0">Chưa có key Gemini, nhập ở Menu, Cài đặt, Gemini AI.</p>') + '</div>' +
        BPS.map(bp => H3('Việc ' + TEN[bp] + ' · ' + c.ds[bp].length, '<button type="button" data-f="them" data-bp="' + bp + '">Thêm việc</button>') + box(c.ds[bp].map(v => '<button type="button" class="qs-g" data-f="sua" data-bp="' + bp + '" data-id="' + v.id + '"><span class="qs-t"><b>' + esc(v.t) + '</b><small>' + esc([v.nh, lichT(v.l)].join(' · ')) + '</small></span>' + (v.a ? '<span class="qs-p y">' + v.a + ' ảnh</span>' : '') + ic('chev', 'ic chev') + '</button>'))).join('');
      s.body.querySelectorAll('.qs-g .chev').forEach(x => { x.style.cssText = 'width:16px;height:16px;opacity:.4'; }); s.body.scrollTop = y;
    }
    s.body.addEventListener('change', e => { if (e.target.dataset.f === 'ai') { const t = e.target; J('/api/cca/cfg', { ai: t.checked ? 1 : 0 }).then(r => { ap(r); toast(r.cfg.ai ? 'Đã bật máy đọc ảnh' : 'Đã tắt máy đọc ảnh'); }).catch(er => { t.checked = !t.checked; toast(er.message, 'err'); }); } });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('button[data-f]'); if (!b) return; const f = b.dataset.f, bp = b.dataset.bp;
      if (f === 'ng') return Q().run(b, async () => { const N = { kho: C.cfg.nguoi.kho.slice(), tn: C.cfg.nguoi.tn.slice() }, n = b.dataset.n, L = N[b.dataset.k], i = L.indexOf(n); if (i >= 0) L.splice(i, 1); else L.push(n); ap(await J('/api/cca/cfg', { nguoi: N })); });
      if (f === 'gio') return Q().run(b, async () => { const o = {}; ['mo', 'nhac', 'han'].forEach(k => { o[k] = s.body.querySelector('#cc_' + k).value; }); ap(await J('/api/cca/cfg', o)); toast('Đã lưu giờ'); });
      if (f === 'them') return viecSheet(bp, null); if (f === 'sua') return viecSheet(bp, C.cfg.ds[bp].find(v => v.id === b.dataset.id));
    });
    /** Sửa / thêm 1 việc */
    function viecSheet(bp, v) {
      const n = v || { nh: '', t: '', a: 0, k: 1, l: '' }, L = n.l || '', W = L[0] === 'w' ? L.slice(2).split(',') : [], ds = C.cfg.ds[bp], vt = v ? ds.indexOf(v) : -1, NH = ds.map(x => x.nh).filter((x, i, a) => a.indexOf(x) === i);
      const y = sheet(v ? 'Sửa việc' : 'Thêm việc ' + TEN[bp], '<label class="a3-lb" for="cv_t">Tên việc</label><input class="a3-in" id="cv_t" maxlength="90" autocomplete="off" value="' + esc(n.t) + '"><label class="a3-lb" for="cv_nh">Nhóm</label><input class="a3-in" id="cv_nh" maxlength="40" list="cv_l" autocomplete="off" value="' + esc(n.nh) + '"><datalist id="cv_l">' + NH.map(x => '<option value="' + esc(x) + '">').join('') + '</datalist>' +
        '<label class="a3-lb" for="cv_g">Ghi chú dưới tên</label><input class="a3-in" id="cv_g" maxlength="160" autocomplete="off" value="' + esc(n.g || '') + '">' +
        '<div class="a3c" style="margin-top:14px"><label class="cc5-sw"><span>Cần ảnh</span><input type="checkbox" class="a3-sw" id="cv_ca"' + (n.a ? ' checked' : '') + '></label><div class="cc5-sw" id="cv_sa"' + (n.a ? '' : ' hidden style="display:none"') + '><span>Số ảnh ít nhất<small>POS thì mỗi máy 1 ảnh</small></span><input class="a3-in" id="cv_a" type="number" inputmode="numeric" min="1" max="8" value="' + (n.a || 1) + '" style="width:76px;text-align:center"></div><label class="cc5-sw"><span>Nhận ảnh chụp màn hình<small>Chụp trong ngày là được, dùng cho mail, tin nhắn</small></span><input type="checkbox" class="a3-sw" id="cv_mh"' + (n.mh ? ' checked' : '') + '></label><label class="cc5-sw"><span>Chưa xong thì theo sang hôm sau</span><input type="checkbox" class="a3-sw" id="cv_nt"' + (n.nt ? '' : ' checked') + '></label><label class="cc5-sw"><span>Được chọn Không có<small>Tắt thì ngày nào cũng phải Xong hoặc ghi lý do</small></span><input type="checkbox" class="a3-sw" id="cv_k"' + (n.k ? ' checked' : '') + '></label><label class="cc5-sw"><span>Xong thì báo quản lý duyệt</span><input type="checkbox" class="a3-sw" id="cv_q"' + (n.q ? ' checked' : '') + '></label></div>' +
        '<label class="a3-lb">Lịch</label><div class="a3-chips" id="cv_lk">' + [['', 'Mỗi ngày'], ['w', 'Theo thứ'], ['m', 'Mỗi tháng']].map(x => '<button type="button" class="a3-chip' + ((L[0] || '') === x[0] ? ' on' : '') + '" data-l="' + x[0] + '" style="min-height:44px">' + x[1] + '</button>').join('') + '</div><div id="cv_ld"></div>' +
        '<label class="a3-lb" for="cv_hd">Hướng dẫn (hiện khi bấm nút ?)</label><textarea class="a3-ta" id="cv_hd" maxlength="4000">' + esc(n.hd || '') + '</textarea>' +
        '<button type="button" class="a3-btn" data-y="luu" style="margin-top:14px">Lưu việc</button>' + (v ? '<div class="qs-2" style="margin-top:10px"><button type="button" class="a3-btn sec sm" data-y="len"' + (vt < 1 ? ' disabled' : '') + '>Chuyển lên</button><button type="button" class="a3-btn sec sm" data-y="xuong"' + (vt >= ds.length - 1 ? ' disabled' : '') + '>Chuyển xuống</button></div><p style="text-align:center;margin:4px 0 0"><button type="button" class="qs-lk" data-y="xoa" style="color:var(--a-red)">Bỏ việc này</button></p>' : ''));
      const q = x => y.body.querySelector(x); let lk = L[0] || '', wd = W.slice(), md = L[0] === 'm' ? L.slice(2) : '25';
      const lv = () => { q('#cv_ld').innerHTML = lk === 'w' ? '<div class="a3-chips" style="margin-top:8px">' + [1, 2, 3, 4, 5, 6, 7].map(i => '<button type="button" class="a3-chip' + (wd.indexOf('' + i) >= 0 ? ' on' : '') + '" data-w="' + i + '" style="min-height:44px;padding:0 13px">' + THU[i % 7] + '</button>').join('') + '</div>' : lk === 'm' ? '<label class="a3-lb" for="cv_m">Ngày trong tháng</label><input class="a3-in" id="cv_m" type="number" inputmode="numeric" min="1" max="31" value="' + md + '">' : ''; }; lv();
      const luu = async L2 => { ap(await J('/api/cca/cfg', { bp, ds: L2 })); y.close(); toast('Đã lưu'); };
      y.body.addEventListener('change', e => { if (e.target.id === 'cv_ca') { q('#cv_sa').hidden = !e.target.checked; q('#cv_sa').style.display = e.target.checked ? '' : 'none'; } if (e.target.id === 'cv_m') md = e.target.value; });
      y.body.addEventListener('click', e => {
        const c = e.target.closest('[data-l]'), w = e.target.closest('[data-w]'), b = e.target.closest('[data-y]');
        if (c) { lk = c.dataset.l; y.body.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x === c)); return lv(); }
        if (w) { const i = wd.indexOf(w.dataset.w); if (i >= 0) wd.splice(i, 1); else wd.push(w.dataset.w); return w.classList.toggle('on', i < 0); }
        if (!b) return; const k = b.dataset.y, cp = ds.slice();
        if (k === 'len' || k === 'xuong') return Q().run(b, () => { const j = vt + (k === 'len' ? -1 : 1); [cp[vt], cp[j]] = [cp[j], cp[vt]]; return luu(cp); });
        if (k === 'xoa') return Q().run(b, async () => { if (!(await window.ask({ t: 'Bỏ việc này khỏi danh sách?', d: n.t, ok: 'Bỏ', danger: true }))) return; await luu(cp.filter(x => x !== v)); });
        return Q().run(b, async () => {
          if (lk === 'w' && !wd.length) throw new Error('Chọn ít nhất 1 thứ trong tuần.'); if (lk === 'm') md = q('#cv_m').value;
          const o = Object.assign({}, n, { t: q('#cv_t').value, nh: q('#cv_nh').value, g: q('#cv_g').value, a: q('#cv_ca').checked ? Math.max(1, +q('#cv_a').value || 1) : 0, k: q('#cv_k').checked ? 1 : 0, q: q('#cv_q').checked ? 1 : 0, mh: q('#cv_mh').checked ? 1 : 0, nt: q('#cv_nt').checked ? 0 : 1, l: lk === 'w' ? 'w:' + wd.sort().join(',') : lk === 'm' ? 'm:' + (+md || '') : '', hd: q('#cv_hd').value });
          if (vt >= 0) cp[vt] = o; else cp.push(o); await luu(cp);
        });
      });
    }
    try { C = await J('/api/cca/cfg'); draw(); } catch (e) { err(s.body, e); }
  }

  document.addEventListener('click', e => { const b = e.target.closest('[data-cca-open]'); if (b) open(b.dataset.ccaOpen); });
  /** Vừa xử lý Jobcard xong thì bảng đang mở phía dưới tự cập nhật */
  window.CCA = { tai: () => MAIN && D && load(D.d).catch(() => {}), open, row: () => '', _t: { doAnh, dhash, gomAnh, mayAnh } };
})();
