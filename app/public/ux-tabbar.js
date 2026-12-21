/* Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039 */
/* Lucian UX/UI Prompt #074 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#074 */
/* Hiệu ứng thanh dưới .tb4 (app 4.12.0):
   1. viên navy trượt theo tab đang chọn (#039: transform/width .5s spring)
   2. icon tab vừa chọn bật lên; Thông báo lắc chuông (#074 u074-ring .9s)
   3. số đỏ nảy khi tăng (#074: scale 1 → 1.5 → 1, 450ms); tin khẩn chưa đọc → chuông lắc mỗi 6 giây
   4. điện thoại: cuộn xuống thì thanh lùi xuống + mờ, cuộn lên hiện lại (cả trong khung Số liệu)
   5. rung nhẹ khi đổi tab (Android: vibrate; iPhone iOS 18+: công tắc ẩn)
   Không sửa code đổi tab cũ: chỉ theo dõi lớp .on trên các nút. Giảm chuyển động → tắt hết. */
(function () {
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const WIDE = matchMedia('(min-width:1024px)');
  const css = document.createElement('style'); css.setAttribute('data-keep', '');
  css.textContent =
    '.tb4{transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s cubic-bezier(.2,.8,.2,1)}' +
    '.tb4.tbx-h{transform:translateY(calc(100% + 14px + env(safe-area-inset-bottom))) scale(.94);opacity:0;pointer-events:none}' +
    '.tb4 .tbx-p{position:absolute;left:0;top:0;width:var(--w,0);height:var(--h,0);border-radius:20px;background:var(--a-navy);transform:translate(var(--x,0),var(--y,0));box-shadow:0 8px 16px -10px rgba(11,27,63,.55);opacity:0;pointer-events:none;transition:transform .5s cubic-bezier(.34,1.45,.64,1),width .5s cubic-bezier(.34,1.45,.64,1),height .5s cubic-bezier(.34,1.45,.64,1),opacity .2s}' +
    '.tb4 .tbx-p.on{opacity:1}' +
    '.tb4.tbx button{z-index:1;transition:color .35s cubic-bezier(.2,.8,.2,1),transform .2s var(--a-spring)}' +
    '.tb4.tbx button.on{background:transparent}' +
    '.tb4 button svg{transform-origin:50% 60%}' +
    '.tb4 button.tbx-pop svg{animation:tbxPop .5s cubic-bezier(.34,1.7,.5,1)}' +
    '@keyframes tbxPop{0%{transform:none}35%{transform:translateY(-5px) scale(1.14)}100%{transform:none}}' +
    '.tb4 button.tbx-ring svg{transform-origin:50% 15%;animation:tbxRing .9s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes tbxRing{10%{transform:rotate(18deg)}25%{transform:rotate(-16deg)}40%{transform:rotate(12deg)}55%{transform:rotate(-8deg)}70%{transform:rotate(4deg)}}' +
    '.tb4.tbx-hh{visibility:hidden}' +
    '.tbx-hap{position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none}' +
    '@media (min-width:1024px){.tb4 .tbx-p{border-radius:14px}.tb4.tbx-h{transform:none;opacity:1;pointer-events:auto}}' +
    '@media (prefers-reduced-motion:reduce){.tb4,.tb4 .tbx-p,.tb4 button{transition:none!important}.tb4 button svg{animation:none!important}.tb4.tbx-h{transform:none;opacity:1;pointer-events:auto}}';
  document.head.appendChild(css);

  let nav, pill, lastOn = null, ready = false;

  function place(animate) {
    if (!nav || !pill) return;
    const b = nav.querySelector('button.on');
    if (!b || b.offsetParent === null) { pill.classList.remove('on'); return; }
    if (!animate || RM.matches) pill.style.transition = 'none';
    pill.style.setProperty('--x', b.offsetLeft + 'px');
    pill.style.setProperty('--y', b.offsetTop + 'px');
    pill.style.setProperty('--w', b.offsetWidth + 'px');
    pill.style.setProperty('--h', b.offsetHeight + 'px');
    pill.classList.add('on');
    if (!animate || RM.matches) { void pill.offsetWidth; pill.style.transition = ''; }
  }

  function anim(b, cls) {
    if (RM.matches || !b) return;
    b.classList.remove('tbx-pop', 'tbx-ring'); void b.offsetWidth; b.classList.add(cls);
  }
  const isBell = b => b && b.dataset.tab === 'tb';

  function onChange() {
    const b = nav.querySelector('button.on');
    if (b === lastOn) return;
    const first = lastOn === null && !ready;
    lastOn = b;
    place(!first);
    if (!first && b) { anim(b, isBell(b) ? 'tbx-ring' : 'tbx-pop'); haptic(); }
    show();
  }

  /* Rung nhẹ: Android vibrate; iPhone (iOS 18+) bấm công tắc ẩn tạo rung hệ thống */
  let hapL = null;
  function haptic() {
    try {
      if (navigator.vibrate) { navigator.vibrate(8); return; }
      if (!/iPhone|iPad/.test(navigator.userAgent)) return;
      if (!hapL) {
        hapL = document.createElement('label'); hapL.className = 'tbx-hap'; hapL.setAttribute('aria-hidden', 'true');
        const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
        hapL.appendChild(i); document.body.appendChild(hapL);
      }
      hapL.click();
    } catch (e) {}
  }

  /* Số đỏ nảy khi tăng */
  const num = t => { const n = parseInt(String(t || '').replace(/\D/g, ''), 10); return isNaN(n) ? 0 : n; };
  function watchBadge(em) {
    if (em.__tbx) return; em.__tbx = 1;
    let prev = em.hidden ? 0 : num(em.textContent);
    new MutationObserver(() => {
      const n = em.hidden ? 0 : num(em.textContent);
      if (n > prev && !RM.matches) {
        em.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.34,1.5,.64,1)' });
        const b = em.closest('button'); if (isBell(b)) anim(b, 'tbx-ring');
      }
      prev = n;
    }).observe(em, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }

  /* Tin khẩn chưa đọc: chuông lắc mỗi 6 giây (app3 đặt data-urg lên nút Thông báo) */
  setInterval(() => {
    if (!nav || document.hidden) return;
    const b = nav.querySelector('[data-tab=tb][data-urg]');
    if (b) anim(b, 'tbx-ring');
  }, 6000);

  /* Ẩn khi cuộn xuống, hiện khi cuộn lên (điện thoại) */
  function hide(force) { if (!nav || WIDE.matches) return; if (force) nav.classList.add('tbx-hh'); else if (!RM.matches) nav.classList.add('tbx-h'); }
  function show() { if (nav) nav.classList.remove('tbx-h', 'tbx-hh'); }
  function scroller(win) {
    let y0 = 0, acc = 0;
    const top = () => win === window ? scrollY : (win.scrollY || 0);
    win.addEventListener('scroll', () => {
      const y = top(), d = y - y0; y0 = y;
      if (y < 60) { acc = 0; show(); return; }
      acc = (d > 0) === (acc > 0) ? acc + d : d;
      if (acc > 24) hide(); else if (acc < -10) show();
      // chạm đáy trang thì hiện lại
      try { const de = win.document.documentElement; if (y + win.innerHeight >= de.scrollHeight - 4) show(); } catch (e) {}
    }, { passive: true });
  }
  function watchFrame() {
    const f = document.getElementById('dbFr'); if (!f || f.__tbx) return; f.__tbx = 1;
    const hook = () => { try { const w = f.contentWindow; if (w && !w.__tbx) { w.__tbx = 1; scroller(w); } } catch (e) {} };
    f.addEventListener('load', hook); hook();
  }

  function init() {
    nav = document.querySelector('.tb4'); if (!nav || nav.__tbx) return;
    nav.__tbx = 1; nav.classList.add('tbx');
    pill = document.createElement('i'); pill.className = 'tbx-p'; pill.setAttribute('aria-hidden', 'true');
    nav.insertBefore(pill, nav.firstChild);
    new MutationObserver(muts => {
      let cls = false, kids = false;
      muts.forEach(m => {
        if (m.type === 'attributes' && m.target.tagName === 'BUTTON') cls = true;
        if (m.type === 'childList' && m.target === nav) kids = true;
      });
      if (kids) { nav.querySelectorAll('em').forEach(watchBadge); requestAnimationFrame(() => place(false)); }
      if (cls) onChange();
    }).observe(nav, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
    // nút đổi nội dung (PG: Số liệu ↔ Bán hàng) làm mất em cũ → theo dõi lại
    nav.querySelectorAll('em').forEach(watchBadge);
    onChange(); ready = true;
    addEventListener('resize', () => place(false));
    WIDE.addEventListener && WIDE.addEventListener('change', () => { show(); place(false); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(false));
    scroller(window);
    const fo = new MutationObserver(() => { watchFrame(); if (document.getElementById('dbFr')) fo.disconnect(); });
    fo.observe(document.body, { childList: true, subtree: true });
    watchFrame(); if (document.getElementById('dbFr')) fo.disconnect();
    document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input,textarea,select')) show(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.UXTB = { place: () => place(false), show, hide };
})();
