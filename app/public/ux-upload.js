/* Lucian UX/UI Prompt #032 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#032 */
/* Ô chọn / kéo thả ảnh + danh sách từng ảnh có thanh tiến độ riêng, ✓ khi xong, "Thử lại" khi lỗi.
   Trang chính dựng HTML bằng ux032.zone(...) / ux032.rows(...) và báo trạng thái từng ảnh qua ux032.start/ok/fail. */
(function () {
  var CSS = '' +
'.u032{--ux-surface:var(--card,#fff);--ux-surface-3:var(--line,#E2E8F0);--ux-ink:var(--ink,#0B1324);--ux-ink-3:var(--muted,#64748B);--ux-line:var(--line,#E2E8F0);--ux-line-2:rgba(10,26,58,.22);' +
'--ux-accent:#1F6FD1;--ux-accent-ink:#fff;--ux-mint:#119C72;--ux-danger:#D93A55;--ux-ease:cubic-bezier(.2,.8,.2,1);--ux-spring:cubic-bezier(.34,1.45,.64,1);' +
'position:relative;margin-bottom:12px;color:var(--ux-ink);-webkit-tap-highlight-color:transparent}' +
'html[data-theme=dark] .u032{--ux-line-2:rgba(255,255,255,.2);--ux-accent:#7DB4FF;--ux-accent-ink:#0B0C12;--ux-mint:#7EE8C0;--ux-danger:#FF7D8C}' +
'.u032,.u032 *,.u032 *::before,.u032 *::after{box-sizing:border-box}' +
'.u032 :is(button){font:inherit;color:inherit;cursor:pointer}' +
'.u032 [hidden]{display:none!important}' +
'.u032-zone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:150px;border:0;padding:0;border-radius:26px;background:var(--ux-surface);color:var(--ux-ink);cursor:pointer;transition:transform .5s var(--ux-spring),background-color .3s var(--ux-ease)}' +
'.u032-zone:focus-visible{outline:2px solid var(--ux-accent);outline-offset:4px}' +
'.u032-zone svg.u032-dash{position:absolute;left:1px;top:1px;width:calc(100% - 2px);height:calc(100% - 2px);overflow:visible;pointer-events:none}' +
'.u032-dash rect{fill:none;stroke:var(--ux-line-2);stroke-width:2;stroke-dasharray:8 7;transition:stroke .3s var(--ux-ease)}' +
'.u032-zone:hover .u032-dash rect,.u032.is-over .u032-dash rect{stroke:var(--ux-accent);animation:u032-march .9s linear infinite}' +
'@keyframes u032-march{to{stroke-dashoffset:-30}}' +
'.u032.is-over .u032-zone{transform:scale(1.03);background:color-mix(in srgb,var(--ux-accent) 7%,var(--ux-surface))}' +
'.u032-orb{width:60px;height:60px;border-radius:20px;display:grid;place-items:center;color:#fff;background:linear-gradient(140deg,#1F6FD1,#3D8BFF);box-shadow:0 16px 28px -14px rgba(31,111,209,.8);transition:transform .5s var(--ux-spring)}' +
'.u032.teal .u032-orb{background:linear-gradient(140deg,#0F766E,#14A394);box-shadow:0 16px 28px -14px rgba(15,118,110,.8)}' +
'.u032-orb svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
'.u032-zone:hover .u032-orb{transform:translateY(-4px)}' +
'.u032.is-over .u032-orb{transform:translateY(-8px) scale(1.1) rotate(-6deg)}' +
'.u032-zone b{margin-top:14px;font-size:15.5px;font-weight:720;letter-spacing:-.02em}' +
'.u032-zone b em{font-style:normal;color:var(--ux-accent)}' +
'.u032-zone small{margin-top:4px;padding:0 14px;font-size:12.5px;color:var(--ux-ink-3);text-align:center}' +
'.u032-file{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}' +
'.u032-list{margin:14px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}' +
'.u032-row{position:relative;display:flex;align-items:center;gap:10px;height:54px;padding:0 10px;border-radius:18px;background:var(--ux-surface);box-shadow:0 0 0 1px var(--ux-line);overflow:hidden;animation:u032-in .5s var(--ux-spring)}' +
'.u032-row.seen{animation:none}' +
'@keyframes u032-in{from{transform:translateY(-10px) scale(.96);opacity:0}}' +
'.u032-ic{position:relative;width:36px;height:40px;flex:none;border-radius:9px;overflow:hidden;background:var(--ux-surface-3)}' +
'.u032-ic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
'.u032-ic i{position:absolute;left:0;right:0;bottom:0;padding:1px 0 3px;font-size:8.5px;font-weight:800;letter-spacing:.04em;font-style:normal;color:#fff;text-align:center;background:linear-gradient(transparent,rgba(0,0,0,.55))}' +
'.u032-meta{flex:1;min-width:0}' +
'.u032-meta b{display:block;font-size:14px;font-weight:660;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.u032-meta small{display:block;margin-top:3px;font-size:12px;color:var(--ux-ink-3);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.u032-bar{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--ux-accent);transform-origin:0 50%;transform:scaleX(var(--p,0));transition:transform .2s linear,background-color .3s,opacity .5s .4s}' +
'.u032-row.done .u032-bar{background:var(--ux-mint);opacity:0}' +
'.u032-row.fail .u032-bar{background:var(--ux-danger)}' +
'.u032-st{width:30px;height:30px;flex:none;border-radius:50%;display:grid;place-items:center;border:0;padding:0;background:none;color:var(--ux-ink-3)}' +
'.u032-st svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}' +
'button.u032-st:focus-visible{outline:2px solid var(--ux-accent);outline-offset:2px}' +
'.u032-row.done .u032-st{background:var(--ux-mint);color:var(--ux-accent-ink);animation:u032-pop .45s var(--ux-spring)}' +
'.u032-row.done.seen .u032-st{animation:none}' +
'@keyframes u032-pop{from{transform:scale(.3)}}' +
'.u032-row.done .u032-st path{stroke-dasharray:16;stroke-dashoffset:16;animation:u032-draw .4s var(--ux-ease) .15s forwards}' +
'.u032-row.done.seen .u032-st path{animation:none;stroke-dashoffset:0}' +
'@keyframes u032-draw{to{stroke-dashoffset:0}}' +
'.u032-row.fail .u032-meta small{color:var(--ux-danger)}' +
'.u032-retry{height:32px;padding:0 12px;border:0;border-radius:10px;background:color-mix(in srgb,var(--ux-danger) 12%,transparent);color:var(--ux-danger)!important;font-size:12.5px;font-weight:700;white-space:nowrap}' +
'.u032-retry:focus-visible{outline:2px solid var(--ux-danger);outline-offset:2px}' +
'.u032-spin{width:20px;height:20px;border-radius:50%;border:2.5px solid var(--ux-surface-3);border-top-color:var(--ux-accent);animation:u032-rot .8s linear infinite}' +
'@keyframes u032-rot{to{transform:rotate(360deg)}}' +
'@media (prefers-reduced-motion:reduce){.u032 *,.u032 *::before,.u032 *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}}';

  var st = document.createElement('style'); st.setAttribute('data-keep', ''); st.textContent = CSS; document.head.appendChild(st);
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function size(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  var CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4l3 3 6-6.4"/></svg>';
  var XMARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

  function metaTxt(f) {
    var b = f.file ? f.file.size : 0, pr = f.pr || 0;
    if (f.st === 'done') return size(b) + ' · Đã tải lên';
    if (f.st === 'fail') return (f.err || 'Lỗi mạng') + ' · dừng ở ' + Math.round(pr * 100) + '%';
    if (f.st === 'up') return size(b * pr) + ' / ' + size(b) + ' · ' + Math.round(pr * 100) + '%';
    return size(b);
  }
  function stHtml(task, i, f, lock) {
    if (f.st === 'up') return '<span class="u032-st"><span class="u032-spin" aria-hidden="true"></span></span>';
    if (f.st === 'done') return '<span class="u032-st">' + CHECK + '</span>';
    if (f.st === 'fail') return '<button class="u032-retry" type="button" data-act="upRetry" data-task="' + task + '" data-i="' + i + '">Thử lại</button>';
    return lock ? '<span class="u032-st"></span>' : '<button class="u032-st" type="button" data-act="rmp" data-task="' + task + '" data-i="' + i + '" aria-label="Bỏ ảnh ' + (i + 1) + '">' + XMARK + '</button>';
  }
  var U = {
    /** Ô chọn ảnh. o: {task, title, sub, teal} */
    zone: function (o) {
      return '<button class="u032-zone" type="button" data-u032-zone>' +
        '<svg class="u032-dash" aria-hidden="true"><rect width="100%" height="100%" rx="25"/></svg>' +
        '<span class="u032-orb" aria-hidden="true"><svg viewBox="0 0 28 28"><path d="M8.5 20.5H7a5 5 0 0 1-.6-10 7 7 0 0 1 13.4-1.6A5.5 5.5 0 0 1 21 20.5h-1.5M14 13v10M10.5 16.5L14 13l3.5 3.5"/></svg></span>' +
        '<b>' + o.title + '</b><small>' + o.sub + '</small></button>' +
        '<input class="u032-file" type="file" accept="image/*" multiple tabindex="-1" aria-hidden="true" data-task="' + o.task + '">';
    },
    /** Danh sách ảnh đã chọn. lock = đang tải (không cho bỏ ảnh) */
    rows: function (task, list, lock) {
      var h = '<ul class="u032-list" aria-live="polite">' + list.map(function (f, i) {
        var ext = ((f.file && f.file.name || '').split('.').pop() || '').slice(0, 4).toUpperCase();
        var cls = 'u032-row' + (f.seen ? ' seen' : '') + (f.st === 'done' ? ' done' : f.st === 'fail' ? ' fail' : '');
        f.seen = true;
        return '<li class="' + cls + '" data-up="' + task + ':' + i + '" style="--p:' + (f.st === 'done' ? 1 : (f.pr || 0)).toFixed(3) + '">' +
          '<span class="u032-ic" aria-hidden="true"><img src="' + f.url + '" alt=""><i>' + esc(ext || 'ẢNH') + '</i></span>' +
          '<span class="u032-meta"><b>' + esc('Ảnh ' + (i + 1) + ' · ' + (f.file && f.file.name || '')) + '</b><small>' + esc(metaTxt(f)) + '</small></span>' +
          stHtml(task, i, f, lock) + '<span class="u032-bar" aria-hidden="true"></span></li>';
      }).join('') + '</ul>';
      return h;
    },
    /** Bắt đầu tải 1 ảnh: thanh tiến độ chạy dần (máy chủ không báo % thật) tới 90%, xong mới đầy. */
    start: function (task, i, f) {
      f.st = 'up'; f.pr = 0; f.err = '';
      var t0 = performance.now(), D = rm ? 300 : 2200 + Math.random() * 900;
      paint(task, i, f, true);
      (function tick(now) {
        if (f.st !== 'up') return;
        var k = Math.min(1, (now - t0) / D);
        f.pr = 0.9 * (1 - Math.pow(1 - k, 2));
        paint(task, i, f);
        requestAnimationFrame(tick);
      })(t0);
    },
    ok: function (task, i, f) { f.st = 'done'; f.pr = 1; paint(task, i, f, true); },
    fail: function (task, i, f, msg) { f.st = 'fail'; f.err = msg || 'Lỗi mạng'; paint(task, i, f, true); }
  };
  /** Cập nhật 1 dòng (tìm lại theo data-up mỗi lần, nên vẫn đúng nếu trang vẽ lại). */
  function paint(task, i, f, full) {
    var row = document.querySelector('[data-up="' + task + ':' + i + '"]');
    if (!row) return;
    row.style.setProperty('--p', (f.st === 'done' ? 1 : f.pr || 0).toFixed(3));
    var sm = row.querySelector('.u032-meta small'); if (sm) sm.textContent = metaTxt(f);
    if (!full) return;
    row.classList.toggle('done', f.st === 'done');
    row.classList.toggle('fail', f.st === 'fail');
    row.classList.remove('seen');
    var old = row.querySelector('.u032-st,.u032-retry');
    if (old) old.outerHTML = stHtml(task, i, f, true);
    if (f.st === 'fail') { var r = row.querySelector('.u032-retry'); if (r && document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-up]') === row) r.focus(); }
  }

  /* bấm ô → mở chọn ảnh; kéo thả ảnh vào ô (máy tính) */
  document.addEventListener('click', function (e) {
    var z = e.target.closest && e.target.closest('[data-u032-zone]'); if (!z) return;
    var inp = z.parentNode.querySelector('.u032-file'); if (inp) inp.click();
  });
  var depth = 0;
  function rootOf(e) { var z = e.target.closest && e.target.closest('[data-u032-zone]'); return z && z.closest('.u032'); }
  document.addEventListener('dragenter', function (e) { var r = rootOf(e); if (!r) return; e.preventDefault(); depth++; r.classList.add('is-over'); });
  document.addEventListener('dragover', function (e) { if (rootOf(e)) e.preventDefault(); });
  document.addEventListener('dragleave', function (e) { var r = rootOf(e); if (!r) return; if (--depth <= 0) { depth = 0; r.classList.remove('is-over'); } });
  document.addEventListener('drop', function (e) {
    var r = rootOf(e); if (!r) return;
    e.preventDefault(); depth = 0; r.classList.remove('is-over');
    var inp = r.querySelector('.u032-file');
    if (inp && typeof window.addFiles === 'function') window.addFiles(inp.dataset.task, e.dataTransfer.files);
  });
  window.ux032 = U;
})();
