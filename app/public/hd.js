/* Hướng dẫn sử dụng (4.55.0): nút ? đầu trang. Chỉ từng bước ngay trên màn hình thật: khoanh ô + chú thích. window.HD5: open() danh sách · tour(khoá).
   Bài viết ở hd-bai.js, dữ liệu ví dụ ở hd-mau.json (chụp từ máy thử, xem app/tools/hd). 2 file này + file này chỉ tải khi bấm nút ?.
   Lúc xem ("chế độ mẫu"): đồng hồ đứng ở 24/12/2026, mọi lệnh gọi máy chủ trả dữ liệu ví dụ, bộ nhớ máy chỉ ghi vào RAM → không có gì lưu thật. Ra khỏi chế độ mẫu = tải lại trang. Lớp CSS hd5-. */
(function () {
  'use strict';
  if (window.HD5) return;
  const V = (document.currentScript && (/v=([\w.]+)/.exec(document.currentScript.src) || [])[1]) || '1', A = () => window.APP3, $ = i => document.getElementById(i);
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms)), khung2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), kd = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const get0 = Storage.prototype.getItem, set0 = Storage.prototype.setItem, del0 = Storage.prototype.removeItem, D0 = window.Date, F0 = window.fetch;
  const that = k => { try { return get0.call(localStorage, k); } catch (e) { return null; } }, luu = (k, v) => { try { set0.call(localStorage, k, v); } catch (e) {} };
  const CSS = `
.hd5{position:fixed;inset:0;z-index:9600;overflow:hidden;touch-action:none;overscroll-behavior:contain;color:#0B1B3F;font-family:"Be Vietnam Pro",system-ui,sans-serif;-webkit-user-select:none;user-select:none}
.hd5-o{position:absolute;border-radius:18px;box-shadow:0 0 0 3px #F5C330,0 0 0 7px rgba(245,195,48,.35),0 0 0 200vmax rgba(8,16,38,.68);transition:left .34s cubic-bezier(.2,.8,.2,1),top .34s cubic-bezier(.2,.8,.2,1),width .34s cubic-bezier(.2,.8,.2,1),height .34s cubic-bezier(.2,.8,.2,1)}
.hd5-o:after{content:"";position:absolute;inset:-3px;border-radius:20px;border:3px solid #F5C330;animation:hd5p 1.8s ease-out infinite}
@keyframes hd5p{0%{transform:none;opacity:.9}70%,100%{transform:scale(1.05,1.12);opacity:0}}
.hd5-o i{position:absolute;left:-13px;top:-15px;z-index:1;min-width:32px;height:32px;padding:0 4px;border-radius:16px;background:#F5C330;color:#0B1B3F;font:800 17px/32px "Be Vietnam Pro",sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 3px #0B1B3F}
.hd5-o.k{border-radius:0;box-shadow:0 0 0 200vmax rgba(8,16,38,.68)}.hd5-o.k:after,.hd5-o.k i{display:none}
.hd5-b{position:absolute;width:min(420px,calc(100vw - 28px));background:#fff;border-radius:20px;padding:15px 16px 12px;box-shadow:0 18px 44px -12px rgba(0,0,0,.55);transition:top .34s cubic-bezier(.2,.8,.2,1),left .34s cubic-bezier(.2,.8,.2,1),opacity .18s}
.hd5-b:before{content:"";position:absolute;left:var(--mx,50%);width:18px;height:18px;margin-left:-9px;background:inherit;transform:rotate(45deg);border-radius:4px}.hd5-b.d:before{top:-7px}.hd5-b.t:before{bottom:-7px}.hd5-b.n:before{display:none}
.hd5-b b{display:block;font-size:17px;font-weight:800;line-height:1.3}.hd5-b p{margin:5px 0 12px;font-size:15px;line-height:1.5;font-weight:500;color:#334155}
.hd5-f{display:flex;align-items:center;gap:8px}.hd5-f span{flex:1;height:5px;border-radius:3px;background:#E5E7EB;overflow:hidden;margin-right:8px}.hd5-f span u{display:block;height:100%;border-radius:3px;background:#0B1B3F;transition:width .3s}
.hd5 button{border:0;cursor:pointer}.hd5-f button,.hd5-e button{min-height:44px;padding:0 16px;border-radius:14px;font:800 15px "Be Vietnam Pro",sans-serif;color:#0B1B3F;background:#EEF1F6}.hd5-f button.c,.hd5-e button.c{background:#0B1B3F;color:#fff;min-width:88px}
.hd5 button:focus-visible{outline:3px solid #F5C330;outline-offset:2px}
.hd5-x{position:absolute;right:12px;top:calc(10px + env(safe-area-inset-top));z-index:2;min-height:44px;padding:0 16px;border-radius:22px;background:#fff;color:#0B1B3F;font:800 14px "Be Vietnam Pro",sans-serif;box-shadow:0 8px 22px -8px rgba(0,0,0,.6)}
.hd5-lo .hd5-x,.hd5-lo .hd5-v{top:auto;bottom:calc(16px + env(safe-area-inset-bottom))}.hd5-v{position:absolute;left:12px;top:calc(16px + env(safe-area-inset-top));z-index:2;padding:7px 12px;border-radius:16px;background:rgba(8,16,38,.88);color:#F5C330;font-size:12.5px;font-weight:700}
.hd5-w{position:absolute;inset:0;z-index:1;display:grid;place-items:center;background:#0B1B3F;color:#fff;font-size:16px;font-weight:700;transition:opacity .25s}.hd5-w[hidden]{display:none}.hd5-w div{display:grid;justify-items:center;gap:14px}.hd5-w div:before{content:"";width:34px;height:34px;border-radius:50%;border:4px solid rgba(255,255,255,.25);border-top-color:#F5C330;animation:hd5q .8s linear infinite}@keyframes hd5q{to{transform:rotate(1turn)}}
.hd5-e{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,calc(100vw - 32px));background:#fff;border-radius:22px;padding:22px 18px 18px;text-align:center;z-index:3;box-shadow:0 18px 44px -12px rgba(0,0,0,.55)}.hd5-e svg{width:52px;height:52px;fill:none;stroke:#16A34A;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.hd5-e b{display:block;margin:8px 0 4px;font-size:19px;font-weight:800}.hd5-e p{margin:0 0 16px;font-size:15px;line-height:1.5;color:#334155;font-weight:500}.hd5-e div{display:grid;gap:8px}
html[data-theme=dark] .hd5-b,html[data-theme=dark] .hd5-e{background:#1C1F27;color:#F5F6FA;box-shadow:0 0 0 1px #343946,0 18px 44px -12px #000}html[data-theme=dark] .hd5-b p,html[data-theme=dark] .hd5-e p{color:#C9CED8}html[data-theme=dark] .hd5-f span{background:#343946}html[data-theme=dark] .hd5-f span u{background:#F5C330}html[data-theme=dark] .hd5-f button,html[data-theme=dark] .hd5-e button{background:#2B2F3A;color:#F5F6FA}html[data-theme=dark] .hd5-f button.c,html[data-theme=dark] .hd5-e button.c{background:#F5C330;color:#111}
.hd5-q{width:100%;box-sizing:border-box;min-height:48px;border-radius:14px;border:1px solid var(--a-line);background:var(--a-card);color:var(--a-ink);padding:0 14px;font:600 16px "Be Vietnam Pro",sans-serif;margin:0 0 12px}
.hd5-l{display:block;width:100%;background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);overflow:hidden;margin:0 0 14px}.hd5-r{display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:9px 12px;text-align:left;color:var(--a-ink);background:none;border-top:1px solid var(--a-line)}.hd5-r:first-child{border-top:0}.hd5-r:active{background:var(--a-line)}
.hd5-r .w{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--tc);background:var(--tc-bg)}html[data-theme=dark] .hd5-r .w{background:color-mix(in srgb,var(--tc) 20%,#15171C)}.hd5-r .w svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.hd5-t{flex:1;min-width:0}.hd5-t b{display:block;font-size:15.5px;font-weight:700;line-height:1.3}.hd5-t small{display:block;font-size:13px;line-height:1.4;color:var(--a-ink2);margin-top:1px}.hd5-r em{flex:none;font-style:normal;font-size:12.5px;font-weight:700;color:var(--a-ink2);white-space:nowrap}.hd5-r em.x{color:#16A34A}
.hd5-g{margin:4px 4px 8px;font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--a-ink2)}.hd5-n{margin:0 4px 14px;font-size:14px;line-height:1.5;color:var(--a-ink2)}
@media (prefers-reduced-motion:reduce){.hd5-o,.hd5-b,.hd5-w{transition:none}.hd5-o:after{animation:none;opacity:0}.hd5-w div:before{animation-duration:2.4s}}`;
  const css = () => { if ($('hd5css')) return; const s = document.createElement('style'); s.id = 'hd5css'; s.setAttribute('data-keep', ''); s.textContent = CSS; document.head.appendChild(s); };

  /* ---------- tải bài + dữ liệu ví dụ ---------- */
  let MAU = null, taiP = null;
  const bai = () => window.HD5BAI ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/hd-bai.js?v=' + V; s.onload = () => ok(); s.onerror = () => { s.remove(); no(new Error('Mạng yếu, chưa tải được hướng dẫn. Thử lại nhé.')); }; document.head.appendChild(s); });
  const tai = () => taiP = taiP || Promise.all([bai(), MAU || F0.call(window, '/hd-mau.json?v=' + V).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { MAU = j; })]).catch(e => { taiP = null; throw new Error('Mạng yếu, chưa tải được hướng dẫn. Thử lại nhé.'); });

  /* ---------- vai trò ---------- */
  const VAI = { ql: 'Quản lý', nv: 'Nhân viên', pg: 'PG', ld: 'Leader' };
  const cuaToi = () => { const m = window.ME || {}; return (m.level || 0) >= 2 ? 'ql' : m.pg ? 'pg' : 'nv'; };
  const laLd = () => { const m = window.ME || {}; return m.level === 1; };

  /* ---------- chế độ mẫu ---------- */
  const M = { on: false, vai: '', gio: '', lech: 0, ram: new Map(), thieu: {}, ghi: null };
  const GIU = /^(tok|theme58|appv|dev58)$/, NGAY = '2026-12-24';
  class DX extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + M.lech); } static now() { return D0.now() + M.lech; } }
  function kho(win) {   // bộ nhớ máy: ghi vào RAM, chỉ đọc lại vài khoá thật (đăng nhập, sáng tối)
    const P = win.Storage.prototype, L = win.localStorage, g = P.getItem, s = P.setItem, d = P.removeItem;
    P.getItem = function (k) { if (this !== L) return g.call(this, k); k = String(k); return M.ram.has(k) ? M.ram.get(k) : GIU.test(k) ? g.call(L, k) : null; };
    P.setItem = function (k, v) { if (this !== L) return s.call(this, k, v); M.ram.set(String(k), String(v)); };
    P.removeItem = function (k) { if (this !== L) return d.call(this, k); M.ram.set(String(k), null); };
  }
  const tra = (j, st) => new Response(JSON.stringify(j), { status: st || 200, headers: { 'content-type': 'application/json' } });
  const doc = (m, p) => m === 'GET' || /^\/api\/(rpc|tr|pgs)$/.test(p);
  function khoa(m, u, b) { if (m === 'GET') return u; let j = {}; try { j = JSON.parse(b || '{}'); } catch (e) {} return u.split('?')[0] + '#' + (j.fn || '') + JSON.stringify(j.args || []); }
  function tim(k) {
    const S = [M.vai + (M.gio ? '@' + M.gio : ''), M.vai].concat(M.vai === 'ld' ? ['nv'] : []), g = k.indexOf('#') > 0 ? k.replace(/\[.*$/, '') + '[' : k.split('?')[0];
    for (const s of S) if (MAU && MAU[s] && k in MAU[s]) return MAU[s][k];
    for (const s of S) { const o = MAU && MAU[s], x = o && Object.keys(o).find(y => y === g || y.indexOf(g + (k[0] === '/' && k.indexOf('#') < 0 ? '?' : '')) === 0); if (x) return o[x]; }
  }
  function goi(win) {
    const f = win.fetch;
    return function (u, o) {
      const url = String((u && u.url) || u).replace(location.origin, ''), m = ((o && o.method) || 'GET').toUpperCase(), p = url.split('?')[0];
      if (p.indexOf('/api/') !== 0 || p === '/api/trmap') return f.apply(win, arguments);
      const T = ON && ON.T, tt = T && T.tra && T.tra[m + ' ' + p], k = khoa(m, url, o && o.body);
      if (tt !== undefined) { let b = {}; try { b = JSON.parse((o && o.body) || '{}'); } catch (e) {} const lay = x => M.ghi ? win.fetch(x, { headers: { Authorization: 'Bearer ' + that('tok') } }).then(r => r.json()) : Promise.resolve(JSON.parse(JSON.stringify(tim(x) || {}))); return Promise.resolve(typeof tt === 'function' ? tt(b, lay, url) : tt).then(j => tra(j)); }
      if (p === '/api/boot') return Promise.resolve(tra({ version: that('appv') || '' }));
      if (!doc(m, p) || (p === '/api/rpc' && !/#(adminLogin|getState|getSummary|vsGetData|llvTabModule|adminUi)\b/.test(k)) || (p !== '/api/rpc' && m !== 'GET' && !/#app(Info|Init|Cols|Sync|Data|Lead(Mine|My|s)|Lich|Goi|Sys|Thumb|Lay|Don|AdminDangNhap|AdminLayDon|AdminHeThong)/.test(k))) return Promise.resolve(tra({ error: 'Đang xem hướng dẫn, chưa lưu gì.' }, 409));
      if (/#appSync\b/.test(k)) return Promise.resolve(/#appSync\[0\]/.test(k) ? tra({ error: 'Đang xem hướng dẫn.' }, 409) : tra({ ok: true, r: { docs: [] } }));   // trang Tờ rơi hỏi dữ liệu mới 12 giây/lần: lúc xem hướng dẫn thì không có gì mới
      if (M.ghi) return f.apply(win, arguments).then(async r => { try { const j = await r.clone().json(); if (r.ok) M.ghi[k] = j; else M.thieu[k] = 'máy chủ: ' + (j.error || r.status); } catch (e) {} return r; });
      const j = tim(k); if (j !== undefined) return Promise.resolve(tra(j));
      M.thieu[k] = 1; return Promise.resolve(tra({ error: 'Dữ liệu ví dụ không có mục này.' }, 404));
    };
  }
  /** Trang trong khung (/dash, /toroi, /pgs) gọi ngay dòng đầu: dùng chung giờ, bộ nhớ, dữ liệu ví dụ */
  function khung(win) { if (!M.on) return; win.__hd58 = 1; kho(win); const X = win.Date; win.Date = class extends X { constructor(...a) { if (a.length) super(...a); else super(X.now() + M.lech); } static now() { return X.now() + M.lech; } }; win.fetch = goi(win); win.open = () => null; }
  async function vao(vai, gio) {
    if (!M.on) { M.on = true; kho(window); window.Date = DX; window.fetch = goi(window); window.open = () => null; try { if (navigator.share) navigator.share = () => Promise.resolve(); } catch (e) {} }
    M.lech = D0.parse(NGAY + 'T' + (gio || '10:05') + ':00+07:00') - D0.now();
    M.ram.clear(); M.ram.set('coach3', '1'); M.ram.set('hd1', '1');
    if (M.vai === vai && M.gio === (gio || '')) { if (window.ME.role === 'staff') M.ram.set('dd_me', window.ME.name); if (S.main !== 'cv') setTab('cv'); scrollTo(0, 0); return; }   // xem tiếp bài khác: về trang Hôm nay
    M.vai = vai; M.gio = gio || '';
    if (M.ghi) await Promise.all(['/api/me', '/api/unread'].map(u => window.fetch(u, { headers: { Authorization: 'Bearer ' + that('tok') } })));   // mẫu nền, bài nào cũng cần
    if (!M.me0) M.me0 = window.ME;
    if (!M.ghi) { const m = tim('/api/me') || {}; window.ME = vai === 'ql' && (M.me0.level || 0) >= 2 ? M.me0 : { role: m.role, ql: !!m.ql, name: m.name, show: m.show || m.name, avatar: '', level: m.level, media: !!m.media, pg: !!m.pg }; }
    if (window.ME.role === 'staff') M.ram.set('dd_me', window.ME.name);
    if (typeof S !== 'undefined') { S.me = window.ME.role === 'staff' ? window.ME.name : null; S.state = null; S.vs = null; }
    const t = $('tab-db'); if (t) t.innerHTML = '';
    setTab('cv'); await A().lamMoi();
  }

  /* ---------- chạy bài ---------- */
  let ON = null;
  const hien = e => { const r = e.getClientRects(); if (!r.length || !(r[0].width || r[0].height)) return false; const c = (e.ownerDocument.defaultView || window).getComputedStyle(e); return c.visibility !== 'hidden'; };
  /** Khung chưa gọi khung() = máy còn giữ trang bản cũ, chưa có lớp dữ liệu ví dụ: không đụng vào, tải bản mới (địa chỉ khác nên không dính bản lưu) */
  const khungOk = f => { const w = f.contentWindow; if (!M.on || w.__hd58) return true; if (f.contentDocument.readyState !== 'loading' && w.location.href !== 'about:blank' && !f.dataset.hd) { f.dataset.hd = '1'; f.src = f.src + (f.src.indexOf('?') < 0 ? '?' : '&') + 'hd=' + V; } return false; };
  const goc = kh => { if (!kh) return document; const f = [...document.querySelectorAll(kh)].filter(hien).pop(); try { return f && khungOk(f) ? f.contentDocument || null : null; } catch (e) { return null; } };
  /** Phần tử khớp cuối cùng đang hiện (bảng mở sau cùng nằm cuối trang). "s@chữ" = phần tử có chữ đó; "s:1" ở cuối = lấy cái đầu */
  const $q = (s, kh) => { const d = goc(kh); if (!d) return null; const dau = /\^$/.test(s), [sl, ch] = s.replace(/\^$/, '').split('@@'), l = [...d.querySelectorAll(sl)].filter(e => !e.closest('.hd5') && hien(e) && (!ch || e.textContent.replace(/\s+/g, ' ').indexOf(ch) >= 0)); return dau ? l[0] : l[l.length - 1]; };
  const thay = async (s, ms, kh) => { for (let t = 0; t < ms; t += 50) { const e = $q(s, kh); if (e) return e; await wait(50); } return null; };
  const dien = (s, v, kh) => { const e = $q(s, kh); if (!e) return; const w = e.ownerDocument.defaultView, P = e.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement : e.tagName === 'SELECT' ? w.HTMLSelectElement : w.HTMLInputElement; Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(e, v); e.dispatchEvent(new w.Event('input', { bubbles: true })); e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const bam = (s, kh) => { const e = typeof s === 'string' ? $q(s, kh) : s; if (e) e.click(); return !!e; };
  const nBang = () => document.querySelectorAll('.sh.on').length;
  /** Màn Tin nhắn nằm ngoài bảng trượt: 0 đóng · 1 danh sách · 2 đang mở 1 khách */
  const nChat = () => { const z = document.querySelector('.chZ'); return document.querySelector('.chZC.on') ? 2 : z && !z.hidden ? 1 : 0; };
  async function dongChat(n) { if (nChat() > 1 && n < 2) { const x = document.querySelector('.chZC.on .chZH button'); if (x) x.click(); await wait(RM ? 60 : 380); } if (nChat() && !n) { const x = document.querySelector('.tb4 [data-tab=cv]'); if (x) x.click(); await wait(60); } }
  async function dongBang(n) { if (!n) await dongChat(0); let i = 0; while (nBang() > (n || 0) && i++ < 8) { const x = [...document.querySelectorAll('.sh.on .sh-x')].pop(); if (!x) break; x.click(); await wait(RM ? 60 : 460); } }
  const ve1 = (l, kh) => { let ox = 0, oy = 0; if (kh) { const f = [...document.querySelectorAll(kh)].filter(hien).pop(); if (f) { const r = f.getBoundingClientRect(); ox = r.left; oy = r.top; } } const r = l.map(e => e.getBoundingClientRect()).filter(x => x.width || x.height); return { a: Math.min(...r.map(x => x.left)) + ox, b: Math.min(...r.map(x => x.top)) + oy, c: Math.max(...r.map(x => x.right)) + ox, d: Math.max(...r.map(x => x.bottom)) + oy }; };
  const H = { $q, thay, dien, bam, wait, dongBang, tab: t => setTab(t), mo: k => A().tileGo(k), hash: u => A().hash(u), get vai() { return M.vai; } };

  async function tour(k, vai) {
    if (ON) return; css();
    const w = document.createElement('div'); w.className = 'hd5'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = '<div class="hd5-o k" style="left:50%;top:50%;width:0;height:0"><i></i></div><div class="hd5-v">Dữ liệu ví dụ, không lưu</div><div class="hd5-b" style="opacity:0"><b></b><p aria-live="polite"></p><div class="hd5-f"><span><u></u></span><button type="button" class="l">Quay lại</button><button type="button" class="c">Tiếp</button></div></div><div class="hd5-w"><div>Đang chuẩn bị ví dụ…</div></div><button type="button" class="hd5-x">Thoát</button>';
    document.body.appendChild(w); const Q = s => w.querySelector(s), O = Q('.hd5-o'), B = Q('.hd5-b'), W = Q('.hd5-w');
    const X = ON = { k, i: 0, ban: true, w, loi: [], huy: () => huy() }; let lk = null, phim = null;
    const huy = () => { document.removeEventListener('keydown', phim, true); removeEventListener('resize', dat); clearInterval(lk); w.remove(); ON = null; };
    try { await tai(); } catch (e) { huy(); if (window.toast) toast(e.message, 'err'); return; }
    const T = HD5BAI.find(x => x.k === k); if (!T) { huy(); return; }
    vai = vai || (T.v.indexOf(cuaToi()) >= 0 ? cuaToi() : T.v[0]); X.T = T; X.vai = vai; w.setAttribute('aria-label', 'Hướng dẫn ' + T.n);
    const L = typeof T.b === 'function' ? T.b(vai) : T.b, G = []; X.n = L.length;
    const sang = !M.on || M.vai !== vai || M.gio !== (T.gio || '');
    await dongBang(0); try { await vao(vai, T.gio); } catch (e) { X.loi.push('vào: ' + e.message); }
    if (T.truoc) await T.truoc(H); await wait(sang ? 350 : 60);

    /** Đặt ô khoanh + bong bóng theo chỗ thật của phần tử */
    function dat() {
      const s = L[X.i]; if (!s || !X.e || !X.e.length) return; const co = X.e.filter(e => e.isConnected && hien(e)); if (!co.length) return;
      const vw = innerWidth, vh = innerHeight, r = ve1(co, s.kh), h = B.offsetHeight, bw = B.offsetWidth, tr0 = 62 + (parseFloat(getComputedStyle(Q('.hd5-v')).top) - 16 || 0);
      r.a = Math.max(6, r.a - 7); r.c = Math.min(vw - 6, r.c + 7); const dau = r.d < tr0 + 16; w.classList.toggle('hd5-lo', dau); r.b = Math.max(dau ? 5 : tr0, r.b - 7); r.d = Math.min(vh - 6, r.d + 7);
      let duoi = vh - r.d - 24 >= h, tren = !dau && r.b - tr0 - 20 >= h;
      if (!duoi && !tren && r.d - r.b > 120) { if (vh - r.b > r.d - tr0 || r.b < vh / 2) { r.d = Math.max(r.b + 90, vh - h - 34); duoi = true; } else { r.b = Math.min(r.d - 90, tr0 + h + 24); tren = true; } }
      const cx = (r.a + r.c) / 2, bl = Math.min(vw - bw - 14, Math.max(14, cx - bw / 2));
      Object.assign(O.style, { left: r.a + 'px', top: r.b + 'px', width: r.c - r.a + 'px', height: Math.max(20, r.d - r.b) + 'px' });
      O.firstChild.style.left = (r.a < 16 ? -4 : -13) + 'px'; O.firstChild.style.top = (r.b < 16 ? -3 : -15) + 'px'; B.className = 'hd5-b ' + (duoi ? 'd' : tren ? 't' : 'n');
      B.style.left = bl + 'px'; B.style.top = (duoi ? r.d + 20 : tren ? r.b - h - 22 : vh - h - 18) + 'px'; B.style.setProperty('--mx', Math.min(bw - 26, Math.max(26, cx - bl)) + 'px');
    }
    async function ve(lui) {
      const s = L[X.i]; X.ban = true; B.style.opacity = 0; X.e = null;
      if (s.cho) await thay(s.cho, 6000, s.kh);
      if (s.f && !(lui && G[X.i] && !s.f2)) await s.f(H);
      const o = [].concat(s.o || []), e0 = o.length ? await thay(o[0], s.ms || 4500, s.kh) : null; if (ON !== X) return;
      w.classList.remove('hd5-lo'); Q('.hd5-b b').textContent = s.t; Q('.hd5-b p').textContent = s.d; Q('.hd5-b u').style.width = (X.i + 1) / L.length * 100 + '%'; Q('.l').hidden = !X.i; Q('.hd5-b .c').textContent = X.i === L.length - 1 ? 'Xong' : 'Tiếp';
      G[X.i] = { sh: nBang(), ch: nChat(), tab: typeof S !== 'undefined' ? S.main : '' };
      if (e0) {
        const l = o.map(x => $q(x, s.kh)).filter(Boolean), cao = ve1(l, s.kh), to = cao.d - cao.b + B.offsetHeight + 130 > innerHeight;
        e0.scrollIntoView({ block: s.ben || (to ? 'start' : 'center'), inline: 'nearest' }); await khung2(); await wait(lui === 2 ? 0 : RM ? 60 : X.sh !== G[X.i].sh ? 470 : 160); X.sh = G[X.i].sh;
        if (to) { const y = ve1(l, s.kh).b; if (y < 74) { let c = e0.parentElement; if (s.kh) c = document.querySelector(s.kh); while (c && !(c.scrollHeight > c.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(c).overflowY))) c = c.parentElement; (c || document.scrollingElement).scrollTop -= 84 - y; await khung2(); } }
        X.e = o.map(x => $q(x, s.kh)).filter(Boolean); O.classList.remove('k'); O.firstChild.textContent = X.i + 1; dat();
      } else {   // không có ô để khoanh: chú thích ở giữa
        if (o.length) X.loi.push(X.i + 1 + ': không thấy ' + o[0]); O.classList.add('k'); Object.assign(O.style, { left: '50%', top: '50%', width: 0, height: 0 }); B.className = 'hd5-b n'; B.style.left = (innerWidth - B.offsetWidth) / 2 + 'px'; B.style.top = (innerHeight - B.offsetHeight) / 2 + 'px';
      }
      if (lui !== 2) { W.hidden = true; await wait(40); B.style.opacity = 1; if (!('ontouchstart' in window)) Q('.hd5-b .c').focus({ preventScroll: true }); }
      X.ban = false;
    }
    async function lam(s) { const kh = s.kh; if (s.b === 1) { const o = [].concat(s.o)[0]; if (!bam(o, kh)) X.loi.push('bấm ' + o); } else if (typeof s.b === 'string') { if (!bam(s.b, kh)) X.loi.push('bấm ' + s.b); } else if (s.b) await s.b(H); if (s.b) await wait(60); }
    async function tiep() { if (X.ban) return; if (X.i >= L.length - 1) return het(); X.ban = true; await lam(L[X.i]); X.i++; await ve(); }
    async function lui() {
      if (X.ban || !X.i) return; X.ban = true; B.style.opacity = 0; const j = X.i - 1, g = G[j], s = L[j];
      if (s.b) { if (nChat() > g.ch) await dongChat(g.ch); if (nBang() > g.sh) await dongBang(g.sh); if (typeof S !== 'undefined' && S.main !== g.tab) setTab(g.tab); }
      const o = [].concat(s.o || [])[0], con = !s.b || (nBang() === g.sh && !s.lai && (!o || await thay(o, 700, s.kh)));
      if (con) { X.i = j; return ve(1); }
      Q('.hd5-w div').textContent = 'Đang quay lại…'; W.hidden = false; G.length = 0; await dongBang(0); if (T.truoc) await T.truoc(H); else if (S.main !== 'cv') setTab('cv');   // chạy lại nhanh từ đầu
      for (X.i = 0; X.i < j; X.i++) { await ve(2); if (ON !== X) return; await lam(L[X.i]); } await ve(3);
    }
    function het() {
      X.ban = true; X.xong = true; luu('hd_xem', [...new Set((that('hd_xem') || '').split(',').filter(Boolean).concat(k))].join(',')); B.style.opacity = 0; O.classList.add('k'); Object.assign(O.style, { left: '50%', top: '50%', width: 0, height: 0 }); Q('.hd5-x').hidden = true; clearInterval(lk);
      const e = document.createElement('div'), minh = vai === cuaToi0 && T.mo !== 0; e.className = 'hd5-e';
      e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.5"/></svg><b>Xong bài ' + esc(T.n) + '</b><p>Dữ liệu vừa rồi chỉ là ví dụ, app chưa lưu gì.</p><div>' + (minh ? '<button type="button" class="c" data-h="mo">Mở ' + esc(T.mt || T.n) + '</button>' : '') + '<button type="button" class="' + (minh ? '' : 'c') + '" data-h="ds">Xem bài khác</button><button type="button" data-h="ra">Đóng</button></div>';
      w.appendChild(e); e.querySelector('button').focus({ preventScroll: true });
    }
    phim = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ra(''); } else if (!X.xong && e.key === 'ArrowRight') tiep(); else if (!X.xong && e.key === 'ArrowLeft') lui(); };
    document.addEventListener('keydown', phim, true); addEventListener('resize', dat); lk = setInterval(() => { if (!X.ban && X.e) { if (X.e.some(e => !e.isConnected)) X.e = [].concat(L[X.i].o || []).map(x => $q(x, L[X.i].kh)).filter(Boolean); dat(); } }, 500);
    w.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    w.addEventListener('click', async e => {
      const h = e.target.closest('[data-h]'); if (h) { if (h.dataset.h === 'ds') { huy(); await dongBang(0); return open(vai); } return ra(h.dataset.h === 'mo' ? T.di || T.k : ''); }
      if (e.target.closest('.hd5-x')) return ra(''); if (X.ban || X.xong) return; if (e.target.closest('.l')) return lui();
      const r = O.getBoundingClientRect(), trong = X.e && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && !e.target.closest('.hd5-b');
      if (e.target.closest('.hd5-b .c') || trong) tiep();
    });
    Object.assign(X, { tiep, lui }); await ve(); return X;
  }
  let cuaToi0 = cuaToi();
  /** Ra khỏi chế độ mẫu: tải lại trang cho sạch; di = khoá ô mở tiếp */
  function ra(di) { try { sessionStorage.setItem('hd58', di || '-'); } catch (e) {} if (!M.on) { if (ON) ON.huy(); return; } try { history.replaceState(null, '', '/'); } catch (e) {} location.reload(); }

  /* ---------- danh sách bài ---------- */
  async function open(vai) {
    css(); const a = A(), s = a.sheet({ title: 'Hướng dẫn', html: '<div class="a3-empty">Đang tải…</div>', onClose: () => { if (M.on && !ON) ra(''); } });
    try { await bai(); } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; return; }
    let v = vai && vai !== 'ld' ? vai : cuaToi0, q = ''; const ql = cuaToi0 === 'ql', ld = ld0;
    s.body.innerHTML = (ql ? '<div class="a3-seg" role="tablist">' + ['ql', 'nv', 'pg'].map(x => '<button type="button" data-v="' + x + '">' + VAI[x] + '</button>').join('') + '</div>' : '') + '<input class="hd5-q" type="search" placeholder="Tìm: báo giá, đăng ký OFF, tiền…" aria-label="Tìm bài hướng dẫn"><div class="hd5-ds"></div>';
    const ds = s.body.querySelector('.hd5-ds');
    /** 4.73: ô quản lý đã tắt với NV / PG thì bỏ bài của ô đó */
    const TAT = ((M.me0 || window.ME || {}).an) || {}, LICH = ['lich', 'off', 'pgca', 'nghi'], tat = (b, x) => (TAT[x] || []).some(o => o === b.k || (o === 'ca' && LICH.indexOf(b.k) >= 0));
    const ve = () => {
      s.body.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === v)); const xem = (that('hd_xem') || '').split(','), k = kd(q).trim(), nh = [];
      const chu = b => ' ' + kd([b.n, b.s, b.tk || ''].join(' ')).replace(/[^a-z0-9]+/g, ' '), lien = HD5BAI.some(b => (b.v.indexOf(v) >= 0 || (v === 'nv' && b.v.indexOf('ld') >= 0)) && chu(b).indexOf(' ' + k) >= 0), khop = b => lien ? chu(b).indexOf(' ' + k) >= 0 : k.split(/\s+/).every(t => chu(b).indexOf(' ' + t) >= 0);   // có bài khớp nguyên cụm thì chỉ hiện các bài đó
      HD5BAI.forEach(b => { const la = b.v.indexOf(v) >= 0 ? v : v === 'nv' && (ql || ld) && b.v.indexOf('ld') >= 0 ? 'ld' : ''; if (!la || tat(b, v) || (k && !khop(b))) return; const g = typeof b.g === 'function' ? b.g(v) : b.g; let x = nh.find(y => y[0] === g); if (!x) nh.push(x = [g, []]); x[1].push([b, la]); });
      const thu = (HD5BAI.thu || {})[v === 'nv' && ld ? 'ld' : v], vt = g => { const i = thu.indexOf(g); return i < 0 ? 99 : i; }; if (thu) nh.sort((a, b) => vt(a[0]) - vt(b[0]));
      ds.innerHTML = (k || v !== cuaToi0 ? '' : '<p class="hd5-n">Bấm 1 bài, app chỉ từng bước ngay trên màn hình. Xem thoải mái, không lưu gì vào app.</p>') + (nh.length ? nh.map(([g, l]) => '<div class="hd5-g">' + esc(g) + '</div><div class="hd5-l">' + l.map(([b, la]) => { const t = a.T(b.k, b.n, b.i || 'clip', b.c || 'blue'), n = (typeof b.b === 'function' ? b.b(la) : b.b).length; return '<button type="button" class="hd5-r" data-b="' + b.k + '" data-l="' + la + '" style="--tc:' + t.c + ';--tc-bg:' + t.bg + '"><span class="w">' + a.ic(t.i) + '</span><span class="hd5-t"><b>' + esc(b.n) + '</b><small>' + esc(b.s) + '</small></span><em class="' + (xem.indexOf(b.k) >= 0 ? 'x' : '') + '">' + (xem.indexOf(b.k) >= 0 ? 'Đã xem' : n + ' bước') + '</em></button>'; }).join('') + '</div>').join('') : '<div class="a3-empty">Không có bài nào khớp "' + esc(q) + '".</div>');
    };
    s.body.addEventListener('click', e => { const g = e.target.closest('[data-v]'), b = e.target.closest('[data-b]'); if (g) { v = g.dataset.v; ve(); s.body.scrollTop = 0; } else if (b) tour(b.dataset.b, b.dataset.l); });
    s.body.querySelector('.hd5-q').addEventListener('input', e => { q = e.target.value; ve(); }); ve(); tai().catch(() => {});
  }
  const ld0 = laLd();
  // bấm thông báo đẩy lúc đang xem hướng dẫn: ra khỏi chế độ mẫu rồi mở đúng màn đó
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { const d = e.data || {}; if (M.on && d.t === 'open') { e.stopImmediatePropagation(); try { history.replaceState(null, '', '/' + (/#.*/.exec(d.url || '') || ['#tb'])[0]); } catch (x) {} location.reload(); } });
  window.HD5 = { open, tour, khung, _t: { M, get ON() { return ON; }, set MAU(v) { MAU = v; }, tai, bai, vao, $q } };
})();
