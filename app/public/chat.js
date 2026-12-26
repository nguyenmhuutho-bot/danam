/* Tin nhắn khách (app 4.4.0): Fanpage Facebook + Zalo OA chung 1 hộp thư, bố cục giống Zalo, màu theo app (navy + vàng kim).
   Nút "Tin nhắn" ở thanh dưới (chỉ ADMIN, Trưởng ca, người trực hôm nay) → danh sách toàn màn (tìm kiếm, tab lọc, vuốt trái = Nhận / Xong)
   → khung chat toàn màn (đầu trang: quay lại, tên, gọi, menu ≡; bong bóng gộp nhóm; ô nhập: mẫu trả lời, ảnh, gửi). Máy chủ: src/chat.js.
   ADMIN / Trưởng ca: nút bánh răng trên đầu danh sách = Cài đặt (kết nối Fanpage, Zalo OA, người trực, giờ, nhắc, mẫu trả lời). */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = k => A().ic(k);
  const toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const SRC = { fb: 'Facebook', zl: 'Zalo' };
  const hm = ms => new Date(ms).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false });
  const day = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
  const when = ms => {
    if (!ms) return '';
    const m = Math.round((Date.now() - ms) / 60000);
    if (m < 1) return 'Vừa xong'; if (m < 60) return m + ' phút';
    return day(ms) === day(Date.now()) ? hm(ms) : day(ms).slice(8) + '/' + day(ms).slice(5, 7);
  };
  const dur = m => m < 60 ? m + ' phút' : m < 1440 ? Math.floor(m / 60) + ' giờ' + (m % 60 ? ' ' + (m % 60) + "'" : '') : Math.floor(m / 1440) + ' ngày';
  const C = { b: (() => { try { return JSON.parse(localStorage.getItem('chB') || 'null'); } catch (e) { return null; } })(), conv: null, z: null, ls: {}, ms: {}, meta: null };   // ls, ms: danh sách + tin đã tải, chỉ giữ trong bộ nhớ (tắt app là hết), để mở lại không phải chờ
  const SV = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const I = {
    mess: SV('<path d="M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.4S17 3 12 3z"/><path d="m7.5 13.6 3-3.3 2.1 2 3.4-2.3-3 3.3-2.1-2z"/>'),
    back: SV('<path d="M15 5l-7 7 7 7"/>'),
    up: SV('<path d="M7 11v9H4v-9zM7 11l4-8a2.5 2.5 0 0 1 2.5 2.5V9h5.2a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.5 20H7"/>'),
    down: SV('<path d="M7 13V4H4v9zM7 13l4 8a2.5 2.5 0 0 0 2.5-2.5V15h5.2a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.5 4H7"/>'),
    bot: SV('<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6"/>'),
    search: SV('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
    gear: SV('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    phone: SV('<path d="M5 4h3.5l1.5 4.5-2 1.2a11 11 0 0 0 6.3 6.3l1.2-2 4.5 1.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    menu: SV('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    img: SV('<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
    send: SV('<path d="M3.4 20.4 21 12 3.4 3.6 3.3 10l12.6 2-12.6 2z" fill="currentColor" stroke="none"/>'),
    tag: SV('<path d="M12.6 3H20a1 1 0 0 1 1 1v7.4a2 2 0 0 1-.6 1.4l-7.6 7.6a2 2 0 0 1-2.8 0l-6.4-6.4a2 2 0 0 1 0-2.8l7.6-7.6a2 2 0 0 1 1.4-.6z"/><path d="M16.5 7.5h.01"/>'),
    pen: SV('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    zap: SV('<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>'),
    check: SV('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    user: SV('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    pin: SV('<path d="M9 4h6l-1 5 3 3H7l3-3zM12 15v6"/>'),
    x: SV('<path d="M6 6l12 12M18 6 6 18"/>'),
    loc: SV('<path d="M4 6h16M7 12h10M10 18h4"/>'),
    chart: SV('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>')
  };

  const CSS = '<style data-keep id="chcss">' +
    ':root{--z-hd:#0B1B3F;--z-bg:#E9EDF3;--z-out:#DCE5F7;--z-out-i:#0F172A;--z-acc:#0B1B3F}html[data-theme=dark]:root{--z-hd:#121722;--z-bg:#000;--z-out:#24324F;--z-out-i:#F2F2F7;--z-acc:#F5C330}' +
    '.chZ{position:fixed;inset:0;z-index:28;display:flex;flex-direction:column;overscroll-behavior:none;background:var(--a-card);color:var(--a-ink);transform:translateX(0);transition:opacity .2s}.chZ[hidden]{display:none}' +
    '.chZH{background:var(--z-hd);color:#fff;padding:calc(env(safe-area-inset-top) + 8px) 12px 10px;display:flex;align-items:center;gap:10px;flex:0 0 auto}' +
    '.chZH svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.chZH button{flex:0 0 40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff}.chZH button:active{background:rgba(255,255,255,.15)}' +
    '.chZS{flex:1;display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;border-radius:12px;background:rgba(255,255,255,.14)}.chZS svg{width:20px;height:20px;opacity:.8}' +
    '.chZS input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#fff;font:500 15.5px "Be Vietnam Pro",sans-serif}.chZS input::placeholder{color:rgba(255,255,255,.7)}' +
    /* 4.11 tab cố định 4 cột + vạch trượt (Lucian #039/#048: lò xo .5s), danh sách lướt theo hướng bấm */
    '.chZT{position:relative;display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid var(--a-line);flex:0 0 auto;touch-action:manipulation;user-select:none;-webkit-user-select:none}' +
    '.chZT button{position:relative;padding:12px 2px 11px;font-weight:700;font-size:14px;color:var(--a-mut);white-space:nowrap;transition:color .35s cubic-bezier(.2,.8,.2,1)}.chZT button.on{color:var(--a-ink)}' +
    '.chZT button:focus-visible{outline:2px solid var(--z-acc);outline-offset:-4px;border-radius:8px}.chZT button i{font-style:normal;margin-left:4px;font-size:12px;font-weight:800;color:var(--a-red)}' +
    '.chZT .ind{position:absolute;left:0;bottom:-1px;width:25%;height:3px;display:flex;justify-content:center;transform:translateX(calc(var(--x,0) * 100%));transition:transform .5s cubic-bezier(.34,1.45,.64,1),opacity .25s}.chZT .ind:after{content:"";width:56%;border-radius:2px;background:var(--z-acc)}.chZT .ind.off{opacity:0}' +
    '.chZL{flex:0 0 auto;display:flex;align-items:center;gap:6px;min-height:44px;margin:-4px -16px -4px 0;padding:0 16px 0 12px;font-size:13.5px;font-weight:700;color:var(--a-ink);white-space:nowrap}.chZL svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.chZL.on{color:var(--a-ink)}.chZL.on span{padding:5px 10px;border-radius:999px;background:var(--a-navy,#0B1B3F);color:#fff;font-size:12.5px;display:flex;align-items:center;gap:5px}.chZL.on span svg{width:13px;height:13px;stroke-width:2.6}html[data-theme=dark] .chZL.on span{background:#F5C330;color:#111}' +
    '.chZB>.chZR,.chZB>.chZE,.chZB>.sk{transition:transform .55s cubic-bezier(.34,1.45,.64,1),opacity .35s cubic-bezier(.2,.8,.2,1)}.chZB.out>*{transform:translateX(calc(var(--d,1) * -60%));opacity:0;transition-duration:.3s}' +
    '.chZB.in>*{animation:chIn .55s cubic-bezier(.34,1.45,.64,1) both;animation-delay:calc(var(--k,0) * 45ms)}@keyframes chIn{from{transform:translateX(calc(var(--d,1) * 70%));opacity:0}}' +
    '.chSk{display:flex;align-items:center;gap:12px;padding:12px 16px}.chSk i{flex:0 0 52px;height:52px;border-radius:50%}.chSk span{flex:1}.chSk b,.chSk small{display:block;height:12px;border-radius:6px;margin:6px 0}.chSk b{width:55%}.chSk small{width:85%}' +
    '.chSk i,.chSk b,.chSk small{background:linear-gradient(90deg,var(--a-bsoft) 25%,var(--a-line) 50%,var(--a-bsoft) 75%);background-size:200% 100%;animation:chShim 1.2s linear infinite}@keyframes chShim{to{background-position:-200% 0}}' +
    '@media (prefers-reduced-motion:reduce){.chZT .ind,.chZB>*{transition:none!important;animation:none!important}.chZB.out>*{transform:none}}' +
    '.chZD{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;font-size:13px;color:var(--a-mut);border-bottom:1px solid var(--a-line);flex:0 0 auto}.chZD #chDuty{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chZD #chDuty b{color:var(--a-ink)}' +
    '.chZB{flex:1;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding-bottom:calc(var(--tb-h,66px) + 20px)}' +
    '.chZR{position:relative;overflow:hidden}.chZR .act{position:absolute;right:0;top:0;bottom:0;display:flex}.chZR .act button{width:76px;color:#fff;font-weight:800;font-size:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}' +
    '.chZR .act svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.chZR .act .tk{background:#475569}.chZR .act .dn{background:#16A34A}' +
    '.chZI{position:relative;display:flex;align-items:center;gap:12px;width:100%;padding:10px 16px;text-align:left;color:var(--a-ink);background:var(--a-card);transition:transform .25s}.chZI:active{background:var(--a-bsoft)}' +
    '.chZI .tx{flex:1;min-width:0;padding:4px 0;border-bottom:1px solid var(--a-line);align-self:stretch;display:flex;flex-direction:column;justify-content:center}.chZR:last-child .chZI .tx{border-bottom:0}' +
    '.chZI .l1,.chZI .l2{display:flex;align-items:center;gap:8px}.chZI .l1 b{flex:1;min-width:0;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chZI .l1 span{font-size:12px;color:var(--a-mut)}' +
    '.chZI .l2 small{flex:1;min-width:0;font-size:14px;color:var(--a-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}' +
    '.chZI.un .l1 b{font-weight:800}.chZI.un .l2 small{color:var(--a-ink);font-weight:700}.chZI.un .l1 span{color:var(--a-ink);font-weight:700}' +
    '.chZI .l2 em{font-style:normal;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:var(--a-red);color:#fff;font:800 11.5px/20px "Be Vietnam Pro",sans-serif;text-align:center}' +
    '.chZI .wt{font-size:12px;font-weight:800;padding:2px 7px;border-radius:8px;background:var(--a-rsoft);color:#BE123C;white-space:nowrap}html[data-theme=dark] .chZI .wt{color:#FDA4AF}.chZI .wt.v{background:#FEF3C7;color:#92400E}html[data-theme=dark] .chZI .wt.v{background:#3A2A06;color:#FCD34D}.chZI .wt.n{background:var(--a-bsoft);color:var(--a-mut)}html[data-theme=dark] .chZI .wt.n{color:var(--a-mut)}.chZI .l1 .nh{display:flex;align-items:center;gap:4px;font-weight:700;color:var(--a-green)!important}.chZI .l1 .nh svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.chZI .ok{font-size:12px;font-weight:800;padding:2px 7px;border-radius:8px;background:var(--a-gsoft);color:var(--a-green)}' +
    '.chZI .who{font-size:12px;font-weight:700;color:var(--a-mut);white-space:nowrap}' +
    '.chTg{font-size:12px;font-weight:800;padding:2px 7px;border-radius:8px;white-space:nowrap;background:var(--a-bsoft);color:var(--a-ink)}.chTg.tv{background:#FEF3C7;color:#92400E}.chTg.hen{background:#DBEAFE;color:#1E40AF}.chTg.chot{background:var(--a-gsoft);color:var(--a-green)}.chTg.ko{background:var(--a-bsoft);color:var(--a-mut)}' +
    'html[data-theme=dark] .chTg.tv{background:#3A2A06;color:#FCD34D}html[data-theme=dark] .chTg.hen{background:#172554;color:#93C5FD}' +
    '.chSt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}.chSt div{background:var(--a-bsoft);border-radius:12px;padding:10px;text-align:center}.chSt b{display:block;font:800 22px "Big Shoulders Display","Be Vietnam Pro",sans-serif}.chSt small{font-size:12px;color:var(--a-mut);font-weight:700}' +
    '.chPr{display:flex;justify-content:space-between;padding:9px 0;border-top:1px solid var(--a-line);font-size:14px}.chPr span{color:var(--a-mut)}' +
    '.chAv{position:relative;flex:0 0 52px;height:52px;border-radius:50%;background:var(--a-bsoft);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:19px;color:var(--a-ink)}' +
    '.chAv img{width:100%;height:100%;border-radius:50%;object-fit:cover}.chAv i{position:absolute;right:-3px;bottom:-3px;width:20px;height:20px;border-radius:50%;background:var(--a-card);box-shadow:0 0 0 2px var(--a-card)}.chAv i svg{display:block;width:20px;height:20px}' +
    '.chAv.sm{flex:0 0 28px;height:28px;font-size:12px}.chAv.sm i{display:none}' +
    '.chZE{text-align:center;color:var(--a-mut);padding:48px 24px;font-weight:600;font-size:14.5px}.chZE svg{display:block;width:56px;height:56px;margin:0 auto 12px;fill:none;stroke:currentColor;stroke-width:1.5;opacity:.5}' +
    '.chZE .a3-btn{margin-top:14px}' +
    /* khung chat */
    '.chZC{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:var(--z-bg);transform:translateX(100%);transition:transform .3s cubic-bezier(.2,.8,.2,1)}.chZC.on{transform:none}' +
    '.chZC .chZH .nm{flex:1;min-width:0}.chZC .chZH .nm b{display:block;font-size:16.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chZC .chZH .nm small{display:block;font-size:12px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.chZP{display:flex;align-items:center;gap:10px;padding:8px 14px;background:var(--a-card);border-bottom:1px solid var(--a-line);font-size:13.5px;flex:0 0 auto}.chZP svg{flex:0 0 18px;width:18px;height:18px;fill:none;stroke:var(--a-mut);stroke-width:2}' +
    '.chZP span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.chZO{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 14px;background:var(--a-rsoft);color:#9F1239;font-size:14px;font-weight:700;line-height:1.35}.chZO[hidden]{display:none}.chZO.v{background:#FEF3C7;color:#78350F}html[data-theme=dark] .chZO{color:#FDA4AF}html[data-theme=dark] .chZO.v{background:#3A2A06;color:#FCD34D}.chZO span{flex:1;min-width:0}.chZO button{flex:0 0 auto;min-height:44px;padding:0 18px;border-radius:12px;background:#0B1B3F;color:#fff;font-size:14.5px;font-weight:800}html[data-theme=dark] .chZO button{background:#F5C330;color:#111}' +
    '.chZM{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:10px 10px 6px;display:flex;flex-direction:column}' +
    '.chDv{align-self:center;margin:12px 0 8px;padding:3px 10px;border-radius:10px;background:rgba(15,23,42,.12);color:var(--a-ink);font-size:12px;font-weight:700}html[data-theme=dark] .chDv{background:#1C1C1E}' +
    '.chG{display:flex;align-items:flex-end;gap:6px;margin-top:6px}.chG.out{justify-content:flex-end}.chG .bs{display:flex;flex-direction:column;gap:2px;max-width:78%}.chG.out .bs{align-items:flex-end}.chG.in .bs{align-items:flex-start}' +
    '.chB{padding:8px 12px;border-radius:16px;font-size:15.5px;line-height:1.4;white-space:pre-wrap;word-break:break-word;box-shadow:0 1px 1px rgba(15,23,42,.08)}' +
    '.chG.in .chB{background:var(--a-card);color:var(--a-ink)}.chG.out .chB{background:var(--z-out);color:var(--z-out-i)}' +
    '.chB.im{padding:3px;background:transparent!important;box-shadow:none}.chB img{display:block;max-width:100%;max-height:300px;border-radius:13px}.chB a{color:inherit}' +
    '.chRt{display:flex;gap:2px;margin:-4px 0 -8px;justify-content:flex-end}.chRt button{width:44px;height:44px;border:0;background:none;color:var(--a-mut);display:flex;align-items:center;justify-content:center;border-radius:8px}.chRt button svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8}.chRt button.on{color:var(--a-ink);background:var(--a-line)}' +
    '.chDf{flex:0 0 auto;padding:8px 12px;background:var(--a-card);border-top:1px solid var(--a-line);font-size:13px}.chDf[hidden]{display:none}.chDf .t{display:flex;align-items:center;gap:6px;font-weight:700;color:var(--a-mut);font-size:12px}.chDf .t svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8}.chDf .x{margin:4px 0 6px;white-space:pre-wrap;max-height:90px;overflow:auto}.chDf .a3-row{gap:6px}.chDf .a3-chip{min-height:32px}' +
    /* 4.38.0 báo giá 1 chạm + dòng máy nhớ (tên lớp riêng bg5-*, vì .pv .ft .hd đã có ở màn khác) */
    '.chBg{flex:0 0 auto;max-height:62vh;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px 12px;background:var(--a-card);border-top:2px solid #E3B341}.chBg[hidden]{display:none}.bg5-h{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:800;color:var(--a-ink)}.bg5-h svg{flex:0 0 18px;width:18px;height:18px;fill:none;stroke:#B7791F;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}html[data-theme=dark] .bg5-h svg{stroke:#F5C330}.bg5-h span{flex:1;min-width:0}' +
    '.bg5-h button{min-height:44px;margin:-10px -6px -10px 0;padding:0 8px;font-size:13px;font-weight:700;color:var(--a-mut)}' +
    '.bg5-m{display:grid;grid-template-columns:minmax(0,1fr) 132px;gap:0 10px;align-items:center;margin-top:8px}.bg5-n{display:flex;align-items:center;gap:6px;min-height:46px;padding:0;text-align:left;font-size:14px;font-weight:600;line-height:1.3;color:var(--a-ink)}.bg5-n svg{flex:0 0 15px;width:15px;height:15px;fill:none;stroke:var(--a-mut);stroke-width:2;stroke-linejoin:round}.bg5-n i{font-style:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.chBg .a3-in{min-height:46px;margin:0;min-width:0}.chBg .bg5-g{font-weight:800;text-align:right;font-size:17px;padding-left:8px;padding-right:12px}.bg5-g::placeholder{font-weight:500;font-size:16px;opacity:.6}.bg5-c{grid-column:1/-1;justify-self:end;min-height:36px;padding:0 2px;font-size:12.5px;font-weight:600;color:var(--a-mut);text-align:right}.bg5-c b{color:var(--z-acc);text-decoration:underline;text-underline-offset:3px}' +
    '.bg5-p{margin-top:8px;padding:9px 12px;border-radius:12px;background:var(--z-out);color:var(--z-out-i);font-size:14px;line-height:1.4;white-space:pre-wrap}.bg5-p.bad{background:var(--a-rsoft);color:#BE123C;font-weight:700}html[data-theme=dark] .bg5-p.bad{color:#FDA4AF}.bg5-p:empty{display:none}.bg5-f{display:flex;gap:8px;margin-top:10px}.bg5-f .a3-btn{min-height:46px}.bg5-f .a3-btn:disabled{opacity:.4}.bg5-f .a3-btn.sec{flex:0 0 auto;width:auto;padding:0 14px;font-size:14px}.chBg .bg5-i{margin-top:8px}' +
    '.chZC.bg5-on .chZP,.chZC.bg5-on .chZO,.chZC.bg5-on .chZW,.chZC.bg5-on .chZF{display:none}.chZC.bg5-on .chBg{max-height:none;padding-bottom:12px}' +
    '.chZP .mm{flex:1 1 100%;padding:0;text-align:left;font-size:12.5px;line-height:1.45;color:var(--a-mut);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.chZP .mm.mo{display:block}.chZP .mm b{color:var(--a-ink)}.chZP .mm i{font-style:normal;display:block;margin-top:2px}' +
    '.chHc{margin-bottom:10px}.chHc .a3-ta{margin-top:6px}.hc5-q{font-size:15px;font-weight:800;line-height:1.35;margin-top:2px}.hc5-n{margin:8px 0 0;font-size:13px;line-height:1.45;color:var(--a-mut)}.hc5-f{display:flex;gap:8px;margin-top:10px}.hc5-f .a3-btn{min-height:44px}.hc5-f .a3-btn.sec{flex:0 0 34%}' +
    '.chSec{background:var(--a-card);border:1px solid var(--a-line);border-radius:14px;margin:0 0 8px}.chSec>summary{display:flex;align-items:center;gap:8px;padding:13px 14px;cursor:pointer;list-style:none}.chSec>summary::-webkit-details-marker{display:none}.chSec>summary b{flex:1;font-size:15px}.chSec>summary span{font-size:12.5px;color:var(--a-mut);max-width:50%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chSec>summary span i{font-style:normal}.chSec>summary:after{content:"";width:8px;height:8px;border-right:2px solid var(--a-mut);border-bottom:2px solid var(--a-mut);transform:rotate(-45deg);transition:transform .2s}.chSec[open]>summary:after{transform:rotate(45deg)}.chSec .bd{padding:0 14px 14px}' +
    '.chL{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;margin:10px 0 4px}.chQ{flex:0 0 20px;width:20px;height:20px;border-radius:50%;border:1.5px solid var(--a-mut);background:none;color:var(--a-mut);font-size:12px;font-weight:800;line-height:1;padding:0;display:inline-flex;align-items:center;justify-content:center}' +
    '.chS1{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--a-line);font-size:14px;font-weight:600}.chS1>span{flex:1}.chS1 input[type=checkbox]{width:22px;height:22px;accent-color:#0B1B3F}.chSub{margin-top:10px}.chSub>summary{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--a-mut);cursor:pointer}.chSv{position:sticky;bottom:8px;margin-top:6px;width:100%}.chHp ol{padding-left:18px;margin:0}.chHp li{margin:0 0 6px}' +
    '.chB.pend{opacity:.55}.chT{font-size:12px;color:var(--a-mut);margin:2px 4px 0}.chT b{font-weight:800;color:var(--a-ink)}.chG .sp{flex:0 0 28px}' +
    /* 4.11 tin máy (AI): viền xanh + logo AI ở góc · tin NV: tên ngay dưới tin · tin mới nảy lên (Lucian #078) */
    '.chG.out .chB{border-radius:18px 18px 6px 18px}.chG.in .chB{border-radius:18px 18px 18px 6px}' +
    '.chB.ai{position:relative;background:#ECFDF5!important;color:#064E3B!important;box-shadow:inset 0 0 0 1.5px #10B981;margin-top:8px}html[data-theme=dark] .chB.ai{background:#062A20!important;color:#D1FAE5!important;box-shadow:inset 0 0 0 1.5px #34D399}' +
    '.chB.ai.im{box-shadow:0 0 0 1.5px #10B981}.chAi{position:absolute;top:-9px;left:-8px;width:22px;height:22px;border-radius:50%;background:#10B981;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px var(--z-bg)}' +
    '.chAi svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.chT.ai b{color:#047857}html[data-theme=dark] .chT.ai b{color:#34D399}' +
    '.chG.nw{animation:chUp .5s cubic-bezier(.34,1.45,.64,1)}.chG.out.nw{transform-origin:100% 100%}@keyframes chUp{from{opacity:0;transform:translateY(16px) scale(.9)}}' +
    '@media (prefers-reduced-motion:reduce){.chG.nw{animation:none}}' +
    '.chZW{flex:0 0 auto;text-align:center;font-size:12px;font-weight:700;color:var(--a-mut);padding:4px 10px}.chZW.bad{color:var(--a-red)}' +
    '.chZQ{flex:0 0 auto;max-height:40vh;overflow-y:auto;background:var(--a-card);border-top:1px solid var(--a-line)}.chZQ[hidden]{display:none}' +
    '.chZQ button{display:block;width:100%;text-align:left;padding:12px 16px;font-size:14.5px;color:var(--a-ink);border-bottom:1px solid var(--a-line)}.chZQ button:active{background:var(--a-bsoft)}' +
    '.chZQ .hd{padding:10px 16px 6px;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--a-mut)}' +
    '.chZF{flex:0 0 auto;display:flex;align-items:flex-end;gap:4px;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:var(--a-card);border-top:1px solid var(--a-line)}' +
    '.chZF button{flex:0 0 42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--a-mut)}.chZF button.on{color:var(--z-acc)}' +
    '.chZF svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.chZF .sd{color:var(--z-acc)}.chZF .sd svg{width:26px;height:26px}' +
    '.chZF textarea{flex:1;min-height:42px;max-height:130px;resize:none;border:0;outline:0;padding:10px 4px;background:transparent;color:var(--a-ink);font:500 16px/1.35 "Be Vietnam Pro",sans-serif}' +
    '.chZF button:disabled{opacity:.4}.chZIp{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--a-card);border-top:1px solid var(--a-line);font-size:13px;font-weight:700}' +
    '.chZIp img{width:52px;height:52px;object-fit:cover;border-radius:10px}.chZIp span{flex:1}.chZIp[hidden]{display:none}' +
    '.chNt .a3-in,.chNt .a3-ta{margin-top:6px}' +
    '@media (max-width:1023px){.tb4.tb5{grid-template-columns:repeat(5,minmax(0,1fr))}.tb4.tb5 button{font-size:12px;white-space:nowrap;letter-spacing:-.01em}}' +
    '@media (min-width:1024px){.chZ,.chZC{left:calc(var(--lp-x) + 244px);right:var(--lp-x)}.chZB{padding-bottom:24px}}' +
    '.chCf .lb{display:block;font-weight:800;font-size:13px;margin:10px 0 6px}.chCf .a3-in,.chCf .a3-ta,.chCf .a3-sel{margin-bottom:6px}.chCf .ok{color:var(--a-green);font-weight:800}.chCf .bad{color:var(--a-red);font-weight:800}' +
    '.chCf ol{margin:6px 0 10px;padding-left:20px;font-size:13.5px;line-height:1.5}.chCf ol li{margin-bottom:4px}.chCf code{font-size:12px;word-break:break-all;background:var(--a-bsoft);padding:1px 5px;border-radius:6px}' +
    '.chCp2{display:flex;gap:6px;align-items:center;margin-bottom:6px}.chCp2 input{flex:1;margin:0!important}.chCp2 button{flex:0 0 auto;min-height:40px!important;width:auto!important;padding:0 12px!important;font-size:13px!important}' +
    '.chSw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--a-line)}.chSw small{display:block;color:var(--a-mut);font-size:12.5px}.chSw input{width:46px;height:28px;accent-color:#0B1B3F}' +
    '</style>';
  function css() { if (!document.getElementById('chcss')) document.head.insertAdjacentHTML('beforeend', CSS); }

  /* ---------------- nút "Tin nhắn" ở thanh dưới ---------------- */
  function navBtn() {
    const nav = document.querySelector('.tb4'); if (!nav) return null;
    let b = nav.querySelector('[data-chat=nav]');
    const on = !!(C.b && C.b.on);
    if (!on) { if (b) { b.remove(); nav.classList.remove('tb5'); } return null; }
    if (!b) {
      const cv = nav.querySelector('[data-tab=cv]');
      cv.insertAdjacentHTML('afterend', '<button type="button" data-chat="nav" aria-label="Tin nhắn">' + I.mess + 'Tin nhắn<em id="chN" hidden></em></button>');
      b = nav.querySelector('[data-chat=nav]');
      nav.classList.add('tb5');
    }
    const n = C.b.wait || 0, em = b.querySelector('em');
    em.hidden = !n; em.textContent = n > 99 ? '99+' : n;
    return b;
  }
  async function badge() {
    if (!localStorage.getItem('tok') || !A()) return;
    try { C.b = await J('/api/chat/badge'); try { localStorage.setItem('chB', JSON.stringify(C.b)); } catch (e) {} navBtn(); if (C.b.on && (!C.ls.wait || Date.now() - C.ls.wait.t > 50000) && (!C.z || C.z.el.hidden)) setTimeout(() => nap('wait').catch(() => {}), C.ls.wait ? 0 : 1200); } catch (e) {}
  }
  /** Tải 1 tab danh sách (nhớ lại trong bộ nhớ). Tab Chờ thì tải sẵn luôn tin của 4 khách đầu */
  async function nap(f, q) {
    const d = await J('/api/chat?f=' + f + '&q=' + encodeURIComponent(q || '')); d.t = Date.now(); C.meta = d;
    if (!q) C.ls[f] = d;
    if (f === 'wait' && !q) { if (C.b) { C.b.wait = d.items.length; navBtn(); } if (C.z && !C.z.el.hidden) napTin(d.items.slice(0, 4)); }
    return d;
  }
  async function napTin(L) {
    if (C.nt) return; C.nt = 1;
    for (const c of L) { const m = C.ms[c.id]; if ((m && m.at >= c.at) || C.conv === c.id) continue; try { nhoTin(c.id, await J('/api/chat/m?pre=1&id=' + encodeURIComponent(c.id))); } catch (e) { break; } }
    C.nt = 0;
  }
  function nhoTin(id, r) { delete C.ms[id]; C.ms[id] = { conv: r.conv, msgs: r.msgs, more: r.more, at: r.conv.at, now: r.now, t: Date.now() }; const k = Object.keys(C.ms); if (k.length > 30) delete C.ms[k[0]]; }
  /** Vẽ nút ngay từ bản nhớ lần trước (chờ thanh dưới có sẵn), rồi badge() cập nhật sau */
  function navWait(k) { if (!C.b || !C.b.on) return; if (navBtn() || (k = (k || 0) + 1) > 40) return; setTimeout(() => navWait(k), 50); }
  function home() { return ''; }   // đã có nút riêng ở thanh dưới

  /* ---------------- danh sách (toàn màn) ---------------- */
  // logo nguồn tin: tròn, cùng kích thước
  const LOGO = {
    fb: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#0866FF"/><path fill="#fff" d="M13.4 24v-8.6h2.9l.45-3.4H13.4V9.9c0-.97.28-1.64 1.68-1.64h1.78V5.2a24 24 0 0 0-2.6-.13c-2.58 0-4.34 1.57-4.34 4.46V12H7v3.4h2.92V24z"/></svg>',
    zl: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#0068FF"/><text x="12" y="14.6" text-anchor="middle" fill="#fff" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="7.6" letter-spacing="-.2">Zalo</text></svg>'
  };
  const nm = c => (c.name || 'Khách ' + SRC[c.src]) + (c.phone ? ' - ' + c.phone : '');   // VD: Thọ - 0904807384
  function avHtml(c, sm) {
    const ini = esc((c.name || 'K').trim().split(/\s+/).pop().charAt(0).toUpperCase());
    return '<span class="chAv' + (sm ? ' sm' : '') + '">' + (c.av ? '<img src="' + esc(c.av) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode(\'' + ini + '\'))">' : ini) +
      '<i class="' + c.src + '">' + LOGO[c.src] + '</i></span>';
  }
  const TAGS = { tv: 'Đang tư vấn', hen: 'Hẹn qua xem', chot: 'Đã chốt', ko: 'Không mua' };
  const TABS = [['wait', 'Chờ'], ['all', 'Tất cả'], ['mine', 'Của tôi'], ['done', 'Xong']], TAGK = Object.keys(TAGS);
  const FORD = TABS.map(x => x[0]).concat(TAGK);
  /** Vì sao khách chờ + chờ bao lâu. Đỏ: đặt hàng, phàn nàn, sắp hết hạn trả lời · vàng: hỏi giá, cần gọi, cần nhân viên · xám: còn lại */
  const choHtml = (c, m, d) => { const k = c.cho || 'cho', t = ((d && d.ten) || {})[k] || 'Chờ', do_ = k === 'dat' || k === 'kn' || c.gap;
    return '<span class="wt' + (do_ ? '' : k === 'cho' ? ' n' : ' v') + '">' + t + (c.gap ? ' · còn ' + gon(Math.floor(c.con / 60000)) : (k === 'cho' ? ' ' : ' · ') + gon(m)) + '</span>'; };
  const gon = m => m < 60 ? m + ' phút' : m < 1440 ? Math.floor(m / 60) + ' giờ' : Math.floor(m / 1440) + ' ngày';
  const tagHtml = t => TAGS[t] ? '<span class="chTg ' + t + '">' + TAGS[t] + '</span>' : '';
  function list() {
    css();
    if (C.z) { C.z.el.hidden = false; lock(true); navOn(true); if (C.b && C.b.wait && C.z.st.f !== 'wait') C.z.go('wait', true); else C.z.load(); return C.z; }
    const st = { f: 'wait', q: '', d: null, tq: 0 };
    const el = document.createElement('div'); el.className = 'chZ';
    el.innerHTML = '<div class="chZH"><label class="chZS">' + I.search + '<input type="search" placeholder="Tìm tên, số điện thoại, nội dung" id="chQ"></label><button type="button" data-z="st" aria-label="Báo cáo tin nhắn" hidden>' + I.chart + '</button><button type="button" data-z="cfg" aria-label="Cài đặt" hidden>' + I.gear + '</button></div>' +
      '<div class="chZT" role="tablist">' + TABS.map(x => '<button type="button" role="tab" data-f="' + x[0] + '" aria-selected="' + (x[0] === st.f) + '"' + (x[0] === st.f ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '<span class="ind" aria-hidden="true"></span></div>' +
      '<div class="chZD"><span id="chDuty"></span><button type="button" class="chZL" id="chLoc" data-z="loc"></button></div><div class="chZB" id="chLs">' + skRows() + '</div>';
    document.body.appendChild(el);
    const $ = id => el.querySelector('#' + id);
    const locBtn = () => { const b = $('chLoc'), t = TAGS[st.f]; b.classList.toggle('on', !!t); b.innerHTML = t ? '<span>' + t + I.x + '</span>' : I.loc + 'Lọc'; b.setAttribute('aria-label', t ? 'Bỏ lọc ' + t : 'Lọc theo nhãn'); };
    const draw = () => {
      const d = st.d;
      el.querySelector('[data-z=cfg]').hidden = !d.adm; el.querySelector('[data-z=st]').hidden = !d.adm;
      $('chDuty').innerHTML = 'Hôm nay trực: <b>' + esc(short(d.duty) || 'chưa có') + '</b>' + (d.conn.fb || d.conn.zl ? ' · ' + [d.conn.fb ? 'Facebook' : '', d.conn.zl ? 'Zalo' : ''].filter(Boolean).join(' + ') : '');
      const w = el.querySelector('[data-f=wait]'); w.innerHTML = 'Chờ' + (C.b && C.b.wait ? '<i>' + C.b.wait + '</i>' : '');
      let h = '';
      if (!d.conn.fb && !d.conn.zl) h = '<div class="chZE">' + I.mess + (d.adm ? 'Chưa kết nối Fanpage hoặc Zalo OA.<br><button class="a3-btn" data-z="cfg">Mở cài đặt kết nối</button>' : 'ADMIN chưa kết nối Fanpage / Zalo OA.') + '</div>';
      else if (!d.items.length) h = '<div class="chZE">' + I.check + (st.f === 'wait' ? 'Không có khách nào đang chờ.' : st.q ? 'Không tìm thấy.' : 'Chưa có cuộc trò chuyện nào.') + '</div>';
      else h = d.items.map(c => {
        const wt = c.wait && c.st === 'open' ? Math.max(0, Math.round((d.now - c.wait) / 60000)) : -1;
        const toi = c.who === d.me && c.nhan;   // khách tôi đã bấm Nhận
        return '<div class="chZR" data-id="' + esc(c.id) + '"><div class="act"><button type="button" class="tk" data-a="' + (toi ? 'free' : 'take') + '">' + I.user + (toi ? 'Bỏ nhận' : 'Nhận') + '</button>' +
          '<button type="button" class="dn" data-a="' + (c.st === 'done' ? 'open' : 'done') + '">' + I.check + (c.st === 'done' ? 'Mở lại' : 'Xong') + '</button></div>' +
          '<button type="button" class="chZI' + (c.unread ? ' un' : '') + '">' + avHtml(c) + '<span class="tx"><span class="l1"><b>' + esc(nm(c)) + '</b>' + (wt >= 0 && c.nhan && c.who ? '<span class="nh">' + I.check + esc(short(c.who)) + '</span>' : '<span>' + esc(when(c.at)) + '</span>') + '</span>' +
          '<span class="l2"><small>' + esc(wt >= 0 && c.itx ? c.itx : (c.dir === 'out' ? 'Bạn: ' : '') + (c.text || '')) + '</small>' +
          (wt >= 0 ? choHtml(c, wt, d) : c.tag ? tagHtml(c.tag) : c.st === 'done' ? '<span class="ok">Xong</span>' : c.who ? '<span class="who">' + esc(short(c.who)) + '</span>' : '') +
          (c.unread && wt < 0 ? '<em>' + (c.unread > 9 ? '9+' : c.unread) + '</em>' : '') + '</span></span></button></div>';
      }).join('');
      const ls = $('chLs');
      if (st.anim) {   // vừa đổi tab: từng dòng lướt vào theo hướng bấm, so le 45ms
        st.anim = 0; ls.classList.remove('out'); ls.innerHTML = h;
        [].forEach.call(ls.children, (r, k) => r.style.setProperty('--k', Math.min(k, 8)));
        ls.classList.remove('in'); void ls.offsetWidth; ls.classList.add('in');
        clearTimeout(st.ta); st.ta = setTimeout(() => ls.classList.remove('in'), 1000);
      } else if (ls.dataset.h !== h) ls.innerHTML = h;
      ls.dataset.h = h;
    };
    const load = () => { const f = st.f, q = st.q, seq = st.seq = (st.seq || 0) + 1;
      return nap(f, q).then(d => { if (seq !== st.seq) return; st.d = d; draw(); }).catch(e => { if (seq !== st.seq) return; st.anim = 0; $('chLs').innerHTML = '<div class="chZE">' + esc(e.message) + '</div>'; $('chLs').dataset.h = ''; }); };
    const ind = () => { const i = TABS.findIndex(x => x[0] === st.f), b = el.querySelector('.chZT .ind'); if (i >= 0) b.style.setProperty('--x', i); b.classList.toggle('off', i < 0); };
    /** đổi tab/nhãn: vạch trượt ngay, dòng cũ lướt ra, khung xương lướt vào, có dữ liệu thì dòng mới lướt vào */
    const go = (f, quiet) => {
      if (f === st.f && !quiet) return;
      const d = FORD.indexOf(f) >= FORD.indexOf(st.f) ? 1 : -1, ls = $('chLs');
      st.f = f;
      locBtn(); el.querySelectorAll('.chZT [data-f]').forEach(b => { const on = b.dataset.f === f; b.classList.toggle('on', on); if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', on); });
      ind(); ls.style.setProperty('--d', d); ls.scrollTop = 0;
      const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (C.ls[f] && !st.q) { st.d = C.ls[f]; st.anim = !RM && !quiet ? 1 : 0; ls.dataset.h = ''; ls.classList.remove('out'); draw(); }   // đã tải rồi: hiện ngay, tải lại ngầm
      else if (!RM && !quiet) { ls.classList.remove('in'); ls.classList.add('out'); setTimeout(() => { if (ls.classList.contains('out')) { ls.classList.remove('out'); ls.innerHTML = skRows(); ls.dataset.h = ''; } }, 220); st.anim = 1; }
      else { ls.innerHTML = skRows(); ls.dataset.h = ''; }
      return load();
    };
    ind(); locBtn(); if (C.ls.wait) { st.d = C.ls.wait; draw(); }
    // vuốt trái 1 dòng = hiện nút Nhận / Xong
    let sw = null;
    const shut = () => el.querySelectorAll('.chZI.op').forEach(x => { x.classList.remove('op'); x.style.transform = ''; });
    el.addEventListener('touchstart', e => { const r = e.target.closest('.chZI'); if (!r) return; sw = { r, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, go: false, open: r.classList.contains('op') }; }, { passive: true });
    el.addEventListener('touchmove', e => {
      if (!sw) return;
      const dx = e.touches[0].clientX - sw.x, dy = e.touches[0].clientY - sw.y;
      if (!sw.go) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) sw.go = true; else if (Math.abs(dy) > 10) { sw = null; return; } else return; }
      sw.dx = dx; const x = Math.max(-152, Math.min(0, (sw.open ? -152 : 0) + dx));
      sw.r.style.transition = 'none'; sw.r.style.transform = 'translateX(' + x + 'px)';
    }, { passive: true });
    el.addEventListener('touchend', () => {
      if (!sw) return; const r = sw.r; r.style.transition = '';
      if (sw.go) { const op = (sw.open ? -152 : 0) + sw.dx < -70; shut(); if (op) { r.classList.add('op'); r.style.transform = 'translateX(-152px)'; } r.dataset.sw = '1'; setTimeout(() => { delete r.dataset.sw; }, 50); }
      sw = null;
    });
    el.addEventListener('click', async e => {
      const f = e.target.closest('[data-f]');
      if (f) { const v = f.dataset.f; return go(v === st.f && TAGS[v] ? 'all' : v); }
      if (e.target.closest('[data-z=loc]')) {
        if (TAGS[st.f]) return go('wait');
        const s = A().sheet({ title: 'Lọc theo nhãn khách', full: false, html: '<div class="ml">' + TAGK.map(k => '<button type="button" class="mr" data-lc="' + k + '"><b>' + TAGS[k] + '</b></button>').join('') + '</div>' });
        s.body.addEventListener('click', ev => { const b = ev.target.closest('[data-lc]'); if (b) { s.close(); go(b.dataset.lc); } });
        return;
      }
      if (e.target.closest('[data-z=cfg]')) return cfgSheet(load);
      if (e.target.closest('[data-z=st]')) return statsSheet();
      const a = e.target.closest('.act [data-a]');
      if (a) { try { await J('/api/chat/act', { id: a.closest('.chZR').dataset.id, a: a.dataset.a }); shut(); load(); badge(); } catch (er) { toast(er.message, 'err'); } return; }
      const r = e.target.closest('.chZI'); if (!r || r.dataset.sw) return;
      if (r.classList.contains('op')) return shut();
      shut(); chat(r.closest('.chZR').dataset.id);
    });
    $('chQ').addEventListener('input', e => { clearTimeout(st.tq); st.tq = setTimeout(() => { st.q = e.target.value.trim(); load(); }, 350); });
    const tm = setInterval(() => { if (!el.hidden && !document.hidden && !C.conv) load(); }, 5000);
    C.z = { el, load, tm, st, go };
    lock(true); navOn(true); load();
    return C.z;
  }
  const skRows = () => [0, 1, 2, 3, 4].map(() => '<div class="chSk" aria-hidden="true"><i></i><span><b></b><small></small></span></div>').join('');
  function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; }
  function navOn(on) {
    const b = document.querySelector('.tb4 [data-chat=nav]');
    if (on) { document.querySelectorAll('.tb4 button, .tb-top').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-current', x === b ? 'page' : 'false'); }); }
    else if (b) { b.classList.remove('on'); b.setAttribute('aria-current', 'false'); if (window.ux041) ux041((typeof S !== 'undefined' && S.main) || 'cv'); }
  }
  function closeList() { if (C.z && !C.z.el.hidden) { C.z.el.hidden = true; lock(false); navOn(false); badge(); } }

  /* ---------------- khung chat (toàn màn) ---------------- */
  function attHtml(a) {
    if (a.t === 'comment') return '<div style="font-size:12px;font-weight:700;opacity:.75;margin-bottom:3px">Bình luận trên bài viết' + (a.url ? ' · <a href="' + esc(a.url) + '" target="_blank" rel="noopener" style="text-decoration:underline">Xem bài</a>' : '') + '</div>';
    if ((a.t === 'image' || a.t === 'sticker') && a.url) return '<a href="' + esc(a.url) + '" target="_blank" rel="noopener"><img src="' + esc(a.url) + '" alt="Ảnh" loading="lazy" referrerpolicy="no-referrer"' + (a.t === 'sticker' ? ' style="max-height:120px"' : '') + ' onerror="this.parentNode.replaceWith(document.createTextNode(\'[Ảnh đã hết hạn xem]\'))"></a>';
    const lb = { image: 'Ảnh', sticker: 'Nhãn dán', video: 'Video', audio: 'Ghi âm', voice: 'Ghi âm', file: 'Tệp', location: 'Vị trí', link: 'Liên kết' }[a.t] || 'Tệp';
    return a.url ? '<a href="' + esc(a.url) + '" target="_blank" rel="noopener" style="text-decoration:underline">[' + lb + '] Mở</a>' : '[' + lb + ']';
  }
  function chat(id) {
    css();
    if (C.conv) closeChat();
    const st = { c: null, msgs: [], last: 0, first: 0, more: false, img: '', busy: false, now: Date.now(), at: Date.now(), tpl: [], fbTag: false };
    const el = document.createElement('div'); el.className = 'chZC';
    el.innerHTML = '<div class="chZH"><button type="button" data-k="back" aria-label="Quay lại">' + I.back + '</button><div class="nm"><b id="cN">…</b><small id="cS"></small></div>' +
      '<a id="cCall" hidden aria-label="Gọi" style="flex:0 0 40px;height:40px;display:flex;align-items:center;justify-content:center;color:#fff">' + I.phone + '</a>' +
      '<button type="button" data-k="menu" aria-label="Tuỳ chọn">' + I.menu + '</button></div>' +
      '<div class="chZO" id="cOr" hidden></div><div class="chZP" id="cPin" hidden></div><div class="chZM" id="cMs"><div class="sk" style="height:160px"></div></div>' +
      '<div class="chZW" id="cWin" hidden></div><div class="chZQ" id="cQ" hidden></div><div class="chDf" id="cDf" hidden></div><div class="chBg" id="cBg" hidden></div><div class="chZIp" id="cIp" hidden></div>' +
      '<div class="chZF"><button type="button" data-k="tpl" aria-label="Mẫu trả lời nhanh">' + I.zap + '</button><textarea id="cTx" rows="1" placeholder="Tin nhắn"></textarea>' +
      '<button type="button" data-k="img" aria-label="Gửi ảnh" id="cImgB">' + I.img + '</button><button type="button" class="sd" data-k="send" aria-label="Gửi" id="cSend" hidden>' + I.send + '</button></div>';
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    const $ = x => el.querySelector('#' + x), M = $('cMs');
    const meta = d => { if (!d) return; st.tpl = d.tpl || []; st.fbTag = d.fbTag; st.dmin = d.dmin || 3; st.me = d.me; st.ten = d.ten || {}; };
    meta(C.meta);
    const nowS = () => st.now + (Date.now() - st.at);
    const head = () => {
      const c = st.c; if (!c) return;
      const hk = JSON.stringify([c.name, c.who, c.st, c.phone, c.note, c.sum, c.draft, c.lastIn, c.xung, c.nick, c.bot, c.tag, c.cmt, c.lead, c.hs, c.bg && c.bg.at, c.cho, c.nhan, st.fbTag, Math.floor(nowS() / 60000)]);
      if (hk === st.hk) return; st.hk = hk;
      $('cN').textContent = nm(c);
      $('cS').textContent = SRC[c.src] + (c.xung ? ' · Gọi ' + (c.xung === 'chi' ? 'chị' : 'anh') + (c.nick ? ' ' + c.nick : '') : '') + (c.bot === 'on' ? ' · Máy đang trả lời' : '') + (c.who ? ' · ' + short(c.who) + (c.nhan ? ' đã nhận' : ' trực') : '') + (TAGS[c.tag] ? ' · ' + TAGS[c.tag] : c.st === 'done' ? ' · Đã xong' : '');
      const call = $('cCall'); call.hidden = !c.phone; if (c.phone) call.href = 'tel:' + c.phone.replace(/\s/g, '');
      const or = $('cOr'), oc = c.wait && !c.nhan && c.st === 'open' && ['dat', 'kn', 'goi'].indexOf(c.cho) >= 0; or.hidden = !oc;
      if (oc) { or.className = 'chZO' + (c.cho === 'goi' ? ' v' : ''); or.innerHTML = '<span>' + { dat: 'Khách đặt hàng, chưa ai nhận', kn: 'Khách đang phàn nàn, chưa ai nhận', goi: 'Khách để lại số, cần gọi' }[c.cho] + '</span><button type="button" data-k="nhan">Nhận khách</button>'; }
      const pin = $('cPin'), info = [c.phone, c.note].filter(Boolean).join(' · ');
      pin.hidden = !info && !c.sum && !c.hs;
      pin.innerHTML = (info ? I.pin + '<span>' + esc(info) + '</span>' : '') + (c.sum || c.hs ? '<button type="button" class="mm' + (st.mo ? ' mo' : '') + '" data-k="mm">' + (c.hs ? '<b>Máy nhớ:</b> ' + esc(c.hs) : '<b>Máy tóm tắt:</b> ' + esc(c.sum)) + (c.hs && c.sum && st.mo ? '<i><b>Tóm tắt:</b> ' + esc(c.sum) + '</i>' : '') + '</button>' : '');
      bgDraw();
      pin.style.flexWrap = 'wrap';
      const df = $('cDf'), d = c.draft;
      df.hidden = !d;
      if (d) {
        const left = Math.max(0, Math.ceil(((d.at || 0) + (st.dmin || 3) * 60000 - nowS()) / 60000));
        df.innerHTML = '<div class="t">' + I.bot + 'Máy soạn sẵn' + (left ? ' · tự gửi sau ' + left + ' phút nếu chưa ai trả lời' : ' · sắp tự gửi') + '</div><div class="x">' + esc((d.msgs || []).join('\n') + ((d.prods || []).length ? '\n+ ' + d.prods.map(p => p.name).join(', ') : '')) + '</div>' +
          '<div class="a3-row"><button type="button" class="a3-chip" data-k="dUse">Sửa rồi gửi</button><button type="button" class="a3-chip on" data-k="dSend">Gửi ngay</button><button type="button" class="a3-chip" data-k="dDrop">Bỏ</button></div>';
      }
      const lim = c.src === 'fb' ? (st.fbTag ? 7 * 864e5 : 864e5) : 7 * 864e5, left = c.lastIn ? lim - (nowS() - c.lastIn) : -1, w = $('cWin');
      w.hidden = !c.lastIn;
      if (c.cmt) { w.hidden = false; w.className = 'chZW'; w.textContent = 'Khách bình luận trên Fanpage: tin đầu tiên gửi riêng qua Messenger (chỉ chữ, 1 lần).'; return; }
      w.className = 'chZW' + (left < 2 * 3600e3 ? ' bad' : '');
      w.textContent = left <= 0 ? 'Đã hết hạn trả lời (' + (c.src === 'fb' ? (st.fbTag ? '7 ngày' : '24 giờ') : '7 ngày') + ' từ tin cuối của khách). Gọi điện nếu có số.' : 'Còn ' + dur(Math.floor(left / 60000)) + ' để trả lời';
    };
    /* báo giá 1 chạm: khách hỏi giá → gõ số, máy viết câu (máy chủ POST /api/chat/bg). Đang gõ dở thì không vẽ lại */
    const B = $('cBg');
    const bgDraw = () => {
      const g = st.c && st.c.bg, k = g ? 'g' + g.at : st.bgM ? 'm' : '';
      if (k === st.bgK || (k && st.bg && st.bg.some(i => i.gia))) return;
      st.bgK = k; B.hidden = !k;
      if (!k) { st.bg = null; B.innerHTML = ''; return; }
      const ten = g ? g.m : (st.c.cards || []).slice(0, 3);
      st.bg = (ten.length ? ten : ['']).map(t => ({ ten: t, gia: '', sua: !t })); st.bgG = ''; st.bgV = null; st.cu = {};
      bgForm(); bgXem(true);
    };
    const bgForm = () => {
      const g = st.c.bg;
      B.innerHTML = '<div class="bg5-h">' + I.tag + '<span>' + (g ? (g.ns ? 'Khách cần mẫu tầm ' + esc(g.ns) : 'Khách hỏi giá') : 'Báo giá cho khách') + '</span><button type="button" data-k="bgX">' + (g ? 'Bỏ qua' : 'Đóng') + '</button></div>' +
        st.bg.map((i, n) => '<div class="bg5-m">' + (i.sua ? '<input class="a3-in" data-bt="' + n + '" placeholder="Tên mẫu" value="' + esc(i.ten) + '">' : '<button type="button" class="bg5-n" data-k="bgS" data-n="' + n + '" aria-label="Sửa tên mẫu"><i>' + esc(i.ten) + '</i>' + I.pen + '</button>') +
          '<input class="a3-in bg5-g" data-bg="' + n + '" inputmode="decimal" autocomplete="off" placeholder="5990" aria-label="Giá" value="' + esc(i.gia) + '">' +
          (st.cu[i.ten] ? '<button type="button" class="bg5-c" data-k="bgC" data-n="' + n + '">' + (st.cu[i.ten].by ? esc(st.cu[i.ten].by) + ' báo ' : 'Đã báo ') + when(st.cu[i.ten].at).toLowerCase() + ': <b>' + esc(st.cu[i.ten].gia) + '</b></button>' : '') + '</div>').join('') +
        '<input class="a3-in bg5-i" id="bgGh" placeholder="Ghi chú thêm (VD: đã gồm công lắp)" value="' + esc(st.bgG) + '"' + (st.bg.some(i => i.gia) ? '' : ' hidden') + '>' +
        '<div class="bg5-p" id="bgPv"></div><div class="bg5-f">' + (st.bg.length < 5 ? '<button type="button" class="a3-btn sec" data-k="bgT">+ Mẫu</button>' : '') + '<button type="button" class="a3-btn" data-k="bgG" disabled>Gửi báo giá</button></div>';
      bgPv();
    };
    const bgPv = () => {
      const p = B.querySelector('#bgPv'), v = st.bgV; if (!p) return;
      p.textContent = v ? v.sai || v.text : ''; p.classList.toggle('bad', !!(v && v.sai)); B.querySelector('[data-k=bgG]').disabled = !(v && v.text);
    };
    const bgXem = first => {
      clearTimeout(st.bgT); const sq = st.bgQ = (st.bgQ || 0) + 1;
      st.bgT = setTimeout(async () => {
        if (!first && !st.bg.some(i => i.gia)) { st.bgV = null; return bgPv(); }
        try {
          const r = await J('/api/chat/bg', { id, xem: 1, cu: first ? 1 : undefined, ghi: st.bgG, items: st.bg.map(i => ({ ten: i.ten, gia: i.gia })) });
          if (sq !== st.bgQ || !st.bg) return;
          st.bgV = r.text || r.sai ? r : null;
          if (first && r.cu && Object.keys(r.cu).length && !st.bg.some(i => i.gia)) { st.cu = r.cu; bgForm(); } else bgPv();
        } catch (e) { if (sq === st.bgQ && !first) { st.bgV = { sai: e.message }; bgPv(); } }
      }, first ? 0 : 300);
    };
    const bgSend = async b => {
      b.disabled = true;
      try {
        const r = await J('/api/chat/bg', { id, ghi: st.bgG, items: st.bg.map(i => ({ ten: i.ten, gia: i.gia })) });
        if (B.contains(document.activeElement)) document.activeElement.blur();
        st.bg = null; st.bgM = false; if (r.id && r.id !== id) { closeChat(); return chat(r.id); }
        clearTimeout(st.bgF); el.classList.remove('bg5-on'); vv(); st.c = r.conv; head(); st.pl = false; await poll(); toBottom(); setTimeout(toBottom, 60); toast('Đã gửi báo giá'); badge();
      } catch (e) { toast(e.message, 'err'); b.disabled = false; }
    };
    B.addEventListener('input', e => {
      const t = e.target; if (!st.bg) return;
      if (t.dataset.bg) { st.bg[+t.dataset.bg].gia = t.value.trim(); B.querySelector('#bgGh').hidden = !st.bg.some(i => i.gia) && !st.bgG; } else if (t.dataset.bt) st.bg[+t.dataset.bt].ten = t.value.trim(); else if (t.id === 'bgGh') st.bgG = t.value.trim(); else return;
      bgXem();
    });
    /* đang gõ trong ô báo giá: ẩn dòng ghim + ô chat, co khung theo phần màn hình còn thấy trên bàn phím iPhone */
    const VV = window.visualViewport, vv = () => {
      const on = el.classList.contains('bg5-on') && VV && VV.height < innerHeight - 100;
      el.style.top = on ? VV.offsetTop + 'px' : ''; el.style.bottom = on ? 'auto' : ''; el.style.height = on ? VV.height + 'px' : '';
    };
    const bgOn = on => { clearTimeout(st.bgF); if (on) { el.classList.add('bg5-on'); vv(); toBottom(); } else st.bgF = setTimeout(() => { el.classList.remove('bg5-on'); vv(); toBottom(); }, 250); };
    B.addEventListener('focusin', e => { if (e.target.matches('input')) bgOn(true); });
    B.addEventListener('focusout', () => bgOn(false));
    if (VV) { VV.addEventListener('resize', vv); VV.addEventListener('scroll', vv); }
    const draw = () => {
      let h = st.more ? '<button type="button" class="a3-chip" data-k="older" style="align-self:center;margin:4px 0">Xem tin cũ hơn</button>' : '', dd = '';
      const ms = st.msgs;
      ms.forEach((m, i) => {
        const d = day(m.at), p = ms[i - 1], n = ms[i + 1];
        if (d !== dd) { dd = d; h += '<div class="chDv">' + hm(m.at) + ' ' + (d === day(Date.now()) ? 'Hôm nay' : d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4)) + '</div>'; }
        const same = (a, b) => a && b && a.dir === b.dir && a.by === b.by && day(a.at) === day(b.at) && Math.abs(b.at - a.at) < 5 * 60000;
        const first = !same(p, m), last = !same(m, n);
        const ai = m.dir === 'out' && m.by === 'Tự động', nw = st.shown && m.id && !st.shown.has(m.id) && !m.pend && (m.dir === 'in' || ai);
        if (first) h += '<div class="chG ' + m.dir + (nw ? ' nw' : '') + '">' + (m.dir === 'in' ? '<span class="sp"></span>' : '') + '<div class="bs">';
        const im = !m.text && (m.att || []).some(a => (a.t === 'image' || a.t === 'sticker') && a.url);
        h += '<div class="chB' + (im ? ' im' : '') + (ai ? ' ai' : '') + (m.pend ? ' pend' : '') + '">' + (ai && first ? '<span class="chAi" title="Máy trả lời tự động">' + I.bot + '</span>' : '') + (m.att || []).map(attHtml).join('') + (m.text ? esc(m.text).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" style="text-decoration:underline;word-break:break-all">$1</a>') : '') + '</div>';
        if (m.by === 'Tự động' && m.text && last) h += '<div class="chRt"><button type="button" data-k="rUp" data-mid="' + m.id + '" aria-label="Máy trả lời tốt"' + (m.rate > 0 ? ' class="on"' : '') + '>' + I.up + '</button><button type="button" data-k="rDn" data-mid="' + m.id + '" aria-label="Máy trả lời chưa tốt"' + (m.rate < 0 ? ' class="on"' : '') + '>' + I.down + '</button></div>';
        if (last) {
          h += '<div class="chT' + (ai ? ' ai' : '') + '">' + (m.pend ? 'Đang gửi…' : (m.dir === 'out' ? '<b>' + (ai ? 'Máy trả lời' : esc(short(m.by) || 'Cửa hàng')) + '</b> · ' : '') + hm(m.at)) + '</div></div></div>';
          if (m.dir === 'in') h = h.replace(/<span class="sp"><\/span>(?![\s\S]*<span class="sp"><\/span>)/, avHtml(st.c, true));
        }
      });
      M.innerHTML = h || '<div class="chZE">Chưa có tin.</div>';
      st.shown = new Set(ms.filter(m => m.id && !m.pend).map(m => m.id));
    };
    const toBottom = () => requestAnimationFrame(() => { M.scrollTop = M.scrollHeight; });
    const nearBottom = () => M.scrollHeight - M.scrollTop - M.clientHeight < 140;
    const take = r => { st.c = r.conv; if (r.now) { st.now = r.now; st.at = Date.now(); } };
    const load = async () => {
      const r = await J('/api/chat/m?seen=1&id=' + encodeURIComponent(id));
      const nb = !st.shown || nearBottom(), pd = st.msgs.filter(m => m.pend);
      nhoTin(id, r); lay(r); st.msgs = st.msgs.concat(pd);
      head(); draw(); if (nb) toBottom();
    };
    const lay = r => { take(r); st.msgs = r.msgs.slice(); st.more = r.more; st.last = r.msgs.length ? r.msgs[r.msgs.length - 1].id : 0; st.first = r.msgs.length ? r.msgs[0].id : 0; };
    const poll = async () => {
      if (!st.c || st.pl || !st.shown) return;
      st.pl = true;
      try {
        const r = await J('/api/chat/m?seen=1&id=' + encodeURIComponent(id) + '&after=' + st.last);
        take(r);
        r.msgs = r.msgs.filter(m => m.id > st.last);
        if (r.msgs.length) { const nb = nearBottom(); const pd = st.msgs.filter(m => m.pend); st.msgs = st.msgs.filter(m => !m.pend).concat(r.msgs, pd); st.last = r.msgs[r.msgs.length - 1].id; draw(); if (nb) toBottom(); }
        head();
      } catch (e) {}
      st.pl = false;
    };
    const act = async (a, extra) => { try { const r = await J('/api/chat/act', Object.assign({ id, a }, extra || {})); st.c = r.conv; head(); badge(); return true; } catch (e) { toast(e.message, 'err'); return false; } };
    const ta = $('cTx');
    const sync = () => { const has = !!ta.value.trim() || !!st.img; $('cSend').hidden = !has; $('cImgB').hidden = has; };
    const send = async () => {
      if (st.busy) return;
      const text = ta.value.trim(); if (!text && !st.img) return;
      st.busy = true; const img = st.img;
      const pm = { id: 'p' + Date.now(), pend: true, dir: 'out', text, att: img ? [{ t: 'image', url: img }] : [], at: nowS() };
      st.msgs = st.msgs.concat(pm); draw(); toBottom();
      ta.value = ''; ta.style.height = ''; st.img = ''; $('cIp').hidden = true; $('cIp').innerHTML = ''; sync();
      st.busy = false;
      try {
        const sr = await J('/api/chat/send', { id, text, img: img || undefined, fromDraft: st.fromDraft || undefined }); st.fromDraft = false;
        if (sr && sr.id && sr.id !== id) { closeChat(); return chat(sr.id); }   // trả lời bình luận → gộp vào cuộc Messenger
        st.msgs = st.msgs.filter(m => m !== pm); st.pl = false; await poll(); draw(); toBottom();
      } catch (e) {
        st.msgs = st.msgs.filter(m => m !== pm); draw();
        if (!ta.value.trim()) { ta.value = text; sync(); }
        toast(e.message, 'err');
      }
    };
    const menu = () => {
      const c = st.c; if (!c) return;
      const rows = [['bg', 'Báo giá cho khách'], c.who && c.nhan && (c.who === st.me || !st.me) ? ['free', 'Bỏ nhận khách này'] : ['take', 'Tôi nhận khách này' + (c.who && c.nhan ? ' (' + short(c.who) + ' đang giữ)' : '')], [c.st === 'done' ? 'open' : 'done', c.st === 'done' ? 'Mở lại cuộc trò chuyện' : 'Đánh dấu đã xong'],
        ['tagm', 'Gắn nhãn' + (TAGS[c.tag] ? ' (' + TAGS[c.tag] + ')' : '')], ['note', 'Tên gọi, anh/chị, SĐT & ghi chú']];
      rows.push(['lead', c.lead ? 'Đã chuyển sang Khách hàng (Tờ rơi)' : 'Chuyển sang Khách hàng (Tờ rơi)']);
      const s = A().sheet({ title: c.name || 'Khách', full: false, html: '<div class="ml">' + rows.map(r => '<button type="button" class="mr" data-m="' + r[0] + '"><b>' + esc(r[1]) + '</b></button>').join('') + '</div>' });
      s.body.addEventListener('click', e => {
        const tg = e.target.closest('[data-t]');
        if (tg) { s.close(); return act('tag', { tag: tg.dataset.t }); }
        const b = e.target.closest('[data-m]'); if (!b) return;
        const k = b.dataset.m;
        if (k === 'bg') { s.close(); st.bgM = true; st.bgK = ''; st.bg = null; bgDraw(); return; }
        if (k === 'tagm') {
          s.body.innerHTML = '<div class="ml">' + Object.keys(TAGS).map(t => '<button type="button" class="mr" data-t="' + t + '"><b>' + (c.tag === t ? '✓ ' : '') + TAGS[t] + '</b>' + (t === 'chot' || t === 'ko' ? '<small>Tự chuyển vào Đã xong</small>' : '') + '</button>').join('') +
            (c.tag ? '<button type="button" class="mr" data-t=""><b>Bỏ nhãn</b></button>' : '') + '</div>';
          return;
        }
        if (k === 'lead') { if (c.lead) return toast('Khách này đã có trong Khách hàng (Tờ rơi)'); s.close(); return J('/api/chat/act', { id, a: 'lead' }).then(r => { st.c = r.conv; head(); toast(r.msg || 'Đã chuyển'); }).catch(er => toast(er.message, 'err')); }
        if (k === 'zlinfo') { s.close(); return act('zlinfo').then(ok => { if (!ok) return; toast('Đã gửi thẻ, khách bấm là app có số'); poll(); }); }
        if (k !== 'note') { s.close(); return act(k); }
        const xo = (v, t) => '<option value="' + v + '"' + ((c.xungM ? c.xung : '') === v ? ' selected' : '') + '>' + t + '</option>';
        s.body.innerHTML = '<div class="a3c chNt"><b>Thông tin khách</b>' +
          '<div class="a3-row" style="gap:8px;margin-top:8px"><select class="a3-sel" id="nX" style="flex:0 0 42%">' + xo('', 'Tự động' + (!c.xungM && c.xung ? ' (' + (c.xung === 'chi' ? 'chị' : 'anh') + ')' : '')) + xo('anh', 'Anh') + xo('chi', 'Chị') + '</select>' +
          '<input class="a3-in" id="nNk" placeholder="Tên gọi (VD: Thọ)" value="' + esc(c.nick) + '" style="flex:1"></div>' +
          '<input class="a3-in" id="nPh" inputmode="tel" placeholder="Số điện thoại khách" value="' + esc(c.phone) + '">' +
          '<textarea class="a3-ta" id="nNo" rows="3" placeholder="VD: hỏi máy lạnh 1HP, hẹn chiều ghé">' + esc(c.note) + '</textarea><button class="a3-btn" id="nSv" style="margin-top:8px">Lưu</button>' +
          (c.hs || c.sum ? '<div class="a3-mu" style="margin:14px 0 6px;font-size:13px;line-height:1.45">Máy nhớ: ' + esc(c.hs || c.sum) + '</div><button type="button" class="a3-btn sec sm" id="nQu">Máy nhớ sai, xoá đi</button>' : '') + '</div>';
        if (s.body.querySelector('#nQu')) s.body.querySelector('#nQu').onclick = async () => { s.close(); if (await act('quen')) toast('Đã xoá điều máy nhớ'); };
        s.body.querySelector('#nSv').onclick = () => { act('note', { phone: s.body.querySelector('#nPh').value, note: s.body.querySelector('#nNo').value, xung: s.body.querySelector('#nX').value, nick: s.body.querySelector('#nNk').value }); s.close(); };
      });
    };
    el.addEventListener('click', async e => {
      const q = e.target.closest('[data-q]');
      if (q) { const v = st.tpl[+q.dataset.q] || ''; ta.value = ta.value.trim() ? ta.value.trim() + ' ' + v : v; $('cQ').hidden = true; el.querySelector('[data-k=tpl]').classList.remove('on'); ta.dispatchEvent(new Event('input')); ta.focus(); return; }
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k;
      if (k === 'back') return closeChat();
      if (k === 'dUse') { const d = st.c && st.c.draft; if (!d) return; ta.value = (d.msgs || []).join('\n') + ((d.prods || []).length ? '\n' + d.prods.map(p => p.name + '\n' + p.url).join('\n') : ''); st.fromDraft = true; ta.dispatchEvent(new Event('input')); ta.focus(); return; }
      if (k === 'dSend' || k === 'dDrop') { if (await act('draft', { do: k === 'dSend' ? 'send' : 'drop' })) { st.pl = false; poll(); } return; }
      if (k === 'rUp' || k === 'rDn') {
        const mid = +b.dataset.mid, m = st.msgs.find(x => x.id === mid); if (!m) return;
        const v = k === 'rUp' ? (m.rate > 0 ? 0 : 1) : -1;
        if (v < 0) {
          const sh = A().sheet({ title: 'Máy trả lời chưa tốt', full: false, html: '<div class="a3c"><div class="a3-mu">Máy đã trả lời:</div><div style="margin:4px 0 10px;white-space:pre-wrap">' + esc(m.text) + '</div>' +
            '<label class="lb">Câu đúng nên trả lời (máy sẽ học, thêm vào Dạy máy)</label><textarea class="a3-ta" id="rFx" rows="3" placeholder="VD: Nồi cơm 4 người → tư vấn loại 1.2–1.8 lít"></textarea><button class="a3-btn" id="rSv" style="margin-top:8px">Lưu</button></div>' });
          sh.body.querySelector('#rSv').onclick = async () => {
            try { const r = await J('/api/chat/act', { id, a: 'rate', mid, v: -1, fix: sh.body.querySelector('#rFx').value }); m.rate = -1; draw(); sh.close(); toast(r.msg || 'Đã ghi nhận'); } catch (er) { toast(er.message, 'err'); }
          };
          return;
        }
        try { await J('/api/chat/act', { id, a: 'rate', mid, v }); m.rate = v; draw(); } catch (er) { toast(er.message, 'err'); }
        return;
      }
      if (k === 'menu') return menu();
      if (k === 'nhan') { b.disabled = true; if (await act('take')) toast('Đã nhận khách này'); else b.disabled = false; return; }
      if (k === 'mm') { st.mo = !st.mo; st.hk = ''; return head(); }
      if (k === 'bgX') { st.bg = null; st.bgM = false; if (st.c.bg) return act('bgx'); return bgDraw(); }
      if (k === 'bgS') { st.bg[+b.dataset.n].sua = true; bgForm(); const t = B.querySelector('[data-bt="' + b.dataset.n + '"]'); t.focus(); return; }
      if (k === 'bgT') { st.bg.push({ ten: '', gia: '', sua: true }); bgForm(); B.querySelector('[data-bt="' + (st.bg.length - 1) + '"]').focus(); return; }
      if (k === 'bgC') { const i = st.bg[+b.dataset.n]; i.gia = st.cu[i.ten].gia.replace('đ', ''); bgForm(); return bgXem(); }
      if (k === 'bgG') return bgSend(b);
      if (k === 'send') return send();
      if (k === 'tpl') {
        const Q = $('cQ'); Q.hidden = !Q.hidden; b.classList.toggle('on', !Q.hidden);
        Q.innerHTML = '<div class="hd">Mẫu trả lời nhanh</div>' + (st.tpl.length ? st.tpl.map((t, i) => '<button type="button" data-q="' + i + '">' + esc(t) + '</button>').join('') : '<div class="chZE" style="padding:16px">Chưa có mẫu. ADMIN thêm ở Cài đặt.</div>');
        return;
      }
      if (k === 'xi') { st.img = ''; $('cIp').hidden = true; return sync(); }
      if (k === 'img') {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = async () => {
          const f = inp.files && inp.files[0]; if (!f) return;
          try { st.img = await window.compress(f, 1600, 0.82); $('cIp').innerHTML = '<img src="' + st.img + '" alt=""><span>Ảnh sẽ gửi kèm</span><button type="button" class="a3-chip" data-k="xi" style="min-height:32px">Bỏ</button>'; $('cIp').hidden = false; sync(); }
          catch (er) { toast(er.message, 'err'); }
        };
        return inp.click();
      }
      if (k === 'older') {
        try {
          const r = await J('/api/chat/m?id=' + encodeURIComponent(id) + '&before=' + st.first), h0 = M.scrollHeight;
          st.msgs = r.msgs.concat(st.msgs); st.more = r.more; if (r.msgs.length) st.first = r.msgs[0].id;
          draw(); M.scrollTop += M.scrollHeight - h0;
        } catch (er) { toast(er.message, 'err'); }
      }
    });
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(130, ta.scrollHeight) + 'px'; sync(); });
    ta.addEventListener('focus', () => { $('cQ').hidden = true; el.querySelector('[data-k=tpl]').classList.remove('on'); setTimeout(toBottom, 300); });
    // vuốt từ mép trái sang phải = quay lại (giống Zalo)
    let sx = null;
    el.addEventListener('touchstart', e => { const x = e.touches[0].clientX; sx = x < 30 ? { x, y: e.touches[0].clientY } : null; }, { passive: true });
    el.addEventListener('touchend', e => { if (!sx) return; const t = e.changedTouches[0]; if (t.clientX - sx.x > 80 && Math.abs(t.clientY - sx.y) < 60) closeChat(); sx = null; });
    if (!C.meta) J('/api/chat?f=wait&q=').then(d => { d.t = Date.now(); C.meta = d; meta(d); st.hk = ''; head(); }).catch(() => {});
    // đã có tin trong bộ nhớ thì hiện ngay, tin mới tải về chèn vào sau
    const nho = C.ms[id], tl = ((C.z && C.z.st.d) || C.ls.wait || { items: [] }).items.find(x => x.id === id);
    if (nho) { lay({ conv: tl && tl.at >= nho.conv.at ? tl : nho.conv, msgs: nho.msgs, more: nho.more, now: nho.now + Date.now() - nho.t }); head(); draw(); toBottom(); }
    else if (tl) { st.c = tl; head(); }
    load().catch(e => { if (nho) return; M.innerHTML = '<div class="chZE">' + esc(e.message) + '</div>'; });
    const tm = setInterval(() => { if (!document.hidden) poll(); }, 2000);
    C.conv = id; C.cv = { el, tm, poll, off: () => { if (VV) { VV.removeEventListener('resize', vv); VV.removeEventListener('scroll', vv); } } };
    lock(true);
  }
  function closeChat() {
    const v = C.cv; if (!v) return;
    clearInterval(v.tm); if (v.off) v.off(); C.cv = null; C.conv = null;
    v.el.classList.remove('on'); setTimeout(() => v.el.remove(), 320);
    if (!C.z || C.z.el.hidden) lock(false);
    if (C.z && !C.z.el.hidden) C.z.load();
    badge();
  }

  /* ---------------- báo cáo tin nhắn (ADMIN / Trưởng ca) ---------------- */
  function statsSheet() {
    css();
    const s = A().sheet({ title: 'Báo cáo tin nhắn', html: '<div class="sk" style="height:220px"></div>' });
    let p = 'd';
    const load = () => J('/api/chat/stats?p=' + p).then(r => {
      const tg = Object.keys(TAGS).map(k => TAGS[k] + ': <b>' + (r.tags[k] || 0) + '</b>').join(' · ');
      s.body.innerHTML = '<div class="a3-row" style="gap:6px">' + [['d', 'Hôm nay'], ['w', '7 ngày'], ['m', 'Tháng này']].map(x => '<button type="button" class="a3-chip' + (x[0] === p ? ' on' : '') + '" data-p="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
        '<div class="chSt"><div><b>' + r.khach + '</b><small>Khách nhắn</small></div><div><b>' + r.moi + '</b><small>Khách mới</small></div><div><b>' + r.tin + '</b><small>Tin nhận</small></div>' +
        '<div><b>' + (r.rep ? r.avg + "'" : '–') + '</b><small>Trả lời TB</small></div><div><b>' + r.slow + '</b><small>Lượt chậm</small></div><div><b>' + r.phone + '</b><small>Có SĐT</small></div></div>' +
        '<div class="a3c"><b>Nhân viên trả lời</b>' + (r.per.length ? r.per.map(x => '<div class="chPr"><b>' + esc(short(x.n)) + '</b><span>' + x.cnt + ' lượt · TB ' + x.avg + ' phút</span></div>').join('') : '<div class="a3-mu" style="margin-top:6px">Chưa có lượt trả lời.</div>') + '</div>' +
        '<div class="a3c" style="margin-top:10px"><b>Nhãn khách</b><div class="a3-mu" style="margin-top:6px;line-height:1.6">' + tg + '</div>' +
        (() => { const q = r.q || {}; if (!q.ai && !q.draft) return ''; return '<div class="chSt" style="margin-top:10px"><div><b>' + (q.ai || 0) + '</b><small>Lượt máy trả lời</small></div><div><b>' + (q.ai ? Math.round(100 * (q.ai - (q.ho || 0)) / q.ai) + '%' : '–') + '</b><small>Máy tự xử lý</small></div><div><b>' + (q.ho || 0) + '</b><small>Chuyển nhân viên</small></div>' +
          '<div><b>' + (q.bg || 0) + '</b><small>Báo giá 1 chạm</small></div><div><b>' + ((q.fu || 0) + (q.fg || 0)) + '</b><small>Nhắn lại khách</small></div><div><b>' + (q.thay || 0) + '</b><small>Trực thay</small></div>' +
          '<div><b>' + (q.up || 0) + '</b><small>Được khen</small></div><div><b>' + (q.down || 0) + '</b><small>Bị chê</small></div><div><b>' + (q.draft || 0) + '</b><small>Bản soạn sẵn' + (q.draft ? ' (' + (q.dused || 0) + ' NV gửi, ' + (q.dsent || 0) + ' tự gửi)' : '') + '</small></div></div>'; })() +
        '<div class="a3-mu" style="margin-top:8px">Máy tự trả lời: ' + r.bot + ' khách. Thời gian trả lời tính từ tin đầu khách chờ (trong giờ mở cửa) đến tin đầu của nhân viên, không tính máy.</div></div>';
    }).catch(e => { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { p = b.dataset.p; load(); } });
    load();
  }

  /* ---------------- cài đặt (ADMIN / Trưởng ca) ---------------- */
  /** mode: 'conn' = chỉ kết nối Facebook · Zalo (Quản lý › Hệ thống) · 'bot' / trống = cài đặt trả lời (không có kết nối) */
  function cfgSheet(onDone, mode) {
    css();
    const conn = mode === 'conn';
    const s = A().sheet({ title: conn ? 'Kết nối Facebook · Zalo' : 'Bot tin nhắn khách', html: '<div class="sk" style="height:220px"></div>', onClose: () => { badge(); if (onDone) onDone(); } });
    let D = null;
    const cp = (v, idk) => '<div class="chCp2"><input class="a3-in" readonly value="' + esc(v) + '" id="' + idk + '"><button class="a3-btn sec sm" data-cp="' + idk + '">Chép</button></div>';
    const sec = (has, id, ph) => '<input class="a3-in" id="' + id + '" type="password" autocomplete="off" placeholder="' + (has ? 'Đã lưu · nhập để đổi' : ph) + '">';
    const draw = () => {
      const f = D.fb, z = D.zl, c = D.cfg;
      const po = f.cpoll || {}, noP = !!(f.page && /#10\b|#200\b|permission/i.test(po.err || ''));
      const cpTxt = noP ? '<br><span class="bad">Chưa đọc được bình luận: thiếu quyền</span>' : po.err ? '<br><span class="bad">Đọc bình luận lỗi: ' + esc(po.err) + '</span>' : po.nf ? '<br><span class="bad">Facebook đang giấu tên người bình luận (app Facebook chưa Live)</span>' : po.at ? '<br><span class="ok">Đọc bình luận mỗi 2 phút</span>' : '';
      const sub = (f.sub ? (f.sub.app === 'ok' && f.sub.page === 'ok' ? '<span class="ok">Đang nhận tin (đọc hộp thư mỗi phút)</span>' : '<span class="bad">Đăng ký nhận tin lỗi: ' + esc(f.sub.app !== 'ok' ? f.sub.app : f.sub.page) + '</span>') : '') + cpTxt;
      const zexp = z.exp ? Math.round((z.exp - Date.now()) / 3600e3) : 0;
      const q = k => '<button type="button" class="chQ" data-h="' + k + '" aria-label="Hướng dẫn">?</button>';
      const sw = (id, on, t, k) => '<label class="chS1"><span>' + t + '</span>' + (k ? q(k) : '') + '<input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '></label>';
      const lb = (t, k) => '<div class="chL">' + t + (k ? q(k) : '') + '</div>';
      const box = (t, st, body, open) => '<details class="chSec"' + (open ? ' open' : '') + '><summary><b>' + t + '</b>' + (st ? '<span>' + st + '</span>' : '') + '</summary><div class="bd">' + body + '</div></details>';
      const okS = t => '<i class="ok">' + t + '</i>', badS = t => '<i class="bad">' + t + '</i>';
      const cn = box('Fanpage Facebook', f.page ? (f.sub && (f.sub.app !== 'ok' || f.sub.page !== 'ok') ? badS('Lỗi nhận tin') : noP ? badS('Thiếu quyền bình luận') : okS(esc(f.page.name))) : badS('Chưa kết nối'),
          (sub ? '<div class="a3-mu">' + sub + '</div>' : '') +
          (noP ? '<div class="a3-row" style="gap:8px;margin:8px 0 4px;align-items:center"><button class="a3-btn sm" data-c="fbcmt" style="flex:1">Cấp quyền đọc bình luận</button>' + q('fbcmt') + '</div>' +
            (po.gr ? '<div class="a3-mu" style="margin:6px 0 4px;overflow-wrap:anywhere">Lần thử ' + hm(po.gr.at) + ': ' + (po.gr.miss.length ? 'Facebook chưa cấp <b>' + esc(po.gr.miss.join(', ')) + '</b>' : esc(po.gr.err)) + '. Kết nối cũ vẫn giữ nguyên.' + (po.gr.miss.length && po.gr.err ? '<br><span style="font-size:12px">' + esc(po.gr.err) + '</span>' : '') + '</div>' : '') : '') +
          (f.pages.length ? lb('Chọn Fanpage') + '<div class="a3-chips">' + f.pages.map(p => '<button type="button" class="a3-chip" data-pg="' + esc(p.id) + '">' + esc(p.name) + '</button>').join('') + '</div>' : '') +
          lb('App ID', 'fb') + '<input class="a3-in" id="fbId" inputmode="numeric" value="' + esc(f.appId) + '">' +
          lb('App Secret') + sec(f.hasSecret, 'fbSec', 'Chuỗi 32 ký tự') +
          lb('Configuration ID', 'fbcfg') + '<input class="a3-in" id="fbCfg" inputmode="numeric" value="' + esc(f.cfgId) + '" placeholder="Để trống nếu không có">' +
          '<div class="a3-row" style="gap:8px;margin-top:8px"><button class="a3-btn sec sm" data-c="fbkeys" style="flex:1">Lưu khoá</button><button class="a3-btn sm" data-c="fbgo" style="flex:1">' + (f.page ? 'Kết nối lại' : 'Kết nối') + '</button></div>' +
          (f.page ? '<div class="a3-row" style="gap:8px;margin-top:8px"><button class="a3-btn sec sm" data-c="fbcheck" style="flex:1">Kiểm tra</button><button class="a3-btn sec sm" data-c="fboff" style="flex:1">Ngắt</button></div>' : '') +
          lb('Link Callback') + cp(f.cb, 'cpFbCb') + lb('Link chính sách') + cp(D.privacy, 'cpPv') +
          '<details class="chSub"><summary>Cách khác: dán mã / webhook tay' + q('fbtok') + '</summary>' +
          '<textarea class="a3-ta" id="fbTok" rows="2" placeholder="EAA…"></textarea><button class="a3-btn sec sm" data-c="fbtok">Dùng mã này</button>' +
          lb('Webhook + Verify token') + cp(f.hook, 'cpFbHook') + cp(f.verify, 'cpFbVer') + '</details>', noP) +
        box('Zalo OA', z.oa ? (z.err || !z.hasOa ? badS(z.err ? 'Lỗi' : 'Thiếu OA Secret') : okS(esc(z.oa.name || z.oa.id))) : badS('Chưa kết nối'),
          (z.oa ? '<div class="a3-mu">' + (zexp > 0 ? 'Mã còn ' + zexp + ' giờ (tự làm mới)' : '') + (z.err ? '<br><span class="bad">' + esc(z.err) + '</span>' : '') + '</div>' : '') +
          lb('Tên file xác thực domain', 'zlver') + '<input class="a3-in" id="zlVer" value="' + esc(z.verifyFile) + '" placeholder="zalo_verifier….html">' +
          lb('ID ứng dụng', 'zl') + '<input class="a3-in" id="zlId" inputmode="numeric" value="' + esc(z.appId) + '">' +
          lb('Khoá bí mật ứng dụng') + sec(z.hasSecret, 'zlSec', 'App Secret Key') +
          lb('OA Secret Key') + sec(z.hasOa, 'zlOa', 'OA Secret Key') +
          '<div class="a3-row" style="gap:8px;margin-top:8px"><button class="a3-btn sec sm" data-c="zlkeys" style="flex:1">Lưu khoá</button><button class="a3-btn sm" data-c="zlgo" style="flex:1">' + (z.oa ? 'Kết nối lại' : 'Kết nối') + '</button></div>' +
          (z.oa ? '<button class="a3-btn sec sm" data-c="zloff" style="margin-top:8px">Ngắt</button>' : '') +
          lb('Link Callback') + cp(z.cb, 'cpZlCb') + lb('Link Webhook') + cp(z.hook, 'cpZlHook'));
      if (conn) { s.body.innerHTML = '<div class="chCf">' + cn + '</div>'; return; }
      const fzOk = !!(f.page || z.oa);
      s.body.innerHTML = '<div class="chCf">' +
        '<div class="a3-mu" style="margin:0 2px 10px;font-size:13px">Kết nối Facebook · Zalo: ' + (fzOk ? okS([f.page && 'Facebook', z.oa && 'Zalo'].filter(Boolean).join(' + ')) : badS('chưa kết nối')) + '. Sửa ở Menu › Cài đặt.</div>' +
        box('Người trực hôm nay', esc(short(D.duty.ov || D.duty.auto) || 'Chưa có'),
          lb('Người trực', 'duty') + '<select class="a3-sel" id="cfDuty"><option value="">Theo Phân công' + (D.duty.auto ? ' (' + esc(short(D.duty.auto)) + ')' : '') + '</option>' + D.staff.map(n => '<option' + (D.duty.ov === n ? ' selected' : '') + ' value="' + esc(n) + '">' + esc(n) + '</option>').join('') + '</select>' +
          '<button class="a3-btn sec sm" data-c="duty" style="margin-top:8px">Lưu</button>') +
        box('Giờ mở cửa & nhắc', esc(c.open + '–' + c.close),
          '<div class="a3-row" style="gap:8px"><div style="flex:1">' + lb('Mở cửa') + '<input class="a3-in" id="cfO" type="time" value="' + esc(c.open) + '"></div><div style="flex:1">' + lb('Đóng cửa') + '<input class="a3-in" id="cfC" type="time" value="' + esc(c.close) + '"></div></div>' +
          '<div class="a3-row" style="gap:8px"><div style="flex:1">' + lb('Nhắc trực (phút)', 'r1') + '<input class="a3-in" id="cfR1" inputmode="numeric" value="' + c.r1 + '"></div><div style="flex:1">' + lb('Báo QL (phút)', 'r2') + '<input class="a3-in" id="cfR2" inputmode="numeric" value="' + c.r2 + '"></div></div>') +
        box('Máy trả lời', c.aiOn !== false ? okS('AI đang bật') : c.botOn ? 'Kịch bản' : badS('Tắt'),
          sw('cfBot', c.botOn, 'Trả lời tự động', 'bot') + sw('cfAi', c.aiOn !== false, 'Dùng AI + web ĐMX', 'ai') +
          sw('cfDr', c.draft, 'Máy soạn, người gửi', 'draft') +
          '<div class="chS1"><span>Tự gửi bản soạn sau (phút)</span><input class="a3-in" id="cfDm" inputmode="numeric" value="' + (c.draftMin || 3) + '" style="width:64px;text-align:center"></div>' +
          sw('cfFu', c.fu !== false, 'Nhắn lại khi khách im', 'fu') + sw('cfCare', c.care !== false, 'Hỏi thăm sau mua', 'care') +
          '<div class="chS1"><span>Trực thay khi nhân viên quên (giờ)</span>' + q('thay') + '<input class="a3-in" id="cfTh" inputmode="numeric" value="' + (c.thay == null ? 12 : c.thay) + '" style="width:64px;text-align:center"></div>' +
          lb('Máy xin học', 'hoc') + '<button class="a3-btn sec sm" data-c="hoc" style="width:100%">Xem câu chờ duyệt</button>' +
          lb('Dạy máy', 'teach') + '<textarea class="a3-ta" id="cfTeach" rows="4" placeholder="Nồi cơm 4 người → 1.2–1.8 lít">' + esc(c.teach || '') + '</textarea>' +
          lb('Thử hỏi máy') + '<textarea class="a3-ta" id="aiQ" rows="2" placeholder="Mỗi dòng 1 tin của khách. Dòng của cửa hàng thì gõ C: ở đầu"></textarea>' +
          '<div class="a3-row" style="gap:8px;margin-top:6px"><button class="a3-btn sec sm" data-c="aiT" style="flex:1">Thử</button><button class="a3-btn sec sm" data-c="aiLog" style="flex:1">Nhật ký máy</button></div><div id="aiR" class="a3-mu" style="margin-top:6px;white-space:pre-wrap"></div>' +
          lb('Kiểm tra máy', 'de') + '<button class="a3-btn sec sm" data-c="de" style="width:100%">Chấm máy</button><div id="deR" class="a3-mu" style="margin-top:6px"></div>') +
        box('Thông tin cửa hàng', '',
          lb('Link bản đồ', 'maps') + '<input class="a3-in" id="cfMap" value="' + esc(c.maps || '') + '">' +
          lb('SĐT cửa hàng') + '<input class="a3-in" id="cfHot" inputmode="tel" value="' + esc(c.hotline || '') + '" placeholder="Tuỳ chọn">' +
          lb('Nút gợi ý Messenger', 'ice') + '<textarea class="a3-ta" id="cfIce" rows="4">' + esc((c.ice || []).join('\n')) + '</textarea>') +
        box('Mẫu trả lời & ngoài giờ', '',
          lb('Mẫu trả lời nhanh', 'tpl') + '<textarea class="a3-ta" id="cfTpl" rows="5">' + esc((c.tpl || []).join('\n')) + '</textarea>' +
          sw('cfAw', c.awayOn, 'Tự trả lời ngoài giờ', 'away') + '<textarea class="a3-ta" id="cfAwT" rows="3">' + esc(c.away) + '</textarea>' +
          sw('cfTag', c.fbTag, 'Facebook trả lời tới 7 ngày', 'fbtag')) +
        box('Lấy lịch sử tin cũ', '',
          lb('Lấy từ ngày', 'imp') + '<input class="a3-in" id="impD" type="date" value="' + new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 8) + '01">' +
          '<div class="a3-mu" id="impS" style="margin:6px 0"></div><button class="a3-btn sec sm" data-c="imp">Lấy lịch sử</button>' +
          lb('Tin Zalo cũ', 'zlr') + '<div class="a3-mu" id="zlrS" style="margin:6px 0"></div><button class="a3-btn sec sm" data-c="zlr">Lấy tin Zalo qua máy này</button>') +
        '<button class="a3-btn chSv" data-c="cfsave">Lưu cài đặt</button></div>';
    };
    const HELP = {
      fb: ['Kết nối Fanpage', '<ol><li><b>developers.facebook.com</b> › My Apps › app đang dùng › Add product: <b>Messenger</b> + <b>Facebook Login</b>.</li><li>App settings › Basic: chép <b>App ID</b>, <b>App Secret</b> vào app › Lưu khoá. Ô Privacy Policy URL dán <b>Link chính sách</b>.</li><li>Facebook Login › Settings › Valid OAuth Redirect URIs: dán <b>Link Callback</b>.</li><li>Bấm <b>Kết nối</b> › chọn Fanpage › Cho phép hết.</li><li>App ở chế độ Development chỉ nhận tin của người có vai trò trong app. Khách thật: App Review xin <b>pages_messaging</b> rồi chuyển Live.</li></ol>'],
      fbcmt: ['Quyền đọc bình luận', '<ol><li>Bấm <b>Cấp quyền đọc bình luận</b> › đăng nhập Facebook quản lý Fanpage › chọn Fanpage cửa hàng › cho phép hết.</li><li>Xong Facebook tự quay về app. Không được thì kết nối cũ vẫn giữ nguyên, tin nhắn vẫn chạy.</li></ol><b>Nếu Facebook báo lỗi quyền (Invalid Scopes) hoặc app báo chưa được cấp:</b><ol><li>Mở <b>developers.facebook.com</b> › My Apps › app đang dùng.</li><li>Vào <b>Use cases</b> › mục Fanpage › Customize › thêm <b>pages_read_user_content</b> › quay lại bấm nút trên. Vẫn chưa được thì làm tiếp.</li><li>Vào <b>Facebook Login for Business</b> › <b>Configurations</b>: thêm quyền đó vào cấu hình đang dùng. Không sửa được thì tạo cấu hình mới có đủ pages_show_list, pages_messaging, pages_manage_metadata, pages_read_engagement, pages_read_user_content rồi dán <b>Configuration ID</b> mới vào app › Lưu khoá.</li><li>Bấm <b>Kết nối lại</b>.</li></ol>'],
      fbcfg: ['Configuration ID', 'Chỉ cần khi app loại Business dùng Facebook Login for Business. Không có thì để trống.'],
      fbtok: ['Cách khác', 'Graph API Explorer › chọn app › thêm quyền pages_messaging, pages_manage_metadata, pages_read_engagement, pages_show_list › Generate Access Token › dán mã (EA…). Webhook tay: Messenger › Settings, chọn messages, message_echoes, messaging_postbacks.'],
      zl: ['Kết nối Zalo OA', '<ol><li><b>developers.zalo.me</b> › ứng dụng › Official Account › liên kết OA cửa hàng.</li><li>Official Account › Thiết lập chung: <b>Callback URL</b> = Link Callback; bật quyền gửi tin + đọc thông tin người dùng.</li><li>Webhook: URL = Link Webhook; bật sự kiện người dùng gửi tin (tất cả loại) + OA gửi tin. Chép <b>OA Secret Key</b>.</li><li>Thông tin ứng dụng: chép ID + Khoá bí mật › Lưu khoá › <b>Kết nối</b> › chọn OA › Cho phép.</li></ol>'],
      zlver: ['Xác thực domain', 'Zalo › Xác thực domain: nhập <code>' + esc(((D && D.zl.domain) || '').replace(/^https?:\/\//, '')) + '</code> › cách tải file HTML › chép tên file (zalo_verifier….html) dán vào đây › Lưu khoá › quay lại Zalo bấm Xác thực.'],
      duty: ['Người trực', 'Mặc định là người trực BCNB - MXH theo Phân công. Chọn tay chỉ có hiệu lực hôm nay. ADMIN và Trưởng ca luôn xem và trả lời được.'],
      r1: ['Nhắc người trực', 'Khách chờ quá số phút này chưa ai trả lời thì nhắc người trực (hoặc người đã nhận khách). Ngoài giờ mở cửa không nhắc.'],
      r2: ['Báo QL', 'Khách chờ quá số phút này thì báo ADMIN và Trưởng ca đang ca.'],
      bot: ['Trả lời tự động', 'Máy tự trả lời khách. Nhân viên trả lời (trong app, trên Fanpage hoặc Zalo OA) là máy dừng với khách đó.'],
      ai: ['AI + web ĐMX', 'AI đọc cả đoạn chat để hiểu khách cần gì, tìm mẫu và thông số trên dienmayxanh.com, trả lời rồi tự soát lại.<br><br><b>Khách hỏi giá hoặc nêu tầm giá: luôn chuyển người trực</b>, máy không nói giá.<br><br>AI lỗi thì dùng kịch bản có sẵn.'],
      fu: ['Nhắn lại khi khách im', 'Khách im 3 giờ sau câu hỏi hoặc mẫu máy gửi thì máy nhắn lại 1 lần, trong giờ mở cửa. Khách đang chờ báo giá, đã hẹn ghé, hoặc nhân viên đã vào thì máy không nhắn.<br><br><b>Sau khi báo giá:</b> khách xem giá rồi im thì 9 giờ sáng hôm sau máy hỏi lại 1 câu, mời ghé xem máy. Khách đã chốt, đã mua hoặc từ chối thì không hỏi.'],
      thay: ['Trực thay', 'Nhân viên đã trả lời rồi mà khách nhắn tiếp, quá số giờ này không ai đáp thì máy trả lời thay. Để 0 là tắt. Khách phàn nàn thì máy không chen vào.'],
      hoc: ['Máy xin học', '20 giờ tối Chủ nhật app gom các câu nhân viên đã trả lời hay và các câu máy chưa biết trong tuần. Anh sửa rồi bấm Duyệt thì mới vào ô Dạy máy. Câu có giá không được học.'],
      de: ['Kiểm tra máy', 'Các câu khách hay hỏi (viết tắt, sai chính tả) để thử máy, không gửi cho ai. App tự chấm mỗi khi máy được nâng cấp. Chấm xong mất khoảng 2–3 phút, dùng chung lượt Gemini miễn phí trong ngày.'],
      draft: ['Máy soạn, người gửi', 'Trong giờ mở cửa máy chỉ soạn sẵn, nhân viên bấm Sửa rồi gửi / Gửi ngay / Bỏ. Quá số phút đặt bên dưới chưa ai trả lời thì máy tự gửi. Ngoài giờ máy gửi luôn.'],
      care: ['Hỏi thăm sau mua', 'Khách Đã chốt: 3 ngày sau máy nhắn hỏi thăm (Zalo, hoặc Facebook còn trong 24 giờ); không nhắn được thì báo người trực gọi. Khách Hẹn qua xem: hôm sau nhắc người trực gọi lại.'],
      teach: ['Dạy máy', 'Mỗi dòng 1 kinh nghiệm bán hàng, máy ưu tiên làm theo (trừ nói giá). VD: Máy lạnh phòng dưới 15m² → 1 HP.<br><br><b>Dòng có hạn</b> thì ghi ngày ở cuối, VD: (hết 27/12). Qua ngày đó máy không dùng nữa.<br><br>Bấm chê dưới tin máy rồi gõ câu đúng cũng tự thêm vào đây.'],
      maps: ['Link bản đồ', 'Máy gửi link này kèm giờ mở cửa khi khách hỏi đường.'],
      ice: ['Nút gợi ý Messenger', 'Mỗi dòng 1 nút (tối đa 4), hiện khi khách mở Messenger với Fanpage lần đầu. Bấm Lưu cài đặt là cập nhật lên Facebook.'],
      tpl: ['Mẫu trả lời nhanh', 'Mỗi dòng 1 mẫu. Trong khung chat bấm tia sét để chèn.'],
      away: ['Tự trả lời ngoài giờ', 'Chỉ dùng khi tắt Trả lời tự động. Gửi 1 lần mỗi khách trong 12 giờ.'],
      fbtag: ['Trả lời tới 7 ngày', 'Chỉ bật khi Meta đã duyệt quyền Human Agent. Không thì Facebook chỉ cho trả lời trong 24 giờ.'],
      imp: ['Lấy lịch sử', 'Facebook: mỗi khách tối đa 25 tin gần nhất. Zalo: chỉ lấy danh sách khách (tên, ảnh, SĐT nếu khách chia sẻ). Khách cũ vào Đã xong, không nhắc.'],
      zlr: ['Tin Zalo cũ', 'Zalo chặn máy chủ ngoài Việt Nam: phải lấy qua máy tính ở Việt Nam có cài script Tampermonkey, mở app trên máy đó rồi bấm nút.']
    };
    const v = id => { const el = s.body.querySelector('#' + id); return el ? el.value.trim() : ''; };
    // lấy lịch sử: gọi từng bước khi bảng cài đặt còn mở (đóng thì máy chủ tự làm tiếp mỗi phút)
    let impOn = false;
    const impShow = r => {
      const el = s.body.querySelector('#impS'); if (!el || !r || !r.st) return;
      el.innerHTML = (r.st === 'run' ? 'Đang lấy từ ' : 'Đã lấy xong từ ') + esc(r.day.split('-').reverse().join('/')) + ': <b>' + r.n.fb + '</b> khách Facebook, <b>' + r.n.zl + '</b> khách Zalo' + (r.err ? '<br><span class="bad">' + esc(r.err) + '</span>' : '');
    };
    const impRun = async a => {
      if (impOn) return; impOn = true;
      try {
        let r = await J('/api/chat/import', a ? { a, since: v('impD') } : {});
        impShow(r);
        while (r.st === 'run' && s.body.isConnected) { r = await J('/api/chat/import', { a: 'step' }); impShow(r); if (r.err) await new Promise(x => setTimeout(x, 3000)); }
        if (r.st === 'done' && a) { toast('Đã lấy xong lịch sử'); badge(); }
      } catch (e) { toast(e.message, 'err'); }
      impOn = false;
    };
    // tin Zalo cũ qua script Tampermonkey (public/zalo-lichsu.user.js) trên máy tính ở Việt Nam
    const zget = (url, tok) => new Promise((ok, no) => {
      const id = Math.random().toString(36).slice(2);
      const h = e => { let d; try { d = JSON.parse(e.detail); } catch (x) { return; } if (d.id !== id) return; document.removeEventListener('zlr-res', h); clearTimeout(t); d.err ? no(new Error(d.err)) : ok(d.text); };
      const t = setTimeout(() => { document.removeEventListener('zlr-res', h); no(new Error('Script Tampermonkey không trả lời')); }, 30000);
      document.addEventListener('zlr-res', h);
      document.dispatchEvent(new CustomEvent('zlr-get', { detail: JSON.stringify({ id, url, tok }) }));
    });
    let zlrOn = false;
    const zlrRun = async () => {
      if (!document.documentElement.hasAttribute('data-zlr')) {
        const u = location.origin + '/zalo-lichsu.user.js';
        A().sheet({ title: 'Cài script lấy tin Zalo', full: false, html: '<div class="a3c" style="line-height:1.55">Làm trên <b>máy tính</b> (Chrome) đang ở Việt Nam:<ol style="padding-left:18px;margin:8px 0">' +
          '<li>Cài tiện ích <b>Tampermonkey</b> (đã có cho script CVQL thì bỏ qua).</li><li>Mở link dưới › bấm <b>Install</b> (Cài đặt).</li><li>Tải lại trang app này › Tin nhắn › ⚙ › bấm lại <b>Lấy tin Zalo qua máy này</b>.</li></ol>' +
          '<a class="a3-btn" href="' + u + '" target="_blank" rel="noopener">Mở link cài script</a><div class="a3-mu" style="margin-top:8px;word-break:break-all">' + esc(u) + '</div></div>' });
        return;
      }
      if (zlrOn) return; zlrOn = true;
      const el = () => s.body.querySelector('#zlrS'), say = h => { const e = el(); if (e) e.innerHTML = h; };
      try {
        const st = await J('/api/chat/zlrelay', { a: 'start', since: v('impD') });
        let n = 0, k = 0, err = '';
        for (const uid of st.users) {
          if (!s.body.isConnected) break;
          k++; say('Đang lấy khách ' + k + '/' + st.users.length + ' · ' + n + ' tin…');
          let items = [];
          for (let off = 0; off < 300; off += 10) {
            const raw = await zget('https://openapi.zalo.me/v2.0/oa/conversation?data=' + encodeURIComponent('{"user_id":' + uid + ',"offset":' + off + ',"count":10}'), st.tok);
            const j = JSON.parse(raw.replace(/"(from_id|to_id|message_id|user_id|msg_id)"\s*:\s*(\d+)/g, '"$1":"$2"'));   // số Zalo quá dài, giữ dạng chữ
            if (j.error) { if (+j.error === -501) throw new Error('Máy này không dùng mạng Việt Nam (Zalo chặn).'); err = j.message || ''; break; }
            const d = Array.isArray(j.data) ? j.data : [];
            items = items.concat(d);
            if (d.length < 10 || +d[d.length - 1].time < st.since) break;
          }
          items = items.filter(m => +m.time >= st.since);
          if (items.length) n += (await J('/api/chat/zlrelay', { a: 'put', uid, items })).n || 0;
        }
        say('Đã lấy xong <b>' + n + '</b> tin Zalo của ' + k + ' khách' + (err ? '<br><span class="bad">' + esc(err) + '</span>' : ''));
        toast('Đã lấy xong tin Zalo cũ'); badge();
      } catch (e) { say('<span class="bad">' + esc(e.message) + '</span>'); toast(e.message, 'err'); }
      zlrOn = false;
    };
    /* bộ đề: đang chấm thì màn này gọi làm tiếp từng 3 câu; đóng màn thì cron làm tiếp */
    let deOn = false;
    const deDraw = r => {
      const el = s.body.querySelector('#deR'); if (!el) return;
      if (!r.st) { el.textContent = 'Chưa chấm lần nào.'; return; }
      const L = r.res.slice().sort((a, b) => a.ok - b.ok);
      el.innerHTML = (r.st === 'run' ? 'Đang chấm ' + r.i + '/' + r.n + ' câu…' : '<b class="' + (r.ok === r.n ? 'ok' : 'bad') + '">Đạt ' + r.ok + '/' + r.n + '</b>' + (r.at ? ' · ' + hm(r.at) : '')) + (r.err ? '<br><b class="bad">' + esc(r.err) + '</b>' : '') +
        (r.st === 'run' ? '' : L.map(x => '<div style="padding:8px 0;border-bottom:1px solid var(--a-line)"><b class="' + (x.ok ? 'ok' : 'bad') + '">' + (x.ok ? 'Đạt' : 'Chưa đạt') + '</b> ' + esc(x.q) + (x.m ? '<br><span style="color:var(--a-ink)">' + esc(x.m) + '</span>' : '') + (x.ho || x.why.length ? '<br><small>' + [x.ho ? 'chuyển NV' : '', x.why.length ? '<b class="bad">' + esc(x.why.join('; ')) + '</b>' : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</div>').join(''));
    };
    const deRun = async start => {
      if (deOn) return; deOn = true;
      try {
        let r = start ? (deDraw({ st: 'run', i: 0, n: 30, res: [] }), await J('/api/chat/de', { a: 'start' })) : await J('/api/chat/de');
        deDraw(r);
        while (r.st === 'run' && s.body.isConnected) { const i = r.i; r = await J('/api/chat/de', { a: 'step' }); deDraw(r); if (r.i === i) await new Promise(f => setTimeout(f, 5000)); }
      } catch (e) { const el = s.body.querySelector('#deR'); if (el) el.innerHTML = '<span class="bad">' + esc(e.message) + '</span>'; }
      deOn = false;
    };
    const reload = () => J('/api/chat/cfg').then(r => { D = r; draw(); impRun(); if (!conn) deRun(); }).catch(e => { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
    const subMsg = r => r && r.sub ? (r.sub.app === 'ok' && r.sub.page === 'ok' ? 'Đã kết nối Fanpage, đang nhận tin' : 'Đăng ký nhận tin lỗi: ' + (r.sub.app !== 'ok' ? r.sub.app : r.sub.page)) : '';
    s.body.addEventListener('click', async e => {
      const c = e.target.closest('[data-cp]');
      if (c) { const el = s.body.querySelector('#' + c.dataset.cp); try { await navigator.clipboard.writeText(el.value); toast('Đã chép'); } catch (er) { el.select(); toast('Chạm giữ để chép', 'err'); } return; }
      const pg = e.target.closest('[data-pg]');
      if (pg) { try { toast(subMsg(await J('/api/chat/fb/page', { id: pg.dataset.pg }))); reload(); } catch (er) { toast(er.message, 'err'); } return; }
      const hq = e.target.closest('[data-h]');
      if (hq) { e.preventDefault(); e.stopPropagation(); const h = HELP[hq.dataset.h]; if (h) A().sheet({ title: h[0], full: false, html: '<div class="a3c chHp">' + h[1] + '</div>' }); return; }
      const b = e.target.closest('[data-c]'); if (!b) return;
      const k = b.dataset.c;
      try {
        if (k === 'fbkeys') { await J('/api/chat/fb/keys', { appId: v('fbId'), appSecret: v('fbSec'), cfgId: v('fbCfg') }); toast('Đã lưu khoá Facebook'); return reload(); }
        if (k === 'fbgo') { if (v('fbId') !== D.fb.appId || v('fbSec')) await J('/api/chat/fb/keys', { appId: v('fbId'), appSecret: v('fbSec'), cfgId: v('fbCfg') }); location.href = (await J('/api/chat/fb/start', {})).url; return; }
        if (k === 'fbcmt') { b.disabled = true; try { location.href = (await J('/api/chat/fb/start', { cmt: 1 })).url; } finally { setTimeout(() => { b.disabled = false; }, 4000); } return; }
        if (k === 'fbtok') { const r = await J('/api/chat/fb/token', { token: v('fbTok') }); toast(r.pick ? 'Chọn Fanpage cửa hàng ở trên' : subMsg(r)); return reload(); }
        if (k === 'fbcheck') { toast(subMsg(await J('/api/chat/fb/check', {}))); return reload(); }
        if (k === 'fboff') { if (!(await window.ask({ t: 'Ngắt kết nối Fanpage?', d: 'App sẽ không nhận và gửi tin Facebook nữa.', ok: 'Ngắt', danger: true }))) return; await J('/api/chat/fb/off', {}); return reload(); }
        if (k === 'zlr') return zlrRun();
        if (k === 'de') return deRun(true);
        if (k === 'hoc') return hocSheet(reload);
        if (k === 'aiLog') {
          const R = s.body.querySelector('#aiR'); R.textContent = 'Đang tải…';
          try {
            const r = await J('/api/chat/ailog');
            R.innerHTML = r.items.length ? r.items.slice(0, 15).map(x => '<div style="padding:6px 0;border-bottom:1px solid var(--a-line)"><b>' + hm(x.at) + '</b> ' + esc(x.q || '') + '<br><small>' + (x.pq ? 'tìm "' + esc(x.pq) + '": ' + (x.n || 0) + ' mẫu' : 'không tìm sản phẩm') + (x.hieu ? ' · hiểu: ' + esc(x.hieu) : '') + (x.img ? ' · đọc ' + x.img + ' ảnh' : '') + (x.fix ? ' · tự sửa câu' : '') + (x.ho ? ' · chuyển NV' : '') + (x.err ? ' · <b class="bad">' + esc(x.err) + '</b>' : '') + '</small></div>').join('') : 'Chưa có.';
          } catch (er) { R.textContent = er.message; }
          return;
        }
        if (k === 'aiT') {
          const R = s.body.querySelector('#aiR'); R.textContent = 'Máy đang trả lời…';
          try {
            const r = await J('/api/chat/ai/test', { q: v('aiQ'), teach: v('cfTeach') });
            R.innerHTML = r.msgs.map(m => '<div style="background:var(--z-out);color:var(--z-out-i);padding:8px 12px;border-radius:14px;margin:4px 0">' + esc(m) + '</div>').join('') +
              (r.prods || []).map(p => '<div style="background:var(--z-out);color:var(--z-out-i);padding:8px 12px;border-radius:14px;margin:4px 0">' + (p.img ? '<img src="' + esc(p.img) + '" alt="" style="max-width:120px;display:block;border-radius:8px;margin-bottom:4px">' : '') + esc(p.name) + '<br><a href="' + esc(p.url) + '" target="_blank" rel="noopener" style="text-decoration:underline">Xem trên web</a></div>').join('') +
              (r.sum ? '<div class="a3-mu" style="margin:4px 0">Máy tóm tắt: ' + esc(r.sum) + (r.tag ? ' · nhãn: ' + esc(r.tag) : '') + '</div>' : '') +
              '<small>' + (r.handoff ? '<b class="bad">Chuyển nhân viên</b>: ' + esc(r.note || '') + ' · ' : '') + (r.ms / 1000).toFixed(1) + ' giây' + (r.pq ? ' · tìm "' + esc(r.pq) + '": ' + (r.src.length ? r.src.length + ' sản phẩm trên web ĐMX' : 'không thấy') : '') + (r.err ? ' · <b class="bad">' + esc(r.err) + '</b>' : '') + '</small>';
          } catch (er) { R.innerHTML = '<span class="bad">' + esc(er.message) + '</span>'; }
          return;
        }
        if (k === 'imp') { if (!(await window.ask({ t: 'Lấy lịch sử tin nhắn?', d: 'Lấy khách đã nhắn từ ngày ' + v('impD').split('-').reverse().join('/') + '. Có thể mất vài phút, đóng bảng này máy chủ vẫn lấy tiếp.', ok: 'Lấy' }))) return; return impRun('start'); }
        if (k === 'zlkeys') { await J('/api/chat/zalo/keys', { appId: v('zlId'), appSecret: v('zlSec'), oaSecret: v('zlOa'), verify: v('zlVer') }); toast('Đã lưu khoá Zalo'); return reload(); }
        if (k === 'zlgo') { await J('/api/chat/zalo/keys', { appId: v('zlId'), appSecret: v('zlSec'), oaSecret: v('zlOa'), verify: v('zlVer') }); location.href = (await J('/api/chat/zalo/start', {})).url; return; }
        if (k === 'zloff') { if (!(await window.ask({ t: 'Ngắt kết nối Zalo OA?', d: 'App sẽ không nhận và gửi tin Zalo nữa.', ok: 'Ngắt', danger: true }))) return; await J('/api/chat/zalo/off', {}); return reload(); }
        if (k === 'duty') { await J('/api/chat/cfg', { duty: v('cfDuty') }); toast('Đã lưu người trực hôm nay'); return reload(); }
        if (k === 'cfsave') {
          const sv = await J('/api/chat/cfg', { open: v('cfO'), close: v('cfC'), r1: +v('cfR1'), r2: +v('cfR2'), awayOn: s.body.querySelector('#cfAw').checked, botOn: s.body.querySelector('#cfBot').checked, aiOn: s.body.querySelector('#cfAi').checked, teach: v('cfTeach'), draft: s.body.querySelector('#cfDr').checked, draftMin: +v('cfDm'), care: s.body.querySelector('#cfCare').checked, fu: s.body.querySelector('#cfFu').checked, thay: v('cfTh'), maps: v('cfMap'), hotline: v('cfHot'), ice: v('cfIce').split('\n').map(x => x.trim()).filter(Boolean), away: v('cfAwT'),
            fbTag: s.body.querySelector('#cfTag').checked, tpl: v('cfTpl').split('\n').map(x => x.trim()).filter(Boolean) });
          toast(sv && sv.iceR && sv.iceR !== 'ok' ? 'Đã lưu. Nút gợi ý Messenger lỗi: ' + sv.iceR : 'Đã lưu', sv && sv.iceR && sv.iceR !== 'ok' ? 'err' : undefined); return reload();
        }
      } catch (er) { toast(er.message, 'err'); }
    });
    reload();
  }


  /* ---------------- máy xin học (4.38.0): duyệt câu máy gom mỗi tuần ---------------- */
  function hocSheet(onDone) {
    css();
    const s = A().sheet({ title: 'Máy xin học', html: '<div class="sk" style="height:220px"></div>', onClose: () => { if (onDone) onDone(); } });
    const draw = r => {
      s.body.innerHTML = (r.items.length ? '<div class="a3-mu" style="margin:0 2px 10px;font-size:13.5px;line-height:1.45">Sửa lại cho đúng rồi bấm Duyệt. Chỉ câu đã duyệt máy mới dùng để trả lời khách.</div>' : '') +
        r.items.map(x => '<div class="a3c chHc" data-id="' + esc(x.id) + '"><div class="a3-mu" style="font-size:12.5px;font-weight:700">' + (x.a ? 'Học từ nhân viên' : 'Máy chưa biết trả lời' + (x.n > 1 ? ' · ' + x.n + ' khách hỏi' : '')) + '</div><div class="hc5-q">' + esc(x.q) + '</div>' +
          '<textarea class="a3-ta" rows="3" placeholder="Gõ câu trả lời đúng">' + esc(x.a) + '</textarea>' +
          ((x.src || []).length ? '<div class="hc5-n">Nhân viên đã trả lời: ' + x.src.map(p => '"' + esc(p.a) + '"').join(' · ') + '</div>' : '') +
          '<div class="hc5-f"><button type="button" class="a3-btn sec sm" data-h="bo">Bỏ</button><button type="button" class="a3-btn sm" data-h="ok" style="flex:1">Duyệt</button></div></div>').join('') +
        (r.items.length ? '' : '<div class="a3-empty">Không có câu nào chờ duyệt.' + (r.at ? '<br><small>Gom lần cuối ' + when(r.at) + (r.n ? ' · xem ' + r.n.cap + ' câu nhân viên trả lời, ' + r.n.bi + ' câu máy bí' : '') + '</small>' : '') + '</div>') +
        (r.err ? '<div class="a3-mu" style="color:var(--a-red);margin-bottom:8px">Lần gom cuối lỗi: ' + esc(r.err) + '</div>' : '') +
        '<button type="button" class="a3-btn sec" data-h="gom">Gom ngay</button>';
    };
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-h]'); if (!b) return;
      const k = b.dataset.h, c = b.closest('.chHc'), o = { a: k };
      if (c) { o.id = c.dataset.id; o.q = c.querySelector('.hc5-q').textContent; o.tl = c.querySelector('textarea').value.trim(); }
      const giu = {}; s.body.querySelectorAll('.chHc').forEach(x => { giu[x.dataset.id] = x.querySelector('textarea').value; });   // giữ câu đang sửa dở ở thẻ khác
      b.disabled = true; if (k === 'gom') b.textContent = 'Đang gom, chờ khoảng 10 giây…';
      try { const r = await J('/api/chat/hoc', o); r.items.forEach(x => { if (giu[x.id] !== undefined) x.a2 = giu[x.id]; }); draw(r); r.items.forEach(x => { if (x.a2 !== undefined) s.body.querySelector('.chHc[data-id="' + x.id + '"] textarea').value = x.a2; }); if (k !== 'gom') toast(k === 'ok' ? 'Máy đã học' : 'Đã bỏ'); }
      catch (er) { toast(er.message, 'err'); b.disabled = false; if (k === 'gom') b.textContent = 'Gom ngay'; }
    });
    J('/api/chat/hoc').then(draw).catch(e => { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
  }

  /* ---------------- mở theo link / thông báo ---------------- */
  function open(u) {
    u = String(u || '');
    const m = /#chat(cf|hoc|=([^&\s]+))?/.exec(u);
    if (!m) return false;
    if (m[1] === 'cf') { cfgSheet(); return true; }
    if (m[1] === 'hoc') { hocSheet(); return true; }
    if (m[2]) { const id = decodeURIComponent(m[2]); if (C.conv === id) { C.cv.poll(); return true; } list(); chat(id); return true; }
    list(); return true;
  }
  // bấm nút Tin nhắn ở thanh dưới; bấm nút khác thì đóng màn tin nhắn
  document.addEventListener('click', e => {
    const b = e.target.closest('.tb4 button, .tb-top'); if (!b) return;
    if (b.dataset.chat === 'nav') { e.stopPropagation(); return list(); }
    closeChat(); closeList();
  }, true);
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
    const d = e.data || {};
    if (d.t === 'push') { badge(); if (C.cv) C.cv.poll(); if (C.z && !C.z.el.hidden && !C.conv) C.z.load(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) badge(); });
  addEventListener('hashchange', () => { if (/#chat/.test(location.hash) && localStorage.getItem('tok')) { const h = location.hash; history.replaceState(null, '', '/'); open(h); } });
  window.CHAT = { home, open, list, chat, cfgSheet, badge, info: () => C.b };
  document.addEventListener('DOMContentLoaded', () => {
    if (!localStorage.getItem('tok')) return;
    css(); navWait(); badge();
    setInterval(() => { if (!document.hidden) badge(); }, 60000);
    const q = new URLSearchParams(location.search).get('chat');
    if (q !== null) {
      history.replaceState(null, '', '/');
      const msg = q === 'fbok' ? 'Đã kết nối Fanpage, đang nhận tin' : q === 'fbcmtok' ? 'Đã có quyền, app đọc bình luận mỗi 2 phút' : q === 'zlok' ? 'Đã kết nối Zalo OA' : q === 'fbpick' ? 'Chọn Fanpage cửa hàng' : q === 'fbcmtno' ? 'Chưa đọc được bình luận, xem lý do dưới nút' : q;
      setTimeout(() => { toast(msg, /ok$|pick$/.test(q) ? undefined : 'err'); cfgSheet(null, 'conn'); }, 600);
    } else if (/#chat/.test(location.hash)) { const h = location.hash; history.replaceState(null, '', '/'); setTimeout(() => open(h), 500); }
  });
})();
