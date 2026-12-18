/* Lucian UX/UI Prompt #041 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#041 */
/* Thanh điều hướng dưới kiểu khoét lõm. Khung HTML nằm trong index.html (<nav class="ux u041">), nút có data-tab
   (trang chính tự bắt click → setTab). Trang gọi window.ux041(tab) mỗi lần đổi tab để vòng tròn trượt theo. */
(function () {
  var CSS = '' +
'.u041{--ux-surface:var(--card,#fff);--ux-line:var(--line,#E2E8F0);--ux-ink:var(--ink,#0B1324);--ux-ink-3:var(--muted,#64748B);--ux-accent:#1F6FD1;--ux-accent-ink:#fff;' +
'--ux-shadow-strong:rgba(10,26,58,.3);--ux-grad:linear-gradient(120deg,#1F6FD1,#2F8FE0 55%,#22B8E6);--ux-spring:cubic-bezier(.34,1.45,.64,1);--ux-bub-sh:rgba(31,111,209,.7)}' +
'html[data-theme=dark] .u041{--ux-accent:#7DB4FF;--ux-accent-ink:#fff;--ux-shadow-strong:rgba(0,0,0,.72);--ux-grad:linear-gradient(120deg,#2F7BE0,#4C9BFF 55%,#3CC6EE);--ux-bub-sh:rgba(0,0,0,.6)}' +
'.u041,.u041 *,.u041 *::before,.u041 *::after{box-sizing:border-box}' +
'.u041{--x:-200px;zoom:.8;position:fixed;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom));z-index:30;max-width:650px;margin:0 auto;padding:0 12px;height:119px;pointer-events:none;color:var(--ux-ink);-webkit-font-smoothing:antialiased;letter-spacing:-.01em;-webkit-tap-highlight-color:transparent}' +
'.u041-in{position:relative;width:100%;height:100%}' +
'.u041 [hidden]{display:none!important}' +
'.u041-bar{position:absolute;left:0;right:0;bottom:0;height:84px;border-radius:28px;background:var(--ux-surface);pointer-events:auto;' +
'-webkit-mask:radial-gradient(circle 42px at var(--x) -4px,transparent 96%,#000 100%);mask:radial-gradient(circle 42px at var(--x) -4px,transparent 96%,#000 100%);box-shadow:0 0 0 1px var(--ux-line)}' +
'.u041-shadow{position:absolute;left:0;right:0;bottom:0;height:84px;border-radius:28px;box-shadow:0 24px 40px -24px var(--ux-shadow-strong);pointer-events:none}' +
'.u041-bub{position:absolute;left:var(--x);top:calc(100% - 84px - 35px);width:62px;height:62px;margin-left:-31px;border-radius:50%;background:var(--ux-grad);box-shadow:0 14px 26px -12px var(--ux-bub-sh);transition:opacity .3s}' +
'.u041.is-none .u041-bub{opacity:0}' +
'.u041-tabs{position:absolute;left:0;right:0;bottom:0;height:84px;display:flex;margin:0;padding:0 14px;list-style:none;pointer-events:auto}' +
'.u041-tabs>li{flex:1;display:flex;min-width:0}' +
'.u041-tab{position:relative;flex:1;height:100%;border:0;padding:0;background:none;color:var(--ux-ink-3);font:inherit;cursor:pointer}' +
'.u041-tab:hover .u041-ic{color:var(--ux-ink)}' +
'.u041-tab:focus-visible{outline:2px solid var(--ux-accent);outline-offset:-6px;border-radius:18px}' +
'.u041-ic{position:absolute;left:50%;top:22px;width:26px;height:26px;margin-left:-13px;transition:transform .55s var(--ux-spring),color .3s}' +
'.u041-ic svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
'.u041-lab{position:absolute;left:0;right:0;bottom:12px;font-size:11.5px;font-weight:700;color:var(--ux-ink);white-space:nowrap;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .45s var(--ux-spring)}' +
'.u041-tab[aria-selected="true"] .u041-ic,.u041-tab[aria-selected="true"]:hover .u041-ic{transform:translateY(-39px);color:var(--ux-accent-ink)}' +
'.u041-tab[aria-selected="true"] .u041-ic svg{stroke-width:2.2}' +
'.u041-tab[aria-selected="true"] .u041-lab{opacity:1;transform:none}' +
'.u041-bd{position:absolute;left:calc(50% + 6px);top:16px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#FF5A6E;color:#fff;font-size:10.5px;font-weight:800;line-height:18px;font-style:normal;box-shadow:0 0 0 2.5px var(--ux-surface);transition:transform .45s var(--ux-spring),opacity .3s}' +
'.u041-bd.u041-new{background:#FACC15;color:#0A1A3A;font-size:8.5px;letter-spacing:.02em}' +
'.u041-tab[aria-selected="true"] .u041-bd{transform:scale(0);opacity:0}' +
'@media (prefers-reduced-motion:reduce){.u041 *,.u041 *::before,.u041 *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}}';

  var st = document.createElement('style'); st.setAttribute('data-keep', ''); st.textContent = CSS; document.head.appendChild(st);
  var root, tabs = [], cur = null;
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var x = 0, v = 0, target = 0, raf = 0;
  function center(t) { return t.parentNode.offsetLeft + t.offsetWidth / 2; }
  function put(px) { root.style.setProperty('--x', px.toFixed ? px.toFixed(2) + 'px' : px); }
  function step() {
    var a = (target - x) * 0.16 - v * 0.42;
    v += a; x += v;
    put(x);
    if (Math.abs(target - x) > 0.3 || Math.abs(v) > 0.3) raf = requestAnimationFrame(step);
    else { x = target; v = 0; put(x); raf = 0; }
  }
  function sync(tab, jump) {
    if (!root) return;
    cur = tab;
    var i = -1;
    tabs.forEach(function (t, k) { var on = t.dataset.tab === tab; if (on) i = k; t.setAttribute('aria-selected', String(on)); });
    var foc = i < 0 ? 0 : i;
    tabs.forEach(function (t, k) { t.tabIndex = k === foc ? 0 : -1; });
    root.classList.toggle('is-none', i < 0);
    if (i < 0) { if (raf) { cancelAnimationFrame(raf); raf = 0; } v = 0; put('-200px'); return; }   // tab Admin (nút trên đầu): không chọn tab dưới → thanh phẳng, không lõm
    target = center(tabs[i]);
    if (rm || jump || root.classList.contains('was-none')) { root.classList.remove('was-none'); x = target; v = 0; put(x); return; }
    if (!raf) raf = requestAnimationFrame(step);
  }
  function init() {
    root = document.querySelector('.u041');
    if (!root) return;
    tabs = Array.prototype.slice.call(root.querySelectorAll('.u041-tab'));
    tabs.forEach(function (t, i) {
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = tabs[(i + d + tabs.length) % tabs.length];
        n.focus(); n.click();
      });
    });
    var sel = root.querySelector('.u041-tab[aria-selected="true"]');
    sync(sel ? sel.dataset.tab : 'home', true);
    window.addEventListener('resize', function () { if (cur) sync(cur, true); });
  }
  window.ux041 = function (tab) {
    if (!root) init();
    if (root && root.classList.contains('is-none')) root.classList.add('was-none');
    sync(tab);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
