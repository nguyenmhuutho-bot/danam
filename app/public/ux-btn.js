/* Lucian UX/UI Prompt #438 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#438 */
/* Nút Lưu/Gửi: co thành vòng xoay → ✓ xanh → giãn lại. Dùng: ux438(nút, async () => {...}) — lỗi: giãn lại ngay + báo đỏ. */
(function () {
  if (window.ux438) return;
  var CSS = '' +
'.u438-b{--ux-mint:#119C72;--ux-mint-ink:#fff;--ux-shadow:rgba(10,26,58,.14);--ux-ease:cubic-bezier(.2,.8,.2,1);position:relative;transform:scale(var(--k,1));transition:width .46s cubic-bezier(.65,0,.35,1),border-radius .46s cubic-bezier(.65,0,.35,1),background-color .35s var(--ux-ease),box-shadow .3s var(--ux-ease),transform .5s cubic-bezier(.34,1.7,.5,1)}' +
'html[data-theme=dark] .u438-b{--ux-mint:#7EE8C0;--ux-mint-ink:#0B0C12;--ux-shadow:rgba(0,0,0,.45)}' +
'.u438-b.u438-ctr{margin-left:auto!important;margin-right:auto!important;display:flex!important}' +
'.u438-b.is-down{--k:.93;transition:width .46s cubic-bezier(.65,0,.35,1),border-radius .46s cubic-bezier(.65,0,.35,1),background-color .35s var(--ux-ease),box-shadow .3s var(--ux-ease),transform .12s var(--ux-ease)}' +
'.u438-b.is-grow{transition:width .62s cubic-bezier(.34,1.32,.5,1),border-radius .62s cubic-bezier(.34,1.32,.5,1),background-color .35s var(--ux-ease),box-shadow .3s var(--ux-ease),transform .5s cubic-bezier(.34,1.7,.5,1)}' +
'.u438-b[data-s=busy],.u438-b[data-s=ok]{overflow:hidden;pointer-events:none;padding-left:0!important;padding-right:0!important;opacity:1!important}' +
'.u438-l{display:inline-flex;align-items:center;justify-content:center;gap:inherit;white-space:nowrap;transition:opacity .22s var(--ux-ease),filter .22s var(--ux-ease),transform .3s var(--ux-ease)}' +
'.u438-b[data-s=busy] .u438-l,.u438-b[data-s=ok] .u438-l{opacity:0;filter:blur(4px);transform:scale(.9)}' +
'.u438-b[data-s=idle].is-grow .u438-l{transition-delay:.16s}' +
'.u438-sp,.u438-ck{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;opacity:0;transform:scale(.4);transition:opacity .2s var(--ux-ease),transform .4s cubic-bezier(.34,1.6,.5,1);pointer-events:none}' +
'.u438-sp{box-sizing:border-box;border-radius:50%;border:2.5px solid color-mix(in srgb,currentColor 28%,transparent);border-top-color:currentColor;animation:u438-spin .75s linear infinite}' +
'@keyframes u438-spin{to{rotate:360deg}}' +
'.u438-b[data-s=busy] .u438-sp{opacity:1;transform:none;transition-delay:.22s}' +
'.u438-ck{fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}' +
'.u438-ck path{stroke-dasharray:20;stroke-dashoffset:20;transition:stroke-dashoffset .38s var(--ux-ease) .12s}' +
'.u438-b[data-s=ok]{background:var(--ux-mint)!important;color:var(--ux-mint-ink)!important;box-shadow:0 1px 0 rgba(255,255,255,.2) inset,0 10px 24px -12px var(--ux-mint),0 2px 4px -2px var(--ux-shadow);animation:u438-pop .5s cubic-bezier(.34,1.7,.5,1)}' +
'@keyframes u438-pop{40%{transform:scale(1.12)}}' +
'.u438-b[data-s=ok] .u438-ck{opacity:1;transform:none}' +
'.u438-b[data-s=ok] .u438-ck path{stroke-dashoffset:0}' +
'.u438-ring{position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 2px var(--ux-mint);opacity:0;pointer-events:none}' +
'.u438-b[data-s=ok] .u438-ring{animation:u438-ring .7s var(--ux-ease) .1s}' +
'@keyframes u438-ring{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.7)}}' +
'.u438-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
'@media (prefers-reduced-motion:reduce){.u438-b,.u438-b *{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}}';

  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var live;
  function setup(b) {
    if (!document.getElementById('u438css')) { var st = document.createElement('style'); st.id = 'u438css'; st.setAttribute('data-keep', ''); st.textContent = CSS; document.head.appendChild(st); }
    if (!live) { live = document.createElement('p'); live.className = 'u438-live'; live.setAttribute('role', 'status'); document.body.appendChild(live); }
    if (b.querySelector(':scope > .u438-l')) return;
    var l = document.createElement('span'); l.className = 'u438-l';
    while (b.firstChild) l.appendChild(b.firstChild);
    b.appendChild(l);
    b.insertAdjacentHTML('beforeend', '<i class="u438-sp" aria-hidden="true"></i><svg class="u438-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.5 4.5 8.5-9.5"/></svg><i class="u438-ring" aria-hidden="true"></i>');
    b.classList.add('u438-b'); b.dataset.s = 'idle';
    b.addEventListener('pointerdown', function (e) { if (e.button === 0 && b.dataset.s === 'idle') b.classList.add('is-down'); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { b.addEventListener(t, function () { b.classList.remove('is-down'); }); });
  }
  function set(b, s) {
    b.dataset.s = s;
    if (s === 'busy') { b.setAttribute('aria-busy', 'true'); b.setAttribute('aria-disabled', 'true'); }
    else b.removeAttribute('aria-busy');
    if (s === 'idle') b.removeAttribute('aria-disabled');
  }
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function grow(b, full, rad) {
    b.classList.add('is-grow');
    set(b, 'idle');
    b.style.width = full + 'px'; b.style.borderRadius = rad;
    setTimeout(function () { b.classList.remove('is-grow', 'u438-ctr'); b.style.width = ''; b.style.borderRadius = ''; }, rm ? 0 : 700);
  }
  /** Chạy fn với hiệu ứng trên nút b. Trả về kết quả fn; lỗi thì ném tiếp. */
  window.ux438 = async function (b, fn, txt) {
    if (!b) return fn();
    setup(b);
    if (b.dataset.s !== 'idle') return;
    txt = txt || {};
    var full = b.offsetWidth, h = b.offsetHeight, rad = getComputedStyle(b).borderRadius;
    var par = b.parentElement;
    if (par && full >= par.clientWidth * 0.75) b.classList.add('u438-ctr');   // nút gần hết bề ngang → co về giữa
    b.classList.remove('is-down', 'is-grow');
    b.style.width = full + 'px'; b.style.borderRadius = rad; void b.offsetWidth;
    set(b, 'busy');
    b.style.width = h + 'px'; b.style.borderRadius = (h / 2) + 'px';
    live.textContent = txt.busy || 'Đang lưu';
    var t0 = Date.now(), res;
    try { res = await fn(); }
    catch (e) { live.textContent = ''; grow(b, full, rad); throw e; }
    var rest = (rm ? 400 : 1350) - (Date.now() - t0);
    if (rest > 0) await wait(Math.min(rest, rm ? 400 : 700));
    if (!b.isConnected) return res;
    set(b, 'ok');
    live.textContent = txt.ok || 'Đã lưu';
    await wait(rm ? 600 : 1000);
    if (b.isConnected) grow(b, full, rad);
    return res;
  };
})();
