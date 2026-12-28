/* Theo dõi tin (4.82.0) — window.NTH: open(tên?) · dong(x) chữ trạng thái 1 dòng. Máy chủ: src/theodoi.js (GET /api/ntheo).
   Quản lý xem từng nhân viên nhận tin gì, điện thoại đã hiện chưa, đọc lúc mấy giờ. Lớp CSS nt5- + dùng lại CSS tm5- của TIM5. */
(function () {
  'use strict';
  if (window.NTH) return;
  const A = () => window.APP3;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const vn = ms => new Date(ms + 7 * 36e5).toISOString(), hm = ms => vn(ms).slice(11, 16), ng = ms => vn(ms).slice(0, 10), dm = ms => vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7);
  const luc = (ms, goc) => hm(ms) + (goc && ng(ms) === ng(goc) ? '' : ' ngày ' + dm(ms));
  const ngayT = ms => { const d = ng(ms), t = Date.now(); return d === ng(t) ? 'Hôm nay' : d === ng(t - 864e5) ? 'Hôm qua' : dm(ms); };
  /** Trạng thái 1 tin của 1 người → [chữ, màu] */
  function dong(x) {
    if (x.xem) return ['Đã đọc ' + luc(x.xem, x.at), 'gr'];
    if (x.hien) return ['Điện thoại đã hiện ' + luc(x.hien, x.at) + ', chưa đọc', 'or'];
    if (x.gui === 1) return ['Đã gửi tới điện thoại, chưa đọc', 'or'];
    if (x.gui === 2) return ['Tin để biết, không reo, chưa đọc', 'mut'];
    if (x.gui === 0) return ['Điện thoại chưa bật thông báo, chưa đọc', 'rd'];
    if (x.gui === -1) return ['Không gửi được tới điện thoại, chưa đọc', 'rd'];
    return ['Chưa đọc', 'or'];
  }
  function css() {
    if (window.TIM5) TIM5.css();
    if (document.getElementById('nt5css')) return;
    const s = document.createElement('style'); s.id = 'nt5css'; s.setAttribute('data-keep', '');
    s.textContent = `
.nt5-t{padding:13px 14px;border-top:1px solid var(--a-line)}.nt5-t:first-child{border-top:0}
.nt5-t b{display:block;font-size:15px;font-weight:700;line-height:1.35;color:var(--a-ink);overflow-wrap:anywhere}
.nt5-t p{margin:3px 0 0;font-size:13.5px;line-height:1.4;color:var(--a-mut);white-space:pre-wrap;overflow-wrap:anywhere}
.nt5-t small{display:block;margin-top:6px;font-size:13px;font-weight:700;color:var(--a-mut)}
.nt5-gr{color:var(--a-green)!important}.nt5-or{color:#B45309!important}.nt5-rd{color:var(--a-red)!important}html[data-theme=dark] .nt5-or{color:#FBBF24!important}
.nt5-g{font-size:13px;line-height:1.45;color:var(--a-mut);margin:12px 4px 0}
.nt5-t.bam{width:100%;text-align:left}.nt5-t.bam:active{background:var(--a-bg)}`;
    document.head.appendChild(s);
  }
  const cho = '<div class="sk" style="height:48px"></div><div class="sk" style="height:220px"></div>';
  const H3 = (t, r) => '<div class="tm5-h"><h3>' + esc(t) + '</h3>' + (r ? '<span>' + esc(r) + '</span>' : '') + '</div>';
  const loi = (s, e) => { s.body.innerHTML = '<div class="tm5-0"><b>Chưa mở được</b>' + esc(e.message) + '</div>'; };
  const mt = (x, them) => { const d = dong(x); return '<small class="nt5-' + d[1] + '">' + esc((them || '') + d[0]) + '</small>'; };
  const gui = x => hm(x.at) + (x.lan > 1 ? ' · nhắc lại ' + (x.lan - 1) + ' lần, lần cuối ' + luc(x.cuoi, x.at) : '');

  function open(n) { css(); return n ? nguoi(String(n)) : tat(); }

  function tat() {
    const s = A().sheet({ title: 'Theo dõi tin', html: cho }); let D = null, seg = 'nv', G = [];
    const nut = (k, t) => '<button type="button" data-seg="' + k + '" class="' + (seg === k ? 'on' : '') + '" aria-pressed="' + (seg === k) + '">' + t + '</button>';
    function draw() {
      let h = '<div class="a3-seg">' + nut('nv', 'Nhân viên') + nut('tin', 'Tin đã gửi') + '</div>';
      if (seg === 'nv') {
        const L = D.nguoi.slice().sort((a, b) => !!a.may - !!b.may || (b.t - b.x) - (a.t - a.x) || a.n.localeCompare(b.n, 'vi'));
        h += H3('7 ngày qua', D.nguoi.length + ' bạn') + '<div class="tm5-l">' + L.map(p => {
          const con = p.t - p.x, d = p.lan ? Math.round((Date.parse(ng(Date.now())) - Date.parse(ng(p.lan))) / 864e5) : -1;
          return '<div class="tm5-r"><button type="button" data-n="' + esc(p.n) + '"><span class="x"><b>' + esc(p.n) + (p.pg ? ' · PG' : '') + '</b><small class="' + (p.may ? '' : 'rd') + '">' +
            (p.may ? 'Đã bật thông báo' : 'Chưa bật thông báo') + ' · ' + (d < 0 ? 'chưa vào app' : 'vào app ' + (d === 0 ? 'hôm nay' : d === 1 ? 'hôm qua' : d + ' ngày trước')) + '</small></span><span class="v"><b class="' + (!p.t || !con ? 'gr' : '') + '">' + (p.t ? p.x + '/' + p.t : '–') + '</b><small>' + (p.t ? 'đã đọc' : 'không có tin') + '</small></span>' + A().ic('chev', 'ic') + '</button></div>';
        }).join('') + '</div>';
      } else {
        const m = {}; G = [];
        D.tin.forEach(x => { const k = x.nid || x.who + x.at; if (!m[k]) G.push(m[k] = { x, l: [] }); m[k].l.push(x); });
        let cur = ''; const o = [];
        G.slice(0, 150).forEach((g, i) => {
          const d = ngayT(g.x.at); if (d !== cur) { o.push((cur ? '</div>' : '') + H3(d) + '<div class="tm5-l">'); cur = d; }
          const x = g.x, da = g.l.filter(y => y.xem).length, mot = g.l.length === 1;
          o.push('<button type="button" class="nt5-t bam" ' + (mot ? 'data-n="' + esc(x.who) + '"' : 'data-g="' + i + '"') + '><b>' + esc(x.title) + '</b><p>' + esc(hm(x.at) + ' · ' + (mot ? 'gửi ' + x.who : 'gửi ' + g.l.length + ' bạn')) + '</p>' + (mot ? mt(x) : '<small class="nt5-' + (da === g.l.length ? 'gr' : 'or') + '">' + da + '/' + g.l.length + ' bạn đã đọc</small>') + '</button>');
        });
        h += o.length ? o.join('') + '</div>' : '<div class="tm5-0">3 ngày qua chưa gửi tin nào cho nhân viên.</div>';
      }
      s.body.innerHTML = h;
    }
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-seg],[data-n],[data-g]'); if (!b) return; e.stopPropagation();
      if (b.dataset.seg) { seg = b.dataset.seg; draw(); s.body.scrollTop = 0; return; }
      if (b.dataset.n) return nguoi(b.dataset.n);
      motTin(G[+b.dataset.g].l);
    });
    A().J('/api/ntheo').then(r => { D = r; draw(); }).catch(e => loi(s, e));
    return s;
  }
  /** 1 tin gửi nhiều bạn: chưa đọc trước */
  function motTin(l) {
    const x = l[0], c = l.filter(y => !y.xem), d = l.filter(y => y.xem).sort((a, b) => a.xem - b.xem);
    const ds = L => '<div class="tm5-l">' + L.map(y => '<button type="button" class="nt5-t bam" data-n="' + esc(y.who) + '"><b>' + esc(y.who) + '</b>' + mt(y) + '</button>').join('') + '</div>';
    const s = A().sheet({ title: 'Ai đã đọc', html: '<div class="tm5-l"><div class="nt5-t"><b>' + esc(x.title) + '</b>' + (x.body ? '<p>' + esc(x.body) + '</p>' : '') + '<small>' + esc(ngayT(x.at) + ' ' + gui(x)) + '</small></div></div>' +
      (c.length ? H3('Chưa đọc', c.length + ' bạn') + ds(c) : '') + (d.length ? H3('Đã đọc', d.length + ' bạn') + ds(d) : '') });
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) { e.stopPropagation(); nguoi(b.dataset.n); } });
    return s;
  }
  function nguoi(n) {
    const s = A().sheet({ title: 'Tin đã gửi ' + n, html: cho }); let D = null, chua = false;
    function draw() {
      const L = chua ? D.ds.filter(x => !x.xem) : D.ds, c = D.ds.filter(x => !x.xem).length; let cur = '', o = '';
      L.forEach(x => { const d = ngayT(x.at); if (d !== cur) { o += (cur ? '</div>' : '') + H3(d) + '<div class="tm5-l">'; cur = d; }
        o += '<div class="nt5-t"><b>' + esc(x.title) + '</b>' + (x.body ? '<p>' + esc(x.body) + '</p>' : '') + '<small>Gửi lúc ' + esc(gui(x)) + '</small>' + mt(x) + (x.xong ? '<small class="nt5-gr">Bấm Hoàn tất ' + esc(luc(x.xong, x.at)) + '</small>' : '') + '</div>'; });
      s.body.innerHTML = '<div class="a3-seg"><button type="button" data-c="0" class="' + (chua ? '' : 'on') + '">Tất cả ' + D.ds.length + '</button><button type="button" data-c="1" class="' + (chua ? 'on' : '') + '">Chưa đọc ' + c + '</button></div>' +
        '<p class="nt5-g">' + (D.may ? 'Điện thoại đã bật thông báo.' : '<b class="nt5-rd">Điện thoại chưa bật thông báo.</b>') + ' ' + (D.lan ? 'Vào app gần nhất khoảng ' + luc(D.lan, Date.now()) + '.' : 'Chưa vào app lần nào.') + '</p>' +
        (o ? o + '</div>' : '<div class="tm5-0">' + (chua ? 'Đã đọc hết mọi tin.' : '30 ngày qua chưa có tin nào.') + '</div>') +
        '<p class="nt5-g">Đã đọc = bạn đó có bấm vào tin, trong app hoặc trên màn hình điện thoại. Giữ 30 ngày.</p>';
    }
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; e.stopPropagation(); chua = b.dataset.c === '1'; draw(); s.body.scrollTop = 0; });
    A().J('/api/ntheo?n=' + encodeURIComponent(n)).then(r => { D = r; draw(); }).catch(e => loi(s, e));
    return s;
  }
  window.NTH = { open, dong, css };
})();
