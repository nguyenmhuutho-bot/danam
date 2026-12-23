/* Kiểm kê (4.28.0, thay GAS "Kiểm kê 1896"): NV xem nhóm được chia + xác nhận hoàn tất · Quản lý: Đang chạy, Tạo kỳ, Danh mục, Lịch sử.
   Máy chủ app/src/kiemke.js (/api/kk*). Lớp CSS đều bắt đầu bằng kk- (không trùng .st, .top của index.html). */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const pad = n => String(n).padStart(2, '0');
  const vn = ms => new Date(ms + 7 * 3600e3).toISOString();
  const today = () => vn(Date.now()).slice(0, 10);
  const dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
  const hanT = ms => vn(ms).slice(11, 16) + ' · ' + dm(vn(ms));
  const at = ms => vn(ms).slice(11, 16) + ' ' + dm(vn(ms));
  const key = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const D = { d: null, skew: 0 };
  const now = () => Date.now() + D.skew;
  const CSS = '<style data-keep id="kkcss">' +
    '.kk-k{border-radius:22px;padding:14px 16px;margin-bottom:12px;color:#fff;background:linear-gradient(140deg,#0B1B3F,#163172);box-shadow:0 14px 28px -18px rgba(11,27,63,.6)}html[data-theme=dark] .kk-k{background:linear-gradient(140deg,#121722,#1B2233);box-shadow:0 0 0 1px rgba(245,195,48,.25)}' +
    '.kk-k small{display:block;font-size:12.5px;font-weight:600;opacity:.85;line-height:1.4}.kk-k .kk-r{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin:6px 0 10px}.kk-k .kk-cd{font:800 34px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;font-variant-numeric:tabular-nums}.kk-k .kk-cd.y{color:#F5C330}.kk-k .kk-cd.r{color:#FB7185}.kk-k .kk-cd.g{color:#34D399}' +
    '.kk-k .kk-n{text-align:right;font:800 26px/1 "Big Shoulders",sans-serif}.kk-k .kk-n i{font-style:normal;font-size:16px;opacity:.7}.kk-b{height:8px;border-radius:5px;background:rgba(255,255,255,.18);overflow:hidden}.kk-b i{display:block;height:100%;border-radius:5px;background:#F5C330;transition:width .6s cubic-bezier(.2,.8,.2,1)}.kk-b i.g{background:#34D399}' +
    '.kk-gi{margin-top:10px;padding:9px 12px;border-radius:13px;background:rgba(255,255,255,.1);font-size:13.5px;font-weight:600;line-height:1.4}' +
    '.kk-h{display:flex;align-items:center;gap:8px;margin:16px 4px 8px}.kk-h h3{flex:1;margin:0;font:800 13px/1.2 "Be Vietnam Pro",sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--a-mut)}.kk-h button,.kk-lk{min-height:44px;padding:0 8px;font-weight:800;font-size:14px;color:var(--a-ink);text-decoration:underline;text-underline-offset:3px}' +
    '.kk-c{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);overflow:hidden;margin-bottom:12px;color:var(--a-ink)}' +
    '.kk-g{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:8px 14px;text-align:left;color:var(--a-ink)}.kk-g+.kk-g,.kk-g+.kk-sub,.kk-sub+.kk-g{border-top:1px solid var(--a-line)}button.kk-g:active{background:var(--a-bsoft)}' +
    '.kk-t{flex:1;min-width:0}.kk-t b{display:block;font-size:15px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}.kk-t small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px;line-height:1.35}' +
    '.kk-ck{flex:0 0 26px;height:26px;border-radius:9px;box-shadow:inset 0 0 0 2px var(--a-mut);display:grid;place-items:center;color:transparent;transition:background-color .15s}.kk-ck .ic{width:17px;height:17px;stroke-width:3}.kk-on .kk-ck{background:#0B1B3F;box-shadow:none;color:#fff}html[data-theme=dark] .kk-on .kk-ck{background:#F5C330;color:#111}.kk-g.kk-ok .kk-ck{background:var(--a-green);box-shadow:none;color:#fff}' +
    '.kk-p{flex:none;padding:4px 9px;border-radius:10px;font-size:12px;font-weight:800;background:var(--a-bsoft);color:var(--a-ink);white-space:nowrap}.kk-p.g{background:var(--a-gsoft);color:var(--a-green)}.kk-p.r{background:var(--a-rsoft);color:var(--a-red)}.kk-p.y{background:#FEF3C7;color:#92400E}html[data-theme=dark] .kk-p.y{background:rgba(245,183,10,.22);color:#FCD34D}' +
    '.kk-sub{padding:9px 14px 7px;font-size:12.5px;font-weight:800;color:var(--a-mut);display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--a-bg)}.kk-sub button{min-height:36px;padding:0 6px;font-weight:800;font-size:13px;color:var(--a-ink);text-decoration:underline;text-underline-offset:3px}' +
    '.kk-bar{position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));padding:14px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--a-bg) 24%);z-index:2}' +
    '.kk-sel{flex:0 0 132px;width:132px;min-height:44px;border:1px solid var(--a-line);border-radius:12px;background:var(--a-card);color:var(--a-ink);font:inherit;font-size:16px;font-weight:700;padding:0 8px}.kk-sel.kk-no{border-color:var(--a-red);color:var(--a-red)}' +
    '.kk-pb{flex:0 0 64px;height:7px;border-radius:5px;background:var(--a-line);overflow:hidden}.kk-pb i{display:block;height:100%;background:#0B1B3F;border-radius:5px}html[data-theme=dark] .kk-pb i{background:#F5C330}.kk-pb i.g{background:var(--a-green)}.kk-pb i.r{background:var(--a-red)}.kk-v{flex:0 0 44px;text-align:right;font:800 18px/1 "Big Shoulders",sans-serif}' +
    '.kk-bs{flex:none;display:flex;gap:6px}.kk-bs .a3-btn{width:auto;min-height:44px;padding:0 12px;font-size:14px;margin:0}@media(max-width:480px){.kk-s{flex-wrap:wrap;padding-bottom:12px}.kk-s .kk-t{flex:1 1 100%}.kk-s .kk-bs{flex:1 1 100%}.kk-s .kk-bs .a3-btn{flex:1}}' +
    '.kk-2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.kk-2 .a3-btn{padding:0 8px;font-size:14px}.kk-2 label{display:block;min-width:0}.kk-2 .a3-in{min-width:0;-webkit-appearance:none;appearance:none}' +
    '.kk-cm{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;padding:14px;margin:12px 0;border-radius:16px;background:var(--a-card);color:var(--a-ink);box-shadow:inset 0 0 0 2px var(--a-line);font-weight:700;font-size:14.5px;line-height:1.45}.kk-cm.kk-on{box-shadow:inset 0 0 0 2px var(--a-green)}.kk-cm.kk-on .kk-ck{background:var(--a-green);color:#fff}' +
    '.kk-dai{max-height:190px;overflow-y:auto}.kk-ul{margin:0;padding:0 0 0 18px;font-size:14px;line-height:1.6}.kk-sm{font-size:13px;color:var(--a-mut);line-height:1.5;margin:0 4px 12px}.kk-ft{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;margin-top:6px}' +
    '.kk-row{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);padding:12px 14px;margin:0 0 14px;color:var(--a-ink)}.kk-row .w{flex:0 0 38px;height:38px;border-radius:12px;display:grid;place-items:center;background:#DDF7F2;color:#0E9F8E}html[data-theme=dark] .kk-row .w{background:rgba(14,159,142,.25);color:#7EE8D8}.kk-row .w .ic{width:20px;height:20px}.kk-row .chev{width:16px;height:16px;opacity:.4}' +
    '</style>';
  const css = () => { if (!document.getElementById('kkcss')) document.head.insertAdjacentHTML('beforeend', CSS); };

  /* ---------- đồng hồ ---------- */
  function cd(han, xongHet) {
    if (xongHet) return ['Đã xong', 'g'];
    let s = Math.floor((han - now()) / 1000); if (s <= 0) { s = -s; const h = Math.floor(s / 3600); return ['Trễ ' + (h >= 48 ? Math.floor(h / 24) + ' ngày' : h ? h + ' giờ' : Math.max(1, Math.floor(s / 60)) + ' phút'), 'r']; }
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return [d ? d + ' ngày ' + h + ' giờ' : pad(h) + ':' + pad(m) + ':' + pad(s % 60), s <= 2 * 3600 ? 'y' : ''];
  }
  const cdHtml = (han, x) => { const c = cd(han, x); return '<span class="kk-cd ' + c[1] + '"' + (x ? '' : ' data-kkcd="' + han + '"') + '>' + c[0] + '</span>'; };
  setInterval(() => document.querySelectorAll('[data-kkcd]').forEach(e => { const c = cd(+e.dataset.kkcd); if (e.textContent !== c[0]) e.textContent = c[0]; if (e.className !== 'kk-cd ' + c[1]) e.className = 'kk-cd ' + c[1]; }), 1000);
  function hero(k, x, t, nhan) {
    return '<div class="kk-k"><small>Kỳ ' + dm(k.ngay) + ' · hạn chót ' + hanT(k.han) + '</small><div class="kk-r">' + cdHtml(k.han, t > 0 && x === t) + '<div class="kk-n">' + x + '<i>/' + t + '</i><small>' + nhan + '</small></div></div>' +
      '<div class="kk-b"><i class="' + (x === t && t ? 'g' : '') + '" style="width:' + (t ? x / t * 100 : 0) + '%"></i></div>' + (k.ghi ? '<div class="kk-gi">' + esc(k.ghi) + '</div>' : '') + '</div>';
  }
  const late = (c, k) => c.xong && c.xong > k.han;
  const pill = (c, k) => c.xong ? '<span class="kk-p ' + (late(c, k) ? 'y' : 'g') + '">' + (late(c, k) ? 'Trễ · ' : '') + at(c.xong) + '</span>' : now() > k.han ? '<span class="kk-p r">Quá hạn</span>' : '';
  const byNg = l => { const o = []; l.forEach(c => { const g = o.find(x => x.n === c.nganh) || (o.push({ n: c.nganh, l: [] }), o[o.length - 1]); g.l.push(c); }); return o; };
  const load = async () => { const d = await J('/api/kk'); D.skew = d.now - Date.now(); return D.d = d; };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const fresh = () => window.B4 && B4.load && B4.load();
  /** Chạy 1 lệnh từ nút: khoá nút, báo lỗi, trả true nếu xong */
  async function run(btn, fn) {
    if (btn && btn.dataset.kkbusy) return false;
    if (btn) { btn.dataset.kkbusy = 1; btn.disabled = true; }
    try { await fn(); return true; } catch (e) { toast(e.message, 'err'); return false; } finally { if (btn) { delete btn.dataset.kkbusy; btn.disabled = false; } }
  }

  /* ================= Nhân viên ================= */
  function doiHtml(k, tap) {
    return k.doi.length ? '<div class="kk-c">' + k.doi.map(x => { const p = x.x / x.t, c = p === 1 ? 'g' : now() > k.han ? 'r' : '';
      return '<' + (tap ? 'button type="button" data-kk="nguoi" data-n="' + esc(x.n) + '"' : 'div') + ' class="kk-g"><span class="kk-t"><b>' + esc(x.n) + (x.n === D.d.me ? ' (bạn)' : '') + '</b></span><span class="kk-pb"><i class="' + c + '" style="width:' + p * 100 + '%"></i></span><span class="kk-v">' + x.x + '/' + x.t + '</span></' + (tap ? 'button' : 'div') + '>'; }).join('') + '</div>' : '';
  }
  function mineHtml(sel) {
    const d = D.d, L = d.ky.map(k => [k, k.chia.filter(c => c.nv === d.me)]).filter(x => x[1].length);
    if (!L.length) return '<div class="a3-empty">' + ic('clip') + 'Hiện chưa có nhóm hàng nào được chia cho bạn.</div>';
    return L.map(([k, l]) => {
      const todo = l.filter(c => !c.xong), done = l.filter(c => c.xong), n = todo.filter(c => sel.has(k.id + '|' + c.ma)).length;
      let h = hero(k, done.length, l.length, 'nhóm của bạn');
      if (todo.length) h += '<div class="kk-h"><h3>Cần kiểm · ' + todo.length + ' nhóm</h3></div><p class="kk-sm">Kiểm xong nhóm nào thì chọn nhóm đó rồi bấm Hoàn tất.</p><div class="kk-c">' +
        byNg(todo).map(g => '<div class="kk-sub">' + esc(g.n || 'Khác') + '</div>' + g.l.map(c => { const on = sel.has(k.id + '|' + c.ma); return '<button type="button" class="kk-g' + (on ? ' kk-on' : '') + '" data-kk="tick" data-k="' + k.id + '|' + esc(c.ma) + '" aria-pressed="' + on + '"><span class="kk-ck">' + ic('check') + '</span><span class="kk-t"><b>' + esc(c.ten) + '</b><small>Mã ' + esc(c.ma) + '</small></span>' + pill(c, k) + '</button>'; }).join('')).join('') + '</div>' +
        '<div class="kk-bar"><button type="button" class="a3-btn" data-kk="done" data-k="' + k.id + '"' + (n ? '' : ' disabled') + '>' + (n ? ic('check') + 'Hoàn tất ' + n + ' nhóm đã chọn' : 'Chọn nhóm đã kiểm xong') + '</button></div>';
      if (done.length) h += '<div class="kk-h"><h3>Đã xong · ' + done.length + ' nhóm</h3></div><div class="kk-c">' + done.map(c => '<div class="kk-g kk-ok"><span class="kk-ck">' + ic('check') + '</span><span class="kk-t"><b>' + esc(c.ten) + '</b><small>Mã ' + esc(c.ma) + '</small></span>' + pill(c, k) + '</div>').join('') + '</div>';
      if (!d.ql && k.doi.length > 1) h += '<div class="kk-h"><h3>Tiến độ cả nhóm · ' + k.x + '/' + k.t + '</h3></div>' + doiHtml(k);
      return h;
    }).join('');
  }
  function mineSheet(after) {
    css();
    const s = A().sheet({ title: 'Kiểm kê', html: '<div class="sk" style="height:160px"></div>', onClose: () => { clearInterval(tm); fresh(); if (typeof after === 'function') after(); } }), sel = new Set();
    const draw = () => {
      const y = s.body.scrollTop, d = D.d;
      s.body.innerHTML = mineHtml(sel) + (!d.ql && d.cu.length ? '<div class="kk-h"><h3>Kỳ trước của bạn</h3></div><div class="kk-c">' + d.cu.map(k => '<div class="kk-g"><span class="kk-t"><b>Kỳ ' + dm(k.ngay) + '</b><small>' + k.t + ' nhóm</small></span>' + (k.x < k.t ? '<span class="kk-p r">' + (k.t - k.x) + ' chưa xong</span>' : k.tre ? '<span class="kk-p y">' + k.tre + ' trễ</span>' : '<span class="kk-p g">Đúng hạn</span>') + '</div>').join('') + '</div>' : '');
      s.body.scrollTop = y;
    };
    const get = () => load().then(draw);
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-kk]'); if (!b) return; const a = b.dataset.kk;
      if (a === 'tick') { sel.has(b.dataset.k) ? sel.delete(b.dataset.k) : sel.add(b.dataset.k); return draw(); }
      const k = D.d.ky.find(x => x.id === b.dataset.k); if (!k) return;
      const l = k.chia.filter(c => c.nv === D.d.me && !c.xong), on = l.filter(c => sel.has(k.id + '|' + c.ma));
      if (a === 'done' && on.length) return confirmDone(k, on, () => { on.forEach(c => sel.delete(k.id + '|' + c.ma)); return get(); });
    });
    get().catch(e => err(s.body, e));
    const tm = setInterval(() => { if (!document.hidden) load().then(draw).catch(() => {}); }, 60000);
    return s;
  }
  function confirmDone(k, l, after) {
    const s = A().sheet({ title: 'Xác nhận hoàn tất', full: false }); let on = false;
    s.body.innerHTML = '<p class="kk-sm">Hoàn tất <b>' + l.length + ' nhóm</b> của kỳ ' + dm(k.ngay) + '. Xác nhận rồi thì bạn <b>không tự huỷ được</b>.' + (now() > k.han ? ' <b style="color:var(--a-red)">Đã quá hạn chót, sẽ ghi trễ hạn.</b>' : '') + '</p>' +
      '<div class="a3c kk-dai"><ul class="kk-ul">' + l.map(c => '<li>' + esc(c.ten) + '</li>').join('') + '</ul></div>' +
      '<div class="a3c"><ul class="kk-ul"><li>Kiểm kỹ, đúng trạng thái, đúng thực tế.</li><li>Thừa/thiếu phải tìm cho ra nguyên nhân.</li><li>Sai số liệu do tắc trách: <b>người kiểm chịu trách nhiệm</b>.</li></ul></div>' +
      '<button type="button" class="kk-cm" aria-pressed="false"><span class="kk-ck">' + ic('check') + '</span><span>Tôi, ' + esc(D.d.me) + ', đã kiểm kỹ, đúng trạng thái, đúng thực tế và chịu hoàn toàn trách nhiệm nếu sai số liệu.</span></button>' +
      '<button type="button" class="a3-btn" data-y disabled>' + ic('check') + 'Xác nhận hoàn tất</button>';
    const y = s.body.querySelector('[data-y]'), cm = s.body.querySelector('.kk-cm');
    cm.onclick = () => { on = !on; cm.classList.toggle('kk-on', on); cm.setAttribute('aria-pressed', on); y.disabled = !on; };
    y.onclick = () => run(y, async () => {
      const r = await J('/api/kk/done', { ky: k.id, ma: l.map(c => c.ma), ok: on });
      s.close(); if (window.UXFX) UXFX.ok(r.tre ? 'Đã ghi nhận (trễ hạn)' : 'Đã hoàn tất ' + r.n + ' nhóm'); else toast('Đã hoàn tất ' + r.n + ' nhóm');
      await after(); fresh();
    });
  }

  /* ================= Quản lý ================= */
  const Q = { gas: '', seg: 'run', cat: null, tao: null, dmq: '' };
  const SEG = [['run', 'Đang chạy'], ['tao', 'Tạo kỳ'], ['dm', 'Danh mục'], ['cu', 'Lịch sử']];
  async function getCat(f) { if (!Q.cat || f) Q.cat = await J('/api/kk/dm'); return Q.cat; }
  const soatOk = c => { const m = /^ok\|(.*)\|(\d+)$/.exec(c.soat || ''); return m ? { by: m[1], at: +m[2] } : null; };
  /** Nhóm app bốc ngẫu nhiên để QL kiểm lại, chỉ hiện khi NV đã xong nhóm đó */
  function soatHtml(k) {
    const all = k.chia.filter(c => c.soat), ra = all.filter(c => c.xong), ok = ra.filter(soatOk).length, cho = all.length - ra.length;
    if (!all.length) return '';
    return '<div class="kk-h"><h3>Kiểm lại ngẫu nhiên · ' + ok + '/' + all.length + '</h3></div><p class="kk-sm">App tự chọn, nhân viên không biết nhóm nào.' + (cho ? ' Còn ' + cho + ' nhóm sẽ hiện khi nhân viên kiểm xong.' : '') + '</p>' +
      (ra.length ? '<div class="kk-c">' + ra.map(c => { const o = soatOk(c), id = ' data-k="' + k.id + '" data-ma="' + esc(c.ma) + '"';
        return '<div class="kk-g' + (o || c.nv === D.d.me ? '' : ' kk-s') + '"><span class="kk-t"><b>' + esc(c.ten) + '</b><small>Mã ' + esc(c.ma) + ' · ' + esc(c.nv) + ' xong ' + at(c.xong) + '</small></span>' + (o ? '<span class="kk-p g">Đúng · ' + esc(short(o.by)) + '</span>' : c.nv === D.d.me ? '<span class="kk-p y">Nhờ người khác</span>' :
          '<span class="kk-bs"><button type="button" class="a3-btn sec" data-kk="soatmo"' + id + '>Mở lại</button><button type="button" class="a3-btn" data-kk="soatok"' + id + '>Đúng</button></span>') + '</div>'; }).join('') + '</div>' : '');
  }
  const conSoat = k => { const n = k.chia.filter(c => c.soat && c.xong && !soatOk(c)).length; return n ? 'Còn ' + n + ' nhóm chưa kiểm lại. ' : ''; };
  function runHtml() {
    const d = D.d;
    if (!d.ky.length) return '<div class="a3-empty">' + ic('clip') + 'Chưa có kỳ kiểm kê nào đang chạy.</div><button type="button" class="a3-btn" data-kk="seg" data-s="tao">' + ic('plus') + 'Tạo kỳ mới</button>';
    return d.ky.map(k => {
      const ch = k.chia.filter(c => !c.nv && !c.xong).length, con = k.t - k.x, id = ' data-k="' + k.id + '"';
      return hero(k, k.x, k.t, 'nhóm đã xong') +
        (ch ? '<div class="kk-c"><div class="kk-g"><span class="kk-t"><b style="color:var(--a-red)">' + ch + ' nhóm chưa chia</b><small>Chia xong khoảng 5 phút, app tự báo từng người.</small></span></div></div>' : '') +
        '<div class="kk-2"><button type="button" class="a3-btn' + (ch ? '' : ' sec') + '" data-kk="auto"' + id + '>Tự chia đều</button><button type="button" class="a3-btn sec" data-kk="nhom"' + id + '>Xem · chia tay</button>' +
        (con && con > ch ? '<button type="button" class="a3-btn sec" data-kk="nhac"' + id + '>' + ic('bellR') + 'Nhắc chưa xong</button>' : '') + '<button type="button" class="a3-btn sec" data-kk="sua"' + id + '>' + ic('gear') + 'Sửa kỳ</button></div>' +
        soatHtml(k) + (k.doi.length ? '<div class="kk-h"><h3>Theo nhân viên</h3></div><div data-kyid="' + k.id + '">' + doiHtml(k, 1) + '</div>' : '') +
        (con ? '' : '<button type="button" class="a3-btn" data-kk="dong"' + id + ' style="margin-bottom:18px">' + ic('check') + 'Đóng kỳ ' + dm(k.ngay) + '</button>');
    }).join('');
  }
  function cuHtml() {
    const l = D.d.cu;
    return (l.length ? '<div class="kk-c">' + l.map(k => '<button type="button" class="kk-g" data-kk="xemcu" data-k="' + k.id + '"><span class="kk-t"><b>Kỳ ' + dm(k.ngay) + '/' + k.ngay.slice(0, 4) + '</b><small>' + k.x + '/' + k.t + ' nhóm' + (k.ghi ? ' · ' + esc(k.ghi) : '') + '</small></span>' + (k.x < k.t ? '<span class="kk-p r">' + (k.t - k.x) + ' chưa xong</span>' : k.tre ? '<span class="kk-p y">' + k.tre + ' trễ</span>' : '<span class="kk-p g">Đúng hạn</span>') + '</button>').join('') + '</div>' : '<div class="a3-empty">' + ic('clip') + 'Chưa có kỳ nào đã đóng.</div>') + (Q.gas ? '<a class="a3-btn sec" href="' + esc(Q.gas) + '" target="_blank" rel="noopener" style="text-decoration:none">Xem kỳ cũ trên trang GAS</a>' : '');
  }
  /** Danh sách tick nhóm ĐANG DÙNG theo ngành (Tạo kỳ, Thêm nhóm). bo = mã đã có, không hiện. Nhóm chưa dùng (~900 nhóm ERP) chỉ tìm ở Danh mục */
  function pickHtml(cat, sel, bo) {
    const l = cat.filter(c => c.dung && !(bo && bo.has(c.ma)));
    return mo => byNg(l).map(g => { const n = g.l.filter(c => sel.has(c.ma)).length, nm = g.n || 'Chưa phân ngành';
      return '<details class="kk-c"' + (mo && mo.has(nm) ? ' open' : '') + ' data-ng="' + esc(nm) + '"><summary class="kk-g" style="list-style:none;cursor:pointer"><span class="kk-t"><b>' + esc(nm) + '</b><small>' + n + '/' + g.l.length + ' nhóm</small></span><button type="button" class="kk-lk" data-kk="ng" data-ma="' + esc(g.l.map(c => c.ma).join(',')) + '">' + (n === g.l.length ? 'Bỏ hết' : 'Chọn hết') + '</button></summary>' +
        g.l.map(c => '<button type="button" class="kk-g' + (sel.has(c.ma) ? ' kk-on' : '') + '" data-kk="pk" data-ma="' + esc(c.ma) + '"><span class="kk-ck">' + ic('check') + '</span><span class="kk-t"><b>' + esc(c.ten) + '</b><small>Mã ' + esc(c.ma) + '</small></span></button>').join('') + '</details>'; }).join('');
  }
  const openNg = el => new Set([...el.querySelectorAll('details[open]')].map(x => x.dataset.ng));
  function pickClick(b, sel) {
    if (b.dataset.kk === 'pk') { const m = b.dataset.ma; sel.has(m) ? sel.delete(m) : sel.add(m); return true; }
    if (b.dataset.kk === 'ng') { const l = b.dataset.ma.split(','), all = l.every(m => sel.has(m)); l.forEach(m => all ? sel.delete(m) : sel.add(m)); return true; }
    return false;
  }
  function taoHtml(mo) {
    const T = Q.tao = Q.tao || { ngay: today(), hn: vn(Date.now() + 864e5).slice(0, 10), hg: '15:00', ghi: '', sel: new Set(Q.cat.filter(c => c.dung).map(c => c.ma)) };
    if (!Q.cat.length) return '<div class="a3-empty">Danh mục đang trống, thêm nhóm hàng trước.</div><button type="button" class="a3-btn" data-kk="seg" data-s="dm">Mở Danh mục</button>';
    const n = Q.cat.filter(c => T.sel.has(c.ma)).length;
    return '<div class="a3c"><label class="a3-lb" for="kkN" style="margin-top:0">Ngày kiểm kê</label><input class="a3-in" type="date" id="kkN" data-f="ngay" value="' + T.ngay + '"><div class="kk-2" style="margin:0"><label><span class="a3-lb">Hạn chót</span><input class="a3-in" type="date" data-f="hn" value="' + T.hn + '"></label><label><span class="a3-lb">Giờ</span><input class="a3-in" type="time" data-f="hg" value="' + T.hg + '"></label></div>' +
      '<label class="a3-lb" for="kkG">Ghi chú (ai cũng thấy)</label><input class="a3-in" id="kkG" data-f="ghi" maxlength="300" placeholder="VD: Huy, Hạnh chốt số" value="' + esc(T.ghi) + '"></div>' +
      '<div class="kk-h"><h3>Nhóm hàng · đã chọn ' + n + '</h3><button type="button" data-kk="bo">' + (n ? 'Bỏ chọn hết' : 'Chọn lại') + '</button></div>' + pickHtml(Q.cat, T.sel)(mo) + '<p class="kk-sm" style="text-align:center">Thiếu nhóm nào? Vào Danh mục gõ tìm rồi bật dùng.</p>' +
      '<div class="kk-bar"><button type="button" class="a3-btn" data-kk="tao"' + (n ? '' : ' disabled') + '>' + ic('plus') + 'Tạo kỳ · ' + n + ' nhóm</button></div>';
  }
  function dmRows() {
    const q = key(Q.dmq).trim(), all = Q.cat.filter(c => q ? key(c.ma + ' ' + c.ten + ' ' + c.nganh + ' ' + c.erp).indexOf(q) >= 0 : c.dung).sort((a, b) => b.dung - a.dung), l = q ? all.slice(0, 80) : all;
    return l.length ? '<div class="kk-c">' + byNg(l).map(g => '<div class="kk-sub">' + esc(g.n || 'Chưa phân ngành') + ' · ' + g.l.length + '</div>' + g.l.map(c => '<button type="button" class="kk-g" data-kk="dms" data-ma="' + esc(c.ma) + '"><span class="kk-t"><b>' + esc(c.ten) + '</b><small>Mã ' + esc(c.ma) + (c.erp ? ' · ' + esc(c.erp) : '') + '</small></span>' + (c.dung ? '<span class="kk-p g">Đang dùng</span>' : '<span class="kk-p">Bật dùng</span>') + '</button>').join('')).join('') + '</div>' + (all.length > l.length ? '<p class="kk-sm" style="text-align:center">Còn ' + (all.length - l.length) + ' nhóm khớp, gõ thêm chữ để thu hẹp.</p>' : '') : '<div class="a3-empty">Không có nhóm nào khớp.</div>';
  }
  const dmHtml = () => '<div class="kk-2"><button type="button" class="a3-btn" data-kk="dmt">' + ic('plus') + 'Thêm nhóm</button><button type="button" class="a3-btn sec" data-kk="dmn">Nạp từ ERP</button></div><p class="kk-sm">' + Q.cat.filter(c => c.dung).length + ' nhóm đang dùng, tick sẵn khi tạo kỳ.' + (n => n ? ' Còn ' + n + ' nhóm ERP chưa dùng, gõ tên hoặc mã để tìm.' : '')(Q.cat.filter(c => !c.dung).length) + '</p>' +
    '<input class="a3-in" id="kkQ" type="search" placeholder="Tìm mã, tên, ngành" value="' + esc(Q.dmq) + '" style="margin-bottom:12px"><div id="kkDm">' + dmRows() + '</div>';

  function qlSheet() {
    css();
    const s = A().sheet({ title: 'Kiểm kê', html: '<div class="sk" style="height:160px"></div>', onClose: () => { clearInterval(tm); fresh(); } });
    let seq = 0;
    const draw = async () => {
      const g = Q.seg, no = ++seq; if (g === 'tao' || g === 'dm') await getCat(); if (no !== seq) return;
      const mo = openNg(s.body), y = s.body.scrollTop, mine = D.d.me && D.d.ky.some(k => k.chia.some(c => c.nv === D.d.me && !c.xong));
      s.body.innerHTML = '<div class="a3-seg">' + SEG.map(x => '<button type="button" data-kk="seg" data-s="' + x[0] + '" class="' + (x[0] === g ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' +
        (mine && g === 'run' ? '<button type="button" class="a3-btn" data-kk="cuatoi" style="margin-bottom:12px">Nhóm được chia cho bạn</button>' : '') +
        (g === 'run' ? runHtml() : g === 'tao' ? taoHtml(mo) : g === 'dm' ? dmHtml() : cuHtml());
      s.body.scrollTop = y;
    };
    const get = () => load().then(draw), redo = () => get().catch(e => toast(e.message, 'err'));
    s.body.addEventListener('input', e => {
      const t = e.target; if (t.dataset.f && Q.tao) Q.tao[t.dataset.f] = t.value;
      if (t.id === 'kkQ') { Q.dmq = t.value; s.body.querySelector('#kkDm').innerHTML = dmRows(); }
    });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-kk]'); if (!b) return; const a = b.dataset.kk, k = D.d.ky.find(x => x.id === (b.dataset.k || (b.closest('[data-kyid]') || { dataset: {} }).dataset.kyid));
      if (a === 'seg') { Q.seg = b.dataset.s; s.body.scrollTop = 0; return draw().catch(er => toast(er.message, 'err')); }
      if (a === 'cuatoi') return mineSheet(redo);
      if (a === 'ng' || a === 'pk') { e.preventDefault(); if (pickClick(b, Q.tao.sel)) draw(); return; }
      if (a === 'bo') { const T = Q.tao; if (Q.cat.some(c => T.sel.has(c.ma))) T.sel.clear(); else Q.cat.forEach(c => c.dung && T.sel.add(c.ma)); return draw(); }
      if (a === 'tao') { const T = Q.tao; return run(b, async () => { const r = await J('/api/kk/tao', { ngay: T.ngay, hanNgay: T.hn, hanGio: T.hg, ghi: T.ghi, nhom: Q.cat.filter(c => T.sel.has(c.ma)).map(c => c.ma) }); Q.tao = null; Q.seg = 'run'; s.body.scrollTop = 0; await get(); toast('Đã tạo kỳ ' + r.n + ' nhóm, giờ chia cho nhân viên'); }); }
      if (a === 'xemcu') return run(b, async () => nhomSheet(await J('/api/kk/ky?id=' + encodeURIComponent(b.dataset.k)), '', redo));
      if (a === 'dmt') return dmEdit(null, redoCat); if (a === 'dms') return dmEdit(Q.cat.find(c => c.ma === b.dataset.ma), redoCat); if (a === 'dmn') return dmNhap(redoCat);
      if (!k) return;
      if (a === 'auto') return autoSheet(k, redo);
      if (a === 'soatok') return run(b, async () => { await J('/api/kk/soat', { ky: k.id, ma: b.dataset.ma }); await get(); toast('Đã ghi: kiểm lại đúng'); });
      if (a === 'soatmo') { const c = k.chia.find(x => x.ma === b.dataset.ma); if (await askMo(c)) run(b, async () => { await J('/api/kk/mo', { ky: k.id, ma: c.ma }); await get(); toast('Đã mở lại, báo ' + short(c.nv)); }); return; }
      if (a === 'nhom') return nhomSheet(k, k.chia.some(c => !c.nv && !c.xong) ? 'chua' : '', redo);
      if (a === 'nguoi') return nhomSheet(k, '@' + b.dataset.n, redo);
      if (a === 'sua') return suaSheet(k, redo);
      if (a === 'nhac') { const n = k.doi.filter(x => x.x < x.t).length; if (await window.ask({ icon: '🔔', t: 'Nhắc ' + n + ' người chưa kiểm xong?', d: k.doi.filter(x => x.x < x.t).map(x => x.n + ' (còn ' + (x.t - x.x) + ')').join(', '), ok: 'Gửi nhắc' })) run(b, async () => { const r = await J('/api/kk/nhac', { ky: k.id }); toast('Đã nhắc ' + r.n + ' người'); }); return; }
      if (a === 'dong') { if (await window.ask({ icon: '✅', t: 'Đóng kỳ ' + dm(k.ngay) + '?', d: conSoat(k) + 'Kỳ chuyển sang Lịch sử, mở lại được khi cần.', ok: 'Đóng kỳ' })) run(b, async () => { await J('/api/kk/ky', { ky: k.id, dong: true }); await get(); toast('Đã đóng kỳ'); }); }
    });
    const redoCat = () => { const cu = new Set((Q.cat || []).filter(c => c.dung).map(c => c.ma)); return getCat(1).then(() => { const T = Q.tao; if (T) Q.cat.forEach(c => { if (!c.dung) T.sel.delete(c.ma); else if (!cu.has(c.ma)) T.sel.add(c.ma); }); return draw(); }).catch(e => toast(e.message, 'err')); };
    get().catch(e => err(s.body, e));
    J('/api/links').then(r => { Q.gas = r.kk || ''; }).catch(() => {});
    const tm = setInterval(() => { if (!document.hidden && Q.seg === 'run') load().then(draw).catch(() => {}); }, 60000);
    return s;
  }

  /** Danh sách nhóm của 1 kỳ: chia tay, mở lại, xem lịch sử. loc: '' | chua | con | xong | @tên */
  function nhomSheet(k, loc, after) {
    css();
    let ch = 0, names = null;
    const s = A().sheet({ title: 'Kỳ ' + dm(k.ngay) + ' · ' + k.t + ' nhóm', html: '<div class="sk" style="height:160px"></div>', onClose: () => { if (ch) after(); } });
    const ok = c => !loc ? true : loc === 'chua' ? !c.nv : loc === 'con' ? !c.xong : loc === 'xong' ? !!c.xong : c.nv === loc.slice(1);
    const again = async () => { ch = 1; k = await J('/api/kk/ky?id=' + encodeURIComponent(k.id)); draw(); };
    const draw = () => {
      const l = k.chia.filter(ok), y = s.body.scrollTop, ed = !k.dong, one = loc[0] === '@' && k.doi.find(x => x.n === loc.slice(1));
      const chip = (v, t) => '<button type="button" class="a3-chip' + (loc === v ? ' on' : '') + '" data-kk="loc" data-v="' + esc(v) + '">' + esc(t) + '</button>';
      s.body.innerHTML = '<div class="a3-chips" style="margin:2px 2px 12px">' + chip('', 'Tất cả ' + k.t) + (k.chia.some(c => !c.nv) ? chip('chua', 'Chưa chia ' + k.chia.filter(c => !c.nv).length) : '') + chip('con', 'Chưa xong ' + (k.t - k.x)) + chip('xong', 'Đã xong ' + k.x) + (one ? chip(loc, one.n + ' ' + one.x + '/' + one.t) : '') + '</div>' +
        (one && one.x < one.t && ed ? '<div class="kk-2"><button type="button" class="a3-btn sec" data-kk="nhac1">' + ic('bellR') + 'Nhắc ' + esc(short(one.n)) + '</button><button type="button" class="a3-btn" data-kk="chuyen">Chuyển ' + (one.t - one.x) + ' nhóm</button></div>' : '') +
        (k.dong ? '<button type="button" class="a3-btn sec" data-kk="molai" style="margin-bottom:12px">Mở lại kỳ này</button>' : '') +
        (l.length ? '<div class="kk-c">' + byNg(l).map(g => '<div class="kk-sub"><span>' + esc(g.n || 'Khác') + ' · ' + g.l.length + '</span></div>' + g.l.map(c => '<div class="kk-g"><button type="button" class="kk-t" style="text-align:left;color:inherit" data-kk="ls" data-ma="' + esc(c.ma) + '"><b>' + esc(c.ten) + '</b><small>Mã ' + esc(c.ma) + (c.xong || !ed ? ' · ' + esc(c.nv || 'chưa chia') : '') + '</small></button>' +
          (c.xong || !ed ? pill(c, k) || '<span class="kk-p r">Chưa xong</span>' : '<select class="kk-sel' + (c.nv ? '' : ' kk-no') + '" data-ma="' + esc(c.ma) + '" aria-label="Người kiểm ' + esc(c.ten) + '"><option value="">Chưa chia</option>' + names.map(x => '<option value="' + esc(x.n) + '"' + (x.n === c.nv ? ' selected' : '') + '>' + esc(x.n + (x.off ? ' · nghỉ' : '')) + '</option>').join('') + (c.nv && !names.some(x => x.n === c.nv) ? '<option selected value="' + esc(c.nv) + '">' + esc(c.nv) + '</option>' : '') + '</select>') + '</div>').join('')).join('') + '</div>' : '<div class="a3-empty">Không có nhóm nào.</div>');
      s.body.scrollTop = y;
    };
    s.body.addEventListener('change', async e => {
      const t = e.target; if (!t.classList.contains('kk-sel')) return; t.disabled = true;
      try { await J('/api/kk/chia', { ky: k.id, map: { [t.dataset.ma]: t.value } }); ch = 1; const c = k.chia.find(x => x.ma === t.dataset.ma); c.nv = t.value; t.classList.toggle('kk-no', !t.value); }
      catch (er) { toast(er.message, 'err'); again().catch(() => {}); }
      t.disabled = false;
    });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-kk]'); if (!b) return; const a = b.dataset.kk;
      if (a === 'loc') { loc = b.dataset.v; s.body.scrollTop = 0; if (ch) return again().catch(er => toast(er.message, 'err')); return draw(); }
      if (a === 'chuyen') { const tu = loc.slice(1); return autoSheet(k, async () => { await again(); if (!k.doi.some(x => x.n === tu)) { loc = ''; draw(); } }, tu); }
      if (a === 'nhac1') return run(b, async () => { await J('/api/kk/nhac', { ky: k.id, nv: loc.slice(1) }); toast('Đã nhắc ' + loc.slice(1)); });
      if (a === 'molai') return run(b, async () => { await J('/api/kk/ky', { ky: k.id, dong: false }); Q.seg = 'run'; ch = 1; s.close(); toast('Đã mở lại kỳ'); });
      if (a === 'ls') { const c = k.chia.find(x => x.ma === b.dataset.ma); return lsSheet(k, c, again); }
    });
    (k.dong ? Promise.resolve([]) : J('/api/kk/nv?ky=' + encodeURIComponent(k.id))).then(r => { names = r; draw(); }).catch(e => err(s.body, e));
  }
  const askMo = c => window.ask({ icon: '↩️', t: 'Mở lại "' + c.ten + '"?', d: c.nv + ' sẽ nhận tin và phải kiểm, xác nhận lại.', ok: 'Mở lại' });
  function lsSheet(k, c, after) {
    const s = A().sheet({ title: c.ten, full: false, html: '<div class="a3c"><b>' + esc(c.nv || 'Chưa chia') + '</b><p class="a3-mu" style="margin:4px 0 0">' + (c.xong ? esc(c.xn) : 'Chưa hoàn tất · hạn ' + hanT(k.han)) + '</p></div>' +
      (c.ls ? '<div class="kk-h"><h3>Lịch sử</h3></div><div class="a3c a3-mu" style="white-space:pre-line;line-height:1.6">' + esc(c.ls) + '</div>' : '') +
      (k.dong ? '' : c.xong ? '<button type="button" class="a3-btn sec" data-x="mo">Mở lại để kiểm lại</button>' : '<button type="button" class="a3-btn sec" data-x="bo">Bỏ nhóm này khỏi kỳ</button>') });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]'); if (!b) return; const mo = b.dataset.x === 'mo';
      if (!(await (mo ? askMo(c) : window.ask({ icon: '🗑', t: 'Bỏ "' + c.ten + '" khỏi kỳ?', ok: 'Bỏ nhóm', danger: true })))) return;
      run(b, async () => { await J(mo ? '/api/kk/mo' : '/api/kk/ky', mo ? { ky: k.id, ma: c.ma } : { ky: k.id, bo: [c.ma] }); s.close(); await after(); toast(mo ? 'Đã mở lại' : 'Đã bỏ nhóm'); });
    });
  }
  /** Tự chia đều · tu = tên người cần chuyển hết nhóm chưa xong sang người khác */
  function autoSheet(k, after, tu) {
    const s = A().sheet({ title: tu ? 'Chuyển nhóm của ' + short(tu) : 'Tự chia đều', full: false, html: '<div class="sk" style="height:160px"></div>' }), sel = new Set(tu ? [] : k.doi.map(x => x.n)); let L = [], reset = false;
    const draw = () => {
      const free = k.chia.filter(c => !c.xong && (tu ? c.nv === tu : reset || !c.nv)).length, chip = x => '<button type="button" class="a3-chip' + (sel.has(x.n) ? ' on' : '') + '" data-n="' + esc(x.n) + '" aria-pressed="' + sel.has(x.n) + '">' + esc(x.n) + (x.off ? ' · nghỉ' : '') + '</button>';
      const nv = L.filter(x => !x.pg), pg = L.filter(x => x.pg), da = !tu && k.chia.some(c => c.nv && !c.xong);
      s.body.innerHTML = '<p class="kk-sm">' + (tu ? 'Chọn người nhận. Nhóm ' + esc(short(tu)) + ' đã xong giữ nguyên, ai đang ít nhóm sẽ nhận nhiều hơn.' : 'Chọn người tham gia. App chia số nhóm gần bằng nhau, nhóm cùng ngành đi liền cho 1 người.') + '</p><div class="kk-h"><h3>Nhân viên · đã chọn ' + sel.size + '</h3><button type="button" data-all="1">' + (nv.every(x => x.off || sel.has(x.n)) ? 'Bỏ chọn' : 'Chọn hết NV') + '</button></div><div class="a3-chips">' + nv.map(chip).join('') + '</div>' +
        (pg.length ? '<div class="kk-h"><h3>PG</h3></div><div class="a3-chips">' + pg.map(chip).join('') + '</div>' : '') +
        (da ? '<button type="button" class="kk-cm' + (reset ? ' kk-on' : '') + '" data-rs="1" aria-pressed="' + reset + '"><span class="kk-ck">' + ic('check') + '</span><span>Chia lại cả nhóm đã chia (trừ nhóm đã hoàn tất)</span></button>' : '') +
        '<button type="button" class="a3-btn" data-kkgo="1" style="margin-top:14px"' + (sel.size && free ? '' : ' disabled') + '>' + (!free ? 'Không còn nhóm chưa ' + (tu ? 'xong' : 'chia') : tu && !sel.size ? 'Chọn người nhận' : (tu ? 'Chuyển ' : 'Chia ') + free + ' nhóm cho ' + sel.size + ' người') + '</button>';
    };
    s.body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n) { sel.has(b.dataset.n) ? sel.delete(b.dataset.n) : sel.add(b.dataset.n); return draw(); }
      if (b.dataset.all) { const nv = L.filter(x => !x.pg && !x.off), a = nv.every(x => sel.has(x.n)); if (a) sel.clear(); else nv.forEach(x => sel.add(x.n)); return draw(); }
      if (b.dataset.rs) { reset = !reset; return draw(); }
      if (b.dataset.kkgo) return run(b, async () => { const names = L.map(x => x.n).filter(n => sel.has(n)), r = await J(tu ? '/api/kk/chuyen' : '/api/kk/auto', tu ? { ky: k.id, tu, den: names } : { ky: k.id, names, reset }); s.close(); await after(); toast('Đã ' + (tu ? 'chuyển ' : 'chia ') + r.n + ' nhóm'); });
    });
    J('/api/kk/nv?ky=' + encodeURIComponent(k.id)).then(r => { L = r.filter(x => x.n !== tu); [...sel].forEach(n => { if (!r.some(x => x.n === n)) sel.delete(n); }); draw(); }).catch(e => err(s.body, e));
  }
  function suaSheet(k, after) {
    const s = A().sheet({ title: 'Sửa kỳ ' + dm(k.ngay), full: false, html: '<div class="a3c"><div class="kk-2" style="margin:0"><label><span class="a3-lb" style="margin-top:0">Hạn chót</span><input class="a3-in" type="date" id="ksD" value="' + vn(k.han).slice(0, 10) + '"></label><label><span class="a3-lb" style="margin-top:0">Giờ</span><input class="a3-in" type="time" id="ksT" value="' + vn(k.han).slice(11, 16) + '"></label></div>' +
      '<label class="a3-lb" for="ksG">Ghi chú</label><input class="a3-in" id="ksG" maxlength="300" value="' + esc(k.ghi) + '"><button type="button" class="a3-btn" data-x="luu" style="margin-top:12px">Lưu</button></div>' +
      '<button type="button" class="a3-btn sec" data-x="them" style="margin-bottom:8px">' + ic('plus') + 'Thêm nhóm hàng</button><button type="button" class="a3-btn sec" data-x="dong" style="margin-bottom:8px">Đóng kỳ</button><button type="button" class="a3-btn red" data-x="xoa">Xoá kỳ</button>' });
    const v = i => s.body.querySelector(i).value;
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
      if (x === 'luu') return run(b, async () => { await J('/api/kk/ky', { ky: k.id, hanNgay: v('#ksD'), hanGio: v('#ksT'), ghi: v('#ksG') }); s.close(); await after(); toast('Đã lưu'); });
      if (x === 'them') { s.close(); setTimeout(() => themSheet(k, after), 150); return; }   // chờ history.back của bảng vừa đóng, không thì bảng mới bị đóng theo
      if (!(await window.ask(x === 'dong' ? { icon: '📦', t: 'Đóng kỳ ' + dm(k.ngay) + '?', d: conSoat(k) + (k.x < k.t ? 'Còn ' + (k.t - k.x) + ' nhóm chưa xong. Đóng rồi nhân viên không xác nhận được nữa.' : 'Kỳ chuyển sang Lịch sử.'), ok: 'Đóng kỳ' } : { icon: '🗑', t: 'Xoá hẳn kỳ ' + dm(k.ngay) + '?', d: 'Mất toàn bộ phần chia và xác nhận của ' + k.t + ' nhóm, không lấy lại được.', ok: 'Xoá kỳ', danger: true }))) return;
      run(b, async () => { await J('/api/kk/ky', x === 'dong' ? { ky: k.id, dong: true } : { ky: k.id, xoa: true }); s.close(); await after(); toast(x === 'dong' ? 'Đã đóng kỳ' : 'Đã xoá kỳ'); });
    });
  }
  function themSheet(k, after) {
    const s = A().sheet({ title: 'Thêm nhóm hàng', html: '<div class="sk" style="height:160px"></div>' }), sel = new Set(), bo = new Set(k.chia.map(c => c.ma));
    const draw = () => { const mo = openNg(s.body), y = s.body.scrollTop, h = pickHtml(Q.cat, sel, bo)(mo); s.body.innerHTML = h ? h + '<div class="kk-bar"><button type="button" class="a3-btn" data-kkgo="1"' + (sel.size ? '' : ' disabled') + '>Thêm ' + (sel.size || '') + ' nhóm vào kỳ</button></div>' : '<div class="a3-empty">Kỳ này đã có đủ mọi nhóm đang dùng. Nhóm khác: vào Danh mục gõ tìm rồi bật dùng.</div>'; s.body.scrollTop = y; };
    s.body.addEventListener('click', e => {
      const g = e.target.closest('[data-kkgo]'); if (g) return run(g, async () => { await J('/api/kk/ky', { ky: k.id, them: [...sel] }); s.close(); await after(); toast('Đã thêm ' + sel.size + ' nhóm'); });
      const b = e.target.closest('[data-kk]'); if (b) { e.preventDefault(); if (pickClick(b, sel)) draw(); }
    });
    getCat().then(draw).catch(e => err(s.body, e));
  }

  /* ---------- danh mục ---------- */
  function dmEdit(c, after) {
    const uniq = l => [...new Set(l.map(x => x.nganh).filter(Boolean))], ngs = uniq(Q.cat.filter(x => x.dung || x === c)), ngAll = uniq(Q.cat);
    const s = A().sheet({ title: c ? (c.dung ? 'Sửa nhóm ' : 'Bật dùng nhóm ') + c.ma : 'Thêm nhóm hàng', full: false, html: '<div class="a3c"><label class="a3-lb" for="kdM" style="margin-top:0">Mã nhóm (theo ERP)</label><input class="a3-in" id="kdM" inputmode="numeric" value="' + esc(c ? c.ma : '') + '"' + (c ? ' readonly' : '') + '><label class="a3-lb" for="kdT">Tên nhóm</label><input class="a3-in" id="kdT" value="' + esc(c ? c.ten : '') + '">' +
      '<label class="a3-lb" for="kdN">Ngành</label><input class="a3-in" id="kdN" list="kdL" value="' + esc(c ? c.nganh : '') + '"><datalist id="kdL">' + ngAll.map(n => '<option value="' + esc(n) + '">').join('') + '</datalist><div class="a3-chips kk-dai" style="margin-top:8px">' + ngs.map(n => '<button type="button" class="a3-chip" data-ng="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>' +
      (c && c.dung ? '<label class="a3-row" style="margin-top:14px;min-height:44px"><span class="f1"><b>Đang dùng</b><br><small class="a3-mu">Tick sẵn khi tạo kỳ mới</small></span><input type="checkbox" class="a3-sw" id="kdD" checked></label>' : '') + '<button type="button" class="a3-btn" data-x="luu" style="margin-top:12px">' + (c && !c.dung ? 'Bật dùng nhóm này' : 'Lưu') + '</button></div>' +
      (c ? '<button type="button" class="a3-btn sec" data-x="xoa">Xoá khỏi danh mục</button>' : '') });
    const v = i => s.body.querySelector(i).value;
    s.body.addEventListener('click', async e => {
      const g = e.target.closest('[data-ng]'); if (g) { s.body.querySelector('#kdN').value = g.dataset.ng; return; }
      const b = e.target.closest('[data-x]'); if (!b) return;
      if (b.dataset.x === 'xoa' && !(await window.ask({ icon: '🗑', t: 'Xoá "' + c.ten + '" khỏi danh mục?', d: 'Các kỳ đã tạo không bị ảnh hưởng.', ok: 'Xoá', danger: true }))) return;
      run(b, async () => { const o = { ma: v('#kdM'), ten: v('#kdT'), nganh: v('#kdN') }; await J('/api/kk/dm', b.dataset.x === 'xoa' ? { xoa: c.ma } : c ? { sua: Object.assign(o, { dung: c.dung ? s.body.querySelector('#kdD').checked : true }) } : { them: o }); s.close(); await after(); toast('Đã lưu danh mục'); });
    });
  }
  /** Kết quả copy từ script "ERP - Lấy nhóm hàng" → [{ma, ten, nganh, erp}] (tự tìm cột ngành nếu ERP có kèm) */
  function docErp(txt, cat) {
    let j; try { j = JSON.parse(txt); } catch (e) { throw new Error('Nội dung dán chưa đúng, copy lại từ khung trên ERP.'); }
    const ds = j && j.nhom && Array.isArray(j.nhom.ds) ? j.nhom.ds : null; if (!ds || !ds.length) throw new Error('Chưa có Nhóm hàng trong nội dung dán. Dò ô Nhóm hàng rồi copy lại.');
    const ng = new Map(((j.nganh && j.nganh.ds) || []).map(x => [String(x.ma), String(x.ten)])), dem = {};
    ds.forEach(x => Object.keys(x.goc || {}).forEach(k => { const v = String(x.goc[k]); if (v !== String(x.ma) && ng.has(v)) dem[k] = (dem[k] || 0) + 1; }));
    const cot = Object.keys(dem).sort((a, b) => dem[b] - dem[a])[0], co = cot && dem[cot] >= ds.length * .8 ? cot : null;
    const tat = {}; cat.forEach(c => { const m = /^(\S+) - /.exec(c.erp || ''); if (m && c.nganh) tat[m[1]] = c.nganh; });   // mã ngành ERP → tên ngắn đang dùng (CE, ĐGD…)
    return { du: !!j.nhom.du, l: ds.map(x => { const n = co ? String(x.goc[co]) : ''; return { ma: String(x.ma), ten: x.ten, nganh: n ? tat[n] || ng.get(n) : '', erp: n ? n + ' - ' + ng.get(n) : '' }; }) };
  }
  function dmNhap(after) {
    const s = A().sheet({ title: 'Nạp nhóm hàng từ ERP', full: false, html: '<p class="kk-sm">Trên máy tính, mở trang Kết quả chênh lệch kiểm kê, bấm Copy kết quả trong khung "Danh mục ERP · 58250" rồi dán vào đây. Nhóm mới vào mục Chưa dùng, nhóm đang dùng giữ nguyên ngành.</p><textarea class="a3-ta" id="kdP" rows="5" placeholder="Dán vào đây"></textarea><button type="button" class="a3-btn" data-x="1" style="margin-top:12px">Nạp danh mục</button>' });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      run(b, async () => {
        const r0 = docErp(s.body.querySelector('#kdP').value, Q.cat), r = await J('/api/kk/dm', { nhap: r0.l }); await after();
        s.body.innerHTML = '<div class="a3c"><b>Thêm ' + r.moi + ' nhóm mới' + (r.doiTen ? ', đổi tên ' + r.doiTen + ' nhóm' : '') + (r.off ? ', bỏ ' + r.off + ' nhóm OFF' : '') + '</b><p class="a3-mu" style="margin:6px 0 0">ERP có ' + r0.l.length + ' nhóm.' + (r0.du ? '' : ' Lần dò này chưa đủ, nên dò lại.') + ' Gõ tìm nhóm cần kiểm rồi bật dùng.</p></div>' + (r0.du && r.thieu.length ? '<div class="a3c"><b>' + r.thieu.length + ' nhóm đang dùng không thấy trong ERP</b><p class="a3-mu" style="margin:6px 0 0">' + esc(r.thieu.join(', ')) + '</p></div>' : '');
      });
    });
  }

  /* ---------- trang Hôm nay ---------- */
  function row(l) {
    css(); const ql = (window.ME || {}).level >= 2;
    return (l || []).map(k => {
      const x = ql ? k.x : k.mx, t = ql ? k.t : k.mt, het = x === t, c = cd(k.han, het);
      return '<button type="button" class="kk-row" data-kk-open="1"><span class="w">' + ic('clip') + '</span><span class="kk-t"><b>Kiểm kê' + (ql ? ' · ' + x + '/' + t + ' nhóm xong' : het ? ' · đã xong ' + t + ' nhóm' : ' · còn ' + (t - x) + '/' + t + ' nhóm') + '</b><small>Hạn ' + hanT(k.han) + (ql && k.ch ? ' · ' + k.ch + ' nhóm chưa chia' : '') + (ql && k.sl ? ' · ' + k.sl + ' nhóm chờ kiểm lại' : '') + '</small></span>' +
        '<span class="kk-p ' + ({ g: 'g', r: 'r', y: 'y' }[c[1]] || '') + '">' + (het ? 'Xong' : c[1] === 'r' ? c[0] : now() > k.han - 864e5 ? 'Sắp tới hạn' : 'Đang chạy') + '</span>' + ic('chev', 'ic chev') + '</button>';
    }).join('');
  }
  const open = () => (window.ME || {}).level >= 2 ? qlSheet() : mineSheet();
  document.addEventListener('click', e => { if (e.target.closest('[data-kk-open]')) open(); });
  window.KK = { open, row, docErp };
})();
