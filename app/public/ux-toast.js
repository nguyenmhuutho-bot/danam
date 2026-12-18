/* Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435 */
/* Thông báo nhỏ (toast) xếp chồng: window.ux435(msg, type) — type 'err' = báo lỗi. Bỏ nút Hoàn tác (app chưa có thao tác hoàn tác). */
(function () {
  if (window.ux435) return;
  var CSS = '' +
'.u435{--ux-surface:var(--card,#fff);--ux-surface-2:var(--bg,#EDF1F7);--ux-surface-3:var(--line,#E2E8F0);--ux-ink:var(--ink,var(--tx,#0B1324));--ux-ink-2:var(--ink2,#334155);--ux-ink-3:var(--muted,var(--mu,#64748B));' +
'--ux-line-2:rgba(10,26,58,.17);--ux-shadow:rgba(10,26,58,.14);--ux-shadow-strong:rgba(10,26,58,.3);--ux-mint:#119C72;--ux-danger:#D93A55;--ux-accent:#1F6FD1;--ux-ease:cubic-bezier(.2,.8,.2,1)}' +
'html[data-theme=dark] .u435{--ux-line-2:rgba(255,255,255,.16);--ux-shadow:rgba(0,0,0,.45);--ux-shadow-strong:rgba(0,0,0,.72);--ux-mint:#7EE8C0;--ux-danger:#FF7D8C;--ux-accent:#7DB4FF}' +
'.u435,.u435 *,.u435 *::before,.u435 *::after{box-sizing:border-box}' +
'.u435{position:fixed;left:0;right:0;bottom:calc(var(--u435-b,24px) + env(safe-area-inset-bottom));z-index:90;pointer-events:none;color:var(--ux-ink);-webkit-font-smoothing:antialiased;letter-spacing:-.01em;-webkit-tap-highlight-color:transparent;font-family:inherit}' +
'.u435 :is(button){font:inherit;color:inherit;cursor:pointer}' +
'.u435-rg{position:relative;max-width:420px;margin:0 auto;left:0;right:0;height:76px;padding:0 16px}' +
'.u435-rg>.u435-in{position:absolute;left:16px;right:16px;bottom:0;top:0}' +
'.u435-t{position:absolute;left:0;right:0;bottom:0;height:56px;display:flex;align-items:center;gap:11px;padding:0 8px 0 14px;border-radius:16px;background:var(--ux-surface);box-shadow:0 0 0 1px var(--ux-line-2),0 14px 30px -14px var(--ux-shadow-strong),0 2px 6px -2px var(--ux-shadow);transform-origin:50% 100%;transform:translate3d(var(--x,0px),var(--y,0px),0) scale(var(--s,1));opacity:var(--o,1);transition:transform .62s cubic-bezier(.3,1.42,.52,1),opacity .3s var(--ux-ease);touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab;pointer-events:auto}' +
'html[data-theme=dark] .u435-t{background:var(--ux-surface-2)}' +
'.u435-t.is-drag{transition:opacity .3s var(--ux-ease);cursor:grabbing}' +
'.u435-t>*{transition:opacity .25s var(--ux-ease)}' +
'.u435-t.is-back>*{opacity:0}' +
'.u435-ic{position:relative;flex:none;width:22px;height:22px}' +
'.u435-ic>span{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;transition:opacity .25s var(--ux-ease),transform .45s cubic-bezier(.34,1.6,.5,1)}' +
'.u435-ic .ok{background:var(--ux-mint);color:var(--ux-surface)}' +
'.u435-t.is-err .u435-ic .ok{background:var(--ux-danger)}' +
'.u435-ic svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}' +
'.u435-ic .ok path{stroke-dasharray:18;stroke-dashoffset:18;animation:u435-draw .4s var(--ux-ease) .22s forwards}' +
'.u435-t.is-in .u435-ic .ok{animation:u435-pop .5s cubic-bezier(.34,1.7,.5,1) .08s both}' +
'@keyframes u435-draw{to{stroke-dashoffset:0}}' +
'@keyframes u435-pop{from{transform:scale(.3)}}' +
'.u435-tx{flex:1;min-width:0;display:grid}' +
'.u435-tx b{grid-area:1/1;font-size:13.5px;font-weight:600;line-height:1.3;letter-spacing:-.01em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}' +
'.u435-x{flex:none;width:26px;height:26px;padding:0;border:0;border-radius:8px;display:grid;place-items:center;background:none;color:var(--ux-ink-3);transition:background-color .15s,color .15s}' +
'.u435-x:hover{background:var(--ux-surface-2);color:var(--ux-ink)}' +
'.u435-x svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}' +
'.u435 .u435-x:focus-visible{outline:2px solid var(--ux-accent);outline-offset:1px}' +
'.u435-pb{position:absolute;left:16px;right:16px;bottom:0;height:2px;border-radius:2px;overflow:hidden}' +
'.u435-pb i{display:block;height:100%;border-radius:inherit;background:var(--ux-mint);opacity:.75;transform-origin:0 50%;animation:u435-pb linear forwards}' +
'.u435-t.is-err .u435-pb i{background:var(--ux-danger)}' +
'@keyframes u435-pb{from{transform:scaleX(1)}to{transform:scaleX(0)}}' +
'.u435-rg.is-paused .u435-pb i{animation-play-state:paused}' +
'@media (prefers-reduced-motion:reduce){.u435 *,.u435 *::before,.u435 *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}.u435-pb{display:none}}';

  var root, rg, inner;
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var H = 56, GAP = 8, LIFE = 4500, MAX = 3;
  var toasts = [], open = false, paused = false;
  var OK = '<path d="m6 12.5 4 4 8-9"/>', ERR = '<path d="M12 6.5v7M12 17.5v.01"/>';

  function mount() {
    if (root) return;
    var st = document.createElement('style'); st.setAttribute('data-keep', ''); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'u435';
    root.innerHTML = '<section class="u435-rg" aria-label="Thông báo"><div class="u435-in"></div></section>';
    document.body.appendChild(root);
    rg = root.querySelector('.u435-rg'); inner = rg.firstChild;
    var leaveT = 0;
    rg.addEventListener('pointerenter', function () { clearTimeout(leaveT); setOpen(true); });
    rg.addEventListener('pointerleave', function () { clearTimeout(leaveT); leaveT = setTimeout(function () { if (!rg.contains(document.activeElement)) setOpen(false); }, 120); });
    rg.addEventListener('focusin', function () { setOpen(true); });
    rg.addEventListener('focusout', function (e) { if (!rg.contains(e.relatedTarget)) setOpen(false); });
    rg.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var el = e.target.closest('.u435-t'), t = toasts.filter(function (x) { return x.el === el; })[0];
      if (t && !t.gone) { e.preventDefault(); e.stopPropagation(); dismiss(t); }
    });
  }
  function layout() {
    var live = toasts.filter(function (t) { return !t.gone; }), n = live.length;
    live.forEach(function (t, k) {
      var i = n - 1 - k;
      var y = open ? -i * (H + GAP) : -i * 11, s = open ? 1 : 1 - i * 0.055;
      t.el.style.setProperty('--y', y + 'px');
      t.el.style.setProperty('--s', s.toFixed(3));
      t.el.style.setProperty('--o', i < MAX ? 1 : 0);
      t.el.style.zIndex = String(20 - i);
      t.el.classList.toggle('is-back', !open && i > 0);
    });
    rg.style.height = (open && n > 1 ? n * H + (n - 1) * GAP : H + 20) + 'px';
  }
  function timer(t) {
    clearTimeout(t.tm);
    t.t0 = Date.now();
    if (!paused) t.tm = setTimeout(function () { dismiss(t); }, t.left);
  }
  function bar(t, ms) {
    t.el.querySelector('.u435-pb').innerHTML = '<i style="animation-duration:' + ms + 'ms"></i>';
    t.left = ms;
    timer(t);
  }
  function make(msg, err) {
    mount();
    var el = document.createElement('div');
    el.className = 'u435-t' + (err ? ' is-err' : '');
    el.setAttribute('role', err ? 'alert' : 'status');
    el.innerHTML = '<span class="u435-ic" aria-hidden="true"><span class="ok"><svg viewBox="0 0 24 24">' + (err ? ERR : OK) + '</svg></span></span>' +
      '<span class="u435-tx"><b></b></span><button type="button" class="u435-x" aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><span class="u435-pb" aria-hidden="true"></span>';
    el.querySelector('b').textContent = msg;
    var t = { el: el };
    el.querySelector('.u435-x').addEventListener('click', function () { dismiss(t); });
    swipe(t);
    toasts.push(t);
    if (!rm) {
      el.classList.add('is-in');
      el.style.setProperty('--y', '84px'); el.style.setProperty('--s', '.9'); el.style.setProperty('--o', '0');
      el.style.transition = 'none';
      inner.appendChild(el);
      void el.offsetWidth;
      el.style.transition = '';
    } else inner.appendChild(el);
    bar(t, LIFE);
    var live = toasts.filter(function (x) { return !x.gone; });
    if (live.length > MAX) dismiss(live[0], 0, true);
    layout();
    return t;
  }
  function dismiss(t, dir, quiet) {
    if (t.gone) return;
    t.gone = true;
    clearTimeout(t.tm);
    var el = t.el;
    if (el.contains(document.activeElement)) { var other = toasts.filter(function (x) { return !x.gone; }).pop(); if (other) other.el.querySelector('.u435-x').focus({ preventScroll: true }); else document.activeElement.blur(); }
    el.style.pointerEvents = 'none';
    var done = function () { el.remove(); var i = toasts.indexOf(t); if (i >= 0) toasts.splice(i, 1); if (!toasts.length && open) setOpen(false); };
    layout();
    if (rm || !el.animate) { done(); return; }
    var y = el.style.getPropertyValue('--y') || '0px', s = el.style.getPropertyValue('--s') || '1';
    if (dir) {
      var v = Math.max(1.2, Math.abs(t.v || 0)), dist = 380, dur = Math.max(160, Math.min(320, dist / v));
      el.classList.add('is-drag');
      el.animate([{ transform: 'translate3d(' + (t.dx || 0) + 'px,' + y + ',0) scale(' + s + ')', opacity: 1 }, { transform: 'translate3d(' + dir * dist + 'px,' + y + ',0) scale(' + s + ') rotate(' + dir * 6 + 'deg)', opacity: 0 }], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = done;
    } else {
      el.animate([{ opacity: quiet ? 0 : 1 }, { transform: 'translate3d(0,calc(' + y + ' + 14px),0) scale(' + (s * 0.94) + ')', opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = done;
    }
  }
  function swipe(t) {
    var el = t.el, on = false, x0 = 0, last = [];
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button') || t.gone) return;
      on = true; x0 = e.clientX; t.dx = 0; t.v = 0; last = [[e.clientX, e.timeStamp]];
      el.classList.add('is-drag');
      try { el.setPointerCapture(e.pointerId); } catch (er) { }
    });
    el.addEventListener('pointermove', function (e) {
      if (!on) return;
      t.dx = e.clientX - x0;
      last.push([e.clientX, e.timeStamp]);
      if (last.length > 5) last.shift();
      el.style.setProperty('--x', t.dx.toFixed(1) + 'px');
      el.style.opacity = String(Math.max(0.35, 1 - Math.abs(t.dx) / 320));
    });
    var end = function () {
      if (!on) return;
      on = false;
      var a = last[0], b = last[last.length - 1];
      t.v = b && a && b[1] > a[1] ? (b[0] - a[0]) / (b[1] - a[1]) : 0;
      el.style.opacity = '';
      if (Math.abs(t.dx) > 80 || Math.abs(t.v) > 0.6) { dismiss(t, (Math.abs(t.v) > 0.6 ? t.v : t.dx) > 0 ? 1 : -1); return; }
      el.classList.remove('is-drag');
      el.style.setProperty('--x', '0px');
      t.dx = 0;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  function setOpen(v) {
    if (open === v) return;
    open = v;
    paused = v;
    rg.classList.toggle('is-paused', v);
    toasts.forEach(function (t) {
      if (t.gone) return;
      if (v) { clearTimeout(t.tm); t.left = Math.max(500, t.left - (Date.now() - t.t0)); } else timer(t);
    });
    layout();
  }
  /** msg: chữ; type 'err' = lỗi. Tự bỏ biểu tượng ✓ ✅ ⚠️ ở đầu (đã có icon). */
  window.ux435 = function (msg, type) {
    msg = String(msg == null ? '' : msg);
    var err = type === 'err' || /^\s*(⚠️|⚠|❌)/.test(msg);
    msg = msg.replace(/^\s*(✓|✅|⚠️|⚠|❌)\s*/, '');
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { make(msg, err); }); return; }
    make(msg, err);
  };
})();
