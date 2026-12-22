/* Hiệu ứng chung app 58250 (4.2.0), chuyển từ thư viện Lucian UX/UI, màu theo biến --a-* của app.
   - odo:     số nhảy kiểu đồng hồ đếm (#426) cho [data-odo]; chỉ nhảy khi số đổi
   - ok:      vòng tiến độ tự vẽ rồi hiện dấu tích khi nộp xong (#081)
   - confetti/pop: pháo giấy + chấm bung (#093)
   - skeleton: khung xương lấp lánh khi đang tải (#439, class .fx-sk)
   - ptr:     kéo xuống để làm mới, co giãn như dây chun (#085)
   - flame:   ngọn lửa chuỗi ngày (#379)
   - swipe:   vuốt trái 1 dòng + thanh "Hoàn tác" đếm ngược (#071)
   Lucian UX/UI Prompt #426 #081 #093 #439 #085 #379 #071 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/ */
(function () {
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CSS = `
.fx{--fx-ease:cubic-bezier(.2,.8,.2,1);--fx-spring:cubic-bezier(.34,1.45,.64,1)}
/* Lucian UX/UI Prompt #426 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#426 */
.fx-odo{display:inline-flex!important;align-items:center;font-variant-numeric:tabular-nums;vertical-align:bottom}
.fx-odo fx-t{display:inline;font:inherit;color:inherit;opacity:1}
.fx-odo fx-c{display:block;height:1.1em;line-height:1.1em;overflow:hidden}
.fx-odo fx-s{display:flex;flex-direction:column;transform:translateY(calc(var(--d,0) * -1.1em));transition:transform 1.3s cubic-bezier(.25,1.12,.4,1);transition-delay:calc(var(--k,0) * 70ms)}
.fx-odo fx-d{display:block;height:1.1em;padding:0 .5px;font:inherit;color:inherit;text-align:center}
/* thẻ navy: chỉ bật lên lần đầu, các lần tự làm mới sau thì đứng yên (không giật) */
#tab-cv.fx-seen .hx,#tab-cv.fx-seen .b4k{animation:none}
/* Lucian UX/UI Prompt #081 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#081 */
.fx-ok{position:fixed;inset:0;z-index:120;display:grid;place-items:center;pointer-events:none;opacity:0;transition:opacity .3s}
.fx-ok.on{opacity:1}
.fx-ok .bx{box-sizing:border-box;position:relative;display:flex;flex-direction:column;align-items:center;gap:12px;padding:26px 30px 20px;border-radius:30px;background:var(--a-card,#fff);box-shadow:0 0 0 1px var(--a-line,#E5E7EB),0 30px 60px -30px rgba(11,27,63,.55);transform:scale(.9);transition:transform .5s var(--fx-spring)}
.fx-ok.on .bx{transform:none}
.fx-ok .st{position:relative;width:80px;height:80px}
.fx-ok .dot{position:absolute;left:12px;top:12px;width:56px;height:56px;border-radius:50%;background:var(--a-navy,#0B1B3F);transition:background-color .4s}
.fx-ok svg.r{position:absolute;inset:0;width:80px;height:80px;transform:rotate(-90deg)}
.fx-ok svg.r circle{fill:none;stroke-width:5;stroke-linecap:round}
.fx-ok svg.r .t{stroke:var(--a-line,#E5E7EB)}
.fx-ok svg.r .p{stroke:var(--a-gold,#F5B800);stroke-dasharray:100;stroke-dashoffset:calc(100 - var(--p,0) * 100);transition:stroke .4s}
.fx-ok svg.ck{position:absolute;left:28px;top:28px;width:24px;height:24px;fill:none;stroke:#fff;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.fx-ok svg.ck path{stroke-dasharray:24;stroke-dashoffset:24;transition:stroke-dashoffset .45s var(--fx-ease) .2s}
.fx-ok.is-ok .dot{background:var(--a-green,#16A34A)}
.fx-ok.is-ok svg.r .p{stroke:var(--a-green,#16A34A)}
.fx-ok.is-ok svg.ck path{stroke-dashoffset:0}
.fx-ok b{font:800 16px/1.2 "Be Vietnam Pro",sans-serif;color:var(--a-ink,#0B1B3F);letter-spacing:-.02em}
/* Lucian UX/UI Prompt #093 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#093 */
.fx-cf{position:fixed;inset:0;z-index:121;width:100%;height:100%;pointer-events:none}
.fx-p{position:fixed;z-index:122;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;pointer-events:none}
/* Lucian UX/UI Prompt #439 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#439 */
.fx-sk i,.sk i{display:block;border-radius:7px;background:var(--a-line,#E5E7EB);background-image:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.75) 50%,transparent 70%);background-size:220% 100%;background-repeat:no-repeat;animation:fx-sh 1.25s ease-in-out infinite}
html[data-theme=dark] .fx-sk i,html[data-theme=dark] .sk i{background-image:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.07) 50%,transparent 70%)}
.sk::after{display:none!important}
.sk:not(:has(i)){background:var(--a-line,#E5E7EB);background-image:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.75) 50%,transparent 70%);background-size:220% 100%;background-repeat:no-repeat;animation:fx-sh 1.25s ease-in-out infinite;box-shadow:none}
html[data-theme=dark] .sk:not(:has(i)){background-image:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.07) 50%,transparent 70%)}
@keyframes fx-sh{from{background-position:130% 0}to{background-position:-30% 0}}
.fx-sk.hx i{background-color:rgba(255,255,255,.14);background-image:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.22) 50%,transparent 70%)}
.fx-sk .row{display:flex;align-items:center;gap:16px}
.fx-sk .col{flex:1;display:flex;flex-direction:column;gap:8px}
.fx-bloom>*{animation:fx-bl .5s var(--fx-ease) backwards;animation-delay:calc(var(--d,0) * 1s)}
@keyframes fx-bl{from{opacity:0;transform:translateY(4px)}}
/* Lucian UX/UI Prompt #085 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#085 */
.fx-ptr{--pull:0;position:fixed;left:50%;top:calc(56px + env(safe-area-inset-top));z-index:25;width:40px;height:40px;margin-left:-20px;border-radius:50%;display:grid;place-items:center;background:var(--a-card,#fff);box-shadow:0 6px 16px -6px rgba(11,27,63,.45),0 0 0 1px var(--a-line,#E5E7EB);pointer-events:none;opacity:min(1,calc(var(--pull) / 30));transform:translateY(calc(min(var(--pull),90) * 1px - 50px)) rotate(calc(var(--pull) * 3deg))}
.fx-ptr svg{width:24px;height:24px;transform:rotate(-90deg)}
.fx-ptr circle{fill:none;stroke:var(--a-navy,#0B1B3F);stroke-width:2.6;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:calc(100 - min(1,var(--pull) / 70) * 82)}
.fx-ptr path{fill:var(--a-navy,#0B1B3F);opacity:min(1,calc(var(--pull) / 70))}
.fx-ptr.is-ready{background:var(--a-navy,#0B1B3F)}
.fx-ptr.is-ready circle{stroke:var(--a-card,#fff)}
.fx-ptr.is-ready path{fill:var(--a-card,#fff)}
.fx-ptr.is-load{opacity:1;transform:translateY(20px);transition:transform .4s var(--fx-spring)}
.fx-ptr.is-load svg{animation:fx-spin .8s linear infinite}
.fx-ptr.is-load circle{stroke-dashoffset:30;stroke:var(--a-navy,#0B1B3F)}
.fx-ptr.is-load path{opacity:0}
.fx-ptr.is-load.is-ready{background:var(--a-card,#fff)}
@keyframes fx-spin{to{transform:rotate(270deg)}}
.fx-ptr-m{--pull:0;position:fixed;left:0;right:0;top:calc(104px + env(safe-area-inset-top));z-index:25;text-align:center;font:700 12px "Be Vietnam Pro",sans-serif;color:var(--a-mut,#4E586E);pointer-events:none;opacity:min(1,calc((var(--pull) - 30) / 30));transform:translateY(calc(min(var(--pull),90) * 1px - 50px))}
html.fx-pulling main{transform:translateY(calc(var(--pull,0) * 1.3px))}
html.fx-rel main,.fx-rel.fx-ptr,.fx-rel.fx-ptr-m{transition:transform .5s var(--fx-spring),opacity .3s}
/* Lucian UX/UI Prompt #379 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#379 */
.fx-fl{box-sizing:border-box;position:relative;display:flex;align-items:center;gap:12px;margin:0 0 18px;padding:12px 14px 12px 8px;border-radius:22px;overflow:hidden;background:radial-gradient(90% 120% at 15% 40%,#3B1F0E,#170B05 75%);color:#FFF4E6;box-shadow:0 18px 30px -20px rgba(240,62,62,.6);text-align:left;width:100%}
.fx-fl .fl{position:relative;flex:0 0 64px;height:76px}
.fx-fl .fl .gl{position:absolute;left:50%;top:50%;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,146,43,.35),transparent);transition:opacity .6s,transform .6s;pointer-events:none}
.fx-fl .fl .fw{position:absolute;inset:0;transform-origin:50% 96%;transition:transform .6s cubic-bezier(.3,1.5,.5,1)}
.fx-fl .fl svg{width:100%;height:100%;overflow:visible}
.fx-fl .fo{filter:drop-shadow(0 0 10px rgba(255,110,40,.55))}
.fx-fl .sp circle{fill:#FFD08A}
.fx-fl0{display:flex;align-items:center;gap:8px;margin:-8px 0 14px;padding:10px 14px;border-radius:16px;background:var(--a-card);box-shadow:var(--a-sh);font-size:13px;font-weight:600;color:var(--a-ink2)}.fx-fl0 svg{flex:none;width:18px;height:18px;fill:#F97316}
.fx-fl .in{flex:1;min-width:0}
.fx-fl .ct{display:flex;align-items:baseline;gap:6px}
.fx-fl .nw{display:inline-block;height:36px;overflow:hidden}
.fx-fl .ns{display:block;transition:transform .5s cubic-bezier(.3,1.5,.5,1)}
.fx-fl .ns i{display:block;height:36px;font:900 32px/36px "Big Shoulders","Be Vietnam Pro",sans-serif;font-style:normal;font-variant-numeric:tabular-nums;color:#FFA94D}
.fx-fl .ct b{font-size:13.5px;font-weight:800;color:#FFD8A8}
.fx-fl .wk{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:6px;text-align:center}
.fx-fl .dy{font-size:12px;font-weight:800;color:#C9A68A}
.fx-fl .dt{width:22px;height:22px;margin:3px auto 0;border-radius:50%;border:2px dashed rgba(255,216,168,.35);display:grid;place-items:center}
.fx-fl .dt.is-on{border:0;background:linear-gradient(135deg,#FF922B,#F03E3E);animation:fx-pop .45s cubic-bezier(.3,1.8,.5,1)}
.fx-fl .dt.is-on::after{content:"";width:7px;height:4px;border-left:2.2px solid #fff;border-bottom:2.2px solid #fff;transform:rotate(-45deg) translate(1px,-1px)}
.fx-fl .dt.is-today{box-shadow:0 0 0 2px #FFD8A8}
@keyframes fx-pop{from{transform:scale(.3)}}
.fx-fl .bd{position:absolute;right:12px;top:10px;padding:4px 9px;border-radius:999px;background:#FFD43B;color:#3B1F0E;font-size:10.5px;font-weight:900;opacity:0;transform:scale(.5) rotate(-10deg);transition:opacity .25s,transform .45s cubic-bezier(.3,1.8,.5,1)}
.fx-fl.is-week .bd{opacity:1;transform:rotate(6deg)}
/* Lucian UX/UI Prompt #071 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#071 */
.fx-sw{display:grid;grid-template-rows:1fr;margin-bottom:10px;transition:grid-template-rows .4s var(--fx-ease),opacity .3s,margin .4s var(--fx-ease)}
.fx-sw.gone{grid-template-rows:0fr;opacity:0;margin-bottom:0}
.fx-sw>.w{position:relative;min-height:0;overflow:hidden;border-radius:20px}
.fx-sw .bg{position:absolute;inset:6px 4px;border-radius:16px;background:var(--a-green,#16A34A);display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-right:22px;color:#fff;font:800 13px "Be Vietnam Pro",sans-serif}
.fx-sw .bg svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transform:scale(var(--k,.6));transition:transform .2s}
.fx-sw .w>.nt{position:relative;margin-bottom:0!important;opacity:1;animation:none;transform:translateX(var(--x,0px));transition:transform .45s var(--fx-spring),background-color .2s;touch-action:pan-y}
.fx-sw .w>.nt.drag{transition:none}
.fx-snack{box-sizing:border-box;position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 84px);z-index:40;max-width:496px;margin:0 auto;display:flex;align-items:center;gap:10px;height:58px;padding:0 8px 0 16px;border-radius:18px;background:var(--a-ink,#0B1B3F);color:var(--a-bg,#F5F6F8);box-shadow:0 18px 30px -16px rgba(11,27,63,.6);transform:translateY(160%);transition:transform .5s var(--fx-spring)}
.fx-snack.on{transform:none}
.fx-snack p{flex:1;margin:0;font:700 13.5px "Be Vietnam Pro",sans-serif}
.fx-snack p b{display:inline-block;min-width:1ch;font-variant-numeric:tabular-nums}
.fx-snack button{height:40px;padding:0 10px 0 6px;border:0;border-radius:12px;display:inline-flex;align-items:center;gap:8px;background:none;color:var(--a-gold,#F5B800);font:800 14px "Be Vietnam Pro",sans-serif}
.fx-snack button svg{width:22px;height:22px;transform:rotate(-90deg)}
.fx-snack button circle{fill:none;stroke-width:2.6}
.fx-snack button .t{stroke:rgba(255,255,255,.2)}
.fx-snack button .p{stroke:currentColor;stroke-dasharray:100;stroke-dashoffset:calc(100 - var(--left,1) * 100);stroke-linecap:round}
/* Giảm chuyển động (iPhone: Cài đặt › Trợ năng › Chuyển động) cho mọi trang của app */
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important;scroll-behavior:auto!important}}
`;
  function css() {
    if (document.getElementById('fxcss')) return;
    const s = document.createElement('style'); s.id = 'fxcss'; s.setAttribute('data-keep', ''); s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
    document.documentElement.classList.add('fx');
  }
  css();

  /* ---------- #426 số nhảy kiểu đồng hồ đếm ---------- */
  const SEEN = {};
  const DIG = '01234567890123456789'.split('').map(d => '<fx-d>' + d + '</fx-d>').join('');
  function odoOne(el) {
    const key = el.getAttribute('data-odo') || '', v = el.textContent.trim();
    if (!/\d/.test(v)) return;
    const prev = SEEN[key]; SEEN[key] = v;
    const roll = prev !== v && !RM();
    el.setAttribute('aria-label', v);
    el.classList.add('fx-odo');
    let k = 0; const cols = [];
    el.innerHTML = '';
    v.split('').forEach(ch => {
      if (/\d/.test(ch)) {
        const c = document.createElement('fx-c'); c.setAttribute('aria-hidden', 'true');
        c.innerHTML = '<fx-s>' + DIG + '</fx-s>';
        const s = c.firstChild; s.style.setProperty('--k', k++); s.dataset.d = ch;
        s.style.transition = 'none'; s.style.setProperty('--d', roll ? 0 : +ch + 10);
        el.appendChild(c); cols.push(s);
      } else { const i = document.createElement('fx-t'); i.textContent = ch; i.setAttribute('aria-hidden', 'true'); el.appendChild(i); }
    });
    if (!roll) return;
    void el.offsetWidth;
    requestAnimationFrame(() => cols.forEach(s => { s.style.transition = ''; s.style.setProperty('--d', +s.dataset.d + 10); }));
  }
  function odo(root) { (root || document).querySelectorAll('[data-odo]').forEach(odoOne); }

  /* ---------- #081 vòng tiến độ + dấu tích ---------- */
  function ok(label) {
    css();
    const old = document.querySelector('.fx-ok'); if (old) old.remove();
    const w = document.createElement('div'); w.className = 'fx-ok'; w.setAttribute('role', 'status');
    w.innerHTML = '<div class="bx"><div class="st"><span class="dot"></span><svg class="r" viewBox="0 0 80 80" aria-hidden="true"><circle class="t" cx="40" cy="40" r="36"/><circle class="p" cx="40" cy="40" r="36" pathLength="100"/></svg>' +
      '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><b></b></div>';
    w.querySelector('b').textContent = label || 'Đã hoàn tất';
    document.body.appendChild(w);
    const ring = w.querySelector('.r');
    requestAnimationFrame(() => w.classList.add('on'));
    const t0 = performance.now(), DUR = 600, delay = RM() ? 0 : 150;
    return new Promise(res => {
      (function step(now) {
        if (!w.isConnected) return res();
        const k = Math.max(0, Math.min(1, (now - t0 - delay) / DUR)), e = 1 - Math.pow(1 - k, 2.2);
        ring.style.setProperty('--p', e.toFixed(4));
        if (k < 1) return requestAnimationFrame(step);
        w.classList.add('is-ok');
        if (!RM()) pop(w.querySelector('.st'));
        setTimeout(() => { w.classList.remove('on'); setTimeout(() => { w.remove(); }, 320); res(); }, 900);
      })(t0);
    });
  }

  /* ---------- #093 chấm bung + pháo giấy ---------- */
  const COLORS = ['#F5C330', '#22C3A6', '#10B981', '#FFB547', '#2563EB', '#0B1B3F', '#FF6B8B'];
  function pop(el) {
    if (RM() || !el) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('span'), a = i / 8 * Math.PI * 2 + 0.3, d = 20 + Math.random() * 8 + r.width / 2;
      p.className = 'fx-p'; p.style.left = cx + 'px'; p.style.top = cy + 'px'; p.style.background = COLORS[i % COLORS.length];
      document.body.appendChild(p);
      p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(0)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
    }
  }
  let cfRaf = 0;
  /** big: nhiều giấy hơn (xong hết việc). x, y: điểm bắn (mặc định giữa màn hình, 1/3 trên) */
  function confetti(big, x, y) {
    if (RM()) return;
    css();
    let cv = document.querySelector('.fx-cf');
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'fx-cf'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); }
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext('2d'), ps = [], N = big ? 160 : 90, ox = x == null ? W / 2 : x, oy = y == null ? H * 0.38 : y;
    for (let i = 0; i < N; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = 380 + Math.random() * 420;
      ps.push({ x: ox + (Math.random() - 0.5) * 40, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, w: 5 + Math.random() * 5, h: 8 + Math.random() * 6, col: COLORS[i % COLORS.length], t: 0, life: 1.6 + Math.random() * 0.9 });
    }
    let last = performance.now();
    cancelAnimationFrame(cfRaf);
    (function f(now) {
      const dt = Math.min(0.033, (now - last) / 1000); let alive = 0; last = now;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.t += dt;
        if (p.t > p.life || p.y > H + 20) return;
        alive++;
        p.vy += 900 * dt; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        c.save(); c.translate(p.x, p.y); c.rotate(p.r);
        c.globalAlpha = Math.min(1, (p.life - p.t) / 0.4);
        c.scale(1, Math.cos(p.t * 9 + p.w));
        c.fillStyle = p.col; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        c.restore();
      });
      if (alive) cfRaf = requestAnimationFrame(f); else cv.remove();
    })(last);
  }

  /* ---------- #439 khung xương: HTML thẻ tiến độ navy lúc đang tải ---------- */
  function skHero() {
    return '<div class="hx fx-sk" aria-busy="true" aria-label="Đang tải"><div class="row"><i style="width:84px;height:84px;border-radius:50%"></i><div class="col"><i style="width:40%;height:11px"></i><i style="width:85%;height:20px"></i><i style="width:60%;height:14px"></i></div></div></div>' +
      '<div class="fx-sk" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:4px 0 18px"><i style="height:96px;border-radius:20px"></i><i style="height:96px;border-radius:20px"></i><i style="height:96px;border-radius:20px"></i></div>';
  }
  /** Lần đầu có dữ liệu sau khung xương: các khối hiện dần từ trên xuống */
  function bloom(el) {
    if (RM()) return;
    [].slice.call(el.children, 0, 8).forEach((c, i) => c.style.setProperty('--d', (i * 0.06).toFixed(2)));
    el.classList.add('fx-bloom');
    setTimeout(() => el.classList.remove('fx-bloom'), 1200);
  }

  /* ---------- #085 kéo xuống để làm mới (cả trang) ---------- */
  /** can(): được kéo không · run(): Promise làm mới */
  function ptr(can, run) {
    css();
    const ind = document.createElement('span'); ind.className = 'fx-ptr'; ind.setAttribute('aria-hidden', 'true');
    ind.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" pathLength="100"/><path d="M12 1.6l3.4 2.6L12 6.8z"/></svg>';
    const msg = document.createElement('span'); msg.className = 'fx-ptr-m'; msg.setAttribute('aria-hidden', 'true'); msg.textContent = 'Kéo xuống để làm mới';
    document.body.appendChild(ind); document.body.appendChild(msg);
    const H = document.documentElement;
    let sy = null, pull = 0, busy = false, sx = 0, horiz = false;
    const set = p => {
      [ind, msg, H].forEach(e => e.style.setProperty('--pull', p.toFixed(1)));
      ind.classList.toggle('is-ready', p >= 70);
      if (!busy) msg.textContent = p >= 70 ? 'Thả tay để làm mới' : 'Kéo xuống để làm mới';
    };
    const rel = on => { [ind, msg].forEach(e => e.classList.toggle('fx-rel', on)); H.classList.toggle('fx-rel', on); };
    addEventListener('touchstart', e => {
      if (busy || scrollY > 0 || !can()) { sy = null; return; }
      sy = e.touches[0].clientY; sx = e.touches[0].clientX; pull = 0; horiz = false; rel(false);
    }, { passive: true });
    addEventListener('touchmove', e => {
      if (sy == null) return;
      const dy = e.touches[0].clientY - sy, dx = e.touches[0].clientX - sx;
      if (!pull && Math.abs(dx) > Math.abs(dy)) { horiz = true; }
      if (horiz || scrollY > 0) { if (pull) { rel(true); set(0); H.classList.remove('fx-pulling'); } sy = null; pull = 0; return; }
      const d = Math.max(0, dy);
      pull = 120 * (1 - Math.exp(-d / 140));
      H.classList.toggle('fx-pulling', pull > 0);
      set(pull);
    }, { passive: true });
    const end = async () => {
      if (sy == null) return; sy = null;
      rel(true);
      if (pull < 70) { set(0); setTimeout(() => H.classList.remove('fx-pulling'), 500); return; }
      busy = true; ind.classList.add('is-load'); set(70); msg.textContent = 'Đang tải dữ liệu mới';
      try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
      const t0 = Date.now();
      try { await run(); } catch (e) {}
      setTimeout(() => {
        ind.classList.remove('is-load'); set(0); busy = false;
        setTimeout(() => H.classList.remove('fx-pulling'), 500);
      }, Math.max(0, (RM() ? 300 : 700) - (Date.now() - t0)));
    };
    addEventListener('touchend', end);
    addEventListener('touchcancel', end);
    set(0);
  }

  /* ---------- #379 ngọn lửa chuỗi ngày ---------- */
  const FL = { raf: 0, el: null, flare: 0, done: 0 };
  /** streak: số ngày liên tiếp · week: mảng 7 (T2→CN) true/false · today: chỉ số hôm nay (0–6) */
  function flameHtml(streak, week, today) {
    if (!streak) return '<div class="fx-fl0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6.5 6 12a6 6 0 0 1-12 0c0-2.5 1.2-4 2.500-5.500.3 1.800 1 2.700 2 3C10.500 8 10.500 5 12 2z"/></svg><span>Xong đủ việc hôm nay để bắt đầu chuỗi ngày</span></div>';
    const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    let ns = ''; for (let i = 0; i < 100; i++) ns += '<i>' + i + '</i>';
    return '<div class="fx-fl" role="img" aria-label="Chuỗi ' + streak + ' ngày xong đủ việc" data-st="' + streak + '" data-w="' + week.map(Number).join('') + '" data-td="' + today + '">' +
      '<div class="fl" aria-hidden="true"><div class="gl"></div><div class="fw"><svg viewBox="0 0 120 144"><defs></defs><g class="sp"></g><path class="fo"/><path class="fm"/><path class="fc"/></svg></div></div>' +
      '<div class="in"><div class="ct"><span class="nw"><span class="ns">' + ns + '</span></span><b>ngày liền xong đủ việc</b></div>' +
      '<div class="wk">' + DAYS.map((d, i) => '<div><div class="dy">' + d + '</div><div class="dt' + (week[i] ? ' is-on' : '') + (i === today && !week[i] ? ' is-today' : '') + '"></div></div>').join('') + '</div></div>' +
      '<div class="bd">Đủ tuần!</div></div>';
  }
  function flameMount(root) {
    const el = (root || document).querySelector('.fx-fl'); if (!el) { FL.el = null; return; }
    const st = +el.dataset.st, done = (el.dataset.w.match(/1/g) || []).length;
    const ns = el.querySelector('.ns'), fw = el.querySelector('.fw'), gl = el.querySelector('.gl'), svg = el.querySelector('svg');
    const key = st + '|' + el.dataset.w, grew = FL.key && FL.key !== key && st > FL.st;
    if (grew && !RM()) {   // số ngày tăng: nhảy từ số cũ lên số mới
      ns.style.transition = 'none'; ns.style.transform = 'translateY(' + (-FL.st * 36) + 'px)'; void ns.offsetWidth; ns.style.transition = '';
      FL.flare = 1;
    }
    FL.key = key; FL.st = st;
    ns.style.transform = 'translateY(' + (-Math.min(99, st) * 36) + 'px)';
    const s = 0.8 + done * 0.05; fw.style.transform = 'scale(' + s.toFixed(2) + ')'; gl.style.opacity = (0.4 + done * 0.09).toFixed(2); gl.style.transform = 'scale(' + (0.8 + done * 0.06).toFixed(2) + ')';
    el.classList.toggle('is-week', done >= 7);
    const uid = 'fxf' + Math.random().toString(36).slice(2, 7);
    svg.querySelector('defs').innerHTML = '<linearGradient id="' + uid + 'o" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF7A1A"/><stop offset=".55" stop-color="#F5462A"/><stop offset="1" stop-color="#D9262B"/></linearGradient><linearGradient id="' + uid + 'm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFC24A"/><stop offset="1" stop-color="#FF8A1F"/></linearGradient><linearGradient id="' + uid + 'c" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFFBEA"/><stop offset="1" stop-color="#FFE27A"/></linearGradient>';
    const LY = [
      { el: svg.querySelector('.fo'), g: 'o', w: 40, h: 126, ph: 0, sw: 1 },
      { el: svg.querySelector('.fm'), g: 'm', w: 28, h: 88, ph: 1.7, sw: 0.8 },
      { el: svg.querySelector('.fc'), g: 'c', w: 15, h: 48, ph: 3.1, sw: 0.55 }
    ];
    LY.forEach(L => L.el.setAttribute('fill', 'url(#' + uid + L.g + ')'));
    const PRO = [[0.05, 0.6], [0.19, 0.96], [0.37, 1], [0.55, 0.8], [0.71, 0.52], [0.85, 0.26]], CX = 60, BASE = 138;
    function outline(L, t) {
      const fl = FL.flare, w = L.w * (1 + fl * 0.08), h = L.h * (1 + fl * 0.2), sw = f => (Math.sin(t * 1.7 + L.ph) * 0.6 + Math.sin(t * 2.9 + L.ph * 2) * 0.4) * h * 0.13 * L.sw * Math.pow(f, 1.5);
      const R = [], Lf = [];
      PRO.forEach(q => {
        const f = q[0], y = BASE - f * h, x = q[1] * w, s0 = sw(f);
        R.push([CX + x + s0 + Math.sin(t * 6.1 + f * 7 + L.ph) * w * 0.07 * f, y]);
        Lf.unshift([CX - x + s0 - Math.sin(t * 5.3 + f * 6 + L.ph + 2) * w * 0.07 * f, y]);
      });
      const tip = [CX + sw(1) + Math.sin(t * 4.3 + L.ph) * w * 0.12, BASE - h * (1 + Math.sin(t * 5.2 + L.ph) * 0.035)];
      const P = [[CX, BASE]].concat(R, [tip, tip], Lf), n = P.length; let d = 'M' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
      for (let i = 0; i < n; i++) {
        const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], e = P[(i + 2) % n];
        d += ' C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
      }
      L.el.setAttribute('d', d + 'Z');
    }
    const spg = svg.querySelector('.sp'), SP = [];
    for (let k = 0; k < 7; k++) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); spg.appendChild(c); SP.push({ el: c, t0: -1 }); }
    function sparks(now) {
      SP.forEach((p, k) => {
        const on = k < 2 + Math.round(done * 0.7 + FL.flare * 3);
        if (p.t0 < 0 || now - p.t0 > p.life) { if (!on) { p.el.setAttribute('r', 0); p.t0 = -1; return; } p.t0 = now + Math.random() * 600; p.life = 900 + Math.random() * 700; p.x = CX + (Math.random() - 0.5) * 30; p.dx = (Math.random() - 0.5) * 30; p.r = 1 + Math.random() * 1.6; }
        const q = (now - p.t0) / p.life; if (q < 0) { p.el.setAttribute('r', 0); return; }
        p.el.setAttribute('cx', (p.x + p.dx * q + Math.sin(q * 9 + k) * 3).toFixed(1)); p.el.setAttribute('cy', (BASE - 70 - q * 80).toFixed(1));
        p.el.setAttribute('r', (p.r * (1 - q)).toFixed(2)); p.el.setAttribute('opacity', (1 - q).toFixed(2));
      });
    }
    cancelAnimationFrame(FL.raf); FL.el = el;
    if (RM()) { FL.flare = 0; LY.forEach(L => outline(L, 0)); return; }
    let vis = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(el);
    (function frame(now) {
      if (!el.isConnected || FL.el !== el) return;
      if (vis && !document.hidden) { const t = now / 1000; FL.flare = Math.max(0, FL.flare - 0.02); LY.forEach(L => outline(L, t)); sparks(now); }
      FL.raf = requestAnimationFrame(frame);
    })(performance.now());
  }

  /* ---------- #071 vuốt trái + Hoàn tác ---------- */
  const SN = { el: null, raf: 0, left: 0, last: 0, batch: [], paused: false, DUR: 5000 };
  function snack() {
    if (SN.el) return SN.el;
    const s = document.createElement('div'); s.className = 'fx-snack'; s.setAttribute('role', 'status'); s.setAttribute('aria-live', 'polite');
    s.innerHTML = '<p></p><button type="button" tabindex="-1"><svg viewBox="0 0 22 22" aria-hidden="true"><circle class="t" cx="11" cy="11" r="8.5"/><circle class="p" cx="11" cy="11" r="8.5" pathLength="100"/></svg>Hoàn tác</button>';
    document.body.appendChild(s);
    const b = s.querySelector('button');
    b.addEventListener('click', () => { const bt = SN.batch.slice(); hideSnack(); bt.reverse().forEach(f => { try { f(); } catch (e) {} }); });
    s.addEventListener('pointerenter', () => { SN.paused = true; }); s.addEventListener('pointerleave', () => { SN.paused = false; });
    s.addEventListener('focusin', () => { SN.paused = true; }); s.addEventListener('focusout', () => { SN.paused = false; });
    return (SN.el = s);
  }
  function hideSnack() { if (SN.el) { SN.el.classList.remove('on'); SN.el.querySelector('button').tabIndex = -1; } SN.batch = []; cancelAnimationFrame(SN.raf); }
  function tick(now) {
    if (!SN.paused) SN.left -= now - SN.last;
    SN.last = now;
    SN.el.querySelector('button').style.setProperty('--left', Math.max(0, SN.left / SN.DUR).toFixed(3));
    if (SN.left <= 0) return hideSnack();
    SN.raf = requestAnimationFrame(tick);
  }
  /** Hiện thanh "Hoàn tác": msg(n) = chữ theo số mục; undo = hàm khôi phục mục vừa làm */
  function undoBar(msg, undo) {
    css();
    const s = snack(), p = s.querySelector('p');
    SN.batch.push(undo);
    const n = SN.batch.length;
    p.innerHTML = n > 1 ? '<b>' + n + '</b> ' + msg(n) : msg(1);
    if (!RM() && n > 1) p.querySelector('b').animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 350, easing: 'cubic-bezier(.34,1.5,.64,1)' });
    s.classList.add('on'); s.querySelector('button').tabIndex = 0;
    SN.left = SN.DUR; SN.last = performance.now();
    cancelAnimationFrame(SN.raf); SN.raf = requestAnimationFrame(tick);
  }
  const CHECK = '<svg viewBox="0 0 22 22"><path d="M5 11.5l4 4L17 7.5"/></svg>';
  /** Bọc row (.nt) để vuốt trái. onSwipe(row) chạy khi vuốt đủ xa; trả false để bật lại. */
  function swipe(row, label, onSwipe) {
    if (row.closest('.fx-sw')) return;
    const li = document.createElement('div'); li.className = 'fx-sw';
    li.innerHTML = '<div class="w"><span class="bg" aria-hidden="true">' + label + CHECK + '</span></div>';
    row.parentNode.insertBefore(li, row); li.firstChild.appendChild(row);
    const bg = li.querySelector('.bg');
    let sx = 0, sy = 0, dx = 0, down = false, lock = 0;
    const reset = () => { row.style.setProperty('--x', '0px'); bg.style.setProperty('--k', 0.6); };
    row.addEventListener('touchstart', e => { if (e.target.closest('button,a,img')) return; down = true; lock = 0; sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; }, { passive: true });
    row.addEventListener('touchmove', e => {
      if (!down) return;
      const mx = e.touches[0].clientX - sx, my = e.touches[0].clientY - sy;
      if (!lock) { if (Math.abs(mx) < 8 && Math.abs(my) < 8) return; lock = Math.abs(mx) > Math.abs(my) ? 1 : 2; if (lock === 1) row.classList.add('drag'); }
      if (lock !== 1) return;
      dx = Math.min(0, mx);
      row.style.setProperty('--x', (dx < -100 ? -100 + (dx + 100) * 0.6 : dx) + 'px');
      bg.style.setProperty('--k', Math.min(1.25, 0.6 + -dx / 160).toFixed(2));
    }, { passive: true });
    const end = () => {
      if (!down) return; down = false; row.classList.remove('drag');
      if (lock !== 1) return;
      row.dataset.swiped = '1'; setTimeout(() => { delete row.dataset.swiped; }, 350);   // chặn lần bấm "mở tin" ngay sau khi vuốt
      if (dx < -100) {
        row.style.setProperty('--x', '-110%');
        setTimeout(() => { li.classList.add('gone'); }, RM() ? 0 : 160);
        Promise.resolve(onSwipe(row)).then(r => { if (r === false) restore(); }).catch(restore);
      } else reset();
    };
    const restore = () => { li.classList.remove('gone'); setTimeout(reset, RM() ? 0 : 260); };
    row.addEventListener('touchend', end); row.addEventListener('touchcancel', end);
    return { restore, li };
  }

  window.UXFX = { odo, ok, pop, confetti, skHero, bloom, ptr, flameHtml, flameMount, undoBar, swipe, RM };
})();
