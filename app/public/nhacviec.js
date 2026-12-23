/* Sổ nhắc việc (4.31.0): NV tự tạo việc phải nhớ với khách, app nhắc theo ca; quản lý xem tổng quát. Máy chủ app/src/nhacviec.js (/api/snv*).
   Dùng lại CSS qs- + ô ảnh, ô tiền của quyst.js (window.QST); CSS riêng bắt đầu bằng sn5-. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const nayVn = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const add = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const cach = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
  const thu = d => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00:00Z').getUTCDay()] + ' ' + dm(d);
  const ngayMs = ms => dm(new Date(ms + 7 * 3600e3).toISOString().slice(0, 10));
  /** o = các ô nhập (có * = bắt buộc) · ngay = tên ô ngày · nd = gợi ý ô nội dung · anh = cần chụp gì khi hoàn tất */
  const LOAI = {
    km: { t: 'Nợ khuyến mãi', i: 'box', c: '#DB2777', o: ['mdh*', 'nd*'], ngay: 'Ngày báo khách', nd: ['Món còn nợ khách', 'VD: Quạt Senko, nợ do hết hàng'], anh: 'Ảnh khách đã nhận khuyến mãi' },
    gia: { t: 'Bao giá', i: 'cash', c: '#16A34A', o: ['mdh*'], ngay: 'Ngày xuất', anh: 'Ảnh chụp giá đang bán hoặc ảnh hoàn tiền' },
    hen: { t: 'Khách hẹn mua', i: 'user', c: '#1F6FEB', o: ['ten*', 'sdt*', 'nd'], ngay: 'Ngày gọi lại', nd: ['Khách quan tâm món gì', 'VD: Tủ lạnh 300 lít, tầm 10 triệu'], anh: 'Ảnh tin nhắn hoặc cuộc gọi với khách' },
    hang: { t: 'Chờ hàng về', i: 'cart', c: '#EA580C', o: ['nd*', 'mdh', 'sdt', 'ten'], ngay: 'Ngày hàng về', nd: ['Món hàng khách chờ', 'VD: Máy giặt LG 10 kg màu đen'], anh: 'Ảnh đã giao hàng hoặc đã báo khách' },
    bh: { t: 'Bảo hành, đổi trả', i: 'gear', c: '#7C3AED', o: ['mdh*', 'nd*', 'sdt'], ngay: 'Ngày hẹn trả khách', nd: ['Tình trạng máy', 'VD: Nồi cơm không vào điện, gửi hãng'], anh: 'Ảnh đã trả máy cho khách' },
    khac: { t: 'Việc khác', i: 'clip', c: '#475569', o: ['nd*', 'mdh', 'sdt'], ngay: 'Ngày nhắc', nd: ['Việc cần nhớ', 'VD: Gửi hoá đơn VAT cho khách'], anh: 'Ảnh kết quả' }
  };
  const O = {
    mdh: ['Mã đơn hàng', '<div class="sn5-dan"><input class="a3-in" data-o="mdh" maxlength="60" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="01896SO…"><button type="button" data-sn="dan">Dán</button></div>'],
    ten: ['Tên khách', '<input class="a3-in" data-o="ten" maxlength="60" autocomplete="off" placeholder="VD: Chị Hoa">'],
    sdt: ['Số điện thoại', '<input class="a3-in" data-o="sdt" maxlength="15" inputmode="tel" autocomplete="off" placeholder="10 số">']
  };
  const CSS = '<style data-keep id="sn5css">' +
    '.sn5-i{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--tc);background:color-mix(in srgb,var(--tc) 14%,transparent)}.sn5-i .ic{width:20px;height:20px}html[data-theme=dark] .sn5-i{background:color-mix(in srgb,var(--tc) 38%,transparent);color:#fff}' +
    '.sn5-l{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.sn5-l button{display:grid;justify-items:center;gap:6px;padding:12px 4px 10px;min-height:88px;border-radius:16px;background:var(--a-card);box-shadow:inset 0 0 0 1px var(--a-line);color:var(--a-ink);font-size:13px;font-weight:700;line-height:1.25;text-align:center}.sn5-l button[aria-checked=true]{box-shadow:inset 0 0 0 2px var(--a-ink);font-weight:800}' +
    '.sn5-dan{position:relative}.sn5-dan .a3-in{padding-right:70px;font-weight:700;letter-spacing:.02em}.sn5-dan button{position:absolute;right:2px;top:2px;bottom:2px;min-width:60px;border-radius:12px;font-weight:800;font-size:14px;color:var(--a-ink)}' +
    '.sn5-n{margin-top:12px;padding:12px 14px;border-radius:16px;background:var(--a-bsoft);color:var(--a-ink);font-size:13.5px;line-height:1.5}.sn5-n b{display:block;font-size:15px;font-weight:800}' +
    '.sn5-3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}.sn5-3 b{display:block;font:800 34px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif}.sn5-3 span{font-size:12.5px;font-weight:600;opacity:.85}.sn5-3 .r b{color:#FF9DAE}.sn5-3 .y b{color:#F5C330}' +
    '.sn5-th{margin:12px 0 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.16);font-size:13px;font-weight:600;opacity:.9}' +
    '.sn5-d{font-size:12px;font-weight:600;color:var(--a-mut)}.sn5-ck{display:inline-block;padding:8px 0;margin:-8px 0;font-weight:800;text-decoration:underline;text-underline-offset:3px;color:var(--a-ink)}.sn5-big{font-size:19px;font-weight:800;line-height:1.35;margin:0 4px 10px;color:var(--a-ink);overflow-wrap:anywhere}.sn5-hd{display:flex;align-items:center;gap:10px;margin:0 4px 10px;font-weight:700;color:var(--a-mut);font-size:14px}.sn5-hd span:nth-child(2){flex:1}' +
    '.sn5-row .sn5-i{background:#FEF1D6;color:#B45309}html[data-theme=dark] .sn5-row .sn5-i{background:rgba(217,119,6,.3);color:#FCD34D}' +
    '</style>';
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('sn5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const fresh = () => window.B4 && B4.load && B4.load();
  const box = l => '<div class="qs-c">' + l.join('') + '</div>';
  const H3 = (t, b) => '<div class="qs-h"><h3>' + t + '</h3>' + (b || '') + '</div>';
  const icon = k => '<span class="sn5-i" style="--tc:' + LOAI[k].c + '">' + ic(LOAI[k].i) + '</span>';

  /* ---------- 1 dòng việc ---------- */
  function pill(v, nay) {
    if (v.st === 'xong') return '<span class="qs-p g">Xong</span>'; if (v.st === 'huy') return '<span class="qs-p">Đã huỷ</span>';
    const n = cach(nay, v.ngay);
    return '<span class="qs-p ' + (n < 0 ? 'r">Quá hạn ' + -n + ' ngày' : n === 0 ? 'y">Hôm nay' : n === 1 ? 'y">Ngày mai' : '">Còn ' + n + ' ngày') + '</span>';
  }
  const dau = v => v.loai === 'hen' ? v.ten : v.nd || v.mdh || v.ten || LOAI[v.loai].t;
  function vRow(v, nay, nv) {
    const s = [nv ? short(v.nv) : '', LOAI[v.loai].t, v.loai === 'hen' ? v.nd : v.loai === 'gia' ? 'xuất ' + dm(v.tu) : v.mdh ? '…\u2060' + v.mdh.slice(-6) : v.sdt].filter(Boolean).join(' · ');
    return '<button type="button" class="qs-g" data-sn="viec" data-id="' + esc(v.id) + '">' + icon(v.loai) + '<span class="qs-t"><b>' + esc(dau(v)) + '</b><small>' + esc(s) + '</small></span><span class="qs-r">' + pill(v, nay) + '<small class="sn5-d">' + (v.st === 'mo' ? thu(v.ngay) : ngayMs(v.xong)) + '</small></span></button>';
  }
  const nhomH = (l, nay, nv) => [['Quá hạn', v => v.ngay < nay], ['Hôm nay', v => v.ngay === nay], ['7 ngày tới', v => v.ngay > nay && v.ngay <= add(nay, 7)], ['Sau đó', v => v.ngay > add(nay, 7)]]
    .map(([t, f]) => { const x = l.filter(f); return x.length ? H3(t + ' · ' + x.length) + box(x.map(v => vRow(v, nay, nv))) : ''; }).join('');

  /* ================= Màn chính ================= */
  let MAIN = null, D = null, SEG = '';
  const load = async () => { D = await J('/api/snv'); };
  const reload = () => load().then(() => MAIN && MAIN.draw()).catch(e => toast(e.message, 'err'));
  async function open(id) {
    css();
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { await reload(); if (id) viecSheet(id, reload); return; }
    SEG = '';
    const s = A().sheet({ title: 'Sổ nhắc việc', html: '<div class="sk" style="height:150px"></div>', onClose: () => { if (MAIN === s) MAIN = null; fresh(); } });
    MAIN = s; s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = mainHtml(); s.body.scrollTop = y; };
    s.body.addEventListener('click', click); s.body.addEventListener('input', tim);
    if (id) viecSheet(id, reload);
    try { await load(); s.draw(); } catch (e) { err(s.body, e); }
  }
  function mainHtml() {
    const d = D, ql = d.ql, seg = ql ? SEG || 'ca' : 'toi';
    return (ql && d.me ? '<div class="a3-seg"><button type="button" class="' + (seg === 'ca' ? 'on' : '') + '" data-sn="seg" data-s="ca">Cả siêu thị</button><button type="button" class="' + (seg === 'toi' ? 'on' : '') + '" data-sn="seg" data-s="toi">Của tôi</button></div>' : '') + (seg === 'ca' ? caHtml(d) : toiHtml(d));
  }
  function toiHtml(d) {
    return '<button type="button" class="a3-btn" data-sn="tao">' + ic('plus') + 'Tạo nhắc việc</button>' +
      (d.mo.length ? nhomH(d.mo, d.nay) : '<div class="a3-empty">' + ic('clock') + 'Chưa có việc nào cần nhớ.<br>Còn nợ khách món gì, hẹn khách ngày nào thì tạo ở đây, app nhắc đúng ngày.</div>') +
      (d.cu.length ? H3('Đã xong gần đây') + box(d.cu.map(v => vRow(v, d.nay))) : '');
  }
  /** Quản lý: chỉ số tổng, theo người, theo loại; bấm vào mới ra từng việc */
  function caHtml(d) {
    const L = d.ca, tre = l => l.filter(v => v.ngay < d.nay).length, hn = l => l.filter(v => v.ngay === d.nay).length, x = st => d.thang.filter(r => r.st === st).reduce((a, r) => a + r.n, 0);
    const ds = [...new Set(L.map(v => v.nv).concat(d.thang.map(r => r.nv)))].map(n => { const l = L.filter(v => v.nv === n); return { n, mo: l.length, tre: tre(l), hn: hn(l), xong: d.thang.filter(r => r.nv === n && r.st === 'xong').reduce((a, r) => a + r.n, 0) }; }).sort((a, b) => b.tre - a.tre || b.hn - a.hn || b.mo - a.mo || a.n.localeCompare(b.n, 'vi'));
    const dong = (o, attr, dauH) => '<button type="button" class="qs-g" ' + attr + '>' + dauH + '<span class="qs-t"><b>' + esc(o.t) + '</b><small>' + (o.mo ? o.mo + ' đang mở' : 'Không còn việc mở') + (o.hn ? ' · ' + o.hn + ' hôm nay' : '') + (o.xong ? ' · ' + o.xong + ' xong tháng này' : '') + '</small></span>' + (o.tre ? '<span class="qs-p r">' + o.tre + ' quá hạn</span>' : '') + '</button>';
    return '<div class="qs-k"><div class="sn5-3"><div><b>' + L.length + '</b><span>Đang mở</span></div><div class="' + (hn(L) ? 'y' : '') + '"><b>' + hn(L) + '</b><span>Tới hạn hôm nay</span></div><div class="' + (tre(L) ? 'r' : '') + '"><b>' + tre(L) + '</b><span>Quá hạn</span></div></div>' +
      '<p class="sn5-th">Tháng này: ' + x('xong') + ' việc xong' + (x('huy') ? ', ' + x('huy') + ' huỷ' : '') + '</p></div>' +
      '<input class="a3-in" type="search" id="snQ" autocomplete="off" placeholder="Tìm mã đơn, SĐT, tên khách" aria-label="Tìm việc"><div id="snR"></div><div id="snT">' +
      (ds.length ? H3('Theo nhân viên') + box(ds.map(o => dong(Object.assign(o, { t: o.n }), 'data-sn="loc" data-nv="' + esc(o.n) + '"', ''))) +
        H3('Theo loại') + box(Object.keys(LOAI).map(k => { const l = L.filter(v => v.loai === k); return { k, t: LOAI[k].t, mo: l.length, hn: hn(l), tre: tre(l), xong: d.thang.filter(r => r.loai === k && r.st === 'xong').reduce((a, r) => a + r.n, 0) }; }).filter(o => o.mo || o.xong).map(o => dong(o, 'data-sn="loc" data-loai="' + o.k + '"', icon(o.k))))
        : '<div class="a3-empty">' + ic('clock') + 'Nhân viên chưa tạo việc nào.</div>') + '</div>';
  }
  let TT = 0;
  function tim(e) {
    if (e.target.id !== 'snQ') return; const q = e.target.value.trim(), t = ++TT, R = MAIN.body.querySelector('#snR'), T = MAIN.body.querySelector('#snT');
    if (q.length < 3) { R.innerHTML = ''; T.hidden = false; return; }
    setTimeout(async () => {
      if (t !== TT) return;
      try { const r = await J('/api/snv/tim?q=' + encodeURIComponent(q)); if (t !== TT) return; T.hidden = true; R.innerHTML = r.ds.length ? H3('Tìm thấy ' + r.ds.length) + box(r.ds.map(v => vRow(v, D.nay, true))) : '<div class="a3-empty">Không thấy việc nào khớp.</div>'; } catch (x) { toast(x.message, 'err'); }
    }, 350);
  }
  function click(e) {
    const b = e.target.closest('[data-sn]'); if (!b) return; const a = b.dataset.sn;
    if (a === 'viec') return viecSheet(b.dataset.id, reload);
    if (a === 'tao') return taoSheet(reload);
    if (a === 'seg') { SEG = b.dataset.s; MAIN.body.scrollTop = 0; return MAIN.draw(); }
    if (a === 'loc') return locSheet(b.dataset.nv, b.dataset.loai);
  }
  function locSheet(nv, loai) {
    const s = sheet(nv || LOAI[loai].t, ''), draw = () => { const l = D.ca.filter(v => nv ? v.nv === nv : v.loai === loai); s.body.innerHTML = l.length ? nhomH(l, D.nay, !nv) : '<div class="a3-empty">Không còn việc nào đang mở.</div>'; };
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-sn=viec]'); if (b) viecSheet(b.dataset.id, () => reload().then(draw)); });
    draw();
  }

  /* ================= Tạo việc ================= */
  const moc = (loai, d) => { const n = nayVn(); return (loai === 'gia' ? [add(d, 3), add(d, 6), add(d, 7)] : [add(d, -1), d]).filter((m, i, l) => m > n || m === l[l.length - 1]); };
  function taoSheet(after) {
    const nay = nayVn(), V = { loai: '' }, s = sheet('Tạo nhắc việc', '<div class="sn5-l" role="radiogroup" aria-label="Loại việc">' + Object.keys(LOAI).map(k => '<button type="button" role="radio" aria-checked="false" data-loai="' + k + '">' + icon(k) + LOAI[k].t + '</button>').join('') + '</div><div id="snF"></div>', { full: true });
    const q = x => s.body.querySelector(x), F = q('#snF');
    const giu = () => F.querySelectorAll('[data-o]').forEach(i => V[i.dataset.o] = i.value);
    const ngayH = () => {
      const d = V.loai === 'gia' ? V.tu : V.ngay, el = q('#snN'); if (!d) { el.hidden = true; return; }
      const het = V.loai === 'gia' ? add(d, 7) : d, qua = het < nay; el.hidden = false;
      el.innerHTML = qua ? '<b>' + (V.loai === 'gia' ? 'Bao giá đã hết ngày ' + thu(het) : 'Ngày này đã qua') + '</b>Chọn lại ngày.' : (V.loai === 'gia' ? '<b>Hạn bao giá: ' + thu(het) + '</b>' : '') + 'App nhắc: ' + moc(V.loai, d).map(m => m === nay ? 'hôm nay' : thu(m)).join(', ') + '. Trúng ngày bạn nghỉ thì nhắc vào ngày làm trước đó.';
    };
    const draw = () => {
      const L = LOAI[V.loai], gia = V.loai === 'gia';
      F.innerHTML = L.o.map(x => { const k = x.replace('*', ''), bb = x !== k, lb = k === 'nd' ? L.nd[0] : O[k][0]; return '<label class="a3-lb">' + lb + (bb || V.loai === 'hang' && k !== 'ten' ? '' : ' (không bắt buộc)') + '</label>' + (k === 'nd' ? '<input class="a3-in" data-o="nd" maxlength="200" autocomplete="off" placeholder="' + esc(L.nd[1]) + '">' : O[k][1]); }).join('') +
        (V.loai === 'hang' ? '<p class="qs-sm" style="margin:8px 4px 0">Nhập mã đơn hoặc số điện thoại, có một trong hai là được.</p>' : '') +
        '<label class="a3-lb">' + L.ngay + '</label><input class="a3-in" type="date" data-o="' + (gia ? 'tu' : 'ngay') + '" min="' + (gia ? add(nay, -7) : nay) + '">' +
        (gia ? '' : '<div class="a3-chips" style="margin-top:8px">' + [[1, 'Ngày mai'], [3, '3 ngày nữa'], [7, '7 ngày nữa']].map(x => '<button type="button" class="a3-chip" data-ng="' + x[0] + '" style="min-height:44px">' + x[1] + '</button>').join('') + '</div>') +
        '<div class="sn5-n" id="snN" hidden></div><label class="a3-lb">Ghi chú (không bắt buộc)</label><textarea class="a3-ta" data-o="ghi" maxlength="500" style="min-height:80px"></textarea><button type="button" class="a3-btn" data-x style="margin-top:16px">Lưu nhắc việc</button>';
      if (gia && !V.tu) V.tu = nay;
      F.querySelectorAll('[data-o]').forEach(i => { if (V[i.dataset.o]) i.value = V[i.dataset.o]; });
      ngayH();
    };
    F.addEventListener('input', e => { if (!e.target.dataset.o) return; V[e.target.dataset.o] = e.target.value; if (e.target.type === 'date') ngayH(); });
    s.body.addEventListener('click', async e => {
      const l = e.target.closest('[data-loai]');
      if (l) { giu(); V.loai = l.dataset.loai; s.body.querySelectorAll('[data-loai]').forEach(x => x.setAttribute('aria-checked', x === l)); return draw(); }
      const n = e.target.closest('[data-ng]'); if (n) { V.ngay = add(nay, +n.dataset.ng); q('[data-o=ngay]').value = V.ngay; return ngayH(); }
      if (e.target.closest('[data-sn=dan]')) {
        try { const t = (await navigator.clipboard.readText()).toUpperCase().replace(/\s+/g, ''), m = /\d{5}SO\d{11}(?!\d)/.exec(t); if (!m) return toast('Chưa thấy mã đơn trong nội dung vừa copy', 'err'); q('[data-o=mdh]').value = V.mdh = m[0]; } catch (x) { toast('Chạm giữ vào ô rồi chọn Dán'); }
        return;
      }
      const b = e.target.closest('[data-x]'); if (!b) return;
      Q().run(b, async () => { giu(); const r = await J('/api/snv/tao', V); s.close(); if (window.UXFX) UXFX.ok('Đã lưu, app sẽ nhắc bạn'); else toast('Đã lưu, hạn ' + dm(r.ngay)); fresh(); if (after) after(); });
    });
  }

  /* ================= 1 việc ================= */
  function viecSheet(id, after) {
    let g = null, doi = false;
    const s = sheet('Nhắc việc', '<div class="sk" style="height:200px"></div>', { onClose: () => { if (!doi) return; fresh(); if (after) after(); } });
    const draw = v => {
      g = v; const L = LOAI[v.loai], kv = (k, x) => x ? '<div class="qs-kv"><span>' + k + '</span><b>' + x + '</b></div>' : '', co = a => v.can.indexOf(a) >= 0;
      s.title(L.t);
      s.body.innerHTML = '<div class="sn5-hd">' + icon(v.loai) + '<span>' + esc(v.nv) + '</span>' + pill(v, v.nay) + '</div><p class="sn5-big">' + esc(dau(v)) + '</p><div class="a3c">' +
        kv('Mã đơn', v.mdh ? '<button type="button" class="sn5-ck" data-a="copy">' + esc(v.mdh) + '</button>' : '') + kv('Khách', v.loai === 'hen' ? '' : esc(v.ten)) + kv('Điện thoại', v.sdt ? '<a class="sn5-ck" href="tel:' + esc(v.sdt) + '">' + esc(v.sdt) + '</a>' : '') +
        kv('Nội dung', v.loai === 'hen' ? esc(v.nd) : '') + kv('Ngày xuất', v.tu ? thu(v.tu) : '') + kv(v.loai === 'gia' ? 'Hạn bao giá' : L.ngay, thu(v.ngay)) + kv('App nhắc', v.moc.map(m => m === v.nay ? 'hôm nay' : thu(m)).join(', ')) +
        kv('Kết quả', v.kq === 'giam' ? 'Giá giảm, đã hoàn ' + String(v.tien).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ' : v.kq === 'khong' ? 'Giá không giảm' : '') + kv('Ghi chú', esc(v.ghi)) + '</div>' +
        (v.anh.length ? H3('Ảnh hoàn tất') + Q().anhHtml(v.anh) : '') +
        (co('xong') ? '<button type="button" class="a3-btn" data-a="xong" style="margin:4px 0 12px">' + ic('cam') + 'Hoàn tất, gửi ảnh</button>' : '') +
        (v.can.length ? '<div class="a3-chips">' + [['chuyen', 'Chuyển người khác'], ['ghi', 'Sửa ghi chú'], ['huy', 'Huỷ việc']].filter(x => co(x[0])).map(x => '<button type="button" class="a3-chip" data-a="' + x[0] + '" style="min-height:44px' + (x[0] === 'huy' ? ';color:var(--a-red)' : '') + '">' + x[1] + '</button>').join('') + '</div>' : '') +
        H3('Lịch sử') + '<ul class="qs-ls">' + v.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>';
      if (v.anh.length) Q().anhLoad(s.body, v.id, '/api/snv/anh');
    };
    const act = async (a, o) => { const r = await J('/api/snv/act', Object.assign({ id: g.id, a }, o)); doi = true; if (r.roi) { toast('Đã chuyển việc'); return setTimeout(() => s.close(), 200); } draw(r); if (a === 'xong' && window.UXFX) UXFX.ok('Đã xong'); else toast({ xong: 'Đã xong', chuyen: 'Đã chuyển việc', ghi: 'Đã lưu ghi chú', huy: 'Đã huỷ việc' }[a]); };
    s.body.addEventListener('click', e => {
      const x = e.target.closest('[data-xem]'); if (x) return anhXem(g, +x.dataset.xem);
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'copy') return navigator.clipboard.writeText(g.mdh).then(() => toast('Đã copy mã đơn'), () => toast('Chạm giữ mã đơn để copy'));
      if (a === 'xong') return xongSheet(g, o => act(a, o)); if (a === 'chuyen') return chuyenSheet(g, o => act(a, o)); chuSheet(g, a, o => act(a, o));
    });
    J('/api/snv/viec?id=' + encodeURIComponent(id)).then(draw).catch(e => err(s.body, e));
  }
  function anhXem(v, i) {
    const s = sheet('Ảnh', v.anh.map(id => '<button type="button" style="display:block;width:100%;margin-bottom:12px"><img data-anh="' + esc(id) + '" alt="Ảnh hoàn tất" style="width:100%;border-radius:14px;display:block"></button>').join(''), { full: true });
    Q().anhLoad(s.body, v.id, '/api/snv/anh'); setTimeout(() => { const el = s.body.children[i]; if (el && i) el.scrollIntoView(); }, 600);
  }
  /** Hoàn tất: loại nào cũng phải có ảnh; bao giá chọn thêm kết quả */
  function xongSheet(v, fn) {
    const gia = v.loai === 'gia', con = cach(v.nay, v.ngay); let kq = '';
    const s = sheet('Hoàn tất', (gia ? (con > 0 ? '<div class="sn5-n" style="margin:0 0 12px">Còn ' + con + ' ngày mới hết bao giá, giá vẫn có thể giảm. Hoàn tất rồi thì app không nhắc nữa.</div>' : '') +
      '<label class="a3-lb" style="margin-top:0">Kết quả</label><div class="a3-chips"><button type="button" class="a3-chip" data-kq="khong" style="min-height:44px">Giá không giảm</button><button type="button" class="a3-chip" data-kq="giam" style="min-height:44px">Giá giảm, đã hoàn tiền</button></div><div id="snK" hidden><label class="a3-lb">Số tiền đã hoàn khách</label>' + Q().moneyIn('snM') + '</div>' : '') +
      '<label class="a3-lb">' + LOAI[v.loai].anh + ' (bắt buộc)</label><div id="snA"></div><label class="a3-lb">Ghi thêm (không bắt buộc)</label><input class="a3-in" id="snG" maxlength="300" autocomplete="off"><button type="button" class="a3-btn" data-x style="margin-top:16px">' + ic('check') + 'Hoàn tất</button>');
    const q = x => s.body.querySelector(x), an = Q().anhBox(q('#snA'), 6, '/api/snv/up');
    s.body.addEventListener('click', e => {
      const k = e.target.closest('[data-kq]'); if (k) { kq = k.dataset.kq; s.body.querySelectorAll('[data-kq]').forEach(x => x.classList.toggle('on', x === k)); q('#snK').hidden = kq !== 'giam'; return; }
      const b = e.target.closest('[data-x]'); if (!b) return;
      Q().run(b, async () => {
        const o = { ghi: q('#snG').value };
        if (gia) { if (!kq) throw new Error('Chọn kết quả: giá không giảm hay đã hoàn tiền.'); o.kq = kq; if (kq === 'giam') { o.tien = Q().num(q('#snM').value); if (!o.tien) throw new Error('Nhập số tiền đã hoàn cho khách.'); } }
        if (!an.n()) throw new Error('Gửi ít nhất 1 ảnh mới hoàn tất được.');
        o.anh = await an.ids(); await fn(o); s.close();
      });
    });
  }
  function chuyenSheet(v, fn) {
    const s = sheet('Chuyển cho ai?', '<div class="sk" style="height:200px"></div>');
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) Q().run(b, async () => { if (!(await window.ask({ t: 'Chuyển việc cho ' + b.dataset.n + '?', d: dau(v), ok: 'Chuyển' }))) return; await fn({ den: b.dataset.n }); s.close(); }); });
    J('/api/snv/nv').then(l => { s.body.innerHTML = '<p class="qs-sm">Người nhận được báo ngay và app nhắc họ thay bạn.</p>' + box(l.filter(x => x.n !== v.nv).map(x => '<button type="button" class="qs-g" data-n="' + esc(x.n) + '"><span class="qs-t"><b>' + esc(x.n) + '</b></span>' + (x.off ? '<span class="qs-p">Hôm nay nghỉ</span>' : '') + '</button>')); }).catch(e => err(s.body, e));
  }
  function chuSheet(v, a, fn) {
    const huy = a === 'huy', s = sheet(huy ? 'Huỷ việc' : 'Ghi chú', (huy ? '<p class="qs-sm">Dùng khi nhập nhầm hoặc khách không cần nữa. Việc đã làm xong thì bấm Hoàn tất và gửi ảnh.</p><label class="a3-lb">Lý do huỷ</label>' : '') + '<textarea class="a3-ta" id="snY" maxlength="' + (huy ? 200 : 500) + '" aria-label="' + (huy ? 'Lý do huỷ' : 'Ghi chú') + '">' + (huy ? '' : esc(v.ghi)) + '</textarea><button type="button" class="a3-btn' + (huy ? ' red' : '') + '" data-x style="margin-top:16px">' + (huy ? 'Huỷ việc này' : 'Lưu') + '</button>');
    s.body.querySelector('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { const t = s.body.querySelector('#snY').value.trim(); if (huy && t.length < 3) throw new Error('Ghi lý do huỷ.'); await fn(huy ? { ly: t } : { ghi: t }); s.close(); });
  }

  /* ---------- trang Hôm nay của NV: chỉ hiện khi có việc tới hạn / quá hạn ---------- */
  function row(x) {
    const m = x && x.me, n = m ? m.hn + m.tre : 0; if (!n) return ''; css(); const g = x.g;
    return '<button type="button" class="qs-row sn5-row" data-sn-open="' + (n === 1 ? esc(g.id) : '1') + '"><span class="sn5-i">' + ic('clock') + '</span><span class="qs-t"><b>' + (n === 1 ? esc(LOAI[g.loai].t) : n + ' việc cần làm hôm nay') + '</b><small>' + esc(n === 1 ? g.noi : [m.tre ? m.tre + ' quá hạn' : '', m.hn ? m.hn + ' tới hạn hôm nay' : ''].filter(Boolean).join(' · ')) + '</small></span>' + (m.tre ? '<span class="qs-p r">Quá hạn</span>' : '<span class="qs-p y">Hôm nay</span>') + ic('chev', 'ic chev') + '</button>';
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-sn-open]'); if (b) open(b.dataset.snOpen === '1' ? '' : b.dataset.snOpen); });
  window.SNV = { open, row };
})();
