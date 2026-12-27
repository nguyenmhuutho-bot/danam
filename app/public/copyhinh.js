/* Nút copy hình cho mọi bảng (4.97.0, anh yêu cầu "gọn thôi, có biểu tượng là đủ"): chỉ 1 biểu tượng, bấm là chép hình nền sáng để dán vào LINE.
   Bảng lẻ: thêm data-cp="Tên bảng|dòng phụ" vào thẻ chứa bảng (hoặc vào dòng tiêu đề kèm data-cps = bảng là phần tử liền sau) → biểu tượng tự hiện.
   Cả màn: tên bảng trượt nằm trong CA_MAN → biểu tượng cạnh nút đóng. Màn mới có bảng / danh sách thì thêm tên vào đây. Phần không muốn vào hình: data-cpx. */
(function () {
  const A = () => window.APP3, esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** tên bảng trượt → '' (chép cả màn) hoặc chỗ cần chép */
  const CA_MAN = [[/^(Truyền thông hôm nay|Vệ sinh hôm nay|.+ · cả nhóm|Tổng hợp|Phân công|Ca của tôi|Đăng ký phép|Đơn giao chưa gán|Đơn công nợ|Công nợ|Jobcard|Quỹ ST|Khoản quỹ|Lịch sử nhận thưởng|Kiểm kê|Kỳ .+ nhóm|Cuối ca|Kế hoạch tháng|Cam kết|Cam kết · Kèm cặp|Kèm cặp|Việc định kỳ|Sổ nhắc việc|Báo giá|Bảo hành cho khách|Đơn VPP|Vi phạm|Vi phạm của tôi|Theo dõi tin|Tin đã gửi .+|Ai đã đọc|Ai đã xem \/ hoàn tất|Đã triển khai|Hồ sơ nhân viên|Tài khoản nhân viên|Báo cáo tin nhắn|Tiêu chí vệ sinh)$/, ''], [/^Xếp ca$/, '.xc-t']];
  const BO = '.cpb,.a3-btn,.a3-seg,.a3-chips,.b4seg,input,select,textarea,label.a3-lb,.a3-chip,.qs-lk,.sk,[data-cpx],script,style,iframe,video';
  const CSS = '<style data-keep id="cpcss">.cpb{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;color:var(--a-mut);flex:none}.cpb:disabled{opacity:.4}.cpb .ic{width:20px;height:20px}.cpb.gc{position:absolute;top:2px;right:2px;z-index:1}.sh-hr .cpb{background:var(--a-card)}.b4h>.cpb{align-self:center;margin:-10px -8px -10px 0}' +
    '.cpw{overflow:visible!important;height:auto!important;max-height:none!important;padding:0!important;flex:none!important}.cpw *{animation:none!important;transition:none!important;box-shadow:none!important}.cpw .li-e{border:1px solid #D8DCE6}.cpw .sh-b,.cpw .a3c,.cpw table{max-width:none}.cpw .ca-t th:first-child{width:128px}.cpw .li-wk{justify-content:center}.cpw .today,.cpw .today *{outline:0}</style>';
  const gon = s => String(s || '').replace(/\s+/g, ' ').trim();
  function hinh(ten, phu, els) {
    const w = Math.max(460, ...els.map(e => { const t = e.matches('table') ? e : e.querySelector('table'); return t && t.scrollWidth > innerWidth ? t.scrollWidth + 40 : 0; })), n = new Date(Date.now() + 7 * 36e5).toISOString();
    const h = els.filter(e => !e.matches(BO)).map(e => {
      e.querySelectorAll('button,a').forEach(b => { b.dataset.gc = getComputedStyle(b).textDecorationLine; }); const c = e.cloneNode(true), ST = x => [x].concat([].slice.call(x.querySelectorAll('*'))), A1 = ST(e); ST(c).forEach((x, i) => { if (!x.getAttribute('style')) return; const g = window.mauGoc && window.mauGoc(A1[i].style); if (g) Object.keys(g).forEach(p => x.style.setProperty(p, g[p][0], g[p][1])); x.setAttribute('data-keep', ''); });
      if (/underline/.test(getComputedStyle(e).textDecorationLine)) return ''; c.querySelectorAll(BO).forEach(x => x.remove()); c.removeAttribute('data-cp');
      // hình trong app cần đăng nhập (data:, blob:) giữ được, hình web khác thì bỏ để không hỏng cả ảnh
      c.querySelectorAll('img').forEach(i => { if (!/^(data:|blob:|\/)/.test(i.getAttribute('src') || '')) i.remove(); });
      // nút chỉ có biểu tượng, dòng chữ gạch chân (bấm để làm gì đó), mũi tên › : trong hình không cần
      c.querySelectorAll('button,a').forEach(b => { if (/^[‹›<>✕×]?$/.test(gon(b.textContent)) || /underline/.test(b.dataset.gc || '')) b.remove(); });
      c.querySelectorAll('svg').forEach(v => { if (v.innerHTML.indexOf('m9 6 6 6-6 6') >= 0) v.remove(); });
      c.querySelectorAll('details').forEach(d => { if (!d.open) d.remove(); }); return c.outerHTML;
    }).join('');
    return '<div data-keep style="width:' + w + 'px;box-sizing:border-box;padding:14px;background:#F2F4F8;color:#0B1B3F;font-family:\'Be Vietnam Pro\',sans-serif"><div data-keep style="background:#0B1B3F;color:#fff;border-radius:16px;padding:11px 16px 13px;margin-bottom:12px"><div data-keep style="font:800 26px/1.25 \'Big Shoulders\',\'Be Vietnam Pro\',sans-serif">' + esc(ten) + '</div><div data-keep style="font-size:13.5px;font-weight:600;line-height:1.45;color:#F2C94C">' + esc(phu || 'Lúc ' + n.slice(11, 16) + ' ngày ' + n.slice(8, 10) + '/' + n.slice(5, 7)) + '</div></div><div class="sh-b cpw">' + h + '</div></div>';
  }
  const nut = lop => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cpb ' + lop; b.setAttribute('aria-label', 'Copy hình'); b.title = 'Copy hình'; b.innerHTML = A().ic('copy'); return b; };
  function gan() {
    if (!A() || !A().ic) return; if (!document.getElementById('cpcss')) document.head.insertAdjacentHTML('beforeend', CSS);
    document.querySelectorAll('[data-cp]').forEach(e => {
      if ([].some.call(e.children, x => x.classList.contains('cpb')) || e.closest('.cpw')) return;
      const s = 'cps' in e.dataset, b = nut(s ? '' : 'gc'); if (!s && getComputedStyle(e).position === 'static') e.style.position = 'relative';
      b.onclick = ev => { ev.stopPropagation(); const [t, p] = e.dataset.cp.split('|'); A().anhCopy(b, hinh(t, p, [s ? e.nextElementSibling : e]), { rong: 480 }); }; e.appendChild(b);
    });
    document.querySelectorAll('.sh').forEach(s => {
      const h = s.querySelector('.sh-hr h2'), B = s.querySelector('.sh-b'); if (!h || !B) return;
      const k = CA_MAN.find(x => x[0].test(h.textContent)), dk = k && !B.querySelector('.sk') && (k[1] ? B.querySelector(k[1]) : B.textContent.length > 60 && !B.querySelector('.a3-empty:only-child')), cu = h.parentElement.querySelector('.cpb');
      if (!dk) { if (cu) cu.hidden = true; return; } if (cu) { cu.hidden = false; return; }
      const b = nut(''); b.onclick = () => { const tu = B.querySelector('.li-wk b, .dn5-m b'); A().anhCopy(b, k[1] ? hinh(h.textContent, tu && gon(tu.firstChild.textContent), [B.querySelector(k[1]).parentElement]) : hinh(h.textContent, '', [].slice.call(B.children)), { rong: 480 }); };
      h.after(b);
    });
  }
  let cho = false; const xin = () => { if (cho) return; cho = true; requestAnimationFrame(() => { cho = false; try { gan(); } catch (e) { console.warn('cp', e); } }); };
  new MutationObserver(xin).observe(document.documentElement, { childList: true, subtree: true });
  window.CPH = { gan, hinh };
})();
