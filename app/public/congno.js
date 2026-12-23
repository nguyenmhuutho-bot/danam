/* Công nợ (4.40.0): đơn đã xuất mà chưa thu đủ tiền, app tự đọc từ sheet công nợ hệ thống; NV thu xong phải nộp ảnh bill. Máy chủ app/src/congno.js (/api/cn*).
   Dùng lại CSS qs- + ô ảnh của quyst.js (window.QST); CSS riêng bắt đầu bằng cn5-. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const vn = ms => new Date(ms + 7 * 3600e3).toISOString(), dm = ms => vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7), hm = ms => vn(ms).slice(11, 16);
  const tien = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ';
  const lau = ms => { const h = Math.max(1, Math.floor(ms / 36e5)); return h < 24 ? h + ' giờ' : Math.floor(h / 24) + ' ngày'; };
  const CSS = '<style data-keep id="cn5css">' +
    '.cn5-i{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:#FEE2E2;color:#DC2626}.cn5-i .ic{width:20px;height:20px}html[data-theme=dark] .cn5-i{background:rgba(220,38,38,.32);color:#FCA5A5}' +
    '.cn5-3{display:grid;grid-template-columns:1fr 1fr 1.5fr;gap:8px;text-align:center}.cn5-3 b{display:block;font:800 34px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif;white-space:nowrap}.cn5-3 span{font-size:12.5px;font-weight:600;opacity:.85}.cn5-3 .r b{color:#FF9DAE}.cn5-3 .y b{color:#F5C330}' +
    '.cn5-s{margin:12px 0 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.16);font-size:13px;font-weight:600;line-height:1.45;opacity:.9}' +
    '.cn5-n{margin:0 0 12px;padding:12px 14px;border-radius:16px;background:var(--a-bsoft);color:var(--a-ink);font-size:14px;line-height:1.5}.cn5-n b{font-weight:800}.cn5-n.r{background:var(--a-rsoft);color:var(--a-red)}' +
    '.cn5-ck{display:inline-block;padding:8px 0;margin:-8px 0;font-weight:800;text-decoration:underline;text-underline-offset:3px;color:var(--a-ink)}' +
    '.cn5-b{display:flex;gap:8px;margin:0 0 4px}.cn5-b .a3-btn{flex:1;padding:0 8px}' +
    '.qs-row.cn5-r{box-shadow:inset 0 0 0 2px var(--a-red),var(--a-sh)}' +
    '</style>';
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('cn5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const fresh = () => window.B4 && B4.load && B4.load();
  const box = l => '<div class="qs-c">' + l.join('') + '</div>';
  const H3 = t => '<div class="qs-h"><h3>' + t + '</h3></div>';
  const qua = (v, t) => v.st === 'mo' && !v.het && t >= v.han;

  function pill(v, t) {
    const [c, s] = v.st === 'xong' ? ['g', 'Xong'] : v.st === 'bo' ? ['', 'Thôi theo dõi'] : v.st === 'bill' ? ['g', 'Đã nộp bill'] : v.het ? ['y', 'Thiếu bill'] : t >= v.han ? ['r', 'Quá hạn ' + lau(t - v.han)] : ['y', 'Còn ' + lau(v.han - t)];
    return '<span class="qs-p ' + c + '">' + s + '</span>';
  }
  function vRow(v, t, nv) {
    const s = [nv ? v.khach : '', '…\u2060' + v.mdh.slice(-6), v.xuat ? 'xuất ' + dm(v.xuat) : ''].filter(Boolean).join(' · ');
    return '<button type="button" class="qs-g" data-cn="don" data-id="' + esc(v.mdh) + '"><span class="qs-t"><b>' + esc(nv ? (v.nv || v.nvt || 'Chưa rõ NV giao') : v.khach || v.mdh) + '</b><small>' + esc(s) + '</small></span><span class="qs-r"><span class="qs-v' + (qua(v, t) ? ' r' : '') + '">' + tien(v.no) + '</span>' + pill(v, t) + '</span></button>';
  }

  /* ================= Màn chính ================= */
  let MAIN = null, D = null;
  const load = async () => { D = await J('/api/cn'); };
  const reload = () => load().then(() => MAIN && MAIN.draw()).catch(e => toast(e.message, 'err'));
  async function open(id) {
    css();
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { await reload(); if (id) donSheet(id, reload); return; }
    const s = A().sheet({ title: 'Công nợ', html: '<div class="sk" style="height:150px"></div>', onClose: () => { if (MAIN === s) MAIN = null; fresh(); } });
    MAIN = s; s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = mainHtml(D); s.body.scrollTop = y; };
    s.body.addEventListener('click', click);
    if (id) donSheet(id, reload);
    try { await load(); s.draw(); } catch (e) { err(s.body, e); }
  }
  const cat = d => { const t = d.now; return [['Quá 24 giờ', d.ds.filter(v => qua(v, t))], ['Đang nợ', d.ds.filter(v => v.st === 'mo' && !v.het && !qua(v, t))], ['Đã hết nợ, còn thiếu bill', d.ds.filter(v => v.st === 'mo' && v.het)], ['Đã nộp bill, chờ sheet xác nhận', d.ds.filter(v => v.st === 'bill')]]; };
  function mainHtml(d) {
    const G = cat(d), no = G[0][1].concat(G[1][1]), t = d.now;
    if (d.ql && !d.link) return '<div class="a3-empty">' + ic('bill') + 'Chưa có link sheet công nợ.</div><button type="button" class="a3-btn" data-cn="link">Dán link sheet</button>';
    return (d.ql ? '<div class="qs-k"><div class="cn5-3"><div><b>' + no.length + '</b><span>Đơn còn nợ</span></div><div class="' + (G[0][1].length ? 'r' : '') + '"><b>' + G[0][1].length + '</b><span>Quá 24 giờ</span></div><div class="y"><b>' + tien(no.reduce((a, v) => a + v.no, 0)) + '</b><span>Tổng tiền</span></div></div>' +
      '<p class="cn5-s">' + (d.ts ? 'Sheet cập nhật ' + hm(d.ts) + ' ngày ' + dm(d.ts) : 'Chưa đọc được sheet') + '</p></div>' : '') +
      (d.err ? '<div class="cn5-n r">Lần đọc gần nhất bị lỗi: ' + esc(d.err) + '</div>' : '') +
      (!d.ql && no.length ? '<div class="cn5-n">Thu tiền xong, mở đơn rồi nộp <b>ảnh bill</b>. Quá 24 giờ từ lúc xuất là app báo khẩn.</div>' : '') +
      (d.ql ? '<div class="cn5-b">' + (no.length ? '<button type="button" class="a3-btn sec sm" data-cn="copy">' + ic('clip') + 'Copy danh sách</button>' : '') + '<button type="button" class="a3-btn sec sm" data-cn="doc">' + ic('clock') + 'Đọc lại sheet</button></div>' : '') +
      (d.ds.length ? G.filter(g => g[1].length).map(g => H3(g[0] + ' · ' + g[1].length) + box(g[1].map(v => vRow(v, t, d.ql)))).join('') : '<div class="a3-empty">' + ic('check') + (d.ql ? 'Siêu thị không còn đơn công nợ.' : 'Bạn không có đơn công nợ nào.') + '</div>') +
      (d.cu.length ? H3('Đã xong trong 30 ngày') + box(d.cu.map(v => vRow(v, t, d.ql))) : '') +
      (d.ql ? '<p style="text-align:center;margin:8px 0 0"><button type="button" class="qs-lk" data-cn="link">Đổi link sheet công nợ</button></p>' : '');
  }
  const dong = v => v.mdh + ' - ' + (v.nvt || v.nv || 'Chưa rõ NV giao') + ' - ' + tien(v.no).slice(0, -1);
  function click(e) {
    const b = e.target.closest('[data-cn]'); if (!b) return; const a = b.dataset.cn;
    if (a === 'don') return donSheet(b.dataset.id, reload);
    if (a === 'link') return linkSheet();
    if (a === 'copy') { const G = cat(D); return navigator.clipboard.writeText(G[0][1].concat(G[1][1]).map(dong).join('\n')).then(() => toast('Đã copy, dán vào nhóm chat'), () => toast('Máy không cho copy', 'err')); }
    if (a === 'doc') return Q().run(b, async () => { toast('Đang đọc sheet…'); const r = await J('/api/cn/doc', {}); await reload(); toast(r.moi ? 'Có ' + r.moi + ' đơn mới' : 'Đã đọc, không có đơn mới'); });
  }
  function linkSheet() {
    const s = sheet('Link sheet công nợ', '<p class="qs-sm">Mở sheet công nợ đúng tab ĐMX rồi copy link. App chỉ đọc, không sửa gì trong sheet.</p><label class="a3-lb">Link Google Sheet</label><input class="a3-in" id="cnL" autocomplete="off" placeholder="https://docs.google.com/spreadsheets/…"><button type="button" class="a3-btn" data-x style="margin-top:16px">Lưu và đọc thử</button>');
    s.body.querySelector('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { const r = await J('/api/cn/cfg', { link: s.body.querySelector('#cnL').value }); await J('/api/cn/doc', {}); s.close(); toast('Đọc được ' + r.n + ' đơn toàn hệ thống'); setTimeout(reload, 200); });
  }

  /* ================= 1 đơn ================= */
  function donSheet(id, after) {
    let g = null, doi = false;
    const s = sheet('Đơn công nợ', '<div class="sk" style="height:200px"></div>', { onClose: () => { if (!doi) return; fresh(); if (after) after(); } });
    const draw = v => {
      g = v; const kv = (k, x) => x ? '<div class="qs-kv"><span>' + k + '</span><b>' + x + '</b></div>' : '', co = a => v.can.indexOf(a) >= 0, t = v.now;
      const nut = [['gan', v.nv ? 'Đổi người phụ trách' : 'Giao cho nhân viên'], ['tra', 'Yêu cầu chụp lại bill'], ['mo', 'Theo dõi lại'], ['bo', 'Thôi theo dõi']].filter(x => co(x[0]));
      s.body.innerHTML = '<div class="qs-big"><b' + (qua(v, t) ? ' style="color:var(--a-red)"' : '') + '>' + tien(v.no) + '</b>' + pill(v, t) + '</div><div class="a3c">' +
        kv('Mã đơn', '<button type="button" class="cn5-ck" data-a="copy">' + esc(v.mdh) + '</button>') + kv('Khách', esc(v.khach)) + kv('NV phụ trách', esc(v.nv ? v.nv + (v.nvt && !v.nvt.endsWith(v.nv) ? ' · ' + v.nvt : '') : v.nvt || 'Chưa rõ')) + kv('Ngày xuất', v.xuat ? (v.gio ? hm(v.xuat) + ' ' : '') + dm(v.xuat) : '') +
        kv('Báo khẩn từ', v.st === 'mo' && !v.het ? hm(v.han) + ' ' + dm(v.han) : '') + kv('Kho', esc(v.kho)) + kv('Ghi chú sheet', esc(v.nhac)) + '</div>' +
        (v.st === 'mo' && v.het ? '<div class="cn5-n">Sheet đã hết nợ đơn này. Nộp ảnh bill là xong.</div>' : v.st === 'bill' ? '<div class="cn5-n">Đã nộp bill. Bản sheet sau không còn đơn này thì app tự chuyển sang Xong, còn thì app mở lại.</div>' : '') +
        (v.anh.length ? H3('Ảnh bill') + Q().anhHtml(v.anh) : '') +
        (co('nop') ? '<button type="button" class="a3-btn" data-a="nop" style="margin:12px 0">' + ic('cam') + 'Đã thu xong, nộp bill</button>' : '') +
        (nut.length ? '<div class="a3-chips" style="margin-top:12px">' + nut.map(x => '<button type="button" class="a3-chip" data-a="' + x[0] + '" style="min-height:44px">' + x[1] + '</button>').join('') + '</div>' : '') +
        H3('Lịch sử') + '<ul class="qs-ls">' + v.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>';
      if (v.anh.length) Q().anhLoad(s.body, v.mdh, '/api/cn/anh');
    };
    const act = async (a, o) => { const r = await J('/api/cn/act', Object.assign({ id: g.mdh, a }, o)); doi = true; draw(r); if (a === 'nop' && window.UXFX) UXFX.ok('Đã nộp bill'); else toast({ nop: 'Đã nộp bill', gan: 'Đã giao đơn', tra: 'Đã báo nhân viên chụp lại', bo: 'Đã thôi theo dõi', mo: 'Đang theo dõi lại' }[a]); };
    s.body.addEventListener('click', e => {
      const x = e.target.closest('[data-xem]'); if (x) return anhXem(g, +x.dataset.xem);
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'copy') return navigator.clipboard.writeText(g.mdh).then(() => toast('Đã copy mã đơn'), () => toast('Chạm giữ mã đơn để copy'));
      if (a === 'nop') return nopSheet(g, o => act(a, o)); if (a === 'gan') return ganSheet(g, o => act(a, o));
      if (a === 'mo') return Q().run(b, () => act(a, {}));
      lySheet(g, a, o => act(a, o));
    });
    J('/api/cn/don?id=' + encodeURIComponent(id)).then(draw).catch(e => err(s.body, e));
  }
  function anhXem(v, i) {
    const s = sheet('Ảnh bill', v.anh.map(id => '<button type="button" style="display:block;width:100%;margin-bottom:12px"><img data-anh="' + esc(id) + '" alt="Ảnh bill" style="width:100%;border-radius:14px;display:block"></button>').join(''), { full: true });
    Q().anhLoad(s.body, v.mdh, '/api/cn/anh'); setTimeout(() => { const el = s.body.children[i]; if (el && i) el.scrollIntoView(); }, 600);
  }
  function nopSheet(v, fn) {
    const s = sheet('Nộp bill', '<div class="cn5-n">Chụp rõ bill thu <b>' + tien(v.no) + '</b> của đơn <b>' + esc(v.mdh) + '</b>.</div><label class="a3-lb">Ảnh bill (bắt buộc)</label><div id="cnA"></div><label class="a3-lb">Ghi thêm (không bắt buộc)</label><input class="a3-in" id="cnG" maxlength="300" autocomplete="off"><button type="button" class="a3-btn" data-x style="margin-top:16px">' + ic('check') + 'Hoàn tất công nợ</button>');
    const q = x => s.body.querySelector(x), an = Q().anhBox(q('#cnA'), 6, '/api/cn/up');
    q('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { if (!an.n()) throw new Error('Gửi ảnh bill mới hoàn tất được.'); const anh = await an.ids(); await fn({ anh, ghi: q('#cnG').value }); s.close(); });
  }
  function ganSheet(v, fn) {
    const s = sheet('Ai phụ trách đơn này?', '<div class="sk" style="height:200px"></div>');
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) Q().run(b, async () => { if (!(await window.ask({ t: 'Giao đơn cho ' + b.dataset.n + '?', d: v.mdh + ' · ' + tien(v.no), ok: 'Giao' }))) return; await fn({ den: b.dataset.n }); s.close(); }); });
    J('/api/cn/nv').then(l => { s.body.innerHTML = '<p class="qs-sm">Người được giao nhận thông báo ngay và phải nộp bill.</p>' + box(l.filter(x => x.n !== v.nv).map(x => '<button type="button" class="qs-g" data-n="' + esc(x.n) + '"><span class="qs-t"><b>' + esc(x.n) + '</b></span>' + (x.off ? '<span class="qs-p">Hôm nay nghỉ</span>' : '') + '</button>')); }).catch(e => err(s.body, e));
  }
  function lySheet(v, a, fn) {
    const bo = a === 'bo', s = sheet(bo ? 'Thôi theo dõi' : 'Yêu cầu chụp lại bill', '<p class="qs-sm">' + (bo ? 'Dùng khi đơn không phải của siêu thị mình hoặc đơn đã huỷ, không có bill. App không nhắc đơn này nữa.' : 'Nhân viên nhận thông báo ngay và phải nộp lại ảnh bill.') + '</p><label class="a3-lb">' + (bo ? 'Lý do' : 'Bill sai chỗ nào') + '</label><textarea class="a3-ta" id="cnY" maxlength="200" style="min-height:80px" placeholder="' + (bo ? 'VD: Đơn đã trả hàng' : 'VD: Ảnh mờ, không thấy số tiền') + '"></textarea><button type="button" class="a3-btn" data-x style="margin-top:16px">' + (bo ? 'Thôi theo dõi đơn này' : 'Gửi yêu cầu') + '</button>');
    s.body.querySelector('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { const ly = s.body.querySelector('#cnY').value.trim(); if (ly.length < 3) throw new Error(bo ? 'Ghi lý do thôi theo dõi.' : 'Ghi bill sai chỗ nào.'); await fn({ ly }); s.close(); });
  }

  /* ---------- trang Hôm nay của NV: hiện khi có đơn đang nợ hoặc thiếu bill ---------- */
  function row(x) {
    const m = x && x.me; if (!m || !(m.n + m.bill)) return ''; css(); const g = m.g, mot = m.n + m.bill === 1, t = Date.now();
    return '<button type="button" class="qs-row' + (m.qua ? ' cn5-r' : '') + '" data-cn-open="' + (mot ? esc(g.mdh) : '1') + '"><span class="cn5-i">' + ic('bill') + '</span><span class="qs-t"><b>' + (m.n ? 'Công nợ ' + tien(m.tien) : 'Còn thiếu ảnh bill') + '</b><small>' +
      esc(mot ? [g.khach, '…' + g.mdh.slice(-6)].filter(Boolean).join(' · ') : [m.n ? m.n + ' đơn còn nợ' : '', m.bill ? m.bill + ' đơn thiếu bill' : ''].filter(Boolean).join(' · ')) + '</small></span>' +
      (m.qua ? '<span class="qs-p r">Quá 24 giờ</span>' : m.n ? '<span class="qs-p y">' + (g.het ? 'Nộp bill' : 'Còn ' + lau(g.han - t)) + '</span>' : '<span class="qs-p y">Nộp bill</span>') + ic('chev', 'ic chev') + '</button>';
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-cn-open]'); if (b) open(b.dataset.cnOpen === '1' ? '' : b.dataset.cnOpen); });
  window.CNO = { open, row };
})();
