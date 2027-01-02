/* 1896 Công việc · bản 3.0 — khung giao diện mới (thiết kế: app/THIET_KE.md)
   Công việc (lưới ô → thư mục → bảng trượt) · Thông báo (Cần làm / Đã xong, ✓ 👁, khẩn, đảo) · Dashboard · Góp ý.
   Màn cũ trong index.html (việc, tổng hợp cũ, sơ đồ VS, quản trị, tạo thông báo) được chuyển vào bảng trượt khi mở. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ME = () => window.ME || {};
  const isAdmin = () => ME().role === 'admin';
  const lvl = () => ME().level || 0;
  const vnDate = (ms) => new Date(ms || Date.now()).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
  const vnHm = ms => new Date(ms).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false });
  const dmy = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  const when = ms => { const d = vnDate(ms); return d === vnDate() ? vnHm(ms) : vnHm(ms) + ' · ' + d.slice(8, 10) + '/' + d.slice(5, 7); };
  const tm = hm => { const p = String(hm).split(':'); return +p[0] * 60 + +(p[1] || 0); };

  async function J(path, data) {
    let r;
    try {
      r = await fetch(path, data === undefined ? { headers: { Authorization: 'Bearer ' + (LS.get('tok') || '') } }
        : { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (LS.get('tok') || '') }, body: JSON.stringify(data) });
    } catch (e) { throw new Error('Không có mạng, thử lại sau.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Lỗi ' + r.status);
    return j;
  }
  const toast = (m, t) => window.toast && window.toast(m, t);

  /* ---------------- Icon nét (SVG 24) ---------------- */
  const P = {
    home: '<path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5z"/><path d="M9.5 21v-6h5v6"/>',
    tt: '<path d="M3 10v4a1 1 0 0 0 1 1h3l5 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M16 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    vs: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8zM5.5 15l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6L3.3 17.2l1.6-.6z"/>',
    ca: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7.5 14h3M13.5 14h3M7.5 17.5h3"/>',
    th: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
    tr: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    rs: '<path d="M3 16V8.5A1.5 1.5 0 0 1 4.5 7H14v9"/><path d="M14 10h4l3 3.5V16h-7"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
    kv: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    ld: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
    tb: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/><path d="M19.5 4.5l1.5-1.5M4.5 4.5 3 3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    qt: '<path d="M12 3 5 6v5.5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.6 2.4 4.4 5 4.6"/>',
    rise: '<path d="M12 2v7M4.9 10.9l1.4 1.4M2 18h2M20 18h2M19.1 10.9l-1.4 1.4M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>',
    set: '<path d="M12 9V2M4.9 10.9l1.4 1.4M2 18h2M20 18h2M19.1 10.9l-1.4 1.4M22 22H2M16 5l-4 4-4-4M16 18a4 4 0 0 0-8 0"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3M14 9l2 2"/>',
    live: '<rect x="6.5" y="3" width="11" height="18" rx="2.5"/><circle cx="12" cy="10" r="2.2"/><path d="M8.8 16.5c.5-1.8 1.7-2.7 3.2-2.7s2.7.9 3.2 2.7M3.5 8.5v7M20.5 8.5v7"/>',
    cam: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
    fb: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5a.5.5 0 0 1 .5-.5z"/>',
    bellR: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/><path d="M12 7v4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4.5M12 17.5v.5"/>',
    xep: '<path d="M21 11V7.5A2.5 2.5 0 0 0 18.5 5h-13A2.5 2.5 0 0 0 3 7.5v11A2.5 2.5 0 0 0 5.5 21H11M3 10h18M8 3v4M16 3v4"/><path d="M14 15.5h6.5l-2-2M21 19h-6.5l2 2"/>',
    jc: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    msg: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    img: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    chat: '<path d="M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.4S17 3 12 3z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    bill: '<path d="M6 3h12v18l-2.4-1.6L13.2 21l-1.2-.9-1.2.9-2.4-1.6L6 21z"/><path d="M9 8h6M9 12h6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
    box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
    mega: '<path d="M3 10v4a1 1 0 0 0 1 1h3l7 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M17.5 8.5a5 5 0 0 1 0 7M20 6a8.5 8.5 0 0 1 0 12"/>',
    bed: '<path d="M3 18V6M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.8"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.4 11.5h11l2-8H6.6"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.6 4M16 6h3.5a3 3 0 0 1-3.6 4M12 13v4M8 20h8M9.5 17h5"/>',
    bot: '<rect x="4" y="7" width="16" height="12" rx="3.5"/><path d="M12 3v4M9 12.5h.01M15 12.5h.01M9.5 16h5"/>',
    print: '<path d="M7 8V3.5h10V8M7 17H4.5A1.5 1.5 0 0 1 3 15.5v-6A1.5 1.5 0 0 1 4.5 8h15A1.5 1.5 0 0 1 21 9.5v6a1.5 1.5 0 0 1-1.5 1.5H17"/><path d="M7 14h10v6.5H7zM17 11h.01"/>',
    sach: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20M9 7.5h7"/>',
    tim: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m20 20-4.4-4.4"/>',
    tel: '<path d="M6.2 3.5h3l1.6 4.2-2 1.5a12.5 12.5 0 0 0 6 6l1.5-2 4.2 1.6v3a2 2 0 0 1-2.2 2A16.6 16.6 0 0 1 4.2 5.7a2 2 0 0 1 2-2.2z"/>',
    sum: '<path d="M4 4h16v16H4z"/><path d="M8 15l3-3 2 2 4-5"/>'
  };
  const TT_PATH = '<path fill="currentColor" stroke="none" d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>';
  const DUO = { tt: 1, ca: 1, tr: 1, kv: 1, ld: 1, tb: 1, qt: 1, user: 1, msg: 1, bellR: 1, cam: 1, map: 1 };
  const ic = (k, cls) => k === 'ttb' ? '<svg class="' + (cls || 'ic') + '" viewBox="0 0 24 24" aria-hidden="true">' + TT_PATH + '</svg>'
    : '<svg class="' + (cls || 'ic') + (DUO[k] ? ' duo' : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[k] || '') + '</svg>';

  /* ---------------- CSS (data-keep: tự lo sáng/tối) ---------------- */
  const CSS = `
:root:root{--a-bg:#F2F4F8;--a-card:#FFFFFF;--a-ink:#0F172A;--a-ink2:#334155;--a-mut:#475569;--a-line:#E5E7EB;--a-blue:#1F6FEB;--a-blue2:#1558C9;--a-bsoft:#E8F0FE;--a-yel:#FFC400;--a-red:#E11D48;--a-rsoft:#FFE4E8;--a-green:#16A34A;--a-gsoft:#DCFCE7;--a-or:#EA580C;--a-osoft:#FFEDD5;
  --a-glass:rgba(255,255,255,.78);--a-sh:0 1px 2px rgba(15,23,42,.05),0 8px 24px -12px rgba(15,23,42,.18);--a-spring:cubic-bezier(.34,1.45,.64,1);--a-ease:cubic-bezier(.2,.8,.2,1);
  --bg:#F2F4F8;--blue:#1F6FEB;--navy:#0F2B66;--navy2:#123A85}
html[data-theme=dark]:root{--a-bg:#000;--a-card:#1C1C1E;--a-ink:#F2F2F7;--a-ink2:#D1D1D6;--a-mut:#AEAEB2;--a-line:#38383A;--a-blue:#4C8DFF;--a-blue2:#2F7BFF;--a-bsoft:#16243D;--a-rsoft:#3B1820;--a-gsoft:#14301F;--a-osoft:#3A2412;--a-red:#FF5470;--a-green:#34D399;--a-or:#FB923C;
  --a-glass:rgba(28,28,30,.78);--a-sh:0 1px 2px rgba(0,0,0,.5);--bg:#000;--card:#1C1C1E;--line:#38383A;--ink:#F2F2F7;--ink2:#D1D1D6;--muted:#AEAEB2;--shadow:none;--blue:#4C8DFF}
html,body{background:var(--a-bg)!important}
body{font-size:14px}
.ic{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
/* đầu trang trắng, cuộn xuống thu thành thanh mỏng mờ kính */
header.top.top{background:var(--a-bg);color:var(--a-ink);box-shadow:none;transition:background-color .3s,box-shadow .3s,backdrop-filter .3s}
header.top .top-in{padding:calc(8px + env(safe-area-inset-top)) 14px 8px;transition:padding .35s var(--a-ease)}
header.top .brand{gap:10px;flex:1 1 0;min-width:0}.top-r{flex:none;max-width:none}@media(max-width:431px){header.top .top-r{gap:4px}header.top .top-r .th-b{width:42px;height:42px}}
header.top .brand-av{width:44px;height:44px;border-radius:50%;padding:0;overflow:hidden;background:var(--a-card);box-shadow:0 0 0 2px var(--a-card),0 0 0 3.5px var(--a-blue);transition:width .35s var(--a-ease),height .35s var(--a-ease);flex:none;display:grid;place-items:center}
header.top .brand-av img{width:100%;height:100%;object-fit:cover;border-radius:50%}
header.top .brand-av img[src*="icon-192"]{object-fit:contain;padding:4px;background:var(--a-card)}
header.top h1{font-size:19px;font-weight:800;letter-spacing:-.02em;color:var(--a-ink);transition:font-size .35s var(--a-ease)}
header.top small{font-size:12.5px;color:var(--a-mut);opacity:1;font-weight:600}
header.top.mini{background:var(--a-glass);-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);box-shadow:0 1px 0 var(--a-line)}
header.top.mini .top-in{padding-top:calc(4px + env(safe-area-inset-top));padding-bottom:4px}
header.top.mini .brand-av{width:34px;height:34px}
header.top.mini h1{font-size:16px}
header.top.mini small{display:none}
main{padding:6px 14px calc(120px + env(safe-area-inset-bottom))!important;max-width:720px}
#scrHold{display:none!important}
/* thanh dưới chừa chỗ nút Góp ý */
.u041{padding-right:92px!important}
.gy-fab{position:fixed;right:max(14px,calc(50% - 360px + 14px));bottom:calc(max(10px,env(safe-area-inset-bottom)) + 7px);z-index:31;width:54px;height:54px;border-radius:50%;background:var(--a-card);color:var(--a-blue);display:grid;place-items:center;box-shadow:0 0 0 1px var(--a-line),0 14px 26px -14px rgba(15,23,42,.45);transition:transform .35s var(--a-spring)}
.gy-fab:active{transform:scale(.88)}
.gy-fab .ic{width:24px;height:24px}
.gy-fab svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.gy-fab em,.a3-bd{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--a-red);color:#fff;font:800 11.5px/20px "Be Vietnam Pro",system-ui;font-style:normal;text-align:center;box-shadow:0 0 0 2.5px var(--a-bg)}
.gy-fab em{box-shadow:0 0 0 2.5px var(--a-card)}
/* ----- Công việc ----- */
.cv-pc{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:var(--a-card);border-radius:22px;padding:14px 16px;box-shadow:var(--a-sh);color:var(--a-ink);margin:4px 0 14px;transition:transform .3s var(--a-spring)}
.cv-pc:active{transform:scale(.98)}
.cv-ring{position:relative;width:64px;height:64px;flex:none}
.cv-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.cv-ring circle{fill:none;stroke-width:7;stroke-linecap:round}
.cv-ring .bg{stroke:var(--a-line)}
.cv-ring .fg{stroke:var(--a-blue);transition:stroke-dashoffset 1s var(--a-ease)}
.cv-ring.full .fg{stroke:var(--a-green)}
.cv-ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:16px;font-weight:800;letter-spacing:-.02em}
.cv-pc .t{min-width:0;flex:1}
.cv-pc .t b{display:block;font-size:16px;font-weight:800}
.cv-pc .t span{display:block;font-size:13px;color:var(--a-mut);margin-top:2px}
.cv-pc .t span.hot{color:var(--a-or);font-weight:700}
.cv-pc .t span.bad{color:var(--a-red);font-weight:700}
.cv-pc .t span.ok{color:var(--a-green);font-weight:700}
.cv-pc .go{color:var(--a-mut)}
.cv-ex{display:flex;align-items:center;gap:10px;background:linear-gradient(120deg,#FFF6CC,#FFE58A);color:#5B4300;border-radius:18px;padding:10px 14px;margin:-4px 0 14px;font-weight:700;font-size:14px;animation:a3-pop .6s var(--a-spring)}
html[data-theme=dark] .cv-ex{background:linear-gradient(120deg,#3A3000,#4A3B00);color:#FFE27A}
.cv-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.cv-t{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;aspect-ratio:1/1;min-height:100px;border-radius:22px;background:var(--a-card);box-shadow:var(--a-sh);color:var(--a-ink);padding:10px 6px;font-size:13px;font-weight:700;text-align:center;line-height:1.25;
  opacity:0;transform:translateY(14px) scale(.96);animation:a3-in .55s var(--a-spring) forwards;animation-delay:calc(var(--i) * 45ms);transition:transform .3s var(--a-spring)}
.cv-t:active{transform:scale(.92)!important}
.cv-t .w{position:relative;width:54px;height:54px;border-radius:17px;display:grid;place-items:center;background:var(--tc-bg);color:var(--tc)}
.cv-t .w .ic{width:27px;height:27px}
.cv-t .rg{position:absolute;inset:-5px;width:64px;height:64px;transform:rotate(-90deg);pointer-events:none}
.cv-t .rg circle{fill:none;stroke:var(--tc);stroke-width:3;stroke-linecap:round;transition:stroke-dashoffset 1s var(--a-ease)}
.cv-t .lb{display:block;max-width:100%}
.cv-t small{display:block;font-size:12px;font-weight:700;color:var(--a-mut);margin-top:-5px}
.cv-t small.hot{color:var(--a-or)}.cv-t small.bad{color:var(--a-red)}.cv-t small.ok{color:var(--a-green)}
.cv-t .a3-bd{top:6px;right:6px}
.cv-t .ok-dot{position:absolute;top:8px;right:8px;width:22px;height:22px;border-radius:50%;background:var(--a-green);color:#fff;display:grid;place-items:center;animation:a3-pop .5s var(--a-spring)}
.cv-t .ok-dot .ic{width:15px;height:15px;stroke-width:3}
.cv-t.soon{opacity:.5!important;animation:none;transform:none}
.cv-t.soon small{color:var(--a-mut)}
.cv-t.shake .w{animation:a3-shake 1.4s ease-in-out infinite}
.cv-sec{font-size:13px;font-weight:800;color:var(--a-mut);letter-spacing:.02em;margin:18px 4px 8px;text-transform:uppercase}
@keyframes a3-in{to{opacity:1;transform:none}}
@keyframes a3-pop{0%{transform:scale(.4);opacity:0}100%{transform:none;opacity:1}}
@keyframes a3-shake{0%,70%,100%{transform:rotate(0)}75%{transform:rotate(-9deg)}80%{transform:rotate(8deg)}85%{transform:rotate(-6deg)}90%{transform:rotate(4deg)}}
/* ----- Thư mục kiểu iPhone ----- */
.fd{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:20px}
.fd-bd{position:absolute;inset:0;background:rgba(15,23,42,.18);-webkit-backdrop-filter:blur(18px) saturate(140%);backdrop-filter:blur(18px) saturate(140%);opacity:0;transition:opacity .35s}
html[data-theme=dark] .fd-bd{background:rgba(0,0,0,.45)}
.fd.on .fd-bd{opacity:1}
.fd-p{position:relative;width:min(340px,100%);border-radius:30px;background:var(--a-glass);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);box-shadow:0 30px 60px -20px rgba(15,23,42,.4),0 0 0 1px var(--a-line);padding:18px 16px 20px;transform-origin:center;transition:transform .5s var(--a-spring),opacity .3s}
.fd-p h3{margin:0 4px 14px;font-size:20px;font-weight:800;color:var(--a-ink);letter-spacing:-.02em}
.fd-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.fd-g .cv-t{box-shadow:0 0 0 1px var(--a-line);min-height:92px}
/* ----- Bảng trượt ----- */
.sh{position:fixed;inset:0;z-index:70;pointer-events:none}
.sh-bd{position:absolute;inset:0;background:rgba(15,23,42,.35);opacity:0;transition:opacity .35s;pointer-events:auto}
.sh.on .sh-bd{opacity:1}
.sh-p{position:absolute;left:0;right:0;bottom:0;margin:0 auto;max-width:720px;height:calc(100% - 44px - env(safe-area-inset-top));border-radius:26px 26px 0 0;background:var(--a-bg);box-shadow:0 -10px 40px -10px rgba(15,23,42,.35);display:flex;flex-direction:column;pointer-events:auto;transform:translateY(100%);will-change:transform}
.sh-p.anim{transition:transform .5s cubic-bezier(.22,1,.36,1)}
.sh-h{flex:none;padding:8px 16px 8px;touch-action:none;cursor:grab}
.sh-grab{width:40px;height:5px;border-radius:3px;background:var(--a-line);margin:0 auto 8px}
html[data-theme=dark] .sh-grab{background:#545458}
.sh-hr{display:flex;align-items:center;gap:10px}
.sh-hr h2{flex:1;margin:0;font-size:19px;font-weight:800;color:var(--a-ink);letter-spacing:-.02em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-x{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;color:var(--a-mut);background:var(--a-card);flex:none}
.sh-x .ic{width:20px;height:20px}
.sh-b{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:4px 14px calc(30px + env(safe-area-inset-bottom))}
.sh-b > section{display:block}
html.sh-on header.top,html.sh-on main,html.sh-on .u041,html.sh-on .gy-fab{transition:transform .5s cubic-bezier(.22,1,.36,1),filter .5s,border-radius .5s}
html.sh-on body > header.top,html.sh-on body > main{transform:scale(.94) translateY(8px);filter:blur(1.5px) brightness(.92);border-radius:18px}
html.a3-anim body > header.top,html.a3-anim body > main{transition:transform .5s cubic-bezier(.22,1,.36,1),filter .5s}
/* ----- thẻ chung trong bảng ----- */
.a3c{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);padding:14px;margin-bottom:12px;color:var(--a-ink)}
.a3c h4{margin:0 0 8px;font-size:15px;font-weight:800}
.a3-mu{color:var(--a-mut);font-size:13px}
.a3-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 18px;border-radius:15px;background:var(--a-blue);color:#fff;font-weight:800;font-size:15px;width:100%;transition:transform .3s var(--a-spring),opacity .2s}
.a3-btn:active{transform:scale(.97)}
.a3-btn:disabled{opacity:.45}
.a3-btn.sec{background:var(--a-bsoft);color:var(--a-blue)}
.a3-btn.red{background:var(--a-red);color:#fff}
.a3-btn.sm{min-height:44px;width:auto;padding:0 14px;font-size:14px;border-radius:13px}
.a3-btn .ic{width:20px;height:20px}
.a3-in,.a3-ta,.a3-sel{width:100%;min-height:48px;border:1px solid var(--a-line);border-radius:14px;background:var(--a-card);color:var(--a-ink);font:inherit;font-size:16px;padding:10px 12px}
.a3-in[type=date],.a3-in[type=time],.a3-in[type=datetime-local]{-webkit-appearance:none;appearance:none;box-sizing:border-box;min-width:0;max-width:100%;text-align:left}.a3-in::-webkit-date-and-time-value{text-align:left}
.a3-ta{min-height:110px;resize:vertical;line-height:1.45}
.a3-lb{display:block;font-size:13px;font-weight:700;color:var(--a-mut);margin:12px 2px 6px}
.a3-chips{display:flex;flex-wrap:wrap;gap:8px}
.a3-chip{min-height:40px;padding:0 14px;border-radius:20px;background:var(--a-card);box-shadow:inset 0 0 0 1px var(--a-line);color:var(--a-ink);font-weight:700;font-size:14px;transition:background-color .2s,color .2s,transform .3s var(--a-spring)}
.a3-chip:active{transform:scale(.94)}
.a3-chip.on{background:var(--a-blue);color:#fff;box-shadow:none}
.a3-row{display:flex;align-items:center;gap:10px}
.a3-row > .f1{flex:1;min-width:0}
.a3-sw{appearance:none;-webkit-appearance:none;width:51px;height:31px;border-radius:16px;background:#D1D5DB;position:relative;transition:background-color .25s;flex:none;margin:0;cursor:pointer}
html[data-theme=dark] .a3-sw:not(:checked){background:#39393D}
.a3-sw:checked{background:var(--a-green)}
.a3-sw.red:checked{background:var(--a-red)}
.a3-sw::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2);transition:transform .3s var(--a-spring)}
.a3-sw:checked::after{transform:translateX(20px)}
.a3-seg{display:flex;background:var(--a-line);border-radius:14px;padding:3px;gap:3px;margin:2px 0 12px;position:sticky;top:0;z-index:3}
html[data-theme=dark] .a3-seg{background:#2C2C2E}
.a3-seg button{flex:1;min-height:40px;border-radius:11px;font-weight:700;font-size:14px;color:var(--a-ink2);transition:background-color .25s,color .25s}
.a3-seg button.on{background:var(--a-card);color:var(--a-ink);box-shadow:0 2px 6px rgba(15,23,42,.12)}
.a3-seg button em{font-style:normal;color:var(--a-red);margin-left:4px}
.a3-seg{overflow-x:auto;scrollbar-width:none}.a3-seg::-webkit-scrollbar{display:none}.a3-seg button{white-space:nowrap;padding:0 10px;flex:1 0 auto}
.a3-empty{text-align:center;color:var(--a-mut);padding:36px 12px;font-size:14px}
.a3-empty .ic{width:44px;height:44px;color:var(--a-line);display:block;margin:0 auto 10px;stroke-width:1.4}
html[data-theme=dark] .a3-empty .ic{color:#48484A}
/* danh sách người */
.pl{display:flex;flex-direction:column;gap:8px}
.pr{display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 12px;border-radius:18px;background:var(--a-card);box-shadow:var(--a-sh);color:var(--a-ink);text-align:left;width:100%;opacity:0;animation:a3-in .45s var(--a-spring) forwards;animation-delay:calc(var(--i,0) * 30ms)}
.pr .av,.bn-r .av{width:44px;height:44px;border-radius:50%;flex:none;background:var(--a-bsoft) center/cover no-repeat;display:grid;place-items:center;color:var(--a-blue);font-weight:800;font-size:16px}
.pr .nm{flex:1;min-width:0}
.pr .nm b{display:block;font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pr .nm small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:1px}
.pr .fire{color:#EA580C;font-weight:800;font-size:13px;margin-left:4px}
.dots{display:flex;gap:6px;flex:none}
.dot{width:14px;height:14px;border-radius:50%;background:var(--a-line)}
.dot.ok{background:var(--a-green)}.dot.late{background:var(--a-yel)}.dot.miss{background:var(--a-red)}.dot.off{background:transparent;box-shadow:inset 0 0 0 2px var(--a-line)}
.st-pill{font-size:12.5px;font-weight:800;padding:5px 10px;border-radius:12px;flex:none}
.st-pill.ok{background:var(--a-gsoft);color:var(--a-green)}.st-pill.late{background:var(--a-osoft);color:var(--a-or)}.st-pill.miss{background:var(--a-rsoft);color:var(--a-red)}.st-pill.todo,.st-pill.off{background:var(--a-line);color:var(--a-ink2)}
.kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:12px}
.kp>div{background:var(--a-card);border-radius:18px;padding:10px 4px;text-align:center;box-shadow:var(--a-sh)}
.kp .cv-ring{width:54px;height:54px;margin:0 auto 4px}
.kp .cv-ring b{font-size:11.5px;letter-spacing:-.03em}
.kp .cv-ring circle{stroke-width:6}
.kp small{display:block;font-size:12px;font-weight:700;color:var(--a-mut)}
.ph{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}
.ph img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;background:var(--a-line);cursor:zoom-in}
/* ca làm việc */
.ca-d{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;background:var(--a-card);margin-bottom:8px;box-shadow:var(--a-sh)}
.ca-d.today{box-shadow:0 0 0 2px var(--a-blue),var(--a-sh)}
.ca-d b{flex:1;font-size:15px}
.ca-c{font-size:13px;font-weight:800;padding:6px 12px;border-radius:12px}
.ca-c.ST{background:#F1F5F9;color:#475569}.ca-c.SANG{background:#FEF3C7;color:#92400E}.ca-c.TOI{background:#E0E7FF;color:#3730A3}.ca-c.DUP{background:#DCFCE7;color:#166534}.ca-c.GAY{background:#FCE7F3;color:#9D174D}.ca-c.OFF{background:var(--a-line);color:var(--a-ink2)}
html[data-theme=dark] .ca-c.SANG{background:#3A2E0A;color:#FCD34D}html[data-theme=dark] .ca-c.TOI{background:#1E1B4B;color:#A5B4FC}html[data-theme=dark] .ca-c.DUP{background:#14301F;color:#6EE7B7}html[data-theme=dark] .ca-c.GAY{background:#3B1029;color:#F9A8D4}
.ca-t{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0 4px;font-size:13px}
.ca-t th{font-size:12px;color:var(--a-mut);font-weight:700;padding:2px 0;line-height:1.25}.ca-t th b{font-size:15px}.ca-t th:first-child{width:100px}
.ca-h{margin:0 6px 8px;font-size:16px;font-weight:800;color:var(--a-ink)}.ca-h small{margin-left:8px;font-size:13px;font-weight:600;color:var(--a-mut)}
.ca-t td{text-align:center;padding:0 1px}
.ca-t td:first-child{text-align:left;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:4px}
.ca-t tr.me td:first-child{color:var(--a-blue)}
.ca-t .ca-c{display:inline-block;padding:5px 0;width:100%;border-radius:9px;font-size:13px}
.ch-w{padding:10px 6px}
.ch-g{display:grid;grid-template-columns:44px repeat(7,minmax(0,1fr));gap:3px 3px;align-items:stretch}
.ch-h{display:flex;flex-direction:column;align-items:center;font-size:15px;font-weight:700;line-height:1.25;color:var(--a-mut);padding:4px 0;border-radius:10px 10px 0 0}.ch-h b{font-size:13px;color:var(--a-ink)}
.ch-l{font-size:12px;font-weight:800;display:flex;flex-direction:column;justify-content:center;line-height:1.1}.ch-l small{font-size:9px;font-weight:600;color:var(--a-mut)}
.ch-c{height:34px;border-radius:9px;background:var(--a-line);display:grid;place-items:center;opacity:.55}.ch-c.na{background:transparent;box-shadow:inset 0 0 0 1px var(--a-line)}
.ch-c.on{opacity:1;color:#fff}.ch-c.on.am{background:#F59E0B}.ch-c.on.pm{background:#4F46E5}.ch-c svg{width:16px;height:16px;stroke-width:3}
.ch-c.pg{height:auto;min-height:44px;opacity:1;background:transparent;gap:2px;padding:4px 0}.ch-c.pg i{font-style:normal;font-size:11px;padding:4px 6px}.ch-c.pg small{font-size:9px;color:var(--a-mut);text-align:center;line-height:1.1}
.ch-t{text-align:center;font-size:12px;font-weight:800;padding:6px 0;border-radius:0 0 10px 10px}
.ch-h.today,.ch-c.today,.ch-t.today{background-color:var(--a-bsoft)}.ch-h.today b,.ch-h.today{color:var(--a-blue)}.ch-c.today:not(.on){opacity:1}
.ch-c.on.today{box-shadow:0 0 0 2px var(--a-blue)}
.ch-c.ch-n{height:48px;font:800 16px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;letter-spacing:.02em;color:var(--a-mut)}.ch-c.on.gy{background:#DB2777}.ch-c.on.dp{background:#0E9F8E}.ch-c.on.ch-n{color:#fff}.ch-c.ch-n.sm{font-size:12px;letter-spacing:0}
.ch-lg{display:flex;gap:12px;align-items:center;margin:8px 4px 0;font-size:12px;font-weight:700;color:var(--a-mut)}.ch-lg i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:-6px}.ch-lg .am{background:#F59E0B}.ch-lg .pm{background:#4F46E5}.ch-lg .gy{background:#DB2777}.ch-lg .dp{background:#0E9F8E}
.li-h7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:8px}.li-h7>div{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.li-h7 b{font-size:12.5px}.li-h7 small{font-size:10.5px;color:var(--a-mut)}.li-h7 em{font-style:normal;font-size:9.5px;font-weight:800;color:var(--a-red);min-height:12px;line-height:12px}
.li-h7 select{width:100%;min-height:44px;padding:0 2px;border-radius:10px;border:1px solid var(--a-line);background:var(--a-card);color:var(--a-ink);font:700 12.5px/1 inherit;text-align:center;text-align-last:center;-webkit-appearance:none;appearance:none}
.li-h7 select.S{background:#FEF1D6;border-color:#F59E0B;color:#92400E}.li-h7 select.C{background:#E5E7FD;border-color:#4F46E5;color:#3730A3}.li-h7 select.G{background:#FCE4EF;border-color:#DB2777;color:#9D174D}.li-h7 select.OFF,.li-h7 select.ST{background:var(--a-line);color:var(--a-mut)}
.ca-t th.today{color:var(--a-blue);background:var(--a-bsoft);border-radius:10px 10px 0 0}.ca-t td.today{background:var(--a-bsoft)}.ca-t td.today .ca-c{box-shadow:0 0 0 2px var(--a-blue)}
/* đăng ký lịch */
.pcm{display:grid;gap:8px;margin:0 0 12px}.pcm-t{font-size:12.5px;padding:8px 12px;border-radius:12px;background:var(--a-bg);color:var(--a-mut)}@keyframes pcmP{50%{opacity:.55}}.ttl-r{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}#ldChip{display:inline-flex;gap:4px}#ldChip:empty{display:none}.ldb{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:24px;background:rgba(6,14,34,.78);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .25s}.ldb.on{opacity:1}.ldb-c{position:relative;width:min(340px,100%);text-align:center;color:#fff;padding:18px 18px 14px;border-radius:26px;background:linear-gradient(170deg,#132A63,#0B1B3F 70%);border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 60px -20px rgba(0,0,0,.7),0 0 0 1px var(--g) inset;overflow:hidden;transform:translateY(24px) scale(.94);transition:transform .45s cubic-bezier(.2,1.4,.4,1)}.ldb.on .ldb-c{transform:none}.ldb-rays{position:absolute;left:50%;top:92px;width:520px;height:520px;margin:-260px 0 0 -260px;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--g) 30%,transparent) 0 8deg,transparent 8deg 22deg);-webkit-mask:radial-gradient(circle,#000 0,transparent 62%);mask:radial-gradient(circle,#000 0,transparent 62%);animation:ldbR 18s linear infinite;pointer-events:none}@keyframes ldbR{to{transform:rotate(360deg)}}.ldb-bd{position:relative;width:132px;height:154px;display:block;margin:4px auto 6px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45)) drop-shadow(0 0 18px var(--g));transform:translateY(-60px) scale(.3) rotate(-25deg);opacity:0}.ldb.on .ldb-bd{animation:ldbIn .8s cubic-bezier(.2,1.5,.4,1) .1s forwards,ldbF 3.2s ease-in-out 1s infinite}@keyframes ldbIn{60%{opacity:1;transform:translateY(6px) scale(1.12) rotate(6deg)}100%{opacity:1;transform:none}}@keyframes ldbF{0%,100%{opacity:1;transform:none}50%{opacity:1;transform:translateY(-6px)}}.ldb-sh{animation:ldbS 3s ease-in-out .9s infinite}@keyframes ldbS{0%{transform:skewX(-18deg) translateX(0)}40%,100%{transform:skewX(-18deg) translateX(240px)}}.ldb-sp i{position:absolute;width:8px;height:8px;background:var(--g);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);opacity:0;animation:ldbT 2.4s ease-in-out infinite}.ldb-sp i:nth-child(1){left:22%;top:16%}.ldb-sp i:nth-child(2){left:76%;top:12%;animation-delay:.4s;width:11px;height:11px}.ldb-sp i:nth-child(3){left:14%;top:44%;animation-delay:.8s}.ldb-sp i:nth-child(4){left:84%;top:40%;animation-delay:1.2s;width:6px;height:6px}.ldb-sp i:nth-child(5){left:30%;top:4%;animation-delay:1.6s;width:6px;height:6px}.ldb-sp i:nth-child(6){left:66%;top:48%;animation-delay:2s}@keyframes ldbT{0%,100%{opacity:0;transform:scale(.3)}50%{opacity:1;transform:scale(1) rotate(90deg)}}.ldb-c small{position:relative;display:block;font-size:12px;font-weight:700;letter-spacing:2px;color:rgba(255,255,255,.65)}.ldb-c h3{position:relative;margin:2px 0 8px;font:800 26px/1.15 'Big Shoulders Display','Be Vietnam Pro',sans-serif;letter-spacing:.5px;color:var(--g);text-transform:uppercase}.ldb-c p{position:relative;margin:0 4px 16px;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,.92)}.ldb-go{position:relative;display:block;width:100%;border:0;border-radius:14px;padding:13px;font:800 15px 'Be Vietnam Pro',sans-serif;color:#0B1B3F;background:linear-gradient(135deg,#fff,var(--g));cursor:pointer;box-shadow:0 8px 20px -8px var(--g)}.ldb-x{position:relative;margin-top:6px;border:0;background:none;color:rgba(255,255,255,.7);font:600 14px 'Be Vietnam Pro',sans-serif;padding:8px 16px;cursor:pointer}@media (prefers-reduced-motion:reduce){.ldb *{animation:none!important}.ldb.on .ldb-bd{opacity:1;transform:none}}.ld-c{font-style:normal;font-size:12px;font-weight:800;line-height:1;padding:5px 8px;border-radius:99px;background:#F5C330;color:#3A2600;white-space:nowrap;cursor:pointer;box-shadow:0 2px 6px -2px rgba(245,165,36,.6)}
.pc-card{background:var(--a-card);border-radius:22px;box-shadow:var(--a-sh);overflow:hidden}
.pc-h{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 0}.pc-h b{color:#C2410C;font-family:"Big Shoulders","Be Vietnam Pro",sans-serif;font-size:22px;letter-spacing:.02em}.pc-h span{color:var(--a-mut);font-weight:700;font-size:14px}
.pc-dsc{text-align:center;color:var(--a-mut);font-size:13px;margin:8px 12px 10px}
.pc-d7{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;padding:0 8px 12px}
.pc-dc{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border-radius:14px;background:var(--a-bg);color:var(--a-ink);min-width:0;border:2px solid transparent}
.pc-dc small{font-size:11px;color:var(--a-mut);font-weight:700}.pc-dc>b{font-size:17px;font-family:"Big Shoulders","Be Vietnam Pro",sans-serif}
.pc-dc .nm{font-size:11px;font-weight:700;line-height:1.15;text-align:center;word-break:keep-all;overflow-wrap:normal}.pc-dc .nm i{display:block;font-style:normal;font-size:10px;color:#7C3AED}
.pc-dc.past{opacity:.5}.pc-dc.today{background:#FEF3C7;border-color:#E9A23B;color:#0B1F44;opacity:1}.pc-dc.today small{color:#92400E}.pc-dc.me{border-color:#0EA5E9}.pc-dc.sel{box-shadow:0 0 0 2px #0B1F44}
.pc-av{position:relative;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;color:#fff;font-weight:800;font-size:14px;flex:none;margin:2px 0}
.pc-av.sm{width:16px;height:16px;margin:0 4px 0 0;vertical-align:-3px}.pc-av.none{background:#E2E8F0;color:#94A3B8}
.pc-av.tmp::after{content:'';position:absolute;top:-2px;right:-3px;width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px #F97316}
.pc-dc .red,.pc-img .red{color:#DC2626}
.pc-pop{margin:0 10px 12px;padding:8px;border-radius:16px;background:var(--a-bg)}.pc-pop .t{display:flex;align-items:center;justify-content:space-between;padding:2px 4px 6px;font-size:14px}.pc-pop .t button{width:32px;height:32px;border-radius:50%;color:var(--a-mut)}
.pc-pop .o{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border-radius:12px;color:var(--a-ink);text-align:left}.pc-pop .o>span:not(.pc-av){flex:1;font-weight:700}.pc-pop .o small{color:var(--a-mut)}.pc-pop .o.on{background:#FEF3C7;color:#0B1F44}
.pc-warn{color:#B45309;font-size:12.5px;padding:6px 6px 0}
.pc-img{background:#FFF7ED;padding:14px 12px;text-align:center}.pc-img .t{color:#9A3412;font-weight:800;font-family:"Big Shoulders","Be Vietnam Pro",sans-serif;font-size:19px;letter-spacing:.03em}.pc-img .pc-dsc{color:#7C5A43}
.pc-img .pp{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.pc-img .pp>span{display:inline-flex;align-items:center;gap:6px;padding:3px 12px 3px 3px;border-radius:22px;border:2px solid #EA580C;background:#fff;color:#7C2D12;font-weight:800;font-size:15px}.pc-img .pp>span.me{border-color:#0EA5E9}
.pc-lg{display:flex;flex-wrap:wrap;gap:4px 14px;padding:10px 14px 14px;color:var(--a-mut);font-size:12.5px}
.li-wk{display:flex;align-items:center;gap:8px;margin-bottom:10px}.li-wk b{flex:1;text-align:center;font-size:15px}
.li-tabs{margin-bottom:10px}
.li-lk{display:inline-flex;align-items:center;gap:6px;font-weight:800;font-size:14px;color:var(--a-blue)}.li-lk svg{width:18px;height:18px}.li-lk.hot{color:#DC2626}.li-lk.off{color:var(--a-mut)}
.li-g{display:grid;grid-template-columns:62px repeat(6,minmax(0,1fr));gap:4px;align-items:center}
.li-gh{font-size:11px;font-weight:800;text-align:center;color:var(--a-ink2);line-height:1.1}.li-gh small{display:block;font-weight:600;font-size:9px;color:var(--a-mut)}
.li-gd{font-size:12px;font-weight:700}
.li-c{height:38px;border-radius:10px;background:var(--a-line);color:var(--a-ink);font-weight:800;font-size:14px;transition:transform .2s var(--a-spring),background-color .2s}.li-c:active{transform:scale(.9)}
.li-c.on{background:#DC2626;color:#fff}.li-c i{font-style:normal;font-size:11px;color:var(--a-mut)}.li-c:disabled{opacity:.45}
.li-r{display:flex;align-items:center;gap:8px;margin-top:8px}.li-r .ca-c{font-size:12px;padding:5px 9px}
.li-off{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;margin-top:10px}
.li-o{display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 0;border-radius:12px;background:var(--a-line);color:var(--a-ink);transition:transform .2s var(--a-spring)}.li-o:active{transform:scale(.92)}.li-o b{font-size:13px}.li-o span{font-size:11px;color:var(--a-mut)}.li-o i{font-style:normal;font-size:10px;font-weight:800;min-height:13px;color:var(--a-mut)}
.li-o.on{background:#DC2626;color:#fff}.li-o.on span,.li-o.on i{color:#fff}.li-o:disabled{opacity:.45}
.li-miss{margin:8px 0 0;font-size:13px;font-weight:700;color:#B45309}
.li-pd{padding:8px 0;border-top:1px solid var(--a-line)}.li-pdh{display:flex;justify-content:space-between;margin-bottom:6px}
.li-k{min-height:36px;padding:0 12px;font-size:13px}.li-k:disabled{opacity:.35}
.li-no{font-style:normal;font-weight:800;color:#DC2626;font-size:12px}
.ca-c.li-e{background:transparent;box-shadow:inset 0 0 0 1px var(--a-line);color:var(--a-mut)}.ca-c.li-bad{background:#FEE2E2;color:#B91C1C}
html[data-theme=dark] .ca-c.li-bad{background:#3F1212;color:#FCA5A5}
.li-rq{font-size:13px;font-weight:700;color:#B45309;margin-bottom:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.li-ol{margin:8px 0 10px;padding-left:20px;font-size:14px;line-height:1.5}
.li-cf{padding:8px 0;border-top:1px solid var(--a-line)}.li-cfi{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}.li-cfi .a3-in{margin:0}
/* thông báo */
/* 4.106: tab Thông báo của NV: Cần làm (danh sách việc + tin phải làm ngay) · Để biết */
.tn6{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);overflow:hidden;margin-bottom:16px}
.tn6-r{display:flex;align-items:center;gap:11px;min-height:66px;padding:11px 12px;background:var(--a-card);color:var(--a-ink);transform:translateX(var(--x,0));transition:transform .25s var(--a-ease);touch-action:pan-y;cursor:pointer}.tn6-r.drag{transition:none}.tn6 .fx-sw{margin:0}.tn6 .fx-sw>.w,.tn6 .fx-sw .bg{border-radius:0;inset:0}.tn6 .fx-sw>.w{inset:auto}.fx-sw:not(.gone):not(:has(.drag)) .tn6-r{z-index:1}.tn6 .fx-sw:not(.gone):not(:has(.drag)) .bg{visibility:hidden}
.tn6-r+.tn6-r,.fx-sw+.tn6-r,.tn6-r+.fx-sw,.fx-sw+.fx-sw{border-top:1px solid var(--a-line)}
.tn6-r .ni{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:var(--kb);color:var(--kc)}.tn6-r .ni .ic{width:21px;height:21px}
html[data-theme=dark] .tn6-r .ni{background:color-mix(in srgb,var(--kc) 24%,transparent);color:color-mix(in srgb,var(--kc) 55%,#fff)}
.tn6-t{flex:1;min-width:0}.tn6-t b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:15px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}.tn6-t small{display:block;margin-top:2px;font-size:13px;line-height:1.35;color:var(--a-mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tn6-t p{margin:4px 0 0;font-size:13.5px;line-height:1.45;color:var(--a-ink2);white-space:pre-wrap;overflow-wrap:anywhere}
.tn6-n{flex:none;min-height:44px;padding:0 14px;border-radius:13px;background:#0B1B3F;color:#fff;font-size:14px;font-weight:700;white-space:nowrap}html[data-theme=dark] .tn6-n{background:#F5C330;color:#0B1B3F}.tn6-n:active{transform:scale(.96)}
.tn6-r.g{background:var(--a-rsoft)}.tn6-r.g small{color:var(--a-red);font-weight:600}.tn6-r.g .tn6-n{background:#E11D48;color:#fff}
.tn6-r.x{cursor:default;min-height:56px}.tn6-r.x b{color:var(--a-mut);font-weight:600;text-decoration:line-through}
.tn6-r.m .tn6-t b::after{content:"";display:inline-block;width:8px;height:8px;margin-left:7px;border-radius:50%;background:var(--a-blue);vertical-align:2px}
.tn6-o{padding:12px 12px 0}.tn6-o .nt{margin:0 0 12px;padding-left:0;padding-right:0;opacity:1;animation:none;box-shadow:none!important;border:0!important;background:none!important}.tn6-g{margin:0 4px 8px;font-size:13.5px;font-weight:700;color:var(--a-mut)}
.nt-day{display:flex;align-items:center;justify-content:space-between;min-height:24px;margin:14px 4px 8px;font-size:12.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--a-mut)}
.nt-all{display:inline-flex;align-items:center;gap:5px;min-height:44px;margin:-10px 0;padding:0 4px 0 12px;font-size:13px;font-weight:700;letter-spacing:0;text-transform:none;color:var(--a-ink)}.nt-all .ic{width:16px;height:16px}
.a3-seg.sl button .dt{position:absolute;top:5px;right:5px;width:7px;height:7px;border-radius:50%;background:var(--a-or)}
.nt.okk h5,.nt.okk p{color:var(--a-mut)}
.nt-cn{display:grid;gap:3px;margin-top:4px;font-size:14px}.nt-cn>div{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px}.nt-cn .s{font-variant-numeric:tabular-nums}.nt-cn small{font-size:12.5px;color:var(--a-mut);font-weight:600}.nt-cn .x b{font-weight:600;color:var(--a-mut)}.nt-cn .x small{color:var(--a-green)}
.nt-old{min-height:44px;margin:-12px 0;padding:0 8px;font-size:12.5px;font-weight:700;color:var(--a-ink2);text-decoration:underline;text-underline-offset:3px}
.nt-ol{display:grid;gap:6px;margin-top:10px;padding-top:9px;border-top:1px solid var(--a-line);font-size:13px;line-height:1.35;color:var(--a-ink2)}.nt-ol small{display:block;font-size:12px;color:var(--a-mut)}
.nt{position:relative;display:block;width:100%;text-align:left;background:var(--a-card);border-radius:16px;padding:11px 14px 10px 56px;box-shadow:var(--a-sh);color:var(--a-ink);margin-bottom:8px;opacity:0;animation:a3-in .45s var(--a-spring) forwards;animation-delay:calc(var(--i,0) * 25ms)}
.nt .ni{position:absolute;left:12px;top:11px;width:32px;height:32px;border-radius:12px;display:grid;place-items:center;background:var(--a-bsoft);color:var(--a-blue)}
.nt .ni .ic{width:20px;height:20px}
/* 4.11: icon + màu theo loại tin; tin khẩn chưa đọc nháy đỏ */
.nt .ni{background:var(--kb,var(--a-bsoft));color:var(--kc,var(--a-blue))}
html[data-theme=dark] .nt .ni{background:color-mix(in srgb,var(--kc,#4C8DFF) 24%,transparent);color:color-mix(in srgb,var(--kc,#4C8DFF) 55%,#fff)}
.nt.uu.new{box-shadow:0 0 0 1.5px var(--a-red),var(--a-sh);animation:a3-in .45s var(--a-spring) forwards,ntBlink 1.4s ease-in-out .5s infinite}
.nt.uu.new .ni{animation:ntIc 1.4s ease-in-out infinite}
@keyframes ntBlink{0%,100%{background:var(--a-card)}50%{background:var(--a-rsoft);box-shadow:0 0 0 3px var(--a-red),0 10px 26px -10px rgba(225,29,72,.55)}}
@keyframes ntIc{0%,100%{transform:none}50%{transform:scale(1.12)}}
.a3-seg.sl{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;overflow:visible;position:sticky}
.a3-seg.sl button{position:relative;z-index:1;padding:0 2px;font-size:13.5px;background:none!important;box-shadow:none!important;transition:color .35s var(--a-ease)}
.a3-seg.sl button em{position:absolute;top:-7px;right:0;box-shadow:0 0 0 2px var(--a-bg,#F2F4F8);min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:var(--a-red);color:#fff;font:800 10.5px/17px "Be Vietnam Pro",sans-serif;margin:0}
.a3-seg.sl .pill{position:absolute;top:3px;bottom:3px;left:0;width:var(--w,0);border-radius:11px;background:var(--a-card);box-shadow:0 2px 6px rgba(15,23,42,.12);transform:translateX(var(--x,0));transition:transform .5s var(--a-spring),width .5s var(--a-spring)}
html[data-theme=dark] .a3-seg.sl .pill{background:#48484A}
.ntsw .nt{animation:ntSw .55s var(--a-spring) forwards;animation-delay:calc(var(--i) * 35ms);opacity:0}
@keyframes ntSw{from{opacity:0;transform:translateX(calc(var(--d,1) * 70%))}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.nt.uu.new,.nt.uu.new .ni,.ntsw .nt{animation:none!important;opacity:1!important}.a3-seg.sl .pill{transition:none}}
.nt.uu .ni{background:var(--a-rsoft);color:var(--a-red)}
.nt.due .ni{background:var(--a-osoft);color:var(--a-or)}
.nt.new::after{content:"";position:absolute;right:14px;top:18px;width:10px;height:10px;border-radius:50%;background:var(--a-blue)}
.nt h5{margin:0 18px 1px 0;font-size:14.5px;font-weight:800;line-height:1.3}
.nt p{margin:1px 0 0;font-size:13.5px;color:var(--a-ink2);white-space:pre-wrap;word-break:break-word;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.nt.open p{display:block;-webkit-line-clamp:unset}
.nt:not(.open) p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.nt .nm{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-top:5px;font-size:12.5px;color:var(--a-mut);font-weight:600}
.nt .tag{padding:3px 8px;border-radius:9px;font-weight:800;font-size:12px}
.nt .tag.u{background:var(--a-rsoft);color:#BE123C}.nt .tag.d{background:var(--a-osoft);color:#9A3412}html[data-theme=dark] .nt .tag.u{color:#FDA4AF}html[data-theme=dark] .nt .tag.d{color:#FDBA74}.nt .tag.g{background:var(--a-gsoft);color:var(--a-green)}
.nt .stat{display:inline-flex;align-items:center;gap:10px;min-height:36px;padding:0 12px;border-radius:12px;background:var(--a-bsoft);color:var(--a-blue);font-weight:800;font-size:13px}
.nt .stat .ic{width:16px;height:16px;stroke-width:2.2}
.nt .im{display:block;width:100%;max-height:220px;object-fit:cover;border-radius:14px;margin-top:10px;background:var(--a-line)}
.nt .act{display:flex;gap:8px;margin-top:12px}
.nt .act .a3-btn{flex:1}
.nt.done{opacity:.0}
.nt.done.shown{opacity:.72}
/* 4.21: thẻ thông báo nổi, nền trắng (tối: navy đậm), icon màu theo loại tin, vuốt lên để tắt */
.isl{--ib:#fff;--it:#0B1B3F;--is:#475569;--il:rgba(11,27,63,.12);position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top));z-index:95;width:min(400px,calc(100% - 20px));transform:translate(-50%,-140%) scale(.9);border-radius:20px;background:var(--ib);color:var(--it);padding:12px 14px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;box-shadow:0 0 0 1px var(--il),0 18px 40px -16px rgba(11,27,63,.38),0 3px 10px -4px rgba(11,27,63,.14);visibility:hidden;transition:transform .5s var(--a-spring),visibility 0s .5s;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
html[data-theme=dark] .isl{--ib:#14233F;--it:#F2F5FB;--is:#B6C2D9;--il:rgba(255,255,255,.14)}
.isl.on{transform:translate(-50%,var(--dy,0px)) scale(1);visibility:visible;transition:transform .5s var(--a-spring),visibility 0s}
.isl.drag{transition:none}
.isl.uu{box-shadow:0 0 0 2px var(--a-red),0 18px 40px -16px rgba(225,29,72,.5)}
.isl .ni{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--kb,#E8F0FE);color:var(--kc,#1F6FEB);flex:none}
html[data-theme=dark] .isl .ni{background:color-mix(in srgb,var(--kc,#4C8DFF) 30%,transparent);color:color-mix(in srgb,var(--kc,#4C8DFF) 45%,#fff)}
.isl .ni .ic{width:21px;height:21px}
.isl .tx{flex:1;min-width:0}
.isl b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14.5px;line-height:1.35;font-weight:700}
.isl small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px;font-size:13px;line-height:1.4;color:var(--is)}
.isl small:empty{display:none}
.isl .ib{width:100%}
.isl .ib button{width:100%;min-height:44px;border-radius:13px;font-weight:700;font-size:14px;background:#0B1B3F;color:#fff}
html[data-theme=dark] .isl .ib button{background:#FFC400;color:#0B1B3F}
/* tin khẩn */
.urg{position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:20px;background:rgba(127,0,20,.35);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;transition:opacity .3s}
.urg.on{opacity:1}
.urg-b{width:min(380px,100%);background:var(--a-card);border-radius:28px;padding:22px 18px 18px;text-align:center;color:var(--a-ink);box-shadow:0 0 0 3px var(--a-red),0 30px 60px -20px rgba(127,0,20,.6);animation:a3-urg .7s cubic-bezier(.36,.07,.19,.97) both}
.urg-ic{width:64px;height:64px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;background:var(--a-red);color:#fff;animation:a3-blink 1s ease-in-out infinite}
.urg-ic .ic{width:34px;height:34px;stroke-width:2.2}
.urg-b small{display:block;font-weight:800;color:var(--a-red);letter-spacing:.08em;font-size:12.5px}
.urg-b h3{margin:4px 0 8px;font-size:20px;font-weight:800}
.urg-b p{margin:0 0 12px;white-space:pre-wrap;color:var(--a-ink2);font-size:15px;line-height:1.5;max-height:40vh;overflow:auto}
.urg-b img{display:block;width:100%;height:auto;max-height:45vh;object-fit:contain;background:var(--a-bg,#F1F3F7);border-radius:14px;margin-bottom:12px;cursor:zoom-in}
.urg-b .um{font-size:12.5px;color:var(--a-ink2);margin:-2px 0 10px;display:flex;justify-content:center;gap:6px;flex-wrap:wrap}
.urg-b .um b{color:var(--a-red);font-variant-numeric:tabular-nums}
.urg-b p.ub{background:rgba(225,29,72,.07);border-radius:14px;padding:10px 12px;text-align:left;font-size:16px;color:var(--a-ink)}
.urg-z{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.92);display:grid;place-items:center;padding:12px}
.urg-z img{max-width:100%;max-height:100%;object-fit:contain}
.urg-b .row{display:flex;gap:8px}
.urg-b .row .a3-btn{flex:1}
@keyframes a3-urg{0%{transform:scale(.6);opacity:0}40%{transform:scale(1.04);opacity:1}55%{transform:translateX(-8px)}65%{transform:translateX(7px)}75%{transform:translateX(-5px)}85%{transform:translateX(3px)}100%{transform:none}}
@keyframes a3-blink{50%{transform:scale(1.1);box-shadow:0 0 0 12px rgba(225,29,72,.18)}}
/* dashboard xương lấp lánh */
.sk{position:relative;overflow:hidden;background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);margin-bottom:12px;padding:16px}
.sk i{display:block;border-radius:10px;background:var(--a-line)}
.sk::after{content:"";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:a3-shim 1.6s infinite}
html[data-theme=dark] .sk::after{background:linear-gradient(90deg,transparent,rgba(255,255,255,.08),transparent)}
@keyframes a3-shim{to{transform:translateX(100%)}}
.sk .bars{display:flex;align-items:flex-end;gap:10px;height:120px;margin-top:14px}
.sk .bars i{flex:1}
.db-soon{text-align:center;margin:6px 0 16px;color:var(--a-mut);font-weight:700}
.db-soon b{display:block;font-size:22px;color:var(--a-ink);margin-bottom:4px}
/* kéo xuống làm mới */
.ptr{position:fixed;left:50%;top:calc(60px + env(safe-area-inset-top));z-index:25;width:44px;height:44px;margin-left:-22px;border-radius:50%;background:var(--a-card);box-shadow:var(--a-sh);display:grid;place-items:center;opacity:0;transform:translateY(-30px) scale(.6);pointer-events:none}
.ptr img{width:30px;height:30px;object-fit:contain}
.ptr.spin img{animation:a3-spin .8s linear infinite}
@keyframes a3-spin{to{transform:rotate(360deg)}}
/* mất mạng */
.off-b{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));z-index:96;transform:translate(-50%,-160%);background:#1C1C1E;color:#fff;border-radius:20px;padding:10px 16px;font-weight:700;font-size:13.5px;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);visibility:hidden;transition:transform .5s var(--a-spring),visibility 0s .5s;white-space:nowrap}
.off-b.on{transform:translate(-50%,0);visibility:visible;transition:transform .5s var(--a-spring),visibility 0s}
.off-b::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:#FF5470;margin-right:8px;vertical-align:1px;animation:a3-blink 1s infinite}
/* hướng dẫn lần đầu */
.co{position:fixed;inset:0;z-index:98}
.co-h{position:absolute;border-radius:24px;box-shadow:0 0 0 9999px rgba(15,23,42,.62);transition:all .5s var(--a-spring);pointer-events:none}
.co-t{position:absolute;left:16px;right:16px;max-width:360px;margin:0 auto;background:var(--a-card);color:var(--a-ink);border-radius:22px;padding:16px;box-shadow:0 20px 40px -10px rgba(0,0,0,.4);transition:top .5s var(--a-spring);animation:a3-pop .5s var(--a-spring)}
.co-t b{display:block;font-size:17px;margin-bottom:4px}
.co-t p{margin:0 0 12px;color:var(--a-ink2);font-size:14px;line-height:1.5}
.co-t .row{display:flex;gap:8px;align-items:center}
.co-t .row span{flex:1;color:var(--a-mut);font-size:13px;font-weight:700}
/* xem ảnh kiểu Photos */
.pv{position:fixed;inset:0;z-index:97;background:#000;color:#fff;display:flex;flex-direction:column;opacity:0;transition:opacity .3s,background-color .2s}
.pv.on{opacity:1}
.pv-h{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;flex:none}
.pv-h div{flex:1;min-width:0}
.pv-h b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pv-h small{display:block;font-size:12.5px;opacity:.75}
.pv-h button,.pv-h a{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.14);color:#fff;flex:none}
.pv-h .ic{width:20px;height:20px}
.pv-s{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.pv-s::-webkit-scrollbar{display:none}
.pv-s figure{flex:0 0 100%;margin:0;scroll-snap-align:center;display:grid;place-items:center;padding:0 4px}
.pv-s img{max-width:100%;max-height:calc(100vh - 140px);object-fit:contain;border-radius:6px;transition:transform .2s}
.pv-n{text-align:center;padding:8px 0 calc(14px + env(safe-area-inset-bottom));font-size:13px;opacity:.8;flex:none}
.cf{position:fixed;inset:0;z-index:100;pointer-events:none}
/* Font tiêu đề + số: Big Shoulders */
header.top h1,.sh-hr h2,.fd-p h3,.cv-ring b,.cv-pc .t b,.urg-b h3,.db-soon b,.u062-pane h3,.a3-big{font-family:"Big Shoulders","Be Vietnam Pro",sans-serif;letter-spacing:.01em;font-weight:800}
header.top h1{font-size:25px}
header.top.mini h1{font-size:21px}
.sh-hr h2{font-size:25px}
.fd-p h3{font-size:27px}
.cv-ring b{font-size:21px}
.kp .cv-ring b{font-size:15px;letter-spacing:0}
.cv-pc .t b{font-size:21px}
.urg-b h3{font-size:27px}
.db-soon b{font-size:29px}
.u062-pane h3{font-size:33px;letter-spacing:.01em!important}
@media (max-width:360px){.cv-g,.fd-g{gap:9px}.cv-t{font-size:12.5px}}
@media (prefers-reduced-motion:reduce){.cv-t,.pr,.nt{animation:none!important;opacity:1!important;transform:none!important}.cv-t.shake .w,.urg-ic,.sk::after{animation:none!important}.sh-p.anim,.fd-p{transition-duration:.01ms!important}}
/* bảng trượt vừa nội dung (không bị cắt đáy) */
.sh-b.fr{padding:0;overflow:hidden;display:flex}.sh-b.fr iframe{flex:1;border:0;width:100%;height:100%;background:#fff}.sh-p.wide{max-width:1180px}
.sh-p.fit{height:auto;max-height:calc(100% - 44px - env(safe-area-inset-top))}
.sh-p.fit .sh-b{flex:0 1 auto;min-height:0}
html[data-theme=dark] .mr .w,html[data-theme=dark] .dc .w{background:color-mix(in srgb,var(--tc) 20%,#15171C)!important}
/* kéo xuống làm mới: nhẹ nhàng, chỉ xoay khi đang tải */
.ptr{transition:none}
.ptr.spin img{animation:a3-spin 1.1s cubic-bezier(.5,.1,.5,.9) infinite}
/* ===== Màn bên trong (cũ) đặt trong bảng trượt: đồng bộ giao diện mới ===== */
.sh-b{font-size:14px;color:var(--a-ink)}
.sh-b .card{background:var(--a-card)!important;border:0!important;border-radius:20px!important;box-shadow:var(--a-sh),var(--a-hl)!important;margin-bottom:14px}
.sh-b .card-h{background:transparent!important;color:var(--a-ink)!important;padding:14px 14px 11px!important;font-size:16px!important;font-weight:800;border-bottom:1px solid var(--a-line)}
.sh-b .card-h .ttl,.sh-b .card-h .geo{color:var(--a-ink)!important}
.sh-b .card-h .meta>*{background:var(--a-bg)!important;color:var(--a-ink2)!important;border:1px solid var(--a-line)!important;box-shadow:none!important}
.sh-b .card-b{padding:12px 14px!important}
.sh-b .btn{min-height:40px;border-radius:12px;font-size:13.5px}
.sh-b .btn.sm{min-height:34px;font-size:12.5px}
.sh-b .btn.block{min-height:50px;border-radius:14px;font-size:15px}
.sh-b .btn.primary,.sh-b .btn.dark{background:var(--a-navy)!important;color:#fff!important}
html[data-theme=dark] .sh-b .btn.primary,html[data-theme=dark] .sh-b .btn.dark{color:#111!important}
.sh-b .btn.teal{background:#0E9F8E!important;color:#fff!important}
.sh-b .btn.ghost,.sh-b .icon-btn{background:var(--a-card)!important;border:1px solid var(--a-line)!important;color:var(--a-ink)!important}
.sh-b .btn:disabled{background:var(--a-line)!important;color:var(--a-mut)!important}
.sh-b .field span{font-size:12.5px;color:var(--a-mut)!important}
.sh-b .field input,.sh-b .field select,.sh-b textarea,.sh-b input[type=text],.sh-b input[type=url],.sh-b input[type=number]{min-height:46px;border-radius:12px!important;border:1px solid var(--a-line)!important;background:var(--a-card)!important;color:var(--a-ink)!important;font-size:16px!important}
.sh-b .lock,.sh-b .td-i,.sh-b .td-c{background:var(--a-bg)!important;color:var(--a-mut)}
.sh-b .adm-list li,.sh-b .al-row,.sh-b tr,.sh-b td,.sh-b th{border-color:var(--a-line)!important}
.sh-b .adm-list .t a,.sh-b a.link{color:var(--a-blue)!important}
.sh-b .hint,.sh-b .meta,.sh-b .foot{color:var(--a-mut)}
/* ================= Bản 3.1: navy + vàng kim, tối giản, tương phản cao ================= */
:root:root:root{--a-bg:#F5F6F8;--a-card:#FFFFFF;--a-ink:#0B1B3F;--a-ink2:#26324D;--a-mut:#4E586E;--a-line:#E3E6EC;--a-blue:#2563EB;--a-blue2:#1D4FD8;--a-bsoft:#E8EFFD;--a-navy:#0B1B3F;--a-gold:#F5B800;--a-goldt:#7A5A00;
  --a-glass:rgba(255,255,255,.84);--a-sh:0 1px 2px rgba(11,27,63,.06),0 10px 24px -12px rgba(11,27,63,.18);--a-hl:inset 0 1px 0 rgba(255,255,255,.9);--bg:#F5F6F8}
html[data-theme=dark]:root:root{--a-bg:#000;--a-card:#15171C;--a-ink:#F5F6FA;--a-ink2:#D6D9E0;--a-mut:#A3A9B5;--a-line:#262A33;--a-blue:#5B95FF;--a-bsoft:#16223A;--a-navy:#F5C330;--a-gold:#F5C330;--a-goldt:#F5C330;
  --a-glass:rgba(21,23,28,.84);--a-sh:0 0 0 1px #22262E;--a-hl:inset 0 1px 0 rgba(255,255,255,.04);--bg:#000;--card:#15171C}
header.top .brand-av{box-shadow:0 0 0 2px var(--a-bg),0 0 0 3px var(--a-line)}
header.top h1{font-size:28px;line-height:1.1}
header.top.mini h1{font-size:21px}
header.top small{color:var(--a-mut)}
.th-b{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--a-card);color:var(--a-ink);box-shadow:var(--a-sh);flex:none;transition:transform .2s var(--a-spring)}
.th-b:active{transform:scale(.9)}
@media(max-width:350px){header.top .top-r{gap:4px;flex:none;max-width:none}header.top .brand{gap:7px;min-width:0;flex:1 1 0}header.top .brand-av{width:38px;height:38px}header.top small{font-size:12px}.th-b{width:42px;height:42px}}
/* 4.46: QL/Trưởng ca: chuông nằm cạnh nút sáng/tối, chỗ cũ ở thanh dưới là nút Giao việc */
.tb-top{position:relative}.tb-top[hidden]{display:none}.tb-top.on{background:var(--a-navy);color:#fff}html[data-theme=dark] .tb-top.on{color:#111}
.tb-top em{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--a-red);color:#fff;font:800 11.5px/20px "Be Vietnam Pro",system-ui;font-style:normal;text-align:center;box-shadow:0 0 0 2px var(--a-bg)}.tb-top em[hidden]{display:none}
.th-b svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.u041,.gy-fab{display:none!important}
/* thẻ tiến độ */
.hx{position:relative;overflow:hidden;isolation:isolate;display:block;width:100%;text-align:left;border-radius:26px;padding:18px;margin:4px 0 22px;color:#fff;background:linear-gradient(140deg,#0B1B3F 0%,#163172 100%);box-shadow:0 18px 36px -18px rgba(11,27,63,.6);animation:a3-pop .5s var(--a-spring)}
html[data-theme=dark] .hx{background:linear-gradient(140deg,#121722,#1B2233);box-shadow:0 0 0 1px rgba(245,195,48,.25)}
.hx::before{content:"";position:absolute;inset:-60% -40%;z-index:-1;background:linear-gradient(115deg,transparent 44%,rgba(255,255,255,.11) 50%,transparent 56%);animation:hx-sh 7s ease-in-out infinite}
@keyframes hx-sh{0%{transform:translateX(-45%)}55%,100%{transform:translateX(45%)}}
.hx-top{display:flex;align-items:center;gap:16px}
.hx .rg2{position:relative;width:84px;height:84px;flex:none}
.hx .rg2 svg{width:100%;height:100%;transform:rotate(-90deg)}
.hx .rg2 circle{fill:none;stroke-width:8;stroke-linecap:round}
.hx .rg2 .bg{stroke:rgba(255,255,255,.14)}
.hx .rg2 .fg{transition:stroke-dashoffset 1.1s var(--a-ease)}
.hx .rg2 b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 28px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;letter-spacing:.01em}
.hx .rg2 b.m{font-size:23px}.hx .rg2 b.l{font-size:18px}
.hx .t{min-width:0;flex:1}
.hx small{display:block;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.62)}
.hx .big{font-size:17px;font-weight:800;margin-top:3px;line-height:1.3}
.hx .sub{font-size:13px;color:rgba(255,255,255,.75);margin-top:3px;font-weight:600;line-height:1.4}
.hx .sub.bad{color:#FFA3AB}.hx .sub.ok{color:#86EFAC}.hx .sub.hot{color:#FFD166}
.hx-cta{display:flex;width:100%;align-items:center;gap:10px;margin-top:16px;padding:0 16px;min-height:52px;border-radius:16px;background:#F5C330;color:#0B1B3F;font-weight:800;font-size:15.5px;box-shadow:0 10px 22px -12px rgba(245,184,0,.8);transition:transform .2s var(--a-spring)}
.hx-cta:active{transform:scale(.97)}
/* 4.47: ô menu 4 cột (Menu quản lý + trang Hôm nay của NV) */
.g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;padding:12px 6px 8px;margin-bottom:20px;border-radius:22px;background:var(--a-card);box-shadow:var(--a-sh),var(--a-hl)}
.mc{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;min-height:86px;padding:6px 2px 4px;border-radius:16px;color:var(--a-ink2);text-align:center;transition:transform .2s var(--a-spring),background-color .2s}
.mc:active{transform:scale(.93)}
.mc .w{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;flex:none;background:var(--tc-bg);color:var(--tc)}
.mc .w .ic{width:24px;height:24px;stroke-width:2}
.mc b{font-size:12.5px;font-weight:700;line-height:1.22;overflow-wrap:break-word}
.mc small{margin-top:-3px;font-size:12px;font-weight:700;line-height:1.2;color:var(--a-mut)}
.mc small.ok{color:var(--a-green)}.mc small.bad{color:var(--a-red)}.mc small.hot{color:var(--a-or)}
.mc .a3-bd{top:1px;right:auto;left:calc(50% + 11px);box-shadow:0 0 0 2px var(--a-card)}
.mc .okd{position:absolute;top:1px;left:calc(50% + 12px);width:20px;height:20px;border-radius:50%;background:var(--a-green);color:#fff;display:grid;place-items:center;box-shadow:0 0 0 2px var(--a-card)}
.mc .okd .ic{width:13px;height:13px;stroke-width:3}
.mc .pulse{position:absolute;top:5px;left:calc(50% + 17px);width:10px;height:10px;border-radius:50%;background:var(--a-or);animation:dc-p 1.4s infinite}
html[data-theme=dark] .mc .w{background:color-mix(in srgb,var(--tc) 20%,#15171C)}
.mn-me{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 20px}
.mn-me button{position:relative;display:flex;align-items:center;justify-content:center;gap:9px;min-height:50px;padding:0 12px;border-radius:16px;background:#0B1B3F;color:#fff;font-size:14.5px;font-weight:700;transition:transform .2s var(--a-spring)}.mn-me button:active{transform:scale(.96)}
html[data-theme=dark] .mn-me button{background:#1B2233;box-shadow:0 0 0 1px rgba(245,195,48,.25)}
.mn-me .ic{width:20px;height:20px;color:#F5C330}.mn-me .a3-bd{top:-6px;right:-4px}
@media (prefers-reduced-motion:no-preference){#tab-mn.in>*{animation:mn-in .42s var(--a-ease) backwards}#tab-mn.in>:nth-child(n+3){animation-delay:.04s}#tab-mn.in>:nth-child(n+5){animation-delay:.08s}#tab-mn.in>:nth-child(n+7){animation-delay:.12s}}
@keyframes mn-in{from{opacity:0;transform:translateY(10px)}}
.hx-st{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:16px}.hx-st.hx3{grid-template-columns:repeat(3,1fr)}.hx-st.hx3+.hx-st{margin-top:6px}
.hx-s{display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 2px 8px;border-radius:14px;background:rgba(255,255,255,.08);color:#fff;transition:transform .2s var(--a-spring)}
.hx-s:active{transform:scale(.95)}
.hx-s b{font:800 22px/1 "Big Shoulders","Be Vietnam Pro",sans-serif}
.hx-s span{font-size:12px;font-weight:700;color:rgba(255,255,255,.66);white-space:nowrap}
.hx-s.bad b{color:#FF9AA5}
.hx-ac{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.hx-b{display:flex;align-items:center;justify-content:center;gap:7px;min-height:46px;padding:0 8px;border-radius:14px;background:rgba(255,255,255,.12);color:#fff;font-weight:700;font-size:13.5px;transition:transform .2s var(--a-spring)}
.hx-b:active{transform:scale(.96)}
.hx-b .ic{width:18px;height:18px;stroke-width:2.2;flex:none}
.hx-b.gold{background:#F5C330;color:#0B1B3F}
.mr.ov{min-height:62px;padding:10px 14px}
.mr.ov .ov-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.mr.ov .ov-t b{flex:none;font-size:15px;font-weight:700}
.mr.ov .ov-t small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ov-v{display:inline-flex;align-items:center;gap:3px;flex:none;padding:3px 10px;border-radius:999px;background:var(--a-line);color:var(--a-ink);font:800 15px/1.2 "Big Shoulders","Be Vietnam Pro",sans-serif;letter-spacing:.02em}
.ov-v .ic{width:14px;height:14px;stroke-width:3}
.ov-v.ok{background:#DCFCE7;color:#15803D}.ov-v.bad{background:#FFE4E8;color:#BE123C}
html[data-theme=dark] .ov-v.ok{background:rgba(34,197,94,.18);color:#4ADE80}html[data-theme=dark] .ov-v.bad{background:rgba(244,63,94,.18);color:#FB7185}
.mr.calm{cursor:default}.mr.calm b{color:var(--a-mut)}
.cq-o .ov-t small.cq-nv{color:var(--a-or);font-weight:600;font-size:12.5px}
.cq-o .ov-t small.cq-ad{white-space:normal;overflow:visible;font-size:12px;line-height:1.35}
.cq-o .cq-ck{width:26px;height:26px;border-radius:8px;flex:none;display:grid;place-items:center;box-shadow:inset 0 0 0 2px var(--a-line);color:transparent}
.cq-o .cq-ck .ic{width:16px;height:16px;stroke-width:3}
.cq-o.on .cq-ck{background:var(--a-blue);box-shadow:none;color:#fff}html[data-theme=dark] .cq-o.on .cq-ck{color:#111}
.cq-r{display:flex;align-items:stretch}.cq-r+.cq-r,.cq-ct+.cq-r{border-top:1px solid var(--a-line)}
.cq-r>.cq-p{flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:60px;padding:10px 4px 10px 14px;text-align:left;color:var(--a-ink)}
.cq-p .cq-ck{width:24px;height:24px;border-radius:50%;flex:none;display:grid;place-items:center;box-shadow:inset 0 0 0 2px var(--a-line);color:transparent}.cq-p .cq-ck .ic{width:14px;height:14px;stroke-width:3.4}
.cq-r.on .cq-ck{background:var(--a-blue);box-shadow:none;color:#fff}html[data-theme=dark] .cq-r.on .cq-ck{color:#111}.cq-r.on{background:var(--a-bsoft)}
.cq-p>span:last-child{min-width:0;flex:1}.cq-p b{font-size:15px;font-weight:700}.cq-p b i{font:600 12px/1 "Be Vietnam Pro",sans-serif;color:var(--a-mut);margin:0 6px;font-style:normal}
.cq-p small{display:block;margin-top:3px;font-size:12px;line-height:1.4;font-weight:600;color:var(--a-mut)}
.cq-p em{display:inline-block;font:700 12px/1 "Be Vietnam Pro",sans-serif;padding:4px 8px;border-radius:8px;margin-top:3px;background:var(--a-gsoft);color:#15803D}html[data-theme=dark] .cq-p em{color:#4ADE80}
.cq-n{flex:none;min-width:86px;padding:0 10px 0 6px;display:flex;align-items:center;justify-content:flex-end;gap:4px;color:var(--a-ink);font-size:12px;font-weight:700}
.cq-n b{font:800 24px/1 "Big Shoulders","Be Vietnam Pro",sans-serif}.cq-n .ic{width:16px;height:16px;flex:none;color:var(--a-mut);transition:transform .2s}.cq-n.mo .ic{transform:rotate(90deg)}.cq-n.k0{color:var(--a-mut)}
.cq-ct{padding:2px 14px 10px;background:var(--a-bg)}.cq-d{padding:10px 0;font-size:12px;line-height:1.45;font-weight:600;color:var(--a-mut)}.cq-d+.cq-d{border-top:1px solid var(--a-line)}
.cq-d b{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;font-size:14px;color:var(--a-ink)}.cq-d span{display:block;margin-top:2px}.cq-d em{font:700 12px/1 "Be Vietnam Pro",sans-serif;padding:4px 7px;border-radius:7px;background:var(--a-osoft);color:var(--a-or)}.cq-d em.ok{background:var(--a-gsoft);color:#15803D}html[data-theme=dark] .cq-d em.ok{color:#4ADE80}.cq-d em.mv{background:var(--a-line);color:var(--a-mut)}.cq-d.x b{color:var(--a-mut)}
.a3-lk{font-size:13px;font-weight:800;color:var(--a-ink);text-decoration:underline}
/* 3.10: một tông cho mọi màn — nút chính navy (tối: vàng kim chữ đậm), nút phụ trung tính, bỏ xanh dương sáng */
:root:root:root{--a-blue:#0B1B3F;--a-blue2:#16295A;--a-bsoft:#EEF0F5;--blue:#0B1B3F;--blue-soft:#EEF0F5}
html[data-theme=dark]:root:root:root{--a-blue:#F5C330;--a-blue2:#E0AE14;--a-bsoft:#262A33;--blue:#F5C330;--blue-soft:#262A33}
html[data-theme=dark] :is(.a3-chip.on,.a3-btn:not(.sec):not(.red),.btn.primary,.tb-seg button.on,.tb .chip.on,.tb .b:not(.sec):not(.red),.tbp .b,.posts .open,.pin-i .go,.h-blue){color:#111!important}
.a3-btn.sec,.tb .b.sec{background:var(--a-bsoft);color:var(--a-ink)}
.sm-k{--kc:var(--a-ink)!important;background:var(--a-card)!important;box-shadow:inset 0 0 0 1px var(--a-line)}
.sm-k small{color:var(--a-mut)}.sm-k i{background:var(--a-line)!important}.sm-k i::after{background:#F5B800!important}
.hx-cta .ic{width:22px;height:22px;stroke-width:2.2}
.hx-cta span{flex:1}
.hx-cta.ghost{background:rgba(255,255,255,.1);color:#fff;box-shadow:none}
.hx-ex{margin-top:12px;font-size:13.5px;font-weight:700;color:#FFD166}
/* nhóm */
.sx{display:flex;justify-content:space-between;align-items:baseline;margin:0 4px 10px}
.sx h2{margin:0;font-size:12.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--a-mut)}
.sx span{font-size:12.5px;font-weight:600;color:var(--a-mut)}
.dg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:24px}
.dc{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-height:126px;padding:14px;border-radius:22px;background:var(--a-card);box-shadow:var(--a-sh),var(--a-hl);color:var(--a-ink);text-align:left;
  opacity:0;transform:translateY(12px);animation:a3-in .5s var(--a-spring) forwards;animation-delay:calc(var(--i) * 40ms);transition:transform .2s var(--a-spring)}
.dc:active{transform:scale(.96)!important}
.dc .w{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:var(--tc-bg);color:var(--tc)}
.dc .w .ic,.mr .w .ic{stroke-width:2}
.dc .w .ic{width:24px;height:24px}
.ic.duo>:first-child{fill:currentColor;fill-opacity:.16}
.dc b{font-size:15.5px;font-weight:700;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dc .st{margin-top:auto;display:flex;align-items:center;gap:8px;width:100%;padding:0;white-space:normal}.dc .st .s{min-width:0;line-height:1.3}
.dc .bar{flex:1;height:5px;border-radius:9px;background:var(--a-line);overflow:hidden}
.dc .bar i{display:block;height:100%;border-radius:9px;background:var(--tc);transition:width 1s var(--a-ease)}
.dc .n{font:800 18px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-ink2);letter-spacing:.01em}
.dc .n.ok{color:var(--a-green)}
.dc .s{font-size:12.5px;font-weight:600;color:var(--a-mut)}
.dc .s.hot{color:var(--a-or);font-weight:700}.dc .s.bad{color:var(--a-red);font-weight:700}.dc .s.ok{color:var(--a-green);font-weight:700}
.dc .a3-bd{top:12px;right:12px;left:auto}
.dc .pulse{position:absolute;top:17px;right:17px;width:10px;height:10px;border-radius:50%;background:var(--a-or);animation:dc-p 1.4s infinite}
@keyframes dc-p{0%{box-shadow:0 0 0 0 rgba(234,88,12,.5)}100%{box-shadow:0 0 0 11px rgba(234,88,12,0)}}
.dc .okd{position:absolute;top:12px;right:12px;width:24px;height:24px;border-radius:50%;background:var(--a-green);color:#fff;display:grid;place-items:center;animation:a3-pop .5s var(--a-spring)}
.dc .okd .ic{width:15px;height:15px;stroke-width:3}
.dc.soon{opacity:.55!important}
.dg3{grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
.dg3 .dc{min-height:104px;padding:11px;border-radius:18px;gap:7px}
.dg3 .dc .w{width:36px;height:36px;border-radius:12px}.dg3 .dc .w .ic{width:20px;height:20px}
.dg3 .dc b{font-size:13px;line-height:1.2}
.dg3 .dc .n{font-size:15px}.dg3 .dc .s{font-size:12px}
.dg3 .dc .okd,.dg3 .dc .a3-bd{top:8px;right:8px}.dg3 .dc .pulse{top:12px;right:12px}
.dc.og{justify-content:space-between;gap:6px;min-height:108px}
.dc.og .ogv{margin-top:auto;font:800 22px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-ink);letter-spacing:.01em;white-space:nowrap}
.dc.og .ogv small{font:700 12px/1 "Be Vietnam Pro",sans-serif;color:var(--a-mut);margin-left:3px;letter-spacing:0}
.dc.og .ogv.ok{color:var(--a-green)}.dc.og .ogv.bad{color:var(--a-red)}.dc.og .ogv.wt{color:var(--a-mut)}.dc.og.soon{opacity:.5}
.dc.og b{font-size:12.5px;font-weight:700;color:var(--a-ink2)}
.vp .vp-h{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.vp .vp-h b{font-size:15px}
.vp-n{font-weight:800;color:var(--a-blue);margin-top:2px}
.vp-c{margin:6px 0;font-size:14.5px;line-height:1.45;white-space:pre-wrap}
.vp.del{opacity:.6}.vp.del .vp-c{text-decoration:line-through}
.vp-k{display:inline-block;margin-top:8px;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:10px}
.vp-k.cho{background:#FEF3C7;color:#92400E}.vp-k.ok{background:#DCFCE7;color:#166534}.vp-k.no{background:#FEE2E2;color:#B91C1C}
.vp-r{margin-top:8px;padding:8px 10px;border-radius:12px;background:var(--a-bsoft);font-size:13.5px}
.vp .a3-ta{margin-top:10px}
.bb-c{border:1.5px solid var(--a-line)}.bb-c.tre{border-color:var(--a-red)}
.bb-b{font-size:12.5px;font-weight:800;color:var(--a-mut)}.bb-h{font-size:13.5px;font-weight:700;margin-top:2px}.bb-c.tre .bb-h{color:var(--a-red)}
.bb-i{display:block;width:100%;max-height:220px;object-fit:cover;border-radius:12px;margin-top:10px;background:var(--a-bg)}
.bb-g{border-bottom:1px solid var(--a-line)}.bb-g:last-child{border:0}.bb-g summary{display:flex;align-items:center;gap:10px;min-height:54px;cursor:pointer;list-style:none}.bb-g summary::-webkit-details-marker{display:none}.bb-g summary .f1{flex:1;min-width:0}.bb-g summary .ic{width:18px;height:18px;color:var(--a-mut);transition:transform .2s}.bb-g[open] summary .ic{transform:rotate(90deg)}
.bb-d{display:flex;align-items:center;gap:10px;padding:0 0 12px}.bb-d img{width:48px;height:48px;flex:none;border-radius:10px;object-fit:cover;background:var(--a-bg)}.bb-d div{min-width:0;font-size:13.5px;line-height:1.4;overflow-wrap:anywhere}
.ml{background:var(--a-card);border-radius:22px;box-shadow:var(--a-sh),var(--a-hl);overflow:hidden;margin-bottom:22px}
.mr{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:8px 14px;color:var(--a-ink);text-align:left;transition:background-color .15s}
.mr+.mr{border-top:1px solid var(--a-line)}
.mr:active{background:var(--a-line)}
.mr .w{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--tc-bg);color:var(--tc);flex:none}
.mr .w .ic{width:20px;height:20px}
.mr b{flex:1;min-width:0;font-size:15px;font-weight:600}
.mr small{font-size:12.5px;color:var(--a-mut);font-weight:600}
.mr .chev{width:18px;height:18px;color:var(--a-mut);stroke-width:2.2}
.mr .a3-bd{position:static;box-shadow:none}
.mr.red b{color:var(--a-red)}
.sw{position:relative;width:51px;height:31px;border-radius:16px;background:var(--a-line);flex:none;transition:background-color .25s}
.sw::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.22);transition:transform .3s var(--a-spring)}
.sw.on{background:#34C759}.sw.on::after{transform:translateX(20px)}
.acc-me{display:flex;align-items:center;gap:14px;padding:16px;border-radius:22px;background:var(--a-card);box-shadow:var(--a-sh);margin-bottom:20px}
.acc-me img{width:60px;height:60px;border-radius:50%;object-fit:cover;background:var(--a-bg);box-shadow:0 0 0 1px var(--a-line)}
.acc-me b{display:block;font:800 24px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;letter-spacing:.01em}
.acc-role{display:inline-block;margin-top:5px;padding:2px 10px;border-radius:99px;font-size:11.5px;font-weight:800;letter-spacing:.05em;background:color-mix(in srgb,var(--a-goldt) 14%,transparent);color:var(--a-goldt)}
.acc-pw{display:grid;gap:8px;padding:12px 14px 14px;border-top:1px solid var(--a-line)}
.acc-ver{text-align:center;font-size:12px;color:var(--a-mut);margin:14px 0 0}
/* thanh dưới 4 mục: dán sát đáy, rộng hết màn, luôn hiện (4.45.1). --tb-h = chiều cao thanh, phần chừa đáy của trang/thông báo nổi tính theo biến này */
@media (max-width:1023px){html{--tb-h:calc(60px + max(6px,env(safe-area-inset-bottom) - 14px))}}
.tb4{position:fixed;left:0;right:0;bottom:0;z-index:30;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:6px max(8px,calc(50% - 260px)) max(6px,calc(env(safe-area-inset-bottom) - 14px));background:var(--a-card);box-shadow:0 -1px 0 var(--a-line),0 -10px 24px -18px rgba(11,27,63,.35)}
.tb4 button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:54px;border-radius:20px;color:var(--a-mut);font-size:12px;font-weight:700;transition:background-color .25s,color .25s,transform .2s var(--a-spring)}
.tb4 button:active{transform:scale(.92)}
.tb4 svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.tb4 button.on{background:var(--a-navy);color:#fff}
html[data-theme=dark] .tb4 button.on{color:#111}
.tb4 em{position:absolute;top:4px;left:calc(50% + 5px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--a-red);color:#fff;font:800 11px/18px "Be Vietnam Pro",system-ui;font-style:normal;text-align:center;box-shadow:0 0 0 2px var(--a-card)}
.tb4 em[hidden]{display:none}
main{padding-bottom:calc(var(--tb-h,66px) + 28px)!important}
/* ----- Laptop / màn rộng (≥1024px): thanh bên trái, nội dung rộng, bảng mở giữa màn ----- */
@media (min-width:1024px){
  html{--lp-x:max(24px,calc(50vw - 620px))}
  header.top .top-in{max-width:none!important;margin:0!important;padding-left:var(--lp-x)!important;padding-right:var(--lp-x)!important}
  main{max-width:none!important;margin:0!important;padding:14px var(--lp-x) 48px calc(var(--lp-x) + 244px)!important}
  .tb4{left:var(--lp-x);right:auto;top:96px;bottom:auto;width:212px;grid-template-columns:1fr;gap:4px;padding:10px;border-radius:22px;box-shadow:0 0 0 1px var(--a-line),0 12px 30px -12px rgba(11,27,63,.3)}
  .tb4 button{flex-direction:row;justify-content:flex-start;gap:12px;height:48px;padding:0 14px;border-radius:14px;font-size:14.5px;cursor:pointer}
  .tb4 button:not(.on):hover{background:var(--a-card);color:var(--a-ink)}
  .tb4 button:active{transform:scale(.97)}
  .tb4 svg{width:22px;height:22px}
  .tb4 em{position:static;margin-left:auto}
  .gy-fab{right:var(--lp-x)!important;bottom:24px!important}
  .cv-g,.fd-g,.dg3{grid-template-columns:repeat(auto-fill,minmax(168px,1fr))!important}
  .g4{grid-template-columns:repeat(auto-fill,minmax(112px,1fr));padding:14px 10px 10px}
  .mc{cursor:pointer}.mc:hover{background:var(--a-bg)}
  .dg{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
  .b4sai{flex-wrap:wrap;overflow:visible;scroll-snap-type:none}
  .b4sai>*{flex:1 1 260px!important;max-width:none!important}
  .b4m{max-width:720px}
  .dc,.cv-t,.mr,.b4s,.b4m button,.hx{cursor:pointer;transition:transform .2s,box-shadow .2s}
  .dc:hover,.cv-t:hover,.b4s:hover,.b4m button:hover{transform:translateY(-2px);box-shadow:0 0 0 1px var(--a-line),0 12px 24px -14px rgba(11,27,63,.35)}
  .sh-p{top:5vh;bottom:5vh;height:auto;max-width:880px;width:calc(100% - 48px);border-radius:24px;box-shadow:0 30px 80px -20px rgba(15,23,42,.5)}
  .sh-p.wide{max-width:1180px}
  .sh-p.fit{top:12vh;bottom:auto;height:auto;max-height:76vh}
  .sh-h{cursor:default;touch-action:auto;padding-top:14px}
  .sh-grab{display:none}
  .sh-b{padding:4px 22px 24px}
  .sh-b.fr{padding:0;border-radius:0 0 24px 24px}
  html.sh-on body > header.top,html.sh-on body > main{transform:none;filter:blur(1.5px) brightness(.92);border-radius:0}
  ::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-thumb{background:rgba(120,130,150,.35);border-radius:8px;border:2px solid transparent;background-clip:padding-box}
}
`;
  const st = document.createElement('style'); st.setAttribute('data-keep', ''); st.textContent = CSS; document.head.appendChild(st);

  /* ---------------- âm thanh ---------------- */
  let AC = null;
  const sndOn = () => LS.get('snd58') !== 'off';
  function tone(seq) {
    if (!sndOn()) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      let t = AC.currentTime + 0.02;
      seq.forEach(([f, d, g]) => {
        const o = AC.createOscillator(), v = AC.createGain();
        o.type = 'sine'; o.frequency.value = f;
        v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g || 0.25, t + 0.015); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.8;
      });
    } catch (e) {}
  }
  const ting = () => tone([[1046, 0.18], [1568, 0.42, 0.2]]);
  const urgSound = () => tone([[660, 0.28, 0.35], [880, 0.28, 0.35], [660, 0.28, 0.35], [880, 0.4, 0.35]]);
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

  /* ---------------- pháo giấy ---------------- */
  function confetti(big) {
    if (window.UXFX) { const h = document.querySelector('#tab-cv .hx .rg2'), r = h && h.getBoundingClientRect(); return UXFX.confetti(big, r && r.top > 0 ? r.left + r.width / 2 : null, r && r.top > 0 ? r.top + r.height / 2 : null); }
    if (RM) return;
    const c = document.createElement('canvas'); c.className = 'cf'; document.body.appendChild(c);
    const W = c.width = innerWidth * 2, H = c.height = innerHeight * 2, x = c.getContext('2d');
    const col = ['#F5C330', '#FFE08A', '#0B1B3F', '#2563EB', '#FFFFFF', '#22C55E'];
    const N = big ? 220 : 90, ps = [];
    for (let i = 0; i < N; i++) {
      const fromL = i % 2 === 0;
      ps.push({ x: big ? (fromL ? 0 : W) : W / 2, y: big ? H * 0.7 : H * 0.45, vx: big ? (fromL ? 1 : -1) * (10 + Math.random() * 22) : (Math.random() - 0.5) * 34, vy: -(18 + Math.random() * (big ? 34 : 22)),
        w: 10 + Math.random() * 12, h: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: col[i % col.length] });
    }
    let f = 0;
    (function draw() {
      x.clearRect(0, 0, W, H);
      ps.forEach(p => { p.vy += 0.9; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - f / 150); x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); });
      if (++f < 150) requestAnimationFrame(draw); else c.remove();
    })();
  }

  /* ---------------- Bảng trượt ---------------- */
  const IOS = window.IOS58 = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (IOS) document.addEventListener('touchstart', e => { const x = e.touches[0].clientX; if (x < 20 || x > innerWidth - 20) e.preventDefault(); }, { passive: false });
  const SHEETS = [];
  function bgOn() {
    document.documentElement.classList.add('a3-anim');
    document.documentElement.classList.toggle('sh-on', SHEETS.length > 0);
    document.body.style.overflow = SHEETS.length ? 'hidden' : '';
  }
  /** o: { title, html | node, full:true|false, onClose, cls } */
  function sheet(o) {
    const w = document.createElement('div'); w.className = 'sh';
    w.innerHTML = '<div class="sh-bd"></div><div class="sh-p anim" role="dialog" aria-modal="true"><div class="sh-h"><div class="sh-grab"></div><div class="sh-hr"><h2></h2><button type="button" class="sh-x" aria-label="Đóng">' + ic('x') + '</button></div></div><div class="sh-b"></div></div>';
    const p = w.querySelector('.sh-p'), b = w.querySelector('.sh-b'), h = w.querySelector('.sh-h');
    w.querySelector('h2').textContent = o.title || '';
    if (o.frame) { b.classList.add('fr'); p.classList.add('wide'); const f = document.createElement('iframe'); f.src = o.frame; f.title = o.title || ''; f.allow = 'geolocation; camera; clipboard-write'; b.appendChild(f); }
    else if (o.node) b.appendChild(o.node); else b.innerHTML = o.html || '';
    document.body.appendChild(w);
    if (o.full === false) p.classList.add('fit');   // vừa nội dung, cuộn được tới đáy
    const H = () => p.offsetHeight;
    const half = () => o.full === false ? 0 : Math.max(0, H() - Math.round(innerHeight * 0.58));
    let pos = o.full === false ? half() : 0, closed = false;
    const set = (y, anim) => { p.classList.toggle('anim', !!anim); p.style.transform = 'translateY(' + y + 'px)'; };
    const S = { el: w, body: b, title: t => { w.querySelector('h2').textContent = t; }, close, o };
    function close(fromBack) {
      if (closed) return; closed = true;
      set(H() + 20, true); w.classList.remove('on');
      const i = SHEETS.indexOf(S); if (i >= 0) SHEETS.splice(i, 1);
      bgOn();
      setTimeout(() => { if (o.onClose) o.onClose(S); w.remove(); }, RM ? 10 : 420);
      if (!fromBack && history.state && history.state.a3sh) { S.noPop = true; try { history.back(); } catch (e) {} }
    }
    SHEETS.push(S); bgOn();
    set(H() + 20, false);
    requestAnimationFrame(() => requestAnimationFrame(() => { w.classList.add('on'); set(pos, true); }));
    w.querySelector('.sh-bd').onclick = () => close();
    w.querySelector('.sh-x').onclick = () => close();
    if (!IOS) try { history.pushState({ a3sh: SHEETS.length }, ''); } catch (e) {}
    // kéo: ở thanh nắm; trong thân khi đang ở đầu và kéo xuống
    let sy = 0, y0 = 0, lastY = 0, lastT = 0, vel = 0, drag = false;
    const start = (cy) => { drag = true; sy = cy; y0 = pos; lastY = cy; lastT = Date.now(); vel = 0; p.classList.remove('anim'); };
    const move = (cy) => {
      if (!drag) return;
      const now = Date.now(); vel = (cy - lastY) / Math.max(1, now - lastT); lastY = cy; lastT = now;
      let y = y0 + (cy - sy); if (y < 0) y = y / 4;
      set(y, false);
    };
    const end = (cy) => {
      if (!drag) return; drag = false;
      const y = y0 + (cy - sy), hf = half();
      if (vel > 0.9 || y > hf + (H() - hf) * 0.35) { if (pos === 0 && y < hf + 40 && vel < 1.6) { pos = hf; set(pos, true); } else close(); return; }
      pos = (vel < -0.5 || y < hf / 2) ? 0 : hf; set(pos, true);
    };
    h.addEventListener('pointerdown', e => { if (e.target.closest('.sh-x')) return; h.setPointerCapture(e.pointerId); start(e.clientY); });
    h.addEventListener('pointermove', e => move(e.clientY));
    h.addEventListener('pointerup', e => end(e.clientY));
    h.addEventListener('pointercancel', e => end(e.clientY));
    let tb = null;
    b.addEventListener('touchstart', e => { tb = b.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    b.addEventListener('touchmove', e => {
      if (tb == null) return;
      const cy = e.touches[0].clientY;
      if (!drag && cy - tb > 8 && b.scrollTop <= 0) start(tb);
      if (drag) { e.preventDefault(); move(cy); }
    }, { passive: false });
    b.addEventListener('touchend', e => { if (drag) end(lastY); tb = null; });
    return S;
  }
  addEventListener('popstate', () => {   // nút Back: đóng bảng trên cùng (hộp hỏi ask() cũng dùng lịch sử → không đóng nhầm)
    const lv = (history.state && history.state.a3sh) || 0;
    while (SHEETS.length > lv) { const s = SHEETS[SHEETS.length - 1]; if (s.noPop) { SHEETS.pop(); continue; } s.close(true); }
  });
  const topSheet = () => SHEETS[SHEETS.length - 1];
  document.addEventListener('keydown', e => {   // laptop: Esc đóng bảng trên cùng (trừ khi đang mở hộp hỏi / xem ảnh)
    if (e.key !== 'Escape' || !SHEETS.length || document.querySelector('.pv,.ask:not([hidden]),.fd')) return;
    topSheet().close();
  });

  /** Màn cũ trong index (#tab-xxx) đưa vào bảng trượt */
  const SCR = { home: 'Việc', summary: 'Tổng hợp chi tiết', llv: 'Lịch làm việc', vs: 'Sơ đồ vệ sinh', admin: 'Quản trị', bell: 'Tạo thông báo' };
  function screen(tab, title, full) {
    const el = $('tab-' + tab); if (!el) return;
    el.classList.remove('only-acc');
    const S0 = hasS() ? S : null;
    sheet({
      title: title || SCR[tab] || '', node: el, full: full !== false,
      onClose: () => { el.hidden = true; $('scrHold').appendChild(el); if (S0) { S0.tab = S0.main || 'cv'; if (tab === 'home') S0.focus = null; } document.body.classList.remove('wide'); renderCv(); }
    });
    window.showScreen(tab);
  }

  /* ---------------- Thư mục kiểu iPhone ---------------- */
  function folder(tileEl, title, items) {
    const w = document.createElement('div'); w.className = 'fd';
    w.innerHTML = '<div class="fd-bd"></div><div class="fd-p" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><h3>' + esc(title) + '</h3><div class="fd-g">' + items.map((t, i) => tileHtml(t, i)).join('') + '</div></div>';
    document.body.appendChild(w);
    const p = w.querySelector('.fd-p');
    const from = () => {
      const a = tileEl.getBoundingClientRect(), b = p.getBoundingClientRect();
      return 'translate(' + (a.left + a.width / 2 - (b.left + b.width / 2)) + 'px,' + (a.top + a.height / 2 - (b.top + b.height / 2)) + 'px) scale(' + (a.width / b.width).toFixed(3) + ')';
    };
    p.style.transition = 'none'; p.style.transform = from(); p.style.opacity = '.4';
    requestAnimationFrame(() => requestAnimationFrame(() => { p.style.transition = ''; p.style.transform = ''; p.style.opacity = '1'; w.classList.add('on'); }));
    let done = false;
    const close = () => { if (done) return; done = true; p.style.transform = from(); p.style.opacity = '0'; w.classList.remove('on'); setTimeout(() => w.remove(), RM ? 10 : 380); };
    w.querySelector('.fd-bd').onclick = close;
    w.addEventListener('click', e => { const t = e.target.closest('[data-a3t]'); if (!t) return; const it = items.filter(x => x.k === t.dataset.a3t)[0]; if (!it || it.soon) { if (it && it.soon) toast('Chức năng này sắp có'); return; } close(); setTimeout(() => it.go(t), 120); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
  }

  /* ---------------- Công việc ---------------- */
  const hasS = () => typeof S !== 'undefined';
  const TK = ['sang', 'chieu', 'tiktok', 'vesinh'];
  const TNAME = { sang: 'Share sáng', chieu: 'Share chiều', tiktok: 'TikTok', vesinh: 'Báo cáo vệ sinh' };
  const TICON = { sang: 'rise', chieu: 'set', tiktok: 'ttb', vesinh: 'cam' };
  /** Trạng thái việc k của tôi: {cls: done|late|open|wait|off, txt, left (phút tới hạn)} */
  function myTask(k) {
    const st = hasS() && S.state; if (!st || !S.me) return null;
    const rec = st.records[S.me] || {};
    const s = window.myState(k, st, rec), t = st.tasks[k];
    return Object.assign({}, s, { left: tm(window.hanViec(t, rec[k])) - st.nowMin, open: t.open, deadline: window.hanViec(t, rec[k]), rec: rec[k] });
  }
  /** Đếm cả nhóm cho việc k: {done, need, list:[{n, st}]} */
  function teamTask(k) {
    const st = hasS() && S.state; if (!st) return { done: 0, need: 0, list: [] };
    const list = st.staff.map(n => {
      const r = st.records[n] || {};
      const s = window.myState(k, st, r);
      return { n, s, rec: r[k] };
    });
    const need = list.filter(x => x.s.cls !== 'off' && !(st.mo && !x.rec));
    return { done: need.filter(x => x.s.cls === 'done').length, need: need.length, list };
  }
  function ringSvg(p, r) {
    r = r || 29; const c = 2 * Math.PI * r;
    return '<svg class="rg" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="' + r + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - Math.max(0, Math.min(1, p)))).toFixed(1) + '"/></svg>';
  }
  /** Ô: {k, t:tên, i:icon, c:màu, bg:nền, soon, badge, ring, sub, subCls, ok, shake, go} */
  function tileHtml(t, i) {
    return '<button type="button" class="cv-t' + (t.soon ? ' soon' : '') + (t.shake ? ' shake' : '') + '" data-a3t="' + t.k + '" style="--i:' + i + ';--tc:' + t.c + ';--tc-bg:' + t.bg + '"' + (t.soon ? ' aria-disabled="true"' : '') + '>' +
      '<span class="w">' + ic(t.i) + (t.ring != null && !t.ok ? ringSvg(t.ring) : '') + '</span><span class="lb">' + esc(t.t) + '</span>' +
      (t.soon ? '<small>Sắp có</small>' : t.sub ? '<small class="' + (t.subCls || '') + '">' + esc(t.sub) + '</small>' : '') +
      (t.badge ? '<em class="a3-bd">' + t.badge + '</em>' : '') + (t.ok ? '<span class="ok-dot">' + ic('check') + '</span>' : '') + '</button>';
  }
  /** Thẻ 2 cột (Hằng ngày / mục con trong bảng trượt) */
  let ANIM = true;
  function cardHtml(t, i, attr) {
    const pc = t.n ? Math.round(t.d / t.n * 100) : 0;
    const st = t.n ? '<span class="st"><span class="bar"><i style="width:' + (ANIM ? 0 : pc) + '%" data-w="' + pc + '"></i></span><span class="n' + (t.ok ? ' ok' : '') + '" data-cu="' + t.d + '">' + (ANIM ? 0 : t.d) + '/' + t.n + '</span></span>'
      : '<span class="st"><span class="s ' + (t.subCls || '') + '">' + esc(t.soon ? 'Sắp có' : t.sub || '') + '</span></span>';
    return '<button type="button" class="dc' + (t.soon ? ' soon' : '') + '" ' + (attr || 'data-a3t') + '="' + t.k + '" style="--i:' + i + ';--tc:' + t.c + ';--tc-bg:' + t.bg + '">' +
      (t.badge ? '<em class="a3-bd">' + t.badge + '</em>' : t.ok ? '<span class="okd">' + ic('check') + '</span>' : t.shake ? '<span class="pulse" aria-label="Sắp hết hạn"></span>' : '') +
      '<span class="w">' + ic(t.i) + '</span><b>' + esc(t.t) + '</b>' + (t.n && t.sub && t.subCls ? '<span class="s ' + t.subCls + '" style="margin:-6px 0 -4px">' + esc(t.sub) + '</span>' : '') + st + '</button>';
  }
  function rowHtml(t) {
    return '<button type="button" class="mr" data-a3t="' + t.k + '" style="--tc:' + t.c + ';--tc-bg:' + t.bg + '"><span class="w">' + ic(t.i) + '</span><b>' + esc(t.t) + '</b>' +
      (t.badge ? '<em class="a3-bd">' + t.badge + '</em>' : t.sub ? '<small>' + esc(t.sub) + '</small>' : '') + ic('chev', 'ic chev') + '</button>';
  }
  /** Chạy số / thanh / vòng từ 0 lên (chỉ lần vẽ đầu) */
  function animIn(root) {
    if (!ANIM) return; ANIM = false;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.querySelectorAll('.bar i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; });
      root.querySelectorAll('[data-off]').forEach(c => { c.style.strokeDashoffset = c.dataset.off; });
      root.querySelectorAll('[data-cu]').forEach(el => {
        const to = +el.dataset.cu, rest = el.textContent.replace(/^\d+/, ''); if (!to || RM) { el.textContent = to + rest; return; }
        const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + rest; if (k < 1) requestAnimationFrame(f); })(t0);
      });
    }));
  }
  const C = {
    blue: ['#1F6FEB', '#E8F0FE'], teal: ['#0E9F8E', '#DDF7F2'], violet: ['#7C3AED', '#EEE8FD'], amber: ['#D97706', '#FEF1D6'], pink: ['#DB2777', '#FCE4EF'],
    green: ['#16A34A', '#DCFCE7'], orange: ['#EA580C', '#FFEDD5'], ink: ['#0B1B3F', '#E6E9F0'], indigo: ['#4F46E5', '#E5E7FD'], slate: ['#475569', '#E8ECF1'], red: ['#E11D48', '#FFE4E8'], sky: ['#0284C7', '#DDF1FB']
  };
  function col(n) {
    const d = document.documentElement.dataset.theme === 'dark';
    const c = d && n === 'ink' ? ['#C3CEE6'] : C[n];   // navy trên nền tối không thấy được
    return d ? [c[0], 'color-mix(in srgb,' + c[0] + ' 22%,#1C1C1E)'] : c;
  }
  function T(k, t, i, cn, extra) { const c = col(cn); return Object.assign({ k, t, i, c: c[0], bg: c[1] }, extra || {}); }
  /** Thông tin ô của 1 nhóm việc (NV: của tôi · ADMIN: cả nhóm) */
  function groupInfo(keys) {
    if (isAdmin() || !S.me) {
      let d = 0, n = 0; keys.forEach(k => { const x = teamTask(k); d += x.done; n += x.need; });
      return { ring: n ? d / n : 0, d, n, sub: n ? d + '/' + n + ' lượt' : '', ok: n && d === n };
    }
    const xs = keys.map(myTask).filter(Boolean).filter(x => x.cls !== 'off');
    if (!xs.length) return { sub: S.state && (S.state.records[S.me] || {}).nghi ? 'Nghỉ' : '' };
    const d = xs.filter(x => x.cls === 'done').length, late = xs.filter(x => x.cls === 'late').length;
    const hot = xs.filter(x => x.cls === 'open' && x.left <= 30 && x.left > 0).sort((a, b) => a.left - b.left)[0];
    return {
      ring: d / xs.length, d, n: xs.length, ok: d === xs.length, badge: late || '', shake: !!hot,
      sub: d === xs.length ? 'Xong' : hot ? 'còn ' + hot.left + "'" : late ? 'Quá hạn' : d + '/' + xs.length,
      subCls: d === xs.length ? 'ok' : hot ? 'hot' : late ? 'bad' : ''
    };
  }
  /* ---------- CVQL (3.11): đơn chưa gán · gán NV · lệnh cho script Tampermonkey ---------- */
  const CVQ_ST = { cho: ['Chờ script nhận', ''], dang: ['Đang chạy', 'hot'], xong: ['Xong', 'ok'], loi: ['Lỗi', 'bad'] };
  const cvqAgo = t => { if (!t) return 'chưa kết nối'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'vừa xong' : m < 60 ? m + ' phút trước' : when(t); };
  function cvqQueueHtml(q) {
    if (!q || !q.length) return '';
    return '<div class="sx"><h2>Lệnh gần đây</h2></div><div class="ml">' + q.slice(0, 8).map(c => {
      const st = CVQ_ST[c.st] || ['', ''];
      const what = c.t === 'gan' ? 'Gán ' + c.codes.length + ' đơn → ' + c.staff + (c.sname ? ' - ' + c.sname : '') : c.t === 'ds' ? 'Quét lại đơn chưa gán' : 'Chạy ' + c.keys.map(k => ({ cong: 'Xác nhận công', tien: 'Kiểm quỹ', maycu: 'Máy cũ' })[k]).join(', ');
      const det = (c.fail || []).map(x => x.code + ': ' + x.err).concat(c.note ? [c.note] : []).join(' · ');
      return '<div class="mr ov calm" style="--tc:#475569;--tc-bg:#E8ECF1"><span class="w">' + ic(c.t === 'gan' ? 'send' : 'clip') + '</span><span class="ov-t"><b style="color:var(--a-ink)">' + esc(what) + '</b><small>' + esc(when(c.at) + (det ? ' · ' + det : '')) + '</small></span><span class="ov-v ' + st[1] + '" style="font:700 12px/1.3 \'Be Vietnam Pro\',sans-serif">' + esc(st[0]) + '</span></div>';
    }).join('') + '</div>';
  }
  function cvqlSheet() {
    const s2 = sheet({ title: 'Đơn giao chưa gán', html: '<div class="sk" style="height:160px"></div>' });
    const st = { d: null, sel: new Set(), nv: '', mo: new Set() };
    /** 4.94: phường trong địa chỉ ("… ,Phường Cẩm Lệ" → "Cẩm Lệ"), pk = khoá so sánh không dấu */
    const ph = a => { const m = [...String(a || '').normalize('NFC').matchAll(/(?:Phường|Xã|Đặc khu)\s+([^,(]+)/gi)].pop(); return m ? m[1].trim() : ''; };
    const pk = a => ph(a).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const gn = o => (o.ng ? o.ng.split('/').reverse().map(x => x.padStart(2, '0')).join('') : '0') + (o.gio || '99').padStart(5, '0');
    /** Trạng thái đơn lấy ở cột Thời gian giao của trang Điều phối: ngắn thì giữ nguyên, dài thì rút gọn. mv = khách tự mang về (không phải đi giao) */
    const mv = o => /tự mang/i.test(o.tt || '');
    const tt = o => mv(o) ? 'KH mang về' : /^đã giao xong$/i.test(o.tt || '') || (!o.tt && o.x) ? 'Đã xong' : !o.tt ? 'Chưa giao' : o.tt.length <= 14 ? o.tt :
      o.tt.replace(/khách hàng|\bkhách(?= )/gi, 'KH').replace(/nhân viên/gi, 'NV').replace(/điều phối/gi, 'ĐP').replace(/siêu thị/gi, 'ST').replace(/sản phẩm/gi, 'SP').replace(/không liên lạc được/gi, 'không gọi được').replace(/thời gian/gi, 'giờ').replace(/^./, c => c.toUpperCase());
    /** Đơn của từng bạn: bạn đang ca trước, rồi bạn ngoài ca đang có đơn; người ngoài siêu thị gom 1 dòng cuối. Bạn đã có đơn cùng phường với đơn đang chọn thì lên đầu */
    const nguoi = (D, V, list) => {
      const L = {}, them = (c, o) => L[c] = Object.assign(L[c] || { c, ds: [], o: 9e3 + Object.keys(L).length }, o);
      ((D && D.staff) || []).forEach((x, i) => them(x.code, { n: x.name || x.code, i: x.info || '', o: i, ca: 1 }));
      const chon = new Set(list.filter(o => st.sel.has(o.code)).map(o => pk(o.addr)).filter(Boolean)), la = [];
      ((V && V.list) || []).forEach(o => { const t = (V.ten || {})[o.nv]; if (!L[o.nv] && !t) return la.push(o); if (!L[o.nv]) them(o.nv, { n: t }); L[o.nv].ds.push(o); });
      const R = Object.values(L); R.forEach(x => { x.cho = x.ds.filter(o => !o.x); x.mv = x.ds.filter(o => o.x && mv(o)).length; x.xong = x.ds.length - x.cho.length - x.mv; x.cung = x.cho.filter(o => chon.has(pk(o.addr))).length; });
      if (la.length) R.push({ c: '', n: 'Người ngoài siêu thị', ds: la, cho: la.filter(o => !o.x), mv: la.filter(o => o.x && mv(o)).length, xong: la.filter(o => o.x && !mv(o)).length, cung: 0, o: 1e6 });
      return R.sort((a, b) => (b.cung > 0) - (a.cung > 0) || b.cung - a.cung || a.o - b.o);
    };
    const nvHtml = (D, V, list) => {
      const R = nguoi(D, V, list); if (!R.length) return '';
      const theo = c => { const g = {}; c.forEach(o => { const p = ph(o.addr) || 'Chưa rõ phường'; g[p] = (g[p] || 0) + 1; }); return Object.keys(g).sort((a, b) => g[b] - g[a]).map(p => p + ' ' + g[p]).join(' · '); };
      return '<div class="ml">' + R.map(x => {
        const mo = st.mo.has(x.c) && x.ds.length, on = x.c && st.nv === x.c, phu = [x.ca || !x.c ? '' : 'Ngoài ca', theo(x.cho), x.xong ? x.xong + ' đã xong' : '', x.mv ? x.mv + ' KH mang về' : ''].filter(Boolean).join(' · ') || (V ? x.i : 'Chưa có số đơn');
        const ten = '<b>' + esc(x.n) + (x.c ? '<i>' + esc(x.c) + '</i>' : '') + '</b>' + (x.cung ? '<em>Cùng phường</em>' : '') + '<small>' + esc(phu) + '</small>';
        return '<div class="cq-r' + (on ? ' on' : '') + '">' + (x.c && list.length ? '<button type="button" class="cq-p" data-cq="nv" data-c="' + esc(x.c) + '" aria-pressed="' + !!on + '"><span class="cq-ck">' + ic('check') + '</span><span>' + ten + '</span></button>' : '<div class="cq-p"><span>' + ten + '</span></div>') +
          (V ? '<button type="button" class="cq-n' + (x.cho.length ? '' : ' k0') + (mo ? ' mo' : '') + '" data-cq="xem" data-c="' + esc(x.c) + '" aria-expanded="' + !!mo + '" aria-label="' + esc('Xem ' + x.cho.length + ' đơn của ' + x.n) + '"' + (x.ds.length ? '' : ' disabled') + '><b>' + x.cho.length + '</b> đơn' + (x.ds.length ? ic('chev') : '') + '</button>' : '') + '</div>' +
          (mo ? '<div class="cq-ct">' + x.ds.slice().sort((a, b) => a.x - b.x || gn(a).localeCompare(gn(b))).map(o => '<div class="cq-d' + (o.x ? ' x' : '') + '"><b>' + esc((o.gio || '--:--') + (o.ng ? ' ' + o.ng : '') + ' · ' + o.code) + '<em' + (mv(o) ? ' class="mv"' : o.x ? ' class="ok"' : '') + '>' + esc(tt(o)) + '</em></b>' + (o.addr || !o.x ? '<span>' + esc(o.addr || 'Chưa xem được địa chỉ') + '</span>' : '') + (o.kx ? '<span>Kho ' + esc(o.kx) + '</span>' : '') + (!x.c ? '<span>NV ' + esc(o.nv + (o.nn ? ' - ' + o.nn : '')) + '</span>' : '') + '</div>').join('') + '</div>' : '');
      }).join('') + '</div>';
    };
    const draw = () => {
      const d = st.d, V = d.nv, soLuc = V ? 'Số đơn lúc ' + when(V.at) : 'Chưa có số đơn, bấm Quét lại', D = d.don, list = D ? D.list : [];
      const old = D && Date.now() - D.at > 3 * 3600e3;
      let h = '<p class="a3-mu" style="margin:0 4px 12px">Script: <b>' + esc(cvqAgo(d.seen)) + '</b>' + (D ? ' · danh sách lúc ' + esc(when(D.at)) : '') + (old ? ' (đã cũ, bấm Quét lại)' : '') + '</p>';
      if (!list.length) h += '<div class="a3-empty">' + ic('check') + (D ? 'Không có đơn nào chưa gán.' : 'Chưa nhận danh sách từ script. Mở trang Điều phối trên máy tính có cài script.') + '</div>';
      else {
        h += '<div class="sx"><h2>' + list.length + ' đơn</h2><button type="button" class="a3-lk" data-cq="all">' + (st.sel.size === list.length ? 'Bỏ chọn' : 'Chọn hết') + '</button></div><div class="ml">' +
          list.map(o => '<button type="button" class="mr ov cq-o' + (st.sel.has(o.code) ? ' on' : '') + '" data-cq="o" data-c="' + esc(o.code) + '"><span class="cq-ck">' + ic('check') + '</span><span class="ov-t"><b>' + esc((o.gio || '--:--') + ' · ' + o.code) + '</b>' + (o.nvb ? '<small class="cq-nv">NVBH: ' + esc(o.nvb) + '</small>' : '') + '<small class="cq-ad">' + esc((o.kx ? 'Kho ' + o.kx : '') + (o.kx && o.addr ? ' · ' : '') + (o.addr || '')) + '</small>' + (o.ld ? '<small class="cq-ad">' + esc(o.ld) + '</small>' : '') + '</span></button>').join('') + '</div>';
        h += '<div class="sx"><h2>Giao cho</h2><span>' + esc(soLuc) + '</span></div>' + nvHtml(D, V, list) +
          '<input class="a3-in" id="cqNv" inputmode="numeric" style="margin-top:10px" placeholder="Hoặc nhập mã NV khác" value="' + esc((D.staff || []).some(x => x.code === st.nv) ? '' : st.nv) + '">' +
          '<button class="a3-btn" data-cq="gan" style="margin-top:12px"' + (st.sel.size ? '' : ' disabled') + '>' + ic('send') + 'Gán ' + (st.sel.size || '') + ' đơn</button>';
      }
      if (!list.length && V) h += '<div class="sx"><h2>Đơn từng bạn</h2><span>' + esc(soLuc) + '</span></div>' + nvHtml(D, V, list);
      h += '<button class="a3-btn sec" data-cq="ds" style="margin-top:10px">' + ic('rise') + 'Quét lại đơn chưa gán</button>' + cvqQueueHtml(d.q);
      s2.body.innerHTML = h;
    };
    const load = () => J('/api/cvql').then(d => { st.d = d; const have = new Set((d.don ? d.don.list : []).map(o => o.code)); [...st.sel].forEach(c => { if (!have.has(c)) st.sel.delete(c); }); if ((document.activeElement || {}).id !== 'cqNv') draw(); }).catch(e => { s2.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
    s2.body.addEventListener('input', e => { if (e.target.id === 'cqNv') { st.nv = e.target.value.replace(/\D/g, ''); s2.body.querySelectorAll('.cq-r.on').forEach(b => b.classList.remove('on')); } });
    s2.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-cq]'); if (!b) return;
      const a = b.dataset.cq;
      if (a === 'o') { st.sel.has(b.dataset.c) ? st.sel.delete(b.dataset.c) : st.sel.add(b.dataset.c); return draw(); }
      if (a === 'all') { const l = st.d.don.list; if (st.sel.size === l.length) st.sel.clear(); else l.forEach(o => st.sel.add(o.code)); return draw(); }
      if (a === 'nv') { st.nv = b.dataset.c; return draw(); }
      if (a === 'xem') { const c = b.dataset.c; st.mo.has(c) ? st.mo.delete(c) : st.mo.add(c); return draw(); }
      if (a === 'gan') {
        if (!st.nv) return toast('Chọn NV giao hoặc nhập mã NV', 'err');
        try { const r = await J('/api/cvql/gan', { codes: [...st.sel], staff: st.nv }); st.d.q = r.q; st.sel.clear(); toast('Đã gửi lệnh gán, script sẽ gán trong khoảng 30 giây'); draw(); } catch (er) { toast(er.message, 'err'); }
        return;
      }
      if (a === 'ds') { try { const r = await J('/api/cvql/run', { ds: 1 }); st.d.q = r.q; toast('Đã gửi lệnh quét lại'); draw(); } catch (er) { toast(er.message, 'err'); } }
    });
    load();
    const tm = setInterval(() => { if (!document.body.contains(s2.body)) return clearInterval(tm); if (!document.hidden) load(); }, 15000);
  }
  /** Kiểm quỹ (3.13.1): bấm tin "11 NV giữ … tr" → bảng chi tiết, ai đã xem tin */
  /** 4.59: dựng ảnh PNG nền sáng từ HTML rồi chép vào bộ nhớ tạm (không chép được thì mở ảnh để nhấn giữ) */
  let h2cP = null;
  const h2cLoad = () => h2cP = h2cP || new Promise((ok, no) => { if (window.html2canvas) return ok(); const e = document.createElement('script'); e.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; e.onload = ok; e.onerror = () => { h2cP = null; e.remove(); no(new Error('Không tải được bộ dựng ảnh, kiểm tra mạng')); }; document.head.appendChild(e); });
  /** html2canvas không hiểu màu dạng color(srgb …) (từ color-mix trong CSS), gặp là hỏng cả hình → đổi về rgba */
  function mauCu(d, goc) {
    // html2canvas chép sẵn màu của giao diện đang xem vào icon, máy để nền tối thì icon trắng trên nền trắng → tính lại theo nền sáng
    const V = [].slice.call(goc.querySelectorAll('svg, svg *')), M = ['color', 'fill', 'stroke']; V.forEach(x => M.forEach(p => x.style.removeProperty(p))); V.map(x => { const c = d.defaultView.getComputedStyle(x); return M.map(p => c.getPropertyValue(p)); }).forEach((c, i) => M.forEach((p, j) => V[i].style.setProperty(p, c[j])));
    const P = ['color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'box-shadow', 'outline-color', 'text-decoration-color', '-webkit-text-stroke-color', 'fill', 'stroke'];
    [goc].concat([].slice.call(goc.querySelectorAll('*'))).forEach(x => { const c = d.defaultView.getComputedStyle(x); P.forEach(p => { const v = c.getPropertyValue(p); if (v && v.indexOf('color(') >= 0) x.style.setProperty(p, v.replace(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)/g, (m, r, g, b, a) => 'rgba(' + [r, g, b].map(y => Math.round(Math.min(1, Math.max(0, y)) * 255)).join(',') + ',' + (a == null ? 1 : a) + ')'), 'important'); }); });
  }
  async function anhPng(html, o) {
    await h2cLoad(); const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0'; host.innerHTML = html; document.body.appendChild(host);
    try {
      try { await Promise.all(['600 14px "Be Vietnam Pro"', '700 14px "Be Vietnam Pro"', '800 16px "Be Vietnam Pro"', '800 20px "Big Shoulders"'].map(x => document.fonts.load(x, 'Đạt 0123'))); } catch (e) {}
      const el = host.firstElementChild, cv = await window.html2canvas(el, { scale: Math.min(2.5, Math.sqrt(15e6 / (el.offsetWidth * el.offsetHeight || 1))), backgroundColor: '#F2F4F8', logging: false, windowWidth: (o || {}).rong || 820, ignoreElements: n => n.parentNode === document.body && n !== host && !/^(STYLE|LINK)$/.test(n.tagName), onclone: (d, e) => { d.documentElement.setAttribute('data-theme', 'light'); mauCu(d, e); } });
      const b = await new Promise(ok => cv.toBlob(ok, 'image/png')); if (!b) throw new Error('Không dựng được ảnh'); return b;
    } finally { host.remove(); }
  }
  async function anhCopy(btn, html, o) {
    if (btn.disabled) return; btn.disabled = true; const p = anhPng(html, o); p.catch(() => {});
    try { if (!navigator.clipboard || typeof ClipboardItem === 'undefined') throw 0; await navigator.clipboard.write([new ClipboardItem({ 'image/png': p })]); toast('Đã copy hình, mở LINE rồi Dán'); }   // đưa promise vào để iPhone giữ được thao tác bấm
    catch (e) {
      try { const u = URL.createObjectURL(await p); sheet({ title: 'Nhấn giữ hình để sao chép', html: '<img src="' + u + '" alt="Hình vừa dựng" style="width:100%;border-radius:14px;display:block;-webkit-touch-callout:default">' }); }
      catch (er) { toast(er.message || 'Không dựng được hình', 'err'); }
    }
    btn.disabled = false;
  }
  function quySheet() {
    const s2 = sheet({ title: 'Kiểm quỹ', html: '<div class="sk" style="height:160px"></div>' });
    const vnd = v => Math.round(+v || 0).toLocaleString('vi-VN') + 'đ', BS = '\'Big Shoulders\',\'Be Vietnam Pro\',sans-serif';
    let T = null;
    const xep = t => t.holders.slice().sort((a, b) => (+b.amt || 0) - (+a.amt || 0)), tong = L => L.reduce((a, h) => a + (+h.amt || 0), 0);
    const caT = h => { const c = h.ca || {}; return c.in === 1 ? 'Trong ca' : c.in === 0 ? 'Ngoài ca' : 'Chưa có lịch'; };
    const nhom = hs => { const f = v => hs.filter(h => (h.ca || {}).in === v), a = f(1), b = f(0), k = hs.length - a.length - b.length; return { a, b, k }; };
    /** Hình gửi LINE: màu cố định nền sáng, không theo giao diện tối */
    const hinh = t => {
      const hs = xep(t), g = nhom(hs), o = (n, L, bg, c) => '<div style="flex:1;background:' + bg + ';color:' + c + ';border-radius:12px;padding:9px 12px"><div style="font-size:13px;font-weight:700;line-height:1.4">' + n + ' · ' + L.length + ' NV</div><div style="font:800 21px/1.25 ' + BS + '">' + vnd(tong(L)) + '</div></div>';
      return '<div style="width:460px;box-sizing:border-box;padding:14px;background:#F2F4F8;color:#0B1B3F;font-family:\'Be Vietnam Pro\',sans-serif">' +
        '<div style="background:#0B1B3F;color:#fff;border-radius:16px;padding:14px 16px"><div style="font-size:14px;font-weight:700;color:#F2C94C;line-height:1.4">Tiền nhân viên đang giữ · ' + hs.length + ' NV</div><div style="font:800 36px/1.25 ' + BS + '">' + vnd(+t.total || tong(hs)) + '</div><div style="font-size:13px;font-weight:600;line-height:1.4;color:#CBD5E1">Kiểm quỹ ' + esc(when(t.at)) + (t.gio ? ' · Ca làm tính lúc ' + esc(t.gio) : '') + '</div></div>' +
        '<div style="display:flex;gap:10px;margin:10px 0">' + o('Trong ca', g.a, '#DCFCE7', '#166534') + o('Ngoài ca', g.b, '#FFE4E8', '#9F1239') + '</div>' +
        '<div style="background:#fff;border-radius:16px;padding:2px 16px">' + hs.map((h, i) => { const v = (h.ca || {}).in, c = v === 1 ? ['#DCFCE7', '#166534'] : v === 0 ? ['#FFE4E8', '#9F1239'] : ['#E8ECF1', '#475569'];
          return '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;' + (i ? 'border-top:1px solid #E5E9F0' : '') + '"><div style="flex:1;min-width:0"><div style="font-size:16px;font-weight:700;line-height:1.4">' + esc(h.name || h.app || h.code) + '</div><div style="font-size:13px;font-weight:600;line-height:1.4;color:#64748B">' + esc(h.code || '') + '</div></div>' +
            '<div style="text-align:right"><div style="font:800 20px/1.3 ' + BS + '">' + vnd(h.amt) + '</div><div style="display:inline-block;background:' + c[0] + ';color:' + c[1] + ';border-radius:8px;padding:2px 9px 3px;font-size:12.5px;font-weight:700;line-height:1.4;white-space:nowrap">' + caT(h) + (h.ca && h.ca.t ? ' · ' + esc(h.ca.t) : '') + '</div></div></div>'; }).join('') + '</div></div>';
    };
    const draw = t => {
      if (!t || !t.holders.length) { s2.body.innerHTML = '<div class="a3-empty">' + ic('check') + 'Chưa có kết quả kiểm quỹ.</div>'; return; }
      T = t; h2cLoad().catch(() => {});
      const hs = xep(t), g = nhom(hs), sn = hs.filter(h => h.seen).length, nk = hs.filter(h => !h.app).length, pil = 'font:700 12px/1.3 \'Be Vietnam Pro\',sans-serif;letter-spacing:0;padding:3px 9px;white-space:nowrap';
      s2.body.innerHTML = '<div class="a3c" style="text-align:center"><div class="a3-mu" style="font-size:13px">Lúc ' + esc(when(t.at)) + ' · ' + hs.length + ' NV đang giữ</div>' +
        '<div style="font:800 34px/1.15 ' + BS + ';margin:4px 0">' + vnd(+t.total || tong(hs)) + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:6px 0 8px"><span class="ov-v ok" style="' + pil + '">Trong ca ' + g.a.length + ' · ' + vnd(tong(g.a)) + '</span><span class="ov-v bad" style="' + pil + '">Ngoài ca ' + g.b.length + ' · ' + vnd(tong(g.b)) + '</span>' + (g.k ? '<span class="ov-v" style="' + pil + '">Chưa có lịch ' + g.k + '</span>' : '') + '</div>' +
        '<div class="a3-mu" style="font-size:13px">Đã xem tin: <b>' + sn + '/' + (hs.length - nk) + '</b>' + (nk ? ' · ' + nk + ' chưa có tài khoản app' : '') + '</div></div>' +
        '<button class="a3-btn" data-q="copy" style="margin-top:12px">' + ic('copy') + 'Copy hình gửi LINE</button>' +
        '<div class="ml" style="margin-top:12px">' + hs.map(h => { const v = (h.ca || {}).in;
          return '<div class="mr ov calm" style="--tc:#475569;--tc-bg:#E8ECF1"><span class="ov-t"><b style="color:var(--a-ink)">' + esc(h.name || h.app || h.code) + '</b><small>' + esc((h.code || '') + (h.app ? (h.seen ? ' · Đã xem ' + when(h.seen) : ' · Chưa xem') : ' · chưa có tài khoản app')) + '</small></span>' +
          '<span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none"><b style="font:800 16px/1.1 ' + BS + '">' + vnd(h.amt) + '</b>' +
          '<small class="ov-v' + (v === 1 ? ' ok' : v === 0 ? ' bad' : '') + '" style="' + pil + '">' + caT(h) + (h.ca && h.ca.t ? ' · ' + esc(h.ca.t) : '') + '</small></span></div>'; }).join('') + '</div>' +
        '<button class="a3-btn sec" data-q="run" style="margin-top:12px">' + ic('rise') + 'Kiểm quỹ lại</button>';
    };
    s2.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      if (b.dataset.q === 'copy') return anhCopy(b, hinh(T));
      try { await J('/api/cvql/run', { keys: ['tien'] }); toast('Đã gửi lệnh, script chạy trong khoảng 30 giây'); } catch (er) { toast(er.message, 'err'); }
    });
    J('/api/cvql/quy').then(r => draw(r.tien)).catch(e => { s2.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
  }
  /** 4.31.1: trang lưu trên máy có thể là bản cũ chưa có file của màn mới → tự nạp rồi mở (VPP5, SNV, POP5, CNO, BGO dùng chung kiểu + ô ảnh, ô tiền của QST) */
  const MOD = { KK: '/kk.js', TGI: '/thaygia.js', LVS: '/live.js', QST: '/quyst.js', VPP5: '/vpp.js', SNV: '/nhacviec.js', CNO: '/congno.js', JCB: '/jobcard.js', NMO: '/nhamoi.js', QT5: '/quytrinh.js', PMH5: '/pmh.js', LNB: '/line.js', POP5: '/popup.js', BGO: '/baogia.js', PBH: '/baohanh.js', CCA: '/chotca.js', CKT: '/camket.js', XCA: '/xepca.js', KHT: '/kehoach.js', VTB: '/vtb.js', DNM: '/danam.js', TIM5: '/tim.js', NTH: '/theodoi.js', NSU: '/nhansu.js', PHEP5: '/phep.js' }, modP = {};
  const modOk = k => !!window[k] && (k !== 'QST' || !!QST.anhBox) && (k !== 'BGO' || !!BGO.css);   // quyst.js bản cũ chưa cho dùng chung ô ảnh → nạp lại
  const modLoad = k => modOk(k) ? Promise.resolve() : modP[k] = modP[k] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = MOD[k] + '?t=' + Date.now(); const loi = () => { delete modP[k]; s.remove(); no(new Error('Mạng yếu, chưa tải được. Thử lại nhé.')); }; s.onload = () => modOk(k) ? ok() : loi(); s.onerror = loi; document.head.appendChild(s); });
  function modOpen(k, id) {
    const q = k === 'VPP5' || k === 'SNV' || k === 'POP5' || k === 'CNO' || k === 'JCB' || k === 'NMO' || k === 'QT5' || k === 'PMH5' || k === 'BGO' || k === 'PBH' || k === 'CCA' || k === 'CKT' || k === 'XCA' || k === 'VTB' || k === 'KHT' || k === 'PHEP5', g = k === 'PBH';   // PBH dùng thêm kiểu của BGO
    if (modOk(k) && (!q || modOk('QST')) && (!g || modOk('BGO'))) return window[k].open(id);
    (q ? modLoad('QST') : Promise.resolve()).then(() => g ? modLoad('BGO') : 0).then(() => modLoad(k)).then(() => window[k].open(id)).catch(e => toast(e.message, 'err'));
  }
  /** '/#qst=ABC' → 'ABC' */
  const hashId = u => (/#(?:qst|vpp|snv|cn|jobcard|nhamoi|qt|bg|pbh|chotca|camket|vtb|kehoach|trienkhai|share|tr)=([\w-]+)/.exec(u) || [])[1] || '';
  /** Mở màn theo link của thông báo (/#quy, /#cvql…); trả true nếu mở được */
  /** Mở thẻ Share (bấm từ tin Bài gấp): đợi dữ liệu mới có bài vừa thêm */
  async function goShare(k) { try { if (window.loadState) await window.loadState(true); } catch (e) {} for (let i = 0; i < 20 && !(hasS() && S.state); i++) await new Promise(r => setTimeout(r, 300)); openTask(k); }
  function openHash(u) {
    u = String(u || '');
    if (window.B4 && B4.open(u)) return true;
    if (window.CHAT && CHAT.open(u)) return true;
    const M = [[/#calv/, () => caSheet(lvl() >= 2)], [/#quy/, quySheet], [/#cvqlcf/, cvqlCfgSheet], [/#cvql/, cvqlSheet], [/#gopy/, gopy], [/#pwreq/, pwqSheet], [/#vp/, vpSheet], [/#bh/, pgSales], [/#kk/, () => modOpen('KK')], [/#thaygia/, () => modOpen('TGI')], [/#live/, () => modOpen('LVS')], [/#qst/, () => modOpen('QST', hashId(u))], [/#vpp/, () => modOpen('VPP5', hashId(u))], [/#snv/, () => modOpen('SNV', hashId(u))], [/#vtb/, () => modOpen('VTB', hashId(u))], [/#cn\b/, () => modOpen('CNO', hashId(u))], [/#jobcard/, () => modOpen('JCB', hashId(u))], [/#nhamoi/, () => modOpen('NMO', hashId(u))], [/#qt\b/, () => modOpen('QT5', hashId(u))], [/#pmh/, () => modOpen('PMH5')], [/#bg\b/, () => modOpen('BGO', hashId(u))], [/#pbh\b/, () => modOpen('PBH', hashId(u))], [/#chotca/, () => modOpen('CCA', hashId(u))], [/#camket/, () => modOpen('CKT', hashId(u))], [/#tr=/, () => hashId(u) === 'rsd' ? rsdSheet() : hashId(u) === 'mk' && lvl() < 2 ? trOpen('mk', 'nv') : trSheet()], [/#trienkhai/, () => modOpen('DNM', hashId(u))], [/#pcm/, () => modOpen('CCA')], [/#xepca/, () => modOpen('XCA')], [/#phep/, () => modOpen('PHEP5')], [/#popup/, () => modOpen('POP5')], [/#share=(sang|chieu)/, () => goShare(hashId(u))], [/#baishare/, () => { if (lvl() >= 1) shareSheet(); }], [/#kehoach/, () => modOpen('KHT', hashId(u))], [/#lichcf/, lichCfgSheet], [/#lich/, lichSheet], [/#line/, () => modOpen('LNB', /#line=hoc/.test(u) ? 'hoc' : '')]];
    for (const [re, f] of M) if (re.test(u)) { if (re.source === '#quy' || re.source === '#cvql' || re.source === '#cvqlcf' || re.source === '#lichcf' || re.source === '#line' || re.source === '#xepca' || re.source === '#vtb' || re.source === '#kehoach' || re.source === '#trienkhai') { if (lvl() < 2) return false; } f(); return true; }
    return false;
  }
  const cvqHm = p => String(Math.floor(p / 60)).padStart(2, '0') + ':' + String(p % 60).padStart(2, '0');
  function cvqlCfgSheet() {
    const s2 = sheet({ title: 'CVQL · Máy chạy', html: '<div class="sk" style="height:160px"></div>' });
    let d = null;
    const draw = () => {
      const ma = d.may || [], tt = m => !m.song ? 'Đang tắt, báo lần cuối ' + cvqAgo(Date.now() - m.cach) : m.dn ? 'Cần đăng nhập MWG' : m.lam ? 'Đang chạy' + (m.t ? ', ' + m.t : '') : m.mo ? 'Đang chờ' : 'Không cho chạy';
      s2.body.innerHTML = '<div class="a3c" style="margin-bottom:12px"><b>Tiện ích Chrome</b><p class="a3-mu" style="margin:4px 0 10px">Chạy ngầm khi Chrome mở, không cần mở tab. Mỗi lúc chỉ 1 máy làm. Chọn máy của ai để tự giao máy khi người đó hết ca theo Lịch làm việc.</p>' +
        ma.map(m => '<div style="padding:10px 0;border-top:1px solid var(--line,#e5e9f1)"><div style="display:flex;gap:10px;align-items:center"><span style="flex:1;min-width:0"><b>' + esc(m.ten) + '</b><small style="display:block;margin-top:2px;' + (m.dn && m.song ? 'color:#dc2626' : 'opacity:.75') + '">' + esc((m.chinh ? 'Máy chính. ' : '') + tt(m)) + '</small></span>' + (m.chinh ? '' : m.song ? '<button class="a3-btn sec sm" data-cc="chinh" data-id="' + esc(m.id) + '" style="flex:none">Đặt làm chính</button>' : '<button class="a3-btn sec sm" data-cc="xoam" data-id="' + esc(m.id) + '" style="flex:none">Bỏ</button>') + '</div>' + (d.giao && d.giao.den === m.id ? '<div style="display:flex;align-items:center;gap:10px;margin-top:8px"><span class="a3-mu" style="flex:1">' + (m.lam ? 'Đang giao tay' : 'Đang đợi đăng nhập trên máy này') + (d.giao.het < 1440 ? ', tới ' + cvqHm(d.giao.het) : ', tới hết ngày') + '</span><button class="a3-btn sec sm" data-cc="giao" data-id="" style="flex:none">Về theo lịch ca</button></div>' : !m.lam && m.song && m.mo && ma.some(x => x.lam) ? '<button class="a3-btn sec sm" data-cc="giao" data-id="' + esc(m.id) + '" style="width:100%;margin-top:8px">Giao máy chạy cho ' + esc((m.nguoi || m.ten).trim().split(/\s+/).slice(m.nguoi ? -1 : 0).join(' ')) + '</button>' : '') + '<label style="display:flex;align-items:center;gap:10px;margin-top:8px"><span class="a3-mu" style="flex:none">Máy của</span><select class="a3-in cq-ng" data-id="' + esc(m.id) + '" style="flex:1;min-width:0;margin:0"><option value="">Chưa chọn</option>' + (d.mql || []).map(q => '<option value="' + esc(q.ma) + '"' + (q.ma === m.ma ? ' selected' : '') + '>' + esc(q.ten + (q.ma === m.ma && m.ca ? ', ' + m.ca : '')) + '</option>').join('') + '</select></label></div>').join('') +
        '<button class="a3-btn sm" data-cc="tai" style="width:100%;margin-top:10px">Tải tiện ích ' + esc(d.vo || '') + '</button><button class="a3-btn sec sm" data-cc="lktai" style="width:100%;margin-top:8px">Chép link tải cho máy tính</button>' +
        '<ol style="margin:12px 0 0;padding-left:20px;line-height:1.55"><li>Mở link tải trên máy tính, giải nén vào chỗ cố định, đừng xoá thư mục đó.</li><li>Mở <b>chrome://extensions</b>, bật <b>Chế độ dành cho nhà phát triển</b>, bấm <b>Tải tiện ích đã giải nén</b>, chọn thư mục <b>58250-AI</b>.</li><li>Bấm biểu tượng 58250, làm theo bước còn lại, rồi đặt tên máy.</li></ol><p class="a3-mu" style="margin:10px 0 0;font-size:13px">File tải có mã riêng của siêu thị, không gửi cho người ngoài.</p></div>' +
        '<div class="a3c"><b>Script Tampermonkey (cách cũ)</b><p class="a3-mu" style="margin:4px 0 10px">Script lần cuối báo về: <b>' + esc(cvqAgo(d.seen)) + '</b></p>' +
        (d.ver ? '<p style="margin:0 0 10px;line-height:1.45">Trên máy tính, mở link này bằng Chrome rồi bấm <b>Cập nhật</b> (hoặc Cài lại). Chỉ làm 1 lần, sau này script tự lên bản mới.</p>' +
        '<input class="a3-in" readonly value="' + esc(d.cai) + '" id="cqCai"><button class="a3-btn sm" data-cc="cai" style="width:100%;margin:10px 0 14px">' + ic('clip') + 'Chép link cài script ' + esc(d.ver) + '</button>' : '') +
        '<p class="a3-mu" style="margin:0 0 8px">Máy mới cài lần đầu: mở bảng script (trang Điều phối) › <b>Cài đặt</b> › <b>Thông báo</b>, dán link dưới đây vào ô <b>Link app 58250</b> rồi bấm <b>Lưu</b>.</p>' +
        '<input class="a3-in" readonly value="' + esc(d.link) + '" id="cqLink">' +
        '<div class="a3-row" style="gap:8px;margin-top:10px"><button class="a3-btn sm" data-cc="copy" style="flex:1">' + ic('clip') + 'Chép link</button><button class="a3-btn sec sm" data-cc="renew" style="flex:1">' + ic('key') + 'Đổi mã mới</button></div>' +
        '<p class="a3-mu" style="margin:10px 0 0;font-size:13px">Đổi mã mới thì link cũ hết dùng được, phải tải lại tiện ích, cài lại script bằng link cài mới và dán lại link app.</p></div>' +
        '<div class="a3c" style="margin-top:12px"><label style="display:flex;align-items:center;gap:12px"><span style="flex:1"><b>Nhắc nhân viên chấm công</b><small class="a3-mu" style="display:block;margin-top:4px">Quá 30 phút sau giờ vào ca mà chưa chấm thì nhắc bạn đó, tối đa 2 lần. Tắt thì chỉ báo quản lý.</small></span><input type="checkbox" class="a3-sw" id="cqCham"' + (d.cham ? ' checked' : '') + '></label>' +
        '<p class="a3-mu" style="margin:10px 0 0;font-size:13px">Đọc bảng chấm công lần cuối: ' + esc(d.chamAt ? cvqAgo(d.chamAt) : 'chưa có') + '</p></div>' +
        '<div class="a3c" style="margin-top:12px"><b>Chạy từ xa</b><p class="a3-mu" style="margin:4px 0 10px">Script chạy ngay trên máy tính (cần mở trang Điều phối), xong báo kết quả về đây.</p>' +
        '<div class="a3-chips"><button class="a3-chip" data-cc="run" data-k="cong">Xác nhận công</button><button class="a3-chip" data-cc="run" data-k="tien">Kiểm quỹ</button><button class="a3-chip" data-cc="run" data-k="maycu">Máy cũ</button><button class="a3-chip" data-cc="run" data-k="all">Cả 3 việc</button></div></div>' +
        cvqQueueHtml(d.q);
    };
    s2.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-cc]'); if (!b) return;
      if (b.dataset.cc === 'copy') { try { await navigator.clipboard.writeText(d.link); toast('Đã chép link'); } catch (er) { const i = s2.body.querySelector('#cqLink'); i.select(); toast('Chạm giữ ô link để chép'); } return; }
      const lt = d.cai.replace(/cvql\.user\.js$/, 'tienich.zip');
      if (b.dataset.cc === 'tai') { location.href = lt; return; }
      if (b.dataset.cc === 'lktai') { try { await navigator.clipboard.writeText(lt); toast('Đã chép link tải'); } catch (er) { prompt('Chép link này', lt); } return; }
      if (b.dataset.cc === 'chinh' || b.dataset.cc === 'xoam') { try { d.may = (await J('/api/cvql/mayset', b.dataset.cc === 'chinh' ? { chinh: b.dataset.id } : { xoa: b.dataset.id })).may; draw(); toast(b.dataset.cc === 'chinh' ? 'Đã đặt, đổi máy trong khoảng 1 phút' : 'Đã bỏ máy'); } catch (er) { toast(er.message, 'err'); } return; }
      if (b.dataset.cc === 'giao') { try { await J('/api/cvql/mayset', { giao: b.dataset.id }); d = await J('/api/cvql'); draw(); toast(b.dataset.id ? 'Đã giao, máy kia đăng nhập xong là nhận việc' : 'Đã về theo lịch ca'); } catch (er) { toast(er.message, 'err'); } return; }
      if (b.dataset.cc === 'cai') { try { await navigator.clipboard.writeText(d.cai); toast('Đã chép link cài'); } catch (er) { s2.body.querySelector('#cqCai').select(); toast('Chạm giữ ô link để chép'); } return; }
      if (b.dataset.cc === 'renew') { if (!(await window.ask({ icon: '🔑', t: 'Đổi mã CVQL?', d: 'Link cũ hết dùng được. Anh phải cài lại script bằng link cài mới và dán link app mới vào script trên máy tính.', ok: 'Đổi mã' }))) return; try { Object.assign(d, await J('/api/cvql/key', {})); draw(); toast('Đã đổi mã'); } catch (er) { toast(er.message, 'err'); } return; }
      if (b.dataset.cc === 'run') { const k = b.dataset.k; try { d.q = (await J('/api/cvql/run', { keys: k === 'all' ? ['cong', 'tien', 'maycu'] : [k] })).q; toast('Đã gửi lệnh, script chạy trong khoảng 30 giây'); draw(); } catch (er) { toast(er.message, 'err'); } }
    });
    s2.body.addEventListener('change', async e => { const cg = e.target.closest('.cq-ng'); if (cg) { try { d.may = (await J('/api/cvql/mayset', { may: cg.dataset.id, ng: cg.value })).may; draw(); toast(cg.value ? 'Đã đặt, hết ca là tự giao máy' : 'Đã bỏ chọn'); } catch (er) { toast(er.message, 'err'); } return; }
      if (e.target.id !== 'cqCham') return; const o = e.target; try { d.cham = (await J('/api/cvql/chamcfg', { mo: o.checked ? 1 : 0 })).mo; toast(d.cham ? 'Đã bật nhắc nhân viên' : 'Đã tắt, chỉ báo quản lý'); } catch (er) { o.checked = !o.checked; toast(er.message, 'err'); } });
    J('/api/cvql').then(r => { d = r; draw(); }).catch(e => { s2.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
  }
  /* ---------- Tổng quan ADMIN (3.10) ---------- */
  const OV = { d: null };
  async function ovLoad() {
    if (lvl() < 2) return;
    try { const d = await J('/api/overview'); const ch = JSON.stringify(d) !== JSON.stringify(OV.d); OV.d = d; PWQ.n = d.pw || 0; VPN.n = d.kn || 0; if (ch) renderCv(); } catch (e) {}
  }
  const ovN = (a, b) => a + '/' + b;
  /** Việc đang chờ ADMIN: chỉ hiện mục có số; hết thì 1 dòng "đã xử lý hết" */
  function ovTodo() {
    const d = OV.d || {}, out = [];
    if (d.don && !window.B4) out.push(T('cvql', 'Đơn giao chưa gán NV', 'send', 'orange', { v: d.don }));
    if (d.pw) out.push(T('ov_pw', 'Yêu cầu đặt lại mật khẩu', 'key', 'amber', { v: d.pw }));
    if (d.kn) out.push(T('vp', 'Khiếu nại vi phạm chờ duyệt', 'alert', 'red', { v: d.kn }));
    if (d.hreq) out.push(T('lichcf', 'PG xin đổi giờ ca', 'clock', 'violet', { v: d.hreq }));
    if (d.gy) out.push(T('ov_gy', 'Góp ý mới', 'msg', 'indigo', { v: d.gy }));
    if (!out.length) out.push(T('ov_ok', OV.d ? 'Không có việc nào cần xử lý' : 'Đang tải…', 'check', 'green', { calm: 1 }));
    return out;
  }
  /** 4.125: báo nghỉ đột xuất không cần duyệt nên nằm ở thẻ "Để biết" (b4.js), không tính vào việc cần xử lý. Bấm Đã xem thì ẩn trên máy đó; ai báo thêm (hoặc báo lại) thì hiện lại */
  const bnL = () => { const st = S.state; return st ? st.staff.map(n => Object.assign({ n }, (st.records[n] || {}).nghi)).filter(x => x.time && !x.lich).map(x => Object.assign(x, { k: st.date + '|' + x.n + '|' + x.time })) : []; };
  const bnMoi = () => { const da = (LS.get('bnXem') || '').split('\n'); return bnL().filter(x => da.indexOf(x.k) < 0); };
  function bnSheet() {
    const L = bnL(), s = sheet({ title: 'Báo nghỉ hôm nay', html: '<div class="sk" style="height:90px"></div>' });
    loadAv().then(() => {
      s.body.innerHTML = L.length ? L.map(x => '<div class="a3c a3-row bn-r" style="align-items:flex-start;margin-bottom:10px">' + avHtml(x.n) + '<div class="f1"><b>' + esc(x.n) + '</b><div class="a3-mu">Báo lúc ' + esc(x.time) + '</div><div style="margin-top:6px;line-height:1.45;overflow-wrap:anywhere">' + esc(x.why ? 'Lý do: ' + x.why : 'Không ghi lý do') + '</div></div></div>').join('') +
        '<p class="a3-mu" style="margin:4px 4px 14px">Các bạn này đã được miễn việc hôm nay, không cần duyệt.</p><button type="button" class="a3-btn" id="bnOk">Đã xem</button>' : '<div class="a3-empty">Hôm nay không có ai báo nghỉ đột xuất.</div>';
      const b = s.body.querySelector('#bnOk'); if (b) b.onclick = () => { LS.set('bnXem', L.map(x => x.k).join('\n')); s.close(); renderCv(); };
    });
  }
  /** 4.12: số người trễ hạn của các việc (cls late) */
  function teamLate(keys) { const p = {}; keys.forEach(k => teamTask(k).list.forEach(x => { if (x.s.cls === 'late') p[x.n] = 1; })); return Object.keys(p).length; }
  /** Màu số: xong hết = xanh · có người trễ = đỏ · chưa tới hạn = xám */
  const ovCls = (d, n, late) => ({ ok: n && d === n, bad: late > 0, wt: n && d < n && !late });
  function ovWatch() {
    const d = OV.d || {}, out = [], hr = new Date().getHours();
    const ts = ['sang', 'chieu', 'tiktok'].map(k => teamTask(k));
    const tt = ts.reduce((a, x) => [a[0] + x.done, a[1] + x.need], [0, 0]), ttl = teamLate(['sang', 'chieu', 'tiktok']);
    out.push(T('tt', 'Truyền thông', 'share', 'blue', Object.assign({ sub: ['Sáng', 'Chiều', 'TT'].map((n, i) => n + ' ' + ovN(ts[i].done, ts[i].need)).join(' · '), v: ovN(tt[0], tt[1]) }, ovCls(tt[0], tt[1], ttl))));
    const vs = teamTask('vesinh');
    out.push(T('vs', 'Vệ sinh', 'vs', 'teal', Object.assign({ v: ovN(vs.done, vs.need) }, ovCls(vs.done, vs.need, teamLate(['vesinh'])))));
    const cc = (ccaD() || {}).bang || [], cx = cc.filter(b => b.gui && !b.lai).length;   // 4.52: 4 bảng Cuối ca (Leader ngày, Leader hình ảnh, Kho, Thu ngân): mấy bảng đã gửi
    out.push(T('q_cca', 'Cuối ca', 'lock', 'ink', cc.length ? Object.assign({ v: ovN(cx, cc.length), badge: ccaN() || '' }, ovCls(cx, cc.length, cc.filter(b => b.tre || b.lai && b.gui).length)) : { v: '–' }));
    const pg = d.pg;
    out.push(T('bh', 'Bán hàng PG', 'chart', 'orange', pg ? { sub: pg.chua.length ? 'Chưa có đơn: ' + pg.chua.join(', ') : pg.ca ? 'PG nào cũng đã có đơn' : 'Hôm nay chưa có PG trong ca', v: pg.don, u: 'đơn', bad: !!pg.chua.length && hr >= 15, ok: !pg.chua.length && pg.ca > 0 } : {}));
    const tr = d.tr;
    out.push(T('tr', 'Tờ rơi', 'map', 'green', tr && tr.dot ? { sub: [tr.dot.ten, tr.photo ? tr.photo + ' ảnh' : '', tr.dup ? tr.dup + ' ảnh trùng' : ''].filter(Boolean).join(' · '), v: tr.dot.n ? ovN(tr.dot.x, tr.dot.n) : tr.dot.sp, u: !tr.dot.n ? 'điểm phát' : tr.dot.tre ? 'quá hạn' : 'tuyến', ok: tr.dot.n > 0 && tr.dot.x === tr.dot.n, bad: tr.dot.tre || !!tr.dup } : { sub: 'Chưa có đợt phát' }));
    const k = window.B4 && B4.kpi && B4.kpi();
    out.push(T('db', 'Doanh số tháng', 'rise', 'indigo', k ? { v: (k.pct || 0) + '%', u: 'đạt', ok: k.pctDk >= 100, bad: k.pctDk && k.pctDk < 80 } : {}));
    const st = S.state;
    if (st) { const off = st.staff.filter(n => (st.records[n] || {}).nghi).length; out.push(T('ca', 'Lịch làm việc', 'ca', 'violet', { v: off, u: 'nghỉ hôm nay' })); }
    else out.push(T('ca', 'Lịch làm việc', 'ca', 'violet'));
    out.push(T('vp', 'Vi phạm', 'alert', 'red', d.kn ? { v: d.kn, u: 'khiếu nại chờ', bad: true } : { v: d.vpd != null ? d.vpd : '', u: 'hôm nay', bad: d.vpd > 0 }));
    out.push(T('qnv', 'Nhân viên', 'user', 'sky', PWQ.n ? { v: PWQ.n, u: 'chờ mật khẩu', bad: true } : {}));
    return out;
  }
  /** 4.30: số việc Quỹ ST đang chờ mình · đơn VPP đang gom / chờ giao */
  const qstN = () => { const x = window.B4 && B4.qst && B4.qst(); return x ? x.n : 0; };
  const vppV = () => { const x = window.B4 && B4.vpp && B4.vpp(); return !x ? {} : x.g ? { v: x.g, u: 'đang gom' } : { v: x.c, u: 'chờ giao' }; };
  /** 4.31: Sổ nhắc việc. NV: số việc tới hạn + quá hạn của mình · QL: 1 dòng tổng của cả siêu thị */
  /** 4.52: Cuối ca (Leader ngày, Leader hình ảnh, Kho, Thu ngân). QL: số ảnh cần xem · NV: tiến độ các bảng của mình hôm nay */
  const ccaD = () => window.B4 && B4.cca && B4.cca();
  const ccaN = () => { const x = ccaD(); return x ? x.xem : 0; };
  const ccaT = () => { const x = ccaD(); if (!x) return []; const L = x.bang, sum = f => L.reduce((a, b) => a + f(b), 0), lai = sum(b => b.lai), tre = L.some(b => b.tre); return [T('q_cca', 'Cuối ca', 'lock', 'ink', !L.length ? {} : { d: sum(b => b.x), n: sum(b => b.n), ok: L.every(b => b.gui && !b.lai), badge: lai || (tre ? '!' : ''), sub: lai ? 'Chụp lại' : tre ? 'Quá hạn' : '', subCls: lai || tre ? 'bad' : '' })]; };
  const ckD = () => window.B4 && B4.ck && B4.ck();   // cam kết (4.53): QL có viec, NV chỉ có khi từng phải cam kết
  const snvN = () => { const x = window.B4 && B4.snv && B4.snv(); return x ? x.me.hn + x.me.tre : 0; };
  function snvQL() {
    const x = window.B4 && B4.snv && B4.snv(), d = x && x.ca;
    return T('q_snv', 'Sổ nhắc việc', 'clock', 'violet', !d ? { sub: 'Nợ khuyến mãi, bao giá, khách hẹn' } : { sub: d.mo ? [d.mo + ' đang mở', d.hn ? d.hn + ' hôm nay' : ''].filter(Boolean).join(' · ') : 'Chưa có việc nào', v: d.tre ? d.tre + ' quá hạn' : '', bad: d.tre > 0 });
  }
  /** 4.45: Báo giá: số khách mình cần gọi lại hôm nay */
  const bgN = () => { const x = window.B4 && B4.bg && B4.bg(); return x ? x.n : 0; };
  /** 4.49: Bảo hành cho khách: số khách mình cần hỏi thăm trước khi hết 30 ngày đổi mới */
  const pbhN = () => { const x = window.B4 && B4.pbh && B4.pbh(); return x ? x.n : 0; };
  /** 4.101: Jobcard: số máy cần xử lý của cả siêu thị */
  const qtN = () => { const x = window.B4 && B4.qt && B4.qt(); return x ? x.n : 0; };
  /** 4.128: Nhà mới: quản lý = nhà chờ duyệt; NV = còn thiếu hôm nay + tới hẹn + cần sửa */
  const nmN = () => { const x = window.B4 && B4.data && (B4.data() || {}).nm; return !x ? 0 : x.ql ? x.n : x.pg ? 0 : x.thieu + x.hen.length + x.tra.length + (x.thay || []).length; };
  const jcN = () => { const x = window.B4 && B4.jc && B4.jc(); return x ? x.n : 0; };
  /** 4.41: Công nợ đơn hàng: số đơn còn nợ, đỏ khi có đơn quá 24 giờ */
  const cnV = () => { const x = window.B4 && B4.cn && B4.cn(), d = x && x.ca; return !d ? {} : d.qua ? { v: d.qua, u: 'quá 24 giờ', bad: true } : d.n ? { v: d.n, u: 'đơn nợ' } : d.bill ? { v: d.bill, u: 'thiếu bill' } : {}; };
  /* ---------- 4.47: Menu quản lý (nút cuối thanh dưới, tab 'mn'): MỌI công cụ, mỗi công cụ 1 ô, 4 nhóm; dưới cùng BOT + Cài đặt.
     Thêm công cụ mới: thêm 1 dòng T(khoá…) vào đúng nhóm + khai khoá trong tileGo/qlGo. Số đỏ = số việc cần xử lý. ---------- */
  function mnGroups() {
    const d = OV.d || {}, tien = d.tien || {}, pg = d.pg, x = window.B4 && B4.snv && B4.snv(), cn = cnV();
    const B = n => ({ badge: +n > 0 ? +n : '' });
    return [
      ['Bán hàng · Quảng cáo', [
        T('q_bg', 'Báo giá', 'tr', 'green', B(bgN())),
        T('q_pbh', 'Bảo hành khách', 'qt', 'teal', B(pbhN())),
        T('q_pop', 'In popup giá', 'print', 'amber'),
        T('q_pmh', 'Phiếu mua hàng', 'cart', 'pink'),
        T('q_snv', 'Sổ nhắc việc', 'clock', 'violet', B(x && x.ca && x.ca.tre)),
        T('bh', 'Bán hàng PG', 'chart', 'orange', B(pg && new Date().getHours() >= 15 && pg.chua.length)),
        T('tt', 'Truyền thông', 'share', 'blue', B(teamLate(['sang', 'chieu', 'tiktok']))),
        T('bshare', 'Bài share Fanpage', 'fb', 'blue'),
        T('q_nm', 'Nhà mới', 'home', 'teal', B(nmN())),
        T('tr', 'Tờ rơi', 'map', 'green', B(d.tr && d.tr.dup)),
        T('rsd', 'Roadshow', 'mega', 'orange')]],
      ['Tiền · Đơn hàng', [
        T('q_gh', 'Giao hàng', 'rs', 'orange', B(d.don)),
        T('q_cn', 'Công nợ', 'bill', 'red', B(cn.bad && cn.v)),
        T('q_quy', 'Tiền NV giữ', 'user', 'amber', B(tien.n)),
        T('q_qst', 'Quỹ ST', 'cash', 'green', B(qstN()))]],
      ['Siêu thị', [
        T('q_kh', 'Kế hoạch', 'ca', 'blue', B(window.B4 && B4.kh && B4.kh() && B4.kh().ad && B4.kh().cho)),
        T('q_vtb', 'VTB - CV QL', 'send', 'blue', B(d.vtb)),
        T('q_cca', 'Cuối ca', 'lock', 'ink', B(ccaN())),
        T('q_qt', 'Quy trình', 'sach', 'blue', B(qtN())),
        T('q_jc', 'Jobcard', 'jc', 'orange', B(jcN())),
        T('q_kk', 'Kiểm kê', 'clip', 'teal'),
        T('q_tg', 'Thay giá', 'bill', 'violet', B(((window.B4 && B4.tg && B4.tg()) || []).filter(k => !k.mo || k.han < Date.now()).length)),
        T('q_lv', 'Livestream PG', 'live', 'pink', B(((window.B4 && B4.lv && B4.lv()) || []).filter(r => r.nv && !r.at && r.han < Date.now()).length)),
        T('q_vpp', 'Đặt VPP', 'box', 'indigo'),
        T('vs', 'Vệ sinh', 'vs', 'teal', B(teamLate(['vesinh']))),
        T('dkq', 'Việc định kỳ', 'check', 'violet')]],
      ['Nhân viên', [
        T('ca', 'Lịch làm việc', 'ca', 'violet'),
        T('q_ck', 'Cam kết', 'trophy', 'amber'),
        T('q_kem', 'Kèm cặp', 'chart', 'green', B(ckD() && ckD().viec)),
        T('q_pc', 'Phân công', 'users', 'amber'),
        T('gv', 'Giao việc', 'send', 'indigo'),
        T('tbx', 'Tạo thông báo', 'tb', 'blue'),
        T('q_nt', 'Theo dõi tin', 'msg', 'green'),
        T('q_dn', 'Đã triển khai', 'mega', 'green'),
        T('nh', 'Nhắc việc trễ', 'bellR', 'orange', B(teamLate(TK))),
        T('gnq', 'Ghi nhận', 'eye', 'teal'),
        T('vp', 'Vi phạm', 'alert', 'red', B(d.kn)),
        T('qnv', 'Tài khoản NV', 'key', 'sky', B(PWQ.n))]]];
  }
  /** Ô menu 4 cột: icon · tên · số đỏ / dấu tích; việc hằng ngày của NV thêm dòng 1/3 · Quá hạn · Xong */
  function mcHtml(t) {
    const sub = t.n ? (t.ok ? 'Xong' : t.subCls ? t.sub : t.d + '/' + t.n) : t.sub || '';
    return '<button type="button" class="mc" data-a3t="' + t.k + '" style="--tc:' + t.c + ';--tc-bg:' + t.bg + '">' +
      (t.badge ? '<em class="a3-bd">' + t.badge + '</em>' : t.ok ? '<span class="okd">' + ic('check') + '</span>' : t.shake ? '<span class="pulse" aria-label="Sắp hết hạn"></span>' : '') +
      '<span class="w">' + ic(t.i) + '</span><b>' + esc(t.t) + '</b>' + (sub ? '<small class="' + (t.subCls || '') + '">' + esc(sub) + '</small>' : '') + '</button>';
  }
  const g4Html = L => '<div class="g4">' + L.map(mcHtml).join('') + '</div>';
  /* Hay dùng: máy đếm lượt bấm từng ô (cả NV lẫn QL) → gộp gửi /api/menu; 4 ô bấm nhiều nhất của từng người lên đầu Menu, tính lại 1 lần/ngày
     để ô không nhảy chỗ trong ngày. Bỏ qua ô đã có sẵn ở trang Hôm nay / thanh dưới (MN_HOME). */
  const MN_HOME = ['tt', 'vs', 'q_cca', 'bh', 'tr', 'ca', 'q_snv', 'gv', 'tbx', 'nh'], MN_DEF = ['q_bg', 'q_cn', 'q_qst', 'gnq'];
  const MNU = { t: 0, ok: false, run: false };
  const mnJ = k => { try { return JSON.parse(LS.get(k + ':' + ME().name) || '{}') || {}; } catch (e) { return {}; } }, mnW = (k, v) => LS.set(k + ':' + ME().name, JSON.stringify(v));
  const MN_TU = Date.parse('2027-01-01T00:00:00+07:00');   // anh dặn: chỉ đếm từ 01/01/2027 (máy chủ cũng chặn, xem /api/menu)
  function mnHit(k) {
    if (Date.now() < MN_TU) return;
    const q = mnJ('mn_q'); q[k] = (q[k] || 0) + 1; mnW('mn_q', q);
    clearTimeout(MNU.t); MNU.t = setTimeout(mnSync, 8000);
  }
  /** Gửi lượt bấm đang chờ, nhận lại điểm dùng của người này (máy mới vẫn có đúng ô hay dùng) */
  async function mnSync() {
    if (MNU.run || !ME().name) return;
    if (Date.now() < MN_TU) { try { ['mn_q', 'mn_s', 'mn_top'].forEach(k => localStorage.removeItem(k + ':' + ME().name)); } catch (e) {} return; }   // xoá số đếm thử trước ngày chạy thật
    MNU.run = true;
    const q = mnJ('mn_q');
    try {
      const r = await J('/api/menu', { a: q }), now = mnJ('mn_q');
      Object.keys(q).forEach(k => { now[k] = (now[k] || 0) - q[k]; if (!(now[k] > 0)) delete now[k]; });
      mnW('mn_q', now); mnW('mn_s', r.s || {}); MNU.ok = true; drawMn();
    } catch (e) {}
    MNU.run = false;
  }
  /** 4.48: mọi ô của người đang đăng nhập cho ô tìm: [{k, t, i, c, bg, go, dong}]; dong = đóng ô tìm trước khi mở (đổi tab chính) */
  function fnList() {
    const tab = (k, t, i, c, go) => T(k, t, i, c, { go, dong: true }), D = () => window.setTab && setTab('db');
    const L = isAdmin() ? [].concat.apply([], mnGroups().map(g => g[1])).concat([T('q_bot', 'BOT', 'bot', 'blue'), T('mncf', 'Cài đặt', 'gear', 'slate'), T('q_xc', 'Xếp ca tự động', 'xep', 'green'), T('q_ph', 'Đăng ký phép', 'ca', 'teal')], mnCfg().reduce((a, g) => a.concat(g[0] === 'Từng mục' ? g[1].map(t => t.k === 'mnan' ? t : Object.assign({}, t, { t: 'Cài đặt ' + t.t })) : g[1]), []), [T('acc', 'Tài khoản', 'user', 'slate', { go: () => $('meChip').click() })])
      : [].concat.apply([], tiles().sec.map(g => g[2])).concat(ME().pg ? [] : [T('q_cn', 'Công nợ', 'bill', 'red'), T('q_ph', 'Đăng ký phép', 'ca', 'teal')], [T('toi', 'Tôi', 'user', 'violet'), T('vp', 'Vi phạm của tôi', 'alert', 'red')]);
    L.push(tab('db', 'Số liệu', 'chart', 'indigo', D), T('gopy', 'Góp ý', 'msg', 'sky', { go: gopy }));
    return L.filter((t, i, a) => t && !t.soon && a.findIndex(x => x.k === t.k) === i).map(t => Object.assign({}, t, { go: t.go || (() => tileGo(t.k)) }));
  }
  function mnTop(all) {
    const day = new Date().toDateString(), c = mnJ('mn_top'), can = all.filter(t => MN_HOME.indexOf(t.k) < 0).map(t => t.k);
    let l = c.d === day && c.l ? c.l.filter(k => can.indexOf(k) >= 0) : [];
    if (l.length < 4) {
      const s = mnJ('mn_s');
      l = can.filter(k => s[k] > 0).sort((a, b) => s[b] - s[a]).concat(MN_DEF, can).filter((k, i, a) => can.indexOf(k) >= 0 && a.indexOf(k) === i).slice(0, 4);
      if (MNU.ok) mnW('mn_top', { d: day, l });
    }
    return l.map(k => all.find(t => t.k === k));
  }
  function drawMn() {
    const el = $('tab-mn'); if (!el || !hasS() || S.main !== 'mn') return;
    const G = mnGroups(), all = [].concat.apply([], G.map(g => g[1])), gy = $('gyN'), n = gy && !gy.hidden ? gy.textContent : '', hreq = (OV.d || {}).hreq || '';
    const sx = t => '<div class="sx"><h2>' + t + '</h2></div>';
    // đầu trang đã có ảnh + tên nên ở đây chỉ còn 2 nút (không lặp lại tên)
    const h = '<button type="button" class="tm5-bar" data-a3="tim">' + ic('tim') + '<span>Tìm mã đơn, SĐT, nhân viên…</span></button><div class="mn-me"><button type="button" data-act="menu">' + ic('user') + 'Tài khoản</button><button type="button" data-a3="gopy">' + ic('msg') + 'Góp ý' + (n ? '<em class="a3-bd">' + esc(n) + '</em>' : '') + '</button></div>' +
      sx('Hay dùng') + g4Html(mnTop(all)) + G.map(g => sx(g[0]) + g4Html(g[1])).join('') +
      '<div class="ml">' + (isAdmin() ? '' : rowHtml(T('toi', 'Của tôi', 'user', 'violet', { sub: 'Lịch, vi phạm, ghi nhận' }))) + rowHtml(T('q_bot', 'BOT', 'bot', 'blue', { sub: 'Tin nhắn khách, LINE' })) + rowHtml(T('mncf', 'Cài đặt', 'gear', 'slate', { sub: '12 mục, gom 1 chỗ', badge: hreq })) + '</div>';
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
  }
  /** Cài đặt: gom mọi cài đặt chung của app (cài đặt riêng của Quỹ ST, Báo giá, VPP… vẫn ở bánh răng trong màn đó) */
  function mnCfg() {
    return [['Nhắc việc · Thông báo', [T('qtb', 'Loại tin ai được nhận', 'tb', 'amber'), T('b4cf', 'Nhắc việc, vi phạm, báo cáo', 'clock', 'slate')]],
      ['Từng mục', [T('mnan', 'Menu của NV và PG', 'users', 'indigo'), T('lichcf', 'Lịch làm việc', 'ca', 'violet', { badge: (OV.d || {}).hreq || '' }), T('vsed', 'Sơ đồ vệ sinh', 'vs', 'teal')]],
      ['Kết nối', [T('qkn', 'Google, LINE, Telegram', 'gear', 'slate'), T('qfz', 'Facebook, Zalo', 'chat', 'blue'), T('qgm', 'Gemini AI', 'bot', 'indigo'), T('cvqlcf', 'CVQL, Tampermonkey', 'clip', 'ink'), T('qlk', 'Link trang ngoài app', 'cart', 'pink'), T('set', 'Hệ thống khác', 'gear', 'slate')]]];
  }
  /** 4.73: bật / tắt từng ô menu của NV và PG (kv mn_an). Dòng: [khoá, tên, icon, màu, PG có không]; thêm ô thì thêm cả MN_AN trong src/overview.js */
  async function mnAnSheet() {
    const G = [['Bán hàng', [['q_bg', 'Báo giá', 'tr', 'green'], ['q_pbh', 'Bảo hành khách', 'qt', 'teal'], ['q_pop', 'In popup giá', 'print', 'amber', 1], ['q_pmh', 'Phiếu mua hàng', 'cart', 'pink', 1], ['q_snv', 'Sổ nhắc việc', 'clock', 'violet'], ['q_nm', 'Nhà mới', 'home', 'teal']]],
      ['Siêu thị', [['tr', 'Tờ rơi', 'map', 'green', 1], ['rsd', 'Roadshow', 'mega', 'orange', 1], ['q_kk', 'Kiểm kê', 'clip', 'teal', 1], ['q_tg', 'Thay giá', 'bill', 'violet', 1], ['q_qst', 'Quỹ ST', 'cash', 'green', 1], ['q_qt', 'Quy trình', 'sach', 'blue'], ['q_jc', 'Jobcard', 'jc', 'orange'], ['q_vpp', 'Đặt VPP', 'box', 'indigo'], ['ca', 'Lịch làm việc', 'ca', 'violet', 1]]]];
    const s = sheet({ title: 'Menu của NV và PG', html: '<div class="sk" style="height:320px"></div>' });
    let D; try { D = await J('/api/menuan'); } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; return; }
    const o = (v, r) => '<span class="mna-o">' + (v === 'nv' || r[4] ? '<input type="checkbox" class="a3-sw" data-an="' + v + '" data-k="' + r[0] + '"' + (D[v].indexOf(r[0]) < 0 ? ' checked' : '') + ' aria-label="' + esc(r[1]) + ', ' + v.toUpperCase() + ' thấy">' : '<small>Không có</small>') + '</span>';
    s.body.innerHTML = '<style data-keep>.mna{display:flex;align-items:center;gap:10px;min-height:56px;border-top:1px solid var(--a-line)}.mna:first-child{border-top:0}.mna b{flex:1;min-width:0;font-size:15px}.mna .w{width:34px;height:34px;flex:none;border-radius:11px;display:grid;place-items:center;color:var(--tc);background:var(--tc-bg)}.mna .w .ic{width:19px;height:19px}.mna-o{width:58px;flex:none;display:grid;place-items:center;text-align:center}.mna-o small{font-size:12px;color:var(--a-mut)}.mna-h{display:flex;justify-content:flex-end;gap:10px;padding:0 14px 6px}.mna-h span{width:58px;text-align:center;font-weight:700;font-size:13px;color:var(--a-mut)}.mna-h b{flex:1;font-size:15px;color:var(--a-ink)}</style>' +
      '<p class="a3-mu" style="margin:0 4px 14px">Tắt thì ô đó mất khỏi trang Hôm nay, ô tìm và Hướng dẫn. Dữ liệu giữ nguyên. Ai còn việc dở thì việc đó vẫn hiện và vẫn được nhắc.</p>' +
      G.map(g => '<div class="mna-h"><b>' + g[0] + '</b><span>NV</span><span>PG</span></div><div class="a3c" style="padding:2px 14px">' + g[1].map(r => { const t = T(r[0], r[1], r[2], r[3]); return '<div class="mna" style="--tc:' + t.c + ';--tc-bg:' + t.bg + '"><span class="w">' + ic(t.i) + '</span><b>' + esc(t.t) + '</b>' + o('nv', r) + o('pg', r) + '</div>'; }).join('') + '</div>').join('') +
      '<p class="a3-mu" style="margin:0 4px">Truyền thông, Vệ sinh, Cuối ca, Cam kết luôn hiện vì có tính trễ. Lịch làm việc tắt rồi vẫn xem được trong nút Tôi.</p>';
    let hang = Promise.resolve();   // lưu lần lượt, bấm nhanh nhiều công tắc không đè nhau
    s.body.addEventListener('change', e => {
      const c = e.target.closest('[data-an]'); if (!c) return; const v = c.dataset.an, on = c.checked, ten = c.closest('.mna').querySelector('b').textContent; c.disabled = true;
      hang = hang.then(() => J('/api/menuan', { v, k: c.dataset.k, on })).then(d => { if (window.ME) window.ME.an = d; toast((on ? 'Đã hiện ' : 'Đã ẩn ') + ten + ' với ' + v.toUpperCase()); }).catch(er => { c.checked = !on; toast(er.message, 'err'); }).then(() => { c.disabled = false; });
    });
  }
  function mnCfgSheet() {
    return sheet({ title: 'Cài đặt', full: false, html: mnCfg().map(g => '<div class="sx"><h2>' + g[0] + '</h2></div><div class="ml">' + g[1].map(rowHtml).join('') + '</div>').join('') });
  }
  const tienTr = v => { v = +v || 0; return v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '') + 'tr' : Math.round(v / 1e3) + 'k'; };
  /** Dòng tổng quan: icon · tên + dòng phụ · số bên phải */
  function ovRow(t) {
    return '<button type="button" class="mr ov' + (t.calm ? ' calm' : '') + '" data-a3t="' + t.k + '" style="--tc:' + t.c + ';--tc-bg:' + t.bg + '"><span class="w">' + ic(t.i) + '</span>' +
      '<span class="ov-t"><b>' + esc(t.t) + '</b>' + (t.sub ? '<small>' + esc(t.sub) + '</small>' : '') + '</span>' +
      (t.v !== undefined && t.v !== '' ? '<span class="ov-v' + (t.ok ? ' ok' : t.bad ? ' bad' : '') + '">' + (t.ok ? ic('check') : '') + esc(String(t.v)) + '</span>' : '') +
      (t.calm ? '' : ic('chev', 'ic chev')) + '</button>';
  }
  /** Ô tổng quan 3 cột: icon · số (xanh đạt / đỏ chưa đạt) · tên */
  function ogHtml(t, i) {
    if (t.soon) return '<button type="button" class="dc og soon" data-a3t="' + t.k + '" style="--i:' + i + ';--tc:' + t.c + ';--tc-bg:' + t.bg + '"><span class="w">' + ic(t.i) + '</span><span class="ogv"><small style="margin:0">Sắp có</small></span><b>' + esc(t.t) + '</b></button>';
    const v = t.v !== undefined && t.v !== '' ? '<span class="ogv' + (t.ok ? ' ok' : t.bad ? ' bad' : t.wt ? ' wt' : '') + '">' + esc(String(t.v)) + (t.u ? '<small>' + esc(t.u) + '</small>' : '') + '</span>' : '<span class="ogv"></span>';
    return '<button type="button" class="dc og" data-a3t="' + t.k + '" style="--i:' + i + ';--tc:' + t.c + ';--tc-bg:' + t.bg + '">' + (t.badge ? '<em class="a3-bd">' + t.badge + '</em>' : '') +
      '<span class="w">' + ic(t.i) + '</span>' + v + '<b>' + esc(t.t) + '</b></button>';
  }
  function tiles() {
    const L = lvl();
    if (L >= 2) {   // ADMIN (3.10): Cần xử lý · Theo dõi · Cài đặt — tổng quan 1 trang
      const mine = isAdmin() ? [] : [['Công việc hằng ngày', 'dg', [   // Trưởng ca: vẫn làm việc của mình
        T('tt', 'Truyền thông Online', 'tt', 'blue', groupInfo(['sang', 'chieu', 'tiktok'])),
        T('vs', 'Vệ sinh', 'vs', 'teal', groupInfo(['vesinh']))]]];
      const todo = ovTodo().filter(t => t.k !== 'ov_ok' || !OV.d), w = ovWatch();
      return { sec: mine.concat(todo.length && !window.B4 ? [['Cần xử lý', 'ov', todo]] : [], [['Theo dõi hôm nay', 'og', ['tt', 'vs', 'q_cca', 'bh', 'tr', 'ca'].map(k => w.find(t => t.k === k)).filter(Boolean)],
        ['', 'ov', [snvQL()]]]) };
    }
    const pg = !!ME().pg;   // 4.47: 3 nhóm; Vi phạm của tôi chỉ còn trong nút Tôi
    const sec = [
      ['Hằng ngày', 'g4', [
        T('tt', 'Truyền thông', 'share', 'blue', groupInfo(['sang', 'chieu', 'tiktok'])),
        T('vs', 'Vệ sinh', 'vs', 'teal', groupInfo(['vesinh']))].concat(pg ? [T('q_lv', 'Livestream', 'live', 'pink', { badge: ((window.B4 && B4.lv && B4.lv()) || []).filter(r => !r.at).length || '' })] : [], ccaT(), ckD() ? [T('q_ck', 'Cam kết', 'trophy', 'amber')] : [], [T('ca', 'Lịch làm việc', 'ca', 'violet')])],
      ['Bán hàng', 'g4', (pg ? [] : [T('q_bg', 'Báo giá', 'tr', 'green', { badge: bgN() || '' }), T('q_pbh', 'Bảo hành khách', 'qt', 'teal', { badge: pbhN() || '' })]).concat([
        T('q_pop', 'In popup giá', 'print', 'amber'),
        T('q_pmh', 'Phiếu mua hàng', 'cart', 'pink')], pg ? [] : [T('q_snv', 'Sổ nhắc việc', 'clock', 'violet', { badge: snvN() || '' }), T('q_nm', 'Nhà mới', 'home', 'teal', { badge: nmN() || '' })])],
      ['Siêu thị', 'g4', [
        T('tr', 'Tờ rơi', 'map', 'green'),
        T('rsd', 'Roadshow', 'mega', 'orange'),
        T('q_kk', 'Kiểm kê', 'clip', 'teal', { badge: ((window.B4 && B4.kk && B4.kk()) || []).reduce((a, k) => a + k.mt - k.mx, 0) || '' }),
        T('q_tg', 'Thay giá', 'bill', 'violet', { badge: ((window.B4 && B4.tg && B4.tg()) || []).reduce((a, k) => a + k.mk, 0) || '' }),
        T('q_qst', 'Quỹ ST', 'cash', 'green', { badge: qstN() || '' })].concat(pg ? [] : [T('q_qt', 'Quy trình', 'sach', 'blue', { badge: qtN() || '' }), T('q_jc', 'Jobcard', 'jc', 'orange', { badge: jcN() || '' }), T('q_vpp', 'Đặt VPP', 'box', 'indigo')])]
    ];
    if (L >= 1) sec.push(['Leader', 'g4', [
      T('th', 'Hôm nay cả nhóm', 'th', 'amber'),
      T('nh', 'Nhắc NV', 'bellR', 'red'),
      T('gv', 'Giao việc', 'send', 'indigo'),
      T('bshare', 'Bài share', 'fb', 'blue')]]);
    const an = (ME().an || {})[pg ? 'pg' : 'nv'] || [];   // 4.73: ô quản lý đã tắt (việc còn dở vẫn hiện trong danh sách việc)
    if (an.length) sec.forEach(g => { if (g[0] !== 'Leader') g[2] = g[2].filter(t => an.indexOf(t.k) < 0); });
    return { sec };
  }
  let lastDone = null, CVSK = 0;
  /** Thẻ ngọn lửa chuỗi ngày của NV (UXFX #379): STK = số ngày liền trước hôm nay, tô các ngày trong tuần T2→CN */
  function flameHtml(todayDone) {
    if (!STK) { loadStreak().then(() => renderCv()); return ''; }
    const prev = STK[S.me] || 0, now = new Date(), ti = (now.getDay() + 6) % 7;
    const week = [0, 1, 2, 3, 4, 5, 6].map(i => i < ti ? i >= ti - prev : i === ti && todayDone);
    return UXFX.flameHtml(prev + (todayDone ? 1 : 0), week, ti);
  }
  const ngGon = t => t.replace('Chủ nhật', 'CN').replace(/^Thứ ([^\s,]+)/i, (x, n) => 'T' + ({ hai: 2, ba: 3, 'tư': 4, 'năm': 5, 'sáu': 6, 'bảy': 7 }[n.toLowerCase()] || n));
  function renderCv() {
    const el = $('tab-cv'); if (!el || !hasS()) return;
    const st = S.state;
    let pc = '';
    if (!st) pc = window.UXFX ? UXFX.skHero() : heroHtml(0, 0, 'Hôm nay', 'Đang tải…', '', '', '');
    else if (isAdmin() || !S.me) {
      let d = 0, n = 0; TK.forEach(k => { const x = teamTask(k); d += x.done; n += x.need; });
      const lateP = {}; (st.alerts.late || []).forEach(l => l.names.forEach(x => { lateP[x.name] = 1; }));
      const late = Object.keys(lateP).length;   // 4.11: đếm người, không đếm lượt
      const sub = st.mo && !n ? 'Việc báo cáo mở từ thứ 2, 28/12' : late ? late + ' người quá hạn' : n && d === n ? 'Cả nhóm đã xong hết' : (n ? Math.round(d / n * 100) : 0) + '% hoàn thành', cls = late ? 'bad' : n && d === n ? 'ok' : '';
      if (lvl() >= 2) {
        const off = st.staff.filter(x => (st.records[x] || {}).nghi).length, pg = OV.d && OV.d.pg;
        const stat = (k, v, lb, c) => '<button type="button" class="hx-s' + (c ? ' ' + c : '') + '" data-a3t="' + k + '"><b data-odo="hx-' + lb + '">' + v + '</b><span>' + lb + '</span></button>';
        const tien = (OV.d && OV.d.tien) || {}, don = OV.d ? OV.d.don || 0 : '–', pgBad = pg && pg.chua.length && new Date().getHours() >= 15;
        const ex = '<div class="hx-st hx3">' + stat('ov_nghi', st.staff.length - off, 'Đi làm') + stat('ov_nghi', off, 'Nghỉ') + stat('nh', late, 'Trễ việc', late ? 'bad' : '') + '</div>' +
          '<div class="hx-st hx3">' + stat('bh', pg ? pg.chua.length : '–', 'PG chưa đơn', pgBad ? 'bad' : '') + stat('ov_quy', tien.n ? tienTr(tien.total) : '0', tien.n ? tien.n + ' NV giữ tiền' : 'Tiền NV giữ', tien.n ? 'bad' : '') + stat('cvql', don, 'Đơn chưa gán', don ? 'bad' : '') + '</div>' +
          '<div class="hx-ac"><button type="button" class="hx-b" data-a3t="gtb">' + ic('send') + 'Gửi thông báo</button><button type="button" class="hx-b' + (late ? ' gold' : '') + '" data-a3t="nh">' + ic('bellR') + 'Nhắc chưa làm</button></div>';
        pc = heroHtml(d, n, 'Cả nhóm hôm nay', 'Xong ' + d + ' · Còn ' + (n - d) + ' lượt', sub, cls, null, ex);
      } else pc = heroHtml(d, n, 'Cả nhóm hôm nay', 'Xong ' + d + ' · Còn ' + (n - d) + ' lượt', sub, cls,
        late && lvl() >= 1 ? ['nhac', 'bellR', 'Nhắc người chưa làm', ''] : ['th', 'th', 'Xem tổng hợp', 'ghost']);
    } else {
      const xs = TK.map(k => Object.assign({ k }, myTask(k))).filter(x => x.cls !== 'off');
      const rec = st.records[S.me] || {};
      if (!rec.nghi) pcmTasks().forEach(x => xs.push({ k: 'pc_' + x.k, cls: x.done ? 'done' : x.late ? 'late' : 'open', left: x.left, deadline: x.dl, pc: x }));
      const d = xs.filter(x => x.cls === 'done').length;
      const nx = xs.filter(x => x.cls !== 'done').sort((a2, b2) => (a2.cls === 'late' ? -1e4 : a2.left) - (b2.cls === 'late' ? -1e4 : b2.left))[0];
      let sub = '', cls = '', cta = null;
      if (rec.nghi) sub = rec.nghi.lich ? 'Hôm nay bạn OFF theo lịch — miễn việc' : 'Bạn đã báo nghỉ hôm nay — miễn việc';
      else if (!nx) { sub = 'Xuất sắc! Đã xong hết việc hôm nay'; cls = 'ok'; }
      else if (nx.pc) { sub = (nx.cls === 'late' ? '⏰ ' : '') + nx.pc.label + (nx.cls === 'late' ? ' đã quá hạn ' : ' · hạn ') + nx.deadline; cls = nx.cls === 'late' ? 'bad' : nx.left <= 30 ? 'hot' : ''; }
      else if (nx.cls === 'late') { sub = TNAME[nx.k] + ' đã quá hạn ' + nx.deadline; cls = 'bad'; }
      else if (nx.cls === 'wait') sub = 'Tiếp theo: ' + TNAME[nx.k] + ' mở lúc ' + nx.open;
      else { sub = TNAME[nx.k] + ' · hạn ' + nx.deadline + (nx.left <= 60 ? ' (còn ' + nx.left + ' phút)' : ''); cls = nx.left <= 30 ? 'hot' : ''; }
      if (nx && nx.pc) cta = ['pcm:' + nx.pc.k, 'lock', 'Mở bảng Cuối ca', ''];
      else if (nx && !rec.nghi && nx.cls !== 'wait') cta = nx.k === 'tiktok' ? ['task:tiktok', 'ttb', 'Gửi link TikTok', ''] : ['cam:' + nx.k, 'cam', 'Nộp ảnh · ' + TNAME[nx.k], ''];
      else if (nx && nx.cls === 'wait') cta = ['task:' + nx.k, 'clock', TNAME[nx.k] + ' · mở lúc ' + nx.open, 'ghost'];
      pc = heroHtml(d, xs.length, 'Hôm nay của bạn', rec.nghi ? 'Ngày nghỉ' : 'Xong ' + d + ' · Còn ' + (xs.length - d), sub, cls, cta);
      if (xs.length && d === xs.length && !rec.nghi && !window.UXFX) pc = pc.replace('</div></div>', '</div></div><div class="hx-ex">Giữ chuỗi ngày nhé 🔥</div>');
      if (window.UXFX && !rec.nghi && xs.length) pc += flameHtml(d === xs.length);
      if (!window.VIEC && lastDone !== null && d > lastDone && d === xs.length && xs.length) setTimeout(() => { confetti(true); tone([[784, .15], [1046, .15], [1318, .15], [1568, .5, .22]]); }, 450);
      if (!window.VIEC) lastDone = d;
    }
    navPg(); navQl(); navMn(); navTim(); navHd();
    if (!isAdmin() && lvl() < 2 && window.VIEC && (S.me || !st)) {   // 4.51: NV, PG: 1 danh sách việc theo giờ hạn, công cụ gom 1 nhóm
      const V = window.VIEC, sx = t => '<div class="sx"><h2>' + t + '</h2></div>';
      const TL = tiles().sec, ds = {}; TL.forEach(g => { if (g[0] !== 'Leader') g[2].forEach(t => { ds[t.k] = Object.assign({}, t, { badge: '', n: 0, sub: '', ok: false, shake: false }); }); });
      const xep = ['q_bg', 'q_pbh', 'q_pop', 'q_pmh', 'q_snv', 'q_qst', 'q_kk', 'q_jc', 'q_vpp', 'tr', 'rsd', 'q_ck', 'ca', 'tt', 'vs', 'q_cca'], cc = xep.map(k => ds[k]).filter(Boolean).concat(Object.keys(ds).filter(k => xep.indexOf(k) < 0).map(k => ds[k])), ld = TL.find(g => g[0] === 'Leader');
      if (!st) { el.innerHTML = pc + V.cho() + sx('Công cụ') + g4Html(cc); return; }   // chưa có dữ liệu: khung chờ đúng bố cục mới, không nháy bố cục cũ
      const cu = V.chup(), o = V.gom(), B5 = window.B4;
      const con = o.n - o.d, sub = o.tre.length ? o.tre.length + ' việc quá hạn' : !con ? o.tai ? 'Đang tải việc của bạn' : (o.d ? 'Xuất sắc! Xong hết việc hôm nay' : o.mo ? 'Việc báo cáo mở từ thứ 2, 28/12' : o.off ? (st.records[S.me].nghi.lich ? 'OFF theo lịch' : 'Đã báo nghỉ') : '') : o.dau.cho ? o.dau.t + ' mở lúc ' + o.dau.cho : 'Tiếp theo: ' + o.dau.t;
      ldChip(pcmTasks());
      const xs4 = TK.map(myTask).filter(x => x && x.cls !== 'off').map(x => x.cls === 'done').concat(pcmTasks().map(x => !!x.done)), rec4 = st.records[S.me] || {};
      const nv = B5 && B5.phan ? B5.phan() : {};
      el.innerHTML = heroHtml(o.d, o.n, 'Hôm nay của bạn', o.mo && !o.n ? 'Làm quen app' : o.off && !o.n ? 'Ngày nghỉ' : con ? 'Còn ' + con + ' việc' : o.tai ? 'Đang tải…' : o.n ? 'Đã xong hết' : 'Chưa có việc', sub, o.tre.length ? 'bad' : !con && o.d && !o.tai ? 'ok' : '', null) +
        V.html(o) + V.mai(nv.mai) + sx('Công cụ') + g4Html(cc) + (ld ? sx('Leader') + g4Html(ld[2]) : '') +
        sx('Tháng này') + (nv.ev || '') + (window.UXFX && !rec4.nghi && xs4.length ? flameHtml(xs4.every(Boolean)) : '') + (nv.mon || '');
      if (lastDone !== null && o.d > lastDone && !con && !o.tai) setTimeout(() => { confetti(true); tone([[784, .15], [1046, .15], [1318, .15], [1568, .5, .22]]); }, 450);
      lastDone = o.tai ? null : o.d; V.truot(cu); animIn(el);
      if (window.UXFX) { if (!CVSK) { CVSK = 1; UXFX.bloom(el); setTimeout(() => el.classList.add('fx-seen'), 900); } UXFX.odo(el); UXFX.flameMount(el); }
      const b4 = $('cvN'); if (b4) { b4.hidden = !o.tre.length; b4.textContent = o.tre.length; }
      return;
    }
    const TS = tiles(), first = TS.sec[0][2];
    const left = isAdmin() || !S.me ? '' : first.reduce((n2, t) => n2 + (t.n ? t.n - t.d : 0), 0);
    let ix = 0;
    const B4 = window.B4;
    el.innerHTML = (B4 ? B4.home('top') : '') + (window.CHAT ? CHAT.home() : '') + pc + (B4 ? B4.home('mid') : '') + TS.sec.map((g, gi) => (g[0] ? '<div class="sx"><h2>' + g[0] + '</h2>' : '<div>') + (gi === 0 && left ? '<span>' + left + ' việc cần làm</span>' : '') + '</div>' + (gi === 0 ? pcmBanner() : '') +
      (g[1] === 'g4' ? g4Html(g[2]) : g[1] === 'dg' ? '<div class="dg dg3">' + g[2].map(t => cardHtml(t, ix++)).join('') + '</div>' : g[1] === 'og' ? '<div class="dg dg3">' + g[2].map(t => ogHtml(t, ix++)).join('') + '</div>' : '<div class="ml">' + g[2].map(g[1] === 'ov' ? ovRow : rowHtml).join('') + '</div>')).join('') + (B4 ? B4.home('bot') : '');
    if (lvl() >= 2 && st && st.dateLabel) {   // 4.12: dòng dưới lời chào = ngày · số việc cần xử lý
      const m = el.querySelector('.b4x[data-n],.b4ok'), lb = $('todayLbl'), n = m ? +m.dataset.n || 0 : 0;
      let ng = st.dateLabel.replace(/\/\d{4}$/, '');
      if (innerWidth < 1024) ng = ngGon(ng);
      if (lb) {   // 4.64: thử câu dài trước, rớt dòng thì rút còn "5 việc"
        lb.textContent = ng + (n ? ' · ' + n + ' việc cần xử lý' : m ? ' · Không có việc tồn' : '');
        if (n && lb.offsetHeight > 1.7 * (parseFloat(getComputedStyle(lb).fontSize) * 1.25)) lb.textContent = ng + ' · ' + n + ' việc';
      }
    }
    animIn(el); drawMn();
    if (window.UXFX) { if (st && !CVSK) { CVSK = 1; UXFX.bloom(el); setTimeout(() => el.classList.add('fx-seen'), 900); } UXFX.odo(el); UXFX.flameMount(el); }
    const n = isAdmin() ? 0 : TK.map(myTask).filter(x => x && x.cls === 'late').length;
    const b = $('cvN'); if (b) { b.hidden = !n; b.textContent = n; }
  }
  /** Thẻ tiến độ navy: cta = [hành động, icon, chữ, 'ghost'?] */
  function heroHtml(d, n, title, big, sub, cls, cta, ex) {
    const r = 36, c = 2 * Math.PI * r, p = n ? d / n : 0, full = n && d === n;
    const off = (c * (1 - p)).toFixed(1);
    return '<div class="hx" data-a3="pc" data-go="' + (cta ? esc(cta[0]) : '') + '"><div class="hx-top"><div class="rg2"><svg viewBox="0 0 84 84"><defs><linearGradient id="hxg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset=".55" stop-color="#F5C330"/><stop offset="1" stop-color="#E09F00"/></linearGradient></defs>' +
      '<circle class="bg" cx="42" cy="42" r="' + r + '"/><circle class="fg" cx="42" cy="42" r="' + r + '" stroke="' + (full ? '#22C55E' : 'url(#hxg)') + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (ANIM ? c.toFixed(1) : off) + '" data-off="' + off + '"/></svg>' +
      '<b' + (String(d).length + String(n).length > 4 ? ' class="l"' : String(d).length + String(n).length > 3 ? ' class="m"' : '') + '><span data-cu="' + d + '">' + (ANIM ? 0 : d) + '</span>/' + n + '</b></div>' +
      '<div class="t"><small>' + esc(title) + '</small><div class="big">' + esc(big) + '</div>' + (sub ? '<div class="sub ' + cls + '">' + esc(sub) + '</div>' : '') + '</div></div>' + (ex || '') +
      (cta ? '<button type="button" class="hx-cta ' + (cta[3] || '') + '" data-a3="cta" data-go="' + esc(cta[0]) + '">' + ic(cta[1]) + '<span>' + esc(cta[2]) + '</span>' + ic('chev', 'ic chev') + '</button>' : '') + '</div>';
  }
  const PWQ = { n: 0, items: [] };
  async function pwqLoad() {
    if (lvl() < 2) return;
    try { const r = await J('/api/pwreq/list'); PWQ.items = r.items; const n = r.items.filter(x => x.st === 0).length; if (n !== PWQ.n) { PWQ.n = n; renderCv(); } } catch (e) {}
  }
  function pwqSheet() {
    const s2 = sheet({ title: 'Yêu cầu mật khẩu', full: false, html: '<p class="a3-mu" style="margin:4px">Đang tải…</p>' });
    const draw = () => {
      const wait = PWQ.items.filter(x => x.st === 0), old = PWQ.items.filter(x => x.st !== 0);
      s2.body.innerHTML = '<p class="a3-mu" style="margin:0 4px 12px;font-size:13.5px">Duyệt thì mật khẩu của NV về mặc định (tên không dấu + 1896), NV đăng nhập rồi phải đổi mật khẩu mới.</p>' +
        (wait.length ? '<div class="ml">' + wait.map(x => '<div class="mr" style="--tc:#D97706;--tc-bg:#FEF1D6"><span class="w">' + ic('key') + '</span><b>' + esc(x.name) + '<br><small>' + esc(when(x.at)) + '</small></b>' +
          '<button class="a3-btn sec sm" data-pq="0" data-n="' + esc(x.name) + '">Từ chối</button><button class="a3-btn sm" data-pq="1" data-n="' + esc(x.name) + '">Duyệt</button></div>').join('') + '</div>'
          : '<p class="a3-mu" style="margin:4px 4px 16px">Không có yêu cầu nào đang chờ.</p>') +
        (old.length ? '<div class="sx"><h2>7 ngày qua</h2></div><div class="ml">' + old.map(x => '<div class="mr"><b>' + esc(x.name) + '</b><small>' + (x.st === 1 ? 'Đã duyệt' : 'Từ chối') + ' · ' + esc(when(x.done_at)) + '</small></div>').join('') + '</div>' : '');
    };
    s2.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-pq]'); if (!b) return;
      const ok = b.dataset.pq === '1', n = b.dataset.n;
      if (ok && !(await window.ask({ icon: '🔑', t: 'Đặt lại mật khẩu cho ' + n + '?', d: 'Mật khẩu về mặc định, ' + n + ' đăng nhập rồi đổi mật khẩu mới.', ok: 'Duyệt' }))) return;
      try { await J('/api/pwreq/ok', { name: n, ok }); toast(ok ? 'Đã đặt lại mật khẩu cho ' + n : 'Đã từ chối'); await pwqLoad(); draw(); } catch (er) { toast(er.message, 'err'); }
    });
    pwqLoad().then(draw);
  }
  /** Bảng trượt chứa các mục con (thay thư mục) */
  function groupSheet(title, items) {
    const s2 = sheet({ title, full: false, html: '<div class="dg">' + items.map((t, i) => cardHtml(Object.assign({}, t, { n: 0 }), i, 'data-a3g')).join('') + '</div>' });
    s2.body.addEventListener('click', e => {
      const t = e.target.closest('[data-a3g]'); if (!t) return;
      const it = items.filter(x => x.k === t.dataset.a3g)[0]; if (!it) return;
      if (it.soon) return toast('Chức năng này sắp có');
      it.go(t);
    });
    return s2;
  }
  function tileGo(k, el) {
    const A = isAdmin();
    const sub = (keys) => keys.map(x => {
      const m = A || !S.me ? null : myTask(x);
      const tm2 = A || !S.me ? teamTask(x) : null;
      const info = m ? { ring: m.cls === 'done' ? 1 : 0, ok: m.cls === 'done', sub: m.cls === 'done' ? 'Xong ' + ((m.rec && (m.rec.upd || m.rec.time)) || '') : m.cls === 'off' ? m.txt : m.cls === 'wait' ? 'mở ' + m.open : m.cls === 'late' ? 'Quá hạn' : 'hạn ' + m.deadline, subCls: m.cls === 'done' ? 'ok' : m.cls === 'late' ? 'bad' : m.cls === 'open' && m.left <= 30 ? 'hot' : '', shake: m.cls === 'open' && m.left <= 30 }
        : tm2 ? { ring: tm2.need ? tm2.done / tm2.need : 0, sub: tm2.done + '/' + tm2.need, ok: tm2.need && tm2.done === tm2.need } : {};
      return T(x, TNAME[x], TICON[x], x === 'tiktok' ? 'ink' : x === 'vesinh' ? 'teal' : x === 'sang' ? 'amber' : 'orange', Object.assign(info, { go: () => openTask(x) }));
    });
    if (A && (k === 'tt' || k === 'vs')) return ovTeamSheet(k === 'tt' ? 'Truyền thông hôm nay' : 'Vệ sinh hôm nay', k === 'tt' ? ['sang', 'chieu', 'tiktok'] : ['vesinh']);
    if (k === 'tt') return groupSheet('Truyền thông', sub(['sang', 'chieu', 'tiktok']));
    if (k === 'mncf') return mnCfgSheet();
    if (k === 'mnan') return mnAnSheet();
    if (k === 'toi') return window.B4 && B4.toiSheet();
    if (k === 'b4cf') return window.B4 && B4.cfgSheet();
    if (k === 'vsed') return window.vsEdit && vsEdit();
    if (k === 'qfz') return window.CHAT ? CHAT.cfgSheet(null, 'conn') : toast('Chưa tải xong tin nhắn');
    if (k === 'qgm') return geminiSheet();
    if (k === 'qlk') return linkSheet();
    if (k === 'gnq') return window.B4 && B4.gnSheet();
    if (k === 'dkq') return window.B4 && B4.dkSheet();
    if (k.indexOf('q_') === 0) return qlGo(k);
    if (k === 'ov_ok') return;
    if (k === 'db') return window.setTab && setTab('db');
    if (k === 'cvql' || k === 'ov_don') return cvqlSheet();
    if (k === 'ov_quy') return quySheet();
    if (k === 'cvqlcf') return cvqlCfgSheet();
    if (k === 'ov_pw') return pwqSheet();
    if (k === 'ov_nghi') return sumSheet();
    if (k === 'ov_bn') return bnSheet();
    if (k === 'ov_gy') return gopy();
    if (k === 'cfg') return groupSheet('Cài đặt & quản trị', [
      T('qnv', 'Nhân viên & mật khẩu', 'users', 'sky', { badge: PWQ.n || '', go: () => tileGo('qnv') }),
      T('qtb', 'Thông báo tự động', 'tb', 'amber', { go: () => tileGo('qtb') }),
      T('qkn', 'Kết nối Google · LINE · Telegram', 'gear', 'slate', { go: () => tileGo('qkn') }),
      T('lichcf', 'Cài đặt Lịch làm việc', 'ca', 'violet', { go: lichCfgSheet }),
      T('vsed', 'Sơ đồ vệ sinh', 'map', 'teal', { sub: 'Khu, người phụ trách, tiêu chí', go: () => window.vsEdit && vsEdit() }),
      T('bshare', 'Bài share Fanpage', 'fb', 'blue', { go: shareSheet }),
      T('cvqlcf', 'CVQL · Máy chạy', 'clip', 'ink', { go: cvqlCfgSheet })]);
    if (k === 'hn') return groupSheet('Hôm nay', [T('th', 'Tổng hợp', 'th', 'amber', { go: sumSheet }), T('q_cca', 'Cuối ca', 'lock', 'ink', { go: () => modOpen('CCA') })].concat(sub(['sang', 'chieu', 'tiktok', 'vesinh']), [T('vsmap', 'Sơ đồ vệ sinh', 'map', 'green', { go: () => screen('vs') })]));
    if (k === 'gtb') return groupSheet('Giao việc · Thông báo', [
      T('gv', 'Giao việc', 'clip', 'indigo', { sub: 'Có hạn chót, cần ảnh', go: () => giaoSheet() }),
      T('tbx', 'Tạo thông báo', 'mega', 'red', { sub: 'Khẩn, hẹn giờ, theo ca', go: () => screen('bell', 'Tạo thông báo') })]);
    if (k === 'nh') return nhacSheet();
    if (k === 'gv') return giaoSheet();
    if (k === 'qnv') return groupSheet('Nhân viên & mật khẩu', [
      T('acc', 'Tài khoản nhân viên', 'users', 'sky', { sub: 'Thêm, sửa, cho nghỉ', go: () => modOpen('NSU') }),
      T('pwq', 'Yêu cầu mật khẩu', 'key', 'amber', { badge: PWQ.n || '', go: pwqSheet })]);
    if (k === 'qtb') return sysSet('Loại tin ai được nhận');
    if (k === 'qkn') return sysSet('Kết nối Google', true);
    if (k === 'lichcf') return lichCfgSheet();
    if (k === 'vs') return groupSheet('Vệ sinh', sub(['vesinh']).concat([T('vsmap', 'Sơ đồ vệ sinh', 'map', 'green', { go: () => screen('vs') })], lvl() >= 2 ? [T('vsed', 'Sửa sơ đồ', 'gear', 'teal', { go: () => window.vsEdit && vsEdit() })] : []));
    if (k === 'vp') return vpSheet();
    if (k === 'bh') return pgSales();
    if (k === 'kh') return A ? trOpen('kh', 'adm') : trOpen('mk', 'nv');
    if (k === 'ca') return groupSheet('Lịch làm việc', (A ? [] : [T('me', 'Ca của tôi', 'user', 'violet', { go: () => caSheet(false) })]).concat([
      T('team', 'Cả ST', 'users', 'indigo', { go: () => caSheet(true) }),
      T('dk', A ? 'Xếp / đăng ký lịch' : 'Đăng ký lịch', 'plus', 'slate', { go: lichSheet }),
      ...(ME().pg ? [] : [T('q_ph', 'Đăng ký phép', 'ca', 'teal', { sub: A ? 'Duyệt, máy nhập lên MWG' : 'Mở ngày 28, khoá 08:00 ngày 30', go: () => modOpen('PHEP5') })]),
      T('pc', 'Phân công', 'users', 'amber', { sub: 'BCNB - MXH · Hình ảnh', go: pcSheet })
    ]).concat(A ? [T('q_xc', 'Xếp ca tự động', 'xep', 'green', { sub: 'Chia ca nháp, sửa, duyệt', go: () => modOpen('XCA') })] : []).concat(A || !S.me ? [] : [T('ngh', 'Báo nghỉ đột xuất', 'clock', 'red', { sub: 'Hôm nay, ADMIN được báo', go: nghiSheet })]));
    if (k === 'th') return sumSheet();
    if (k === 'tr' || k === 'rs') return trSheet();
    if (k === 'rsd') return rsdSheet();
    if (k === 'ld') return groupSheet('Công việc Leader', [
      T('nh', 'Nhắc NV chưa làm', 'bellR', 'red', { go: nhacSheet }),
      T('gv', 'Giao việc nhanh', 'send', 'indigo', { go: () => giaoSheet() })
    ]);
    if (k === 'tbx') return screen('bell', 'Tạo thông báo');
    if (k === 'qt') return qtSheet();
    if (k === 'bshare') return shareSheet();
    if (k === 'set') return sysSet();
    if (k === 'pwq') return pwqSheet();
  }
  /** 4.12: ADMIN chỉ xem tổng hợp việc hằng ngày: ai trễ / chưa làm / đã xong + Nhắc */
  function ovTeamSheet(title, keys) {
    const s2 = sheet({ title, full: false, html: '' });
    const row = (n, k, st) => '<div class="b4nl"><span>' + esc(n) + (st ? '<small>' + esc(st) + '</small>' : '') + '</span>' +
      (k ? '<button type="button" class="a3-btn sec sm" data-a3="nhac1" data-n="' + esc(n) + '" data-k="' + k + '">' + ic('bellR') + 'Nhắc</button>' : '') + '</div>';
    const draw = () => {
      s2.body.innerHTML = keys.map(k => {
        const X = teamTask(k), t = (S.state && S.state.tasks[k]) || {};
        const late = X.list.filter(x => x.s.cls === 'late'), open = X.list.filter(x => x.s.cls === 'open' || x.s.cls === 'wait'), done = X.list.filter(x => x.s.cls === 'done');
        const ch = late.length + X.list.filter(x => x.s.cls === 'open').length;
        return '<div class="sx"><h2>' + esc(TNAME[k]) + '</h2><span>' + X.done + '/' + X.need + (t.deadline ? ' · hạn ' + esc(t.deadline) : '') + '</span></div><div class="a3c" style="margin-bottom:14px">' +
          (late.length ? '<div class="b4xs" style="padding:4px 0;color:var(--a-red)">Trễ hạn · ' + late.length + '</div>' + late.map(x => row(x.n, k)).join('') : '') +
          (open.length ? '<div class="b4xs" style="padding:8px 0 4px">Chưa làm · ' + open.length + '</div>' + open.map(x => row(x.n, x.s.cls === 'open' ? k : '', x.s.cls === 'wait' ? 'mở ' + (x.s.open || '') : '')).join('') : '') +
          (done.length ? '<div class="b4xs" style="padding:8px 0 4px;color:var(--a-green)">Đã xong · ' + done.length + '</div><p class="a3-mu" style="margin:0 0 4px">' + done.map(x => esc(x.n)).join(', ') + '</p>' + (k === 'tiktok' && window.TTV ? '<div data-ttw></div><button type="button" class="a3-btn sec sm" style="margin-top:10px" data-ts="tt">Xem ngày trước</button>' : '') : '') +
          (!X.need ? '<p class="a3-mu" style="margin:0">Hôm nay không ai phải làm.</p>' : '') +
          (ch > 1 ? '<button type="button" class="a3-btn" style="margin-top:10px" data-a3="nhac" data-k="' + k + '">' + ic('bellR') + 'Nhắc cả ' + ch + ' người</button>' : '') + '</div>';
      }).join('') + (keys[0] === 'vesinh' ? '<button type="button" class="a3-btn sec" data-ts="vs">' + ic('map') + 'Xem sơ đồ vệ sinh</button>' : '');
    };
    s2.body.addEventListener('click', e => { if (e.target.closest('[data-ts="vs"]')) screen('vs'); if (e.target.closest('[data-ts="tt"]')) TTV.open(); });
    draw(); const tw = s2.body.querySelector('[data-ttw]'); if (tw) TTV.luoi(tw);
  }
  /* ---------- 4.12: Công việc quản lý ---------- */
  const LNK = { d: null };
  async function links(force) { if (!LNK.d || force) { try { LNK.d = await J('/api/links'); } catch (e) { LNK.d = LNK.d || {}; } } return LNK.d; }
  async function linkSheet() {
    const d = await links(true);
    const s2 = sheet({ title: 'Link trang ngoài app', full: false, html: '<p class="a3-mu" style="margin:0 4px 10px">Dán link /exec của GAS (Triển khai › Quản lý triển khai). Link chỉ lưu trong app, không đưa lên GitHub.</p>' +
      '<label class="a3-lb">Kiểm kê cũ (GAS, chỉ để xem kỳ cũ)</label><input class="a3-in" id="lkKk" value="' + esc(d.kk || '') + '" placeholder="https://script.google.com/macros/s/…/exec">' +
      '<label class="a3-lb">Hợp đồng mua bán (nút trong Báo giá)</label><input class="a3-in" id="lkHd" value="' + esc(d.hd || '') + '" placeholder="https://script.google.com/macros/s/…/exec">' +
      '<button class="a3-btn" data-lk="1" style="margin-top:12px">Lưu link</button>' });
    s2.body.addEventListener('click', async e => {
      if (!e.target.closest('[data-lk]')) return;
      try { LNK.d = await J('/api/links', { kk: s2.body.querySelector('#lkKk').value, hd: s2.body.querySelector('#lkHd').value }); toast('Đã lưu link'); s2.close(); } catch (er) { toast(er.message, 'err'); }
    });
  }
  /** Gemini (đọc ảnh Dashboard + AI tin nhắn): 1 key chung, cài ở Menu › Cài đặt */
  function geminiSheet() {
    const s2 = sheet({ title: 'Gemini AI', full: false, html: '<div class="sk" style="height:140px"></div>' });
    let C = null;
    const draw = () => {
      s2.body.innerHTML = '<p class="a3-mu" style="margin:0 4px 10px">Dùng cho đọc ảnh Dashboard và máy trả lời tin nhắn khách. Lấy key miễn phí ở aistudio.google.com › Get API key.</p>' +
        '<div class="a3c"><b>Trạng thái: <span style="color:var(' + (C.hasKey ? '--a-green)">Đã có key' : '--a-red)">Chưa có key') + '</span></b>' +
        '<label class="a3-lb">API key</label><input class="a3-in" id="gmK" type="password" autocomplete="off" placeholder="' + (C.hasKey ? 'Dán key mới để thay' : 'AIza…') + '">' +
        '<label class="a3-lb">Model</label><input class="a3-in" id="gmM" list="gmML" value="' + esc(C.model || '') + '" placeholder="Trống = ' + esc((C.models || [])[0] || '') + '"><datalist id="gmML">' + (C.models || []).map(m => '<option value="' + esc(m) + '">').join('') + '</datalist>' +
        '<div class="a3-row" style="gap:8px;margin-top:12px"><button class="a3-btn sm" data-gm="save" style="flex:1">Lưu</button><button class="a3-btn sec sm" data-gm="test" style="flex:1">Thử kết nối</button></div></div>';
    };
    s2.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-gm]'); if (!b) return;
      try {
        if (b.dataset.gm === 'test') { toast('Đang thử…'); const r = await J('/api/dash/cfg', { test: true }); return toast('Gemini hoạt động (model ' + r.model + ')'); }
        const k = s2.body.querySelector('#gmK').value.trim(), m = s2.body.querySelector('#gmM').value.trim(), o = { model: m };
        if (k) o.key = k;
        await J('/api/dash/cfg', o); C = await J('/api/dash/cfg'); draw(); toast('Đã lưu');
      } catch (er) { toast(er.message, 'err'); }
    });
    J('/api/dash/cfg').then(r => { C = r; draw(); }).catch(e => { s2.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
  }
  function qlGo(k) {
    const CH = window.CHAT;
    if (k === 'q_cca') return modOpen('CCA');
    if (k === 'q_ck') return modOpen('CKT');
    if (k === 'q_kem') return modOpen('CKT', 'kem');
    if (k === 'q_nt') return modOpen('NTH');
    if (k === 'q_dn') return modOpen('DNM');
    if (k === 'q_xc') return modOpen('XCA');
    if (k === 'q_ph') return modOpen('PHEP5');
    if (k === 'q_kh') return modOpen('KHT');
    if (k === 'q_vtb') return modOpen('VTB');
    if (k === 'q_kk') return modOpen('KK');
    if (k === 'q_tg') return modOpen('TGI');
    if (k === 'q_lv') return modOpen('LVS');
    if (k === 'q_qst') return modOpen('QST');
    if (k === 'q_vpp') return modOpen('VPP5');
    if (k === 'q_snv') return modOpen('SNV');
    if (k === 'q_cn') return modOpen('CNO');
    if (k === 'q_jc') return modOpen('JCB');
    if (k === 'q_nm') return modOpen('NMO');
    if (k === 'q_qt') return modOpen('QT5');
    if (k === 'q_bg') return modOpen('BGO');
    if (k === 'q_pbh') return modOpen('PBH');
    if (k === 'q_pop') return modOpen('POP5');
    if (k === 'q_pmh') return modOpen('PMH5');
    if (k === 'q_gh') return cvqlSheet();
    if (k === 'q_quy') return quySheet();
    if (k === 'q_pc') return pcSheet();
    if (k === 'q_bot') return groupSheet('BOT', [
      T('qbk', 'Bot tin nhắn khách', 'chat', 'blue', { sub: 'Trả lời Facebook, Zalo', go: () => CH ? CH.cfgSheet(null, 'bot') : toast('Chưa tải xong tin nhắn') }),
      T('qln', 'Bot LINE', 'bot', 'green', { sub: 'Nhận lệnh trong nhóm', go: () => modOpen('LNB') })]);
  }
  /** Menu Quản trị: Bài cần share (ADMIN 1+) · Cài đặt hệ thống (chỉ ADMIN 2) */
  function qtSheet() {
    const L = lvl(), it = [T('bshare', 'Bài share Fanpage', 'fb', 'blue', { go: () => tileGo('bshare') })];
    if (L >= 2) it.push(
      T('set', 'Cài đặt hệ thống', 'gear', 'slate', { go: sysSet }),
      T('lichcf', 'Lịch làm việc · Cài đặt', 'ca', 'violet', { go: lichCfgSheet }));
    return groupSheet('Quản trị', it);
  }
  /** Tờ rơi & Roadshow (toroi.html trong khung). t: nvh việc của NV · mk khách của NV · ks trang quản lý · kh khách (quản lý) */
  function rsdSheet() { return trOpen('rsd', lvl() < 2 ? 'nv' : 'adm'); }
  function trOpen(t, m) { return sheet({ title: t === 'rsd' ? 'Roadshow độc lập' : 'Tờ rơi & Roadshow', frame: '/toroi?t=' + t + '&m=' + m }); }
  function trSheet() { return lvl() < 2 ? trOpen('nvh', 'nv') : trOpen('ks', 'adm'); }
  /** Bài share Fanpage (ca sáng/chiều): xem, thêm, xoá — thay khu ADMIN cũ */
  function shareSheet() {
    const s2 = sheet({ title: 'Bài share Fanpage', html: '<div class="sk" style="height:120px"></div>' });
    let lay = 0;
    const draw = d => {
      lay = Date.now(); s2.C = d.chot || {}; s2.M = d.nowMin || 0; s2.N = d.nop || {}; s2.P = [].concat(d.posts && d.posts.sang || [], d.posts && d.posts.chieu || []);
      s2.body.innerHTML = ['sang', 'chieu'].map(sh => {
        const list = (d.posts && d.posts[sh]) || [], nm = sh === 'sang' ? 'sáng' : 'chiều', c = s2.C[sh] || {};
        return '<div class="sx"><h2>Ca ' + nm + '</h2><span>' + list.length + ' bài</span></div><div class="a3c" style="margin-bottom:14px">' +
          '<div data-chot="' + sh + '"></div>' +
          list.map((p, i) => '<div class="a3-row" style="padding:10px 0;border-bottom:1px solid var(--a-line)"><div class="f1" style="min-width:0"><b>' + (i + 1) + '. ' + esc(p.title) + '</b><div class="a3-mu" style="margin-top:2px">' + (p.at ? 'Thêm ' + esc(p.at.slice(11)) : '') + (p.by ? ' · ' + esc(p.by) : '') + (p.gap ? ' · <b style="color:var(--a-red)">Bài gấp, hạn ' + esc(p.gap) + '</b>' : '') + ' · <a href="' + esc(p.url) + '" target="_blank" rel="noopener">Mở bài</a></div></div>' +
            '<button class="a3-btn sec sm" data-se="' + esc(p.id) + '">Sửa</button><button class="a3-btn sec sm" data-sd="' + esc(p.id) + '" data-t="' + esc(p.title) + '">Xoá</button></div>').join('') +
          (c.st === 'dong' ? '' : '<label class="a3-lb">Tiêu đề bài</label><input class="a3-in" data-st="' + sh + '" maxlength="200" placeholder="VD: BLACK FRIDAY – GIẢM ĐẾN 50%">' +
          '<label class="a3-lb">Link bài</label><input class="a3-in" data-su="' + sh + '" type="url" placeholder="https://facebook.com/...">' +
          '<button class="a3-btn' + (c.st === 'gap' ? ' red' : '') + '" data-sa="' + sh + '" style="margin-top:10px">' + ic(c.st === 'gap' ? 'alert' : 'plus') + (c.st === 'gap' ? 'Thêm bài gấp ca ' : 'Thêm bài ca ') + nm + '</button>') + '</div>';
      }).join('');
      dem();
    };
    /** Dòng giờ chốt + đếm ngược; vừa qua giờ chốt thì tải lại để đổi sang Bài gấp */
    const dem = () => {
      const m = s2.M + Math.floor((Date.now() - lay) / 60000);
      for (const sh of ['sang', 'chieu']) {
        const o = s2.body.querySelector('[data-chot="' + sh + '"]'), c = s2.C[sh]; if (!o || !c) continue;
        const con = tm(c.chot) - m, f = [].some.call(s2.body.querySelectorAll('.a3-in'), x => x.value);
        if (c.st === 'thuong' && con <= 0 && !f) return void run('adminLogin');
        const [mau, nen, t, p] = c.st === 'dong' ? ['var(--a-mut)', 'var(--a-bsoft)', 'Đã hết giờ thêm bài', sh === 'sang' ? 'Có bài mới thì thêm vào ca chiều.' : 'Mai thêm tiếp nhé.'] :
          c.st === 'gap' || con <= 0 ? ['var(--a-red)', 'var(--a-rsoft,rgba(217,45,58,.1))', 'Đã qua giờ chốt ' + c.chot, 'Chỉ thêm khi thật cần. App báo khẩn cho mọi bạn phải share' + (c.st === 'gap' ? ', hạn ' + c.han : '') + '.'] :
          [con <= 30 ? 'var(--a-red)' : 'var(--a-ink)', 'var(--a-bsoft)', 'Thêm bài trước ' + c.chot, 'Còn ' + (con >= 60 ? Math.floor(con / 60) + ' giờ ' : '') + con % 60 + ' phút. Sau giờ này là bài gấp.'];
        o.innerHTML = '<div style="padding:10px 12px;border-radius:12px;background:' + nen + ';margin-bottom:4px"><b style="color:' + mau + '">' + t + '</b><div class="a3-mu" style="margin-top:2px">' + p + '</div></div>';
      }
    };
    const dT = setInterval(() => { if (!s2.body.isConnected) return clearInterval(dT); if (lay) dem(); }, 20000);
    const run = (fn, ...a) => window.api(fn, '', ...a).then(r => { draw(r && r.posts ? r : r.data); return true; }).catch(e => { toast(e.message, 'err'); return false; });
    const suaBai = p => {
      if (!p) return;
      const s3 = sheet({ title: 'Sửa bài share', html: '<div class="a3c"><label class="a3-lb">Tiêu đề bài</label><input class="a3-in" data-et maxlength="200" value="' + esc(p.title) + '"><label class="a3-lb">Link bài</label><input class="a3-in" data-eu type="url" value="' + esc(p.url) + '">' +
        '<p class="a3-mu" style="margin:10px 0 0">Bạn nào nộp rồi không phải nộp lại. Đổi sang bài khác hẳn thì thêm bài mới.</p><button class="a3-btn" data-ek style="margin-top:12px">Lưu</button></div>' });
      const b = s3.body.querySelector('[data-ek]');
      b.addEventListener('click', async () => {
        const t = s3.body.querySelector('[data-et]').value.trim(), u = s3.body.querySelector('[data-eu]').value.trim();
        if (!t || !u) return toast('Nhập tiêu đề và link bài', 'err');
        b.disabled = true; const ok = await run('admin1EditPost', p.id, t, u); b.disabled = false;
        if (ok) { s3.close(); toast('Đã sửa bài'); }
      });
    };
    s2.body.addEventListener('click', async e => {
      const d = e.target.closest('[data-sd]'), a = e.target.closest('[data-sa]');
      const ed = e.target.closest('[data-se]'); if (ed) return suaBai(s2.P.find(p => p.id === ed.dataset.se));
      const da = d && s2.N[d.dataset.sd];
      if (d) { if (await window.ask({ icon: '🗑', t: 'Xoá bài "' + d.dataset.t + '"?', d: da ? da + ' bạn đã nộp ảnh bài này. Nếu chỉ sai tiêu đề hoặc link thì bấm Huỷ rồi bấm Sửa. Xoá rồi thêm lại thì các bạn đó phải bổ sung ảnh.' : '', ok: 'Xoá' })) run('admin1DeletePost', d.dataset.sd).then(ok => ok && toast('Đã xoá bài')); }
      if (a) {
        const sh = a.dataset.sa, t = s2.body.querySelector('[data-st="' + sh + '"]').value.trim(), u = s2.body.querySelector('[data-su="' + sh + '"]').value.trim();
        if (!t || !u) return toast('Nhập tiêu đề và link bài', 'err');
        const c = s2.C[sh] || {}, gap = c.st === 'gap' || c.st === 'thuong' && tm(c.chot) <= s2.M + Math.floor((Date.now() - lay) / 60000);
        if (gap && !(await window.ask({ icon: '!', t: 'Thêm bài gấp?', d: 'App báo khẩn ngay cho mọi bạn phải share. Mỗi bạn có 2 giờ để bổ sung mà không tính trễ.', ok: 'Thêm và báo khẩn' }))) return;
        a.disabled = true;
        run('admin1AddPost', sh, t, u, { gap: gap ? 1 : 0 }).then(ok => { a.disabled = false; if (ok) toast(gap ? 'Đã thêm bài gấp và báo mọi người' : 'Đã thêm bài'); });
      }
    });
    run('adminLogin');
  }
  function sysSet(sec, tok) {
    if (lvl() < 2) return toast('Chỉ ADMIN được vào Cài đặt hệ thống');
    if (hasS()) S.tbSub = 'set';
    screen('bell', typeof sec === 'string' ? (sec === 'Mật khẩu chung' ? 'Mật khẩu chung' : sec === 'Kết nối Google' ? 'Kết nối' : 'Thông báo tự động') : 'Cài đặt hệ thống');
    const tb = $('tab-bell'), one = sec === 'Mật khẩu chung';   // chỉ hiện đúng khối này
    if (tb) tb.classList.toggle('only-acc', one);
    if (one || typeof sec !== 'string') return;
    let n = 0;
    const go = () => {
      const h = [].filter.call(document.querySelectorAll('#tbAdm h2'), x => x.textContent.indexOf(sec) >= 0)[0];
      if (!h || !h.offsetParent) { if (++n < 40) setTimeout(go, 100); return; }
      const d = tok && document.querySelector('#tbAdm details'); if (d) d.open = true;
      (d || h.closest('.tb-c')).scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    setTimeout(go, 250);
  }
  function openTask(k) {
    if (!hasS() || !S.state) return toast('Đang tải dữ liệu, thử lại sau giây lát');
    if (isAdmin() || !S.me) return teamSheet(k);
    S.focus = k;
    screen('home', TNAME[k], true);
  }

  /* ---------------- Ảnh đại diện + chuỗi ngày (dùng chung) ---------------- */
  let AV = null, STK = null;
  const loadAv = () => AV ? Promise.resolve(AV) : J('/api/avatars').then(r => (AV = r.av)).catch(() => (AV = {}));
  const loadStreak = () => STK ? Promise.resolve(STK) : J('/api/streak').then(r => (STK = r.s)).catch(() => (STK = {}));
  const avHtml = n => { const u = AV && AV[n]; return '<span class="av"' + (u ? ' style="background-image:url(\'' + esc(u) + '\')"' : '') + '>' + (u ? '' : esc(String(n).trim().charAt(0).toUpperCase())) + '</span>'; };

  /* ---------------- ADMIN / Leader: tiến độ cả nhóm 1 việc + Nhắc ---------------- */
  function stLabel(x) {
    const r = x.rec, c = x.s.cls;
    if (c === 'done') return ['ok', (x.s.late ? 'Trễ ' : '✓ ') + ((r && (r.upd || r.time)) || '')];
    if (c === 'off') return ['off', x.s.txt];
    if (r && window.missN(r)) return [c === 'late' ? 'miss' : 'todo', 'Thiếu ' + window.missN(r) + ' bài'];
    if (c === 'late') return ['miss', 'Quá hạn'];
    if (c === 'wait') return ['todo', 'Chưa mở'];
    return ['todo', 'Chưa làm'];
  }
  async function nhac(names, k) {
    const t = S.state.tasks[k];
    const ok = await window.ask({ icon: '🔔', t: 'Nhắc ' + names.length + ' người chưa làm ' + TNAME[k] + '?', d: names.join(', '), ok: 'Gửi nhắc' });
    if (!ok) return;
    try { await J('/api/nsend', { title: 'Nhắc: ' + TNAME[k], body: 'Bạn chưa hoàn tất ' + TNAME[k] + ' (hạn ' + t.deadline + '). Vào app làm ngay nhé!', to: names }); toast('Đã nhắc ' + names.length + ' người'); }
    catch (e) { toast(e.message, 'err'); }
  }
  function teamSheet(k) {
    const draw = () => {
      const X = teamTask(k), left = X.list.filter(x => x.s.cls === 'late' || x.s.cls === 'open').map(x => x.n);
      return '<div class="a3c a3-row"><div class="f1"><b class="a3-big" style="font-size:22px">' + X.done + '/' + X.need + ' người đã xong</b><div class="a3-mu">Hạn ' + esc(S.state.tasks[k].deadline) + ' · bấm tên để xem ảnh</div>' + (k === 'tiktok' && lvl() >= 1 && window.TTV ? '<button type="button" class="a3-btn sec sm" style="margin-top:8px" data-ts="tt">Xem hình các video</button>' : '') + '</div>' +
        (lvl() >= 1 && left.length ? '<button class="a3-btn sm" data-a3="nhac" data-k="' + k + '">' + ic('bellR') + 'Nhắc ' + left.length + '</button>' : '') + '</div>' +
        '<div class="pl">' + X.list.sort((a, b) => ({ late: 0, open: 1, wait: 2, done: 3, off: 4 }[a.s.cls] - { late: 0, open: 1, wait: 2, done: 3, off: 4 }[b.s.cls])).map((x, i) => {
          const L = stLabel(x);
          return '<button type="button" class="pr" style="--i:' + i + '" data-a3="pv" data-k="' + k + '" data-n="' + esc(x.n) + '">' + avHtml(x.n) + '<span class="nm"><b>' + esc(x.n) + '</b><small>' +
            (x.rec && x.rec.files ? x.rec.files.length + ' ảnh' : x.rec && x.rec.link ? 'Có link' : '') + '</small></span><span class="st-pill ' + L[0] + '">' + esc(L[1]) + '</span></button>';
        }).join('') + '</div>';
    };
    const s = sheet({ title: TNAME[k] + ' · cả nhóm', html: draw() }); s.body.addEventListener('click', e => { if (e.target.closest('[data-ts="tt"]')) TTV.open(); });
    loadAv().then(() => { s.body.innerHTML = draw(); });
  }
  function showRec(n, k, rec, label) {
    if (!rec) return toast(n + ' chưa có ' + label);
    if (rec.link) return window.open(rec.link, '_blank', 'noopener');
    if (rec.files && rec.files.length) window.openViewer(n + ' · ' + label, 'Nộp lúc ' + rec.time + ' · ' + rec.files.length + ' ảnh', rec.files);
  }

  /* ---------------- Tổng hợp mới ---------------- */
  const SUM = { date: '', data: null };
  function sumStat(t, rec, off, nowMin) { return window.sumStatus(t, rec, off, nowMin); }
  function sumSheet() {
    SUM.date = SUM.date || (S.state ? S.state.date : vnDate());
    const s = sheet({ title: 'Tổng hợp', html: '<div class="sk" style="height:90px"></div><div class="sk" style="height:300px"></div>' });
    const load = async () => {
      try { const [d] = await Promise.all([window.api('getSummary', SUM.date), loadAv(), loadStreak()]); SUM.data = d; s.body.innerHTML = drawSum(); }
      catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
    };
    s.reload = load; SUM.sheet = s; load();
  }
  function drawSum() {
    const d = SUM.data, KT = ['sang', 'chieu', 'vesinh', 'tiktok'];
    const rows = d.staff.filter(n => !(d.records[n] && d.records[n].nghi)).map(n => {
      const r = d.records[n] || {};
      const cs = KT.map(k => sumStat(d.tasks[k], r[k], window.mienViec(r, k) && !r[k], d.nowMin));
      return { n, cs, bad: cs.filter(c => c === 'miss').length * 3 + cs.filter(c => c === 'late').length };
    }).sort((a, b) => b.bad - a.bad || a.n.localeCompare(b.n));
    const off = d.staff.filter(n => d.records[n] && d.records[n].nghi);
    const kp = KT.map(k => {
      const need = rows.filter(x => x.cs[KT.indexOf(k)] !== 'off').length, done = rows.filter(x => /ok|late/.test(x.cs[KT.indexOf(k)])).length;
      const r = 20, c = 2 * Math.PI * r;
      return '<div><div class="cv-ring' + (need && done === need ? ' full' : '') + '"><svg viewBox="0 0 46 46"><circle class="bg" cx="23" cy="23" r="' + r + '"/><circle class="fg" cx="23" cy="23" r="' + r + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - (need ? done / need : 0))).toFixed(1) + '"/></svg><b>' + done + '/' + need + '</b></div><small>' + { sang: 'Sáng', chieu: 'Chiều', vesinh: 'Vệ sinh', tiktok: 'TikTok' }[k] + '</small></div>';
    }).join('');
    return '<div class="a3c a3-row" style="padding:10px 12px"><div class="f1"><b>' + esc(d.isToday ? 'Hôm nay' : d.dateLabel) + '</b><div class="a3-mu">' + rows.length + ' người làm' + (off.length ? ' · ' + off.length + ' nghỉ' : '') + '</div></div>' +
      '<label class="a3-btn sec sm" style="position:relative">' + ic('ca') + esc(dmy(SUM.date)) + '<input type="date" data-a3="sumd" value="' + esc(SUM.date) + '" max="' + esc(S.state ? S.state.date : '') + '" style="position:absolute;inset:0;opacity:0;width:100%"></label></div>' +
      '<div class="kp">' + kp + '</div>' +
      '<div class="pl">' + rows.map((x, i) => '<button type="button" class="pr" style="--i:' + i + '" data-a3="sumrow" data-n="' + esc(x.n) + '">' + avHtml(x.n) +
        '<span class="nm"><b>' + esc(x.n) + (STK && STK[x.n] ? '<span class="fire">🔥' + STK[x.n] + '</span>' : '') + '</b><small>' + (x.bad ? (x.cs.filter(c => c === 'miss').length ? x.cs.filter(c => c === 'miss').length + ' việc quá hạn' : 'Có việc nộp trễ') : x.cs.every(c => /ok|off/.test(c)) ? 'Xong hết' : 'Đang làm') + '</small></span>' +
        '<span class="dots">' + x.cs.map(c => '<i class="dot ' + c + '"></i>').join('') + '</span></button>').join('') + '</div>' +
      (off.length ? '<p class="a3-mu" style="margin:14px 4px 0">Nghỉ: ' + off.map(n => { const x = d.records[n].nghi; return esc(n) + '<span style="opacity:.7"> (' + (x.lich ? 'OFF lịch' : 'báo nghỉ ' + esc(x.time || '') + (x.why ? ': ' + esc(x.why) : '')) + ')</span>'; }).join(' · ') + '</p>' : '') +
      '<p class="a3-mu" style="margin:10px 4px">Chấm: Sáng · Chiều · Vệ sinh · TikTok — xanh xong, vàng trễ, đỏ quá hạn.</p>' +
      '<button class="a3-btn sec" data-a3="oldsum">Bảng chi tiết (trễ tháng, vi phạm)</button>';
  }
  function sumRow(n) {
    const d = SUM.data, r = d.records[n] || {}, KT = ['sang', 'chieu', 'vesinh', 'tiktok'];
    const lines = KT.map(k => {
      const stt = sumStat(d.tasks[k], r[k], window.mienViec(r, k) && !r[k], d.nowMin), rec = r[k];
      const lab = { ok: 'Đúng hạn ' + (rec ? rec.time : ''), late: 'Trễ ' + (rec ? (rec.upd || rec.time) : ''), miss: 'Quá hạn chưa nộp', todo: 'Chưa tới hạn', off: (r.mien || []).indexOf(k) >= 0 ? 'Được miễn' : 'ST khác' }[stt], thieu = rec && window.missN(rec);
      return '<div class="a3c"><div class="a3-row"><b class="f1">' + esc(TNAME[k]) + '</b><span class="st-pill ' + stt + '">' + esc(thieu && stt === 'todo' ? 'Thiếu ' + thieu + ' bài' : thieu ? 'Quá hạn, thiếu ' + thieu + ' bài' : lab) + '</span></div>' +
        (thieu ? '<div class="a3-mu" style="margin-top:4px">Đã nộp ' + esc(rec.time) + '. Có ' + thieu + ' bài mới cần bổ sung, hạn ' + esc(window.hanViec(d.tasks[k], rec)) + '.</div>' : '') +
        (rec && rec.files && rec.files.length ? '<div class="ph">' + rec.files.slice(0, 8).map((id, i) => '<img loading="lazy" alt="Ảnh ' + (i + 1) + '" src="' + esc(thumb(id, 300)) + '" data-a3="ph" data-n="' + esc(n) + '" data-k="' + k + '" data-i="' + i + '">').join('') + '</div>' : '') +
        (rec && rec.link ? '<a class="a3-btn sec sm" style="margin-top:8px" href="' + esc(rec.link) + '" target="_blank" rel="noopener">Mở link TikTok</a>' : '') +
        (lvl() >= 1 && d.isToday && (stt === 'miss' || stt === 'todo') ? '<button class="a3-btn sm" style="margin-top:8px" data-a3="nhac1" data-n="' + esc(n) + '" data-k="' + k + '">' + ic('bellR') + 'Nhắc</button>' : '') + '</div>';
    }).join('');
    sheet({ title: n + (STK && STK[n] ? ' 🔥' + STK[n] : ''), html: lines });
  }

  /* ---------------- Ca làm việc ---------------- */
  const CAL = { SANG: 'Sáng', TOI: 'Tối', DUP: 'Đúp', GAY: 'Gãy', OFF: 'OFF', ST: 'ST khác', '': 'Chưa có' };
  const CAB = { SANG: 'S', TOI: 'T', DUP: 'Đ', GAY: 'G', OFF: '–', ST: 'ST', '': '?' };
  const LLV = {};
  /* ---------- Hôm nay tôi là Leader gì (huy hiệu cạnh tên); việc của Leader làm ở màn Cuối ca ---------- */
  const PCM = { d: null };
  const pcmTasks = () => (!isAdmin() && S.me && PCM.d && PCM.d.tasks) || [];
  async function pcmLoad() { if (isAdmin() || !LS.get('tok')) return; try { const r = await J('/api/pc/me'); const ch = JSON.stringify(r.tasks) + JSON.stringify(r.tmr) !== JSON.stringify(PCM.d && PCM.d.tasks) + JSON.stringify(PCM.d && PCM.d.tmr); PCM.d = r; if (ch) renderCv(); } catch (e) {} }
  const pcmDo = k => modOpen('CCA', k === 'img' ? 'ha' : 'ld');
  /** Chip "Leader ngày" (trực BCNB - MXH) / "Leader hình ảnh" (8NTTT) cạnh tên đầu trang khi tới lượt */
  function ldChip(ts) {
    const el = document.getElementById('ldChip'); if (!el) return;
    const ks = lvl() === 1 ? ts.map(x => x.k) : [];
    const h = ks.map(k => '<i class="ld-c" data-a3="ldb" data-k="' + k + '">' + (k === 'mxh' ? 'Leader ngày' : 'Leader hình ảnh') + '</i>').join('');
    if (el.innerHTML !== h) el.innerHTML = h;
  }
  const LDB = {
    mxh: { t: 'Leader ngày', d: 'Xử lý tất cả công việc mail BCNB, truyền thông MXH và take care khách hàng các kênh.', c1: '#FFE08A', c2: '#E0A100', g: '#F5C330',
      ic: '<path d="M14 18h36v26H14z" fill="none" stroke="#3A2600" stroke-width="3.4" stroke-linejoin="round"/><path d="M14 19l18 14 18-14" fill="none" stroke="#3A2600" stroke-width="3.4" stroke-linejoin="round"/>' },
    nttt: { t: 'Leader hình ảnh', d: 'Nhắc nhở, yêu cầu xử lý hình ảnh sai 8NTTT, đảm bảo hình ảnh sạch đẹp hàng ngày.', c1: '#9EF0E0', c2: '#14A38B', g: '#3DD6B8',
      ic: '<path d="M12 22h9l3-5h16l3 5h9v22H12z" fill="none" stroke="#063A31" stroke-width="3.4" stroke-linejoin="round"/><circle cx="32" cy="32" r="7" fill="none" stroke="#063A31" stroke-width="3.4"/>' }
  };
  function ldBadge(k) {
    const b = k === 'mxh' ? LDB.mxh : LDB.nttt; if (document.querySelector('.ldb')) return;
    const w = document.createElement('div'); w.className = 'ldb'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', b.t);
    w.style.setProperty('--g', b.g);
    w.innerHTML = '<div class="ldb-c"><div class="ldb-rays"></div><div class="ldb-sp"><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
      '<svg class="ldb-bd" viewBox="0 0 120 140" aria-hidden="true"><defs><linearGradient id="ldbG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + b.c1 + '"/><stop offset="1" stop-color="' + b.c2 + '"/></linearGradient><clipPath id="ldbC"><path d="M60 6l46 16v38c0 34-22 56-46 68C36 116 14 94 14 60V22z"/></clipPath></defs>' +
      '<path d="M30 104l-12 30 16-6 10 12 10-28zM90 104l12 30-16-6-10 12-10-28z" fill="#0B1B3F"/>' +
      '<path d="M60 6l46 16v38c0 34-22 56-46 68C36 116 14 94 14 60V22z" fill="url(#ldbG)" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>' +
      '<path d="M60 16l37 13v31c0 28-18 46-37 56-19-10-37-28-37-56V29z" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>' +
      '<g transform="translate(28 34)">' + b.ic + '</g>' +
      '<g clip-path="url(#ldbC)"><rect class="ldb-sh" x="-60" y="0" width="34" height="140" fill="#fff" opacity=".45" transform="skewX(-18)"/></g>' +
      '<rect x="22" y="94" width="76" height="20" rx="10" fill="#0B1B3F"/><text x="60" y="108" text-anchor="middle" font-size="11" font-weight="800" letter-spacing="2" fill="' + b.g + '">LEADER</text></svg>' +
      '<small>HÔM NAY BẠN LÀ</small><h3></h3><p></p>' +
      '<button type="button" class="ldb-go">Mở bảng Cuối ca</button><button type="button" class="ldb-x">Đóng</button></div>';
    w.querySelector('h3').textContent = b.t; w.querySelector('p').textContent = b.d;
    document.body.appendChild(w); requestAnimationFrame(() => w.classList.add('on'));
    if (navigator.vibrate) try { navigator.vibrate(20); } catch (e) {}
    const close = () => { w.classList.remove('on'); setTimeout(() => w.remove(), 260); };
    w.addEventListener('click', e => {
      if (e.target.closest('.ldb-go')) { close(); return pcmDo(k); }
      if (e.target === w || e.target.closest('.ldb-x')) close();
    });
  }
  function pcmBanner() {
    const ts = pcmTasks(), tm = PCM.d && PCM.d.tmr;
    ldChip(ts);
    return tm ? '<div class="pcm"><div class="pcm-t">Ngày mai (' + esc(tm.date.slice(8, 10) + '/' + tm.date.slice(5, 7)) + ') bạn là ' + esc(tm.list.join(' + ')) + '</div></div>' : '';
  }
  /** 👥 Phân công (Bảng 4 cũ): BCNB - MXH mỗi ngày (NV làm đúp) + Hình ảnh 8NTTT cả tuần (2 NV) */
  function pcSheet() {
    const s = sheet({ title: 'Phân công', html: '<div class="sk" style="height:60px"></div><div class="sk" style="height:320px"></div>' });
    let week = '', D = null, open = -1;
    const AVC = ['#0EA5E9', '#8B5CF6', '#10B981', '#EC4899', '#F59E0B', '#EF4444', '#14B8A6', '#6366F1', '#D946EF', '#84CC16', '#F97316', '#0891B2'];
    const avc = n => { let h = 0; String(n || '').split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return AVC[h % AVC.length]; };
    const av = (n, tmp) => '<span class="pc-av' + (tmp ? ' tmp' : '') + '" style="background:' + avc(n) + '">' + esc(String(n || '?').trim().charAt(0).toUpperCase()) + '</span>';
    const caR = c => { const a = String(c || '').split('').map(Number); return a.length > 1 && a[a.length - 1] - a[0] === a.length - 1 ? a[0] + '–' + a[a.length - 1] : a.join(','); };
    const draw = () => {
      const me = D.me;
      let h = '<div class="li-wk"><button class="a3-btn sec sm" data-pc="w" data-d="-7" aria-label="Tuần trước">‹</button><b>' + (D.week === D.cur ? 'Tuần này' : D.week < D.cur ? 'Tuần trước' : 'Tuần sau') + '</b><button class="a3-btn sec sm" data-pc="w" data-d="7" aria-label="Tuần sau">›</button></div>';
      h += '<div class="pc-card"><div class="pc-h"><b>📣 BCNB - MXH</b><span>' + esc(D.label) + '</span></div><p class="pc-dsc">Xử lý BCNB trong ngày, tương tác KH và truyền thông MXH</p><div class="pc-d7">' +
        D.days.map((x, i) => {
          const m = x.mxh, gay = m && x.note;
          const c = (x.iso < D.today ? ' past' : '') + (x.iso === D.today ? ' today' : '') + (i === open ? ' sel' : '') + (m && me && m.n === me ? ' me' : '');
          return '<button type="button" class="pc-dc' + c + '" data-pc="d" data-i="' + i + '"><small>' + x.dow + '</small><b>' + x.date.slice(0, 2) + '</b>' +
            (m ? av(m.n) + '<span class="nm">' + esc(m.n) + (gay ? '<i>' + (!x.lech ? 'gãy' : /OFF/.test(x.lech) ? 'OFF' : 'đổi ca') + '</i>' : '') + '</span>' : '<span class="pc-av none">?</span><span class="nm red">Chưa có</span>') + '</button>';
        }).join('') + '</div>';
      if (open >= 0 && D.days[open]) {
        const x = D.days[open], cur = x.mxh ? x.mxh.n : '', can = D.admin && x.options.some(o => o.n !== cur) && !D.frozen && x.iso >= D.today;
        const list = can ? x.options : x.dup;
        h += '<div class="pc-pop"><div class="t"><b>' + x.dow + ' ' + x.date + (can ? ' · chọn người BCNB - MXH' : ' · làm đúp') + '</b><button type="button" data-pc="d" data-i="' + open + '" aria-label="Đóng">✕</button></div>' +
          (list.length ? list.map(o => { const on = o.n === cur;
            return '<' + (can ? 'button type="button" data-pc="pick" data-iso="' + x.iso + '" data-n="' + esc(o.n) + '"' : 'div') + ' class="o' + (on ? ' on' : '') + '">' + av(o.n) + '<span>' + esc(o.n) + (on ? ' ✓' : '') + '</span><small>ca ' + esc(caR(o.cas)) + '</small></' + (can ? 'button' : 'div') + '>'; }).join('')
            : '<div class="a3-mu" style="padding:6px">Không ai làm đúp hôm này.</div>') +
          (x.note ? '<div class="pc-warn">⚠ ' + esc(x.note) + '</div>' : '') +
          '</div>';
      }
      h += '<div class="pc-img"><div class="t">📷 8NTTT · CẢ TUẦN</div><p class="pc-dsc">Kiểm tra kỹ hình ảnh mọi ngóc ngách, đảm bảo hình ảnh 8NTTT</p><div class="pp">' +
        (D.img.length ? D.img.map((n, k) => '<span class="' + (me && n === me ? 'me' : '') + '">' + av(n) + (k + 1) + '. ' + esc(n) + '</span>').join('') : '<span class="red">Chưa có</span>') + '</div>' +
        (D.warnings || []).map(w => '<div class="pc-warn">⚠ ' + esc(w) + '</div>').join('') + '</div>' +
        '<div class="pc-lg"><span>🔒 Đã khoá, 2 bạn đổi ca thì phần Leader đi theo ca</span><span>Viền xanh = ngày của bạn</span><span>Chạm 1 ngày để xem người làm đúp</span></div></div>';
      if (D.week === D.cur && D.leads) h += '<div class="pcm-t" style="margin-top:10px">Leader hôm nay: <b>' + (D.leads.length ? D.leads.map(esc).join(', ') : 'chưa có') + '</b>, tự lấy theo bảng này. Báo cáo gửi ở Cuối ca.</div>';
      if (!D.hasLich && !D.days.some(x => x.mxh)) h += '<p class="a3-mu" style="margin:10px 4px">Tuần này chưa có lịch MWG của NV nên chưa phân công được.</p>';
      if (D.admin) h += '<div class="a3-row" style="gap:8px;margin-top:14px">' + (!D.frozen && D.hasLich ? '<button class="a3-btn sec" data-pc="re" style="flex:1">🔀 Phân công lại</button>' : '') + '</div>' +
        '<p class="a3-mu" style="margin:8px 4px 0">Phân công đã khoá: lịch MWG đổi vẫn giữ người. Riêng 2 bạn đổi ca cho nhau thì phần Leader tự đổi theo. Muốn đổi tay thì bấm vào ngày để chọn tay.</p>' +
        '<button class="a3-btn sec" data-pc="team" style="margin-top:10px">Xem Leader đã gửi Cuối ca chưa</button>';
      s.body.innerHTML = h;
    };
    const load = async w => {
      try { D = await J('/api/pc' + (w ? '?week=' + w : '')); week = D.week; draw(); }
      catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
    };
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-pc]'); if (!b || !D) return;
      const t = b.dataset.pc;
      if (t === 'w') { const p = week.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + +b.dataset.d)); open = -1; return load(d.toISOString().slice(0, 10)); }
      if (t === 'd') { open = open === +b.dataset.i ? -1 : +b.dataset.i; return draw(); }
      if (t === 'pick') { try { D = Object.assign(D, await J('/api/pc/pick', { week, iso: b.dataset.iso, n: b.dataset.n })); open = -1; draw(); toast('Đã chọn ' + b.dataset.n); } catch (er) { toast(er.message, 'err'); } return; }
      if (t === 'team') return modOpen('CCA');
      if (t === 're') { if (!confirm('Phân công lại sẽ đổi người từ hôm nay tới hết tuần này, cả Leader hình ảnh. Tiếp tục?')) return; try { D = Object.assign(D, await J('/api/pc/reshuffle', { week })); draw(); toast('Đã phân công lại'); } catch (er) { toast(er.message, 'err'); } }
    });
    load('');
  }
  /** 😴 Báo nghỉ đột xuất hôm nay (có lý do) / huỷ. OFF theo lịch thì tự miễn việc, không cần báo. */
  function nghiSheet() {
    const rec = (S.state && S.state.records[S.me]) || {}, n = rec.nghi;
    const s = sheet({ title: 'Báo nghỉ đột xuất', html: n && n.lich
      ? '<div class="a3-empty">' + ic('ca') + 'Hôm nay bạn <b>OFF theo lịch</b> — đã tự miễn mọi việc (trừ tờ rơi). Không cần báo.</div>'
      : n ? '<div class="a3c"><b>😴 Bạn đã báo nghỉ hôm nay lúc ' + esc(n.time || '') + '</b><div class="a3-mu" style="margin-top:6px">Lý do: ' + esc(n.why || '—') + '</div>' +
          '<button class="a3-btn sec" id="ngX" style="margin-top:14px">Huỷ báo nghỉ (đi làm lại)</button></div>'
      : '<div class="a3c"><div class="a3-mu">Dùng khi có việc đột xuất không đi làm được. Hôm nay bạn sẽ được miễn mọi việc (trừ tờ rơi), ADMIN nhận thông báo ngay, không cần duyệt.</div>' +
          '<label class="a3-lb" for="ngW">Lý do</label><textarea class="a3-ta" id="ngW" maxlength="200" placeholder="VD: Bị ốm, con ốm, việc gia đình…"></textarea>' +
          '<button class="a3-btn" id="ngGo" style="margin-top:14px;background:#DC2626">Báo nghỉ hôm nay</button></div>' });
    const done = (r, msg) => { S.state = r; if (window.renderHome) try { window.renderHome(); } catch (e) {} renderCv(); toast(msg); setTimeout(() => s.close(), 600); };
    const go = s.body.querySelector('#ngGo'), x = s.body.querySelector('#ngX');
    if (go) go.onclick = () => {
      const why = s.body.querySelector('#ngW').value.trim(); if (!why) return toast('Ghi lý do nghỉ', 'err');
      window.ux438(go, () => window.api('setOff', S.me, true, why), { busy: 'Đang gửi', ok: 'Đã báo' }).then(r => done(r, 'Đã báo nghỉ, ADMIN đã nhận tin')).catch(e => toast(e.message, 'err'));
    };
    if (x) x.onclick = () => window.ux438(x, () => window.api('setOff', S.me, false), { busy: 'Đang huỷ', ok: 'Đã huỷ' }).then(r => done(r, 'Đã huỷ báo nghỉ')).catch(e => toast(e.message, 'err'));
  }
  async function caSheet(team) {
    const s = sheet({ title: team ? 'Ca cả ST' : 'Ca của tôi', html: '<div class="sk" style="height:60px"></div><div class="sk" style="height:60px"></div><div class="sk" style="height:60px"></div>', full: team });
    let week = '';
    const draw = async () => {
      try {
        const k = week || 'cur';
        if (!LLV[k] || LLV[k].at < Date.now() - 120000) { LLV[k] = await J('/api/llv' + (week ? '?week=' + week : '')); LLV[k].at = Date.now(); }
        const L = LLV[k], ti = L.today.idx, me = S.me; week = L.week;
        const d0 = L.dates[0], d6 = L.dates[6], f = d => d.slice(8, 10) + '/' + d.slice(5, 7);
        let h = '<div class="li-wk"><button class="a3-btn sec sm" data-ca="-7"' + (L.week <= L.first ? ' disabled' : '') + ' aria-label="Tuần trước">‹</button><b>T2 ' + f(d0) + ' → CN ' + f(d6) + (L.week === L.cur ? '<small class="a3-mu" style="display:block;font-size:12px">Tuần này</small>' : '') + '</b><button class="a3-btn sec sm" data-ca="7"' + (L.week >= L.last ? ' disabled' : '') + ' aria-label="Tuần sau">›</button></div>';
        // Giờ lấy lịch từ MWG: quá 1 ngày thì cảnh báo ngay đầu màn, bình thường ghi nhỏ ở cuối. PG xem ca mình thì không cần
        const mwT = L.mwgAt && (team || !L.rows.some(x => x.name === me && x.pg)) ? 'Lịch nhân viên lấy từ MWG lúc ' + esc(when(L.mwgAt)) : '';
        if (mwT && L.mwgCu) h += '<p class="pc-warn" style="margin:0 4px 10px">⚠ ' + mwT + ', đã hơn 1 ngày chưa cập nhật nên có thể sai.</p>';
        if (!team) {
          const r = L.rows.filter(x => x.name === me)[0];
          if (!r) h += '<div class="a3-empty">' + ic('ca') + 'Chưa có lịch của bạn tuần này.</div>';
          else {
                        h += '<div class="a3c ch-w"><div class="ch-g"><span></span>' + L.days.map((d, i) => '<span class="ch-h' + (i === ti ? ' today' : '') + '"><b>' + esc(String(d).replace(/\s*\(.*$/, '')) + '</b>' + (+L.dates[i].slice(8, 10)) + '</span>').join('') +
              (r.pg ? '<span class="ch-l">Ca</span>' + r.d.map((x, i) => '<span class="ch-c pg' + (i === ti ? ' today' : '') + '"><i class="ca-c ' + (x.c || 'li-e') + '">' + CAB[x.c] + '</i>' + (x.t ? '<small>' + esc(x.t) + '</small>' : '') + '</span>').join('')
                : '<span class="ch-l">Ca</span>' + r.d.map((x, i) => {
                  const cs = [0, 1, 2, 3, 4, 5].filter(c => x.ca && x.ca[c] === '1');
                  const cl = !cs.length ? '' : ({ SANG: ' on am', TOI: ' on pm', DUP: ' on dp', GAY: ' on gy' })[x.c] || '';
                  return '<span class="ch-c ch-n' + cl + (cs.length >= 5 ? ' sm' : '') + (i === ti ? ' today' : '') + (!x.c ? ' na' : '') + '">' + (cs.length ? cs.map(c => c + 1).join('') : x.c === 'OFF' ? 'OFF' : x.c === 'ST' ? 'ST' : '') + '</span>';
                }).join('')) +
              '<span class="ch-l">Giờ</span>' + r.d.map((x, i) => '<span class="ch-t' + (i === ti ? ' today' : '') + '">' + (x.h ? String(x.h).replace('.', ',') : x.c === 'OFF' ? 'OFF' : x.c === 'ST' ? 'ST' : x.c ? '' : '?') + '</span>').join('') +
              '</div></div>' +
              (r.pg ? '' : '<p class="ch-lg"><i class="am"></i>Sáng <i class="pm"></i>Tối <i class="dp"></i>Đúp <i class="gy"></i>Gãy</p>') +
              '<p class="a3-mu" style="margin:8px 4px">Ca 1 07:30–09:00 · Ca 2 09–12 · Ca 3 12–15 · Ca 4 15–18 · Ca 5 18–21 · Ca 6 21–22' + (r.total ? '<br><b>Tổng tuần: ' + esc(r.total) + ' giờ</b>' : '') + '</p>';
          }
        } else {
          const sh = d => String(d || '').replace(/\s*\(.*$/, '');
          const bang = (ten, R) => !R.length ? '' : '<div class="a3c" style="padding:12px 8px 10px;overflow-x:auto" data-cp="Lịch ' + (ten === 'PG' ? 'PG' : 'nhân viên') + '|T2 ' + f(d0) + ' → CN ' + f(d6) + '"><h3 class="ca-h">' + ten + '<small>' + R.length + ' bạn</small></h3><table class="ca-t"><thead><tr><th></th>' + L.days.map((d, i) => '<th class="' + (i === ti ? 'today' : '') + '">' + esc(sh(d)) + '<br><b>' + (+L.dates[i].slice(8, 10)) + '</b></th>').join('') + '</tr></thead><tbody>' +
            R.map(r => '<tr class="' + (r.name && r.name === me ? 'me' : '') + '"><td title="' + esc(r.full) + '">' + esc(r.name || r.full.split(' ').pop()) + '</td>' + r.d.map((x, i) => '<td' + (i === ti ? ' class="today"' : '') + '><span class="ca-c ' + (x.c || 'li-e') + '">' + CAB[x.c] + '</span></td>').join('') + '</tr>').join('') + '</tbody></table></div>';
          const dem = (R, T) => { if (ti < 0) return ''; const o = T.map(t => [t[1], R.filter(r => r.d[ti].c === t[0]).length]).filter(x => x[1]); return o.length ? '<br>Hôm nay: ' + o.map(x => x[0] + ' ' + x[1]).join(' · ') : ''; };
          const chu = t => '<p class="a3-mu" style="margin:4px 4px 14px">' + t + '</p>';
          // chỉ BP All In One (không có Quản lý, Trưởng ca, Tiếp Đón), PG bảng riêng
          const NV = L.rows.filter(r => !r.pg && /all\s*in\s*one/i.test(r.dept || '')), PG = L.rows.filter(r => r.pg);
          if (NV.length) h += bang('Nhân viên All In One', NV) + chu('S sáng (123, 1234) · T tối (456, 3456) · Đ đúp (12345, 123456) · G gãy (2456) · – nghỉ' + dem(NV, [['SANG', 'sáng'], ['TOI', 'tối'], ['DUP', 'đúp'], ['GAY', 'gãy'], ['OFF', 'nghỉ']]));
          if (PG.length) h += bang('PG', PG) + chu('S sáng · T chiều · G gãy · – nghỉ · ST siêu thị khác · ? chưa có lịch' + dem(PG, [['SANG', 'sáng'], ['TOI', 'chiều'], ['GAY', 'gãy'], ['OFF', 'nghỉ'], ['ST', 'ST khác']]) +
            (L.snapAt ? '<br>Đã chốt lịch PG lúc ' + esc(when(L.snapAt)) : ''));
          if (L.rows.length && !NV.length && !PG.length) h += '<div class="a3-empty">Tuần này chưa có lịch.</div>';
        }
        if (!L.rows.length) h += '<div class="a3-empty">Tuần này chưa có lịch.</div>';
        if (mwT && !L.mwgCu) h += '<p class="a3-mu" style="margin:8px 4px">' + mwT + '</p>';
        s.body.innerHTML = h;
      } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + ic('ca') + esc(e.message) + '</div>'; }
    };
    s.body.addEventListener('click', e => { const a = e.target.closest('[data-ca]'); if (!a || a.disabled) return; week = addDaysC(week, +a.dataset.ca); draw(); });
    draw();
  }

  /* ---------------- Đăng ký lịch (NV bận · PG chọn ca), cập nhật gần như tức thì ---------------- */
  const LI = { week: '', d: null, s: null, tab: '', who: '', busy: false, timer: 0 };
  const LDOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const ldm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  function lockTxt(ms, now) {
    const dt = new Date(ms + 7 * 3600e3), lab = '08:00 ' + LDOW[dt.getUTCDay()] + ' ' + ldm(dt.toISOString().slice(0, 10));
    const left = ms - now;
    if (left <= 0) return '<span class="li-lk off">' + ic('lock') + 'Đã khoá (' + lab + ')</span>';
    const d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 3600e3), m = Math.floor(left % 3600e3 / 60000);
    return '<span class="li-lk' + (left < 12 * 3600e3 ? ' hot' : '') + '">' + ic('clock') + 'Khoá ' + lab + ' · còn ' + (d ? d + ' ngày ' : '') + (d || h ? h + ' giờ ' : '') + (d ? '' : m + ' phút') + '</span>';
  }
  function lichSheet() {
    LI.week = ''; LI.d = null; LI.who = ''; LI.tab = ''; LI.hEdit = 0;
    LI.s = sheet({ title: 'Đăng ký lịch', html: '<div class="sk" style="height:70px"></div><div class="sk" style="height:240px"></div>', onClose: () => { clearInterval(LI.timer); LI.s = null; } });
    LI.s.body.addEventListener('click', liClick);
    LI.s.body.addEventListener('change', e => {
      if (e.target.id === 'liWho') { LI.who = e.target.value; liDraw(); return; }
      const d = e.target.dataset.lisel; if (!d) return;
      if (LI.d.admin && !LI.who) return toast('Chọn tên người trước', 'err');
      liPost('/api/lich/pg', { day: d, kind: e.target.value });
    });
    liLoad(true);
    clearInterval(LI.timer);
    LI.timer = setInterval(() => { if (!document.hidden && LI.s && !LI.busy) liLoad(false); }, 3000);
  }
  async function liLoad(full) {
    try {
      const q = '/api/lich?week=' + encodeURIComponent(LI.week) + (!full && LI.d ? '&v=' + LI.d.v : '');
      const r = await J(q);
      if (r.same || !LI.s) return;
      LI.d = r; LI.week = r.week;
      if (!LI.tab) LI.tab = r.isPg ? 'pg' : 'nv';
      liDraw();
    } catch (e) { if (full && LI.s) LI.s.body.innerHTML = '<div class="a3-empty">' + ic('ca') + esc(e.message) + '</div>'; }
  }
  function liDraw() {
    const D = LI.d; if (!D || !LI.s) return;
    const sc = LI.s.body.scrollTop;
    const w0 = D.days[0], w6 = D.days[6];
    let h = '<div class="li-wk"><button class="a3-btn sec sm" data-li="wk" data-n="-7" aria-label="Tuần trước">‹</button><b>' + esc(w0.l) + ' → ' + esc(w6.l) + '</b><button class="a3-btn sec sm" data-li="wk" data-n="7" aria-label="Tuần sau">›</button></div>';
    if (D.admin) h += '<div class="a3-chips li-tabs"><button class="a3-chip' + (LI.tab === 'nv' ? ' on' : '') + '" data-li="tab" data-t="nv">NV đăng ký OFF</button><button class="a3-chip' + (LI.tab === 'pg' ? ' on' : '') + '" data-li="tab" data-t="pg">PG chọn ca</button></div>';
    h += LI.tab === 'pg' ? liPg(D) : liNv(D);
    LI.s.body.innerHTML = h;
    LI.s.body.scrollTop = sc;
  }
  function liWhoSel(list, lab) {
    return '<label class="a3-lb" for="liWho">' + lab + '</label><select class="a3-in" id="liWho"><option value="">— Chọn —</option>' + list.map(n => '<option' + (n === LI.who ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select>';
  }
  function liNv(D) {
    const open = D.now < D.nvLock || D.admin, me = D.admin ? LI.who : D.me, O = D.off || { max: 1, moc: 100 }, pt = n => O.pt ? (O.pt[n] == null ? ' · chưa có số' : ' · ' + O.pt[n] + '%') : '';
    let h = '<div class="a3c">' + lockTxt(D.nvLock, D.now) + '<p class="a3-mu" style="margin:8px 0 0">Mỗi tuần chọn <b>tối đa 1 ngày OFF</b>, mỗi ngày tối đa ' + O.max + ' bạn. Không chọn = đi làm bình thường.</p>' +
      (D.admin ? '<p class="a3-mu" style="margin:6px 0 0">Doanh thu dự kiến từ ' + O.moc + '% được OFF luôn và được ưu tiên dù đăng ký sau. Dưới ' + O.moc + '% chờ bạn duyệt.</p>'
        : O.top == null ? '' : '<p style="margin:8px 0 0;font-size:14px;font-weight:700;line-height:1.5;color:' + (O.top ? 'var(--a-green)' : '#B45309') + '">Doanh thu dự kiến của bạn: ' + (O.p == null ? 'chưa có số' : O.p + '%') + '. ' + (O.top ? 'Bạn được chọn ngày OFF, không cần duyệt.' : 'Dưới ' + O.moc + '% nên đăng ký xong phải chờ quản lý duyệt.') + '</p>') + '</div>';
    if (D.isPg && !D.admin) return h + '<div class="a3-empty">Bạn là PG: chọn ca ở phần PG.</div>';
    if (D.admin) h += '<div class="a3c">' + liWhoSel(D.nv, 'Đăng ký thay cho') + '</div>';
    if (me) {
      const mine = D.busy.filter(x => x.name === me)[0];
      h += '<div class="a3c"><b>' + (D.admin ? esc(me) : 'Ngày OFF của tôi') + '</b><div class="li-off">' +
        D.days.map(dd => { const on = mine && mine.day === dd.d, n = D.busy.filter(x => x.day === dd.d && x.name !== me).length, het = !on && (O.chan || []).indexOf(dd.d) >= 0;
          return '<button class="li-o' + (on ? ' on' : '') + '" data-li="off" data-d="' + dd.d + '"' + (open && !het ? '' : ' disabled') + '><b>' + esc(dd.l.split(' ')[0]) + '</b><span>' + esc(dd.l.split(' ')[1]) + '</span><i>' + (on ? (mine.st ? 'OFF' : 'Chờ') : het ? 'Hết' : n ? n + ' bạn' : '') + '</i></button>'; }).join('') +
        '</div><p class="a3-mu" style="margin:8px 0 0">Chạm 1 ngày để chọn OFF, chạm lại để bỏ.</p></div>';
    }
    h += '<div class="a3c"' + (D.busy.length ? ' data-cp="Lịch OFF|T2 ' + ldm(D.days[0].d) + ' → CN ' + ldm(D.days[6].d) + '"' : '') + '><b>Lịch OFF · Cả siêu thị</b>' + (D.busy.length ? D.busy.map(x => { const dd = D.days.filter(y => y.d === x.day)[0]; return '<div class="li-r"><span class="ca-c OFF">' + esc(dd ? dd.l : x.day) + '</span><b style="flex:1;min-width:0">' + esc(x.name) + '<small class="a3-mu" style="font-weight:600">' + pt(x.name) + (x.st ? '' : ' · chờ duyệt') + '</small></b>' + (D.admin && !x.st ? '<button class="a3-btn sec sm" data-li="offno" data-n="' + esc(x.name) + '">Từ chối</button><button class="a3-btn sm" data-li="offok" data-n="' + esc(x.name) + '">Duyệt</button>' : '') + '</div>'; }).join('') : '<div class="a3-mu" style="margin-top:6px">Chưa ai đăng ký OFF.</div>') + '</div>';
    return h;
  }
  /** Ngày này nếu chỉ còn mình chưa chọn mà ca sáng/tối đang trống → chỉ được chọn ca bù */
  function liAllowed(D, name, day) {
    const all = 'S,C,G,OFF,ST'.split(',');
    if (D.admin) return all;
    const others = D.pgs.map(p => p.name).filter(n => n !== name);
    if (others.some(n => !(D.pg[n] || {})[day])) return all;
    const ks = others.map(n => D.pg[n][day]);
    const s = ks.some(k => k === 'S' || k === 'G'), t = ks.some(k => k === 'C' || k === 'G');
    return s && t ? all : !s && !t ? ['G'] : !s ? ['S', 'G'] : ['C', 'G'];
  }
  function liCover(D, day) {
    const ks = D.pgs.map(p => [p.name, (D.pg[p.name] || {})[day]]);
    const S1 = ks.filter(x => x[1] === 'S' || x[1] === 'G').map(x => x[0]), C1 = ks.filter(x => x[1] === 'C' || x[1] === 'G').map(x => x[0]);
    return { S1, C1, all: ks.every(x => x[1]) };
  }
  function liPg(D) {
    const open = D.now < D.pgLock;
    let h = '<div class="a3c">' + lockTxt(D.pgLock, D.now) + '<p class="a3-mu" style="margin:8px 0 0">Mỗi ngày phải có PG <b>ca sáng</b> và <b>ca tối</b> (Gãy tính cả 2, ST khác tính là vắng). Người chọn cuối của ngày đang trống ca chỉ được chọn ca còn thiếu. OFF không giới hạn.</p></div>';
    if (!D.pgs.length) return h + '<div class="a3-empty">' + ic('users') + 'ADMIN chưa đánh dấu PG (Quản trị › Lịch làm việc · Cài đặt).</div>';
    const me = D.admin ? LI.who : (D.isPg ? D.me : '');
    if (D.admin) h += '<div class="a3c">' + liWhoSel(D.pgs.map(p => p.name), 'Xếp ca cho PG') + '</div>';
    if (me) {
      const cf = D.pgs.filter(p => p.name === me)[0] || {}, hd = D.hDef || {}, hr = { S: cf.hS || hd.hS, C: cf.hC || hd.hC, G: cf.hG || hd.hG }, rq = (D.hreq || {})[me];
      h += '<div class="a3c"><b>' + esc(me) + (cf.brand ? ' · ' + esc(cf.brand) : '') + '</b><div class="a3-mu" style="margin-bottom:6px">' + ['S', 'C', 'G'].filter(k => hr[k]).map(k => D.pgk[k] + ' ' + esc(hr[k])).join(' · ') + '</div>' +
        (D.admin ? '' : rq ? '<div class="li-rq">⏳ Đang chờ duyệt giờ mới: ' + esc([rq.hS && 'Sáng ' + rq.hS, rq.hC && 'Chiều ' + rq.hC, rq.hG && 'Gãy ' + rq.hG].filter(Boolean).join(' · ')) + ' <button class="a3-btn sec sm" data-li="hcancel">Huỷ</button></div>'
          : LI.hEdit ? '<div class="li-cfi" style="margin-bottom:8px"><input class="a3-in" id="lhS" placeholder="Giờ Sáng" value="' + esc(hr.S || '') + '"><input class="a3-in" id="lhC" placeholder="Giờ Chiều" value="' + esc(hr.C || '') + '"><input class="a3-in" id="lhG" placeholder="Giờ Gãy" value="' + esc(hr.G || '') + '"><button class="a3-btn sm" data-li="hsend">Gửi duyệt</button></div>'
          : '<button class="a3-btn sec sm" data-li="hedit" style="margin-bottom:6px">' + ic('clock') + 'Xin đổi giờ ca</button>') +
        '<div class="li-h7">' + D.days.map(dd => {
          const cur = (D.pg[me] || {})[dd.d] || '', al = liAllowed(D, me, dd.d), cv = liCover(D, dd.d), lk = !open && !D.admin;
          const miss = !cv.S1.length && !cv.C1.length ? 'Thiếu S+T' : !cv.S1.length ? 'Thiếu S' : !cv.C1.length ? 'Thiếu T' : '';
          return '<div><b>' + esc(dd.l.split(' ')[0]) + '</b><small>' + esc((dd.l.split(' ')[1] || '').slice(0, 5)) + '</small>' +
            '<select class="' + cur + '" data-lisel="' + dd.d + '" aria-label="Ca ' + esc(dd.l) + '"' + (lk ? ' disabled' : '') + '><option value="">—</option>' +
            Object.keys(D.pgk).map(k => '<option value="' + k + '"' + (cur === k ? ' selected' : '') + (al.indexOf(k) < 0 && cur !== k ? ' disabled' : '') + '>' + (k === 'ST' ? 'ST' : D.pgk[k]) + '</option>').join('') + '</select><em>' + miss + '</em></div>';
        }).join('') + '</div><p class="a3-mu" style="margin:6px 0 0;font-size:12px">Chạm ô dưới mỗi ngày để chọn ca · "Thiếu S/T" = ngày đó chưa có PG sáng/tối.</p></div>';
    }
    // bảng tổng hợp PG × ngày
    const AB = { S: 'S', C: 'C', G: 'G', OFF: '–', ST: 'ST' }, CL = { S: 'SANG', C: 'TOI', G: 'GAY', OFF: 'OFF', ST: 'OFF' };
    h += '<div class="a3c" style="padding:12px 8px 10px;overflow-x:auto" data-cp="Lịch PG|T2 ' + ldm(D.days[0].d) + ' → CN ' + ldm(D.days[6].d) + '"><h3 class="ca-h">Bảng ca PG<small>' + D.pgs.length + ' bạn</small></h3><table class="ca-t"><thead><tr><th></th>' + D.days.map(dd => '<th>' + esc(dd.l.split(' ')[0]) + '<br><b>' + (+dd.d.slice(8, 10)) + '</b></th>').join('') + '</tr></thead><tbody>' +
      D.pgs.map(p => '<tr class="' + (p.name === D.me ? 'me' : '') + '"><td>' + esc(p.name) + '</td>' + D.days.map(dd => { const k = (D.pg[p.name] || {})[dd.d]; return '<td>' + (k ? '<span class="ca-c ' + CL[k] + '">' + AB[k] + '</span>' : '<span class="ca-c li-e">?</span>') + '</td>'; }).join('') + '</tr>').join('') +
      '<tr><td>Đủ ca</td>' + D.days.map(dd => { const c = liCover(D, dd.d), ok = c.S1.length && c.C1.length; return '<td><span class="ca-c ' + (ok ? 'DUP' : 'li-bad') + '">' + (ok ? '✓' : !c.S1.length && !c.C1.length ? 'S+T' : !c.S1.length ? 'S' : 'T') + '</span></td>'; }).join('') + '</tr>' +
      '</tbody></table><p class="a3-mu" style="margin:4px">S sáng · C chiều · G gãy · – OFF · ST siêu thị khác · ? chưa chọn · dòng cuối đỏ = còn thiếu ca</p></div>';
    // lịch chính thức từ MWG (nếu có)
    if (D.mwg && D.mwg.length) h += '<p class="a3-mu" style="margin:4px 6px">📥 Đã có lịch MWG ' + D.mwg.length + ' người cho tuần này (xem ở Ca của tôi / Cả nhóm).</p>';
    return h;
  }
  async function liPost(path, data) {
    LI.busy = true;
    try { const r = await J(path, Object.assign({ week: LI.week }, D2who(), data)); LI.d = r; liDraw(); buzz(10); }
    catch (e) { toast(e.message, 'err'); liLoad(true); }
    finally { LI.busy = false; }
  }
  const D2who = () => LI.d && LI.d.admin && LI.who ? { name: LI.who } : {};
  async function liClick(e) {
    const a = e.target.closest('[data-li]'); if (!a || a.disabled) return;
    const D = LI.d, t = a.dataset.li;
    if (t === 'wk') { LI.week = addDaysC(LI.week, +a.dataset.n); LI.d = null; return liLoad(true); }
    if (t === 'tab') { LI.tab = a.dataset.t; LI.who = ''; const w = LI.tab === 'pg' ? D.pgOpen : D.nvOpen; if (w !== LI.week) { LI.week = w; return liLoad(true); } return liDraw(); }
    if ((t === 'off' || t === 'pg') && D.admin && !LI.who) return toast('Chọn tên người trước', 'err');
    if (t === 'off') {
      const me = D.admin ? LI.who : D.me, mine = D.busy.filter(x => x.name === me)[0];
      return liPost('/api/lich/busy', mine && mine.day === a.dataset.d ? { clear: 1 } : { day: a.dataset.d });
    }
    if (t === 'offok' || t === 'offno') return liPost('/api/lich/offok', { name: a.dataset.n, ok: t === 'offok' });
    if (t === 'hedit') { LI.hEdit = 1; return liDraw(); }
    if (t === 'hsend' || t === 'hcancel') {
      const v = t === 'hcancel' ? { cancel: 1 } : { hS: $v('lhS'), hC: $v('lhC'), hG: $v('lhG') };
      LI.busy = true;
      try { await J('/api/lich/hreq', v); LI.hEdit = 0; toast(t === 'hcancel' ? 'Đã huỷ yêu cầu' : 'Đã gửi, chờ quản lý duyệt'); } catch (er) { toast(er.message, 'err'); }
      LI.busy = false; return liLoad(true);
    }
    if (t === 'pg') {
      const me = D.admin ? LI.who : D.me, cur = (D.pg[me] || {})[a.dataset.d];
      return liPost('/api/lich/pg', { day: a.dataset.d, kind: cur === a.dataset.k ? '' : a.dataset.k });
    }
  }
  const $v = id => { const e = LI.s && LI.s.body.querySelector('#' + id); return e ? e.value.trim() : ''; };
  function addDaysC(d, n) { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }

  /** Quản trị › Lịch làm việc · Cài đặt: đánh dấu PG + giờ ca · nút gửi lịch MWG (Tampermonkey) */
  async function lichCfgSheet() {
    const s = sheet({ title: 'Lịch làm việc · Cài đặt', html: '<div class="sk" style="height:300px"></div>' });
    let C;
    const draw = () => {
      const pg = C.cfg;
      s.body.innerHTML = '<div class="a3c"><b>📤 Lấy lịch từ trang Phân ca MWG</b><ol class="li-ol">' +
        '<li>Trên máy tính (Chrome), cài tiện ích <b>Tampermonkey</b> từ Chrome Web Store.</li>' +
        '<li>Mở link cài nút bên dưới bằng Chrome đó → bấm <b>Install</b>.</li>' +
        '<li>Vào office.thegioididong.com › Quản lý phân ca, bấm <b>Xem</b> tuần cần gửi → bấm nút <b>Gửi lên app 58250</b> góc phải dưới. Muốn máy tự xếp hết: để trang này mở, vào app › Xếp ca tự động, bấm <b>Cập nhật lên MWG</b>.</li></ol>' +
        '<input class="a3-in" id="lcUrl" readonly value="' + esc(C.install) + '">' +
        '<div class="a3-row" style="gap:8px;margin-top:8px"><button class="a3-btn sm f1" data-lc="copy">' + ic('check') + 'Chép link</button><button class="a3-btn sec sm" data-lc="renew">Đổi link</button></div>' +
        '<p class="a3-mu" style="margin:8px 0 0">Link có mã riêng, đừng gửi ra ngoài. "Đổi link" = link cũ hết dùng, phải cài lại.</p></div>' +
        (Object.keys(C.hreq || {}).length ? '<div class="a3c"><b>🕘 PG xin đổi giờ ca</b>' + Object.keys(C.hreq).map(n => { const r = C.hreq[n]; return '<div class="li-cf" data-n="' + esc(n) + '"><b>' + esc(n) + '</b><div class="a3-mu">' + esc([r.hS && 'Sáng ' + r.hS, r.hC && 'Chiều ' + r.hC, r.hG && 'Gãy ' + r.hG].filter(Boolean).join(' · ')) + '</div><div class="a3-row" style="gap:8px;margin-top:6px"><button class="a3-btn sm f1" data-lc="hok">Duyệt</button><button class="a3-btn sec sm" data-lc="hno">Từ chối</button></div></div>'; }).join('') + '</div>' : '') +
        '<div class="a3c"><b>Giờ ca chung của PG</b><p class="a3-mu" style="margin:2px 0 8px">Dùng cho PG chưa có giờ riêng.</p><div class="li-cfi" id="lcDef"><input class="a3-in" data-f="hS" placeholder="Sáng" value="' + esc(C.hDef.hS) + '"><input class="a3-in" data-f="hC" placeholder="Chiều" value="' + esc(C.hDef.hC) + '"><input class="a3-in" data-f="hG" placeholder="Gãy" value="' + esc(C.hDef.hG) + '"><button class="a3-btn sm" data-lc="def">Lưu</button></div></div>' +
        '<div class="a3c"><b>📄 Lấy lịch PG từ Sheet</b><p class="a3-mu" style="margin:2px 0 8px">Đọc tab PG của "1896 - LAYOUT" (tuần đang xếp + giờ ca từng PG) và Luu_Tru_PG của "58250 - QL LLV" (các tuần cũ). Ô đã chọn trên Sheet sẽ ghi đè vào app.</p><button class="a3-btn sm" data-lc="sheet">Lấy từ Sheet</button></div>' +
        '<div class="a3c"><b>PG</b><p class="a3-mu" style="margin:2px 0 8px">Bật cho tài khoản là PG, ghi hãng. Giờ riêng để trống = dùng giờ chung.</p>' +
        C.names.map(n => {
          const p = pg[n];
          return '<div class="li-cf' + (p ? ' on' : '') + '" data-n="' + esc(n) + '"><div class="a3-row"><b class="f1">' + esc(n) + '</b><input type="checkbox" class="a3-sw" data-lc="pg"' + (p ? ' checked' : '') + ' aria-label="' + esc(n) + ' là PG"></div>' +
            (p ? '<div class="li-cfi"><input class="a3-in" data-f="brand" placeholder="Hãng" value="' + esc(p.brand) + '"><input class="a3-in" data-f="hS" placeholder="Sáng: ' + esc(C.hDef.hS) + '" value="' + esc(p.hS) + '"><input class="a3-in" data-f="hC" placeholder="Chiều: ' + esc(C.hDef.hC) + '" value="' + esc(p.hC) + '"><input class="a3-in" data-f="hG" placeholder="Gãy: ' + esc(C.hDef.hG) + '" value="' + esc(p.hG) + '"><button class="a3-btn sm" data-lc="save">Lưu</button></div>' : '') + '</div>';
        }).join('') + '</div>';
    };
    const load = async renew => { C = await J('/api/lich/cfg' + (renew ? '?renew=1' : '')); draw(); };
    s.body.addEventListener('click', async e => {
      const a = e.target.closest('[data-lc]'); if (!a) return;
      const row = a.closest('.li-cf'), n = row && row.dataset.n;
      try {
        if (a.dataset.lc === 'copy') { try { await navigator.clipboard.writeText(C.install); toast('Đã chép link'); } catch (er) { s.body.querySelector('#lcUrl').select(); toast('Chạm giữ ô link để chép'); } }
        if (a.dataset.lc === 'renew') { if (await window.ask({ icon: '🔗', t: 'Đổi link cài nút?', d: 'Nút đã cài trên máy tính sẽ không gửi được nữa, phải cài lại bằng link mới.', ok: 'Đổi link' })) { await load(true); toast('Đã đổi link'); } }
        if (a.dataset.lc === 'pg') { const r = await J('/api/lich/pgcfg', a.checked ? { name: n } : { name: n, pg: false }); C.cfg = r.cfg; draw(); toast(a.checked ? n + ' là PG' : 'Đã bỏ PG ' + n); }
        if (a.dataset.lc === 'hok' || a.dataset.lc === 'hno') { const r = await J('/api/lich/hok', { name: n, ok: a.dataset.lc === 'hok' }); C.cfg = r.cfg; C.hreq = r.hreq; draw(); toast(a.dataset.lc === 'hok' ? 'Đã duyệt giờ mới cho ' + n : 'Đã từ chối'); }
        if (a.dataset.lc === 'sheet') { a.disabled = true; const r = await J('/api/lich/sheet', {}); a.disabled = false; await load(false); toast('Đã lấy ' + Object.keys(r.weeks).length + ' tuần · giờ ca ' + r.hours + ' PG' + (r.skip.length ? ' · bỏ qua: ' + r.skip.join(', ') : '')); }
        if (a.dataset.lc === 'def') { const v = {}; s.body.querySelectorAll('#lcDef [data-f]').forEach(i => { v[i.dataset.f] = i.value.trim(); }); const r = await J('/api/lich/hdef', v); C.hDef = r.hDef; toast('Đã lưu giờ chung'); }
        if (a.dataset.lc === 'save') {
          const v = {}; row.querySelectorAll('[data-f]').forEach(i => { v[i.dataset.f] = i.value.trim(); });
          const r = await J('/api/lich/pgcfg', Object.assign({ name: n }, v)); C.cfg = r.cfg; toast('Đã lưu ' + n);
        }
      } catch (er) { toast(er.message, 'err'); }
    });
    try { await load(false); } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
  }


  /* ---------------- Vi phạm của tôi + khiếu nại ---------------- */
  const VPN = { n: 0 };
  async function vpCount() { if (lvl() < 2) return; try { const r = await J('/api/vp'); const n = r.pending.length; if (n !== VPN.n) { VPN.n = n; renderCv(); } } catch (e) {} }
  function vpSheet() {
    const st = { m: '', open: 0, d: null };
    const s = sheet({ title: lvl() >= 2 ? 'Vi phạm' : 'Vi phạm của tôi', html: '<div class="sk" style="height:60px"></div><div class="sk" style="height:120px"></div>' });
    const ym = (m, n) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
    const knTag = k => !k ? '' : k.st === 'cho' ? '<span class="vp-k cho">⏳ Đang chờ QL duyệt</span>' : k.st === 'ok' ? '<span class="vp-k ok">✅ Khiếu nại được chấp nhận</span>' : '<span class="vp-k no">❌ Khiếu nại bị từ chối</span>';
    const card = (v, D, showName) => {
      const ty = D.types.filter(t => t.id === v.type)[0] || {};
      return '<div class="a3c vp' + (v.deleted ? ' del' : '') + '"><div class="vp-h"><b>' + esc((ty.icon || '⚠️') + ' ' + (v.label || ty.label || 'Vi phạm')) + '</b><span class="a3-mu">#' + v.id + ' · ' + esc(v.date.slice(8, 10) + '/' + v.date.slice(5, 7)) + (v.time ? ' ' + esc(v.time) : '') + '</span></div>' +
        (showName ? '<div class="vp-n">' + esc(v.staff) + '</div>' : '') +
        '<p class="vp-c">' + esc(v.content) + '</p>' + (v.by ? '<div class="a3-mu">Ghi nhận: ' + esc(v.by) + '</div>' : '') +
        (v.deleted ? '<span class="vp-k ok">Đã huỷ' + (/khiếu nại/i.test(v.deleted) ? ' (khiếu nại)' : '') + '</span>' : '') + knTag(v.kn) +
        (v.kn && v.kn.st === 'cho' && !D.admin ? '<div class="a3-mu" style="margin-top:6px">Lý do: ' + esc(v.kn.reason) + '</div><button class="a3-btn sec sm" data-vp="cancel" data-id="' + v.kn.id + '" style="margin-top:8px">Rút khiếu nại</button>' : '') +
        (v.kn && v.kn.reply ? '<div class="vp-r">QL: ' + esc(v.kn.reply) + '</div>' : '') +
        (!D.admin && !v.deleted && !(v.kn && v.kn.st === 'cho') ? (st.open === v.id ? '<textarea class="a3-ta" id="vpR" maxlength="1000" placeholder="Lý do khiếu nại (VD: hôm đó em đổi ca với…)"></textarea><div class="a3-row" style="gap:8px;margin-top:8px"><button class="a3-btn sm f1" data-vp="send" data-id="' + v.id + '">' + ic('send') + 'Gửi khiếu nại</button><button class="a3-btn sec sm" data-vp="close">Huỷ</button></div>'
          : '<button class="a3-btn sec sm" data-vp="open" data-id="' + v.id + '" style="margin-top:8px">' + ic('msg') + 'Khiếu nại</button>') : '') + '</div>';
    };
    /* biên bản 4 bậc (bienban.js) */
    const dmB = d => d.slice(8, 10) + '/' + d.slice(5, 7), hanB = d => d.slice(11, 16) + ' ngày ' + dmB(d), treB = b => !b.done && Date.parse(b.due.replace(' ', 'T') + ':00+07:00') < Date.now();
    const ttB = b => b.bac === 4 ? 'Quản lý quyết định' : b.done ? 'Đã nộp ' + (b.donet ? b.donet.slice(11, 16) + ' ngày ' + dmB(b.donet) : '') : (treB(b) ? 'Quá hạn ' : 'Chưa nộp, hạn ') + hanB(b.due);
    const bbThe = (b, D) => { const mau = b.bac === 1 ? D.bb.mau.mt : D.bb.mau.kl, o = b.bac === 2 ? 'Khiển trách bằng văn bản' : b.bac === 3 ? 'Khiển trách lần cuối' : '';
      return '<div class="a3c vp bb-c' + (treB(b) ? ' tre' : '') + '" data-bbt="' + b.id + '">' + (D.admin ? '<div class="vp-n">' + esc(b.n) + '</div>' : '') + '<div class="vp-h"><b>' + (b.tre ? 'Nộp trễ: ' : '') + esc(b.t) + '</b><span class="bb-b">Bậc ' + b.bac + '/4</span></div>' +
        '<p class="vp-c">' + esc(b.nd) + '</p><div class="a3-mu">Ghi nhận: ' + esc(b.by) + '</div><div class="bb-h">' + esc(ttB(b)) + '</div>' + (b.f ? '<img class="bb-i" alt="Ảnh biên bản" src="' + esc(thumb(b.f, 600)) + '" data-a3="nimg" data-id="' + esc(b.f) + '">' : '') +
        (D.admin ? '' : (o && !b.done ? '<div class="vp-r">Trong mẫu, đánh dấu ô "' + o + '".</div>' : '') + '<div class="a3-row" style="gap:8px;margin-top:10px"><button type="button" class="a3-btn' + (b.done ? ' sec' : '') + ' f1" data-vp="bb" data-id="' + b.id + '">' + ic('cam') + (b.done ? 'Nộp lại ảnh' : 'Nộp ảnh biên bản') + '</button>' + (mau && !b.done ? '<a class="a3-btn sec" href="' + esc(mau) + '" target="_blank" rel="noopener" style="width:auto;text-decoration:none">Lấy mẫu</a>' : '') + '</div>') + '</div>'; };
    const bbHtml = D => { const L = (D.bb || {}).ds || [], nay = new Date(Date.now() + 252e5).toISOString().slice(0, 10), cho = L.filter(b => !b.done || !D.admin && b.bac < 4 && b.donet.slice(0, 10) === nay).sort((a, b) => a.done - b.done || a.due.localeCompare(b.due)), G = {};
      L.forEach(b => { (G[b.n] = G[b.n] || []).push(b); });   // mới trước
      const bac = (l, tre) => { const x = l.find(b => !!b.tre === tre); return x && !x.het ? x : null; }, H = Object.keys(G).map(n => ({ n, l: G[n], a: bac(G[n], false), t: bac(G[n], true) })).filter(x => x.a || x.t).sort((x, y) => ((y.a || {}).bac || 0) - ((x.a || {}).bac || 0) || ((y.t || {}).bac || 0) - ((x.t || {}).bac || 0));
      return (cho.length ? '<div class="sx"><h2>' + (D.admin ? 'Biên bản chưa nộp (' + cho.length + ')' : 'Biên bản của bạn') + '</h2></div>' + cho.map(b => bbThe(b, D)).join('') : '') +
        (H.length ? '<div class="sx"><h2>' + (D.admin ? 'Đang ở bậc nào' : 'Vi phạm của bạn') + '</h2></div><div class="a3c" style="padding:4px 16px">' + H.map(x => '<details class="bb-g"' + (D.admin ? '' : ' open') + '><summary><span class="f1"><b>' + esc(D.admin ? x.n : (x.a || x.t).t) + '</b><div class="a3-mu">' + esc([x.a && 'Bậc ' + x.a.bac + '/4' + (D.admin ? ': ' + x.a.t : ''), x.t && 'Nộp trễ: bậc ' + x.t.bac + '/4'].filter(Boolean).join(' · ')) + '</div></span>' + ic('chev') + '</summary>' +
          x.l.map(b => '<div class="bb-d">' + (b.f ? '<img alt="Ảnh biên bản" src="' + esc(thumb(b.f, 200)) + '" data-a3="nimg" data-id="' + esc(b.f) + '">' : '') + '<div><b>' + esc(dmB(new Date(b.at + 252e5).toISOString()) + ' · ' + (b.tre ? 'Nộp trễ, ' : '') + b.t) + '</b><br>' + esc(b.nd) + '<br><span class="a3-mu">' + esc(ttB(b)) + '</span></div></div>').join('') + '</details>').join('') + '</div>' : ''); };
    const draw = () => {
      const D = st.d, m = D.m;
      let h = '<div class="li-wk"><button class="a3-btn sec sm" data-vp="m" data-n="-1" aria-label="Tháng trước">‹</button><b>Tháng ' + (+m.slice(5)) + '/' + m.slice(0, 4) + '<small class="a3-mu" style="display:block;font-size:12px">' + D.rows.filter(v => !v.deleted).length + ' vi phạm</small></b><button class="a3-btn sec sm" data-vp="m" data-n="1" aria-label="Tháng sau">›</button></div>';
      if (D.admin && D.pending.length) h += '<div class="sx"><h2>Khiếu nại chờ duyệt (' + D.pending.length + ')</h2></div>' + D.pending.map(k => '<div class="a3c vp kn"><div class="vp-h"><b>' + esc(k.name) + ' · #' + k.vid + '</b><span class="a3-mu">' + esc(when(k.at)) + '</span></div>' +
        (k.v ? '<p class="vp-c">' + esc((k.v.label ? k.v.label + ': ' : '') + k.v.content) + '</p>' : '') + '<div class="vp-r">Lý do: ' + esc(k.reason) + '</div>' +
        '<textarea class="a3-ta" id="kr' + k.id + '" maxlength="1000" placeholder="Trả lời (bắt buộc khi từ chối)"></textarea><div class="a3-row" style="gap:8px;margin-top:8px"><button class="a3-btn sm f1" data-vp="ok" data-id="' + k.id + '">Chấp nhận · huỷ vi phạm</button><button class="a3-btn sec sm" data-vp="no" data-id="' + k.id + '">Từ chối</button></div></div>').join('');
      h = bbHtml(D) + h;
      if (D.admin && D.rows.length) h += '<div class="sx"><h2>Trong tháng</h2></div>';
      h += D.rows.length ? D.rows.map(v => card(v, D, D.admin)).join('') : '<div class="a3-empty">' + ic('check') + (D.admin ? 'Tháng này chưa có vi phạm.' : 'Tháng này bạn không có vi phạm. Tốt lắm!') + '</div>';
      s.body.innerHTML = h;
    };
    const load = async () => { try { st.d = await J('/api/vp' + (st.m ? '?m=' + st.m : '')); st.m = st.d.m; if (st.d.admin) VPN.n = st.d.pending.length; draw(); } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; } };
    s.body.addEventListener('click', async e => {
      const a = e.target.closest('[data-vp]'); if (!a) return;
      const t = a.dataset.vp, id = +a.dataset.id;
      if (t === 'm') { st.m = ym(st.m, +a.dataset.n); return load(); }
      if (t === 'open') { st.open = id; draw(); const ta = s.body.querySelector('#vpR'); if (ta) ta.focus(); return; }
      if (t === 'close') { st.open = 0; return draw(); }
      if (t === 'bb') {
        const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
        i.onchange = async () => {
          if (!i.files[0]) return;
          try { await window.ux438(a, async () => { const f = await window.api('uploadImage', S.me, 'gn', await window.compress(i.files[0], 0, 0, null)); const r = await J('/api/bb/nop', { id, file: f }); if (r.tre) setTimeout(() => toast('Nộp trễ nên phải viết thêm 1 biên bản', 'err'), 900); }, { busy: 'Đang gửi ảnh', ok: 'Đã nộp' }); await load(); if (window.B4 && B4.load) B4.load(); }
          catch (er) { toast(er.message, 'err'); }
        };
        i.click(); return;
      }
      try {
        if (t === 'send') { await J('/api/vp/kn', { vid: id, reason: s.body.querySelector('#vpR').value }); st.open = 0; toast('Đã gửi khiếu nại, chờ quản lý duyệt'); }
        if (t === 'cancel') { if (!(await window.ask({ icon: '📮', t: 'Rút khiếu nại?', ok: 'Rút' }))) return; await J('/api/vp/kn/cancel', { id }); toast('Đã rút khiếu nại'); }
        if (t === 'ok' || t === 'no') { await J('/api/vp/kn/ok', { id, ok: t === 'ok', reply: s.body.querySelector('#kr' + id).value }); toast(t === 'ok' ? 'Đã chấp nhận, vi phạm được huỷ' : 'Đã từ chối'); }
        await load(); renderCv();
      } catch (er) { toast(er.message, 'err'); }
    });
    load();
  }
  /** Bán hàng (PG nhập đơn · ADMIN thống kê + cài đặt): trang pgs.html trong khung */
  function pgSales() { return sheet({ title: 'Bán hàng', frame: '/pgs' }); }
  /* ---------------- CV Leader ---------------- */
  function nhacSheet() {
    if (!S.state) return;
    const h = TK.map(k => {
      const X = teamTask(k), left = X.list.filter(x => x.s.cls === 'late' || x.s.cls === 'open').map(x => x.n);
      return '<div class="a3c"><div class="a3-row"><div class="f1"><b>' + TNAME[k] + '</b><div class="a3-mu">' + (left.length ? left.map(esc).join(', ') : 'Mọi người đã xong hoặc chưa mở') + '</div></div>' +
        (left.length ? '<button class="a3-btn sm" data-a3="nhac" data-k="' + k + '">' + ic('bellR') + 'Nhắc ' + left.length + '</button>' : '<span class="st-pill ok">Ổn</span>') + '</div></div>';
    }).join('');
    sheet({ title: 'Nhắc NV chưa làm', html: h, full: false });
  }
  const G = { to: 'all', pick: [], need: false, urgent: false, img: '', at: '' };
  function giaoSheet(ten) {
    ten = typeof ten === 'string' ? ten : '';   // giao thẳng cho 1 người (từ Hồ sơ nhân viên)
    G.to = ten ? 'pick' : 'all'; G.day = ''; G.pick = []; G.need = false; G.img = '';
    const staff = (S.state && S.state.staff) || [];
    const s = sheet({
      title: 'Giao việc nhanh', html:
        '<div class="a3c"><label class="a3-lb" for="gvT">Việc cần làm</label><input class="a3-in" id="gvT" maxlength="200" placeholder="VD: Dọn kệ tivi khu A">' +
        '<label class="a3-lb" for="gvB">Ghi chú</label><textarea class="a3-ta" id="gvB" maxlength="2000" placeholder="Chi tiết (không bắt buộc)"></textarea>' +
        '<label class="a3-lb">Ngày làm</label><div class="a3-chips" id="gvNgay"><button class="a3-chip on" data-d="0">Hôm nay</button><button class="a3-chip" data-d="1">Ngày mai</button><label class="a3-chip" style="position:relative;overflow:hidden;display:inline-flex;align-items:center"><span id="gvNgayT">Chọn ngày</span><input type="date" id="gvNgayI" aria-label="Chọn ngày" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px"></label></div><div class="a3-mu" id="gvLuc" style="margin-top:6px" hidden></div>' +
        '<label class="a3-lb">Giao cho</label><div class="a3-chips" id="gvTo">' + [['all', 'Tất cả'], ['now', 'Đang trong ca'], ['lam', 'Có ca'], ['sang', 'Ca sáng'], ['toi', 'Ca tối'], ['nv', 'Nhóm NV'], ['pg', 'Nhóm PG'], ['pick', 'Chọn người']].map((x, i) => '<button class="a3-chip' + (i ? '' : ' on') + '" data-to="' + x[0] + '" data-l="' + x[1] + '">' + x[1] + '</button>').join('') + '</div>' +
        '<div class="a3-chips" id="gvCa" style="margin-top:6px"><span class="a3-mu" style="align-self:center">Theo ca <span id="gvCaT">hôm nay</span>:</span>' + [1, 2, 3, 4, 5, 6].map(c => '<button class="a3-chip" data-to="ca' + c + '" data-l="Ca ' + c + '">Ca ' + c + '</button>').join('') + '</div>' +
        '<div class="a3-mu" id="gvWho" style="margin-top:6px"></div>' +
        '<div class="a3-chips" id="gvPick" style="margin-top:8px" hidden>' + staff.map(n => '<button class="a3-chip" data-n="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>' +
        '<label class="a3-lb" for="gvD">Hạn chót (giờ)</label><input class="a3-in" type="time" id="gvD">' +
        '<div class="a3-row" style="margin-top:14px"><div class="f1"><b>Cần ảnh</b><div class="a3-mu">NV phải chụp ảnh khi hoàn tất (lưu Google Drive)</div></div><input type="checkbox" class="a3-sw" id="gvNeed"></div>' +
        '<button class="a3-btn" id="gvGo" style="margin-top:16px">' + ic('send') + 'Giao việc</button></div>'
    });
    const b = s.body;
    let NG = null;
    const who = () => { const g = NG && NG.groups[G.to]; b.querySelector('#gvWho').textContent = G.to === 'pick' || !g ? '' : g.length ? g.length + ' người: ' + g.join(', ') : theoCa() && !NG.hasLich ? 'Chưa có lịch làm ' + tenNgay() + ', chưa biết ai có ca.' : 'Không có ai trong nhóm này.'; };
    const theoCa = () => /^(lam|sang|toi|ca\d)$/.test(G.to), nay = () => vnDate(), mai = () => vnDate(Date.now() + 864e5);
    const tenNgay = () => !G.day ? 'hôm nay' : G.day === mai() ? 'ngày mai' : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(G.day + 'T00:00Z').getUTCDay()] + ' ' + G.day.slice(8) + '/' + G.day.slice(5, 7);
    if (ten) { b.querySelectorAll('#gvTo .a3-chip').forEach(x => x.classList.toggle('on', x.dataset.to === 'pick')); b.querySelector('#gvPick').hidden = false; b.querySelectorAll('#gvPick [data-n]').forEach(x => x.classList.toggle('on', x.dataset.n === ten)); }
    const tai = () => { const d = G.day; J('/api/ngroups' + (d ? '?d=' + d : '')).then(r => { if (d !== G.day) return; NG = r; b.querySelectorAll('#gvTo [data-to], #gvCa [data-to]').forEach(c => { const g = r.groups[c.dataset.to]; if (g) c.textContent = c.dataset.l + ' · ' + g.length; }); who(); }).catch(() => {}); };
    tai();
    const chon = to => { G.to = to; b.querySelectorAll('#gvTo .a3-chip, #gvCa .a3-chip').forEach(x => x.classList.toggle('on', x.dataset.to === to)); b.querySelector('#gvPick').hidden = to !== 'pick'; who(); };
    const pick = e => { const c = e.target.closest('[data-to]'); if (c) chon(c.dataset.to); };
    // Hạn chót chỉ có giờ, tính theo ngày tin tới máy → việc ngày khác phải hẹn 07:00 đúng ngày đó mới gửi, gửi ngay là thành trễ hạn
    const ngay = d => {
      G.day = d === nay() ? '' : d; const k = !G.day ? '0' : G.day === mai() ? '1' : '';
      b.querySelectorAll('#gvNgay .a3-chip').forEach(c => c.classList.toggle('on', (c.dataset.d || '') === k));
      b.querySelector('#gvNgayT').textContent = k ? 'Chọn ngày' : tenNgay(); b.querySelector('#gvCaT').textContent = tenNgay();
      b.querySelector('#gvTo [data-to=now]').hidden = !!G.day;
      const l = b.querySelector('#gvLuc'); l.hidden = !G.day; l.textContent = 'Việc tự tới máy nhân viên lúc 07:00 ' + tenNgay() + '. Muốn huỷ: Tạo thông báo, mục Tin đã hẹn giờ.';
      NG = null; chon(G.day && (G.to === 'all' || G.to === 'now') ? 'lam' : G.to); tai();
    };
    b.querySelector('#gvNgay').onclick = e => { const c = e.target.closest('[data-d]'); if (c) ngay(c.dataset.d === '1' ? mai() : nay()); };
    b.querySelector('#gvNgayI').onclick = e => { e.target.min = nay(); try { e.target.showPicker(); } catch (x) {} };
    b.querySelector('#gvNgayI').onchange = e => { const d = e.target.value; if (!d) return; if (d < nay()) return toast('Ngày này đã qua', 'err'); ngay(d); };
    b.querySelector('#gvTo').onclick = pick; b.querySelector('#gvCa').onclick = pick;
    b.querySelector('#gvPick').onclick = e => { const c = e.target.closest('[data-n]'); if (!c) return; c.classList.toggle('on'); };
    b.querySelector('#gvGo').onclick = () => {
      const title = b.querySelector('#gvT').value.trim(); if (!title) return toast('Nhập việc cần làm', 'err');
      let to = G.to; if (to === 'pick') { to = [...b.querySelectorAll('#gvPick .on')].map(x => x.dataset.n); if (!to.length) return toast('Chọn ít nhất 1 người', 'err'); }
      if (theoCa() && NG && !NG.hasLich) return toast('Chưa có lịch làm ' + tenNgay(), 'err');
      const due = b.querySelector('#gvD').value || '09:00', at = G.day ? Date.parse(G.day + 'T07:00:00+07:00') : 0;
      if (at && due <= '07:00') return toast('Hạn chót phải sau 07:00', 'err');
      if (G.day && at < Date.now() + 120000) return toast('Đã tới ngày này, chọn lại Hôm nay', 'err');
      window.ux438(b.querySelector('#gvGo'), async () => {
        await J('/api/nsend', { title, day: theoCa() ? G.day || nay() : '', at, body: b.querySelector('#gvB').value.trim(), to, due, need_img: b.querySelector('#gvNeed').checked });
      }, { busy: 'Đang giao', ok: at ? 'Đã hẹn' : 'Đã giao' }).then(() => { toast(at ? 'Đã hẹn giao việc 07:00 ' + tenNgay() : 'Đã giao việc'); setTimeout(() => s.close(), 700); loadInbox(); }).catch(e => toast(e.message, 'err'));
    };
  }

  /* ---------------- Thông báo ---------------- */
  const IN = { items: [], seg: '', readId: 0, maxId: 0, loaded: false, shownUrg: {}, v: 0, at: 0, cu: [], con: 0, tu: 0 };
  const AUTO = ['sang', 'chieu', 'vesinh', 'summary', 'rem', 'dangbai', 'tt', 'vp', 'bc', 'cvql', 'err', 'watch', 'test'];
  function autoDone(x) {
    if (x.urgent || x.due) return false;
    if (AUTO.indexOf(x.kind) < 0) return false;
    if (vnDate(x.at) < vnDate()) return true;
    if (['sang', 'chieu', 'vesinh'].indexOf(x.kind) >= 0 && S.state && S.me) { const r = (S.state.records[S.me] || {})[x.kind]; if (r) return true; }
    return x.kind === 'summary' || x.kind === 'test';
  }
  const isDone = x => !!x.done || (x.id <= IN.readId && !x.urgent && !x.due) || autoDone(x) || !!x.mineOnly;
  const isLeaderMine = x => !isAdmin() && x.sender === (ME().name);
  const isMine = x => x.sender && x.sender === (isAdmin() && !ME().ql ? '@admin' : ME().name);
  /** nhe = lượt tự hỏi mỗi phút / mở lại app: gửi kèm số bản đang có, máy chủ báo chưa đổi thì giữ tin cũ. Quản lý, Leader đang mở tab Thông báo hoặc quá 3 phút thì tải đủ (số ✓ / 👁, "Đã xử lý" không nằm trong số bản) */
  async function loadInbox(nhe) {
    try {
      const r = await J('/api/inbox' + (nhe === 1 && IN.v && !(lvl() >= 1 && (S.main === 'tb' || Date.now() - IN.at > 18e4)) ? '?v=' + IN.v : ''));
      const old = IN.maxId;
      if (!r.same) {
        const co = new Set(r.items.map(x => x.id)); if (!IN.cu.length) { IN.con = r.con; IN.tu = r.tu; }
        IN.items = r.items.concat(IN.cu.filter(x => !co.has(x.id))).filter(x => x.kind !== 'chat').sort((a, b) => b.id - a.id); IN.readId = r.readId || 0; IN.loaded = true; IN.v = r.v; IN.at = Date.now();
        IN.maxId = r.items.reduce((m, x) => Math.max(m, x.id), 0);
      }
      if (!r.same && old && IN.maxId > old) IN.items.filter(x => x.id > old && !isMine(x)).reverse().forEach(arrive);
      badge(); if (S.main === 'tb') drawInbox(); else if (S.main === 'cv' && window.VIEC && lvl() < 2) renderCv();
      checkUrgent();
    } catch (e) { if (S.main === 'tb' && !IN.loaded) $('tab-tb').innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
  }
  /** Xem tin cũ hơn: mỗi lần thêm 300 tin, tới 30 ngày. Tin cũ coi như đã đọc */
  const cuNut = () => IN.con ? '<button type="button" class="a3-btn sec sm" data-a3="ncu" style="display:block;margin:14px auto 4px">Xem tin cũ hơn</button>' : '';
  async function tinCu(a) {
    a.disabled = true;
    try {
      const r = await J('/api/inbox?before=' + IN.tu), co = new Set(IN.items.map(x => x.id)), L = r.items.filter(x => !co.has(x.id) && x.kind !== 'chat'); L.forEach(x => { x.seen = x.seen || x.at; });
      IN.cu = IN.cu.concat(L); IN.items = IN.items.concat(L).sort((x, y) => y.id - x.id); IN.con = r.con; IN.tu = r.tu; badge(); drawInbox(); if (!L.length && !r.con) toast('Không còn tin cũ hơn');
    } catch (er) { a.disabled = false; toast(er.message, 'err'); }
  }
  /** Nhóm tin của QL: khan · xl (Cần làm) · bc · tien · chung */
  function qlGrp(x) {
    const hot = !x.ok && ((x.urgent && !x.closed && Date.now() - x.at < 864e5) || ((x.kind === 'err' || x.kind === 'nghi') && Date.now() - x.at < 864e5));
    const chung = x.sender || x.kind === 'msg' || x.kind === 'tb' || x.kind === 'dangbai';
    return hot ? 'khan' : x.loi ? 'xl' : x.kind === 'cvql' || x.kind === 'quy' || x.kind === 'cn' ? 'tien'
      : ['chat', 'vp', 'gn', 'bc', 'lich', 'kk', 'tg', 'lv', 'qst', 'snv', 'bg', 'pbh', 'bot', 'cca', 'jc', 'nm', 'qt', 'ck', 'vtb', 'kh', 'err', 'cham', 'tr'].indexOf(x.kind) >= 0 || /#(pwreq|vp|gn|gopy|lich|chat)/.test(x.url || '') ? 'xl' : chung ? 'chung' : 'bc';
  }
  /** 4.64: quản lý xem 1 thẻ cho các tin cùng khoá (gk do máy chủ gắn, src/gomtin.js). Tin khẩn còn mở đứng trước, không thì tin mới nhất; tin cũ hơn nằm trong x.old */
  const conHot = x => !!x.urgent && !x.closed && !x.ok;
  function qlGop() {
    const M = {}, out = [];
    IN.items.forEach(x => { x.old = null; if (!x.gk) return out.push(x); if (!M[x.gk]) { M[x.gk] = [x]; out.push(M[x.gk]); } else M[x.gk].push(x); });
    return out.map(g => { if (!Array.isArray(g)) return g; const r = g.find(conHot) || g[0], o = g.filter(x => x !== r); r.old = o.length ? o : null; return r; }).sort((a, b) => b.id - a.id);
  }
  /** Chưa đọc với quản lý: việc đã xử lý xong, báo cáo cũ hơn 2 ngày thì thôi */
  const qlMoi = x => !x.seen && !x.mineOnly && !isMine(x) && !x.ok && !(qlGrp(x) === 'bc' && Date.now() - x.at > 2 * 864e5);
  function badge() {   // 4.12: QL chỉ đếm tin Khẩn + Cần làm chưa đọc
    const n = isAdmin() ? qlGop().filter(x => qlMoi(x) && (qlGrp(x) === 'khan' || qlGrp(x) === 'xl')).length : nvViec().n + bietL().filter(x => !x.seen && !x.im).length;
    const b = $('bell58n'); if (b) { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }
    const urg = IN.items.some(x => conHot(x) && (isAdmin() ? !x.seen : !isDone(x)) && !isMine(x) && Date.now() - x.at < 864e5);
    const bb = b && b.closest('button'); if (bb) bb.toggleAttribute('data-urg', urg);
    try { if ('setAppBadge' in navigator) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) {}
  }
  window.__setBadge58 = () => badge();
  /** 4.11: biểu tượng + màu theo loại tin (nhìn là biết loại gì) */
  const KIC = { chat: ['chat', '#0866FF', '#E7F0FF'], msg: ['mega', '#0B1B3F', '#E6EAF2'], tb: ['mega', '#0B1B3F', '#E6EAF2'],
    sang: ['share', '#1F6FEB', '#E8F0FE'], chieu: ['share', '#7C3AED', '#EEE8FD'], dangbai: ['fb', '#1877F2', '#E7F0FF'], vesinh: ['vs', '#0E9F8E', '#DDF7F2'],
    summary: ['chart', '#7C3AED', '#EEE8FD'], bc4: ['chart', '#7C3AED', '#EEE8FD'], tt: ['chart', '#7C3AED', '#EEE8FD'], watch: ['chart', '#7C3AED', '#EEE8FD'], bc: ['clip', '#4F46E5', '#E8E7FD'],
    rem: ['clock', '#D97706', '#FEF1D6'], nhac: ['clock', '#D97706', '#FEF1D6'], vp: ['alert', '#EA580C', '#FFEDD5'], gn: ['alert', '#EA580C', '#FFEDD5'],
    cham: ['clock', '#D97706', '#FEF1D6'], cvql: ['box', '#EA580C', '#FFEDD5'], quy: ['cash', '#16A34A', '#DCFCE7'], err: ['alert', '#E11D48', '#FFE4E6'], lich: ['ca', '#7C3AED', '#EEE8FD'],
    nghi: ['bed', '#475569', '#E2E8F0'], pgs: ['cart', '#DB2777', '#FCE4EF'], dk: ['clip', '#0E9F8E', '#DDF7F2'], kk: ['clip', '#0E9F8E', '#DDF7F2'], tg: ['bill', '#7C3AED', '#EDE9FE'], lv: ['live', '#DB2777', '#FCE4EF'], qst: ['cash', '#16A34A', '#DCFCE7'], qt: ['sach', '#1F6FEB', '#E8F0FE'], snv: ['clock', '#D97706', '#FEF1D6'], ck: ['trophy', '#D97706', '#FEF1D6'], cn: ['bill', '#DC2626', '#FEE2E2'], bg: ['bill', '#16A34A', '#DCFCE7'], pbh: ['qt', '#0E7490', '#CFFAFE'], bot: ['clip', '#16A34A', '#DCFCE7'], vtb: ['send', '#1F6FEB', '#E8F0FE'], kh: ['clip', '#0B1B3F', '#E6EAF2'], cca: ['lock', '#0B1B3F', '#E6EAF2'], jc: ['jc', '#EA580C', '#FFEDD5'], nm: ['home', '#0E9F8E', '#DDF7F2'] };
  const kcOf = x => conHot(x) ? ['alert', '#E11D48', '#FFE4E6'] : KIC[x.kind] || (x.due ? ['clip', '#EA580C', '#FFEDD5'] : x.sender ? ['mega', '#0B1B3F', '#E6EAF2'] : ['tb', '#1F6FEB', '#E8F0FE']);
  /** Công nợ: mỗi đơn 1 dòng "Huy · 6.900.000đ · …688575", đơn hết nợ ghi rõ tình trạng */
  const cnlHtml = x => '<div class="nt-cn">' + x.cnl.slice(0, 6).map(v => '<div class="' + (v.mo ? '' : 'x') + '"><b>' + esc(v.nv || 'Chưa rõ NV') + '</b><b class="s">' + Number(v.no || 0).toLocaleString('vi-VN') + 'đ</b><small>' + esc(v.mo ? 'đơn …' + v.ma.slice(-6) : v.t) + '</small></div>').join('') + (x.cnl.length > 6 ? '<small>và ' + (x.cnl.length - 6) + ' đơn nữa</small>' : '') + '</div>';
  /** 4.82: thẻ "N bạn chưa chấm công": từng bạn đã chấm chưa, tin nhắc riêng đã đọc chưa */
  const chlHtml = x => '<div class="nt-cn">' + x.chl.map(v => { const t = v.t && window.NTH ? NTH.dong(v.t)[0] : ''; return '<div class="' + (v.da ? 'x' : '') + '"><b>' + esc(v.nv) + '</b><b class="s">' + esc(v.ca) + '</b><small>' + esc(v.da ? 'Đã chấm công' : v.t ? 'Nhắc ' + String(new Date(v.t.at).getHours()).padStart(2, '0') + ':' + String(new Date(v.t.at).getMinutes()).padStart(2, '0') + ' · ' + t : 'Chưa nhắc bạn này') + '</small></div>'; }).join('') + '</div>';
  /** Nút làm ngay trên thẻ của quản lý */
  function ntNut(x) {
    if (x.ok) return '';
    if (x.gk === 'cvql:don') return '<div class="act"><button type="button" class="a3-btn sec sm" data-a3="ngo" data-id="' + x.id + '">' + ic('send') + 'Gán đơn</button></div>';
    if (x.chl && x.chl.length) {
      const c = x.chl.filter(v => !v.da), nay = c.some(v => v.nay);
      return c.length ? '<div class="act"><button type="button" class="a3-btn sec sm" data-a3="nth" data-n="' + esc(c.length === 1 ? c[0].nv : '') + '">' + ic('eye') + 'Theo dõi tin</button>' + (nay ? '<button type="button" class="a3-btn sm" data-a3="ncc" data-id="' + x.id + '">' + ic('bellR') + 'Nhắc ' + esc(c.length === 1 ? c[0].nv.replace(/\s*\(.*/, '') : c.length + ' bạn') + '</button>' : '') + '</div>' : '';
    }
    if (!x.cnl || !x.cnl.length) return '';
    const n = [...new Set(x.cnl.filter(v => v.mo && v.nv).map(v => v.nv))];
    return '<div class="act"><button type="button" class="a3-btn sec sm" data-a3="ngo" data-id="' + x.id + '">' + ic('bill') + 'Xem đơn</button>' + (n.length ? '<button type="button" class="a3-btn sm" data-a3="ncn" data-id="' + x.id + '">' + ic('bellR') + 'Nhắc ' + esc(n.length === 1 ? n[0].replace(/\s*\(.*/, '') : n.length + ' bạn') + '</button>' : '') + '</div>';
  }
  function ntHtml(x, i) {
    const A = isAdmin(), urg = conHot(x), due = !!x.due, done = isDone(x) && !x.mine;
    const kc = kcOf(x);
    const icn = kc[0];
    const stat = x.stat && x.sender ? '<span class="stat" data-a3="nst" data-id="' + x.id + '">' + ic('check') + x.stat.done + '/' + x.stat.n + ' ' + ic('eye') + x.stat.seen + '/' + x.stat.n + '</span>' : '';
    const mineDone = x.done ? '<span class="tag g">✓ ' + (x.xn ? 'Đã nắm ' : 'Hoàn tất ') + esc(when(x.done)) + '</span>' : '';
    return '<div class="nt' + (urg ? ' uu' : '') + (due ? ' due' : '') + ((A ? qlMoi(x) : !x.seen && !x.mineOnly && !isMine(x)) ? ' new' : '') + (x.ok ? ' okk' : '') + (IN.open === x.id ? ' open' : '') + '" style="--i:' + i + ';--kc:' + kc[1] + ';--kb:' + kc[2] + '" data-a3="nt" data-id="' + x.id + '" role="button" tabindex="0">' +
      '<span class="ni">' + ic(icn) + '</span><h5>' + esc(x.title) + '</h5>' + (x.chl && x.chl.length ? chlHtml(x) : x.cnl && x.cnl.length ? cnlHtml(x) : x.body ? '<p>' + esc(x.body) + '</p>' : '') +
      (x.img && IN.open === x.id ? '<img class="im" alt="Ảnh kèm" src="' + esc(thumb(x.img, 900)) + '" data-a3="nimg" data-id="' + x.img + '">' : '') +
      '<div class="nm"><span>' + esc(when(x.at)) + '</span>' + (x.sender && x.sender !== '@admin' ? '<span>· ' + esc(x.sender) + '</span>' : '') +
      (urg ? '<span class="tag u">KHẨN</span>' : x.ok ? '<span class="tag g">Đã xử lý</span>' : '') + (due ? '<span class="tag d">Hạn ' + esc(x.due) + '</span>' : '') + (x.need_img ? '<span class="tag d">Cần ảnh</span>' : '') + (x.xn && !x.done ? '<span class="tag d">Cần xác nhận</span>' : '') + (x.img && IN.open !== x.id ? '<span>' + ic('img', 'ic') + '</span>' : '') + mineDone + stat + (x.old ? '<button type="button" class="nt-old" data-a3="nold" data-id="' + x.id + '" aria-expanded="' + (IN.more === x.id) + '">' + (IN.more === x.id ? 'Ẩn tin cũ' : '+' + x.old.length + ' tin cũ') + '</button>' : '') + '</div>' +
      (x.old && IN.more === x.id ? '<div class="nt-ol">' + x.old.slice(0, 20).map(y => '<div><small>' + esc(when(y.at)) + '</small>' + esc(y.title) + '</div>').join('') + '</div>' : '') + (A ? ntNut(x) : '') +
      (IN.open === x.id && !isAdmin() && !x.mineOnly && nvLoai(x) !== 'biet' ? '<div class="act">' + (x.done ? '<button class="a3-btn sec sm" data-a3="nundo" data-id="' + x.id + '">Bỏ hoàn tất</button>'
        : '<button class="a3-btn" data-a3="ndone" data-id="' + x.id + '">' + (x.kind === 'cn' ? ic('cam') + 'Mở đơn, nộp bill' : ic(x.need_img ? 'cam' : 'check') + (x.need_img ? 'Chụp ảnh & Hoàn tất' : 'Hoàn tất')) + '</button>') + '</div>' : '') +
      (IN.open === x.id && isAdmin() && urg && !x.closed ? '<div class="act"><button class="a3-btn red sm" data-a3="nclose" data-id="' + x.id + '">Kết thúc tin khẩn</button></div>' : '') + '</div>';
  }
  /* ---------- 4.106: tab Thông báo của nhân viên ---------- */
  const TIN_NHAC = ['nhac', 'sang', 'chieu', 'vesinh', 'summary', 'rem', 'pgs', 'cca'];
  /** can = phải làm ngay (thành 1 dòng trong Cần làm) · nhac = lời nhắc của việc đã có sẵn trong danh sách Cần làm, không hiện lại · biet = để đọc · gui = Leader gửi đi · cu = hết tác dụng */
  function nvLoai(x) {
    if (isLeaderMine(x) || x.mineOnly) return 'gui';
    const nay = vnDate(x.at) === vnDate();
    if (gapUrl(x)) return x.closed || !nay ? 'cu' : 'can';
    if (x.due && !x.closed && x.kind !== 'cn' && Date.now() - x.at < 14 * 864e5) return 'nhac';
    if (x.kind === 'quy' || x.kind === 'cham' || x.kind === 'cvql' || /^capg:/.test(x.lap || '')) return nay ? 'can' : 'cu';
    if (x.kind === 'cn') return 'nhac';
    if (x.xn && !x.done && !x.closed && Date.now() - x.at < 7 * 864e5) return 'can';   // tin quan trọng: phải bấm Đã nắm, bấm rồi thì nằm ở Để biết để xem lại
    if (x.urgent && !x.closed && Date.now() - x.at < 864e5 || x.need_img && !x.closed) return 'can';
    return x.lap || TIN_NHAC.indexOf(x.kind) >= 0 ? 'nhac' : 'biet';
  }
  /** Khoá thôi nhắc của 1 việc (cột lap của tin đã nhắc trong ngày), chưa nhắc lần nào thì không có */
  function lapViec(k) {
    const t = vnDate(), m = /^(dk|cca|kk|sn|bg|tg|lv)(.+)$/.exec(k), p = TK.indexOf(k) >= 0 ? 'cv:' + k + ':' + t : k === 'pgd' ? 'pgs:' + t : k === 'jc' ? 'jc:' + t : /^nm/.test(k) ? 'nm:' + t : k === 'phep' || k === 'pbh' ? k + ':' : /^tr(0|1|g)$/.test(k) ? 'tr:' + t : m ? ({ sn: 'snv' }[m[1]] || m[1]) + ':' + m[2] : '';
    if (!p) return ''; const L = IN.items.flatMap(x => String(x.lap || '').split('|'));
    return L.find(l => l === p || l.indexOf(p.replace(/:?$/, ':')) === 0) || '';
  }
  const VK = { tiktok: 'tiktok', pgd: 'pgs', nt: 'bot', ckn: 'ck', kem: 'ck', sn: 'snv', bb: 'gn', qs: 'qst', phep: 'lich', tr: 'tr', td: 'tr', rs: 'rs' };
  function vkOf(k) {
    const g = TK.indexOf(k) >= 0 ? k : ['ckn', 'kem', 'pgd', 'phep', 'pbh', 'cca', 'nt', 'sn', 'qs', 'tr', 'td', 'rs', 'dk', 'cn', 'jc', 'nm', 'qt', 'ck', 'gn', 'bb', 'kk', 'bg', 'tg', 'lv'].find(p => k.indexOf(p) === 0) || '';
    return g === 'tiktok' ? ['ttb', '#0B1B3F', '#E6EAF2'] : g === 'vesinh' ? ['cam', '#0E9F8E', '#DDF7F2'] : g === 'rs' || g === 'tr' || g === 'td' ? [g === 'rs' ? 'rs' : 'tr', '#1F6FEB', '#E8F0FE'] : KIC[VK[g] || g] || ['clip', '#1F6FEB', '#E8F0FE'];
  }
  /** Chữ nút ngắn từ chữ nút lớn của trang Hôm nay */
  const nutNgan = l => { l = String(l || ''); return l.length <= 9 ? l : /^Nộp ảnh/.test(l) ? 'Nộp ảnh' : /^Gửi link/.test(l) ? 'Gửi link' : /^Gửi/.test(l) ? 'Gửi' : /^Chụp/.test(l) ? 'Chụp ảnh' : /^Chốt/.test(l) ? 'Chốt số' : /^Chọn/.test(l) ? 'Chọn' : /^Gọi/.test(l) ? 'Gọi' : /^(Báo|Hoàn)/.test(l) ? 'Xong' : 'Mở'; };
  function nvViec() {
    let o = { tre: [], nay: [], xong: [], tai: true }; try { if (window.VIEC && hasS() && S.state) o = VIEC.gom(); } catch (e) { console.warn('viec', e); }
    const N = IN.items.filter(x => nvLoai(x) === 'can'), can = N.filter(x => !x.done), gap = can.filter(gapUrl).map(x => (/#share=(\w+)/.exec(x.url) || [])[1]), bo = x => gap.indexOf(x.k) < 0;
    return { can, tre: o.tre.filter(bo), nay: o.nay.filter(bo), xong: o.xong, xongN: N.filter(x => x.done && vnDate(x.done) === vnDate()), tai: o.tai, off: o.off, n: can.length + o.tre.filter(bo).length + o.nay.filter(x => bo(x) && !x.cho).length };
  }
  const tn6 = (kc, cl, at, t, s, nut, them) => '<div class="tn6-r ' + cl + '" ' + at + ' style="--kc:' + kc[1] + ';--kb:' + kc[2] + '"><span class="ni">' + ic(kc[0]) + '</span><div class="tn6-t"><b>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + (them || '') + '</div>' + (nut || '') + '</div>';
  function nvCanHtml() {
    const o = nvViec(), hm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    const tin = x => {
      const gap = gapUrl(x), lich = /^capg:/.test(x.lap || ''), mo = IN.open === x.id, d0 = String(x.body || '').split('\n')[0];
      const doc = x.xn && !mo && (x.body || x.img);   // có nội dung thì mở ra đọc trước, đọc xong mới có nút Đã nắm
      const nut = doc ? '<button type="button" class="tn6-n tn6-doc" data-a3="nt" data-id="' + x.id + '">Đọc tin</button>' : '<button type="button" class="tn6-n" data-a3="' + (gap || lich ? 'ngo' : 'ndone') + '" data-id="' + x.id + '">' + (gap ? 'Nộp ảnh' : lich ? 'Chọn ca' : x.need_img ? 'Chụp ảnh' : x.kind === 'quy' ? 'Đã nộp' : x.kind === 'cham' ? 'Đã chấm' : x.kind === 'cvql' ? 'Đã nhận' : x.xn ? 'Đã nắm' : 'Xong') + '</button>';
      return tn6(gap ? ['alert', '#E11D48', '#FFE4E6'] : KIC[x.kind] || kcOf(x), x.kind === 'cvql' || lich ? '' : 'g', 'data-a3="nt" data-id="' + x.id + '" role="button" tabindex="0"', gap ? 'Bài gấp: ' + (d0 || 'share ngay') : x.title, mo ? '' : gap ? 'Share trước ' + x.due : x.xn ? 'Tin quan trọng, đọc rồi bấm Đã nắm' : d0, nut, mo ? (x.body ? '<p>' + esc(x.body) + '</p>' : '') + (x.img ? '<img alt="Ảnh kèm" style="width:100%;margin-top:8px;border-radius:12px" src="' + esc(thumb(x.img, 900)) + '" data-a3="nimg" data-id="' + x.img + '">' : '') : '');
    };
    const viec = x => { const tre = x.tre, h = x.ca ? 'Trong hôm nay' : hm(x.ms), khac = vnDate(x.ms) !== vnDate();
      return tn6(vkOf(x.k), tre ? 'g' : '', x.a + ' data-vk="' + esc(x.k) + '" role="button" tabindex="0"', x.t, tre ? 'Trễ hạn ' + (khac ? vnDate(x.ms).slice(8) + '/' + vnDate(x.ms).slice(5, 7) : h) : x.cho ? 'Mở lúc ' + x.cho + ', hạn ' + h : x.ca ? x.s || h : (x.bd ? 'Lúc ' : 'Hạn ') + h, x.cho ? '' : '<button type="button" class="tn6-n" ' + (x.b || x.a) + '>' + esc(nutNgan(x.l)) + '</button>'); };
    const do_ = o.can.filter(x => x.kind !== 'cvql' && !/^capg:/.test(x.lap || '')), kh = o.can.filter(x => do_.indexOf(x) < 0), G = do_.map(tin).concat(o.tre.map(viec)), H = kh.map(tin).concat(o.nay.map(viec)), X = o.xong.map(x => [x.t, x.xong]).concat(o.xongN.map(x => [x.title, hm(x.done)]));
    if (o.tai && window.B4 && !IN.b4) { IN.b4 = 1; B4.load(); }
    return (G.length ? '<div class="tn6">' + G.join('') + '</div>' : '') + (H.length ? '<div class="tn6-g">Hôm nay</div><div class="tn6">' + H.join('') + '</div>' : '') + (o.tai ? '<div class="sk" style="height:66px"></div>' : '') +
      (!G.length && !H.length && !o.tai ? '<div class="a3-empty">' + ic('check') + (o.off ? 'Hôm nay bạn nghỉ, không có việc nào.' : X.length ? 'Xong hết việc hôm nay. Tuyệt vời!' : 'Chưa có việc nào cần làm.') + '</div>' : '') +
      (X.length ? '<div class="tn6-g">Đã xong hôm nay · ' + X.length + '</div><div class="tn6">' + X.map(x => tn6(['check', '#16A34A', '#DCFCE7'], 'x', '', x[0], /^\d/.test(x[1]) ? 'Xong ' + x[1] : '')).join('') + '</div>' : '');
  }
  const bietL = () => { let mai = 0; return IN.items.filter(x => nvLoai(x) === 'biet' && !(x.title === 'Ngày mai của bạn' && (vnDate(x.at) !== vnDate() || mai++))); };
  function nvBietHtml(L) {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime(); let cur = '', h = '';
    L.slice(0, IN.cu.length ? 400 : 80).forEach((x, i) => {
      const g = x.at >= t0 ? 'Hôm nay' : x.at >= t0 - 864e5 ? 'Hôm qua' : 'Cũ hơn', w = x.sender ? (x.sender === '@admin' ? 'Quản lý' : x.sender) + ' · ' + when(x.at) : '';
      if (g !== cur) { h += (cur ? '</div>' : '') + '<div class="tn6-g">' + g + '</div><div class="tn6">'; cur = g; }
      h += IN.open === x.id ? '<div class="tn6-o">' + ntHtml(x, i) + '</div>' : tn6(kcOf(x), !x.seen && !x.im ? 'm' : '', 'data-a3="nt" data-id="' + x.id + '" role="button" tabindex="0"', x.title, w || String(x.body || '').split('\n')[0] || when(x.at));
    });
    return (h ? h + '</div>' : '<div class="a3-empty">' + ic('tb') + 'Chưa có tin nào.</div>') + cuNut();
  }
  /** Mở danh sách việc = đã thấy lời nhắc của các việc đó; mở Để biết = đã thấy tin không reo. Tin quản lý gửi thì phải bấm vào mới tính là đã đọc */
  function nvXem(tab) {
    if (isAdmin() || !IN.loaded || document.hidden) return;
    const L = IN.items.filter(x => { if (x.seen || x.mineOnly) return false; const l = nvLoai(x); return l === 'nhac' && !x.sender || l === 'cu' || tab === 'todo' && l === 'can' && !x.sender || tab === 'chung' && l === 'biet' && x.im; }); if (!L.length) return;
    const t = Date.now(); L.forEach(x => { x.seen = t; }); J('/api/nseen', { ids: L.map(x => x.id) }).catch(() => {});
  }
  function drawNv(el) {
    const L = lvl() >= 1, segs = [['todo', 'Cần làm'], ['chung', 'Để biết']].concat(L ? [['sent', 'Đã gửi']] : []); if (!segs.some(s => s[0] === IN.seg)) IN.seg = 'todo';
    const B = bietL(), em = { todo: nvViec().n, chung: B.filter(x => !x.seen && !x.im).length }, sw = IN.sw; IN.sw = 0; const y = IN.items.filter(x => nvLoai(x) === 'gui');
    el.innerHTML = '<div class="a3-seg sl" role="tablist"><span class="pill" aria-hidden="true" style="--x:' + (IN.px || 0) + 'px;--w:' + (IN.pw || 0) + 'px"></span>' + segs.map(s => '<button type="button" role="tab" aria-selected="' + (IN.seg === s[0]) + '" data-a3="seg" data-s="' + s[0] + '" class="' + (IN.seg === s[0] ? 'on' : '') + '">' + s[1] + (em[s[0]] ? '<em>' + em[s[0]] + '</em>' : '') + '</button>').join('') + '</div><div class="' + (sw ? 'ntsw' : '') + '" style="--d:' + (IN.dir || 1) + '">' +
      (IN.seg === 'todo' ? nvCanHtml() : IN.seg === 'chung' ? nvBietHtml(B) : y.length ? dayGroups(y.slice(0, 120)) : '<div class="a3-empty">' + ic('tb') + 'Chưa gửi tin nào.</div>') + '</div>';
    segPill(el);
    if (IN.seg === 'todo' && window.UXFX) { let co = 0; el.querySelectorAll('.tn6-r[data-vk]').forEach(r => { const l = lapViec(r.dataset.vk); if (!l || IN.tn && IN.tn[l]) return; co = 1; UXFX.swipe(r, 'Thôi nhắc', () => thoiNhac(l)); }); if (co) el.insertAdjacentHTML('beforeend', '<p class="a3-mu" style="text-align:center;font-size:12.5px">Vuốt việc sang trái để app thôi nhắc việc đó</p>'); }
    nvXem(IN.seg);
  }
  async function thoiNhac(l) {
    try { await J('/api/nlap', { lap: l }); } catch (er) { toast(er.message, 'err'); return false; }
    (IN.tn = IN.tn || {})[l] = 1; setTimeout(() => { if (S.main === 'tb') drawInbox(); }, 450);
    UXFX.undoBar(() => 'App thôi nhắc việc này', async () => { try { await J('/api/nlap', { lap: l, undo: 1 }); delete IN.tn[l]; if (S.main === 'tb') drawInbox(); } catch (er) { toast(er.message, 'err'); } });
  }
  let a3grp = () => '';
  function drawInbox() {
    const el = $('tab-tb'); if (!el) return;
    if (!IN.loaded) { el.innerHTML = '<div class="sk" style="height:90px"></div><div class="sk" style="height:90px"></div><div class="sk" style="height:90px"></div>'; return; }
    if (!isAdmin()) return drawNv(el);
    const A = isAdmin(), L = lvl() >= 1, IT = A ? qlGop() : IN.items;
    // Bản 4: chia nhóm. QL: Khẩn · Xử lý · Báo cáo · Tiền & đơn · Tin chung. NV: Việc của tôi · Tin chung · Đã xong
    const chung = x => x.sender || x.kind === 'msg' || x.kind === 'tb' || x.kind === 'dangbai';
    a3grp = x => grp(x);
    // 4.10.0: tin khách (chat) + việc cần duyệt → Cần làm; Báo cáo chỉ còn báo cáo / tổng kết / báo trễ
    const grp = qlGrp;
    const segs = A ? [['khan', 'Khẩn'], ['xl', 'Cần làm'], ['bc', 'Báo cáo'], ['tien', 'Tiền'], ['chung', 'Chung']]
      : [['todo', 'Của tôi'], ['chung', 'Tin chung'], ['done', 'Đã xong']].concat(L ? [['sent', 'Đã gửi']] : []);
    if (!segs.some(s => s[0] === IN.seg)) IN.seg = A ? ((segs.find(g => IT.some(x => grp(x) === g[0] && qlMoi(x))) || segs.find(g => IT.some(x => grp(x) === g[0])) || segs[2])[0]) : segs[0][0];
    const pick = A ? { khan: x => grp(x) === 'khan', xl: x => grp(x) === 'xl', bc: x => grp(x) === 'bc', tien: x => grp(x) === 'tien', chung: x => grp(x) === 'chung' } : {
      todo: x => !isDone(x) && !isLeaderMine(x) && !chung(x), chung: x => !isDone(x) && !isLeaderMine(x) && chung(x), done: x => isDone(x) && !isLeaderMine(x),
      sent: x => isLeaderMine(x)
    };
    const unseen = k => IT.filter(x => pick[k](x) && qlMoi(x)).length;
    const cnt = k => IT.filter(pick[k]).length;
    const list = IT.filter(pick[IN.seg]);
    const sw = IN.sw; IN.sw = 0;
    el.innerHTML = '<div class="a3-seg sl" role="tablist"><span class="pill" aria-hidden="true" style="--x:' + (IN.px || 0) + 'px;--w:' + (IN.pw || 0) + 'px"></span>' + segs.map(s => '<button type="button" role="tab" aria-selected="' + (IN.seg === s[0]) + '" data-a3="seg" data-s="' + s[0] + '" class="' + (IN.seg === s[0] ? 'on' : '') + '">' + s[1] + ((s[0] === 'todo' || s[0] === 'chung') && !A && cnt(s[0]) ? '<em>' + cnt(s[0]) + '</em>' : A && unseen(s[0]) ? (s[0] === 'khan' || s[0] === 'xl' ? '<em>' + unseen(s[0]) + '</em>' : '<i class="dt" role="img" aria-label="Có tin mới"></i>') : '') + '</button>').join('') + '</div>' +
      (list.length ? '<div class="' + (sw ? 'ntsw' : '') + '" style="--d:' + (IN.dir || 1) + '">' + dayGroups(list.slice(0, IN.cu.length ? 900 : 120), A && unseen(IN.seg) ? '<button type="button" class="nt-all" data-a3="nall">' + ic('check') + 'Đã đọc hết</button>' : '') + '</div>' : '<div class="a3-empty">' + ic(IN.seg === 'todo' ? 'check' : 'tb') + (IN.seg === 'todo' ? 'Không còn việc nào cần làm. Tuyệt vời!' : 'Chưa có tin nào.') + '</div>') +
      '<p class="a3-mu" style="text-align:center;font-size:12.5px">' + (!A && (IN.seg === 'todo' || IN.seg === 'chung') && list.some(canSwipe) ? 'Vuốt tin sang trái để Hoàn tất · ' : '') + 'Giữ tin trong 30 ngày</p>' + cuNut();
    segPill(el);
    if (!A && window.UXFX && (IN.seg === 'todo' || IN.seg === 'chung')) el.querySelectorAll('.nt[data-id]').forEach(row => {
      const x = IN.items.filter(y => y.id === +row.dataset.id)[0];
      if (x && canSwipe(x)) UXFX.swipe(row, 'Hoàn tất', () => swipeDone(x));
    });
  }
  /** 4.11 (Lucian #039): viên nền trượt lò xo từ tab cũ sang tab mới */
  function segPill(el) {
    const sg = el.querySelector('.a3-seg.sl'), b = sg && sg.querySelector('button.on'), p = sg && sg.querySelector('.pill'); if (!b) return;
    const go = () => { if (!b.offsetWidth) return; const x = b.offsetLeft, w = b.offsetWidth; if (!IN.pw) { p.style.transition = 'none'; requestAnimationFrame(() => { p.style.transition = ''; }); } p.style.setProperty('--x', x + 'px'); p.style.setProperty('--w', w + 'px'); IN.px = x; IN.pw = w; };
    requestAnimationFrame(go);
  }
  /** 4.10.0: chia tin theo Hôm nay / Hôm qua / Cũ hơn */
  function dayGroups(list, nut) {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime(), t1 = t0 - 864e5;
    let out = '', cur = '';
    list.forEach((x, i) => {
      const g = x.at >= t0 ? 'Hôm nay' : x.at >= t1 ? 'Hôm qua' : 'Cũ hơn';
      if (g !== cur) { out += '<div class="nt-day"><span>' + g + '</span>' + (cur ? '' : nut || '') + '</div>'; cur = g; }
      out += ntHtml(x, i);
    });
    return out;
  }
  /** NV vuốt trái 1 tin (UXFX #071): hoàn tất ngay, thanh Hoàn tác 5 giây gọi /api/nstat undo */
  const canSwipe = x => !x.done && x.kind !== 'cn' && !x.need_img && !x.mineOnly && IN.open !== x.id;
  async function swipeDone(x) {
    try { await J('/api/nstat', { id: x.id, seen: 1, done: 1 }); }
    catch (er) { toast(er.message, 'err'); return false; }
    x.done = Date.now(); x.seen = x.seen || x.done; ting(); buzz(20); badge();
    setTimeout(() => { if (S.main === 'tb') drawInbox(); }, 450);
    UXFX.undoBar(n => n > 1 ? 'tin đã hoàn tất' : 'Đã hoàn tất 1 tin', async () => {
      try { await J('/api/nstat', { id: x.id, undo: 1 }); x.done = null; badge(); if (S.main === 'tb') drawInbox(); } catch (er) { toast(er.message, 'err'); }
    });
  }
  async function markSeen(x) {
    if (x.seen || x.mineOnly) return;
    x.seen = Date.now(); const cu = (x.old || []).filter(y => !y.seen); cu.forEach(y => { y.seen = x.seen; }); badge();
    J('/api/nstat', { id: x.id, seen: 1 }).catch(() => {}); if (cu.length) J('/api/nseen', { ids: cu.map(y => y.id) }).catch(() => {});
  }
  function pickPhoto() {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment';
      i.onchange = () => res(i.files[0] || null); i.click();
    });
  }
  async function doneItem(x, btn) {
    if (x.kind === 'cn') { markSeen(x); openHash(x.url); return; }   // công nợ: phải nộp bill trong màn Công nợ
    let img = '';
    if (x.need_img) {
      const f = await pickPhoto(); if (!f) return;
      img = await window.compress(f, 1600, 0.8);
    }
    const luu = () => J('/api/nstat', { id: x.id, seen: 1, done: 1, img }), nho = btn && btn.classList.contains('vi5-b');   // nút vuông nhỏ trong danh sách việc: không đủ chỗ cho chữ
    if (nho) { btn.disabled = true; btn.classList.add('dg'); try { await luu(); } catch (e) { btn.disabled = false; btn.classList.remove('dg'); throw e; } }
    else await window.ux438(btn, async () => { await luu(); }, { busy: img ? 'Đang gửi ảnh' : 'Đang lưu', ok: 'Đã xong' });
    x.done = Date.now(); x.seen = x.seen || x.done; ting(); buzz(30);
    IN.open = null; badge(); drawInbox(); if (S.main === 'cv') renderCv();
  }
  async function statSheet(id) {
    const s = sheet({ title: 'Ai đã xem / hoàn tất', html: '<div class="sk" style="height:200px"></div>' });
    try {
      const [r] = await Promise.all([J('/api/nstat?id=' + id), loadAv()]);
      const g = (t, a, sub) => '<div class="cv-sec">' + t + ' · ' + a.length + '</div>' + (a.length ? '<div class="pl">' + a.map((p, i) => '<div class="pr" style="--i:' + i + '">' + avHtml(p.name) + '<span class="nm"><b>' + esc(p.name) + '</b><small>' + sub(p) + '</small></span>' +
        (p.files && p.files.length ? '<img src="' + esc(thumb(p.files[0], 200)) + '" alt="Ảnh" data-a3="nimg" data-id="' + esc(p.files[0]) + '" style="width:44px;height:44px;border-radius:10px;object-fit:cover">' : '') + '</div>').join('') + '</div>' : '<p class="a3-mu" style="margin:4px">Không có</p>');
      if (r.doc) r.list.forEach(p => { if (p.seen) p.done = p.done || p.seen; });   // tin chỉ để đọc: đọc là xong
      const no = r.list.filter(p => !p.seen && !p.done), seen = r.list.filter(p => p.seen && !p.done), done = r.list.filter(p => p.done);
      s.body.innerHTML = (no.length + seen.length ? '<button class="a3-btn" data-a3="nrem" data-id="' + id + '">' + ic('bellR') + 'Nhắc lại ' + (no.length + seen.length) + ' người ' + (r.doc ? 'chưa đọc' : r.xn ? 'chưa bấm Đã nắm' : 'chưa xong') + '</button>' : '') +
        (r.urgent && !r.closed && isAdmin() ? '<button class="a3-btn red" style="margin-top:8px" data-a3="nclose" data-id="' + id + '">Kết thúc tin khẩn</button>' : '') +
        g('Chưa xem', no, () => 'Chưa mở tin') + (r.doc ? '' : g('Đã xem' + (r.xn ? ', chưa bấm Đã nắm' : ''), seen, p => 'Xem lúc ' + when(p.seen))) + g(r.doc ? 'Đã đọc' : r.xn ? 'Đã nắm' : 'Đã hoàn tất', done, p => (r.doc ? 'Đọc lúc ' : r.xn ? 'Bấm lúc ' : 'Xong lúc ') + when(p.done));
    } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
  }

  /* đảo thông báo + tin khẩn */
  let islT = 0;
  function arrive(x) {
    if (x.im) return;
    if (isAdmin() && !x.urgent) return island(x);
    if (x.urgent && !isAdmin()) return urgent(x);
    island(x);
  }
  /** Mở tin: có link màn riêng thì mở màn đó, không thì về tab Thông báo và mở đúng tin */
  function islOpen(x) {
    markSeen(x);
    if (/#\w/.test(x.url || '') && openHash(x.url)) return;
    while (SHEETS.length) topSheet().close();
    IN.seg = isAdmin() ? qlGrp(x) : nvLoai(x) === 'biet' ? 'chung' : 'todo'; IN.open = x.id; setTab('tb');
    requestAnimationFrame(() => { const el = document.querySelector('#tab-tb [data-id="' + x.id + '"]'); if (el) el.scrollIntoView({ block: 'center' }); });
  }
  function island(x) {
    let w = document.querySelector('.isl');
    if (!w) { w = document.createElement('div'); w.setAttribute('role', 'status'); document.body.appendChild(w); }
    const kc = kcOf(x), nv = !isAdmin() && !x.mineOnly && !x.done && !x.xn && ['nhac', 'biet'].indexOf(nvLoai(x)) < 0 && !/^\/?#/.test(x.url || '');   // lời nhắc: chạm vào là mở việc, làm xong thì tự hết
    w.className = 'isl' + (x.urgent ? ' uu' : '');
    w.style.setProperty('--kc', kc[1]); w.style.setProperty('--kb', kc[2]); w.style.setProperty('--dy', '0px');
    w.innerHTML = '<span class="ni">' + ic(kc[0]) + '</span><div class="tx"><b></b><small></small></div>' +
      (nv ? '<div class="ib"><button type="button" data-x="done">' + (x.need_img ? 'Chụp ảnh & Hoàn tất' : 'Hoàn tất') + '</button></div>' : '');
    w.querySelector('b').textContent = x.title; w.querySelector('small').textContent = x.body || '';
    requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('on')));
    tone([[1318, 0.12, 0.15], [1760, 0.25, 0.12]]); buzz(20);
    const hide = () => { clearTimeout(islT); w.classList.remove('on', 'drag'); };
    const arm = () => { clearTimeout(islT); islT = setTimeout(hide, 5000); };
    arm();
    let y0 = null, dy = 0, moved = false;
    w.onpointerdown = e => { y0 = e.clientY; dy = 0; moved = false; clearTimeout(islT); };
    w.onpointermove = e => {
      if (y0 == null) return;
      dy = e.clientY - y0;
      if (!moved && Math.abs(dy) > 6) { moved = true; w.classList.add('drag'); try { w.setPointerCapture(e.pointerId); } catch (er) {} }
      if (moved) w.style.setProperty('--dy', (dy < 0 ? dy : dy / 5) + 'px');
    };
    w.onpointerup = w.onpointercancel = () => {
      if (y0 == null) return;
      y0 = null; w.classList.remove('drag');
      if (dy < -24) hide(); else { w.style.setProperty('--dy', '0px'); arm(); }
    };
    w.onclick = e => {
      if (moved) { moved = false; return; }
      hide();
      if (!e.target.closest('[data-x=done]') || x.need_img) return islOpen(x);
      J('/api/nstat', { id: x.id, seen: 1, done: 1 }).then(() => { x.done = Date.now(); ting(); badge(); if (S.main === 'tb') drawInbox(); }).catch(er => toast(er.message, 'err'));
    };
  }
  const gapUrl = x => /#share=/.test(x.url || '');   // tin khẩn Bài gấp: nút mở thẳng thẻ nộp ảnh
  function urgent(x) {
    if (document.querySelector('.urg')) return;
    IN.shownUrg[x.id] = Date.now();
    const w = document.createElement('div'); w.className = 'urg'; w.setAttribute('role', 'alertdialog'); w.setAttribute('aria-modal', 'true');
    const who = x.sender ? (x.sender === '@admin' ? 'Quản lý' : x.sender) : '';
    const tg = new Date(x.at), hm = String(tg.getHours()).padStart(2, '0') + ':' + String(tg.getMinutes()).padStart(2, '0');
    w.innerHTML = '<div class="urg-b"><div class="urg-ic">' + ic('alert') + '</div><small>TIN KHẨN</small><h3></h3>' +
      '<div class="um">' + (who ? '<span>' + esc(who) + '</span><span>·</span>' : '') + '<span>' + hm + '</span>' + (x.due ? '<span>·</span><span>Hạn ' + esc(x.due) + ' <b data-cd></b></span>' : '') + '</div>' +
      (x.body ? '<p class="ub"></p>' : '') + (x.img ? '<img alt="Ảnh kèm" data-x="zoom" src="' + esc(thumb(x.img, 1200)) + '">' : '') +
      '<div class="row"><button class="a3-btn sec" data-x="ok">Đã đọc</button><button class="a3-btn red" data-x="done">' + ic(x.kind === 'chat' ? 'chat' : x.need_img || x.kind === 'cn' ? 'cam' : 'check') + (gapUrl(x) ? 'Nộp ảnh' : x.kind === 'chat' ? 'Mở khách' : x.kind === 'cn' ? 'Nộp bill' : x.need_img ? 'Chụp ảnh nộp' : 'Xong việc') + '</button></div></div>';
    w.querySelector('h3').textContent = x.title; if (x.body) w.querySelector('p').textContent = x.body;
    document.body.appendChild(w);
    const cd = w.querySelector('[data-cd]');
    if (cd) {
      const tick = () => {
        if (!w.isConnected) return clearInterval(cdT);
        const [h, m] = x.due.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0);
        const left = Math.round((d - Date.now()) / 60000);
        cd.textContent = left > 0 ? '(còn ' + (left >= 60 ? Math.floor(left / 60) + ' giờ ' : '') + (left % 60) + ' phút)' : '(đã quá hạn)';
      };
      const cdT = setInterval(tick, 30000); tick();
    }
    requestAnimationFrame(() => w.classList.add('on'));
    urgSound(); buzz([200, 100, 200, 100, 400]);
    markSeen(x);
    const close = () => { w.classList.remove('on'); setTimeout(() => w.remove(), 300); };
    w.onclick = async e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      if (b.dataset.x === 'zoom') { const z = document.createElement('div'); z.className = 'urg-z'; z.innerHTML = '<img alt="Ảnh kèm" src="' + esc(thumb(x.img, 2000)) + '">'; z.onclick = () => z.remove(); document.body.appendChild(z); return; }
      if (b.dataset.x === 'ok') { buzz(15); return close(); }
      if (x.kind === 'cn' || x.kind === 'chat' || gapUrl(x)) { close(); openHash(x.url); return; }
      try { await doneItem(x, b); if (!x.done) return; close(); if (window.UXFX) UXFX.ok('Đã xong'); } catch (er) { toast(er.message, 'err'); }
    };
  }
  /** tin khẩn chưa hoàn tất: hiện ngay, rồi nhắc lại mỗi 15 phút */
  function checkUrgent() {
    if (isAdmin()) return;
    const x = IN.items.filter(x => x.urgent && !x.closed && !x.done && !x.mineOnly && Date.now() - x.at < 864e5).sort((a, b) => b.id - a.id)[0];
    if (!x) return;
    const last = IN.shownUrg[x.id] || +(LS.get('urg_' + x.id) || 0);
    if (Date.now() - last >= 15 * 60000) { LS.set('urg_' + x.id, Date.now()); urgent(x); }
  }

  /* ---------------- Góp ý ---------------- */
  const GY = { cat: 'cv', anon: false, img: '', seg: 0, data: null };
  async function gyBadge() {
    try {
      const r = await J('/api/gopy?since=' + (LS.get('gy_seen') || 0));
      GY.data = r;
      const n = r.newCount, e = $('gyN'); if (e) { e.hidden = !n; e.textContent = n; } drawMn();
    } catch (e) {}
  }
  function gopy() {
    const s = sheet({ title: isAdmin() && !ME().ql ? 'Góp ý của nhân viên' : 'Góp ý cho Quản lý', html: '<div class="sk" style="height:220px"></div>' });
    GY.sheet = s;
    J('/api/gopy').then(r => { GY.data = r; LS.set('gy_seen', Date.now()); const e = $('gyN'); if (e && !r.admin) e.hidden = true; gyDraw(); }).catch(er => { s.body.innerHTML = '<div class="a3-empty">' + esc(er.message) + '</div>'; });
  }
  const GST = ['Mới', 'Đang xử lý', 'Đã xử lý'];
  function gyItem(x) {
    return '<div class="a3c"><div class="a3-row"><span class="st-pill ' + (x.st === 2 ? 'ok' : x.st === 1 ? 'late' : 'miss') + '">' + GST[x.st] + '</span><span class="f1 a3-mu">' + esc(GY.data.cats[x.cat] || '') + ' · ' + esc(when(x.at)) + '</span></div>' +
      (GY.data.admin ? '<div style="font-weight:800;margin-top:8px">' + (x.anon ? 'Ẩn danh' : esc(x.who)) + '</div>' : (x.anon ? '<div class="a3-mu" style="margin-top:6px">Đã gửi ẩn danh</div>' : '')) +
      '<p style="margin:6px 0 0;white-space:pre-wrap;line-height:1.5">' + esc(x.body) + '</p>' +
      (x.img ? '<img alt="Ảnh kèm" src="' + esc(thumb(x.img, 600)) + '" data-a3="nimg" data-id="' + esc(x.img) + '" style="width:100%;max-height:200px;object-fit:cover;border-radius:14px;margin-top:8px">' : '') +
      (x.reply ? '<div style="margin-top:10px;padding:10px 12px;border-radius:14px;background:var(--a-bsoft)"><b style="color:var(--a-blue)">Quản lý trả lời</b><p style="margin:4px 0 0;white-space:pre-wrap">' + esc(x.reply) + '</p></div>' : '') +
      (GY.data.admin ? '<textarea class="a3-ta" style="min-height:70px;margin-top:10px" data-gyr="' + x.id + '" placeholder="Trả lời nhân viên…">' + esc(x.reply || '') + '</textarea>' +
        '<div class="a3-row" style="margin-top:8px;flex-wrap:wrap">' + (x.st !== 1 ? '<button class="a3-btn sec sm" data-a3="gyst" data-id="' + x.id + '" data-st="1">Đang xử lý</button>' : '') + (x.st !== 2 ? '<button class="a3-btn sec sm" data-a3="gyst" data-id="' + x.id + '" data-st="2">Đã xử lý</button>' : '') + '<button class="a3-btn sm f1" data-a3="gyrep" data-id="' + x.id + '">Gửi trả lời</button></div>' : '') + '</div>';
  }
  function gyDraw() {
    const s = GY.sheet, d = GY.data; if (!s || !d) return;
    if (d.admin) {
      const by = [0, 1, 2].map(k => d.items.filter(x => x.st === k));
      s.body.innerHTML = '<div class="a3-seg">' + GST.map((t, i) => '<button data-a3="gyseg" data-s="' + i + '" class="' + (GY.seg === i ? 'on' : '') + '">' + t + (by[i].length ? (i === 0 ? '<em>' + by[i].length + '</em>' : ' ' + by[i].length) : '') + '</button>').join('') + '</div>' +
        (by[GY.seg].length ? by[GY.seg].map(gyItem).join('') : '<div class="a3-empty">' + ic('msg') + 'Không có góp ý nào.</div>');
      return;
    }
    s.body.innerHTML = '<div class="a3c"><p class="a3-mu" style="margin:0 0 4px">Bất cập trong công việc, hàng hóa, khách hàng hay app — gửi thẳng cho Quản lý.</p>' +
      '<label class="a3-lb">Về việc</label><div class="a3-chips" id="gyCat">' + Object.keys(d.cats).map(k => '<button class="a3-chip' + (GY.cat === k ? ' on' : '') + '" data-c="' + k + '">' + esc(d.cats[k]) + '</button>').join('') + '</div>' +
      '<label class="a3-lb" for="gyB">Nội dung</label><textarea class="a3-ta" id="gyB" maxlength="3000" placeholder="Bạn thấy bất cập gì? Đề xuất cách làm tốt hơn…"></textarea>' +
      '<div class="a3-row" style="margin-top:10px"><button class="a3-btn sec sm" data-a3="gyimg">' + ic('img') + (GY.img ? 'Đã chọn ảnh' : 'Kèm ảnh') + '</button><span class="f1"></span></div>' +
      '<div class="a3-row" style="margin-top:14px"><div class="f1"><b>Gửi ẩn danh</b><div class="a3-mu">Quản lý không thấy tên bạn</div></div><input type="checkbox" class="a3-sw" id="gyAn"' + (GY.anon ? ' checked' : '') + '></div>' +
      '<button class="a3-btn" id="gyGo" style="margin-top:16px">' + ic('send') + 'Gửi góp ý</button></div>' +
      (d.items.length ? '<div class="cv-sec">Góp ý của bạn</div>' + d.items.map(gyItem).join('') : '');
    s.body.querySelector('#gyCat').onclick = e => { const c = e.target.closest('[data-c]'); if (!c) return; GY.cat = c.dataset.c; s.body.querySelectorAll('#gyCat .a3-chip').forEach(x => x.classList.toggle('on', x === c)); };
    s.body.querySelector('#gyAn').onchange = e => { GY.anon = e.target.checked; };
    s.body.querySelector('#gyGo').onclick = () => {
      const body = s.body.querySelector('#gyB').value.trim(); if (!body) return toast('Nhập nội dung góp ý', 'err');
      window.ux438(s.body.querySelector('#gyGo'), () => J('/api/gopy', { cat: GY.cat, body, anon: GY.anon, img: GY.img }), { busy: 'Đang gửi', ok: 'Đã gửi' })
        .then(() => { GY.img = ''; toast('Đã gửi góp ý. Cảm ơn bạn!'); ting(); return J('/api/gopy'); }).then(r => { if (r) { GY.data = r; setTimeout(gyDraw, 600); } }).catch(e => toast(e.message, 'err'));
    };
  }

  /* Thanh dưới: PG (không phải ADMIN) thấy nút Bán hàng thay chỗ Dashboard */
  function navPg() {
    const b = document.querySelector('.tb4 [data-tab=db], .tb4 [data-a3=bh]'); if (!b) return;
    const pg = !!ME().pg && !isAdmin(), cur = b.dataset.a3 === 'bh';
    if (pg === cur) return;
    if (pg) { b.removeAttribute('data-tab'); b.dataset.a3 = 'bh'; b.setAttribute('aria-label', 'Bán hàng'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>Bán hàng'; }
    else { b.removeAttribute('data-a3'); b.dataset.tab = 'db'; b.setAttribute('aria-label', 'Số liệu'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/></svg>Số liệu'; }
  }
  /* 4.46: QL/Trưởng ca: chuông Thông báo lên đầu trang (#tbTop), chỗ đó ở thanh dưới thành Giao việc (giao việc + tạo thông báo). NV, PG giữ như cũ.
     Số đỏ #bell58n chỉ có 1, chuyển qua lại giữa 2 nút. */
  function navQl() {
    const top = $('tbTop'), em = $('bell58n'), b = document.querySelector('.tb4 [data-a3=gtb], .tb4 [data-tab=tb]'); if (!top || !em || !b) return;
    const ql = isAdmin(); if (ql === (b.dataset.a3 === 'gtb')) return;
    if (ql) {
      top.appendChild(em); b.removeAttribute('data-tab'); b.dataset.a3 = 'gtb'; b.classList.remove('on'); b.setAttribute('aria-label', 'Giao việc, tạo thông báo'); b.setAttribute('aria-haspopup', 'dialog');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M12 9.5v6M9 12.5h6"/></svg>Giao việc';
    } else {
      b.removeAttribute('data-a3'); b.removeAttribute('aria-haspopup'); b.dataset.tab = 'tb'; b.setAttribute('aria-label', 'Thông báo');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/></svg>' + 'Thông báo'; b.appendChild(em);
    }
    top.hidden = !ql; badge();
    if (window.ux041) ux041((hasS() && S.main) || 'cv');
  }
  /* 4.47: cấp 2: nút cuối thanh dưới là Menu (tab 'mn') thay cho Tôi. Tab tạo ở đây, không đặt trong index.html, để trang lưu bản cũ vẫn chạy. */
  function navMn() {
    const b = document.querySelector('.tb4 [data-a3=toi], .tb4 [data-tab=mn]'); if (!b || typeof MAIN_TABS === 'undefined') return;
    const ql = lvl() >= 2; if (ql === (b.dataset.tab === 'mn')) return;
    const em = $('gyN');
    if (ql) {
      if (!$('tab-mn')) { const x = document.createElement('section'); x.id = 'tab-mn'; x.hidden = true; $('tab-db').after(x); }
      if (MAIN_TABS.indexOf('mn') < 0) MAIN_TABS.push('mn');
      b.removeAttribute('data-a3'); b.dataset.tab = 'mn'; b.setAttribute('aria-label', 'Menu, tất cả công cụ');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>Menu';
      mnSync();
    } else {
      b.removeAttribute('data-tab'); b.dataset.a3 = 'toi'; b.setAttribute('aria-label', 'Tôi');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>Tôi';
      if (hasS() && S.main === 'mn') window.setTab('cv');
    }
    if (em) b.appendChild(em);
  }
  /** 4.48: NV, PG: kính lúp ở đầu trang (quản lý có ô tìm trong Menu) */
  function navTim() {
    let b = $('tmTop'); const th = $('thB'); if (!th) return;
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'tmTop'; b.className = 'th-b'; b.dataset.a3 = 'tim'; b.setAttribute('aria-label', 'Tìm trong app'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + P.tim + '</svg>'; th.before(b); }
    b.hidden = lvl() >= 2;
  }
  /** 4.55: nút ? đầu trang = hướng dẫn chỉ từng bước ngay trên màn hình (hd.js, chỉ tải khi bấm). Sửa hd.js / hd-bai.js / hd-mau.json thì tăng HD_V. */
  const HD_V = '4.147.0';
  function navHd() {
    const th = $('thB'); if (!th || $('hdTop')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'hdTop'; b.className = 'th-b'; b.dataset.a3 = 'hd'; b.setAttribute('aria-label', 'Hướng dẫn sử dụng'); b.setAttribute('aria-haspopup', 'dialog');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.5c-.9.4-1.3 1-1.3 1.9v.3M12 17h.01"/></svg>'; th.before(b);
  }
  let hdP = null;
  function hdOpen() {
    hdP = hdP || (window.HD5 ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/hd.js?v=' + HD_V; s.onload = () => ok(); s.onerror = () => { hdP = null; s.remove(); no(new Error('Mạng yếu, chưa tải được hướng dẫn. Thử lại nhé.')); }; document.head.appendChild(s); }));
    return hdP.then(() => window.HD5.open()).catch(e => toast(e.message, 'err'));
  }
  /** Xem hướng dẫn xong bấm "Mở …": trang tải lại rồi mở đúng màn đó (khoá ô, '#link' hoặc 'tab:<tab>') */
  function hdMo() {
    let k = ''; try { k = sessionStorage.getItem('hd58') || ''; sessionStorage.removeItem('hd58'); } catch (e) {}
    if (k) setTimeout(() => k[0] === '#' ? openHash(k) : k.indexOf('tab:') === 0 ? window.setTab(k.slice(4)) : tileGo(k), 700);
  }
  /** Xoá số liệu đang nhớ rồi tải lại hết (hướng dẫn đổi sang dữ liệu ví dụ) */
  async function lamMoi() {
    STK = null; AV = null; OV.d = null; PCM.d = null; PWQ.n = 0; VPN.n = 0; IN.items = []; IN.cu = []; IN.v = 0;
    await Promise.all([window.loadState && window.loadState(true), loadInbox(), gyBadge(), pwqLoad(), vpCount(), pcmLoad(), ovLoad(), window.B4 && B4.load && B4.load(), window.CHAT && CHAT.badge && CHAT.badge()].map(x => Promise.resolve(x).catch(() => {})));
    renderCv(); badge();
  }
  /* ---------------- Dashboard ---------------- */
  function drawDb() {
    // Dashboard 1896 (/dash = dash.html trong khung, tự đặt chiều cao = nội dung, cả trang cuộn 1 lần): ADMIN thấy hết, NV thấy tổng siêu thị + số của mình
    const t = $('tab-db');
    if (!t.querySelector('#dbFr')) {
      t.innerHTML = '<iframe id="dbFr" src="/dash?v=4.146.0" scrolling="no" title="Dashboard" allow="clipboard-write" style="display:block;width:100%;border:0;background:transparent;border-radius:18px"></iframe>';
      addEventListener('resize', sizeDb);
      if (window.B4) B4.dbTop(t);
    }
    requestAnimationFrame(() => { sizeDb(); const f = $('dbFr'); try { f && f.contentWindow && f.contentWindow.postMessage({ emoRe: 1 }, location.origin); } catch (e) {} });
  }
  function sizeDb() {
    const f = $('dbFr'); if (!f || f.offsetParent === null || f.dataset.auto) return;
    f.style.height = Math.max(320, innerHeight - Math.max(0, f.getBoundingClientRect().top)) + 'px';
  }

  /* ---------------- Xem ảnh kiểu Photos ---------------- */
  function viewer(title, sub, ids, start) {
    const w = document.createElement('div'); w.className = 'pv'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = '<div class="pv-h"><button type="button" data-x="close" aria-label="Đóng">' + ic('x') + '</button><div><b></b><small></small></div><a target="_blank" rel="noopener" aria-label="Mở ảnh gốc">' + ic('img') + '</a></div>' +
      '<div class="pv-s">' + ids.map((id, i) => '<figure><img loading="' + (Math.abs(i - (start || 0)) < 2 ? 'eager' : 'lazy') + '" alt="Ảnh ' + (i + 1) + '" src="' + esc(thumb(id, 1600)) + '"></figure>').join('') + '</div><div class="pv-n"></div>';
    w.querySelector('b').textContent = title || ''; w.querySelector('small').textContent = sub || '';
    document.body.appendChild(w); document.body.style.overflow = 'hidden';
    const sc = w.querySelector('.pv-s'), n = w.querySelector('.pv-n'), a = w.querySelector('a');
    const cur = () => Math.round(sc.scrollLeft / Math.max(1, sc.clientWidth));
    const upd = () => { const i = cur(); n.textContent = (i + 1) + ' / ' + ids.length; a.href = driveView(ids[i]); };
    requestAnimationFrame(() => { sc.scrollLeft = (start || 0) * sc.clientWidth; upd(); w.classList.add('on'); });
    sc.addEventListener('scroll', upd, { passive: true });
    const close = () => { w.classList.remove('on'); document.body.style.overflow = SHEETS.length ? 'hidden' : ''; setTimeout(() => w.remove(), 300); };
    w.querySelector('[data-x=close]').onclick = close;
    let y0 = null, x0 = 0;
    sc.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
    sc.addEventListener('touchmove', e => {
      if (y0 == null) return; const dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
      if (dy > 10 && dy > dx) { const im = sc.children[cur()].firstChild; im.style.transform = 'translateY(' + dy + 'px) scale(' + Math.max(.7, 1 - dy / 900) + ')'; w.style.backgroundColor = 'rgba(0,0,0,' + Math.max(.3, 1 - dy / 400) + ')'; }
    }, { passive: true });
    sc.addEventListener('touchend', e => {
      if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null;
      const im = sc.children[cur()].firstChild;
      if (dy > 120) close(); else { im.style.transform = ''; w.style.backgroundColor = ''; }
    });
    const k = e => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } };
    document.addEventListener('keydown', k);
  }

  /* ---------------- Kéo xuống làm mới · mất mạng · thu đầu trang ---------------- */
  function ptr() {
    const d = document.createElement('div'); d.className = 'ptr'; d.innerHTML = '<img src="/logo-t.png?v=4161" alt="">'; document.body.appendChild(d);
    let y0 = null, dy = 0, busy = false, on = false;
    const hide = () => { on = false; d.style.transition = 'opacity .25s,transform .25s'; d.style.opacity = 0; d.style.transform = ''; d.firstChild.style.transform = ''; setTimeout(() => { d.style.transition = ''; }, 260); };
    addEventListener('touchstart', e => { if (SHEETS.length || busy || scrollY > 0 || document.querySelector('.fd,.pv,.urg,.co')) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    addEventListener('touchmove', e => {
      if (y0 == null) return;
      if (scrollY > 0) { y0 = null; if (on) hide(); return; }
      dy = e.touches[0].clientY - y0;
      if (dy < 24) { if (on) hide(); return; }
      on = true; const p = Math.min(1, (dy - 24) / 100);
      d.style.opacity = p; d.style.transform = 'translateY(' + (p * 46 - 30) + 'px) scale(' + (.7 + p * .3) + ')'; d.firstChild.style.transform = 'rotate(' + Math.round(p * 270) + 'deg)';
    }, { passive: true });
    const end = async () => {
      if (y0 == null) { if (on && !busy) hide(); return; } y0 = null;
      if (dy < 124) { hide(); return; }
      busy = true; d.firstChild.style.transform = ''; d.classList.add('spin');
      buzz(15);
      try { await Promise.all([window.loadState ? window.loadState(true) : 0, loadInbox(), gyBadge()]); STK = null; AV = null; } catch (e) {}
      setTimeout(() => { d.classList.remove('spin'); hide(); busy = false; }, 350);
    };
    addEventListener('touchend', end);
    addEventListener('touchcancel', () => { y0 = null; if (!busy) hide(); });
  }

  function offline() {
    const b = document.createElement('div'); b.className = 'off-b'; b.textContent = 'Đang mất mạng — ảnh sẽ tự gửi khi có mạng'; document.body.appendChild(b);
    const set = () => b.classList.toggle('on', !navigator.onLine);
    addEventListener('offline', set);
    addEventListener('online', () => {
      set(); toast('Đã có mạng lại');
      if (hasS()) Object.keys(S.up || {}).forEach(k => { if (S.up[k] === 'fail' && S.pending[k] && S.pending[k].length) window.doSubmit(k); });
      loadInbox();
    });
    set();
  }
  function headerShrink() {
    const h = document.querySelector('header.top');
    let on = false;
    addEventListener('scroll', () => { const v = on ? scrollY > 4 : scrollY > 48; if (v !== on) { on = v; h.classList.toggle('mini', v); } }, { passive: true });
  }

  /* ---------------- Hướng dẫn 3 bước ---------------- */
  const HDB = ['#hdTop', 'Không biết làm?', 'Bấm dấu ? này. App chỉ từng bước ngay trên màn hình cho từng việc.'];
  function coach() {
    const cu = LS.get('coach3'); if (cu && LS.get('hd1') || SHEETS.length || document.querySelector('.fd,.pv,.urg,#pw58,.chZ')) return;   // người cũ: chỉ giới thiệu nút ? 1 lần
    const steps = cu ? [HDB] : [
      ['.tb4 [data-tab=cv]', 'Hôm nay', 'Việc cần làm ngay, số tháng của bạn và mọi việc hằng ngày.'],
      isAdmin() ? ['.tb4 [data-a3=gtb]', 'Giao việc', 'Giao việc có hạn chót và tạo thông báo cho nhân viên.'] : ['.tb4 [data-tab=tb]', 'Thông báo', 'Tin từ Quản lý. Đọc xong bấm “Hoàn tất” để Quản lý biết bạn đã làm.'],
      lvl() >= 2 ? ['.tb4 [data-tab=mn]', 'Menu', 'Tất cả công cụ và cài đặt. 4 ô bạn hay dùng nhất tự lên đầu.'] : ['.tb4 [data-a3=toi]', 'Tôi', 'Lịch, chuyên cần, vi phạm, góp ý và tài khoản của bạn.']
    ];
    if (!cu) steps.push(HDB);
    if (!cu && isAdmin()) steps.splice(2, 0, ['#tbTop', 'Thông báo', 'Chuông báo nằm ở đây. Số đỏ là tin khẩn và việc cần làm chưa đọc.']);
    let i = 0;
    const w = document.createElement('div'); w.className = 'co'; w.innerHTML = '<div class="co-h"></div><div class="co-t" role="dialog" aria-live="polite"><b></b><p></p><div class="row"><span></span><button class="a3-btn sec sm" data-x="skip">Bỏ qua</button><button class="a3-btn sm" data-x="next">Tiếp</button></div></div>';
    document.body.appendChild(w);
    const draw = () => {
      const s = steps[i], el = document.querySelector(s[0]); if (!el) return end();
      const r = el.getBoundingClientRect(), hl = w.querySelector('.co-h'), t = w.querySelector('.co-t');
      Object.assign(hl.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
      t.querySelector('b').textContent = s[1]; t.querySelector('p').textContent = s[2]; t.querySelector('span').textContent = steps.length > 1 ? (i + 1) + '/' + steps.length : ''; t.querySelector('[data-x=skip]').hidden = steps.length < 2;
      t.querySelector('[data-x=next]').textContent = i < steps.length - 1 ? 'Tiếp' : cu ? 'Đã hiểu' : 'Bắt đầu';
      t.style.top = (r.top < innerHeight / 2 ? r.bottom + 24 : Math.max(20, r.top - t.offsetHeight - 24)) + 'px';
    };
    const end = () => { LS.set('coach3', '1'); LS.set('hd1', '1'); w.remove(); };
    w.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'skip') return end(); if (++i >= steps.length) return end(); draw(); };
    setTimeout(draw, 50);
  }

  /* ---------------- Sự kiện ---------------- */
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-a3t]');
    if (t && !t.closest('.fd')) { const it = [].concat.apply([], tiles().sec.map(g => g[2])).filter(x => x.k === t.dataset.a3t)[0]; if (it && it.soon) return toast('Chức năng này sắp có'); if (t.matches('.mc,.dc')) mnHit(t.dataset.a3t); return tileGo(t.dataset.a3t, t); }
    const a = e.target.closest('[data-a3]'); if (!a) return;
    const A = a.dataset.a3;
    if (A === 'gopy') return gopy();
    if (A === 'tim') return modOpen('TIM5');
    if (A === 'hd') return hdOpen();
    if (A === 'toi') return window.B4 ? B4.toiSheet() : gopy();
    if (A === 'bh') return pgSales();
    if (A === 'gtb') return tileGo('gtb');
    if (A === 'cta') {
      e.stopPropagation(); const g = a.dataset.go;
      if (g === 'th') return sumSheet();
      if (g === 'nhac') return nhacSheet();
      if (g.indexOf('pcm:') === 0) return pcmDo(g.slice(4));
      if (g.indexOf('task:') === 0) return openTask(g.slice(5));
      if (g.indexOf('cam:') === 0) { openTask(g.slice(4)); const z = document.querySelector('#tab-home .u032-zone'); if (z) z.click(); return; }
      return;
    }
    if (A === 'ldb') return ldBadge(a.dataset.k);
    if (A === 'pcm') return pcmDo(a.dataset.k);
    if (A === 'pc') { const g = a.dataset.go; if (g === 'th') return sumSheet(); if (g.indexOf('pcm:') === 0) return pcmDo(g.slice(4)); if (g.indexOf('task:') === 0) return openTask(g.slice(5)); return; }
    if (A === 'nhac') { const X = teamTask(a.dataset.k); return nhac(X.list.filter(x => x.s.cls === 'late' || x.s.cls === 'open').map(x => x.n), a.dataset.k); }
    if (A === 'nhac1') return nhac([a.dataset.n], a.dataset.k);
    if (A === 'pv') { const X = teamTask(a.dataset.k).list.filter(x => x.n === a.dataset.n)[0]; return showRec(a.dataset.n, a.dataset.k, X && X.rec, TNAME[a.dataset.k]); }
    if (A === 'sumrow') return sumRow(a.dataset.n);
    if (A === 'oldsum') { S.sum.date = SUM.date; return screen('summary'); }
    if (A === 'ph') { const r = (SUM.data.records[a.dataset.n] || {})[a.dataset.k]; return viewer(a.dataset.n + ' · ' + TNAME[a.dataset.k], 'Nộp lúc ' + r.time, r.files, +a.dataset.i); }
    if (A === 'seg') { if (IN.seg === a.dataset.s) return; const bs = [...a.parentNode.querySelectorAll('button')]; IN.dir = bs.indexOf(a) >= bs.findIndex(x => x.classList.contains('on')) ? 1 : -1; IN.sw = 1; IN.seg = a.dataset.s; IN.open = null; return drawInbox(); }
    if (A === 'nall') {
      const L = qlGop().filter(x => a3grp(x) === IN.seg).flatMap(x => [x].concat(x.old || [])).filter(x => !x.seen && !x.mineOnly && !isMine(x)); if (!L.length) return;
      L.forEach(x => { x.seen = Date.now(); }); badge(); drawInbox();
      J('/api/nseen', { ids: L.map(x => x.id) }).catch(er => toast(er.message, 'err')); return;
    }
    if (A === 'ncu') return tinCu(a);
    if (A === 'nold') { e.stopPropagation(); IN.more = IN.more === +a.dataset.id ? 0 : +a.dataset.id; return drawInbox(); }
    if (A === 'ngo') { const x = IN.items.find(y => y.id === +a.dataset.id); if (x) { markSeen(x); openHash(x.url); } return; }
    if (A === 'nth') { e.stopPropagation(); return modOpen('NTH', a.dataset.n || undefined); }
    if (A === 'ncc') {
      const x = IN.items.find(y => y.id === +a.dataset.id); if (!x) return; a.disabled = true;
      try { const r = await J('/api/cvql/chamnhac', { n: x.chl.filter(v => !v.da).map(v => v.nv) }); markSeen(x); toast(!r.nguoi ? (r.cho ? 'Vừa nhắc rồi, 5 phút sau nhắc lại được' : 'Các bạn đã chấm công') : r.may === r.nguoi ? 'Đã nhắc ' + r.nguoi + ' bạn' : 'Đã gửi, ' + (r.nguoi - r.may) + ' bạn chưa bật thông báo', !r.nguoi || r.may === r.nguoi ? undefined : 'err'); loadInbox(); }
      catch (er) { a.disabled = false; toast(er.message, 'err'); }
      return;
    }
    if (A === 'ncn') {
      const x = IN.items.find(y => y.id === +a.dataset.id); if (!x) return; const n = [...new Set(x.cnl.filter(v => v.mo && v.nv).map(v => v.nv))]; a.disabled = true;
      try { const r = await J('/api/cn/nhac', { nv: n }); markSeen(x); toast(r.may ? 'Đã nhắc ' + (n.length === 1 ? n[0] : r.nguoi + ' bạn') : 'Đã gửi, nhưng máy bạn ấy chưa bật thông báo', r.may ? undefined : 'err'); }
      catch (er) { a.disabled = false; toast(er.message, 'err'); }
      return;
    }
    if (A === 'nst') { e.stopPropagation(); return statSheet(+a.dataset.id); }
    if (A === 'nimg') { e.stopPropagation(); return viewer('Ảnh', '', [a.dataset.id], 0); }
    if (A === 'ndone') { e.stopPropagation(); const x = IN.items.filter(y => y.id === +a.dataset.id)[0]; if (x) doneItem(x, a).catch(er => toast(er.message, 'err')); return; }
    if (A === 'nundo') { e.stopPropagation(); const x = IN.items.filter(y => y.id === +a.dataset.id)[0]; if (!x) return; try { await J('/api/nstat', { id: x.id, undo: 1 }); x.done = null; badge(); drawInbox(); } catch (er) { toast(er.message, 'err'); } return; }
    if (A === 'nrem') { try { const r = await J('/api/nremind', { id: +a.dataset.id }); toast('Đã nhắc ' + r.people + ' người · ' + r.sent + ' máy'); } catch (er) { toast(er.message, 'err'); } return; }
    if (A === 'nclose') { e.stopPropagation(); if (!(await window.ask({ icon: '🚨', t: 'Kết thúc tin khẩn?', d: 'NV sẽ không bị nhắc lại tin này nữa.', ok: 'Kết thúc' }))) return; try { await J('/api/nclose', { id: +a.dataset.id }); toast('Đã kết thúc tin khẩn'); loadInbox(); } catch (er) { toast(er.message, 'err'); } return; }
    if (A === 'nt') {
      const x = IN.items.filter(y => y.id === +a.dataset.id)[0]; if (!x) return;
      if (e.target.closest('a,button:not(.tn6-doc),img') || a.dataset.swiped) return;
      if (/#\w/.test(x.url || '') && openHash(x.url)) { markSeen(x); return; }
      IN.open = IN.open === x.id ? null : x.id; markSeen(x); drawInbox(); return;
    }
    if (A === 'gyseg') { GY.seg = +a.dataset.s; return gyDraw(); }
    if (A === 'gyimg') { const f = await pickPhoto(); if (!f) return; GY.img = await window.compress(f, 1400, 0.8); a.lastChild.textContent = 'Đã chọn ảnh'; return; }
    if (A === 'gyst' || A === 'gyrep') {
      const id = +a.dataset.id, x = GY.data.items.filter(y => y.id === id)[0];
      const ta = GY.sheet.body.querySelector('[data-gyr="' + id + '"]');
      const reply = ta ? ta.value.trim() : '';
      const stv = A === 'gyst' ? +a.dataset.st : Math.max(1, x.st);
      try { await J('/api/gopy/reply', { id, st: stv, reply: A === 'gyrep' ? reply : (x.reply || '') }); x.st = stv; if (A === 'gyrep') x.reply = reply; toast(A === 'gyrep' ? 'Đã trả lời' : 'Đã chuyển ' + GST[stv]); gyDraw(); gyBadge(); } catch (er) { toast(er.message, 'err'); }
    }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('.tb4 [data-tab]'); if (!b) return;
    if (window.setTab) setTab(b.dataset.tab);
  });
  window.ux041 = tab => document.querySelectorAll('.tb4 [data-tab], .tb-top').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
  document.addEventListener('change', e => {
    if (e.target.matches('[data-a3=sumd]') && e.target.value) { SUM.date = e.target.value; if (SUM.sheet && SUM.sheet.reload) SUM.sheet.reload(); }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.nt,.tn6-r')) { e.preventDefault(); e.target.click(); } });
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
    const d = e.data || {};
    if (d.t === 'push') loadInbox(1);
    if (d.t === 'upd') window.__upd58 = 1;   // có bản mới: mở lại app (quay lại từ nền) sẽ tự tải bản mới
    if (d.t === 'open' && !openHash(d.url)) { if (/#pc/.test(d.url)) pcSheet(); else setTab('tb'); }
    if (d.t === 'push') pwqLoad();
  });
  const dangLam = () => SHEETS.length || (window.POP5 && POP5.con && POP5.con());
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (window.__upd58 && !dangLam()) return location.reload(); loadInbox(1); gyBadge(); verCheck(); });
  /** Máy chủ có bản mới (số phiên bản khác lần trước) → xoá khung app đã lưu trên máy và tải lại ngay, khỏi phải mở lại nhiều lần */
  async function verCheck() {
    try {
      const v = (await (await fetch('/api/boot', { cache: 'no-store' })).json()).version, old = localStorage.getItem('appv');
      if (!v || old === v) return;
      if (old && dangLam()) return;   // đang mở bảng hoặc còn popup chưa in: chưa ghi số bản, lần mở app / quay lại sau sẽ tải lại
      if (old && window.caches) for (const k of await caches.keys()) if (!k.startsWith('doc-chu')) await caches.delete(k);   // doc-chu-*: bộ đọc chữ ~3 MB, giữ lại
      localStorage.setItem('appv', v); if (old) location.reload();
    } catch (e) {}
  }
  setTimeout(verCheck, 1500);
  setInterval(() => { if (!document.hidden) { loadInbox(1); renderCv(); pwqLoad(); pcmLoad(); ovLoad(); } }, 60000);

  /* ---------------- API cho index.html ---------------- */
  window.APP3 = { ngay: t => innerWidth < 1024 ? ngGon(t || '') : t,
    screen, sheet, anhCopy, lamMoi, ov: () => ovLoad().then(() => { if (S.main === 'mn') drawMn(); }), gopy, ting, mod: modOpen, qtSheet, sysSet, share: () => shareSheet(),
    J, ic, T, rowHtml, tileGo, lvl, fns: fnList, hit: mnHit, hash: openHash, my: k => myTask(k), pcm: () => pcmTasks(), inbox: () => IN.items, openNt: x => islOpen(x), renderCv: () => renderCv(), giao: giaoSheet, team: teamTask, tname: k => TNAME[k], staff: () => (hasS() && S.state && S.state.staff) || [], leads: () => tileGo('kh'), ovTodo: () => ovTodo().filter(t => t.k !== 'ov_ok'), baoNghi: bnMoi, ovRow: t => ovRow(t),
    dayStat() { const st = hasS() && S.state; if (!st) return null; let d = 0, n = 0; TK.forEach(k => { const x = teamTask(k); d += x.done; n += x.need; }); const late = {}; (st.alerts.late || []).forEach(l => l.names.forEach(x => { late[x.name] = 1; })); return { d, n, late: Object.keys(late).length, staff: st.staff.length }; }, viewer: (t, s2, ids, i) => viewer(t, s2, ids, i || 0), setMain: t => window.setTab && setTab(t),
    main(tab) {
      if (tab === 'cv') renderCv();
      if (tab === 'tb') { drawInbox(); loadInbox(); }
      if (tab === 'db') drawDb();
      if (tab === 'mn') { const el = $('tab-mn'); el.classList.add('in'); setTimeout(() => el.classList.remove('in'), 700); drawMn(); }
    },
    state() { renderCv(); if (S.main === 'tb') drawInbox(); badge(); },
    /** 1 việc vừa hoàn tất: pháo giấy + ting → tự đóng bảng → ô ✓ */
    done(k) {
      ting(); buzz(30);
      if (window.UXFX) UXFX.ok('Đã hoàn tất').then(() => confetti(false)); else confetti(false);
      const s = topSheet();
      if (s && s.o.node && s.o.node.id === 'tab-home') setTimeout(() => s.close(), 1300);
      STK = null; IN.items.forEach(x => { if (x.kind === k) x.done = x.done || 0; }); badge();
    }
  };
  document.addEventListener('DOMContentLoaded', () => {
    window.openViewer = function (title, sub, ids) { viewer(title, sub, ids, 0); };
    window.closeViewer = function () { const p = document.querySelector('.pv'); if (p) p.remove(); };
    if (!LS.get('tok')) return;
    // Vừa mở từ thông báo mà app tự tải lại (có bản mới, vừa thành Leader trong ngày): giữ link 10 giây để mở tiếp đúng màn
    try { const L = JSON.parse(sessionStorage.getItem('lk58') || 'null'); if (location.hash.length > 1) sessionStorage.setItem('lk58', JSON.stringify([location.hash, Date.now()])); else if (L && Date.now() - L[1] < 1e4) history.replaceState(null, '', '/' + L[0]); } catch (e) {}
    headerShrink(); if (window.UXFX) UXFX.ptr(() => !SHEETS.length && !document.querySelector('.fd,.pv,.urg,.co'), () => Promise.all([window.loadState ? window.loadState(true) : 0, loadInbox(), gyBadge(), window.B4 && B4.load ? B4.load() : 0]).then(() => { STK = null; AV = null; renderCv(); })); else ptr(); offline();
    renderCv(); loadInbox(); gyBadge(); pwqLoad(); vpCount(); pcmLoad(); ovLoad();
    if (/#pwreq/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(pwqSheet, 400); }
    if (/#(qst|vpp|snv|line|chotca|jobcard|nhamoi|qt\b|pmh|camket|xepca|phep|popup|vtb|kehoach|trienkhai|share=|baishare|tr=|cn\b|bg\b|pbh\b)/.test(location.hash)) { const u = location.hash; history.replaceState(null, '', '/'); setTimeout(() => openHash(u), 400); }
    try { const c = +localStorage.getItem('pbhCam'); if (c) { localStorage.removeItem('pbhCam'); if (Date.now() - c < 6e5 && location.hash.length < 2) setTimeout(() => modOpen('PBH', 'lai'), 600); } } catch (e) {}   // đang chụp phiếu bảo hành thì app bị tải lại
    if (/#kk/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(() => modOpen('KK'), 400); }
    if (/#live/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(() => modOpen('LVS'), 400); }
    if (/#thaygia/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(() => modOpen('TGI'), 400); }
    if (/#bh/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(pgSales, 400); }
    if (/#cvql/.test(location.hash)) { const f = /#cvqlcf/.test(location.hash) ? cvqlCfgSheet : cvqlSheet; history.replaceState(null, '', '/'); setTimeout(f, 400); }
    if (/#quy/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(quySheet, 400); }
    if (/#vp/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(vpSheet, 400); }
    if (/#pcm/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(() => openHash('/#pcm'), 400); }
    else if (/#pc/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(pcSheet, 400); }
    if (/#calv/.test(location.hash)) { history.replaceState(null, '', '/'); setTimeout(() => openHash('/#calv'), 400); }
    if (/#lich/.test(location.hash)) { const cf = /#lichcf/.test(location.hash); history.replaceState(null, '', '/'); setTimeout(cf ? lichCfgSheet : lichSheet, 400); }
    setTimeout(coach, 1200); hdMo();
  });
})();
