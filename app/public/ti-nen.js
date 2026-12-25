// Bộ não của tiện ích 58250 - AI. Chỉ là phần VỎ: nội dung script (gán đơn, xếp lịch) tải từ app, app đổi bản thì tự đổi theo.
// Mỗi 30 giây báo app 1 lần: app chỉ cho MỘT máy làm việc (lam), máy khác đứng chờ thay; cài đặt dùng chung đi cùng lượt báo này.
const PB = chrome.runtime.getManifest().version, L = chrome.storage.local, P = chrome.storage.session;
const DP = 'https://logistic.thegioididong.com/Delivery/CoordinateDeliveryList', PC = 'https://office.thegioididong.com/quan-ly-phan-ca';
const MIEN = ['thegioididong.com', 'tgdd.vn', 'dienmayxanh.com', 'dmx.vn'];
// Khoá chỉ có nghĩa trong 1 máy: không gửi lên app
const RIENG = /^(mayNhip|mayChu|mayCho|mayMo|mayDn|mayViec|scanLock|dpBeat|collapsed|cvCollapsed|theme|tab|pcReturn|pcBack|pcThenStart|phancaReqAt|cv_pollAt|cv_tgSt|cv_chain|cv_autoLock|ver|verLog|nen|nhuong|khoNap|errStreak|loginAlertSent)$/;
const lay = async (k, d) => { const r = (await L.get(k))[k]; return r === undefined ? d : r; };
const layP = async (k, d) => { const r = (await P.get(k))[k]; return r === undefined ? d : r; };
let CH = null;
const cauHinh = async () => CH || (CH = await (await fetch(chrome.runtime.getURL('cauhinh.json'))).json());
async function may() {
  let m = await lay('may');
  if (!m) { m = { id: crypto.randomUUID().slice(0, 13), ten: '', mo: 1, kieu: 'khung' }; await L.set({ may: m }); }
  return m;
}

/* ---------- lớp bọc chạy trong trang (thế giới MAIN), thay cho Tampermonkey ---------- */
function boc(ds) {
  const goc = (location.ancestorOrigins || [])[0] || '', khung = self !== top;
  if (khung && !(location.ancestorOrigins.length === 1 && goc.startsWith('chrome-extension://'))) return;
  const LOI = [], MANG = [], ghiLoi = x => { if (LOI.length < 14) LOI.push(String(x).slice(0, 220)); }, duong = u => { try { const x = new URL(u, location.href); return x.host + x.pathname; } catch (e) { return ''; } };
  if (khung) {
    // Trang tự hỏi "mình có đang nằm trong trang khác không": trả lời là không
    for (const [k, v] of [['parent', window], ['frameElement', null]]) try { Object.defineProperty(window, k, { configurable: true, get: () => v, set() {} }); } catch (e) {}
    // Ghi lỗi kỹ thuật để dò khi trang không chịu chạy trong khung (chỉ tên lỗi, đường dẫn, mã trả về; không ghi nội dung)
    addEventListener('error', e => ghiLoi(e.message ? 'js ' + e.message + ' @' + duong(e.filename) + ':' + e.lineno : 'tai ' + duong((e.target && (e.target.src || e.target.href)) || '')), true);
    addEventListener('unhandledrejection', e => ghiLoi('hua ' + ((e.reason && e.reason.message) || e.reason)));
    const mo = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (m, u) { this.addEventListener('loadend', () => { if (!this.status || this.status >= 400) ghiLoi('xhr ' + this.status + ' ' + duong(u)); if (MANG.length < 15) { let n = -1; try { n = String(this.responseText || '').length; } catch (e) {} MANG.push(this.status + ' ' + n + ' ' + duong(u).slice(0, 90)); } }); return mo.apply(this, arguments); };
    const nap = window.fetch; window.fetch = (...a) => nap.apply(window, a).then(x => { if (!x.ok) ghiLoi('fetch ' + x.status + ' ' + duong(x.url)); return x; }, e => { ghiLoi('fetch 0 ' + duong((a[0] && a[0].url) || a[0]) + ' ' + e.message); throw e; });
    // Khung ẩn không được vẽ: các tín hiệu gắn với khung hình không bao giờ tới, thay bằng đồng hồ
    const st = setTimeout.bind(window), so = new Map(); let n = 0;
    window.requestAnimationFrame = f => { const i = ++n; so.set(i, st(() => { so.delete(i); f(performance.now()); }, 16)); return i; };
    window.cancelAnimationFrame = i => { clearTimeout(so.get(i)); so.delete(i); };
    window.requestIdleCallback = f => st(() => f({ didTimeout: false, timeRemaining: () => 10 }), 1);
    window.cancelIdleCallback = i => clearTimeout(i);
    const RO = new Set();
    window.ResizeObserver = class { constructor(f) { this.f = f; this.m = new Map(); }
      observe(e) { this.m.set(e, ''); RO.add(this); } unobserve(e) { this.m.delete(e); } disconnect() { this.m.clear(); RO.delete(this); } };
    setInterval(() => RO.forEach(o => {
      const doi = [];
      o.m.forEach((cu, e) => {
        if (!e.isConnected && cu === '') return;
        const r = e.getBoundingClientRect(), k = r.width + 'x' + r.height; if (k === cu) return; o.m.set(e, k);
        const cs = getComputedStyle(e), so = x => parseFloat(cs[x]) || 0, w = Math.max(0, r.width - so('paddingLeft') - so('paddingRight') - so('borderLeftWidth') - so('borderRightWidth')), h = Math.max(0, r.height - so('paddingTop') - so('paddingBottom') - so('borderTopWidth') - so('borderBottomWidth'));
        const cr = new DOMRect(so('paddingLeft'), so('paddingTop'), w, h);
        doi.push({ target: e, contentRect: cr, contentBoxSize: [{ inlineSize: w, blockSize: h }], borderBoxSize: [{ inlineSize: r.width, blockSize: r.height }], devicePixelContentBoxSize: [{ inlineSize: w, blockSize: h }] });
      });
      if (doi.length) try { o.f(doi, o); } catch (e) { console.error(e); }
    }), 120);
    window.IntersectionObserver = class { constructor(f, o) { this.f = f; this.root = (o && o.root) || null; this.rootMargin = '0px'; this.thresholds = [0]; }
      observe(e) { st(() => { const r = e.getBoundingClientRect(); try { this.f([{ target: e, isIntersecting: true, intersectionRatio: 1, boundingClientRect: r, intersectionRect: r, rootBounds: null, time: performance.now() }], this); } catch (x) { console.error(x); } }, 20); }
      unobserve() {} disconnect() {} takeRecords() { return []; } };
    // Hiệu ứng CSS không chạy nên không có tin báo xong: tắt hiệu ứng rồi tự báo xong, để hộp thoại / danh sách chọn đóng mở được
    new MutationObserver(ds => ds.forEach(m => {
      const f = e => { if (e.nodeType === 1 && /-(enter|leave|appear)-active/.test(e.getAttribute('class') || '')) st(() => { e.dispatchEvent(new AnimationEvent('animationend', { bubbles: true })); e.dispatchEvent(new TransitionEvent('transitionend', { bubbles: true })); }, 40); };
      if (m.type === 'attributes') f(m.target); else m.addedNodes.forEach(n => { f(n); if (n.querySelectorAll) n.querySelectorAll('[class*="-active"]').forEach(f); });
    })).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    const tat = () => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; (document.head || document.documentElement).appendChild(s); };
    if (document.documentElement) tat(); else st(tat, 0);
  }
  const kenh = 'k58' + crypto.randomUUID(), gui = m => document.dispatchEvent(new CustomEvent(kenh + 'b', { detail: JSON.stringify(m) }));
  const xin = () => document.dispatchEvent(new CustomEvent('k58:xin', { detail: kenh }));
  let da = false, ST = {}; const nghe = {}, cho = {}; let so = 0;
  document.addEventListener(kenh + 'a', e => {
    const { t, d } = JSON.parse(e.detail);
    if (t === 'co') document.removeEventListener('k58:co', xin);
    else if (t === 'chay' && !da) { da = true; ST = d.st; chay(d); }
    else if (t === 'xhr') { const o = cho[d.i]; delete cho[d.i]; if (!o) return; if (d.r.het) (o.ontimeout || o.onerror || (() => {}))(d.r); else if (d.r.loi) (o.onerror || (() => {}))(d.r); else o.onload && o.onload(d.r); }
    else if (t === 'doi') { if (JSON.stringify(ST[d.k]) === JSON.stringify(d.v)) return; const cu = ST[d.k]; if (d.v === undefined) delete ST[d.k]; else ST[d.k] = d.v; (nghe[d.k] || []).forEach(f => f(d.k, cu, d.v, true)); }
  });
  document.addEventListener('k58:co', xin); xin();

  const chep = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
  function chay(d) {
    const G = {
      GM_getValue: (k, md) => k in ST ? chep(ST[k]) : md,
      GM_setValue: (k, v) => { const cu = ST[k]; v = v === undefined ? null : chep(v); ST[k] = v; gui({ t: 'dat', k, v }); (nghe[k] || []).forEach(f => f(k, cu, chep(v), false)); },
      GM_listValues: () => Object.keys(ST),
      GM_addValueChangeListener: (k, f) => { (nghe[k] = nghe[k] || []).push(f); return 0; },
      GM_registerMenuCommand: () => 0, GM_getTab: f => f({}), GM_saveTab: () => 0,
      GM_openInTab: url => gui({ t: 'mo', url }),
      GM_xmlhttpRequest: o => { const i = ++so; cho[i] = o; gui({ t: 'xhr', i, o: { method: o.method, url: o.url, headers: o.headers, data: o.data, timeout: o.timeout } }); },
      unsafeWindow: window,
      K58: { may: d.vai === 'may', khung: d.khung, ten: d.ten, goi: () => gui({ t: 'goi' }) },
    };
    const o = location.href;
    const lam = () => d.vai === 'do' ? 0 : ds.forEach(x => {
      if (x.ten === 'lich' ? d.vai === 'may' : d.vai === 'lich') return;
      if (!x.khop.some(r => new RegExp(r).test(o))) return;
      try { x.f(G); } catch (e) { console.error('[58250]', e); }
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lam, { once: true }); else lam();
    if ((d.vai === 'may' || d.vai === 'do') && location.pathname.startsWith('/Delivery/CoordinateDeliveryList')) kham();
  }
  /** Trang Điều phối có nạp đủ không: có nút Tìm kiếm + danh sách kho */
  function kham() {
    const t0 = Date.now(), q = s => document.querySelector(s), h = setInterval(() => {
      const ds = q('#ddlOutputStoreID'), nut = !!q('[ng-click="PMSaleOrderGetAllByDelivery()"]'), kho = String(ST.kho || '1896').trim(), co = !!ds && [...ds.options].some(o => o.value.trim() === kho), ok = nut && co;
      if (!ok && Date.now() - t0 < 45000) return; clearInterval(h);
      gui({ t: 'kham', ok, d: ok ? { ms: Date.now() - t0 } : { khung, tieuDe: document.title.slice(0, 80), xong: document.readyState, nut, oKho: ds ? ds.options.length : -1, dau: ds ? [...ds.options].slice(0, 3).map(o => o.value.trim().slice(0, 20)) : [], mang: MANG, luu: (() => { try { return [localStorage.length, sessionStorage.length, document.cookie.split(';').length]; } catch (e) { return e.name; } })(), ng: !!window.angular, jq: !!window.jQuery, app: !!q('[ng-app],.ng-scope'), chu: (document.body ? document.body.innerText : '').length, khungCon: document.querySelectorAll('iframe').length, script: document.scripts.length, rong: innerWidth, loi: LOI } });
    }, 1000);
  }
}

/* ---------- nội dung script tải từ app ---------- */
async function napMa(ver) {
  const c = await cauHinh(), tai = async u => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error('Không tải được script (' + r.status + ')'); const t = await r.text(); if (!/==UserScript==/.test(t)) throw new Error('Script tải về không đúng'); return t; };
  const [cvql, lich] = await Promise.all([tai(c.goc + '/api/cvql/s/' + c.ma + '/cvql.user.js'), tai(c.goc + '/api/lich/s/' + c.lich + '/mwg.user.js')]);
  await L.set({ code: { cvql, lich, ver } });
}
async function dangKy() {
  const c = await lay('code'); if (!c || !chrome.userScripts) return false;
  const khop = s => [...s.matchAll(/^\/\/ @match\s+(\S+)/mg)].map(m => '^' + m[1].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  const TS = '{GM_getValue,GM_setValue,GM_listValues,GM_addValueChangeListener,GM_registerMenuCommand,GM_getTab,GM_saveTab,GM_openInTab,GM_xmlhttpRequest,unsafeWindow,K58}';
  const code = '(' + boc + ')([' + ['cvql', 'lich'].map(t => `{ten:'${t}',khop:${JSON.stringify(khop(c[t]))},f:function(${TS}){${c[t]}\n}}`).join(',') + ']);';
  const matches = chrome.runtime.getManifest().content_scripts[0].matches, x = { id: 'k58', matches, js: [{ code }], world: 'MAIN', runAt: 'document_start', allFrames: true };
  const co = await chrome.userScripts.getScripts({ ids: ['k58'] });
  await (co.length ? chrome.userScripts.update([x]) : chrome.userScripts.register([x]));
  await P.set({ dk: c.ver });
  return true;
}
const coQuyen = async () => { try { await chrome.userScripts.getScripts(); return true; } catch (e) { return false; } };

/* ---------- khung ẩn / cửa sổ thu nhỏ / tab ghim ---------- */
async function coKhung() { return (await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length > 0; }
async function luatKhung() {
  // Chỉ gỡ lệnh cấm nhúng cho khung ẩn của tiện ích (tabId -1), tab của người dùng giữ nguyên
  await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [1], addRules: [{ id: 1, priority: 1,
    action: { type: 'modifyHeaders', responseHeaders: ['x-frame-options', 'content-security-policy'].map(header => ({ header, operation: 'remove' })) },
    condition: { requestDomains: MIEN, resourceTypes: ['sub_frame'], tabIds: [-1] } }] });
}
async function mayTab(k = 'tab') { const id = await layP(k, 0); if (!id) return null; try { return await chrome.tabs.get(id); } catch (e) { return null; } }
async function dongTab(k = 'tab') { const t = await mayTab(k); if (t) await chrome.tabs.remove(t.id).catch(() => 0); await P.remove(k); }
/** Trang MWG thật không ra danh sách kho khi nằm trong khung ẩn, nên máy làm ở 1 cửa sổ thu nhỏ (trang đứng riêng như tab thường) */
const cachChay = async m => m.kieu === 'tab' ? 'tab' : 'cua';
/** Mỗi bản dò khung ẩn 1 lần để biết vì sao: chỉ mở trang rồi khám, không chạy script nào */
async function doKhung() {
  if ((await lay('do', '')) === PB || await coKhung()) return; await L.set({ do: PB }); await P.set({ doAt: Date.now() });
  await luatKhung(); await chrome.offscreen.createDocument({ url: 'khung.html', reasons: ['IFRAME_SCRIPTING'], justification: 'Dò trang MWG' });
  await chrome.runtime.sendMessage({ den: 'khung', do: DP }).catch(() => 0);
}
async function moCua(k, url) {
  const w = await chrome.windows.create({ url, type: 'popup', state: 'minimized', focused: false }), t = (w.tabs || [])[0] || (await chrome.tabs.query({ windowId: w.id }))[0];
  await P.set({ [k]: t.id }); if (k === 'tab') await L.set({ mt: t.id }); await chrome.tabs.update(t.id, { autoDiscardable: false }).catch(() => 0);
  // Có máy bỏ qua lệnh thu nhỏ lúc vừa tạo: nhắc lại tới khi thu xuống thật (chỉ lúc mới mở, sau đó người dùng muốn mở xem thì tuỳ)
  for (let i = 0; i < 12; i++) { const x = await chrome.windows.get(w.id).catch(() => null); if (!x || x.state === 'minimized') break; await chrome.windows.update(w.id, { state: 'minimized' }).catch(() => 0); await new Promise(r => setTimeout(r, 400)); }
}
/** Vừa cập nhật tiện ích hoặc mở lại Chrome: dùng tiếp cửa sổ cũ để khỏi mất đăng nhập, cửa sổ thừa thì đóng */
async function donCua(moiLen) {
  const giu = async t => { await P.set({ tab: t.id, tao: Date.now() }); await L.set({ mt: t.id }); await chrome.tabs.update(t.id, { url: DP }); await chrome.windows.update(t.windowId, { state: 'minimized' }).catch(() => 0); };
  const cua = (await may()).kieu !== 'tab';
  if (moiLen && cua && !(await mayTab())) { const t = await chrome.tabs.get(await lay('mt', -1)).catch(() => null), w = t && await chrome.windows.get(t.windowId); if (t && w.type === 'popup') await giu(t); }
  if (cua && !(await mayTab())) for (const w of await chrome.windows.getAll({ populate: true, windowTypes: ['popup'] })) if (w.tabs.length === 1 && (w.tabs[0].url || w.tabs[0].pendingUrl || '').startsWith(DP)) { await giu(w.tabs[0]); break; }
  const id = await layP('tab', 0);
  for (const w of await chrome.windows.getAll({ populate: true, windowTypes: ['popup'] })) if (w.tabs.length === 1 && w.tabs[0].id !== id && [DP, PC].some(u => (w.tabs[0].url || w.tabs[0].pendingUrl || '').startsWith(u))) await chrome.windows.remove(w.id).catch(() => 0);
}
async function chay(kieu, lich, moi) {
  if (kieu === 'cua') {
    if (await coKhung() && Date.now() - (await layP('doAt', 0)) > 90000) await chrome.offscreen.closeDocument().catch(() => 0);
    const t = await mayTab(); if (t && moi) { await P.set({ tao: Date.now() }); await chrome.tabs.update(t.id, { url: DP }); }
    if (!t) { await P.set({ tao: Date.now() }); await moCua('tab', DP); }
    if (!lich) await dongTab('tabL'); else if (!(await mayTab('tabL'))) await moCua('tabL', PC);
    return;
  }
  await dongTab('tabL');
  if (kieu === 'tab') {
    const t = await mayTab();
    if (!t) { const n = await chrome.tabs.create({ url: DP, active: false, pinned: true }); await P.set({ tab: n.id, tao: Date.now() }); }
    else if (moi) { await P.set({ tao: Date.now() }); await chrome.tabs.update(t.id, { url: DP }); }
  } else if (await mayTab()) { await chrome.tabs.remove((await mayTab()).id); await P.remove('tab'); }
  if (kieu !== 'tab' || lich || await coKhung()) {
    if (!(await coKhung())) { await luatKhung(); await chrome.offscreen.createDocument({ url: 'khung.html', reasons: ['IFRAME_SCRIPTING'], justification: 'Chạy trang MWG ngầm để gán đơn và xếp lịch' }); await P.set({ tao: Date.now() }); }
    if (moi) await P.set({ tao: Date.now() });
    await chrome.runtime.sendMessage({ den: 'khung', may: kieu === 'tab' ? '' : DP, lich: lich ? PC : '', moi }).catch(() => 0);
  }
}
async function ngung() {
  if (await coKhung()) await chrome.offscreen.closeDocument().catch(() => 0);
  await dongTab(); await dongTab('tabL');
}

/* ---------- nhịp 30 giây ---------- */
let khoa = Promise.resolve(), henGap = 0, dang = false, lai = false; const keo = new Map();
async function nhip() {
  if (dang) { lai = true; return; } dang = true;
  try { await motNhip(); } catch (e) { await P.set({ tt: { ...(await layP('tt', {})), loi: e.message, at: Date.now() } }); }
  dang = false; await huyHieu().catch(() => 0);
  if (lai) { lai = false; nhip(); }
}
async function motNhip() {
  const m = await may(), c = await cauHinh(), quyen = await coQuyen(), tt = await layP('tt', {}), dn = await lay('dn', 0);
  let doi = []; khoa = khoa.then(async () => { doi = await layP('doi', []); await P.set({ doi: [] }); }); await khoa;
  const rev = await lay('rev', 0), g = doi.length ? await L.get(doi.map(k => 'g:' + k)) : {}, day = {};
  doi.forEach(k => { if (g['g:' + k] !== undefined) day[k] = g['g:' + k]; });
  const nm = await lay('g:mayNhip', {}), viec = (await lay('g:mayViec', '')) || '', ban = !!(await lay('g:cv_chain', null)) || !!viec;
  let r;
  try {
    const x = await fetch(c.goc + '/api/cvql/may', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', 'X-Cvql-Key': c.ma },
      body: JSON.stringify({ id: m.id, ten: m.ten, mo: m.mo && quyen ? 1 : 0, dn: dn ? 1 : 0, ban: ban ? 1 : 0, dk: Object.entries(await lay('dnh', {})).filter(x => !x[1].s && x[0] !== 'l').map(x => x[0]).join(''), pb: PB, t: tt.lam ? nm.t || viec : '', day, rev, moiHet: m.moiHet ? 1 : 0 }) });
    r = await x.json(); if (!x.ok) throw new Error(r.error || 'HTTP ' + x.status);
  } catch (e) {
    // Mất mạng: sau 100 giây tự ngưng, vì app sẽ cho máy khác thay ở giây 150
    if (tt.lam && Date.now() - (tt.ok || 0) > 100000) { await ngung(); tt.lam = false; }
    khoa = khoa.then(async () => P.set({ doi: [...new Set(doi.concat(await layP('doi', [])))], tt })); await khoa;
    throw new Error('Chưa kết nối được app: ' + e.message);
  }
  const con = await layP('doi', []);   // vừa đổi trong lúc chờ mạng: giữ bản của máy này
  const kho = r.kho || {}, ghi = {};
  const dangCo = await L.get(Object.keys(kho).map(k => 'g:' + k));
  for (const k in kho) if (!con.includes(k) && JSON.stringify(dangCo['g:' + k]) !== JSON.stringify(kho[k])) { ghi['g:' + k] = kho[k]; keo.set(k, JSON.stringify(kho[k])); }
  if (r.san) { const co = await L.get(['g:ver', 'g:appLink']); if (!co['g:ver'] && r.ver) ghi['g:ver'] = r.ver; if (!co['g:appLink'] && !kho.appLink) ghi['g:appLink'] = c.goc + '/?cvql=' + c.ma; }
  if (r.rev) ghi.rev = r.rev;
  if (Object.keys(ghi).length) await L.set(ghi);
  if (!r.lam && r.chu) await L.set({ 'g:mayNhip': { id: r.chu.id, at: Date.now() - r.chu.cach, t: r.chu.t || '', ten: r.chu.ten, w: 0 } });
  // Vừa nhận cài đặt cũ từ Tampermonkey: tải lại trang máy chạy + trang Điều phối đang mở để ô nhập hiện đúng cài đặt đó
  let napLai = false; if (r.nap && r.nap !== await lay('nap', 0)) { await L.set({ nap: r.nap }); napLai = true; for (const t of await chrome.tabs.query({ url: DP + '*' })) if (t.id !== await layP('tab', 0)) chrome.tabs.reload(t.id).catch(() => 0); }
  if (m.moiHet) { delete m.moiHet; await L.set({ may: m }); }

  let moi = napLai; const code = await lay('code');
  if (quyen && r.ma && (!code || code.ver !== r.ma) && !ban) { try { await napMa(r.ma); moi = (await dangKy()) || moi; } catch (e) { if (!code) throw e; if ((await layP('dk', '')) !== code.ver) await dangKy(); } }
  else if (quyen && code && (await layP('dk', '')) !== code.ver) await dangKy();
  const sau = { ...tt, loi: '', ok: Date.now(), at: Date.now(), lam: !!r.lam, san: !!r.san, quyen, nap: r.nap || 0, tl: r.tl || null, chu: r.chu || null, may: r.may || [], voMoi: r.vo && r.vo !== PB ? r.vo : '' };
  await P.set({ tt: sau });
  if (r.lam && r.san && quyen) {
    const tao = await layP('tao', 0), chet = tao && Date.now() - Math.max(tao, nm.at || 0) > 180000;   // khung đứng im 3 phút thì dựng lại
    const thu = dn && Date.now() - Math.max(tao, dn) > 600000;                                          // chưa đăng nhập: 10 phút thử lại
    const cd = await layP('dnMay', null); if (cd && Date.now() - cd.at > 600000) await P.remove('dnMay');
    await chay(await cachChay(m), !!r.xc, cd && Date.now() - cd.at < 600000 ? false : moi || chet || thu);   // đang đăng nhập trong cửa sổ của máy thì đừng chuyển trang
  } else await ngung();
}
chrome.storage.onChanged.addListener(async (c, vung) => {
  if (vung !== 'local') return; const ds = []; let gap = false;
  for (const kk in c) {
    if (!kk.startsWith('g:')) continue; const k = kk.slice(2); if (RIENG.test(k)) continue;
    if (keo.get(k) === JSON.stringify(c[kk].newValue)) { keo.delete(k); continue; }
    if (JSON.stringify(c[kk].newValue) === JSON.stringify(c[kk].oldValue)) continue;
    // Việc cuối ngày báo chưa đăng nhập, hoặc vừa làm được: ghi lại đúng nơi đó
    const nx = { cv_report_tien: 'k', cv_report_cong: 'c', cv_report_maycu: 'c' }[k], rp = c[kk].newValue; if (nx && rp && rp.ts > Date.now() - 120000 && (rp.login || rp.ok)) dnh({ h: nx, s: rp.login ? 0 : 1 }).catch(() => 0);
    ds.push(k); if (k === 'running' || (k === 'mayLenh' && (c[kk].newValue || []).length)) gap = true;
  }
  if (!ds.length) return;
  khoa = khoa.then(async () => { const cu = await layP('doi', []); await P.set({ doi: [...new Set(cu.concat(ds))] }); }); await khoa;
  if (gap) { clearTimeout(henGap); henGap = setTimeout(nhip, 700); }
});

async function huyHieu() {
  const tt = await layP('tt', {}), dn = await lay('dn', 0), un = await lay('g:unSeen', {}), dry = await lay('g:dryRun', false), chay = await lay('g:running', false);
  let t = '', mau = '#0B1B3F', chu = '58250 - AI';
  if (dn) { t = '!'; mau = '#DC2626'; chu = 'Cần đăng nhập MWG'; }
  else if (tt.quyen === false || tt.san === false) { t = '!'; mau = '#D97706'; chu = 'Chưa cài xong, bấm để xem'; }
  else if (tt.loi) { t = '!'; mau = '#D97706'; chu = tt.loi; }
  else if (chay && un.date === new Date().toLocaleDateString('vi-VN') && un.n) { t = String(un.n); mau = '#DC2626'; chu = un.n + ' đơn chưa gán'; }
  else chu = tt.lam ? (chay ? (dry ? 'Đang chạy thử' : 'Đang chạy') : 'Đang chờ lệnh') : 'Máy khác đang chạy, máy này chờ thay';
  await chrome.action.setBadgeText({ text: t }); await chrome.action.setBadgeBackgroundColor({ color: mau }); await chrome.action.setTitle({ title: chu });
}

/* ---------- tin từ trang + bảng nhỏ ---------- */
const CHO_GOI = u => { try { const h = new URL(u); return h.protocol === 'https:' && (h.origin === CH.goc || h.host === 'ntfy.sh'); } catch (e) { return false; } };
async function goiMang(o) {
  await cauHinh(); if (!CHO_GOI(o.url)) return { loi: 1 };
  const goi = async () => { const r = await fetch(o.url, { method: o.method || 'GET', headers: o.headers, body: o.data, credentials: 'omit', signal: AbortSignal.timeout(o.timeout || 60000) }); return { status: r.status, responseText: await r.text() }; };
  try { return await goi().catch(async e => { if (e.name === 'TimeoutError' || !/\/(poll|ping)$/.test(new URL(o.url).pathname)) throw e; await new Promise(r => setTimeout(r, 2000)); return goi(); }); }   // mạng chớp 1 nhịp: chỉ gọi lại lệnh hỏi
  catch (e) { return e.name === 'TimeoutError' ? { het: 1 } : { loi: 1 }; }
}
async function trang(m, s) {
  const tt = await layP('tt', {}), md = await may(), la = !!s.tab && s.tab.id === await layP('tab', 0), laL = !!s.tab && s.tab.id === await layP('tabL', 0), laMay = m.vai === 'may' || la;
  const auth = /^authkey\./.test(m.host);
  if (laMay) { if (auth && m.dh && m.dh !== 'l') await P.remove('auth'); else if (auth) { await P.set({ auth: Date.now() }); setTimeout(ktDn, 25000); } else { await P.remove('auth'); if (m.host.startsWith('logistic') && await lay('dn', 0)) { await L.set({ dn: 0 }); nhip(); } } }
  else if (s.tab && !auth && m.host.startsWith('logistic') && await lay('dn', 0)) { await L.set({ dn: 0 }); await P.set({ tao: 0 }); const t = await layP('tt', {}); if (t.lam) await chay(await cachChay(md), false, true); nhip(); }   // vừa đăng nhập xong ở tab thường
  return { san: !!tt.san || (await lay('rev', 0)) > 0, vai: la ? 'may' : laL ? 'lich' : '', ten: md.ten };
}
/** Kết quả khám trang Điều phối */
async function kham(m) {
  const md = await may(), cach = m.do ? 'do' : await cachChay(md), c = await cauHinh();
  const bao = x => fetch(c.goc + '/api/cvql/may', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Cvql-Key': c.ma }, body: JSON.stringify({ kham: { ...x, cach, ok: m.ok ? 1 : 0, pb: PB, cr: (navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1] } }) }).catch(() => 0);
  if (m.do) { await bao(m.d); await P.remove('doAt'); return chrome.offscreen.closeDocument().catch(() => 0); }
  if (m.ok) { if (!((await layP('kham', {})).ok)) await bao(m.d); setTimeout(() => doKhung().catch(() => 0), 1000); await P.set({ kham: { ok: 1, at: Date.now() }, khamLan: 0 });
    // Lượt quét gần nhất bị hỏng vì trang chưa nạp: nay nạp được thì quét lại ngay, không đợi tới giờ sau
    const cuoi = (await lay('g:logs', [])).find(x => /\|(gan|un)\]/.test(x)) || '';
    if (/Lỗi quét|Không kiểm tra được/.test(cuoi) && await lay('g:running', false) && Date.now() - (await layP('quetLai', 0)) > 600000) { await P.set({ quetLai: Date.now() }); await lenh('now'); }
    return; }
  const lan = (await layP('khamLan', 0)) + 1; await P.set({ kham: { ok: 0, at: Date.now() }, khamLan: lan });
  if (lan < 4) await bao({ ...m.d, lan });
  if (lan < 3) await chay(cach, false, true);   // nạp hỏng thì tải lại, tối đa 2 lần; sau đó script tự thử lại theo nhịp quét
}
/** Biết từng nơi còn đăng nhập không (từ mọi tab MWG trên Chrome này). Phân ca vừa đăng nhập lại thì tự đi lấy ca */
async function dnh(m, s) {
  const la = !!s && !!s.tab && s.tab.id === await layP('tab', 0);
  if (!/^[lock]$/.test(m.h) || (m.h === 'k' && s && !la)) return;   // accounting giữ đăng nhập theo từng tab: chỉ tin cửa sổ của máy
  const cd = await layP('dnMay', null);
  if (cd && la && m.s && m.h === cd.h) return dnXong(m.h);
  const d = await lay('dnh', {}), cu = d[m.h];
  await L.set({ dnh: { ...d, [m.h]: { s: m.s, at: Date.now() } } });
  if (cu && cu.s === m.s) return;
  if (m.h === 'o' && m.s && cu) {
    const n = new Date(), k = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'), md = await may(), t = await mayTab();
    if ((await layP('tt', {})).lam && !(((await lay('g:phanca', {})).days || {})[k] || []).length && !/^https:\/\/office\./.test((t && t.url) || '')) { await lenh('pc'); if (t && !(t.url || '').startsWith(DP)) await chay(await cachChay(md), false, true); }
  }
  nhip();
}
/** Đăng nhập ngay trong cửa sổ của máy: có nơi (accounting) tab khác đăng nhập rồi máy vẫn chưa vào được */
const DNU = { l: DP, o: PC, c: 'https://newinsite.thegioididong.com/office/xac-nhan-congca', k: 'https://accounting.dienmayxanh.com/payment/filed-receive-money' };
async function dnMay(h) {
  if (!DNU[h]) return; const t = await mayTab(); if (!t) { await chrome.tabs.create({ url: DNU[h] }); return; }
  if (await lay('g:cv_chain', null)) return { cho: 1 };
  await P.set({ dnMay: { h, at: Date.now() }, tao: Date.now() }); await chrome.tabs.update(t.id, { url: DNU[h], active: true });
  await chrome.windows.update(t.windowId, (await may()).kieu === 'tab' ? { focused: true } : { state: 'normal', focused: true, width: 1100, height: 820 });
}
/** Cửa sổ của máy vừa đăng nhập xong: thu lại, về Điều phối rồi làm nốt việc bị lỡ vì chưa đăng nhập */
async function dnXong(h) {
  await P.remove('dnMay'); await L.set({ dnh: { ...(await lay('dnh', {})), [h]: { s: 1, at: Date.now() } }, ...(h === 'l' ? { dn: 0 } : {}) });
  const t = await mayTab(), n = new Date(), k = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
  if (t && (await may()).kieu !== 'tab') await chrome.windows.update(t.windowId, { state: 'minimized' }).catch(() => 0);
  if (h === 'o' && !(((await lay('g:phanca', {})).days || {})[k] || []).length) await lenh('pc');
  const lo = []; for (const x of h === 'k' ? ['tien'] : h === 'c' ? ['cong', 'maycu'] : []) { const r = await lay('g:cv_report_' + x, null); if (r && r.login && r.date === k) lo.push(x); }
  if (lo.length) await lenh('cv', { keys: lo, params: null });
  if (t && h !== 'l') { await P.set({ tao: Date.now() }); await chrome.tabs.update(t.id, { url: DP }); }
  nhip();
}
/** Máy chạy đứng ở trang đăng nhập quá 25 giây = hết phiên */
async function ktDn() { const a = await layP('auth', 0); if (a && Date.now() - a >= 24000 && !(await lay('dn', 0))) { await L.set({ dn: Date.now() }); nhip(); } }
async function lenh(t, a) {
  if (t === 'stop') await L.set({ 'g:running': false, 'g:pendingScan': false });
  else { const q = (await lay('g:mayLenh', [])).filter(x => Date.now() - x.at < 300000); await L.set({ 'g:mayLenh': q.concat({ id: crypto.randomUUID().slice(0, 8), t, a: a || null, at: Date.now() }) }); }
}
chrome.runtime.onMessage.addListener((m, s, tra) => {
  if (m.den) return;
  const V = {
    trang: () => trang(m, s), kham: () => kham(m), dnh: () => dnh(m, s), dnMay: () => dnMay(m.h), xhr: () => goiMang(m.o), goi: async () => nhip(), lenh: () => lenh(m.x), nhip: () => nhip(),
    tm: async () => { const c = await cauHinh(); await chrome.tabs.create({ url: c.goc + '/api/cvql/s/' + c.ma + '/cvql.user.js' }); },
    mo: async () => { if (/^https:\/\//.test(m.url)) await chrome.tabs.create({ url: m.url }); },
    dat: async () => { await L.set({ may: { ...(await may()), ...m.may } }); if (m.may.kieu) await ngung(); await nhip(); },
    chinh: async () => { const c = await cauHinh(); await fetch(c.goc + '/api/cvql/may', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Cvql-Key': c.ma }, body: JSON.stringify({ chinh: (await may()).id }) }); await nhip(); },
  };
  if (!V[m.t]) return;
  V[m.t]().then(r => tra(r || { ok: 1 }), e => tra({ loi: e.message })); return true;
});
const batDau = () => { chrome.alarms.create('nhip', { periodInMinutes: 0.5 }); nhip(); };
chrome.alarms.onAlarm.addListener(async () => { await ktDn(); nhip(); });
chrome.runtime.onStartup.addListener(async () => { await L.set({ dn: 0 }); await donCua().catch(() => 0); batDau(); });
chrome.runtime.onInstalled.addListener(async () => { await donCua(true).catch(() => 0); batDau(); const v = await lay('vuaLen'); if (v) { await L.remove('vuaLen'); await chrome.tabs.create({ url: chrome.runtime.getURL('capnhat.html') }); } });
chrome.alarms.get('nhip').then(a => { if (!a) batDau(); });
