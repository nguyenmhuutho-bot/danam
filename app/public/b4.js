/* Giao diện bản 4 (app/KE_HOACH_4.md): trang chủ QL (việc sai → KPI → chuyên cần), NV (số tháng, việc định kỳ, ghi nhận),
   tab Tôi, Số liệu (doanh số + chuyên cần), Việc định kỳ, Ghi nhận NV, Cài đặt nhắc việc & báo cáo. Dùng APP3.* của app3.js. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, ME = () => window.ME || {}, lvl = () => ME().level || 0, isQL = () => ME().role === 'admin';
  const me = () => (typeof S !== 'undefined' && S.me) || (ME().role === 'admin' ? '' : ME().name);
  const toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const gon = n => /\(\d+\)$/.test(n || '') ? n : short(n);   // trùng tên thì giữ đuôi số: Huy (118)
  const J = (p, d) => A().J(p, d);
  const ic = k => A().ic(k);
  const vn = n => n == null ? '–' : (+n).toLocaleString('vi-VN');
  const B = { d: null, t: 0 };

  const CSS = '<style data-keep id="b4css">' +
    '.b4h{display:flex;align-items:baseline;justify-content:space-between;margin:6px 2px 8px}.b4h h2{margin:0;font:800 13px/1.2 "Be Vietnam Pro",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--a-mut)}.b4h span{font-size:12.5px;font-weight:700;color:var(--a-mut)}' +
    '.b4sai{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 10px;margin:0 -2px 12px;-webkit-overflow-scrolling:touch}.b4sai::-webkit-scrollbar{display:none}' +
    '.b4s{flex:0 0 74%;max-width:300px;scroll-snap-align:start;text-align:left;background:var(--a-card);border-radius:20px;padding:14px;box-shadow:inset 0 0 0 1.5px var(--a-red),0 8px 20px -14px rgba(225,29,72,.6);color:var(--a-ink)}' +
    '.b4s b{display:block;font:800 30px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-red)}.b4s strong{display:block;font-size:15px;margin:6px 0 2px}.b4s small{display:block;font-size:13px;color:var(--a-mut);line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
    '.b4s .go{display:inline-flex;margin-top:10px;padding:7px 12px;border-radius:12px;background:var(--a-red);color:#fff;font-weight:800;font-size:13px}' +
    '.b4x{background:var(--a-card);border-radius:22px;box-shadow:var(--a-sh),inset 0 0 0 1.5px var(--a-rsoft);margin-bottom:14px;overflow:hidden;color:var(--a-ink)}.b4x.sum{box-shadow:var(--a-sh)}' +
    '.b4xh{display:flex;align-items:center;gap:10px;padding:13px 14px 8px}.b4xh .dot{width:10px;height:10px;border-radius:50%;background:var(--a-red);box-shadow:0 0 0 0 rgba(225,29,72,.5);animation:b4pu 1.8s infinite}.b4x.sum .dot{background:#D97706;animation:none}' +
    '@keyframes b4pu{70%{box-shadow:0 0 0 8px rgba(225,29,72,0)}100%{box-shadow:0 0 0 0 rgba(225,29,72,0)}}' +
    '.b4xh b{flex:1;font-size:16px;font-weight:800}.b4xh span{font:800 13px "Be Vietnam Pro",sans-serif;color:var(--a-mut)}' +
    '.b4xs{padding:8px 14px 2px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--a-mut)}' +
    '.b4xr{display:flex;align-items:center;gap:12px;width:100%;padding:9px 14px;text-align:left;color:var(--a-ink);animation:b4in .45s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 45ms)}.b4xr:active{background:var(--a-bsoft)}' +
    '@keyframes b4in{from{opacity:0;transform:translateX(24px)}}' +
    '.b4xr .w{flex:0 0 36px;height:36px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--tb,var(--a-rsoft));color:var(--tc,var(--a-red))}.b4xr .w .ic{width:19px;height:19px}' +
    '.b4xr .t{flex:1;min-width:0}.b4xr .t b{display:block;font-size:14.5px;font-weight:700}.b4xr .t small{display:block;font-size:12.5px;color:var(--a-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}' +
    '.b4xr .v{font:800 24px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-red);min-width:28px;text-align:right}.b4x.sum .b4xr .v{color:#D97706}.b4xr .v.n{color:var(--a-ink)}.b4xr .chev{width:16px;height:16px;opacity:.4}' +
    'html[data-theme=dark] .b4xr .w{background:color-mix(in srgb,var(--tc,#FF5470) 24%,transparent);color:color-mix(in srgb,var(--tc,#FF5470) 55%,#fff)}' +
    '.b4x.b4same .b4xr{animation:none}' +
    '.b4xr+.b4xr{border-top:1px solid var(--a-line)}.b4x .pad{height:6px}' +
    '.b4xsum{display:flex;gap:8px;padding:2px 14px 8px}.b4xsum div{flex:1;background:var(--a-bsoft);border-radius:14px;padding:8px;text-align:center}.b4xsum b{display:block;font:800 22px/1.05 "Big Shoulders",sans-serif}.b4xsum small{font-size:12px;font-weight:700;color:var(--a-mut)}' +
    '.b4nl{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--a-line)}.b4nl:first-child{border-top:0}.b4nl span{flex:1;font-weight:700}.b4nl small{display:block;font-weight:600;color:var(--a-mut);font-size:12.5px}' +
    /* thẻ doanh số nhỏ ở Số liệu */
    '.b4kd{border-radius:20px;padding:12px 14px;margin-bottom:12px;color:#fff;background:linear-gradient(140deg,#0B1B3F,#163172);box-shadow:0 14px 28px -18px rgba(11,27,63,.6)}html[data-theme=dark] .b4kd{background:linear-gradient(140deg,#121722,#1B2233);box-shadow:0 0 0 1px rgba(245,195,48,.25)}' +
    '.b4kd .r1{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px}.b4kd .r1 small{flex:1 1 100%;font-size:12px;font-weight:700;opacity:.75;letter-spacing:.04em;text-transform:uppercase}.b4kd .r1 b{font:800 26px/1 "Big Shoulders",sans-serif}.b4kd .r1 i{font-style:normal;opacity:.7;font-size:14px;font-weight:700}' +
    '.b4kd .b4bar{height:7px;margin:8px 0 5px}.b4kd .row{display:flex;flex-wrap:wrap;gap:3px 12px;justify-content:space-between;font-size:12px;font-weight:600;opacity:.9}.b4kd .row b{color:#F5C330}' +
    '.b4td{display:flex;gap:6px;margin-top:10px}.b4td span{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 4px;border-radius:12px;background:rgba(255,255,255,.1);font-size:12px;font-weight:700}.b4td span b{font:800 19px/1 "Big Shoulders",sans-serif}' +
    '.b4td svg{width:16px;height:16px;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.b4td .g svg{stroke:#34D399}.b4td .y svg{stroke:#F5C330}.b4td .r svg{stroke:#FB7185}.b4td .r{animation:b4bd 1.6s ease-in-out infinite}' +
    '@keyframes b4bd{50%{background:rgba(251,113,133,.28)}}' +
    '.b4tl{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.b4tl span{font-size:12px;font-weight:700;padding:3px 8px;border-radius:9px;background:rgba(251,113,133,.22)}.b4tl span.y{background:rgba(245,195,48,.2)}' +
    '.b4kd .lb2{margin-top:10px;font-size:12px;font-weight:700;opacity:.75;letter-spacing:.04em;text-transform:uppercase}' +
    '.b4nv1{display:flex;align-items:center;gap:10px;background:var(--a-card);border-radius:16px;padding:10px 14px;margin:-8px 0 16px;box-shadow:var(--a-sh);color:var(--a-ink);width:100%;text-align:left}.b4nv1 .ic{width:20px;height:20px;color:#D97706}.b4nv1 span{flex:1;font-size:14px;font-weight:600}.b4nv1 b{font:800 18px "Big Shoulders",sans-serif}.b4nv1 .bad{color:var(--a-red)}.b4nv1 .good{color:var(--a-green)}' +
    '@media (prefers-reduced-motion:reduce){.b4xr,.b4xh .dot,.b4td .r{animation:none}}' +
    '.b4ok{display:flex;align-items:center;gap:10px;background:var(--a-card);border-radius:18px;padding:12px 14px;margin-bottom:12px;color:var(--a-ink);font-weight:700;box-shadow:inset 0 0 0 1.5px var(--a-green)}.b4ok .ic{width:22px;height:22px;stroke:var(--a-green)}' +
    '.b4k{border-radius:24px;padding:16px;margin-bottom:12px;color:#fff;background:linear-gradient(140deg,#0B1B3F,#163172);box-shadow:0 18px 36px -18px rgba(11,27,63,.6)}' +
    'html[data-theme=dark] .b4k{background:linear-gradient(140deg,#121722,#1B2233);box-shadow:0 0 0 1px rgba(245,195,48,.25)}' +
    '.b4k small{font-size:12.5px;font-weight:700;opacity:.8;letter-spacing:.04em;text-transform:uppercase}.b4k .big{font:800 40px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif;margin:4px 0}.b4k .big i{font-style:normal;font-size:20px;opacity:.75}' +
    '.b4bar{position:relative;height:10px;border-radius:6px;background:rgba(255,255,255,.18);margin:10px 0 6px;overflow:visible}.b4bar i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:#F5C330}.b4bar u{position:absolute;top:-4px;bottom:-4px;width:2px;background:#fff;border-radius:1px}' +
    '.b4k .row{display:flex;justify-content:space-between;font-size:13px;font-weight:600;opacity:.9}.b4k .can{margin-top:12px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.1);font-size:14px;font-weight:700}.b4k .can b{color:#F5C330;font-size:18px}' +
    '.b4k .nh{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.b4k .nh span{font-size:12px;font-weight:700;padding:4px 9px;border-radius:10px;background:rgba(225,29,72,.25)}' +
    '.b4m{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:-10px 0 18px}.b4m button{background:var(--a-card);border-radius:18px;padding:10px 8px;text-align:center;color:var(--a-ink);box-shadow:var(--a-sh)}' +
    '.b4m b{display:block;font:800 24px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif}.b4m small{display:block;font-size:12px;font-weight:700;color:var(--a-mut);margin-top:2px}.b4m .bad b{color:var(--a-red)}.b4m .good b{color:var(--a-green)}' +
    '.b4c{background:var(--a-card);border-radius:22px;box-shadow:var(--a-sh);padding:6px 0;margin-bottom:18px;color:var(--a-ink)}' +
    '.b4r{display:flex;align-items:center;gap:12px;width:100%;padding:10px 14px;text-align:left;color:var(--a-ink)}.b4r+.b4r{border-top:1px solid var(--a-line)}' +
    '.b4r .tm{flex:0 0 52px;font:800 17px/1 "Big Shoulders","Be Vietnam Pro",sans-serif}.b4r .tx{flex:1;min-width:0}.b4r .tx b{display:block;font-size:15px}.b4r .tx small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px}' +
    '.b4r .st{font-size:12px;font-weight:800;padding:4px 9px;border-radius:10px;background:var(--a-bsoft);color:var(--a-ink)}.b4r .st.ok{background:var(--a-gsoft);color:var(--a-green)}.b4r .st.bad{background:var(--a-rsoft);color:var(--a-red)}' +
    '.b4ng{display:flex;align-items:center;gap:8px;margin:0 0 10px}.b4ng b{flex:1;text-align:center;font-size:15px;color:var(--a-ink)}.b4ng button{width:44px;height:44px;border-radius:14px;background:var(--a-bsoft);color:var(--a-ink);display:grid;place-items:center}.b4ng button svg{width:18px;height:18px}.b4ng button:first-child svg{transform:scaleX(-1)}.b4ng button:disabled{opacity:.35}.b4dkq{margin-bottom:12px}.b4dkq .b4r>svg{width:16px;height:16px;flex:none;color:var(--a-mut)}' +
    '.b4rk{display:flex;align-items:center;gap:10px;padding:9px 14px}.b4rk+.b4rk{border-top:1px solid var(--a-line)}.b4rk .n{flex:0 0 28px;height:28px;border-radius:10px;display:flex;align-items:center;justify-content:center;font:800 15px "Big Shoulders",sans-serif;background:var(--a-bsoft)}' +
    '.b4rk .n.g1{background:#F5C330;color:#111}.b4rk .n.g2{background:#D6DAE2;color:#111}.b4rk .n.g3{background:#E2B58B;color:#111}.b4rk .nm{flex:1;font-weight:700;min-width:0}.b4rk .nm small{display:block;font-weight:600;font-size:12px;color:var(--a-mut)}' +
    '.b4rk .sc{font:800 20px "Big Shoulders",sans-serif}.b4rk.me{background:var(--a-bsoft)}.b4rk .sc.bad{color:var(--a-red)}.b4bd{display:inline-block;margin-left:6px;font-size:12px;font-weight:800;padding:2px 7px;border-radius:8px;background:#F5C330;color:#111;vertical-align:2px}' +
    '.b4seg{display:flex;gap:2px;padding:4px;border-radius:16px;background:var(--a-card);box-shadow:var(--a-sh);margin-bottom:12px}.b4seg button{flex:1;min-height:44px;padding:0;white-space:nowrap;border-radius:12px;font-weight:800;font-size:13px;color:var(--a-mut)}.b4seg button.on{background:var(--a-navy);color:#fff}html[data-theme=dark] .b4seg button.on{color:#111}' +
    '.b4f .a3-in,.b4f .a3-ta,.b4f .a3-sel{margin-bottom:10px}.b4f label.lb{display:block;font-weight:800;font-size:13px;margin:8px 0 6px}.b4sw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 0;border-top:1px solid var(--a-line)}.b4sw small{display:block;color:var(--a-mut);font-size:12.5px}' +
    '.b4sw input{width:46px;height:28px;accent-color:#0B1B3F}.b4mu{color:var(--a-mut);font-size:13px}.b4e{text-align:center;color:var(--a-mut);padding:24px 8px;font-weight:600}' +
    '</style>';
  function css() { if (!document.getElementById('b4css')) document.head.insertAdjacentHTML('beforeend', CSS); }

  async function load() {
    if (!localStorage.getItem('tok')) return;
    try { B.d = await J('/api/b4/home'); B.t = Date.now(); kdFill(); if (A() && A().state) A().state(); } catch (e) { console.warn('b4', e.message); }
  }

  /* ---------- trang chủ ---------- */
  /* 4.11: thẻ doanh số nhỏ ở đầu Số liệu: lũy kế ST + tổng kết thi đua (đạt / gần / báo động) */
  const SVG = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const TI = { g: SVG('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), y: SVG('<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>'), r: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>') };
  function tdHtml(td, lb) {
    if (!td) return '';
    return '<div class="lb2">' + lb + ' · ' + td.n + ' môn</div><div class="b4td" role="list">' +
      '<span class="g" role="listitem" aria-label="' + td.dat + ' môn đạt">' + TI.g + '<b>' + td.dat + '</b>đạt</span>' +
      '<span class="y" role="listitem" aria-label="' + td.gan + ' môn gần đạt">' + TI.y + '<b>' + td.gan + '</b>gần</span>' +
      '<span class="' + (td.bd ? 'r' : 'g') + '" role="listitem" aria-label="' + td.bd + ' môn báo động">' + TI.r + '<b>' + td.bd + '</b>báo động</span></div>';
  }
  function kpiHtml(d) {
    const k = d && d.kpi; if (!k) return '';
    const p = Math.min(100, k.pct || 0), q = Math.min(100, k.qtg || 0);
    return '<div class="b4kd" data-b4="kd"><div class="r1"><small>Doanh số siêu thị' + (k.den ? ' · đến ' + esc(k.den) : '') + '</small><b>' + (k.pctDk != null ? k.pctDk + '%' : '–') + '</b><i>dự kiến tháng</i></div>' +
      '<div class="b4bar"><i style="width:' + p + '%"></i>' + (k.qtg ? '<u style="left:' + q + '%"></u>' : '') + '</div>' +
      '<div class="row"><span>DT <b>' + vn(k.lk) + '</b> / ' + vn(k.tg) + ' tr (' + (k.pct || 0) + '%)</span><span>Còn <b>' + (k.con || 0) + '</b> ngày</span></div>' +
      tdHtml(k.td, 'Thi đua siêu thị') + (d.mon && d.mon.td ? tdHtml(d.mon.td, 'Thi đua của bạn') : '') + '</div>';
  }
  function kdFill() { evVis(); const el = document.getElementById('b4Kd'); if (!el || !B.d) return; const h = kpiHtml(B.d); if (el.dataset.h === h) return; el.dataset.h = h; el.innerHTML = h; dispatchEvent(new Event('resize')); }
  /* 4.11: 1 thẻ "Cần xử lý ngay" = việc sai + chờ duyệt + tin nhắn khách; sau 22:00 thành "Tổng kết hôm nay" */
  const SAI_IC = { ck: ['trophy', '#D97706', '#FEF1D6'], sang: ['share', '#1F6FEB', '#E8F0FE'], chieu: ['share', '#7C3AED', '#EEE8FD'], tiktok: ['ttb', '#111827', '#ECEEF2'], vesinh: ['vs', '#0E9F8E', '#DDF7F2'],
    dk: ['clip', '#0E9F8E', '#DDF7F2'], quy: ['cash', '#16A34A', '#DCFCE7'], don: ['box', '#EA580C', '#FFEDD5'], pg: ['cart', '#DB2777', '#FCE4EF'], sil: ['alert', '#E11D48', '#FFE4E6'],
    rs: ['rs', '#D97706', '#FEF1D6'], gn: ['alert', '#E11D48', '#FFE4E6'], kk: ['clip', '#0E9F8E', '#DDF7F2'], qst: ['cash', '#16A34A', '#DCFCE7'], cn: ['bill', '#DC2626', '#FEE2E2'], cca: ['lock', '#0B1B3F', '#E6EAF2'] };
  const late22 = () => new Date().getHours() >= 22;
  function xRow(o, i) {
    return '<button type="button" class="b4xr" style="--i:' + i + (o.c ? ';--tc:' + o.c + ';--tb:' + o.bg : '') + '" ' + o.attr + '><span class="w">' + ic(o.i) + '</span>' +
      '<span class="t"><b>' + esc(o.t) + '</b>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span>' +
      (o.v !== undefined && o.v !== '' ? '<span class="v' + (o.neutral ? ' n' : '') + '">' + esc(String(o.v)) + '</span>' : '') + A().ic('chev', 'ic chev') + '</button>';
  }
  /** 4.12: thời gian khách chờ lâu nhất, đổi ra giờ + phút; khách nhắn qua đêm thì tính từ giờ mở cửa hôm nay */
  function dur(m) { m = Math.max(1, Math.round(m)); return m < 60 ? m + ' phút' : Math.floor(m / 60) + ' giờ' + (m % 60 ? ' ' + m % 60 + ' phút' : ''); }
  function waitTxt(cb) {
    if (!cb.old) return '';
    let st = cb.old, dem = false;
    const o = /^(\d{1,2}):(\d{2})$/.exec(cb.open || '08:00');
    if (o) { const t0 = new Date(); t0.setHours(+o[1], +o[2], 0, 0); if (st < t0.getTime()) { dem = true; if (Date.now() >= t0.getTime()) st = t0.getTime(); } }
    if (dem && Date.now() < st) return 'Khách nhắn từ tối qua, chưa tới giờ mở cửa';
    return 'Lâu nhất ' + dur((Date.now() - st) / 60000) + (dem ? ' (từ giờ mở cửa, khách nhắn từ hôm qua)' : '');
  }
  /** 4.125: thẻ "Để biết" dưới thẻ Cần xử lý ngay: báo nghỉ đột xuất, không cần duyệt, không tính vào số việc */
  function bietHtml() {
    const L = A().baoNghi ? A().baoNghi() : []; if (!L.length) return '';
    return '<div class="b4x sum"><div class="b4xs" style="padding-top:12px">Để biết</div>' + xRow({ i: 'user', c: '#475569', bg: 'var(--a-bsoft)', t: L.length + ' bạn báo nghỉ hôm nay', sub: L.map(x => x.n).join(', '), attr: 'data-a3t="ov_bn"' }, 0) + '<div class="pad"></div></div>';
  }
  function xlHtml(d) {
    const sai = d.sai || [], sum = late22(), rows = [];
    let i = 0;
    const sr = sai.map((x, j) => { const k = x.k === 'late' ? x.key : x.k, c = SAI_IC[k] || ['alert', '#E11D48', '#FFE4E6'];
      return xRow({ i: c[0], c: c[1], bg: c[2], t: sum ? x.t.replace(' quá hạn', '') + ' trễ' : x.t, sub: x.sub, v: x.v, attr: 'data-b4="sai" data-j="' + j + '"' }, i++); });
    const td = (A().ovTodo ? A().ovTodo() : []).map(t => xRow({ i: t.i, c: t.c, bg: t.bg, t: t.t, sub: t.sub, v: t.v, neutral: 1, attr: 'data-a3t="' + t.k + '"' }, i++));
    const cb = window.CHAT && CHAT.info && CHAT.info(), ch = cb && cb.on && cb.wait ? [xRow({ i: 'chat', c: '#0866FF', bg: '#E7F0FF', t: cb.wait + ' khách đang chờ trả lời', sub: waitTxt(cb), v: cb.wait, attr: 'data-b4="chat"' }, i++)] : [];
    const qs = d.qst && window.QST ? [xRow({ i: 'cash', c: '#16A34A', bg: '#DCFCE7', t: d.qst.g ? 'Quỹ ST: ' + d.qst.g.viec.toLowerCase() : 'Quỹ ST chờ xử lý', sub: d.qst.g ? d.qst.g.muc : d.qst.sub, v: d.qst.g ? String(d.qst.g.tien).replace(/\B(?=(\d{3})+$)/g, '.') : d.qst.n, neutral: 1, attr: 'data-qs-open="' + (d.qst.g ? d.qst.g.id : '1') + '"' }, i++)] : [];
    const n = sai.length + td.length + ch.length + qs.length;
    let h = '';
    if (sum) {
      const st = A().dayStat ? A().dayStat() : null;
      h = '<div class="b4x sum" data-n="' + n + '"><div class="b4xh"><span class="dot"></span><b>Tổng kết hôm nay</b></div>' +
        (st ? '<div class="b4xsum"><div><b>' + (st.n ? Math.round(st.d / st.n * 100) : 100) + '%</b><small>Việc đã xong</small></div><div><b>' + st.late + '</b><small>Người trễ</small></div><div><b>' + (st.n - st.d) + '</b><small>Lượt còn thiếu</small></div></div>' : '');
      if (!n) return h + '<div class="b4xs" style="padding-bottom:12px;text-transform:none;letter-spacing:0;font-size:13.5px">Không còn việc nào tồn đọng.</div></div>';
    } else {
      if (!n) return '<div class="b4ok">' + ic('check') + 'Không có việc cần xử lý. Mọi thứ đang đúng hạn.</div>';
      h = '<div class="b4x" data-n="' + n + '"><div class="b4xh"><span class="dot"></span><b>Cần xử lý ngay</b><span>' + n + ' mục</span></div>';
    }
    if (ch.length) h += '<div class="b4xs">Tin nhắn khách</div>' + ch.join('');
    if (sr.length) h += '<div class="b4xs">' + (sum ? 'Việc trễ trong ngày' : 'Việc sai') + '</div>' + sr.join('');
    if (td.length + qs.length) h += '<div class="b4xs">Chờ duyệt</div>' + qs.join('') + td.join('');
    return h + '<div class="pad"></div></div>';
  }
  /** Bấm 1 dòng việc sai: trễ share/vệ sinh → danh sách người + nhắc; việc khác → mở thẳng màn của việc đó */
  function saiOpen(x) {
    if (x.k !== 'late') {
      const g = x.go; if (x.k === 'cca' && x.id) return A().hash('/#chotca=' + x.id);
      if (g === 'dk') return dkSheet(); if (g === 'gn') return gnSheet();
      return A().tileGo(g === 'quy' ? 'ov_quy' : g === 'cvql' ? 'ov_don' : g === 'cvqlcf' ? 'cvqlcf' : g);
    }
    const names = x.names || [];
    A().sheet({ title: x.t, full: false, html: '<div class="b4mu" style="margin-bottom:6px">Hạn ' + esc(x.dl || '') + ' · ' + names.length + ' người chưa nộp</div>' +
      names.map(n => '<div class="b4nl"><span>' + esc(n) + '</span><button type="button" class="a3-btn sec sm" data-a3="nhac1" data-n="' + esc(n) + '" data-k="' + esc(x.key) + '">' + ic('bellR') + 'Nhắc</button></div>').join('') +
      (names.length > 1 ? '<button type="button" class="a3-btn" style="margin-top:12px" data-a3="nhac" data-k="' + esc(x.key) + '">' + ic('bellR') + 'Nhắc cả ' + names.length + ' người</button>' : '') });
  }
  function ccMini(cc) {
    if (!cc || !cc.top.length) return '';
    const row = (x, bad) => '<div class="b4rk"><span class="n' + (bad ? '' : ' g' + x.rank) + '">' + x.rank + '</span><span class="nm">' + esc(short(x.n)) + '<small>Đúng hạn ' + x.pct + '%' + (x.vp ? ' · ' + x.vp + ' lỗi' : '') + '</small></span><span class="sc' + (x.score < 80 ? ' bad' : '') + '">' + x.score + '</span></div>';
    return '<div class="b4h"><h2>Chuyên cần · ' + esc(cc.label) + '</h2><span data-b4="cc" role="button">Xem hết</span></div><div class="b4c" data-b4="cc">' +
      cc.top.map(x => row(x)).join('') + cc.bot.filter(x => !cc.top.some(y => y.n === x.n)).map(x => row(x, 1)).join('') + '</div>';
  }
  /** 4.11: NV = 1 dòng gọn doanh số + hạng + chuyên cần (bấm mở Số liệu) */
  function monHtml(d) {
    const m = d.mon, c = d.myCc;
    if (!m && !c) return '';
    const cl = (v, lo, hi) => v == null ? '' : v >= hi ? 'good' : v < lo ? 'bad' : '';
    return '<button type="button" class="b4nv1" data-b4="db">' + ic('trophy') + '<span>' +
      (m ? 'Doanh số <b class="' + cl(m.pct, 70, 100) + '">' + (m.pct != null ? m.pct + '%' : vn(m.dt) + ' tr') + '</b>' + (m.hang ? ' · Hạng <b>' + m.hang + '/' + m.n + '</b>' : '') : 'Doanh số –') +
      (c ? ' · Chuyên cần <b class="' + cl(c.score, 80, 95) + '">' + c.score + '</b>' : '') + '</span>' + A().ic('chev', 'ic chev') + '</button>';
  }
  /** 4.11: việc ngày mai của NV */
  function maiHtml(m) {
    if (!m) return '';
    const L = [];
    if (m.ca) L.push(['ca', 'Ca ngày mai', m.ca]);
    if (m.mxh) L.push(['users', 'Leader ngày', 'Trực BCNB - MXH, gửi báo cáo ở Cuối ca']);
    if (m.img) L.push(['cam', 'Leader hình ảnh', 'Kiểm tra 8NTTT, gửi báo cáo ở Cuối ca']);
    (m.dk || []).forEach(x => L.push(['clip', 'Việc định kỳ', x]));
    if (!L.length) return '';
    return '<div class="b4h"><h2>Ngày mai của bạn · ' + esc(m.d.slice(8) + '/' + m.d.slice(5, 7)) + '</h2></div><div class="b4x sum" style="box-shadow:var(--a-sh)">' +
      L.map((x, i) => xRow({ i: x[0], c: '#475569', bg: 'var(--a-bsoft)', t: x[1], sub: x[2], attr: 'data-b4="mai"' }, i)).join('') + '<div class="pad"></div></div>';
  }
  function dkRows(list, mine) {
    return list.map(x => {
      const p = mine ? x.me : null, done = mine ? !!(p && p.done) : x.who === 'mot' ? x.people.some(y => y.done) : x.people.every(y => y.done || y.off);
      const nd = x.people.filter(y => y.done).length, now = new Date(), hm = now.getHours() * 60 + now.getMinutes(), dl = +x.dl.slice(0, 2) * 60 + +x.dl.slice(3);
      return '<button type="button" class="b4r" data-b4="dk1" data-tid="' + x.tid + '"><span class="tm">' + esc(x.dl) + '</span><span class="tx"><b>' + esc(x.name) + '</b><small>' +
        esc(mine ? (p.part || x.note || 'Việc định kỳ') : x.who === 'mot' ? (nd ? x.people[0].done.by + ' đã báo cáo' : 'Chưa ai báo cáo') : nd + '/' + x.people.length + ' người xong') + '</small></span>' +
        '<span class="st ' + (done ? 'ok' : hm > dl ? 'bad' : '') + '">' + (done ? 'Xong' : hm > dl ? 'Trễ' : 'Chưa') + '</span></button>';
    }).join('');
  }
  function gnRows(list) {
    return list.map(g => '<button type="button" class="b4r" data-b4="gn"><span class="tm" style="color:var(--a-red)">' + esc((g.due || '').slice(11)) + '</span><span class="tx"><b>Khắc phục: ' + esc(g.loi) + '</b><small>' + esc(g.note || '') + '</small></span><span class="st bad">' + (g.st === 'qua' ? 'Quá hạn' : 'Cần làm') + '</span></button>').join('');
  }
  /** Gọi từ renderCv: vị trí 'top' (trên thẻ navy) · 'mid' (dưới thẻ navy) · 'bot' (cuối trang) */
  function home(pos) {
    css();
    const d = B.d; if (!d) return '';
    if (Date.now() - B.t > 120000) { B.t = Date.now(); load(); }
    if (pos === 'top') {   // dòng chỉ lướt vào khi nội dung đổi (không chớp mỗi lần làm mới)
      if (lvl() < 2) return '';
      const h = xlHtml(d) + bietHtml(), same = h === B.lx; B.lx = h;
      return same ? h.replace(/<div class="b4x(?=[ "])/g, '<div class="b4x b4same') : h;
    }
    if (pos === 'mid') {
      let h = (isQL() && d.dkq ? dkRow(d.dkq) : '') + (d.ev && window.EV ? EV.row(d.ev) : '') + (d.kh && window.KHT ? KHT.row(d.kh) : '') + (d.ck && window.CKT ? CKT.row(d.ck) : '') + (d.kk && window.KK ? KK.row(d.kk) : '') + (isQL() && d.tg && window.TGI ? TGI.row(d.tg) : '') + (isQL() && d.lv && window.LVS ? LVS.row(d.lv) : '') + (d.qst && window.QST && !isQL() ? QST.row(d.qst) : '') + (d.cn && window.CNO ? CNO.row(d.cn) : '') + (d.snv && window.SNV ? SNV.row(d.snv) : '') + (d.bg && window.BGO ? BGO.row(d.bg) : '') + (d.pbh && window.PBH ? PBH.row(d.pbh) : '');
      if (!isQL() && me()) {
        h += monHtml(d);
        if (ME().pg) h += '<button type="button" class="a3-btn" data-b4="bh" style="margin:-6px 0 18px">' + ic('plus') + 'Nhập đơn bán hàng</button>';
        if (d.gn && d.gn.length) h += '<div class="b4h"><h2>Cần khắc phục</h2></div><div class="b4c">' + gnRows(d.gn) + '</div>';
        if (d.rs && d.rs.length) h += '<div class="b4h"><h2>Roadshow</h2></div><div class="b4c">' + d.rs.map(x => '<button type="button" class="b4r" data-b4="' + (x.dl ? 'rsd' : 'rs') + '"><span class="tm">' + esc(x.time || '--:--') + '</span><span class="tx"><b>Roadshow ' + (x.today ? 'hôm nay' : 'ngày mai') + '</b><small>Mở để xem tuyến và báo hoàn tất</small></span><span class="st ' + (x.done ? 'ok' : '') + '">' + (x.done ? 'Xong' : x.today ? 'Hôm nay' : 'Mai') + '</span></button>').join('') + '</div>';
        if (d.dk && d.dk.length) h += '<div class="b4h"><h2>Việc định kỳ hôm nay</h2></div><div class="b4c">' + dkRows(d.dk, true) + '</div>';
        if (new Date().getHours() >= 15) h += maiHtml(d.mai);
      }
      return h;
    }
    if (pos === 'bot') return '';   // 4.12: Chuyên cần chỉ còn ở Số liệu
    return '';
  }

  /* ---------- tải ảnh (dùng compress + uploadImage của trang chính) ---------- */
  function pickImgs(task, btn, cb, giu, mot, tem) {   // tem = chữ đóng lên ảnh kèm giờ chụp
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = !mot;
    inp.onchange = async () => {
      const fs = Array.from(inp.files || []); if (!fs.length) return;
      const old = btn.textContent; btn.disabled = true; const ids = [];
      try {
        for (let i = 0; i < fs.length; i++) { btn.textContent = 'Đang tải ' + (i + 1) + '/' + fs.length; ids.push(await api('uploadImage', me(), task, await compress(fs[i], 0, 0, tem && window.DAU5 ? await DAU5.tem(fs[i], tem) : null))); }
        cb(ids);
      } catch (e) { toast(e.message, 'err'); if (giu && ids.length) return cb(ids); }
      btn.disabled = false; btn.textContent = old;
    };
    inp.click();
  }

  /* ---------- Việc định kỳ ---------- */
  const CYC = { d: 'Mỗi ngày', w: 'Hằng tuần', m: 'Hằng tháng', once: 'Một lần' }, WHO = { ca: 'Toàn bộ người có ca', all: 'Toàn bộ (kể cả OFF)', xoay: 'Xoay vòng 1 người', mot: 'Cả nhóm, 1 bạn báo cáo là đủ' }, NHOM = { '': 'Tất cả', nam: 'Nhân viên nam', nu: 'Nhân viên nữ', nv: 'Nhân viên (trừ PG)', chon: 'Chọn người' };
  const tickK = tid => 'dkT_' + tid + '_' + new Date().toDateString(), tickCo = tid => { try { return JSON.parse(localStorage.getItem(tickK(tid))) || []; } catch (e) { return []; } };
  /* ảnh đã tải mà chưa đủ số: máy nhớ trong ngày, thoát ra vào lại vẫn còn */
  const anhK = tid => 'dkA_' + tid + '_' + new Date().toDateString(), anhCo = tid => { try { return JSON.parse(localStorage.getItem(anhK(tid))) || []; } catch (e) { return []; } }, anhLuu = (tid, l) => { try { l.length ? localStorage.setItem(anhK(tid), JSON.stringify(l)) : localStorage.removeItem(anhK(tid)); } catch (e) {} };
  const dmN = d => d.slice(8) + '/' + d.slice(5, 7), thuN = d => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00:00Z').getUTCDay()], gioN = t => new Date(t + 7 * 36e5).toISOString().slice(11, 16);
  /** Dòng Việc định kỳ ở trang Hôm nay của quản lý: ai đã nộp, việc nào chưa */
  function dkRow(l) {
    const xong = l.filter(x => x.x >= x.n && x.n).length, chua = l.filter(x => !(x.x >= x.n && x.n)), g = gioN(Date.now()), tre = chua.some(x => g >= x.dl);
    const mo = l.map(x => esc(x.t.replace(/^Lau kính mặt tiền: /, '')) + ': ' + (x.by ? esc(gon(x.by)) + ' ' + gioN(x.at) : x.n > 1 ? x.x + '/' + x.n + ' bạn' : x.x ? 'xong' : 'chưa')).join(' · ');
    return '<div class="b4c b4dkq"><button type="button" class="b4r" data-b4="go" data-go="dk"><span class="tx"><b>Việc định kỳ</b><small>' + (l.length ? mo : 'Hôm nay không có việc. Bấm để xem ngày trước') + '</small></span>' + (l.length ? '<span class="st ' + (!chua.length ? 'ok' : tre ? 'bad' : '') + '">' + xong + '/' + l.length + '</span>' : '') + ic('chev') + '</button></div>';
  }
  const temDk = (x, ten) => [me(), x.name, ten || ((x.people || []).find(p => p.n === me()) || {}).part].filter(Boolean).join(' · ');
  const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  function dkSheet(focus) {
    css();
    const s = A().sheet({ title: 'Việc định kỳ', html: '<div class="sk" style="height:200px"></div>' });
    let D = null, XEM = null;   // XEM = ngày cũ quản lý đang xem lại, null = hôm nay
    const draw = () => {
      const n = me(), mine = n ? D.list.filter(x => x.people.some(p => p.n === n)) : [];
      let h = '';
      if (mine.length) h += '<div class="b4h"><h2>Của tôi hôm nay</h2></div>' + mine.map(x => {
        const p = x.people.find(y => y.n === n);
        return '<div class="a3c"><b style="font-size:16px">' + esc(x.name) + '</b><div class="b4mu">Hạn ' + esc(x.dl) + (p.part ? ' · Phần của bạn: <b>' + esc(p.part) + '</b>' : '') + '</div>' +
          (x.note ? '<div class="b4mu" style="margin-top:4px">' + esc(x.note) + '</div>' : '') + (x.who === 'mot' && !p.done ? '<div class="b4mu" style="margin-top:4px">Việc chung của ' + esc(x.people.map(y => gon(y.n)).join(', ')) + '. 1 bạn báo cáo là đủ.</div>' : '') +
          (p.done ? '<div style="margin-top:10px;font-weight:800;color:var(--a-green)">Đã xong ' + new Date(p.done.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + (p.done.files.length ? ' · ' + p.done.files.length + ' ảnh' : '') + (p.done.by && p.done.by !== n ? ' · ' + esc(p.done.by) + ' đã báo cáo' : '') + '</div>' + (p.done.by && p.done.by !== n ? '' : '<button class="a3-btn sec" data-k="undo" data-t="' + x.tid + '" style="margin-top:8px">Làm lại</button>')
            : (x.tc || []).map((t, i) => { const on = tickCo(x.tid).indexOf(t) >= 0; return (i ? '' : '<div class="b4mu" style="margin:10px 0 2px;font-weight:800">Tick đủ rồi mới nộp</div>') + '<label class="vs-ck' + (on ? ' on' : '') + '"><input type="checkbox" data-dkt="' + x.tid + '" data-i="' + i + '"' + (on ? ' checked' : '') + '><i></i><span>' + esc(t) + '</span></label>'; }).join('') + '<textarea class="a3-ta" data-note="' + x.tid + '" rows="2" placeholder="Ghi chú (không bắt buộc)" style="margin-top:10px"></textarea>' +
              ((x.anh || []).length ? x.anh.map((t, i) => { const co = !!anhCo(x.tid)[i]; return '<button class="a3-btn' + (co ? ' sec' : '') + '" data-k="img1" data-t="' + x.tid + '" data-i="' + i + '" style="margin-top:8px">' + ic(co ? 'check' : 'cam') + (co ? 'Đã có ảnh ' + esc(t.toLowerCase()) + ', chụp lại' : 'Chụp ' + esc(t.toLowerCase())) + '</button>'; }).join('') + (x.anh.every((_, i) => anhCo(x.tid)[i]) ? '<button class="a3-btn" data-k="img1" data-t="' + x.tid + '" data-i="-1" style="margin-top:8px">' + ic('check') + 'Gửi báo cáo</button>' : '') :
              x.img ? '<button class="a3-btn" data-k="img" data-t="' + x.tid + '" style="margin-top:8px">' + ic('cam') + (x.so > 1 ? (anhCo(x.tid).length ? 'Thêm ảnh' : 'Chụp ảnh') + ' (' + anhCo(x.tid).length + '/' + x.so + ')' : 'Chụp ảnh và hoàn tất') + '</button>' : '<button class="a3-btn" data-k="ok" data-t="' + x.tid + '" style="margin-top:8px">' + ic('check') + 'Báo xong</button>')) + '</div>';
      }).join('');
      if (lvl() >= 2) {
        const X = XEM || D, cu = X.day && X.day !== X.nay;
        h += '<div class="b4h"><h2>' + (cu ? 'Cả siêu thị ngày ' + dmN(X.day) : 'Cả siêu thị hôm nay') + '</h2></div>' + (X.day ? '<div class="b4ng"><button type="button" data-k="ngay" data-d="' + (X.tr || '') + '" aria-label="Ngày có việc trước đó"' + (X.tr ? '' : ' disabled') + '>' + ic('chev') + '</button><b>' + (cu ? '' : 'Hôm nay, ') + thuN(X.day) + ' ' + dmN(X.day) + '</b><button type="button" data-k="ngay" data-d="' + (X.sau || '') + '" aria-label="Ngày sau"' + (X.sau ? '' : ' disabled') + '>' + ic('chev') + '</button></div>' : '') + (X.list.length ? X.list.map(x => '<div class="a3c"><b>' + esc(x.name) + '</b> <span class="b4mu">· hạn ' + esc(x.dl) + '</span>' +
          (x.who === 'mot' ? (p => '<div class="b4rk" style="padding:7px 0"><span class="nm">' + (p ? esc(gon(p.by)) + ' nộp lúc ' + gioN(p.at) : cu ? 'Không ai báo cáo' : 'Chưa ai báo cáo') + '<small>Giao chung: ' + esc(x.people.map(y => gon(y.n)).join(', ') || 'chưa có ai trong nhóm đi làm') + '</small></span>' + (p ? '<span class="st ok" style="font-size:12px;font-weight:800;color:var(--a-green)">' + (p.files.length ? '<a data-k="ph" data-f="' + esc(p.files.join(',')) + '" data-n="' + esc(p.by) + '" style="text-decoration:underline">' + p.files.length + ' ảnh</a> · ' : '') + 'Xong</span>' : '<span style="font-size:12px;font-weight:800;color:var(--a-red)">Chưa</span>') + '</div>')((x.people[0] || {}).done) : x.people.map(p => '<div class="b4rk" style="padding:7px 0"><span class="nm">' + esc(short(p.n)) + (p.part ? '<small>' + esc(p.part) + '</small>' : '') + '</span>' +
            (p.done ? '<span class="st ok" style="font-size:12px;font-weight:800;color:var(--a-green)">' + (p.done.files.length ? '<a data-k="ph" data-f="' + esc(p.done.files.join(',')) + '" data-n="' + esc(p.n) + '" style="text-decoration:underline">' + p.done.files.length + ' ảnh</a> · ' : '') + 'Xong</span>' : '<span style="font-size:12px;font-weight:800;color:' + (p.off ? 'var(--a-mut)' : 'var(--a-red)') + '">' + (p.off ? 'OFF' : 'Chưa') + '</span>') + '</div>').join('')) + '</div>').join('')
          : '<div class="b4e">' + (cu ? 'Ngày này' : 'Hôm nay') + ' không có việc định kỳ.</div>');
        h += '<div class="b4h"><h2>Mẫu việc</h2><span data-k="new" role="button" style="color:var(--a-ink);text-decoration:underline">Thêm việc</span></div><div class="b4c">' + (D.tpls || []).map(t =>
          '<button type="button" class="b4r" data-k="edit" data-t="' + t.id + '"><span class="tx"><b>' + esc(t.name) + '</b><small>' + CYC[t.cyc] + (t.cyc === 'w' ? ' ' + (t.dow || []).map(x => DOW[x - 1]).join(', ') : t.cyc === 'm' ? ' ngày ' + (t.dom || []).map(x => x >= 31 ? 'cuối' : x).join(', ') : t.cyc === 'once' ? ' ' + esc(t.date) : '') + ' · ' + WHO[t.who] + (t.nhom === 'chon' ? ' · ' + esc((t.pool || []).map(gon).join(', ')) : t.nhom ? ' · ' + NHOM[t.nhom] : '') + ' · hạn ' + esc(t.dl) + '</small></span><span class="st ' + (t.on ? 'ok' : '') + '">' + (t.on ? 'Bật' : 'Tắt') + '</span></button>').join('') + '</div>';
      } else if (!mine.length) h += '<div class="b4e">Hôm nay bạn không có việc định kỳ.</div>';
      s.body.innerHTML = h;
    };
    const reload = () => J('/api/dk').then(r => { D = r; XEM = null; draw(); }).catch(e => { s.body.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k, tid = +b.dataset.t;
      if (k === 'ngay') { const d = b.dataset.d; if (!d) return; b.disabled = true; try { const r = await J('/api/dk?d=' + d); if (d === r.nay) { D = r; XEM = null; } else XEM = r; const y = s.body.scrollTop; draw(); s.body.scrollTop = y; } catch (er) { toast(er.message, 'err'); b.disabled = false; } return; }
      const note = () => { const t = s.body.querySelector('[data-note="' + tid + '"]'); return t ? t.value : ''; };
      const done = async files => { try { D.list = (await J('/api/dk/done', { tid, note: note(), files, tick: ((D.list.find(y => y.tid === tid) || {}).tc || []).length })).list; toast('Đã báo xong'); A().ting && A().ting(); draw(); load(); } catch (er) { toast(er.message, 'err'); } };
      if (k === 'ok' || k === 'img' || k === 'img1') { const co = tickCo(tid), con = ((D.list.find(y => y.tid === tid) || {}).tc || []).filter(t => co.indexOf(t) < 0).length; if (con) return toast('Còn ' + con + ' tiêu chí chưa tick', 'err'); }
      if (k === 'ok') return done([]);
      if (k === 'img') { const x = D.list.find(y => y.tid === tid), so = (x && x.so) || 1; if (so < 2) return pickImgs('dk', b, ids => done(ids), 0, 0, temDk(x));
        const gui = async l => { await done(l); if (!D.list.some(y => y.tid === tid && y.people.some(p => p.n === me() && p.done))) return draw(); anhLuu(tid, []); };
        if (anhCo(tid).length >= so) return gui(anhCo(tid));
        return pickImgs('dk', b, ids => { const l = anhCo(tid).concat(ids).slice(0, 10), nt = note(); anhLuu(tid, l); if (l.length >= so) return gui(l); toast('Đã có ' + l.length + '/' + so + ' ảnh, thêm ' + (so - l.length) + ' ảnh nữa'); draw(); const el = s.body.querySelector('[data-note="' + tid + '"]'); if (el) el.value = nt; }, 1, 0, temDk(x)); }
      if (k === 'img1') { const x = D.list.find(y => y.tid === tid), i = +b.dataset.i, du = l => x.anh.every((_, j) => l[j]);   // ảnh có tên (mặt trong, mặt ngoài): mỗi nút 1 ảnh, đủ thì tự nộp
        const gui = async l => { await done(l.slice(0, x.anh.length)); if (!D.list.some(y => y.tid === tid && y.people.some(p => p.n === me() && p.done))) return draw(); anhLuu(tid, []); };
        if (i < 0) return gui(anhCo(tid));
        return pickImgs('dk', b, ids => { const l = anhCo(tid), nt = note(); l[i] = ids[0]; anhLuu(tid, l); if (du(l)) return gui(l); toast('Đã có ảnh, còn ' + x.anh.filter((_, j) => !l[j]).join(', ').toLowerCase()); draw(); const el = s.body.querySelector('[data-note="' + tid + '"]'); if (el) el.value = nt; }, 0, 1, temDk(x, x.anh[i])); }
      if (k === 'undo') { try { D.list = (await J('/api/dk/done', { tid, undo: 1 })).list; draw(); load(); } catch (er) { toast(er.message, 'err'); } return; }
      if (k === 'ph') return A().viewer(b.dataset.n, '', b.dataset.f.split(','), 0);
      if (k === 'new') return dkEdit(null, D, reload);
      if (k === 'edit') return dkEdit((D.tpls || []).find(t => t.id === tid), D, reload);
    });
    s.body.addEventListener('change', e => {
      const c = e.target; if (!c.dataset || !c.dataset.dkt) return;
      const x = D.list.find(y => y.tid === +c.dataset.dkt), t = x && x.tc[+c.dataset.i]; if (!t) return;
      const l = tickCo(x.tid).filter(y => y !== t); if (c.checked) l.push(t);
      try { localStorage.setItem(tickK(x.tid), JSON.stringify(l)); } catch (er) {}
      c.closest('label').classList.toggle('on', c.checked);
    });
    reload();
  }
  function dkEdit(t, D, done) {
    t = t || { name: '', cyc: 'w', dow: [1], dom: [1], who: 'ca', parts: [], dl: '17:00', img: true, note: '', on: true, pool: [] };
    const s = A().sheet({ title: t.id ? 'Sửa việc định kỳ' : 'Thêm việc định kỳ' });
    const chips = (name, opts, cur, multi) => '<div class="a3-chips" data-g="' + name + '">' + opts.map(o => '<button type="button" class="a3-chip' + ((multi ? cur.indexOf(o[0]) >= 0 : cur === o[0]) ? ' on' : '') + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>').join('') + '</div>';
    const draw = () => {
      s.body.innerHTML = '<div class="b4f"><label class="lb">Tên việc</label><input class="a3-in" id="dkN" value="' + esc(t.name) + '" placeholder="VD: Tổng vệ sinh kính">' +
        '<label class="lb">Chu kỳ</label>' + chips('cyc', Object.keys(CYC).map(k => [k, CYC[k]]), t.cyc) +
        (t.cyc === 'w' ? '<label class="lb">Thứ</label>' + chips('dow', DOW.map((x, i) => [i + 1, x]), t.dow || [], true) : '') +
        (t.cyc === 'm' ? '<label class="lb">Ngày trong tháng (31 = ngày cuối tháng)</label><input class="a3-in" id="dkDom" value="' + esc((t.dom || []).join(', ')) + '" inputmode="numeric">' : '') +
        (t.cyc === 'once' ? '<label class="lb">Ngày</label><input class="a3-in" id="dkDate" type="date" value="' + esc(t.date || '') + '">' : '') +
        '<label class="lb">Ai làm</label>' + chips('who', Object.keys(WHO).map(k => [k, WHO[k]]), t.who) +
        '<label class="lb">Nhóm nhận việc</label>' + chips('nhom', Object.keys(NHOM).map(k => [k, NHOM[k]]), t.nhom || '') + (t.nhom === 'chon' ? '<label class="lb">Ai nhận việc</label>' + chips('pool', (D.staff || []).map(n => [n, gon(n)]), t.pool || [], true) : '') +
        '<label class="lb">Chia phần (mỗi dòng 1 khu / ngành hàng, mỗi người 1 phần)</label><textarea class="a3-ta" id="dkP" rows="4">' + esc((t.parts || []).join('\n')) + '</textarea>' +
        '<label class="lb">Tiêu chí phải tick (mỗi dòng 1 ý, bỏ trống nếu không cần)</label><textarea class="a3-ta" id="dkTc" rows="4">' + esc((t.tc || []).join('\n')) + '</textarea>' +
        '<label class="lb">Hạn trong ngày</label><input class="a3-in" id="dkDl" type="time" value="' + esc(t.dl) + '">' +
        '<label class="lb">Ghi chú cho NV</label><input class="a3-in" id="dkNo" value="' + esc(t.note || '') + '">' +
        '<div class="b4sw"><span><b>Bắt buộc ảnh</b><small>NV phải chụp ảnh mới báo xong</small></span><input type="checkbox" id="dkImg"' + (t.img ? ' checked' : '') + '></div>' +
        '<label class="lb">Tên từng ảnh (mỗi dòng 1 ảnh, bỏ trống nếu không cần)</label><textarea class="a3-ta" id="dkAn" rows="2" placeholder="VD: Mặt trong">' + esc((t.anh || []).join('\n')) + '</textarea>' +
        '<label class="lb">Số ảnh ít nhất</label><input class="a3-in" id="dkSo" type="number" min="1" max="10" inputmode="numeric" value="' + (t.so || 1) + '">' +
        '<div class="b4sw"><span><b>Đang bật</b><small>Tắt thì không giao, không nhắc</small></span><input type="checkbox" id="dkOn"' + (t.on !== false ? ' checked' : '') + '></div>' +
        '<button class="a3-btn" id="dkSave" style="margin-top:12px">Lưu</button>' + (t.id ? '<button class="a3-btn red" id="dkDel" style="margin-top:8px">Xoá việc này</button>' : '') + '</div>';
    };
    const read = () => {
      const v = id => { const el = s.body.querySelector('#' + id); return el ? el.value : null; };
      t.name = v('dkN'); t.parts = (v('dkP') || '').split('\n').map(x => x.trim()).filter(Boolean); t.tc = (v('dkTc') || '').split('\n').map(x => x.trim()).filter(Boolean); t.dl = v('dkDl') || t.dl; t.note = v('dkNo');
      if (v('dkDom') != null) t.dom = v('dkDom').split(/[^\d]+/).map(Number).filter(Boolean);
      if (v('dkDate') != null) t.date = v('dkDate');
      t.anh = (v('dkAn') || '').split('\n').map(x => x.trim()).filter(Boolean); t.so = t.anh.length || +v('dkSo') || 1; t.img = s.body.querySelector('#dkImg').checked; t.on = s.body.querySelector('#dkOn').checked;
    };
    s.body.addEventListener('click', async e => {
      const c = e.target.closest('.a3-chip');
      if (c) { read(); const g = c.parentNode.dataset.g, v = g === 'dow' ? +c.dataset.v : c.dataset.v;
        if (g === 'dow') { const i = t.dow.indexOf(v); i >= 0 ? t.dow.splice(i, 1) : t.dow.push(v); } else if (g === 'pool') { t.pool = t.pool || []; const i = t.pool.indexOf(v); i >= 0 ? t.pool.splice(i, 1) : t.pool.push(v); c.classList.toggle('on', i < 0); return; } else t[g] = v; draw(); return; }
      if (e.target.closest('#dkSave')) { read(); try { await J('/api/dk/save', { id: t.id, d: t, on: t.on }); toast('Đã lưu'); s.close(); done(); } catch (er) { toast(er.message, 'err'); } }
      if (e.target.closest('#dkDel')) { if (!(await window.ask({ t: 'Xoá việc "' + t.name + '"?', ok: 'Xoá', danger: true }))) return; await J('/api/dk/del', { id: t.id }); s.close(); done(); }
    });
    draw();
  }

  /* ---------- Ghi nhận NV ---------- */
  function gnSheet(ten) {
    css();
    const s = A().sheet({ title: lvl() >= 2 ? 'Ghi nhận nhân viên' : 'Ghi nhận của tôi', html: '<div class="sk" style="height:200px"></div>' });
    let D = null; const F = { name: typeof ten === 'string' ? ten : '', loi: '', muc: 'nhac', fix: false };
    const draw = () => {
      let h = '';
      if (lvl() >= 2) h += '<div class="a3c b4f"><b style="font-size:16px">Ghi nhận mới</b><label class="lb">Nhân viên</label><div class="a3-chips">' + D.staff.map(n => '<button type="button" class="a3-chip' + (F.name === n ? ' on' : '') + '" data-n="' + esc(n) + '">' + esc(short(n)) + '</button>').join('') + '</div>' +
        '<label class="lb">Lỗi</label><div class="a3-chips">' + D.loi.map(l => '<button type="button" class="a3-chip' + (F.loi === l ? ' on' : '') + '" data-l="' + esc(l) + '">' + esc(l) + '</button>').join('') + '</div>' +
        '<label class="lb">Mức</label><div class="a3-chips"><button type="button" class="a3-chip' + (F.muc === 'nhac' ? ' on' : '') + '" data-m="nhac">Nhắc nhở</button><button type="button" class="a3-chip' + (F.muc === 'vp' ? ' on' : '') + '" data-m="vp">Vi phạm</button></div>' +
        '<div class="b4mu" style="margin-top:6px">Nhắc lần 2 cùng lỗi trong tháng tự tính vi phạm.</div>' +
        '<label class="lb">Nội dung</label><textarea class="a3-ta" id="gnNote" rows="2" placeholder="VD: Không đeo bảng tên lúc 9:00"></textarea>' +
        '<div class="b4sw"><span><b>Yêu cầu khắc phục</b><small>NV phải báo đã sửa trước hạn</small></span><input type="checkbox" id="gnFix"' + (F.fix ? ' checked' : '') + '></div>' +
        (F.fix ? '<label class="lb">Hạn khắc phục</label><input class="a3-in" id="gnDue" type="datetime-local"><div class="b4sw"><span><b>Cần ảnh</b></span><input type="checkbox" id="gnImg"></div>' : '') +
        '<button class="a3-btn" id="gnGo" style="margin-top:10px">Ghi nhận và báo NV</button></div>';
      const rows = D.rows;
      h += '<div class="b4h"><h2>Tháng ' + +D.m.slice(5) + '</h2><span>' + rows.length + ' lượt</span></div>' + (rows.length ? '<div class="b4c">' + rows.map(g => {
        const due = g.due ? g.due.slice(11) + ' ' + g.due.slice(8, 10) + '/' + g.due.slice(5, 7) : '';
        return '<div class="b4r" style="flex-wrap:wrap"><span class="tx"><b>' + (lvl() >= 2 ? esc(short(g.name)) + ' · ' : '') + esc(g.loi) + '</b><small>' + (g.muc === 'vp' ? 'Vi phạm' : 'Nhắc nhở') + ' · ' + new Date(g.at).toLocaleDateString('vi-VN') + ' · ' + esc(g.by_ || '') + (g.note ? ' · ' + esc(g.note) : '') + (due ? ' · khắc phục trước ' + due : '') + '</small>' +
          (g.st === 'xong' ? '<small style="color:var(--a-green);font-weight:700">Đã khắc phục' + (g.fix_note ? ': ' + esc(g.fix_note) : '') + (g.fix_files.length ? ' · <a data-ph="' + esc(g.fix_files.join(',')) + '" style="text-decoration:underline">' + g.fix_files.length + ' ảnh</a>' : '') + '</small>' : '') + '</span>' +
          (g.due && g.st !== 'xong' && g.name === me() ? '<button class="a3-btn" data-fix="' + g.id + '" data-img="' + g.need_img + '" style="width:auto;min-height:38px;font-size:13px">Báo đã sửa</button>' : '') +
          (g.st === 'qua' ? '<span class="st bad">Quá hạn</span>' : '') +
          (lvl() >= 2 ? '<button class="a3-chip" data-del="' + g.id + '" style="min-height:32px;font-size:12px">Huỷ</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="b4e">Chưa có ghi nhận nào.</div>');
      s.body.innerHTML = h;
      const fx = s.body.querySelector('#gnFix'); if (fx) fx.onchange = () => { F.fix = fx.checked; F.note = (s.body.querySelector('#gnNote') || {}).value; draw(); if (F.note) s.body.querySelector('#gnNote').value = F.note; };
    };
    const reload = () => J('/api/gn').then(r => { D = r; draw(); }).catch(e => { s.body.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; });
    s.body.addEventListener('click', async e => {
      const t = e.target, keep = () => { F.note = (s.body.querySelector('#gnNote') || {}).value || ''; };
      const n = t.closest('[data-n]'), l = t.closest('[data-l]'), m = t.closest('[data-m]');
      if (n || l || m) { keep(); if (n) F.name = n.dataset.n; if (l) F.loi = l.dataset.l; if (m) F.muc = m.dataset.m; draw(); s.body.querySelector('#gnNote').value = F.note; return; }
      if (t.closest('#gnGo')) {
        if (!F.name || !F.loi) return toast('Chọn nhân viên và lỗi', 'err');
        const due = (s.body.querySelector('#gnDue') || {}).value || '';
        if (F.fix && !due) return toast('Chọn hạn khắc phục', 'err');
        try {
          const r = await J('/api/gn', { name: F.name, loi: F.loi, muc: F.muc, note: s.body.querySelector('#gnNote').value, due: due ? due.replace('T', ' ') : '', img: !!(s.body.querySelector('#gnImg') || {}).checked });
          toast(r.up ? 'Lần 2 trong tháng: đã tính vi phạm' : r.bb ? 'Đã ghi nhận · ' + r.bb.ten + ' (bậc ' + r.bb.bac + '/4)' : 'Đã ghi nhận và báo ' + short(F.name)); F.name = ''; F.loi = ''; F.fix = false; reload();
        } catch (er) { toast(er.message, 'err'); }
        return;
      }
      const fix = t.closest('[data-fix]');
      if (fix) {
        const note = prompt('Ghi chú khắc phục (không bắt buộc)') || '';
        const go = files => J('/api/gn/fix', { id: +fix.dataset.fix, note, files }).then(() => { toast('Đã báo Quản lý'); reload(); load(); }).catch(er => toast(er.message, 'err'));
        return fix.dataset.img === '1' ? pickImgs('gn', fix, go) : go([]);
      }
      const del = t.closest('[data-del]');
      if (del) { if (!(await window.ask({ t: 'Huỷ ghi nhận này?', d: 'Vi phạm tương ứng cũng bị huỷ.', ok: 'Huỷ ghi nhận', danger: true }))) return; await J('/api/gn/del', { id: +del.dataset.del }).catch(er => toast(er.message, 'err')); reload(); }
      const ph = t.closest('[data-ph]'); if (ph) A().viewer('Ảnh khắc phục', '', ph.dataset.ph.split(','), 0);
    });
    reload();
  }

  /* ---------- Chuyên cần ---------- */
  function ccHtml(d) {
    const n = me();
    const badge = x => (x.rank <= 3 && x.score >= 90 ? '<span class="b4bd">Top ' + x.rank + '</span>' : '') + (x.need >= 10 && x.pct === 100 && !x.vp ? '<span class="b4bd">Chuẩn giờ</span>' : '');
    return '<div class="b4mu" style="margin:0 4px 10px">Điểm = % việc đúng hạn − 5 điểm mỗi lỗi. OFF, báo nghỉ không tính.</div>' + (d.list.length ? '<div class="b4h" data-cps data-cp="Chuyên cần|' + esc(d.label) + '"><h2>Xếp hạng</h2></div><div class="b4c">' + d.list.map(x =>
      '<div class="b4rk' + (x.n === n ? ' me' : '') + '"><span class="n' + (x.rank <= 3 ? ' g' + x.rank : '') + '">' + x.rank + '</span><span class="nm">' + esc(short(x.n)) + badge(x) +
      '<small>Đúng hạn ' + x.ok + '/' + x.need + (x.late ? ' · trễ ' + x.late : '') + (x.miss ? ' · bỏ ' + x.miss : '') + (x.vp ? ' · ' + x.vp + ' lỗi' : '') + '</small></span><span class="sc' + (x.score < 80 ? ' bad' : '') + '">' + x.score + '</span></div>').join('') + '</div>'
      : '<div class="b4e">Chưa có dữ liệu.</div>');
  }
  function ccBlock(el) {
    css();
    const st = { p: 'w', off: 0 };
    const draw = async () => {
      el.innerHTML = '<div class="b4seg"><button data-p="w" class="' + (st.p === 'w' ? 'on' : '') + '">Tuần</button><button data-p="m" class="' + (st.p === 'm' ? 'on' : '') + '">Tháng</button></div><div class="sk" style="height:200px"></div>';
      try {
        const d = await J('/api/cc?p=' + st.p + '&off=' + st.off);
        el.innerHTML = '<div class="b4seg"><button data-p="w" class="' + (st.p === 'w' ? 'on' : '') + '">Tuần</button><button data-p="m" class="' + (st.p === 'm' ? 'on' : '') + '">Tháng</button></div>' +
          '<div class="b4h"><button data-o="1" class="a3-chip" style="min-width:44px;min-height:44px;justify-content:center">‹</button><h2 style="flex:1;text-align:center">' + esc(d.label) + '</h2><button data-o="-1" class="a3-chip" style="min-width:44px;min-height:44px;justify-content:center"' + (st.off ? '' : ' disabled') + '>›</button></div>' + ccHtml(d);
      } catch (e) { el.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; }
    };
    el.onclick = e => { const p = e.target.closest('[data-p]'), o = e.target.closest('[data-o]'); if (p) { st.p = p.dataset.p; st.off = 0; draw(); } if (o && !o.disabled) { st.off = Math.max(0, st.off + +o.dataset.o); draw(); } };
    draw();
  }
  function ccSheet() { const s = A().sheet({ title: 'Chuyên cần' }); ccBlock(s.body); }

  /* ---------- Cài đặt nhắc việc + báo cáo ---------- */
  function cfgSheet() {
    css();
    const s = A().sheet({ title: 'Nhắc việc · Vi phạm · Báo cáo', html: '<div class="sk" style="height:200px"></div>' });
    const L = [['nhac', 'Nhắc 3 bậc', '30 phút trước hạn nhắc NV · tới hạn báo Leader · trễ 1 giờ báo QL'], ['autovp', 'Tự ghi vi phạm', '23:00 ghi lỗi cho việc trễ / không làm (trừ OFF, báo nghỉ). Bắt đầu từ 01/01/2027'],
      ['quy', 'Kiểm quỹ theo giờ', '14:45, 15:30, 21:00, 21:45. Hết ca từ 30 phút mà 15:30 hoặc 21:45 vẫn còn giữ = lỗi + báo QL'], ['silent', 'Cảnh báo script CVQL', 'Script im quá 15 phút trong giờ làm thì báo'],
      ['bc', 'Báo cáo QL', '07:30 · cuối ngày 22:05 · tuần (CN) · tháng (ngày cuối)']];
    let C = null;
    const draw = () => {
      s.body.innerHTML = '<div class="a3c">' + L.map(x => '<div class="b4sw" style="border-top:0"><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span><input type="checkbox" data-c="' + x[0] + '"' + (C.cfg[x[0]] ? ' checked' : '') + '></div>').join('') + '</div>' +
        '<div class="a3c b4f"><b>Tên Quản lý trên lịch</b><div class="b4mu">Báo cáo chỉ gửi khi Quản lý / Trưởng ca đang trong ca; ngoài ca giữ lại tới ca sau. Để trống = gửi Quản lý luôn.</div>' +
        '<select class="a3-sel" id="cfQl" style="margin-top:8px"><option value="">(Gửi luôn, không theo ca)</option>' + C.staff.map(n => '<option' + (C.cfg.ql === n ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select>' +
        '' +
        '<button class="a3-btn" id="cfSave">Lưu</button></div>' +
        '<div class="a3c"><b>Gửi thử báo cáo ngay</b><div class="b4mu">' + (C.hold ? C.hold + ' tin đang chờ người nhận vào ca' : 'Không có tin đang chờ') + '</div><div class="a3-chips" style="margin-top:8px">' +
        [['sang', 'Sáng'], ['toi', 'Cuối ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng']].map(x => '<button class="a3-chip" data-t="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>';
    };
    s.body.addEventListener('change', async e => { const c = e.target.dataset && e.target.dataset.c; if (!c) return; try { C.cfg = (await J('/api/b4/cfg', { [c]: e.target.checked })).cfg; toast('Đã lưu'); } catch (er) { toast(er.message, 'err'); } });
    s.body.addEventListener('click', async e => {
      if (e.target.closest('#cfSave')) { try { C.cfg = (await J('/api/b4/cfg', { ql: s.body.querySelector('#cfQl').value })).cfg; toast('Đã lưu'); } catch (er) { toast(er.message, 'err'); } }
      const t = e.target.closest('[data-t]'); if (t) { try { await J('/api/b4/test', { k: t.dataset.t }); toast('Đã gửi (hoặc giữ chờ vào ca)'); } catch (er) { toast(er.message, 'err'); } }
    });
    J('/api/b4/cfg').then(r => { C = r; draw(); }).catch(e => { s.body.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; });
  }

  /* ---------- nút Tôi (NV, PG; từ 4.47 quản lý dùng Menu trong app3.js) ---------- */
  function toiSheet() {
    css();
    const T = A().T, rows = [];
    const n = me(), pg = !!ME().pg && !isQL();
    if (n) rows.push(T('t_ca', 'Lịch của tôi', 'ca', 'violet', { go: () => A().tileGo('ca') }),
      T('t_vp', 'Vi phạm của tôi', 'bellR', 'red', { go: () => A().tileGo('vp') }), T('t_gn', 'Ghi nhận · khắc phục', 'clip', 'amber', { go: gnSheet }));
    if (pg) rows.push(T('t_db', 'Số liệu', 'th', 'indigo', { go: () => A().setMain('db') }));
    rows.push(T('t_gy', isQL() && !ME().ql ? 'Góp ý của nhân viên' : 'Góp ý cho Quản lý', 'msg', 'indigo', { go: () => A().gopy() }), T('t_acc', 'Tài khoản · máy này', 'user', 'slate', { go: () => window.TB && TB.menu() }));
    const s = A().sheet({ title: (ME().show || n || 'Tôi'), full: false, html: '<div class="ml">' + rows.map(A().rowHtml).join('') + '</div>' });
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-a3t]'); if (!b) return; e.stopPropagation(); const it = rows.find(x => x.k === b.dataset.a3t); if (it) { if (it.k !== 't_acc') s.close(); setTimeout(() => it.go(), it.k === 't_acc' ? 0 : 250); } }, true);
  }

  /* ---------- Số liệu: Doanh số | Chuyên cần ---------- */
  function dbTop(t) {
    css();
    if (t.querySelector('#b4dbSeg')) return;
    t.insertAdjacentHTML('afterbegin', '<div class="b4seg" id="b4dbSeg"><button data-s="ds" class="on">Doanh số</button><button data-s="ev" hidden>Event</button><button data-s="tu">Tuần</button><button data-s="cc">Chuyên cần</button></div><div id="b4Kd"></div><div id="b4dbEv" hidden></div><div id="b4dbTu" hidden></div><div id="b4dbCc" hidden></div>');
    kdFill(); evVis(); if (!B.d) load();
    t.querySelector('#b4dbSeg').onclick = e => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      t.querySelectorAll('#b4dbSeg button').forEach(x => x.classList.toggle('on', x === b));
      const k = b.dataset.s, fr = t.querySelector('#dbFr'), box = t.querySelector('#b4dbCc'), ev = t.querySelector('#b4dbEv'), tu = t.querySelector('#b4dbTu'), kd = t.querySelector('#b4Kd');
      if (fr) fr.style.display = k === 'ds' ? 'block' : 'none'; box.hidden = k !== 'cc'; ev.hidden = k !== 'ev'; tu.hidden = k !== 'tu'; kd.hidden = k === 'ev' || k === 'tu';
      if (k === 'cc' && !box.dataset.on) { box.dataset.on = 1; ccBlock(box); }
      if (k === 'ev' && window.EV) { if (!ev.dataset.on) { ev.dataset.on = 1; B.evDraw = EV.block(ev); } else if (B.evDraw) B.evDraw(true); }
      if (k === 'tu' && window.TUAN) { if (!tu.dataset.on) { tu.dataset.on = 1; B.tuDraw = TUAN.block(tu); } else if (B.tuDraw) B.tuDraw(); }
      if (k !== 'ev' && scrollY > 0) scrollTo(0, 0);
      if (k === 'ds') dispatchEvent(new Event('resize'));
    };
  }
  function evVis() { const b = document.querySelector('#b4dbSeg [data-s=ev]'); if (b) b.hidden = !(lvl() >= 2 || (B.d && B.d.ev)); }
  function evOpen() { A().setMain('db'); setTimeout(() => { const b = document.querySelector('#b4dbSeg [data-s=ev]'); if (b) { b.hidden = false; b.click(); } }, 300); }

  /* ---------- bấm trên trang chủ ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-b4]'); if (!b) return;
    const k = b.dataset.b4;
    if (k === 'db') return A().setMain('db');
    if (k === 'sai') { const x = B.d && B.d.sai && B.d.sai[+b.dataset.j]; return x && saiOpen(x); }
    if (k === 'chat') return window.CHAT && CHAT.list();
    if (k === 'mai') return A().tileGo('ca');
    if (k === 'cc') return ccSheet();
    if (k === 'ev') return evOpen();
    if (k === 'bh') return A().tileGo('bh');
    if (k === 'rs' || k === 'rsd') return A().tileGo(k);
    if (k === 'gn') return gnSheet();
    if (k === 'dk1') return dkSheet(+b.dataset.tid);
    if (k === 'go') {
      const g = b.dataset.go;
      if (g === 'dk') return dkSheet();
      if (g === 'gn') return gnSheet();
      return A().tileGo(g === 'quy' ? 'ov_quy' : g === 'cvql' ? 'ov_don' : g === 'cvqlcf' ? 'cvqlcf' : g, b);
    }
  });
  function hash() {
    const h = location.hash;
    const m = [[/#dk/, dkSheet], [/#gn/, gnSheet], [/#cc/, ccSheet]].find(x => x[0].test(h));
    if (m) { history.replaceState(null, '', '/'); setTimeout(m[1], 500); }
  }
  /** 4.51: các phần rời cho trang Hôm nay của NV (VIEC) */
  function phan() {
    css(); const d = B.d; if (!d) return {}; if (Date.now() - B.t > 120000) { B.t = Date.now(); load(); }
    return { ev: d.ev && window.EV ? EV.row(d.ev) : '', mon: monHtml(d), mai: new Date().getHours() >= 15 ? d.mai : null };
  }
  window.B4 = { home, load, evOpen, phan, data: () => B.d, kpi: () => B.d && B.d.kpi, kk: () => B.d && B.d.kk, tg: () => B.d && B.d.tg, lv: () => B.d && B.d.lv, qst: () => B.d && B.d.qst, vpp: () => B.d && B.d.vpp, snv: () => B.d && B.d.snv, cn: () => B.d && B.d.cn, jc: () => B.d && B.d.jc, qt: () => B.d && B.d.qt, cca: () => B.d && B.d.cca, kh: () => B.d && B.d.kh, ck: () => B.d && B.d.ck, bg: () => B.d && B.d.bg, pbh: () => B.d && B.d.pbh, dkSheet, gnSheet, ccSheet, cfgSheet, toiSheet, dbTop, open: u => { if (/#(db|ev)\b/.test(u)) { /#ev/.test(u) ? evOpen() : A().setMain('db'); return true; } const m = [[/#dk/, dkSheet], [/#gn/, gnSheet], [/#cc/, ccSheet]].find(x => x[0].test(u)); if (m) { m[1](); return true; } return false; } };
  document.addEventListener('DOMContentLoaded', () => { if (!localStorage.getItem('tok')) return; css(); load(); hash(); setInterval(() => { if (document.visibilityState === 'visible') load(); }, 180000); });
})();
