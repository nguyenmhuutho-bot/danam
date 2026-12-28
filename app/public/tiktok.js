/* Hình TikTok cả nhóm (cấp 1 trở lên): lưới ảnh bìa, chạm mở video. window.TTV: luoi(ô, ngày) vẽ vào 1 ô có sẵn · open(ngày) mở bảng riêng có nút đổi ngày. */
(function () {
  'use strict';
  const A = () => window.APP3, ic = k => A().ic(k), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p2 = n => String(n).padStart(2, '0'), dm = d => d.slice(8) + '/' + d.slice(5, 7), vn = t => new Date(t + 7 * 36e5).toISOString(), them = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), thu = d => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00:00Z').getUTCDay()];
  function css() {
    if (document.getElementById('tt6css')) return; const s = document.createElement('style'); s.id = 'tt6css'; s.setAttribute('data-keep', '');
    s.textContent = '.tt6-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 8px;margin-top:8px}@media(min-width:700px){.tt6-g{grid-template-columns:repeat(5,minmax(0,1fr))}}' +
      '.tt6-v{display:block;min-width:0;text-decoration:none;color:var(--a-ink)}.tt6-i{position:relative;display:grid;place-items:center;aspect-ratio:3/4;border-radius:14px;overflow:hidden;background:var(--a-bsoft);color:var(--a-mut);font-size:12px;font-weight:600;text-align:center;padding:6px}.tt6-i img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.tt6-i svg{width:22px;height:22px}' +
      '.tt6-n{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;gap:3px;padding:5px;align-items:flex-start}.tt6-n i{font-style:normal;font-size:12px;line-height:1.25;font-weight:800;padding:3px 6px;border-radius:7px;text-align:left}.tt6-n .r{background:#D92D3A;color:#fff}.tt6-n .y{background:#F5C330;color:#231A00}' +
      '.tt6-v b{display:block;font-size:13.5px;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tt6-v small{display:block;font-size:12px;color:var(--a-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tt6-v p{margin:2px 0 0;font-size:12px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}' +
      '.tt6-s{margin:8px 0 0;padding-right:34px;font-size:13px;font-weight:700;color:var(--a-ink)}.tt6-d{display:flex;align-items:center;gap:8px;margin:0 0 10px}.tt6-d b{flex:1;text-align:center;font-size:15px}.tt6-d button{width:44px;height:44px;border-radius:14px;background:var(--a-bsoft);color:var(--a-ink);display:grid;place-items:center}.tt6-d button svg{width:18px;height:18px}.tt6-d button:first-child svg{transform:scaleX(-1)}.tt6-d button:disabled{opacity:.35}';
    document.head.appendChild(s);
  }
  const short = n => (A().short ? A().short(n) : n);
  function the(x, d) {
    const tr = [...new Set(x.trung.map(t => t.d === d ? 'Trùng ' + t.n : t.n === x.n ? 'Đã nộp ' + dm(t.d) : 'Trùng ' + t.n + ' ' + dm(t.d)))], g = x.luc ? vn(x.luc) : '';
    return '<a class="tt6-v" href="' + esc(/^https?:/i.test(x.link) ? x.link : '#') + '" target="_blank" rel="noopener"><span class="tt6-i">' + (x.anh ? '<img loading="lazy" alt="Ảnh bìa video của ' + esc(x.n) + '" src="/api/tt/anh?v=' + esc(x.vid) + '">' : '<span>' + (x.cho ? 'Đang lấy hình…' : ic('ttb') + '<br>' + esc(x.loi || 'Không có hình')) + '</span>') +
      '<span class="tt6-n">' + tr.slice(0, 2).map(t => '<i class="r">' + esc(t) + '</i>').join('') + (x.cu ? '<i class="y">Đăng từ ' + dm(g.slice(0, 10)) + '</i>' : '') + '</span></span>' +
      '<b>' + esc(x.n) + '</b><small>' + (x.acc ? '@' + esc(x.acc) : 'Nộp ' + esc(x.gio)) + '</small>' + (x.mota ? '<p>' + esc(x.mota) + '</p>' : '') + '</a>';
  }
  /** Vẽ lưới vào el; còn link đang đọc thì tự hỏi lại (tối đa 8 lần). xong(D) gọi sau mỗi lượt */
  async function luoi(el, d, xong) {
    css(); const luot = el._tt = (el._tt || 0) + 1; if (!el.innerHTML) el.innerHTML = '<div class="sk" style="height:150px;margin-top:8px"></div>';
    for (let i = 0; i < 8; i++) {
      let D; try { D = await A().J('/api/tt' + (d ? '?d=' + d : '')); } catch (e) { if (el._tt === luot) el.innerHTML = '<p class="a3-mu" style="margin:8px 0 0">' + esc(e.message) + '</p>'; return; }
      if (el._tt !== luot || !el.isConnected) return; const L = D.list.slice().sort((a, b) => (b.trung.length ? 2 : 0) + (b.cu ? 1 : 0) - (a.trung.length ? 2 : 0) - (a.cu ? 1 : 0)), tr = L.filter(x => x.trung.length).length, cu = L.filter(x => x.cu).length;
      el.innerHTML = L.length ? (tr || cu ? '<p class="tt6-s">' + [tr ? tr + ' bạn nộp video trùng' : '', cu ? cu + ' video đăng từ ngày trước' : ''].filter(Boolean).join(' · ') + '</p>' : '') + '<div class="tt6-g">' + L.map(x => the(x, D.d)).join('') + '</div>' : '<p class="a3-mu" style="margin:8px 0 0">Chưa có ai nộp TikTok.</p>';
      if (xong) xong(D); if (!L.some(x => x.cho)) return; await new Promise(r => setTimeout(r, 700));
    }
  }
  function open(d) {
    css(); const s = A().sheet({ title: 'TikTok cả nhóm', html: '<div class="tt6-d"></div><div class="a3c" data-cp="TikTok"><div class="o"></div></div>' }), T = s.body.querySelector('.tt6-d'), O = s.body.querySelector('.o'); let nay = '';
    const ve = D => { d = D.d; nay = D.nay; T.innerHTML = '<button type="button" data-n="-1" aria-label="Ngày trước">' + ic('chev') + '</button><b>' + (d === nay ? 'Hôm nay, ' : '') + thu(d) + ' ' + dm(d) + '</b><button type="button" data-n="1" aria-label="Ngày sau"' + (d >= nay ? ' disabled' : '') + '>' + ic('chev') + '</button>'; };
    T.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; O.innerHTML = ''; luoi(O, them(d, +b.dataset.n), ve); });
    luoi(O, d || '', ve);
  }
  window.TTV = { luoi, open };
})();
