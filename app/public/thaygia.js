/* Thay giá (4.114.0): việc chung cả siêu thị. Quản lý mở đợt, chọn bạn bận, app chia theo số mã trưng bày hoặc theo khu · Nhân viên tick từng mã, chụp ảnh báo xong từng khu.
   Máy chủ app/src/thaygia.js (/api/tg*). Dùng chung kiểu kk- của kk.js; lớp riêng bắt đầu bằng tg6-. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const vn = ms => new Date(ms + 252e5).toISOString(), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), luc = ms => vn(ms).slice(11, 16) + ' ' + dm(vn(ms)), chuan = s => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim();
  const TC = ['Đủ mọi sản phẩm trong line và sản phẩm đầu line', 'Đủ popup, bảng chào hàng, cả giấy nền và giấy in', 'Đã dò lại, giá đúng'];
  const D = { d: null, skew: 0 }, now = () => Date.now() + D.skew, tenK = id => ((D.d.khu || []).find(k => k.id === id) || {}).ten || id, ngan = id => tenK(id).replace(/:.*$/, '');
  const fresh = () => window.B4 && B4.load && B4.load(), thumb = (id, w) => 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (w || 300);
  const CSS = '<style data-keep id="tg6css">' +
    '.tg6-ld{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 12px}.tg6-ld button{min-height:58px;padding:8px 6px;border-radius:14px;background:var(--a-card);color:var(--a-ink);box-shadow:inset 0 0 0 1.5px var(--a-line);font-weight:800;font-size:14.5px;line-height:1.25}.tg6-ld button small{display:block;font-weight:600;font-size:12px;color:var(--a-mut);margin-top:2px}.tg6-ld .on{background:#0B1B3F;color:#fff;box-shadow:none}.tg6-ld .on small{color:#F5C330}html[data-theme=dark] .tg6-ld .on{background:#F5C330;color:#111}html[data-theme=dark] .tg6-ld .on small{color:#3A2C00}' +
    '.tg6-an{display:flex;gap:8px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}.tg6-an a,.tg6-an span{flex:none;width:96px;height:96px;border-radius:14px;overflow:hidden;background:var(--a-line);position:relative;display:block}.tg6-an img{width:100%;height:100%;object-fit:cover;display:block}.tg6-an button{position:absolute;right:0;top:0;width:44px;height:44px;display:grid;place-items:start end;padding:5px}.tg6-an button i{width:24px;height:24px;border-radius:12px;background:rgba(0,0,0,.65);color:#fff;font:800 15px/24px sans-serif;text-align:center}' +
    '.tg6-se{width:100%;min-height:46px;border:1px solid var(--a-line);border-radius:12px;background:var(--a-card);color:var(--a-ink);font:inherit;font-size:16px;font-weight:700;padding:0 10px}.tg6-co{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tg6-co label{min-width:0;font-size:12.5px;font-weight:700;color:var(--a-mut)}.tg6-co select{margin-top:4px}' +
    '.tg6-mo{opacity:.55}.tg6-g{flex:1;min-width:0}' +
    '</style>';
  const css = () => { if (window.KK && KK.css) KK.css(); if (!document.getElementById('tg6css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const load = async () => { const d = await J('/api/tg'); D.skew = d.now - Date.now(); return D.d = d; };
  async function run(btn, fn) { if (btn && btn.dataset.ban) return false; if (btn) { btn.dataset.ban = 1; btn.disabled = true; } try { await fn(); return true; } catch (e) { toast(e.message, 'err'); return false; } finally { if (btn) { delete btn.dataset.ban; btn.disabled = false; } } }
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };

  /* ---------- số liệu ---------- */
  const lam = c => c.xong || c.tick;   // mã đã thay (chưa cần báo xong)
  /** "24 mã" · "cả khu" · "24 mã, 2 khu" */
  const so = L => { const m = L.filter(c => !c.ca).length, k = L.length - m; return [m ? m + ' mã' : '', k ? (m ? k + ' khu khác' : k > 1 ? k + ' khu' : 'cả khu') : ''].filter(Boolean).join(', ') || 'không có phần'; };
  const theo = (L, f) => { const o = []; L.forEach(c => { const g = o.find(x => x.k === c[f]) || (o.push({ k: c[f], L: [] }), o[o.length - 1]); g.L.push(c); }); return o; };
  function hero(k, L, nhan) {
    const x = L.filter(lam).length, t = L.length, het = t && L.every(c => c.xong), tre = now() > k.han;
    return '<div class="kk-k"><small>Thay giá ' + dm(k.ngay) + ' · xong trước ' + luc(k.han) + '</small><div class="kk-r"><span class="kk-cd ' + (het ? 'g' : k.mo && tre ? 'r' : '') + '">' + (het ? 'Đã xong' : !k.mo ? 'Chưa giao' : tre ? 'Quá hạn' : Math.floor(x / t * 100) + '%') + '</span><div class="kk-n">' + x + '<i>/' + t + '</i><small>' + nhan + '</small></div></div><div class="kk-b"><i class="' + (het ? 'g' : '') + '" style="width:' + (t ? x / t * 100 : 0) + '%"></i></div>' + (k.ghi ? '<div class="kk-gi">' + esc(k.ghi) + '</div>' : '') + '</div>';
  }
  const anhHtml = f => '<div class="tg6-an">' + f.map(id => '<a href="' + thumb(id, 1600) + '" target="_blank" rel="noopener"><img src="' + thumb(id) + '" alt="Ảnh đã thay giá" loading="lazy"></a>').join('') + '</div>';

  /* ================= Nhân viên ================= */
  function cuaHtml() {
    const d = D.d, K = d.dot.map(k => [k, k.sp.filter(c => c.nv === d.me)]).filter(x => x[1].length && x[0].mo);
    if (!K.length) return '<div class="a3-empty">' + ic('clip') + 'Hiện chưa có phần thay giá nào của bạn.</div>';
    return K.map(([k, L]) => hero(k, L, L.some(c => !c.ca) ? 'mã đã thay' : 'khu đã xong') + (L.some(c => !c.xong) ? '<button type="button" class="a3-btn sec" data-tg="pop" style="margin-bottom:4px">' + ic('print') + 'In popup giá</button>' : '') + theo(L, 'khu').sort((a, b) => a.L.every(c => c.xong) - b.L.every(c => c.xong)).map(g => {
      const con = g.L.filter(c => !c.xong), ma = con.filter(c => !c.ca), sot = ma.filter(c => !c.tick).length, id = ' data-d="' + k.id + '" data-k="' + g.k + '"', an = k.anh.filter(a => a.khu === g.k && a.nv === d.me).pop();
      if (!con.length) return '<div class="kk-h"><h3>' + esc(ngan(g.k)) + '</h3><span class="kk-p g">Xong ' + (an ? luc(an.at) : '') + '</span></div>' + (an ? anhHtml(an.files) : '');
      return '<div class="kk-h"><h3>' + esc(ngan(g.k)) + '</h3><span class="kk-p">' + (ma.length ? (ma.length - sot) + '/' + ma.length + ' mã' : 'Cả khu') + '</span></div>' + (ma.length ? '<div class="kk-c">' + ma.map(c => '<button type="button" class="kk-g' + (c.tick ? ' kk-on' : '') + '" data-tg="tick"' + id + ' data-ma="' + esc(c.ma) + '" aria-pressed="' + !!c.tick + '"><span class="kk-ck">' + ic('check') + '</span><span class="kk-t"><b>' + esc(c.ten) + '</b><small>' + esc(c.ma) + '</small></span></button>').join('') + '</div>' : '') +
        '<button type="button" class="a3-btn" data-tg="bao"' + id + (sot ? ' disabled' : '') + '>' + (sot ? 'Còn ' + sot + ' mã chưa thay' : ic('cam') + 'Chụp ảnh, báo xong') + '</button>';
    }).join('')).join('');
  }
  function cuaSheet(after) {
    css(); const s = A().sheet({ title: 'Thay giá', html: '<div class="sk" style="height:160px"></div>', onClose: () => { clearInterval(tm); fresh(); if (typeof after === 'function') after(); } });
    const draw = () => { const y = s.body.scrollTop; s.body.innerHTML = cuaHtml(); s.body.scrollTop = y; }, get = () => load().then(draw); let cho = 0;
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-tg]'); if (!b) return; const a = b.dataset.tg; if (a === 'pop') return A().mod('POP5');
      const k = D.d.dot.find(x => x.id === b.dataset.d); if (!k) return;
      if (a === 'tick') { const c = k.sp.find(x => x.ma === b.dataset.ma), cu = c.tick; c.tick = cu ? 0 : now(); draw(); cho++; try { await J('/api/tg/tick', { dot: k.id, ma: [c.ma], on: !cu }); } catch (er) { c.tick = cu; draw(); toast(er.message, 'err'); } finally { cho--; } return; }
      if (a === 'bao') return baoSheet(k, b.dataset.k, get);
    });
    get().catch(e => err(s.body, e)); const tm = setInterval(() => { if (!document.hidden && !cho) load().then(() => { if (!cho) draw(); }).catch(() => {}); }, 60000); return s;
  }
  function baoSheet(k, khu, after) {
    const s = A().sheet({ title: 'Báo xong ' + ngan(khu), full: false }), tick = new Set(), F = []; let up = 0;
    const draw = () => { s.body.innerHTML = '<p class="kk-sm">Tick đủ 3 ý, chụp ít nhất 1 ảnh khu đã thay giá.' + (now() > k.han ? ' <b style="color:var(--a-red)">Đã quá hạn.</b>' : '') + '</p>' + TC.map((t, i) => '<button type="button" class="kk-cm' + (tick.has(i) ? ' kk-on' : '') + '" data-i="' + i + '" aria-pressed="' + tick.has(i) + '" style="margin:0 0 8px"><span class="kk-ck">' + ic('check') + '</span><span>' + t + '</span></button>').join('') +
      (F.length ? '<div class="tg6-an" style="margin-top:8px">' + F.map((f, i) => '<span><img src="' + f.src + '" alt="Ảnh ' + (i + 1) + '"><button type="button" data-xoa="' + i + '" aria-label="Bỏ ảnh ' + (i + 1) + '"><i>×</i></button></span>').join('') + '</div>' : '') +
      '<div class="kk-2" style="margin:8px 0 0"><button type="button" class="a3-btn sec" data-anh="1"' + (up || F.length >= 10 ? ' disabled' : '') + '>' + ic('cam') + (up ? 'Đang tải…' : F.length ? 'Thêm ảnh' : 'Chụp ảnh') + '</button><button type="button" class="a3-btn" data-gui="1"' + (tick.size === TC.length && F.length && !up ? '' : ' disabled') + '>Báo xong</button></div>'; };
    draw();
    s.body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.i) { const i = +b.dataset.i; tick.has(i) ? tick.delete(i) : tick.add(i); return draw(); }
      if (b.dataset.xoa) { F.splice(+b.dataset.xoa, 1); return draw(); }
      if (b.dataset.anh) {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.hidden = true; document.body.appendChild(inp);
        inp.onchange = async () => { const L = [...inp.files].slice(0, 10 - F.length); inp.remove(); if (!L.length) return; up = 1; draw(); for (const f of L) try { const src = await window.compress(f, 0, 0, window.DAU5 ? await DAU5.tem(f, D.d.me + ' · Thay giá · ' + ngan(khu)) : null); F.push({ src, id: await window.api('uploadImage', D.d.me, 'tg', src) }); } catch (er) { toast(er.message, 'err'); } up = 0; draw(); };
        return inp.click();
      }
      if (b.dataset.gui) return run(b, async () => { const r = await J('/api/tg/xong', { dot: k.id, khu, tc: tick.size, files: F.map(f => f.id) }), m = r.con ? 'Đã báo xong ' + ngan(khu) : 'Bạn đã xong hết phần thay giá'; s.close(); if (window.UXFX) UXFX.ok(m); else toast(m); await after(); fresh(); });
    });
  }

  /* ================= Quản lý ================= */
  const MUC = [[1, 'Làm đủ', 'Phần bằng nhau'], [0.5, 'Bận một phần', 'Nhận nửa phần'], [0, 'Off thay giá', 'Không nhận']];
  function tonHtml(k) {
    const T = D.d.ton, la = T ? (T.dem[''] || 0) : 0;
    return '<div class="kk-c"><div class="kk-g"><span class="kk-t"><b>' + (T ? 'Hàng trưng bày: ' + T.n + ' mã' : 'Chưa có file tồn') + '</b><small>' + (T ? 'Nạp ' + luc(T.at) + ' · ' + esc(T.by) : 'Đang chia theo khu, mỗi khu tính như nhau. Nạp file thì chia theo số mã.') + '</small></span><button type="button" class="kk-lk" data-tg="nap">' + (T ? 'Nạp lại' : 'Nạp file') + '</button></div>' +
      (T ? '<button type="button" class="kk-g" data-tg="map"><span class="kk-t"><b' + (la ? ' style="color:var(--a-red)"' : '') + '>' + (la ? la + ' mã chưa rõ khu, chưa được chia' : 'Nhóm hàng thuộc khu nào') + '</b><small>' + (la ? 'Bấm vào chọn khu cho từng nhóm hàng' : T.nhom.length + ' nhóm hàng, bấm để xem hoặc sửa') + '</small></span>' + ic('chev') + '</button>' : '') + '</div>';
  }
  const nang = L => L.reduce((a, c) => a + c.kl, 0);   // khối lượng: mã tính 1, cả khu tính 20
  const phanCua = (k, n) => k.sp.filter(c => c.nv === n);
  function nguoiHtml(k) {
    const T = Object.keys(k.lich), co = T.filter(n => k.ng[n] || phanCua(k, n).length), ko = T.filter(n => co.indexOf(n) < 0);
    const dong = (n, mo) => { const L = phanCua(k, n), l = k.lich[n], het = L.length && L.every(c => c.xong), w = k.ng[n];
      return '<button type="button" class="kk-g' + (mo ? ' tg6-mo' : '') + '" data-tg="ng" data-n="' + esc(n) + '"><span class="kk-t"><b>' + esc(n) + '</b><small>' + (mo ? ('Off thay giá' + (l.c === 'OFF' ? ' · lịch OFF' : l.c === 'ST' ? ' · làm siêu thị khác' : '')) : (l.c ? '<b style="display:inline;color:var(--a-red);font-size:12.5px">' + (l.c === 'OFF' ? 'Lịch OFF' : 'Làm ST khác') + '</b> · ' : l.ca ? l.ca[0].toUpperCase() + l.ca.slice(1) + ' · ' : '') + esc(theo(L, 'khu').map(g => ngan(g.k)).join(', ') || 'Chưa có phần')) + '</small></span>' +
        (w === 0.5 ? '<span class="kk-p y">Nửa phần</span>' : '') + (mo ? '<span class="kk-p">Thêm vào</span>' : het ? '<span class="kk-p g">Xong</span>' : '<span class="kk-v" style="flex:0 0 auto">' + (k.mo ? nang(L.filter(lam)) + '/' : '') + nang(L) + '</span>') + '</button>'; };
    return '<div class="kk-h"><h3>Bạn làm · ' + co.length + '</h3></div><p class="kk-sm">Tất cả các bạn đều có phần. Bạn nào off thay giá hoặc bận thì chạm tên để chọn, phần của bạn đó tự chia sang các bạn còn lại.</p><div class="kk-c">' + co.map(n => dong(n)).join('') + '</div>' + (ko.length ? '<div class="kk-h"><h3>Không nhận phần · ' + ko.length + '</h3></div><div class="kk-c">' + ko.map(n => dong(n, 1)).join('') + '</div>' : '');
  }
  const khuHtml = k => '<div class="kk-h"><h3>Theo khu</h3></div><div class="kk-c">' + theo(k.sp, 'khu').sort((a, b) => D.d.khu.findIndex(x => x.id === a.k) - D.d.khu.findIndex(x => x.id === b.k)).map(g => { const x = g.L.filter(lam).length, het = g.L.every(c => c.xong), an = k.anh.filter(a => a.khu === g.k).reduce((a, y) => a + y.files.length, 0);
    return '<button type="button" class="kk-g" data-tg="khu" data-k="' + g.k + '"><span class="kk-t"><b>' + esc(ngan(g.k)) + '</b><small>' + esc([...new Set(g.L.map(c => c.nv || 'Chưa có người'))].join(', ')) + (an ? ' · ' + an + ' ảnh' : '') + '</small></span>' + (het ? '<span class="kk-p g">Xong</span>' : '<span class="kk-v" style="flex:0 0 auto">' + (g.L[0].ca ? 'Cả khu' : k.mo ? x + '/' + g.L.length : g.L.length + ' mã') + '</span>') + '</button>'; }).join('') + '</div>';
  function qlHtml() {
    const d = D.d, k = d.dot[0], cu = d.cu.length ? '<div class="kk-h"><h3>Đợt trước</h3></div><div class="kk-c">' + d.cu.map(x => '<button type="button" class="kk-g" data-tg="cu" data-d="' + x.id + '"><span class="kk-t"><b>' + dm(x.ngay) + '/' + x.ngay.slice(0, 4) + '</b></span>' + (x.x < x.t ? '<span class="kk-p r">Còn ' + (x.t - x.x) + ' phần</span>' : x.tre ? '<span class="kk-p y">Có phần trễ</span>' : '<span class="kk-p g">Đúng hạn</span>') + '</button>').join('') + '</div>' : '';
    if (!k) return '<div class="a3-empty">' + ic('clip') + 'Chưa có đợt thay giá nào. Cuối tháng app tự soạn sẵn, giữa tháng thì mở tay.</div><button type="button" class="a3-btn" data-tg="tao" style="margin-bottom:12px">' + ic('plus') + 'Mở đợt thay giá</button>' + tonHtml() + cu;
    const n = Object.keys(k.lich).filter(x => phanCua(k, x).length).length, con = Object.keys(k.lich).filter(x => phanCua(k, x).some(c => !c.xong)).length;
    return hero(k, k.sp, k.sp.some(c => !c.ca) ? 'mã và khu' : 'khu') + tonHtml(k) + (d.me && phanCua(k, d.me).length ? '<button type="button" class="a3-btn" data-tg="cua" style="margin-bottom:12px">Phần của bạn</button>' : '') +
      '<div class="kk-2">' + (k.mo && con ? '<button type="button" class="a3-btn sec" data-tg="nhac">' + ic('bellR') + 'Nhắc ' + con + ' bạn</button><button type="button" class="a3-btn sec" data-tg="lai">Chia lại</button>' : '') + '<button type="button" class="a3-btn sec" data-tg="sua">' + ic('gear') + 'Sửa đợt</button></div>' + nguoiHtml(k) + khuHtml(k) + cu +
      (k.mo ? con ? '' : '<button type="button" class="a3-btn" data-tg="dong">' + ic('check') + 'Đóng đợt</button>' : '<div class="kk-bar"><button type="button" class="a3-btn" data-tg="giao">' + ic('send') + 'Giao việc cho ' + n + ' bạn</button></div>');
  }
  function qlSheet() {
    css(); const s = A().sheet({ title: 'Thay giá', html: '<div class="sk" style="height:160px"></div>', onClose: () => { clearInterval(tm); fresh(); } });
    const draw = () => { const y = s.body.scrollTop; s.body.innerHTML = qlHtml(); s.body.scrollTop = y; }, get = () => load().then(draw);
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-tg]'); if (!b) return; const a = b.dataset.tg, k = D.d.dot[0];
      if (a === 'tao') return suaSheet(null, get); if (a === 'nap') return napSheet(get); if (a === 'map') return mapSheet(get);
      if (a === 'cu') return run(b, async () => { const c = await J('/api/tg/dot?id=' + encodeURIComponent(b.dataset.d)), x = A().sheet({ title: 'Thay giá ' + dm(c.ngay), html: hero(c, c.sp, 'phần') + khuHtml(c) }); x.body.addEventListener('click', ev => { const y = ev.target.closest('[data-tg=khu]'); if (y) khuSheet(c, y.dataset.k); }); });
      if (!k) return;
      if (a === 'cua') return cuaSheet(() => get().catch(() => {})); if (a === 'ng') return nguoiSheet(k, b.dataset.n, get); if (a === 'khu') return khuSheet(k, b.dataset.k, get); if (a === 'sua') return suaSheet(k, get);
      if (a === 'nhac') return run(b, async () => { const r = await J('/api/tg/nhac', { dot: k.id }); toast('Đã nhắc ' + r.n + ' bạn, tin tới trong 5 phút'); });
      if (a === 'lai') { if (await window.ask({ icon: '🔄', t: 'Chia lại phần chưa làm?', d: 'Mã đã tick và khu đã xong giữ nguyên. Bạn nào có phần mới thì app báo.', ok: 'Chia lại' })) run(b, async () => { const r = await J('/api/tg/lai', { dot: k.id }); await get(); toast('Đã chia lại ' + r.n + ' phần'); }); return; }
      if (a === 'dong') return run(b, async () => { await J('/api/tg/dot', { dot: k.id, dong: 1 }); await get(); toast('Đã đóng đợt'); });
      if (a === 'giao') { const la = D.d.ton && D.d.ton.dem[''], C = Object.keys(k.lich).filter(n => phanCua(k, n).length); if (await window.ask({ icon: '🏷', t: 'Giao thay giá ' + dm(k.ngay) + ' cho ' + C.length + ' bạn?', d: 'Xong trước ' + luc(k.han) + '.' + (la ? ' Còn ' + la + ' mã chưa rõ khu, chưa chia cho ai.' : '') + ' Mỗi bạn nhận 1 tin trong 5 phút.', ok: 'Giao việc' })) run(b, async () => { const r = await J('/api/tg/giao', { dot: k.id }); await get(); toast('Đã giao cho ' + r.n + ' bạn'); }); }
    });
    get().catch(e => err(s.body, e)); const tm = setInterval(() => { if (!document.hidden) load().then(draw).catch(() => {}); }, 60000); return s;
  }
  /** 1 bạn: mức tham gia, từng khu, chuyển cho bạn khác */
  function nguoiSheet(k, n, after) {
    const s = A().sheet({ title: n, full: false }), draw = () => {
      const L = phanCua(k, n), w = k.ng[n] || 0, G = theo(L, 'khu');
      s.body.innerHTML = '<div class="tg6-ld">' + MUC.map(m => '<button type="button" data-w="' + m[0] + '" class="' + (w === m[0] ? 'on' : '') + '" aria-pressed="' + (w === m[0]) + '">' + m[1] + '<small>' + m[2] + '</small></button>').join('') + '</div>' + (G.length ? '<div class="kk-h"><h3>Phần đang giữ · ' + esc(so(L)) + '</h3></div><div class="kk-c">' + G.map(g => { const con = g.L.filter(c => !c.xong);
        return '<div class="kk-g"><span class="kk-t"><b>' + esc(ngan(g.k)) + '</b><small>' + esc(so(g.L)) + (k.mo && !g.L[0].ca ? ', đã thay ' + g.L.filter(lam).length : '') + '</small></span>' + (con.length ? '<select class="kk-sel" data-k="' + g.k + '" aria-label="Chuyển ' + esc(ngan(g.k)) + ' cho"><option value="">Chuyển cho</option>' + Object.keys(k.lich).filter(x => x !== n).map(x => '<option value="' + esc(x) + '">' + esc(x + (k.lich[x].c ? ' · ' + k.lich[x].c : '')) + '</option>').join('') + '</select>' : '<span class="kk-p g">Xong</span>') + '</div>'; }).join('') + '</div>' : '') + (k.mo && L.some(c => !c.xong) ? '<button type="button" class="a3-btn sec" data-nh="1">' + ic('bellR') + 'Nhắc ' + esc(n) + '</button>' : ''); };
    const lai = async () => { await after(); k = D.d.dot.find(x => x.id === k.id) || k; draw(); }; draw();
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.nh) return run(b, async () => { await J('/api/tg/nhac', { dot: k.id, nv: n }); toast('Đã nhắc ' + n + ', tin tới trong 5 phút'); });
      if (b.dataset.w == null) return; const w = +b.dataset.w; if (w === (k.ng[n] || 0)) return;
      if (k.mo && !w && !(await window.ask({ icon: '🙋', t: n + ' off thay giá?', d: 'Phần chưa xong của ' + n + ' chia sang các bạn còn lại, app báo từng bạn.', ok: 'Chia lại' }))) return;
      run(b, async () => { const r = await J('/api/tg/ng', { dot: k.id, n, w }); await lai(); toast(r.lai ? 'Đã đổi. Bấm Chia lại hoặc chuyển tay để giao thêm phần cho ' + n : w ? 'Đã đổi, chia lại xong' : 'Đã chia phần của ' + n + ' cho bạn khác'); });
    });
    s.body.addEventListener('change', e => { const t = e.target; if (!t.dataset.k || !t.value) return; run(t, async () => { const r = await J('/api/tg/doi', { dot: k.id, khu: t.dataset.k, tu: n, den: t.value }); toast('Đã chuyển ' + r.n + ' phần cho ' + t.value); await lai(); }); });
  }
  /** 1 khu: ai làm, ảnh, mã nào chưa thay. after trống = chỉ xem (đợt cũ) */
  function khuSheet(k, khu, after) {
    const s = A().sheet({ title: ngan(khu) }), draw = () => { const G = theo(k.sp.filter(c => c.khu === khu), 'nv');
      s.body.innerHTML = G.map(g => { const A1 = k.anh.filter(a => a.khu === khu && a.nv === g.k), an = A1[A1.length - 1], het = g.L.every(c => c.xong), ma = g.L.filter(c => !c.ca);
        return '<div class="kk-h"><h3>' + esc(g.k || 'Chưa có người') + '</h3><span class="kk-p ' + (het ? 'g' : '') + '">' + (het ? 'Xong ' + luc(Math.max(...g.L.map(c => c.xong))) : ma.length ? ma.filter(lam).length + '/' + ma.length + ' mã' : 'Chưa xong') + '</span></div>' + (an ? anhHtml(an.files) : '') + (het && after ? '<button type="button" class="a3-btn sec" data-mo="' + esc(g.k) + '" style="margin-bottom:12px">Ảnh chưa đạt, làm lại</button>' : '') +
          (ma.length ? '<div class="kk-c">' + ma.map(c => '<div class="kk-g' + (lam(c) ? ' kk-ok' : '') + '"><span class="kk-ck">' + ic('check') + '</span><span class="kk-t"><b>' + esc(c.ten) + '</b><small>' + esc(c.ma) + '</small></span></div>').join('') + '</div>' : ''); }).join(''); }; draw();
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-mo]'); if (!b) return; const x = A().sheet({ title: 'Làm lại ' + ngan(khu), full: false, html: '<div class="a3c"><label class="a3-lb" for="tgLy" style="margin-top:0">Chưa đạt chỗ nào?</label><input class="a3-in" id="tgLy" maxlength="200" placeholder="VD: thiếu giấy nền ở đầu line"><button type="button" class="a3-btn" data-gui="1" style="margin-top:12px">Báo ' + esc(b.dataset.mo) + ' làm lại</button></div>' });
      x.body.addEventListener('click', ev => { const g = ev.target.closest('[data-gui]'); if (g) run(g, async () => { await J('/api/tg/mo', { dot: k.id, khu, nv: b.dataset.mo, ly: x.body.querySelector('#tgLy').value }); x.close(); await after(); k = D.d.dot.find(y => y.id === k.id) || k; draw(); toast('Đã báo ' + b.dataset.mo); }); }); });
  }
  /** Mở đợt mới (k trống) hoặc sửa đợt */
  function suaSheet(k, after) {
    const nay = vn(now()).slice(0, 10), sel = new Set(D.d.khu.map(x => x.id)), v = { ngay: k ? k.ngay : nay, hn: k ? vn(k.han).slice(0, 10) : '', gio: k ? vn(k.han).slice(11, 16) : '23:00', ghi: k ? k.ghi : '' }, s = A().sheet({ title: k ? 'Sửa đợt ' + dm(k.ngay) : 'Mở đợt thay giá', full: !k });
    const draw = () => { const y = s.body.scrollTop; s.body.innerHTML = '<div class="a3c"><div class="kk-2" style="margin:0"><label><span class="a3-lb" style="margin-top:0">' + (k ? 'Hạn xong' : 'Ngày thay giá') + '</span><input class="a3-in" type="date" data-f="' + (k ? 'hn' : 'ngay') + '" value="' + (k ? v.hn : v.ngay) + '"></label><label><span class="a3-lb" style="margin-top:0">Xong trước</span><input class="a3-in" type="time" data-f="gio" value="' + v.gio + '"></label></div><label class="a3-lb" for="tgG">Ghi chú (ai cũng thấy)</label><input class="a3-in" id="tgG" data-f="ghi" maxlength="300" value="' + esc(v.ghi) + '">' + (k ? '<button type="button" class="a3-btn" data-x="luu" style="margin-top:12px">Lưu</button>' : '') + '</div>' +
      (k ? '<button type="button" class="a3-btn sec" data-x="dong" style="margin-bottom:8px">Đóng đợt</button><button type="button" class="a3-btn red" data-x="xoa">Xoá đợt</button>' : '<div class="kk-h"><h3>Khu cần thay · ' + sel.size + '</h3><button type="button" data-x="het">' + (sel.size ? 'Bỏ chọn hết' : 'Chọn hết') + '</button></div><div class="kk-c">' + D.d.khu.map(x => '<button type="button" class="kk-g' + (sel.has(x.id) ? ' kk-on' : '') + '" data-k="' + x.id + '" aria-pressed="' + sel.has(x.id) + '"><span class="kk-ck">' + ic('check') + '</span><span class="kk-t"><b>' + esc(x.ten) + '</b></span></button>').join('') + '</div><div class="kk-bar"><button type="button" class="a3-btn" data-x="tao"' + (sel.size ? '' : ' disabled') + '>Chia thử ' + sel.size + ' khu</button></div>'); s.body.scrollTop = y; }; draw();
    s.body.addEventListener('input', e => { if (e.target.dataset.f) v[e.target.dataset.f] = e.target.value; });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { sel.has(b.dataset.k) ? sel.delete(b.dataset.k) : sel.add(b.dataset.k); return draw(); } const x = b.dataset.x;
      if (x === 'het') { if (sel.size) sel.clear(); else D.d.khu.forEach(y => sel.add(y.id)); return draw(); }
      if (x === 'tao') return run(b, async () => { await J('/api/tg/tao', { ngay: v.ngay, gio: v.gio, ghi: v.ghi, khu: [...sel] }); s.close(); await after(); toast('Đã chia thử, xem lại rồi bấm Giao việc'); });
      if (x === 'luu') return run(b, async () => { await J('/api/tg/dot', { dot: k.id, ngay: v.hn, gio: v.gio, ghi: v.ghi }); s.close(); await after(); toast('Đã lưu'); });
      if (x === 'dong' || x === 'xoa') { if (!(await window.ask(x === 'dong' ? { icon: '📦', t: 'Đóng đợt ' + dm(k.ngay) + '?', d: k.sp.some(c => !c.xong) ? 'Còn phần chưa xong. Đóng rồi nhân viên không báo được nữa.' : 'Đợt chuyển sang Đợt trước.', ok: 'Đóng đợt' } : { icon: '🗑', t: 'Xoá hẳn đợt ' + dm(k.ngay) + '?', d: 'Mất phần chia và ảnh đã báo, không lấy lại được.', ok: 'Xoá đợt', danger: true }))) return; run(b, async () => { await J('/api/tg/dot', x === 'dong' ? { dot: k.id, dong: 1 } : { dot: k.id, xoa: 1 }); s.close(); await after(); toast(x === 'dong' ? 'Đã đóng đợt' : 'Đã xoá đợt'); }); }
    });
  }

  /* ---------- nạp file tồn ---------- */
  const COT = [['ma', 'Mã sản phẩm', [/^mã (sản phẩm|hàng|sp)\b/, /^(mã|sku|product ?id|productid|model)$/, /^mã(?! (nhóm|ngành|kho|siêu thị|st))/, /model/]], ['ten', 'Tên sản phẩm', [/^tên (sản phẩm|hàng|sp)/, /sản phẩm(?!.*mã)|product ?name|diễn giải/, /^tên(?! (nhóm|ngành|kho|siêu thị))/]], ['nhom', 'Nhóm hàng', [/(tên )?nhóm hàng/, /nhóm/, /ngành hàng|ngành/]], ['sl', 'Số lượng', [/(số lượng|tồn|sl).*trưng bày/, /số lượng|^sl|^tồn/, /tồn/]], ['tt', 'Trạng thái', [/trạng thái|tình trạng/, /loại (hàng|tồn)|hình thức/]]];
  /** Bảng thô → dòng tiêu đề + cột đoán được */
  function doan(R) {
    let best = null;
    R.slice(0, 25).forEach((r, i) => { const h = Array.from(r, x => chuan(x).toLowerCase()), c = {}, dung = new Set(); COT.forEach(([k, , re]) => { for (const x of re) { const j = h.findIndex((t, q) => t && t.length < 60 && !dung.has(q) && x.test(t)); if (j >= 0) { c[k] = j; dung.add(j); break; } } }); const d = Object.keys(c).length; if ('ten' in c && (!best || d > best.d)) best = { i, c, d, h: Array.from(r, chuan) }; });
    return best;
  }
  const soV = v => typeof v === 'number' ? v : +String(v == null ? '' : v).replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.') || 0;
  function loc(R, h, tt) {
    const co = new Map(), c = h.c, st = h.h.findIndex(t => /^mã siêu thị$/i.test(t)); let bo = 0;
    R.slice(h.i + 1).forEach(r => { const g = k => c[k] == null ? '' : chuan(r[c[k]]), ten = g('ten'), ma = g('ma') || ten; if (!ten || /^tổng/i.test(ten)) return; if (st >= 0 && chuan(r[st]) !== '1896') { bo++; return; } if (c.sl != null && soV(r[c.sl]) <= 0 || c.tt != null && tt && !tt.has(g('tt'))) { bo++; return; } const o = co.get(ma); if (o) o[3] += soV(r[c.sl]); else co.set(ma, [ma, ten, g('nhom'), c.sl == null ? 1 : soV(r[c.sl])]); });
    return { sp: [...co.values()], bo };
  }
  async function docBang(f) {
    if (!window.POP5 || !POP5._t.docXlsx) throw new Error('App vừa cập nhật, tắt mở lại app rồi nạp.');
    const buf = await f.arrayBuffer(), dau = new Uint8Array(buf.slice(0, 4)); if (dau[0] === 0x50 && dau[1] === 0x4b) return POP5._t.docXlsx(buf);
    if (dau[0] === 0xd0 && dau[1] === 0xcf) throw new Error('File Excel kiểu cũ (.xls). Mở bằng Excel, lưu thành .xlsx rồi nạp lại.');
    const s = new TextDecoder(dau[0] === 0xff && dau[1] === 0xfe ? 'utf-16le' : 'utf-8').decode(buf).replace(/^\ufeff/, '');
    if (/<table/i.test(s)) return [...new DOMParser().parseFromString(s, 'text/html').querySelectorAll('table')].map(t => [...t.rows].map(r => [...r.cells].map(c => c.textContent)));   // ERP hay xuất .xls thật ra là HTML
    const L = s.split(/\r?\n/), k = L[0].includes('\t') ? '\t' : (L[0].match(/;/g) || []).length > (L[0].match(/,/g) || []).length ? ';' : ',';
    return [L.map(l => { const a = []; let x = '', q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (c === '"') { if (q && l[i + 1] === '"') { x += c; i++; } else q = !q; } else if (c === k && !q) { a.push(x); x = ''; } else x += c; } a.push(x); return a; })];
  }
  function napSheet(after) {
    const s = A().sheet({ title: 'Nạp file tồn trưng bày' }); let R = null, h = null, tt = null, ten = '', loi = '';
    const dsTt = () => { if (h.c.tt == null) return []; const m = new Map(); R.slice(h.i + 1).forEach(r => { const v = chuan(r[h.c.tt]); if (chuan(r[h.c.ten])) m.set(v, (m.get(v) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 20); };
    const chonTt = () => { const L = dsTt(), tb = L.filter(x => /trưng bày|trung bay|display/i.test(x[0]) && !/bỏ mẫu/i.test(x[0])) ; tt = new Set((tb.length ? tb : L).map(x => x[0])); };
    const draw = () => {
      const y = s.body.scrollTop, nut = '<button type="button" class="a3-btn ' + (R ? 'sec' : '') + '" data-x="chon">' + ic('plus') + (R ? 'Chọn file khác' : 'Chọn file Excel hoặc CSV') + '</button>';
      if (!R) { s.body.innerHTML = '<p class="kk-sm">File tồn xuất từ ERP. Cần có tên sản phẩm, nên có thêm mã, nhóm hàng, số lượng, trạng thái. Mỗi mã tính 1 giá phải thay, không tính theo số lượng.</p>' + (loi ? '<p class="kk-sm" style="color:var(--a-red);font-weight:700">' + esc(loi) + '</p>' : '') + nut; return; }
      const X = loc(R, h, tt), T = dsTt(), chua = X.sp.filter(x => !x[2]).length;
      s.body.innerHTML = '<div class="kk-k"><small>' + esc(ten) + '</small><div class="kk-r"><span class="kk-cd">' + X.sp.length + '</span><div class="kk-n"><small>mã sẽ nạp' + (X.bo ? ', bỏ ' + X.bo + ' dòng' : '') + '</small></div></div></div><div class="kk-h"><h3>Cột trong file</h3></div><div class="a3c tg6-co">' + COT.map(([k, t]) => '<label>' + t + '<select class="tg6-se" data-c="' + k + '"><option value="">Không có</option>' + h.h.map((n, i) => n ? '<option value="' + i + '"' + (h.c[k] === i ? ' selected' : '') + '>' + esc(n.slice(0, 40)) + '</option>' : '').join('') + '</select></label>').join('') + '</div>' +
        (T.length ? '<div class="kk-h"><h3>Lấy trạng thái nào</h3></div><div class="a3-chips" style="margin-bottom:12px">' + T.map(x => '<button type="button" class="a3-chip' + (tt.has(x[0]) ? ' on' : '') + '" data-t="' + esc(x[0]) + '" aria-pressed="' + tt.has(x[0]) + '">' + esc(x[0] || '(trống)') + ' · ' + x[1] + '</button>').join('') + '</div>' : '') + (chua && h.c.nhom == null ? '<p class="kk-sm">File không có cột nhóm hàng, app xếp khu theo tên sản phẩm.</p>' : '') +
        '<div class="kk-h"><h3>Xem thử</h3></div><div class="kk-c">' + X.sp.slice(0, 5).map(x => '<div class="kk-g"><span class="kk-t"><b>' + esc(x[1]) + '</b><small>' + esc([x[0], x[2]].filter(Boolean).join(' · ')) + '</small></span></div>').join('') + '</div>' + nut + '<div class="kk-bar"><button type="button" class="a3-btn" data-x="nap"' + (X.sp.length ? '' : ' disabled') + '>Nạp ' + X.sp.length + ' mã, chia lại</button></div>'; s.body.scrollTop = y;
    }; draw();
    s.body.addEventListener('change', e => { const k = e.target.dataset.c; if (!k) return; if (e.target.value === '') delete h.c[k]; else h.c[k] = +e.target.value; if (h.c.ten == null) { h.c.ten = 0; toast('Phải có cột tên sản phẩm', 'err'); } if (k === 'tt') chonTt(); draw(); });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.t != null) { const t = b.dataset.t; tt.has(t) ? tt.delete(t) : tt.add(t); return draw(); }
      if (b.dataset.x === 'nap') return run(b, async () => { const X = loc(R, h, tt), r = await J('/api/tg/ton', { sp: X.sp, f: ten }); s.close(); await after(); toast('Đã nạp ' + r.n + ' mã' + (r.dot ? ', đã chia lại' : '')); });
      if (b.dataset.x === 'chon') { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xls,.csv,.txt,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv'; i.hidden = true; document.body.appendChild(i);
        i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return; try { let B = null; for (const r of await docBang(f)) { const x = doan(r); if (x && (!B || r.length > B[0].length)) B = [r, x]; } if (!B) throw new Error('Không thấy cột tên sản phẩm trong file. Gửi file này cho em xem.'); R = B[0]; h = B[1]; ten = f.name; loi = ''; chonTt(); } catch (er) { R = null; loi = er.message; } draw(); }; i.click(); }
    });
  }
  /** Nhóm hàng → khu */
  function mapSheet(after) {
    const s = A().sheet({ title: 'Nhóm hàng thuộc khu nào' }), doi = {}, T = D.d.ton;
    s.body.innerHTML = '<p class="kk-sm">Nhóm màu đỏ app chưa biết xếp vào đâu. Chọn 1 lần, tháng sau app nhớ.</p><div class="kk-c">' + T.nhom.map((g, i) => { const K = Object.keys(g.k), k = g.k[''] ? '' : K.length === 1 ? K[0] : '*'; return '<div class="kk-g"><span class="kk-t"><b' + (k ? '' : ' style="color:var(--a-red)"') + '>' + esc(g.t) + '</b><small>' + g.n + ' mã</small></span>' + (g.t[0] === '(' ? '<span class="kk-p">Theo tên hàng</span>' : '<select class="kk-sel' + (k ? '' : ' kk-no') + '" data-g="' + i + '" aria-label="Khu của ' + esc(g.t) + '">' + (k === '*' ? '<option value="*" selected>Nhiều khu</option>' : k ? '' : '<option value="*" selected>Chọn khu</option>') + D.d.khu.filter(x => !x.ca).map(x => '<option value="' + x.id + '"' + (x.id === k ? ' selected' : '') + '>' + esc(x.ten) + '</option>').join('') + '<option value="-"' + (k === '-' ? ' selected' : '') + '>Không thay giá</option></select>') + '</div>'; }).join('') + '</div><div class="kk-bar"><button type="button" class="a3-btn" data-luu="1" disabled>Lưu, chia lại</button></div>';
    s.body.addEventListener('change', e => { const t = e.target; if (!t.dataset.g) return; const n = T.nhom[+t.dataset.g].t; if (t.value === '*') delete doi[n]; else doi[n] = t.value; t.classList.toggle('kk-no', t.value === '*'); s.body.querySelector('[data-luu]').disabled = !Object.keys(doi).length; });
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-luu]'); if (b) run(b, async () => { await J('/api/tg/map', { map: doi }); s.close(); await after(); toast('Đã lưu, chia lại xong'); }); });
  }

  /* ---------- trang Hôm nay (quản lý) ---------- */
  function row(l) {
    css(); return (l || []).map(k => { const het = k.x === k.t, tre = now() > k.han; return '<button type="button" class="kk-row" data-tg-open="1"><span class="w">' + ic('bill') + '</span><span class="kk-t"><b>Thay giá ' + dm(k.ngay) + '</b><small>' + (!k.mo ? 'App đã chia sẵn, xem lại rồi giao việc' : het ? 'Cả siêu thị đã xong' : 'Còn ' + k.cn + ' bạn chưa xong, hạn ' + luc(k.han)) + '</small></span><span class="kk-p ' + (het ? 'g' : !k.mo ? 'y' : tre ? 'r' : '') + '">' + (!k.mo ? 'Chưa giao' : het ? 'Xong' : tre ? 'Quá hạn' : Math.floor(k.x / k.t * 100) + '%') + '</span>' + ic('chev', 'ic chev') + '</button>'; }).join('');
  }
  const open = () => (window.ME || {}).level >= 2 ? qlSheet() : cuaSheet();
  document.addEventListener('click', e => { if (e.target.closest('[data-tg-open]')) open(); });
  window.TGI = { open, row, _t: { doan, loc, docBang } };
})();
