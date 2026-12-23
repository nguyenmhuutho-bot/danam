/* Quỹ ST (4.30.0): số dư, khoản chi, tạm ứng, NV nhận thưởng nộp quỹ, sổ quỹ, báo cáo + chốt tháng. Máy chủ app/src/quyst.js (/api/qst*).
   Lớp CSS đều bắt đầu bằng qs- (không trùng .st, .top của index.html). Khác "Kiểm quỹ" (tiền NV giữ, #quy). */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const vn = ms => new Date(ms + 7 * 3600e3).toISOString();
  const dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
  const dot = v => String(Math.abs(Math.round(+v || 0))).replace(/\B(?=(\d{3})+$)/g, '.');
  const tien = v => (v < 0 ? '−' : '') + dot(v) + 'đ';
  const num = s => +String(s || '').replace(/\D/g, '') || 0;
  const kyT = k => k ? 'T' + (+k.slice(5)) + '/' + k.slice(0, 4) : '';
  const addKy = (k, n) => { const x = +k.slice(0, 4) * 12 + +k.slice(5) - 1 + n; return Math.floor(x / 12) + '-' + String(x % 12 + 1).padStart(2, '0'); };
  const truoc = han => vn(han + 1000).slice(0, 10);   // "nộp trước ngày"
  const D = { d: null, m: '', seg: 'viec' };
  const CSS = '<style data-keep id="qscss">' +
    '.qs-k{border-radius:22px;padding:16px;margin-bottom:12px;color:#fff;background:linear-gradient(140deg,#0B1B3F,#163172);box-shadow:0 14px 28px -18px rgba(11,27,63,.6)}html[data-theme=dark] .qs-k{background:linear-gradient(140deg,#121722,#1B2233);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}' +
    '.qs-k small{display:block;font-size:13px;font-weight:600;opacity:.85}.qs-k .qs-du{display:block;font:800 40px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#F5C330;margin:4px 0 12px}.qs-k .qs-du.am{color:#FF9DAE}.qs-k .qs-tc{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.16)}.qs-k .qs-tc b{display:block;font:800 21px/1.15 "Big Shoulders","Be Vietnam Pro",sans-serif;margin-top:2px}' +
    '.qs-2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.qs-2 .a3-btn{padding:0 8px;font-size:14px;line-height:1.2}.qs-2 label{display:block;min-width:0}.qs-2 .a3-in{min-width:0;-webkit-appearance:none;appearance:none}.qs-2 .a3-lb{margin-top:0}' +
    '.qs-h{display:flex;align-items:center;gap:8px;margin:16px 4px 8px;min-height:24px}.qs-h h3{flex:1;margin:0;font:800 13px/1.2 "Be Vietnam Pro",sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--a-mut)}.qs-h button,.qs-lk{min-height:44px;margin:-10px 0;padding:0 8px;font-weight:800;font-size:14px;color:var(--a-ink);text-decoration:underline;text-underline-offset:3px}' +
    '.qs-c{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);overflow:hidden;margin-bottom:12px;color:var(--a-ink)}' +
    '.qs-g{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;padding:9px 14px;text-align:left;color:var(--a-ink)}.qs-g+.qs-g,.qs-sub+.qs-g,.qs-g+.qs-sub{border-top:1px solid var(--a-line)}button.qs-g:active{background:var(--a-bsoft)}' +
    '.qs-t{flex:1;min-width:0}.qs-t b{display:block;font-size:15px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}.qs-t small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px;line-height:1.35}' +
    '.qs-r{flex:none;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:4px}.qs-v{font:800 18px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;white-space:nowrap}.qs-v.g{color:var(--a-green)}.qs-v.r{color:var(--a-red)}' +
    '.qs-p{flex:none;padding:4px 9px;border-radius:10px;font-size:12px;font-weight:800;background:var(--a-bsoft);color:var(--a-ink);white-space:nowrap}.qs-p.g{background:var(--a-gsoft);color:var(--a-green)}.qs-p.r{background:var(--a-rsoft);color:var(--a-red)}.qs-p.y{background:#FEF3C7;color:#92400E}html[data-theme=dark] .qs-p.y{background:rgba(245,183,10,.22);color:#FCD34D}' +
    '.qs-sub{padding:9px 14px 7px;font-size:12.5px;font-weight:800;color:var(--a-mut);background:var(--a-bg)}' +
    '.qs-big{text-align:center;padding:6px 0 14px}.qs-big b{display:block;font:800 40px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-ink)}.qs-big span{margin-top:8px;display:inline-block}' +
    '.qs-kv{display:flex;gap:12px;padding:9px 0;font-size:14.5px;line-height:1.4}.qs-kv+.qs-kv{border-top:1px solid var(--a-line)}.qs-kv span{flex:0 0 96px;color:var(--a-mut);font-weight:600}.qs-kv b{flex:1;min-width:0;text-align:right;font-weight:700;overflow-wrap:anywhere}' +
    '.qs-ph{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px}.qs-ph button{position:relative;aspect-ratio:1;border-radius:14px;overflow:hidden;background:var(--a-line);display:grid;place-items:center;color:var(--a-mut)}.qs-ph img{width:100%;height:100%;object-fit:cover;display:block}.qs-ph .qs-add{background:var(--a-bsoft);color:var(--a-ink);box-shadow:inset 0 0 0 1.5px var(--a-line);font-size:12.5px;font-weight:700;align-content:center;gap:4px;justify-items:center}.qs-ph .qs-up img{opacity:.45}.qs-ph .qs-er{box-shadow:inset 0 0 0 3px var(--a-red)}.qs-ph em{position:absolute;inset:auto 0 0 0;padding:3px 2px;font-style:normal;font-size:12px;font-weight:700;background:rgba(11,27,63,.78);color:#fff;text-align:center}' +
    '.qs-mn{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}.qs-mn b{font-size:16px;font-weight:800;color:var(--a-ink)}.qs-mn button{width:44px;height:44px;border-radius:50%;background:var(--a-card);display:grid;place-items:center;color:var(--a-ink)}.qs-mn button:disabled{opacity:.3}.qs-mn .ic{width:20px;height:20px}.qs-mn button:first-child .ic{transform:rotate(180deg)}' +
    '.qs-b{height:7px;border-radius:5px;background:var(--a-line);overflow:hidden;margin-top:6px}.qs-b i{display:block;height:100%;border-radius:5px;background:var(--a-blue)}.qs-b i.g{background:var(--a-green)}' +
    '.qs-sm{font-size:13px;color:var(--a-mut);line-height:1.5;margin:0 4px 12px}.qs-ls{margin:0;padding:0;list-style:none;font-size:13px;line-height:1.5;color:var(--a-mut)}.qs-ls li+li{margin-top:6px}' +
    '.qs-al{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:12px 14px;margin-bottom:12px;border-radius:18px;background:#FEF3C7;color:#78350F;font-size:14px;font-weight:700;line-height:1.4}.qs-al .ic{width:22px;height:22px}.qs-al span{flex:1}html[data-theme=dark] .qs-al{background:rgba(245,183,10,.18);color:#FCD34D}' +
    '.qs-th{padding:12px 14px}.qs-th+.qs-th{border-top:1px solid var(--a-line)}.qs-th .qs-t1{display:flex;align-items:center;gap:8px;margin-bottom:8px}.qs-th .qs-t1 b{flex:1;font-size:15.5px}.qs-th .qs-t1 button{width:44px;height:44px;margin:-8px -10px -8px 0;display:grid;place-items:center;color:var(--a-mut)}.qs-th .qs-t1 button .ic{width:18px;height:18px}.qs-th small{display:block;font-size:13px;color:var(--a-mut);margin-top:6px;line-height:1.4}.qs-th small b{color:var(--a-ink)}' +
    '.qs-plus{flex:none;width:36px;height:36px;border-radius:50%;background:var(--a-bsoft);color:var(--a-ink);display:grid;place-items:center}.qs-plus .ic{width:18px;height:18px}.qs-ok .qs-plus{background:var(--a-green);color:#fff}' +
    '.qs-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);padding:12px 14px;margin:0 0 14px;color:var(--a-ink)}.qs-row .w{flex:0 0 38px;height:38px;border-radius:12px;display:grid;place-items:center;background:#DCFCE7;color:#16A34A}html[data-theme=dark] .qs-row .w{background:rgba(22,163,74,.25);color:#86EFAC}.qs-row .w .ic{width:20px;height:20px}.qs-row .chev{width:16px;height:16px;opacity:.4}' +
    '.qs-host{position:fixed;left:-9999px;top:0;z-index:-1}.qs-sh{-webkit-text-size-adjust:100%;text-size-adjust:100%;width:520px;box-sizing:border-box;padding:18px;background:#F2F4F8;color:#0B1B3F;font-family:"Be Vietnam Pro",sans-serif;--a-card:#fff;--a-ink:#0B1B3F;--a-mut:#4E586E;--a-line:#E3E6EC;--a-bg:#F2F4F8;--a-green:#15803D;--a-red:#C81E3C;--a-blue:#0B1B3F;--a-sh:none}.qs-sh .qs-sh1{background:#0B1B3F;color:#fff;border-radius:18px;padding:16px 18px;margin-bottom:12px}.qs-sh1 b{display:block;font-size:20px;font-weight:800}.qs-sh1 small{font-size:13px;color:#F5C330;font-weight:700}.qs-sh .qs-c{margin-bottom:10px}.qs-sh .qs-g{min-height:44px}' +
    '</style>';
  const css = () => { if (!document.getElementById('qscss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const fresh = () => window.B4 && B4.load && B4.load();
  async function run(btn, fn) {
    if (btn && btn.dataset.qsbusy) return false;
    if (btn) { btn.dataset.qsbusy = 1; btn.disabled = true; }
    try { await fn(); return true; } catch (e) { toast(e.message, 'err'); return false; } finally { if (btn) { delete btn.dataset.qsbusy; btn.disabled = false; } }
  }
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };

  /* ---------- ô nhập tiền, ảnh, hình thức ---------- */
  const moneyIn = (id, v, ph) => '<input class="a3-in" id="' + id + '" data-tien inputmode="numeric" autocomplete="off" placeholder="' + (ph || '0đ') + '" value="' + (v ? dot(v) : '') + '" style="font-weight:800;font-size:18px">';
  document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('input[data-tien]')) { const v = num(t.value), s = t.value.trim() === '0' ? '0' : v ? dot(v) : ''; if (s !== t.value) t.value = s; } });
  const HTS = (on, lb) => '<label class="a3-lb">' + (lb || 'Hình thức') + '</label><div class="a3-chips" data-hts><button type="button" class="a3-chip' + (on === 'ck' ? '' : ' on') + '" data-ht="tm">Tiền mặt</button><button type="button" class="a3-chip' + (on === 'ck' ? ' on' : '') + '" data-ht="ck">Chuyển khoản</button></div>';
  const htOf = el => { const b = el.querySelector('[data-hts] .on'); return b ? b.dataset.ht : 'tm'; };
  /** Khung chọn ảnh: tải lên ngay khi chọn. box.ids() → chờ tải xong, trả danh sách id */
  function anhBox(host, max, url) {
    const L = []; max = max || 6; url = url || '/api/qst/up';
    const draw = () => { host.innerHTML = '<div class="qs-ph">' + L.map((x, i) => '<button type="button" data-i="' + i + '" class="' + (x.er ? 'qs-er' : x.id ? '' : 'qs-up') + '" aria-label="' + (x.er ? 'Tải lại ảnh' : 'Bỏ ảnh') + ' ' + (i + 1) + '"><img src="' + x.src + '" alt=""><em>' + (x.er ? 'Tải lại' : x.id ? 'Bỏ' : 'Đang tải') + '</em></button>').join('') + (L.length < max ? '<button type="button" class="qs-add" data-add>' + ic('cam') + (L.length ? 'Thêm' : 'Chọn ảnh') + '</button>' : '') + '</div>'; };
    const up = x => { x.er = 0; x.p = J(url, { img: x.src }).then(r => { x.id = r.id; }).catch(e => { x.er = 1; toast(e.message, 'err'); }).then(draw); draw(); };
    host.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.i != null) { const x = L[+b.dataset.i]; if (x.er) return up(x); if (x.id) { L.splice(+b.dataset.i, 1); draw(); } return; }
      const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.multiple = true; f.hidden = true; document.body.appendChild(f);   // iPhone: ô chọn phải nằm trong trang
      f.onchange = async () => { const l = [...f.files].slice(0, max - L.length); f.remove(); for (const y of l) { try { const x = { src: await window.compress(y, 1600, .8) }; L.push(x); up(x); } catch (er) { toast(er.message, 'err'); } } };
      f.click();
    };
    draw();
    return { n: () => L.length, ids: async () => { await Promise.all(L.map(x => x.p)); if (L.some(x => x.er)) throw new Error('Có ảnh chưa tải lên được, chạm vào ảnh để tải lại.'); return L.map(x => x.id); } };
  }
  /** Ảnh hoá đơn không công khai trên Drive: tải qua máy chủ app kèm phiên đăng nhập */
  const IMG = {};
  function anhLoad(el, gd, url) {
    el.querySelectorAll('img[data-anh]').forEach(async im => {
      const k = im.dataset.anh;
      try {
        let t = ''; try { t = localStorage.getItem('tok') || ''; } catch (e) {}
        IMG[k] = IMG[k] || fetch((url || '/api/qst/anh') + '?gd=' + encodeURIComponent(gd) + '&id=' + encodeURIComponent(k), { headers: { Authorization: 'Bearer ' + t } }).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b));
        im.src = await IMG[k];
      } catch (e) { delete IMG[k]; im.closest('button').innerHTML = ic('img') + '<em>Lỗi tải</em>'; }
    });
  }
  const anhHtml = l => '<div class="qs-ph">' + l.map((id, i) => '<button type="button" data-xem="' + i + '" aria-label="Xem ảnh ' + (i + 1) + '"><img data-anh="' + esc(id) + '" alt=""></button>').join('') + '</div>';

  /* ---------- chữ ---------- */
  const ST = { cho: ['Chờ duyệt', 'y'], duyet: ['Chờ chi', 'y'], chi: ['Đã chi, chờ xác nhận', 'y'], ung: ['Chờ hoá đơn', 'y'], hd: ['Chờ quyết toán', 'y'], no: ['Chưa nộp', 'y'], nop: ['Đã nộp, chờ xác nhận', 'y'], xong: ['Xong', 'g'], tc: ['Không duyệt', 'r'], huy: ['Đã huỷ', ''], cu: ['Lần trước đây', ''] };
  const pill = g => g.tre ? '<span class="qs-p r">' + (g.st === 'ung' ? 'Trễ hoá đơn' : 'Trễ hạn') + '</span>' : '<span class="qs-p ' + ST[g.st][1] + '">' + ST[g.st][0] + '</span>';
  const tenGd = g => g.kieu === 'thuong' ? g.muc + (g.ky ? ' ' + kyT(g.ky) : '') : g.nd || g.muc;
  function gRow(g, me) {
    const s = [g.nv && g.nv !== me ? g.ten : '', g.kieu === 'ung' ? 'Tạm ứng' : '', g.kieu === 'thuong' ? g.nd : g.nd ? g.muc : '', g.st === 'no' ? 'nộp trước ' + dm(truoc(g.han)) : dm(vn(g.tao))].filter(Boolean).join(' · ');
    return '<button type="button" class="qs-g" data-qs="gd" data-id="' + g.id + '"><span class="qs-t"><b>' + esc(tenGd(g)) + '</b><small>' + esc(s) + '</small></span><span class="qs-r"><span class="qs-v ' + (g.st === 'huy' || g.st === 'tc' ? '' : g.loai === 'thu' ? 'g' : 'r') + '">' + (g.loai === 'thu' ? '+' : '−') + dot(g.tien) + '</span>' + (g.need && !g.tre ? '<span class="qs-p r">' + esc(g.viec) + '</span>' : pill(g)) + '</span></button>';
  }
  const box = l => '<div class="qs-c">' + l.join('') + '</div>';
  const H3 = (t, b) => '<div class="qs-h"><h3>' + t + '</h3>' + (b || '') + '</div>';
  const load = async () => D.d = await J('/api/qst' + (D.m ? '?m=' + D.m : ''));

  /* ================= Màn chính ================= */
  function heroHtml(d) {
    const b = d.bc;
    return '<div class="qs-k"><small>Số dư Quỹ ST' + (d.tq ? ' · thủ quỹ ' + esc(d.tqTen) : '') + '</small><span class="qs-du' + (d.du < 0 ? ' am' : '') + '">' + tien(d.du) + '</span><div class="qs-tc"><div><small>Thu ' + kyT(b.m) + '</small><b>' + tien(b.thu) + '</b></div><div><small>Chi ' + kyT(b.m) + '</small><b>' + tien(b.chi) + '</b></div></div></div>';
  }
  const monNav = d => '<div class="qs-mn"><button type="button" data-qs="mon" data-n="-1" aria-label="Tháng trước">' + ic('chev') + '</button><b>Tháng ' + (+d.bc.m.slice(5)) + '/' + d.bc.m.slice(0, 4) + '</b><button type="button" data-qs="mon" data-n="1" aria-label="Tháng sau"' + (d.bc.m >= d.ky ? ' disabled' : '') + '>' + ic('chev') + '</button></div>';
  function bcHtml(d, img) {
    const b = d.bc, mx = Math.max(1, ...b.T.concat(b.C).map(x => Math.abs(x.tien))), tr = (now, cu) => cu ? (now >= cu ? 'tăng ' : 'giảm ') + tien(Math.abs(now - cu)) + ' so với ' + kyT(addKy(b.m, -1)) : '';
    const r = (x, g, old) => { const o = (old.find(y => y.muc === x.muc) || {}).tien; return '<div class="qs-g"><span class="qs-t"><b>' + esc(x.muc) + '</b>' + (o ? '<small>Tháng trước ' + tien(o) + '</small>' : '') + '<div class="qs-b"><i class="' + (g ? 'g' : '') + '" style="width:' + Math.max(0, x.tien) / mx * 100 + '%"></i></div></span><span class="qs-v">' + tien(x.tien) + '</span></div>'; };
    const line = (t, v, c) => '<div class="qs-g" style="min-height:46px"><span class="qs-t"><b>' + t + '</b></span><span class="qs-v ' + (c || '') + '">' + v + '</span></div>';
    return box([line('Số dư đầu tháng', tien(b.dau)), line('Tổng thu', '+' + tien(b.thu), 'g'), line('Tổng chi', '−' + tien(b.chi), 'r'), b.DC.map(x => line(esc(x.muc), (x.tien > 0 ? '+' : '') + tien(x.tien))).join(''), line(b.m === d.ky ? 'Số dư hiện tại' : 'Số dư cuối tháng', tien(b.cuoi))]) +
      H3('Chi theo mục') + (b.C.length ? box(b.C.map(x => r(x, 0, b.tr.C))) : '<p class="qs-sm">Chưa có khoản chi.</p>') + (tr(b.chi, b.tr.chi) ? '<p class="qs-sm">Tổng chi ' + tr(b.chi, b.tr.chi) + '.</p>' : '') +
      H3('Thu theo mục') + (b.T.length ? box(b.T.map(x => r(x, 1, b.tr.T))) : '<p class="qs-sm">Chưa có khoản thu.</p>') +
      (b.chot ? '<p class="qs-sm">Đã chốt ' + vn(b.chot.at).slice(11, 16) + ' ' + dm(vn(b.chot.at)) + ' · đếm được ' + tien(b.chot.dem) + ', sổ ' + tien(b.chot.so) + (b.chot.dem === b.chot.so ? ', khớp.' : ', lệch ' + tien(b.chot.dem - b.chot.so) + '. ' + esc(b.chot.ghi)) + '</p>' : '');
  }
  function soHtml(d) {
    const g = []; d.so.forEach(x => { const o = g[g.length - 1]; if (o && o.d === x.ngay) o.l.push(x); else g.push({ d: x.ngay, l: [x] }); });
    return monNav(d) + (g.length ? '<div class="qs-c">' + g.map(o => '<div class="qs-sub">' + dm(o.d) + (o.d === d.today ? ' · hôm nay' : '') + '</div>' + o.l.map(x => '<' + (x.gd ? 'button type="button" data-qs="gd" data-id="' + x.gd + '"' : 'div') + ' class="qs-g"><span class="qs-t"><b>' + esc(x.nd || x.muc) + '</b><small>' + esc([x.ten, x.nd ? x.muc : '', x.ht === 'ck' ? 'chuyển khoản' : x.ht === 'tm' ? 'tiền mặt' : ''].filter(Boolean).join(' · ')) + '</small></span><span class="qs-v ' + (x.tien > 0 ? 'g' : 'r') + '">' + (x.tien > 0 ? '+' : '−') + dot(x.tien) + '</span></' + (x.gd ? 'button' : 'div') + '>').join('')).join('') + '</div>' : '<div class="a3-empty">' + ic('cash') + 'Tháng này chưa có tiền ra vào.</div>') +
      (d.ql && !d.moi ? '<div style="text-align:center"><button type="button" class="qs-lk" data-qs="dc">Điều chỉnh số dư</button></div>' : '');
  }
  function viecHtml(d) {
    const need = d.mo.filter(g => g.need), no = d.mo.filter(g => !g.need && g.st === 'no'), khac = d.mo.filter(g => !g.need && g.st !== 'no');
    return (need.length ? H3('Chờ bạn · ' + need.length) + box(need.map(g => gRow(g, d.me))) : '') +
      (no.length ? H3('Chưa nộp quỹ · ' + tien(no.reduce((a, g) => a + g.tien, 0)), '<button type="button" data-qs="nhac">Nhắc nộp</button>') + box(no.map(g => gRow(g, d.me))) : '') +
      (khac.length ? H3('Đang chờ người khác') + box(khac.map(g => gRow(g, d.me))) : '') +
      (d.mo.length ? '' : '<div class="a3-empty">' + ic('check') + 'Không có khoản nào đang chờ.</div>') +
      (d.cua.length ? H3('Khoản của bạn đã xong') + box(d.cua.map(g => gRow(g, d.me))) : '');
  }
  function mainHtml() {
    const d = D.d, al = (k, t) => '<button type="button" class="qs-al" data-qs="' + k + '">' + ic('alert') + '<span>' + t + '</span>' + ic('chev') + '</button>';
    let h = heroHtml(d);
    if (d.ql && !d.tq) h += al('cfg', 'Chưa chọn thủ quỹ. Chọn ở đây, trong lúc chờ thì quản lý xác nhận tiền.');
    if (d.moi) h += al('dc', 'Nhập số tiền quỹ đang có để bắt đầu.');
    if (d.chua) h += al('chot', 'Chưa chốt quỹ tháng ' + (+d.chua.slice(5)) + '. Đếm tiền rồi chốt.');
    h += '<div class="qs-2"><button type="button" class="a3-btn" data-qs="chi">' + ic('plus') + 'Nhập khoản chi</button><button type="button" class="a3-btn sec" data-qs="ung">Xin tạm ứng</button>' +
      (d.xem ? '<button type="button" class="a3-btn sec" data-qs="thuong">' + ic('trophy') + 'NV nhận thưởng</button><button type="button" class="a3-btn sec" data-qs="thu">Nhập khoản thu</button>' : '') + '</div>';
    if (d.xem) {
      const n = d.mo.filter(g => g.need).length;
      h += '<div class="a3-seg">' + [['viec', 'Cần làm' + (n ? '<em>' + n + '</em>' : '')], ['so', 'Sổ quỹ'], ['bc', 'Báo cáo']].map(s => '<button type="button" data-qs="seg" data-s="' + s[0] + '" class="' + (D.seg === s[0] ? 'on' : '') + '">' + s[1] + '</button>').join('') + '</div>';
      h += D.seg === 'so' ? soHtml(d) : D.seg === 'bc' ? monNav(d) + '<button type="button" class="a3-btn sec" data-qs="copy" style="margin-bottom:12px">' + ic('img') + 'Copy ảnh báo cáo</button>' + bcHtml(d) : viecHtml(d);
      h += '<div style="display:flex;justify-content:center;gap:14px;margin-top:14px"><button type="button" class="qs-lk" data-qs="ls">Lịch sử nhận thưởng</button>' + (d.ql ? '<button type="button" class="qs-lk" data-qs="cfg">Cài đặt</button>' : '') + '</div>';
    } else {
      const need = d.mo.filter(g => g.need), kh = d.mo.filter(g => !g.need);
      h += (need.length ? H3('Việc của bạn · ' + need.length) + box(need.map(g => gRow(g, d.me))) : '') + (kh.length ? H3('Đang xử lý') + box(kh.map(g => gRow(g, d.me))) : '') + (d.cua.length ? H3('Đã xong') + box(d.cua.map(g => gRow(g, d.me))) : '') +
        H3('Thu chi cả siêu thị') + monNav(d) + bcHtml(d);
    }
    return h;
  }
  let MAIN = null;
  async function open(id) {
    css();
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { await load().then(MAIN.draw).catch(() => {}); if (id) gdSheet(id, reload); return; }
    D.m = ''; D.seg = 'viec';
    const s = A().sheet({ title: 'Quỹ ST', html: '<div class="sk" style="height:150px"></div>', onClose: () => { if (MAIN === s) MAIN = null; fresh(); } });
    MAIN = s; s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = mainHtml(); s.body.scrollTop = y; };
    s.body.addEventListener('click', click);
    if (id) gdSheet(id, reload);
    try { await load(); s.draw(); } catch (e) { err(s.body, e); }
  }
  const reload = () => load().then(() => MAIN && MAIN.draw()).catch(e => toast(e.message, 'err'));
  function click(e) {
    const b = e.target.closest('[data-qs]'); if (!b) return; const a = b.dataset.qs;
    if (a === 'gd') return gdSheet(b.dataset.id, reload);
    if (a === 'chi' || a === 'ung') return chiSheet(a === 'ung', reload);
    if (a === 'thuong') return thuongSheet(reload);
    if (a === 'thu') return thuSheet(reload);
    if (a === 'cfg') return cfgSheet(reload);
    if (a === 'dc') return dcSheet(reload);
    if (a === 'chot') return chotSheet(reload);
    if (a === 'ls') return lsSheet();
    if (a === 'seg') { D.seg = b.dataset.s; return MAIN.draw(); }
    if (a === 'mon') { D.m = addKy(D.d.bc.m, +b.dataset.n); return run(b, async () => { await load(); MAIN.draw(); }); }
    if (a === 'nhac') return run(b, async () => { const r = await J('/api/qst/nhac', {}); toast('Đã nhắc ' + r.n + ' người'); });
    if (a === 'copy') return copy(b);
  }

  /* ================= 1 khoản ================= */
  const BT = { duyet: 'Duyệt', chi: 'Đã chi tiền', nhan: 'Đã nhận đủ tiền', hd: 'Nộp hoá đơn', qt: 'Quyết toán', nop: 'Đã nộp quỹ', thunhan: 'Đã nhận tiền', sua: 'Sửa số tiền, hạn nộp', nhac: 'Nhắc nộp', tuchoi: 'Không duyệt', chuanhan: 'Chưa nhận được', hoantac: 'Hoàn tác lần chi', trahd: 'Trả lại hoá đơn', chuathu: 'Chưa nhận được', huy: 'Huỷ khoản này', huyx: 'Huỷ khoản đã xong' };
  const LY = { tuchoi: 'Lý do không duyệt', trahd: 'Cần sửa gì ở hoá đơn', chuathu: 'Lý do', huy: 'Lý do huỷ', huyx: 'Lý do huỷ' };
  function gdSheet(id, after) {
    const s = sheet('Khoản quỹ', '<div class="sk" style="height:200px"></div>', { onClose: () => { fresh(); if (after && doi) after(); } }); let g = null, doi = false;
    const draw = x => {
      g = x; const c = g.can, kv = (k, v) => v ? '<div class="qs-kv"><span>' + k + '</span><b>' + v + '</b></div>' : '', lech = g.thuc != null ? g.tien - g.thuc : 0;
      s.title(g.loai === 'thu' ? 'Khoản thu' : g.kieu === 'ung' ? 'Tạm ứng' : 'Khoản chi');
      const chinh = c.filter(a => ['duyet', 'chi', 'nhan', 'hd', 'qt', 'nop', 'thunhan'].indexOf(a) >= 0), phu = c.filter(a => chinh.indexOf(a) < 0);
      s.body.innerHTML = '<div class="qs-big"><b>' + (g.loai === 'thu' ? '+' : '−') + tien(g.tien) + '</b><span>' + pill(g) + '</span></div><div class="a3c">' +
        kv('Mục', esc(g.muc) + (g.ky ? ' ' + kyT(g.ky) : '')) + kv('Nội dung', esc(g.nd)) + kv(g.loai === 'thu' ? 'Người nộp' : 'Người nhận', esc(g.ten)) +
        (g.kieu === 'thuong' ? kv('Công ty trả', tien(g.goc)) + kv('Trừ thuế', g.thue ? '−' + tien(g.thue) : 'Không') + kv('Phải nộp quỹ', tien(g.tien)) : '') +
        (g.st === 'no' || g.st === 'nop' ? kv('Nộp trước ngày', g.han ? dm(truoc(g.han)) : '') : '') +
        (g.thuc != null ? kv('Thực chi', tien(g.thuc)) + kv(lech > 0 ? 'Trả lại quỹ' : lech < 0 ? 'Quỹ bù thêm' : 'Chênh lệch', lech ? tien(Math.abs(lech)) : 'Vừa đủ') : '') + kv('Hình thức', g.ht === 'ck' ? 'Chuyển khoản' : g.ht === 'tm' ? 'Tiền mặt' : '') + '</div>' +
        (g.anh.length ? H3('Hoá đơn, ảnh món hàng') + '<div data-nh="anh">' + anhHtml(g.anh) + '</div>' : '') + (g.bill.length ? H3('Bill chuyển tiền') + '<div data-nh="bill">' + anhHtml(g.bill) + '</div>' : '') +
        (g.st === 'no' && c.indexOf('nop') >= 0 ? '<p class="qs-sm" style="margin-top:12px">Nộp cho thủ quỹ <b>' + esc(g.tqTen) + '</b>' + (g.stk ? '. Chuyển khoản: <b>' + esc(g.stk) + '</b>' : '') + '</p>' : '') +
        '<div style="display:grid;gap:8px;margin:14px 0">' + chinh.map(a => '<button type="button" class="a3-btn" data-a="' + a + '">' + BT[a] + (a === 'qt' && lech ? (lech > 0 ? ' · thu lại ' : ' · bù ') + tien(Math.abs(lech)) : '') + '</button>').join('') + '</div>' +
        (phu.length ? '<div class="a3-chips">' + phu.map(a => '<button type="button" class="a3-chip" data-a="' + a + '" style="min-height:44px' + (a === 'huy' || a === 'huyx' || a === 'tuchoi' ? ';color:var(--a-red)' : '') + '">' + BT[a] + '</button>').join('') + '</div>' : '') +
        H3('Lịch sử') + '<ul class="qs-ls">' + g.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>';
      anhLoad(s.body, g.id);
    };
    const act = async (a, o) => { const r = await J('/api/qst/act', Object.assign({ id: g.id, a }, o || {})); doi = true; draw(r); if (a === 'nhan' || a === 'thunhan' || a === 'qt') { if (window.UXFX) UXFX.ok('Đã xong'); } else toast(a === 'nhac' ? 'Đã nhắc ' + g.ten : 'Đã lưu'); };
    s.body.addEventListener('click', async e => {
      const x = e.target.closest('[data-xem]'); if (x) return anhXem(g, x.closest('[data-nh]').dataset.nh, +x.dataset.xem);
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'nhan' || a === 'nhac' || a === 'duyet') { if (a === 'nhan' && !(await window.ask({ t: 'Đã nhận đủ ' + tien(g.tien) + '?', d: g.muc + (g.nd ? ': ' + g.nd : ''), ok: 'Đã nhận đủ' }))) return; return run(b, () => act(a)); }
      if (a === 'hoantac') { if (await window.ask({ t: 'Hoàn tác lần chi ' + tien(g.tien) + '?', d: 'Tiền cộng lại vào sổ, khoản này về Chờ chi.', ok: 'Hoàn tác', danger: true })) run(b, () => act(a)); return; }
      if (a === 'sua') return suaSheet(g, o => act(a, o));
      actSheet(g, a, o => act(a, o));
    });
    J('/api/qst/gd?id=' + encodeURIComponent(id)).then(draw).catch(e => err(s.body, e));
  }
  function anhXem(g, nh, i) {
    const s = sheet('Ảnh', g[nh].map(id => '<button type="button" style="display:block;width:100%;margin-bottom:12px"><img data-anh="' + esc(id) + '" alt="Hoá đơn" style="width:100%;border-radius:14px;display:block"></button>').join(''), { full: true });
    anhLoad(s.body, g.id); setTimeout(() => { const el = s.body.children[i]; if (el && i) el.scrollIntoView(); }, 600);
  }
  /** Bảng nhỏ cho thao tác cần lý do / hình thức tiền / hoá đơn */
  function actSheet(g, a, fn) {
    const lech = g.thuc != null ? g.tien - g.thuc : 0, money = a === 'chi' || a === 'nop' || a === 'thunhan' && g.st === 'no' || a === 'qt' && lech, bill = a === 'chi' || a === 'nop' || a === 'qt' && lech, nut = { chi: 'Xác nhận đã chi ', nop: 'Xác nhận đã nộp ', thunhan: 'Đã nhận ', qt: lech > 0 ? 'Đã thu lại ' : 'Đã bù ' }[a];
    let h = '';
    if (a === 'hd') h = '<p class="qs-sm">Đã ứng <b>' + tien(g.tien) + '</b>. Nhập đúng số tiền trên hoá đơn.</p><label class="a3-lb">Thực chi</label>' + moneyIn('qaT') + '<p class="qs-sm" id="qaL" style="margin-top:8px"></p><label class="a3-lb">Ảnh hoá đơn</label><div id="qaA"></div><button type="button" class="qs-lk" data-x="tra" style="margin:6px 0">Không mua nữa, trả lại hết tiền</button>';
    else {
      if (money) h += (a === 'nop' ? '<p class="qs-sm">Nộp cho thủ quỹ <b>' + esc(g.tqTen) + '</b>' + (g.stk ? '. Chuyển khoản: <b>' + esc(g.stk) + '</b>' : '') + '</p>' : '') + HTS(g.ht) + (bill ? '<div id="qaB"><label class="a3-lb">Ảnh bill chuyển khoản</label><div id="qaA"></div></div>' : '');
      if (LY[a] || a === 'chuanhan') h += '<label class="a3-lb">' + (LY[a] || 'Ghi thêm (không bắt buộc)') + '</label><textarea class="a3-ta" id="qaY" style="min-height:80px"></textarea>';
      if (a === 'huyx') h = '<p class="qs-sm">Sổ quỹ ghi thêm 1 dòng ngược lại, lịch sử vẫn giữ.</p>' + h;
    }
    const del = a === 'huy' || a === 'huyx' || a === 'tuchoi';
    const s = sheet(BT[a], h + '<button type="button" class="a3-btn' + (del ? ' red' : '') + '" data-x="ok" style="margin-top:16px">' + (nut && money || a === 'thunhan' ? nut + tien(a === 'qt' ? Math.abs(lech) : g.tien) : BT[a]) + '</button>');
    const q = x => s.body.querySelector(x), an = q('#qaA') ? anhBox(q('#qaA')) : null, tg = () => { if (q('#qaB')) q('#qaB').hidden = htOf(s.body) !== 'ck'; }; tg();
    if (q('#qaT')) q('#qaT').addEventListener('input', () => { const v = num(q('#qaT').value), l = g.tien - v; q('#qaL').textContent = !v ? '' : l > 0 ? 'Bạn trả lại quỹ ' + tien(l) : l < 0 ? 'Quỹ bù thêm cho bạn ' + tien(-l) : 'Vừa đủ'; });
    s.body.addEventListener('click', async e => {
      const c = e.target.closest('[data-ht]'); if (c) { s.body.querySelectorAll('[data-ht]').forEach(x => x.classList.toggle('on', x === c)); return tg(); }
      const b = e.target.closest('[data-x]'); if (!b) return;
      if (b.dataset.x === 'tra' && !(await window.ask({ t: 'Trả lại hết ' + tien(g.tien) + '?', d: 'Đưa lại tiền cho thủ quỹ để quyết toán.', ok: 'Trả lại hết' }))) return;
      run(b, async () => {
        const o = {}; if (money) o.ht = htOf(s.body); if (q('#qaY')) o.ly = q('#qaY').value;
        if (a === 'hd') { if (b.dataset.x === 'tra') o.thuc = 0; else { o.thuc = num(q('#qaT').value); if (!o.thuc) throw new Error('Nhập số tiền thực chi.'); if (!an.n()) throw new Error('Chụp ảnh hoá đơn.'); o.anh = await an.ids(); } }
        else if (an && o.ht === 'ck') { if (!an.n()) throw new Error('Chuyển khoản thì gửi kèm ảnh bill.'); o.anh = await an.ids(); }
        await fn(o); s.close();
      });
    });
  }
  function suaSheet(g, fn) {
    const pt = g.goc ? Math.round(g.thue / g.goc * 1000) / 10 : 0;
    const s = sheet('Sửa khoản nộp', '<label class="a3-lb">' + (g.kieu === 'thuong' ? 'Công ty trả' : 'Số tiền nộp') + '</label>' + moneyIn('qeG', g.goc) + (g.kieu === 'thuong' ? '<label class="a3-lb">Trừ thuế (%)</label><input class="a3-in" id="qeP" inputmode="decimal" value="' + pt + '">' : '') + '<label class="a3-lb">Nộp trước ngày</label><input class="a3-in" id="qeH" type="date" value="' + truoc(g.han) + '"><button type="button" class="a3-btn" data-x style="margin-top:16px">Lưu</button>');
    s.body.querySelector('[data-x]').onclick = e => run(e.currentTarget, async () => { const p = s.body.querySelector('#qeP'); await fn({ goc: num(s.body.querySelector('#qeG').value), thue: p ? +p.value.replace(',', '.') : 0, han: s.body.querySelector('#qeH').value }); s.close(); });
  }

  /* ================= Nhập khoản chi / tạm ứng ================= */
  const chips = (l, on, k) => '<div class="a3-chips" data-cs="' + k + '">' + l.map(x => '<button type="button" class="a3-chip' + (x === on ? ' on' : '') + '" data-cv="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div>';
  const cv = (el, k) => { const b = el.querySelector('[data-cs="' + k + '"] .on'); return b ? b.dataset.cv : ''; };
  const chipClick = (el, e) => { const c = e.target.closest('[data-cv]'); if (!c) return false; c.parentNode.querySelectorAll('[data-cv]').forEach(x => x.classList.toggle('on', x === c)); return true; };
  /** pre: {muc, nd, tien, gio} điền sẵn (đơn VPP gọi vào) */
  async function chiSheet(ung, after, pre) {
    pre = pre || {}; if (!D.d) await load(); const d = D.d, c = d.cfg;
    const s = sheet(ung ? 'Xin tạm ứng' : 'Nhập khoản chi', '<p class="qs-sm">' + (ung ? 'Nhận tiền trước để đi mua, xong nộp hoá đơn trong ' + c.ungNgay + ' ngày.' : 'Bạn đã mua bằng tiền của mình, nhập vào để thủ quỹ trả lại.') + '</p>' +
      '<label class="a3-lb">Số tiền</label>' + moneyIn('qcT', pre.tien) + '<p class="qs-sm" id="qcN" style="margin:8px 4px 0"></p><label class="a3-lb">Mục chi</label>' + chips(c.mc, pre.muc || '', 'muc') +
      '<label class="a3-lb">' + (ung ? 'Cần mua gì' : 'Đã mua gì') + '</label><input class="a3-in" id="qcD" maxlength="200" autocomplete="off" placeholder="VD: 2 thùng nước suối tiếp khách" value="' + esc(pre.nd || '') + '">' +
      (d.xem ? '<label class="a3-lb">Người ' + (ung ? 'nhận tạm ứng' : 'đã mua') + '</label><select class="a3-sel" id="qcV">' + d.nguoi.map(p => '<option value="' + esc(p.n) + '"' + (p.n === d.me ? ' selected' : '') + '>' + esc(p.ten) + (p.n === d.me ? ' (bạn)' : '') + '</option>').join('') + '</select>' : '') +
      '<label class="a3-lb">' + (ung ? 'Ảnh báo giá (không bắt buộc)' : 'Ảnh hoá đơn, món hàng (bắt buộc)') + '</label><div id="qcA"></div><button type="button" class="a3-btn" data-x style="margin-top:16px">' + (ung ? 'Gửi xin tạm ứng' : 'Gửi thủ quỹ') + '</button>', { full: true });
    const q = x => s.body.querySelector(x), an = anhBox(q('#qcA'), 8), nt = () => { q('#qcN').textContent = num(q('#qcT').value) >= c.nguong ? 'Từ ' + tien(c.nguong) + ' phải có quản lý duyệt trước.' : ''; }; nt();
    q('#qcT').addEventListener('input', nt);
    s.body.addEventListener('click', e => {
      if (chipClick(s.body, e)) return; const b = e.target.closest('[data-x]'); if (!b) return;
      run(b, async () => {
        const o = { kieu: ung ? 'ung' : 'hoan', tien: num(q('#qcT').value), muc: cv(s.body, 'muc'), nd: q('#qcD').value.trim(), nv: q('#qcV') ? q('#qcV').value : '' };
        if (!o.tien) throw new Error('Nhập số tiền.'); if (!o.muc) throw new Error('Chọn mục chi.'); if (o.nd.length < 3) throw new Error('Ghi rõ mua gì.'); if (!ung && !an.n()) throw new Error('Chụp ảnh hoá đơn hoặc món đã mua.');
        o.anh = await an.ids(); const r = await J('/api/qst/chi', o); s.close(); if (window.UXFX) UXFX.ok(r.st === 'cho' ? 'Đã gửi, chờ duyệt' : 'Đã gửi thủ quỹ'); fresh(); if (after) after(r);
      });
    });
  }

  /* ================= Thu: NV nhận thưởng (chia đều) ================= */
  const lanT = x => x.lan ? x.lan + ' lần · ' + tien(x.tong) + ' · gần nhất ' + kyT(x.cuoi) : x.cuoi ? 'Hơn 12 tháng chưa nhận · lần cuối ' + kyT(x.cuoi) : 'Chưa nhận lần nào';
  async function thuongSheet(after) {
    const d = D.d, c = d.cfg, R = []; let K = null, mo = false;
    const s = sheet('NV nhận thưởng', '<div class="sk" style="height:200px"></div>', { full: true });
    try { K = await J('/api/qst/goiy'); } catch (e) { return err(s.body, e); }
    const P = {}; K.vong.concat(K.khac).forEach(x => P[x.n] = x);
    const q = x => s.body.querySelector(x), pt = () => { const v = +String(q('#qtP').value).replace(',', '.'); return v >= 0 && v <= 50 ? v : 0; }, thue = g => Math.round(g * pt() / 100);
    /** Xếp lại theo tổng tiền kể cả số vừa nhập → luôn mời người nhận ít nhất */
    const hang = () => K.vong.filter(x => !R.some(r => r.nv === x.n)).sort((a, b) => a.tong - b.tong || a.lan - b.lan || (a.cuoi < b.cuoi ? -1 : a.cuoi > b.cuoi ? 1 : 0));
    const calc = r => r.goc ? 'Thuế ' + tien(thue(r.goc)) + ' · nộp quỹ <b>' + tien(r.goc - thue(r.goc)) + '</b>' : 'Nhập số tiền công ty trả';
    const sum = () => { const g = R.reduce((a, r) => a + r.goc, 0), t = R.reduce((a, r) => a + thue(r.goc), 0); q('#qtS').innerHTML = g ? 'Công ty trả <b>' + tien(g) + '</b> · thuế ' + tien(t) + ' · về quỹ <b>' + tien(g - t) + '</b>' : ''; q('#qtOk').disabled = !R.length; q('#qtOk').textContent = R.length ? 'Giao ' + R.length + ' người nộp quỹ' : 'Chọn người nhận thưởng'; };
    const rows = () => { q('#qtR').innerHTML = R.length ? '<div class="qs-c">' + R.map((r, i) => '<div class="qs-th"><div class="qs-t1"><b>' + esc(P[r.nv].ten) + '</b><button type="button" data-bo="' + i + '" aria-label="Bỏ ' + esc(P[r.nv].ten) + '">' + ic('x') + '</button></div><input class="a3-in" data-tien data-r="' + i + '" inputmode="numeric" autocomplete="off" placeholder="Số tiền công ty trả" value="' + (r.goc ? dot(r.goc) : '') + '" style="font-weight:800;font-size:18px"><small data-c="' + i + '">' + calc(r) + '</small></div>').join('') + '</div>' : ''; sum(); };
    const goi = () => {
      const l = hang(), n = mo ? l.length : 4, nk = K.khac.filter(x => !R.some(r => r.nv === x.n));
      const r = (x, i) => '<button type="button" class="qs-g" data-them="' + esc(x.n) + '"><span class="qs-t"><b>' + esc(x.ten) + '</b><small>' + lanT(x) + '</small></span>' + (i === 0 ? '<span class="qs-p g">Nên chọn</span>' : '') + '<span class="qs-plus">' + ic('plus') + '</span></button>';
      q('#qtG').innerHTML = H3('Gợi ý chia đều · 12 tháng', '<button type="button" data-ls>Lịch sử</button>') + (K.ls.length ? '' : '<p class="qs-sm">Chưa có lịch sử nhận thưởng. Bấm Lịch sử để nhập các lần trước, gợi ý sẽ đúng hơn.</p>') + (l.length ? box(l.slice(0, n).map(r)) : '<p class="qs-sm">Đã chọn hết.</p>') +
        (l.length > n || nk.length && !mo ? '<div style="text-align:center"><button type="button" class="qs-lk" data-mo style="margin:0">Xem tất cả</button></div>' : '') + (mo && nk.length ? H3('Không trong vòng chia') + box(nk.map(x => r(x, 1))) : '');
    };
    const mt0 = c.mt.filter(x => !/^(nộp quỹ|thu khác)/i.test(x)), mtT = mt0.length ? mt0 : c.mt;
    s.body.innerHTML = '<label class="a3-lb" style="margin-top:0">Loại thưởng</label>' + chips(mtT, mtT[0], 'muc') + '<div class="qs-2" style="margin:14px 0 0"><label><span class="a3-lb">Tháng nhận</span><input class="a3-in" id="qtK" type="month" value="' + d.ky + '"></label><label><span class="a3-lb">Trừ thuế (%)</span><input class="a3-in" id="qtP" inputmode="decimal" value="' + c.thue + '"></label></div>' +
      '<label class="a3-lb">Nộp về quỹ trước ngày</label><input class="a3-in" id="qtH" type="date" value="' + d.han + '"><label class="a3-lb">Ghi chú (không bắt buộc)</label><input class="a3-in" id="qtN" maxlength="200" autocomplete="off" placeholder="VD: Thi đua máy giặt">' +
      H3('Người nhận') + '<div id="qtR"></div><div id="qtG"></div><p class="qs-sm" id="qtS" style="margin-top:12px;font-size:14px"></p><button type="button" class="a3-btn" id="qtOk" disabled>Chọn người nhận thưởng</button>';
    rows(); goi();
    s.body.addEventListener('input', e => { if (e.target.dataset.r != null) { const r = R[+e.target.dataset.r]; r.goc = num(e.target.value); q('[data-c="' + e.target.dataset.r + '"]').innerHTML = calc(r); sum(); } else if (e.target.id === 'qtP') rows(); });
    s.body.addEventListener('click', async e => {
      if (chipClick(s.body, e)) return; let b;
      if ((b = e.target.closest('[data-them]'))) { R.push({ nv: b.dataset.them, goc: 0 }); rows(); goi(); const i = q('[data-r="' + (R.length - 1) + '"]'); if (i) i.focus(); return; }
      if ((b = e.target.closest('[data-bo]'))) { R.splice(+b.dataset.bo, 1); rows(); return goi(); }
      if (e.target.closest('[data-mo]')) { mo = true; return goi(); }
      if (e.target.closest('[data-ls]')) return lsSheet(async () => { K = await J('/api/qst/goiy'); K.vong.concat(K.khac).forEach(x => P[x.n] = x); goi(); });
      b = e.target.closest('#qtOk'); if (!b) return;
      if (R.some(r => !r.goc)) return toast('Nhập số tiền cho ' + P[R.find(r => !r.goc).nv].ten, 'err');
      run(b, async () => { const r = await J('/api/qst/thu', { kieu: 'thuong', muc: cv(s.body, 'muc'), ky: q('#qtK').value, han: q('#qtH').value, nd: q('#qtN').value, rows: R.map(x => ({ nv: x.nv, goc: x.goc, thue: pt() })) }); s.close(); if (window.UXFX) UXFX.ok('Đã báo ' + r.n + ' người nộp quỹ'); if (after) after(); });
    });
  }
  /** Lịch sử nhận thưởng + nhập các lần trước khi dùng app */
  function lsSheet(after) {
    const s = sheet('Lịch sử nhận thưởng', '<div class="sk" style="height:200px"></div>', { full: true, onClose: () => after && doi && after() }); let K, doi = false;
    const draw = () => {
      const l = K.vong.concat(K.khac.filter(x => x.cuoi)), mx = Math.max(1, ...l.map(x => x.tong));
      s.body.innerHTML = H3('Tổng 12 tháng, ít nhất trước') + box(l.map(x => '<div class="qs-g"><span class="qs-t"><b>' + esc(x.ten) + '</b><small>' + (x.lan ? x.lan + ' lần · gần nhất ' + kyT(x.cuoi) : x.cuoi ? 'Lần cuối ' + kyT(x.cuoi) : 'Chưa nhận') + '</small><div class="qs-b"><i style="width:' + x.tong / mx * 100 + '%"></i></div></span><span class="qs-v">' + tien(x.tong) + '</span></div>')) +
        H3('Nhập lần nhận trước đây') + '<div class="a3c"><p class="qs-sm" style="margin:0">Chỉ để chia đều, không cộng vào quỹ.</p><label class="a3-lb">Nhân viên</label><select class="a3-sel" id="qlN"><option value="">Chọn nhân viên</option>' + K.vong.concat(K.khac).map(x => '<option value="' + esc(x.n) + '">' + esc(x.ten) + '</option>').join('') + '</select><div class="qs-2" style="margin:12px 0"><label><span class="a3-lb">Tháng</span><input class="a3-in" id="qlK" type="month" max="' + D.d.ky + '" value="' + addKy(D.d.ky, -1) + '"></label><label><span class="a3-lb">Công ty trả</span>' + moneyIn('qlG') + '</label></div><button type="button" class="a3-btn sec" data-them>Thêm</button></div>' +
        (K.ls.length ? H3('Từng lần') + box(K.ls.map(x => '<div class="qs-g"><span class="qs-t"><b>' + esc(x.ten) + '</b><small>' + kyT(x.ky) + ' · ' + esc(x.muc) + (x.st === 'cu' ? ' · nhập tay' : '') + '</small></span><span class="qs-v">' + tien(x.goc) + '</span>' + (x.st === 'cu' ? '<button type="button" class="qs-plus" data-xoa="' + x.id + '" aria-label="Xoá">' + ic('x') + '</button>' : '') + '</div>')) : '');
    };
    const get = async () => { K = await J('/api/qst/goiy'); const y = s.body.scrollTop; draw(); s.body.scrollTop = y; };
    s.body.addEventListener('click', e => {
      const q = x => s.body.querySelector(x); let b;
      if ((b = e.target.closest('[data-them]'))) return run(b, async () => { const nv = q('#qlN').value, ky = q('#qlK').value; if (!nv) throw new Error('Chọn nhân viên.'); await J('/api/qst/cu', { nv, ky, goc: num(q('#qlG').value) }); doi = true; await get(); q('#qlK').value = ky; toast('Đã thêm'); });
      if ((b = e.target.closest('[data-xoa]'))) return run(b, async () => { await J('/api/qst/cu', { xoa: b.dataset.xoa }); doi = true; await get(); });
    });
    get().catch(e => err(s.body, e));
  }
  /** Khoản thu khác: thu thẳng vào quỹ · cả nhóm góp */
  function thuSheet(after) {
    const d = D.d, c = d.cfg; let nhom = false; const on = new Set();
    const s = sheet('Nhập khoản thu', '', { full: true }), q = x => s.body.querySelector(x);
    const P = d.nguoi.filter(p => !p.pg || on.has(p.n)), PG = d.nguoi.filter(p => p.pg);
    const ng = p => '<button type="button" class="a3-chip' + (on.has(p.n) ? ' on' : '') + '" data-p="' + esc(p.n) + '">' + esc(p.ten) + '</button>';
    const draw = () => { const v = i => q(i) ? q(i).value : '', o = { t: num(v('#quT')), n: v('#quN'), h: v('#quH') || d.han, m: cv(s.body, 'muc') || c.mt[Math.min(2, c.mt.length - 1)] };
      s.body.innerHTML = '<div class="a3-seg"><button type="button" data-k="0" class="' + (nhom ? '' : 'on') + '">Tiền vào quỹ</button><button type="button" data-k="1" class="' + (nhom ? 'on' : '') + '">Cả nhóm góp</button></div><p class="qs-sm">' + (nhom ? 'App báo từng người nộp, theo dõi ai đã nộp.' : 'Tiền đưa thẳng cho thủ quỹ, vào sổ khi thủ quỹ xác nhận.') + '</p>' +
        '<label class="a3-lb">' + (nhom ? 'Mỗi người nộp' : 'Số tiền') + '</label>' + moneyIn('quT', o.t) + '<label class="a3-lb">Mục thu</label>' + chips(c.mt, o.m, 'muc') + '<label class="a3-lb">Nội dung' + (nhom ? '' : ' (từ đâu)') + '</label><input class="a3-in" id="quN" maxlength="200" autocomplete="off" value="' + esc(o.n) + '" placeholder="' + (nhom ? 'VD: Quỹ tháng 12' : 'VD: Bán ve chai') + '">' +
        (nhom ? '<label class="a3-lb">Nộp trước ngày</label><input class="a3-in" id="quH" type="date" value="' + o.h + '">' + H3('Ai nộp · ' + on.size, '<button type="button" data-all>' + (on.size ? 'Bỏ chọn' : 'Chọn NV') + '</button>') + '<div class="a3-chips">' + P.map(ng).join('') + '</div>' + (PG.length ? H3('PG') + '<div class="a3-chips">' + PG.map(ng).join('') + '</div>' : '') : HTS('tm')) +
        '<button type="button" class="a3-btn" data-x style="margin-top:18px">' + (nhom ? 'Báo ' + on.size + ' người nộp' : 'Lưu khoản thu') + '</button>'; };
    s.body.addEventListener('click', e => {
      if (chipClick(s.body, e)) return; let b;
      if ((b = e.target.closest('[data-k]'))) { nhom = b.dataset.k === '1'; return draw(); }
      if ((b = e.target.closest('[data-p]'))) { on.has(b.dataset.p) ? on.delete(b.dataset.p) : on.add(b.dataset.p); return draw(); }
      if (e.target.closest('[data-all]')) { if (on.size) on.clear(); else d.nguoi.filter(p => !p.pg).forEach(p => on.add(p.n)); return draw(); }
      if ((b = e.target.closest('[data-ht]'))) return s.body.querySelectorAll('[data-ht]').forEach(x => x.classList.toggle('on', x === b));
      b = e.target.closest('[data-x]'); if (!b) return;
      run(b, async () => { const t = num(q('#quT').value); if (!t) throw new Error('Nhập số tiền.'); const r = await J('/api/qst/thu', nhom ? { kieu: 'gop', muc: cv(s.body, 'muc'), nd: q('#quN').value, tien: t, han: q('#quH').value, names: [...on] } : { kieu: 'thang', muc: cv(s.body, 'muc'), nd: q('#quN').value, tien: t, ht: htOf(s.body) }); s.close(); toast(r.st === 'xong' ? 'Đã cộng vào quỹ' : nhom ? 'Đã báo ' + r.n + ' người nộp' : 'Chờ thủ quỹ xác nhận'); if (after) after(); });
    });
    draw();
  }

  /* ================= Số dư, chốt tháng, cài đặt ================= */
  function dcSheet(after) {
    const d = D.d, dau = d.moi;
    const s = sheet(dau ? 'Số dư đầu' : 'Điều chỉnh số dư', '<p class="qs-sm">' + (dau ? 'Đếm tiền quỹ đang có (tiền mặt và trong tài khoản) rồi nhập.' : 'Sổ đang ghi <b>' + tien(d.du) + '</b>. Chỉ dùng khi tiền thật khác sổ, app ghi lại 1 dòng điều chỉnh.') + '</p><label class="a3-lb">Tiền đang có</label>' + moneyIn('qdS') + (dau ? '' : '<label class="a3-lb">Lý do</label><textarea class="a3-ta" id="qdL" style="min-height:80px"></textarea>') + '<button type="button" class="a3-btn" data-x style="margin-top:16px">Lưu</button>');
    s.body.querySelector('[data-x]').onclick = e => run(e.currentTarget, async () => { const v = s.body.querySelector('#qdS').value.trim(); if (!v) throw new Error('Nhập số tiền.'); await J('/api/qst/dc', { so: num(v), ly: dau ? '' : s.body.querySelector('#qdL').value }); s.close(); toast('Đã lưu'); after(); });
  }
  function chotSheet(after) {
    const d = D.d, s = sheet('Chốt quỹ tháng ' + (+d.chua.slice(5)), '<p class="qs-sm">Đếm hết tiền quỹ đang có (tiền mặt và trong tài khoản). Sổ đang ghi <b>' + tien(d.du) + '</b>.</p><label class="a3-lb">Tiền đếm được</label>' + moneyIn('qhS') + '<p class="qs-sm" id="qhL" style="margin:8px 4px 0"></p><div id="qhG" hidden><label class="a3-lb">Vì sao lệch</label><textarea class="a3-ta" id="qhN" style="min-height:80px"></textarea></div><button type="button" class="a3-btn" data-x style="margin-top:16px">Chốt tháng</button>');
    const q = x => s.body.querySelector(x);
    q('#qhS').addEventListener('input', () => { const v = q('#qhS').value.trim(), l = num(v) - d.du; q('#qhL').textContent = !v ? '' : l ? (l > 0 ? 'Thừa ' : 'Thiếu ') + tien(Math.abs(l)) + ' so với sổ' : 'Khớp sổ'; q('#qhG').hidden = !v || !l; });
    q('[data-x]').onclick = e => run(e.currentTarget, async () => { const v = q('#qhS').value.trim(); if (!v) throw new Error('Nhập số tiền đếm được.'); await J('/api/qst/chot', { thang: d.chua, dem: num(v), ghi: q('#qhN').value }); s.close(); if (window.UXFX) UXFX.ok('Đã chốt tháng'); after(); });
  }
  function cfgSheet(after) {
    const d = D.d, c = d.cfg, bo = new Set(d.bo), P = d.nguoi.filter(p => !p.pg);
    const s = sheet('Cài đặt Quỹ ST', '<label class="a3-lb" style="margin-top:0">Thủ quỹ (người giữ tiền, xác nhận thu chi)</label><select class="a3-sel" id="qfT"><option value="">Chưa chọn (quản lý làm thay)</option>' + d.nguoi.map(p => '<option value="' + esc(p.n) + '"' + (p.n === d.tq ? ' selected' : '') + '>' + esc(p.ten) + '</option>').join('') + '</select>' +
      '<label class="a3-lb">Tài khoản nhận tiền quỹ (NV thấy khi nộp)</label><input class="a3-in" id="qfS" maxlength="200" autocomplete="off" value="' + esc(c.stk) + '" placeholder="Ngân hàng, số tài khoản, tên">' +
      '<div class="qs-2" style="margin-top:14px"><label><span class="a3-lb">Chi từ mức này phải duyệt</span>' + moneyIn('qfN', c.nguong) + '</label><label><span class="a3-lb">Thuế thưởng mặc định (%)</span><input class="a3-in" id="qfP" inputmode="numeric" value="' + c.thue + '"></label><label><span class="a3-lb">Nộp quỹ trước ngày</span><input class="a3-in" id="qfH" inputmode="numeric" value="' + c.hanNgay + '"></label><label><span class="a3-lb">Nộp hoá đơn trong (ngày)</span><input class="a3-in" id="qfU" inputmode="numeric" value="' + c.ungNgay + '"></label></div>' +
      '<label class="a3-lb">Mục chi (mỗi dòng 1 mục)</label><textarea class="a3-ta" id="qfC" rows="8">' + esc(c.mc.join('\n')) + '</textarea><label class="a3-lb">Mục thu (mỗi dòng 1 mục)</label><textarea class="a3-ta" id="qfM" rows="4">' + esc(c.mt.join('\n')) + '</textarea>' +
      H3('NV trong vòng chia thưởng') + '<div class="a3-chips">' + P.map(p => '<button type="button" class="a3-chip' + (bo.has(p.n) ? '' : ' on') + '" data-p="' + esc(p.n) + '">' + esc(p.ten) + '</button>').join('') + '</div><button type="button" class="a3-btn" data-x style="margin-top:18px">Lưu cài đặt</button>', { full: true });
    const q = x => s.body.querySelector(x), dong = x => q(x).value.split('\n').map(y => y.trim()).filter(Boolean);
    s.body.addEventListener('click', e => {
      const p = e.target.closest('[data-p]'); if (p) { bo.has(p.dataset.p) ? bo.delete(p.dataset.p) : bo.add(p.dataset.p); return p.classList.toggle('on'); }
      const b = e.target.closest('[data-x]'); if (!b) return;
      run(b, async () => { await J('/api/qst/cfg', { tq: q('#qfT').value, stk: q('#qfS').value, nguong: num(q('#qfN').value), thue: num(q('#qfP').value), hanNgay: num(q('#qfH').value), ungNgay: num(q('#qfU').value), mc: dong('#qfC'), mt: dong('#qfM'), bo: [...bo] }); s.close(); toast('Đã lưu cài đặt'); after(); });
    });
  }

  /* ================= Copy ảnh báo cáo ================= */
  let h2c = null;
  const loadH2c = () => h2c = h2c || new Promise((ok, no) => { if (window.html2canvas) return ok(); const e = document.createElement('script'); e.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; e.onload = ok; e.onerror = () => { h2c = null; e.remove(); no(new Error('Không tải được bộ dựng ảnh, kiểm tra mạng')); }; document.head.appendChild(e); });
  async function shot() {
    await loadH2c(); const d = D.d, host = document.createElement('div'); host.className = 'qs-host';
    host.innerHTML = '<div class="qs-sh"><div class="qs-sh1"><b>Quỹ ST tháng ' + (+d.bc.m.slice(5)) + '/' + d.bc.m.slice(0, 4) + '</b><small>ĐMX 07 Lê Văn Hiến' + (d.bc.m === d.ky ? ' · đến ' + dm(d.today) : '') + '</small></div>' + bcHtml(d, 1) + '</div>'; document.body.appendChild(host);
    try {
      try { await Promise.all(['700 15px "Be Vietnam Pro"', '800 20px "Be Vietnam Pro"', '800 18px "Big Shoulders"'].map(f => document.fonts.load(f, 'Đạt 0123'))); } catch (e) {}
      const cv = await window.html2canvas(host.firstElementChild, { scale: 2.5, backgroundColor: '#F2F4F8', logging: false, windowWidth: 820, ignoreElements: n => n.parentNode === document.body && n !== host && !/^(STYLE|LINK)$/.test(n.tagName), onclone: x => x.documentElement.setAttribute('data-theme', 'light') });
      const b = await new Promise(ok => cv.toBlob(ok, 'image/png')); if (!b) throw new Error('Không dựng được ảnh'); return b;
    } finally { host.remove(); }
  }
  function copy(btn) {
    return run(btn, async () => {
      const p = shot(); p.catch(() => {});
      try { if (!navigator.clipboard || typeof ClipboardItem === 'undefined') throw 0; await navigator.clipboard.write([new ClipboardItem({ 'image/png': p })]); toast('Đã copy ảnh, mở nhóm chat rồi Dán', 'ok'); }
      catch (e) { sheet('Nhấn giữ ảnh để sao chép', '<img src="' + URL.createObjectURL(await p) + '" alt="Báo cáo Quỹ ST" style="width:100%;border-radius:14px;display:block;-webkit-touch-callout:default">'); }
    });
  }

  /* ---------- trang Hôm nay: chỉ hiện khi có việc chờ chính người này ---------- */
  function row(x) {
    if (!x) return ''; css(); const g = x.g;
    return '<button type="button" class="qs-row" data-qs-open="' + (g ? g.id : '1') + '"><span class="w">' + ic('cash') + '</span><span class="qs-t"><b>' + (g ? esc(g.viec) + ' ' + tien(g.tien) : 'Quỹ ST · ' + x.n + ' việc chờ bạn') + '</b><small>' + esc(g ? g.muc + (g.viec === 'Nộp quỹ' && g.han ? ' · trước ' + dm(truoc(g.han)) : '') : x.sub) + '</small></span>' + (x.tre ? '<span class="qs-p r">Trễ hạn</span>' : '') + ic('chev', 'ic chev') + '</button>';
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-qs-open]'); if (b) open(b.dataset.qsOpen === '1' ? '' : b.dataset.qsOpen); });
  /** Từ đơn VPP: mở sẵn khoản chi điền số tiền */
  const chiVpp = async pre => { css(); await load(); chiSheet(false, null, pre); };
  window.QST = { open, row, chiVpp, css, run, moneyIn, num, anhBox, anhLoad, anhHtml };   // phần ảnh, ô tiền dùng chung với nhacviec.js
})();
