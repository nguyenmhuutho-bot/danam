// Bộ não của tiện ích 58250 - AI. Chỉ là phần VỎ: nội dung script (gán đơn, xếp lịch) tải từ app, app đổi bản thì tự đổi theo.
// Mỗi 30 giây báo app 1 lần: app chỉ cho MỘT máy làm việc (lam), máy khác đứng chờ thay; cài đặt dùng chung đi cùng lượt báo này.
const PB = chrome.runtime.getManifest().version, L = chrome.storage.local, P = chrome.storage.session;
const DP = 'https://logistic.thegioididong.com/Delivery/CoordinateDeliveryList', PC = 'https://office.thegioididong.com/quan-ly-phan-ca', DKP = 'https://newinsite.thegioididong.com/office/dang-ky-phep-ho';
// Mỗi nơi đăng nhập giữ sẵn 1 tab trong cửa sổ của máy: l Điều phối · o Phân ca · c Công, Máy cũ · k Kiểm quỹ
const NOI = { l: ['tab', DP], o: ['tabO', PC], c: ['tabC', 'https://newinsite.thegioididong.com/office/xac-nhan-congca'], k: ['tabK', 'https://accounting.dienmayxanh.com/payment/filed-receive-money'] }, THU = Object.keys(NOI);
// Mỗi việc làm ở tab nào [tab, trang, nơi đăng nhập]. tabT chỉ mở lúc cần, xong thì đóng
const VIEC = { ca: [...NOI.o, 'o'], cong: [...NOI.c, 'c'], tien: [...NOI.k, 'k'], maycu: ['tabM', 'https://newinsite.thegioididong.com/office/up-hinh-may-cu/duyet', 'c'], ltvs: ['tabT', 'https://office.thegioididong.com/lam-them-ve-som/cham-lam-them-ve-som', 'o'] };
// Khoá chỉ có nghĩa trong 1 máy: không gửi lên app
const RIENG = /^(mayNhip|mayChu|mayCho|mayMo|mayDn|mayViec|scanLock|dpBeat|collapsed|cvCollapsed|theme|tab|pcReturn|pcBack|pcThenStart|phancaReqAt|cv_pollAt|cv_tgSt|cv_chain|cv_autoLock|ver|verLog|nen|nhuong|khoNap|errStreak|loginAlertSent|mayLac.*)$/;
const lay = async (k, d) => { const r = (await L.get(k))[k]; return r === undefined ? d : r; };
const layP = async (k, d) => { const r = (await P.get(k))[k]; return r === undefined ? d : r; };
let CH = null;
const cauHinh = async () => CH || (CH = await (await fetch(chrome.runtime.getURL('cauhinh.json'))).json());
async function may() {
  let m = await lay('may');
  if (!m) { m = { id: crypto.randomUUID().slice(0, 13), ten: '', mo: 1 }; await L.set({ may: m }); }
  return m;
}

/* ---------- lớp bọc chạy trong trang (thế giới MAIN), thay cho Tampermonkey ---------- */
function boc(ds) {
  if (self !== top) return;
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
    const viec = (/^viec:(.+)/.exec(d.vai) || [])[1] || '';
    const G = {
      GM_getValue: (k, md) => k in ST ? chep(ST[k]) : md,
      GM_setValue: (k, v) => { const cu = ST[k]; v = v === undefined ? null : chep(v); ST[k] = v; gui({ t: 'dat', k, v }); (nghe[k] || []).forEach(f => f(k, cu, chep(v), false)); },
      GM_listValues: () => Object.keys(ST),
      GM_addValueChangeListener: (k, f) => { (nghe[k] = nghe[k] || []).push(f); return 0; },
      GM_registerMenuCommand: () => 0, GM_getTab: f => f({}), GM_saveTab: () => 0,
      GM_openInTab: url => gui({ t: 'mo', url }),
      GM_xmlhttpRequest: o => { const i = ++so; cho[i] = o; gui({ t: 'xhr', i, o: { method: o.method, url: o.url, headers: o.headers, data: o.data, timeout: o.timeout } }); },
      unsafeWindow: window,
      K58: { may: d.vai === 'may', viec, phep: d.vai === 'phep', mail: d.vai === 'mail' ? d.id : '', ten: d.ten, goi: () => gui({ t: 'goi' }), lam: ds => gui({ t: 'lam', ds }) },
    };
    const o = location.href;
    const lam = () => ds.forEach(x => {
      if (x.ten === 'lich' ? d.vai === 'may' || viec : d.vai === 'lich' || d.vai === 'phep' || d.vai === 'mail') return;
      if (!x.khop.some(r => new RegExp(r).test(o))) return;
      try { x.f(G); } catch (e) { console.error('[58250]', e); }
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lam, { once: true }); else lam();
    if (d.vai === 'may' && location.pathname.startsWith('/Delivery/CoordinateDeliveryList')) kham();
  }
  /** Trang Điều phối có nạp đủ không: có nút Tìm kiếm + danh sách kho */
  function kham() {
    const t0 = Date.now(), q = s => document.querySelector(s), h = setInterval(() => {
      const ds = q('#ddlOutputStoreID'), nut = !!q('[ng-click="PMSaleOrderGetAllByDelivery()"]'), kho = String(ST.kho || '1896').trim(), co = !!ds && [...ds.options].some(o => o.value.trim() === kho), ok = nut && co;
      if (!ok && Date.now() - t0 < 45000) return; clearInterval(h);
      gui({ t: 'kham', ok, d: ok ? { ms: Date.now() - t0 } : { tieuDe: document.title.slice(0, 80), xong: document.readyState, nut, oKho: ds ? ds.options.length : -1, dau: ds ? [...ds.options].slice(0, 3).map(o => o.value.trim().slice(0, 20)) : [], ng: !!window.angular, chu: (document.body ? document.body.innerText : '').length, rong: innerWidth } });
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
  const matches = chrome.runtime.getManifest().content_scripts[0].matches, x = { id: 'k58', matches, js: [{ code }], world: 'MAIN', runAt: 'document_start', allFrames: false };
  const co = await chrome.userScripts.getScripts({ ids: ['k58'] });
  await (co.length ? chrome.userScripts.update([x]) : chrome.userScripts.register([x]));
  await P.set({ dk: c.ver });
  return true;
}
const coQuyen = async () => { try { await chrome.userScripts.getScripts(); return true; } catch (e) { return false; } };

/* ---------- cửa sổ của máy: 1 cửa sổ thu nhỏ, mỗi nơi 1 tab ---------- */
const GIU = [NOI.l, NOI.o, NOI.c, NOI.k, VIEC.maycu], TAB = GIU.map(x => x[0]),   // các tab giữ sẵn
   cho = ms => new Promise(r => setTimeout(r, ms));
let hang = Promise.resolve(); const lanLuot = f => (hang = hang.then(f, f));   // mở, đóng tab phải lần lượt để không mở trùng
async function mayTab(k = 'tab') { const id = await layP(k, 0); if (!id) return null; try { return await chrome.tabs.get(id); } catch (e) { return null; } }
async function dongTab(k) { const t = await mayTab(k); if (t) await chrome.tabs.remove(t.id).catch(() => 0); await P.remove(k); }
async function cuaSo() { const id = await layP('cua', 0); try { return id ? await chrome.windows.get(id) : null; } catch (e) { return null; } }
const nhoCua = async () => L.set({ mt: await P.get(['cua', ...TAB]) });
// Có máy bỏ qua lệnh thu nhỏ lúc vừa tạo: nhắc lại tới khi thu xuống thật (sau đó người dùng muốn mở xem thì tuỳ)
async function thuNho(id) { for (let i = 0; i < 12; i++) { if ((await layP('az', {})).hien) return; const x = await chrome.windows.get(id).catch(() => null); if (!x || x.state === 'minimized') return; await chrome.windows.update(id, { state: 'minimized' }).catch(() => 0); await cho(400); } }
/** Tab mới mở: chưa biết còn đăng nhập không, chờ trang tự báo */
const quenDn = h => suaDn(d => { delete d[h]; });
// 4 tab hay báo về cùng 1 lúc: sửa sổ đăng nhập phải lần lượt, không thì nơi báo sau ghi đè mất nơi báo trước
let hangDn = Promise.resolve(); const suaDn = f => { const g = async () => { const d = await lay('dnh', {}), k = f(d); await L.set({ dnh: d }); return k; }; return (hangDn = hangDn.then(g, g)); };
const quenHet = () => suaDn(d => { for (const h in d) delete d[h]; });
async function moTab(k, url, active = false) {
  const h = THU.find(x => NOI[x][0] === k), w = await cuaSo(); if (!w) return;
  if (h) await quenDn(h);
  const t = await chrome.tabs.create({ windowId: w.id, url, active }); await P.set({ [k]: t.id, ['nav' + k]: Date.now() });
  await chrome.tabs.update(t.id, { autoDiscardable: false }).catch(() => 0); await nhoCua();
  if (w.state === 'minimized') await thuNho(w.id);   // Chrome bật cửa sổ lên khi thêm tab
}
/** Cho 1 tab vào lại trang của nó (tab chưa có thì mở) */
async function vaoTrang(k, url) { const t = await mayTab(k); if (!t) return moTab(k, url); await P.set({ ['nav' + k]: Date.now(), ...(k === 'tab' ? { tao: Date.now() } : {}) }); await chrome.tabs.update(t.id, { url }); }
/** Vừa cập nhật tiện ích hoặc mở lại Chrome: dùng tiếp cửa sổ cũ để khỏi mất đăng nhập, cửa sổ kiểu cũ thì đóng */
async function donCua(moiLen) {
  const LAM = /^https:\/\/(authkey\.(tgdd|dmx)\.vn|(logistic|office|newinsite)\.thegioididong\.com|accounting\.dienmayxanh\.com)\//, u = t => t.url || t.pendingUrl || '', mt = await lay('mt', {}), co = {};
  if (!moiLen) { await quenHet(); await cho(3000); }
  if (moiLen && mt.cua) { for (const k of TAB) { const t = await chrome.tabs.get(mt[k] || -1).catch(() => null); if (t && t.windowId === mt.cua) co[k] = t.id; } if (co.tab) co.cua = mt.cua; }
  // Chỉ nhận đúng cửa sổ của máy: đủ các tab giữ sẵn, đúng thứ tự. Cửa sổ MWG người dùng tự mở thì không đụng
  const nha = x => new URL(x).host, khop = (t, i) => nha(u(t) || 'http://x') === nha(GIU[i][1]) || nha(u(t) || 'http://x').startsWith('authkey.');
  if (!co.cua) for (const w of await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] })) if (w.tabs.length === GIU.length && w.tabs.every(khop) && w.tabs.some(t => LAM.test(u(t)) && !/authkey/.test(u(t)))) { co.cua = w.id; w.tabs.forEach((t, i) => { co[TAB[i]] = t.id; }); break; }
  if (co.cua) { await P.set(co); await nhoCua(); for (const x of GIU) if (co[x[0]]) await vaoTrang(x[0], x[1]); await thuNho(co.cua); }
  if (moiLen && typeof mt === 'number') await chrome.tabs.remove(mt).catch(() => 0);   // cửa sổ kiểu cũ (1.1.x)
}
const chay = (lich, moi, phep) => lanLuot(async () => {
  if (!(await cuaSo())) {
    for (const k of [...TAB, 'tabT', 'tabL', 'tabP']) await dongTab(k);
    // Mở đủ tab 1 lần: thêm tab sau thì Chrome bật cửa sổ lên
    await quenHet(); const w = await chrome.windows.create({ url: GIU.map(x => x[1]), state: 'minimized', focused: false }), ts = await chrome.tabs.query({ windowId: w.id }), n = Date.now();
    await P.set({ cua: w.id, tao: n, ...Object.fromEntries(ts.flatMap((t, i) => [[TAB[i], t.id], ['nav' + TAB[i], n]])) });
    for (const t of ts) await chrome.tabs.update(t.id, { autoDiscardable: false }).catch(() => 0);
    await nhoCua(); await thuNho(w.id);
  } else if (!(await mayTab())) { await P.set({ tao: Date.now() }); await moTab('tab', DP, true); }
  else if (moi) await vaoTrang('tab', DP);
  for (const x of GIU.slice(1)) if (!(await mayTab(x[0]))) await moTab(x[0], x[1]);
  if (!lich) await dongTab('tabL'); else if (!(await mayTab('tabL'))) await moTab('tabL', PC);
  // Đăng ký phép hộ: chỉ mở khi app có việc và newinsite còn đăng nhập, hết việc thì đóng
  if (!phep) await dongTab('tabP'); else if (((await lay('dnh', {})).c || {}).s === 1 && !(await mayTab('tabP'))) await moTab('tabP', DKP);
});
const ngung = () => lanLuot(async () => { const w = await cuaSo(); if (w) await chrome.windows.remove(w.id).catch(() => 0); await P.remove(['cua', ...TAB, 'tabT', 'tabL', 'tabP', 'az']); });
/** Dò mail coupon trên portal: cửa sổ thu nhỏ riêng, không dính cửa sổ của máy nên máy đang chờ cũng dò được. App hết cần thì đóng */
const PT = 'https://portal.thegioididong.com/mail-da-nhan';
async function moMail(co) {
  const t = await mayTab('tabMail'); if (!co) { if (t) await dongTab('tabMail'); return; }
  if (!t) { const w = await chrome.windows.create({ url: PT, state: 'minimized', focused: false }), x = (await chrome.tabs.query({ windowId: w.id }))[0]; await P.set({ tabMail: x.id, navMail: Date.now() }); await chrome.tabs.update(x.id, { autoDiscardable: false }).catch(() => 0); return thuNho(w.id); }
  if (Date.now() - (await layP('navMail', 0)) > 25000 && !(t.url || '').startsWith('https://portal.')) { await app({ mail: 1 }); await dongTab('tabMail'); }   // bị đưa về trang đăng nhập (địa chỉ ngoài quyền của tiện ích thì url trống)
}
/** Máy cần làm việc gì thì cho đúng tab của việc đó vào trang, các việc chạy cùng lúc */
const lamViec = ds => lanLuot(async () => {
  const a = await layP('az', null), d = await lay('dnh', {});
  for (const k of ds.filter(x => VIEC[x])) {
    const [t, url, h] = VIEC[k];
    if (a && a.hien && (d[h] || {}).s === 0) {   // đang đăng nhập dở ở tab này: không tải lại, xong tự làm bù
      if (k === 'ca') await L.set({ 'g:phancaErr': 'Trang phân ca chưa đăng nhập', 'g:phancaDoneAt': Date.now() });
      else await L.set({ ['g:cv_report_' + k]: { date: ngayNay(), time: new Date().toLocaleString('vi-VN', { hour12: false }), ts: Date.now(), title: '❌ Chưa đăng nhập', body: 'Đang chờ đăng nhập, xong máy tự làm bù', ok: false, summary: 'Chưa đăng nhập', login: true, loginUrl: '', data: null } });
      continue;
    }
    // Tab phân ca vừa được mở, đang đọc dở: chờ luôn lượt đó
    if (k === 'ca') { const nv = await layP('navtabO', 0); if (await mayTab(t) && Date.now() - nv < 20000 && (await lay('g:phancaDoneAt', 0)) < nv) continue; }
    await vaoTrang(t, url);
  }
});

/* ---------- nhịp 30 giây ---------- */
let khoa = Promise.resolve(), henGap = 0, dang = false, lai = false; const keo = new Map();
async function nhip() {
  if (dang) { lai = true; return; } dang = true;
  try { await motNhip(); } catch (e) { await P.set({ tt: { ...(await layP('tt', {})), loi: e.message, at: Date.now() } }); }
  dang = false; await huyHieu().catch(() => 0);
  if (lai) { lai = false; nhip(); }
}
/** Hỏi app 1 việc từ bảng tiện ích: gán đơn, quét lại, giao máy. Lỗi thì trả { error } để bảng nói ra */
async function app(b) {
  const c = await cauHinh();
  try { const r = await fetch(c.goc + '/api/cvql/may', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', 'X-Cvql-Key': c.ma }, body: JSON.stringify({ ...b, tu: (await may()).id }) }), x = await r.json(); return r.ok ? x : { error: x.error || 'Lỗi ' + r.status }; }
  catch (e) { return { error: 'Chưa kết nối được app' }; }
}
/** Link quy trình công ty chỉ mở được trong mạng siêu thị: app giao từng yêu cầu, máy này gọi thay rồi trả nguyên kết quả. Chỉ gọi đúng cloud.tgdd.vn */
let dangQt = false;
async function docLink(v) {
  if (dangQt) return; dangQt = true;
  try {
    const c = await cauHinh(), gui = async b => { const r = await fetch(c.goc + '/api/cvql/qt', { method: 'POST', signal: AbortSignal.timeout(60000), headers: { 'Content-Type': 'application/json', 'X-Cvql-Key': c.ma }, body: JSON.stringify(b) }); if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json()).qt; };
    for (let n = 0; v && n < 150; n++) {
      const k = { id: v.id, b: v.b };
      try {
        if (new URL(v.url).origin !== 'https://cloud.tgdd.vn') throw new Error('Địa chỉ lạ');
        const r = await fetch(v.url, { method: v.method, headers: v.headers, body: v.body, credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(60000) }); k.st = r.status;
        if (v.tep && r.ok) {
          const d = new Uint8Array(await r.arrayBuffer()), M = 600000, tong = Math.max(1, Math.ceil(d.length / M));
          for (let i = 0; i < tong; i++) { let s = ''; for (let j = i * M, het = Math.min(d.length, j + M); j < het; j += 8190) s += String.fromCharCode(...d.subarray(j, Math.min(het, j + 8190))); v = await gui({ ...k, manh: i, tong, du: btoa(s) }); }
          continue;
        }
        k.txt = (await r.text()).slice(0, 900000);
      } catch (e) { k.loi = e.message; }
      v = await gui(k);
    }
  } catch (e) { console.warn('[58250] quy trình', e.message); }
  dangQt = false;
}
async function motNhip() {
  const m = await may(), c = await cauHinh(), quyen = await coQuyen(), tt = await layP('tt', {}), dn = await lay('dn', 0), az = await layP('az', null);
  let doi = []; khoa = khoa.then(async () => { doi = await layP('doi', []); await P.set({ doi: [] }); }); await khoa;
  const rev = await lay('rev', 0), g = doi.length ? await L.get(doi.map(k => 'g:' + k)) : {}, day = {};
  doi.forEach(k => { if (g['g:' + k] !== undefined) day[k] = g['g:' + k]; });
  const nm = await lay('g:mayNhip', {}), viec = (await lay('g:mayViec', '')) || '', ban = !!(await lay('g:cv_chain', null)) || !!viec;
  const sn = !!(await cuaSo()) && ((await lay('dnh', {})).l || {}).s === 1;   // đã mở sẵn và vào được Điều phối: được giao tay thì nhận
  let r;
  try {
    const x = await fetch(c.goc + '/api/cvql/may', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', 'X-Cvql-Key': c.ma },
      body: JSON.stringify({ id: m.id, ten: m.ten, mo: m.mo && quyen ? 1 : 0, dn: dn ? 1 : 0, ban: ban ? 1 : 0, sn: sn ? 1 : 0, ml: 1, qt: 1, dk: az && Date.now() - az.at < 300000 ? '' : Object.entries(await lay('dnh', {})).filter(x => !x[1].s && x[0] !== 'l').map(x => x[0]).join(''), nho: await layP('nho', ''), pb: PB, t: tt.lam ? nm.t || viec : '', day, rev, moiHet: m.moiHet ? 1 : 0 }) });
    r = await x.json(); if (!x.ok) throw new Error(r.error || 'HTTP ' + x.status);
  } catch (e) {
    // Mất mạng: sau 100 giây tự ngưng, vì app sẽ cho máy khác thay ở giây 150
    if (tt.lam && Date.now() - (tt.ok || 0) > 100000) { await ngung(); tt.lam = false; }
    khoa = khoa.then(async () => P.set({ doi: [...new Set(doi.concat(await layP('doi', [])))], tt })); await khoa;
    throw new Error('Chưa kết nối được app: ' + e.message);
  }
  if (r.qt) docLink(r.qt);
  await P.remove('nho');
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
  if (quyen) await moMail(!!r.ml).catch(() => 0);
  const sau = { ...tt, loi: '', ok: Date.now(), at: Date.now(), lam: !!r.lam, sap: !!r.sap, san: !!r.san, quyen, nap: r.nap || 0, tl: r.tl || null, chu: r.chu || null, giao: r.giao || null, may: r.may || [], voMoi: r.vo && r.vo !== PB ? r.vo : '' };
  await P.set({ tt: sau });
  if (r.lam && r.san && quyen) {
    const tao = await layP('tao', 0), chet = tao && Date.now() - Math.max(tao, nm.at || 0) > 180000;   // trang đứng im 3 phút thì tải lại
    const thu = dn && Date.now() - Math.max(tao, dn) > 600000, dang = az && az.hien && Date.now() - az.at < 900000;   // chưa đăng nhập: 10 phút thử lại; đang đăng nhập dở thì đừng chuyển trang
    await chay(!!r.xc, !tt.lam || (!dang && (moi || chet || thu)), !!r.ph && !dang);   // vừa nhận máy: tải lại để tab Điều phối thành tab làm việc
    if (!dang && !ban) await xemTruoc(sau.tl);
  } else if (r.sap && r.san && quyen) {   // chủ máy sắp vào ca: mở sẵn, đăng nhập sẵn, chưa làm gì
    const dang = az && az.hien && Date.now() - az.at < 900000; await chay(false, !!tt.lam || (!dang && dn && Date.now() - Math.max(await layP('tao', 0), dn) > 600000));
  } else await ngung();
  if ((r.lam || r.sap) && r.san && quyen) hoiDn(ban).catch(() => 0);
}
chrome.storage.onChanged.addListener(async (c, vung) => {
  if (vung !== 'local') return; const ds = []; let gap = false;
  for (const kk in c) {
    if (!kk.startsWith('g:')) continue; const k = kk.slice(2); if (k === 'cv_chain' && !c[kk].newValue) lanLuot(() => dongTab('tabT')); if (RIENG.test(k)) continue;
    if (keo.get(k) === JSON.stringify(c[kk].newValue)) { keo.delete(k); continue; }
    if (JSON.stringify(c[kk].newValue) === JSON.stringify(c[kk].oldValue)) continue;
    ds.push(k); if (k === 'running' || k === 'unList' || (k === 'mayLenh' && (c[kk].newValue || []).length)) gap = true;
  }
  if (!ds.length) return;
  khoa = khoa.then(async () => { const cu = await layP('doi', []); await P.set({ doi: [...new Set(cu.concat(ds))] }); }); await khoa;
  if (gap) { clearTimeout(henGap); henGap = setTimeout(nhip, 700); }
});

async function huyHieu() {
  const tt = await layP('tt', {}), dn = await lay('dn', 0), un = await lay('g:unSeen', {}), dry = await lay('g:dryRun', false), chay = await lay('g:running', false);
  let t = '', mau = '#0B1B3F', chu = '58250 - AI';
  if (dn || Object.values(await lay('dnh', {})).some(x => !x.s)) { t = '!'; mau = '#DC2626'; chu = 'Cần đăng nhập MWG'; }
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
/** Tab này là tab nào của máy: '' = tab của người dùng */
async function laTab(s) { if (!s || !s.tab) return ''; const d = await P.get([...TAB, 'tabT', 'tabL', 'tabP', 'tabMail']); return Object.keys(d).find(k => d[k] === s.tab.id) || ''; }
async function trang(m, s) {
  const tt = await layP('tt', {}), k = await laTab(s), v = Object.keys(VIEC).find(x => VIEC[x][0] === k);
  if (k === 'tab') {
    if (/^authkey\./.test(m.host)) { await P.set({ auth: Date.now() }); setTimeout(ktDn, 25000); } else await P.remove('auth');
  }
  return { san: !!tt.san || (await lay('rev', 0)) > 0, vai: k === 'tab' ? (tt.lam ? 'may' : 'xem') : k === 'tabL' ? 'lich' : k === 'tabP' ? 'phep' : k === 'tabMail' ? 'mail' : v ? 'viec:' + v : 'xem', ten: (await may()).ten, id: (await may()).id };
}
/** Kết quả khám trang Điều phối */
async function kham(m) {
  const c = await cauHinh(), bao = x => fetch(c.goc + '/api/cvql/may', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Cvql-Key': c.ma }, body: JSON.stringify({ kham: { ...x, ok: m.ok ? 1 : 0, pb: PB, cr: (navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1] } }) }).catch(() => 0);
  if (m.ok) { if (!((await layP('kham', {})).ok)) await bao(m.d); await P.set({ kham: { ok: 1, at: Date.now() }, khamLan: 0 });
    // Lượt quét gần nhất bị hỏng vì trang chưa nạp: nay nạp được thì quét lại ngay, không đợi tới giờ sau
    const cuoi = (await lay('g:logs', [])).find(x => /\|(gan|un)\]/.test(x)) || '';
    if (/Lỗi quét|Không kiểm tra được/.test(cuoi) && await lay('g:running', false) && Date.now() - (await layP('quetLai', 0)) > 600000) { await P.set({ quetLai: Date.now() }); await lenh('now'); }
    return; }
  const lan = (await layP('khamLan', 0)) + 1; await P.set({ kham: { ok: 0, at: Date.now() }, khamLan: lan });
  if (lan < 4) await bao({ ...m.d, lan });
  if (lan < 3) await lanLuot(() => vaoTrang('tab', DP));   // nạp hỏng thì tải lại, tối đa 2 lần; sau đó script tự thử lại theo nhịp quét
}

/* ---------- đăng nhập ---------- */
const ngayNay = () => new Date().toLocaleDateString('sv');
/** Trang báo còn đăng nhập (s 1) hay đang đứng ở trang đăng nhập (s 0). Chỉ tin tab của máy: accounting giữ đăng nhập theo từng tab */
async function dnh(m, s) {
  const k = await laTab(s), h = THU.find(x => NOI[x][0] === k) || (VIEC.maycu[0] === k || k === 'tabP' ? 'c' : VIEC.ltvs[0] === k ? 'o' : ''), d = await lay('dnh', {});
  if (!h) {   // người dùng vừa đăng nhập ở tab thường: cho tab của máy vào lại
    if (m.s && m.h === 'l' && !(await cuaSo())) await L.set({ dn: 0 });
    if (m.s && m.h !== 'k' && d[m.h] && !d[m.h].s) await lanLuot(() => vaoTrang(...NOI[m.h])); return;
  }
  if (m.s && m.h !== h) return;
  const cu = await suaDn(x => { const c = x[h]; x[h] = { s: m.s, at: Date.now() }; return c; }), a = await layP('az', null); if (h === 'l' && m.s) await L.set({ dn: 0 });
  if (cu && !cu.s && m.s) { if (a) await P.set({ az: { ...a, moc: Date.now() } }); await lamBu(h); }
  if (!m.s && cu && !cu.s && await layP('ktr' + h, 0) > Date.now() - 60000) await P.set({ nho: (await layP('nho', '')) + h });   // xem trước giờ làm mà vẫn chưa đăng nhập: nhắc điện thoại lần nữa
  if (a) await tiepAz(); else if (!cu && !m.s) { const t = await layP('tt', {}); if (t.lam || t.sap) await az(); }   // máy vừa mở mà còn thiếu: đăng nhập đủ ngay từ đầu
  if (!cu || cu.s !== m.s) nhip();
}
/** Nơi nào chưa báo về thì hỏi lại tab đó; tab không trả lời (mạng chớp, trang hỏng) thì cho vào lại trang */
async function hoiDn(ban) {
  const d = await lay('dnh', {});
  for (const h of THU) {
    if (d[h]) continue; const [k, url] = NOI[h], t = await mayTab(k), cach = Date.now() - (await layP('nav' + k, 0)); if (!t || cach < 10000) continue;
    const x = await chrome.tabs.sendMessage(t.id, { t: 'dnh?' }).catch(() => null);
    if (x && x.h === h) await dnh(x, { tab: t }); else if (!ban && cach > 45000) await lanLuot(() => vaoTrang(k, url));
  }
}
/** Làm bù việc bị lỡ vì chưa đăng nhập */
async function lamBu(h) {
  const ch = await lay('g:cv_chain', null), lo = [];
  if (h === 'o' && !(((await lay('g:phanca', {})).days || {})[ngayNay()] || []).length) await lenh('pc');
  for (const x of h === 'k' ? ['tien'] : h === 'c' ? ['cong', 'maycu'] : []) { const r = await lay('g:cv_report_' + x, null); if (r && r.login && r.date === ngayNay() && !(ch && ch.keys.includes(x))) lo.push(x); }
  if (lo.length) await lenh('cv', { keys: lo, params: null });
}
/** Đăng nhập lần lượt đủ 4 nơi trong cửa sổ của máy, xong hết mới thu nhỏ. bd = đủ rồi thì bắt đầu gán đơn */
async function az(bd) {
  if (!(await cuaSo())) await nhip();
  await P.set({ az: { at: Date.now(), bd: bd ? 1 : 0, moc: 0, hien: 0 } }); await tiepAz();
}
async function tiepAz() {
  const a = await layP('az', null), d = await lay('dnh', {}), w = await cuaSo(); if (!a || !w) return;
  const h = THU.find(x => d[x] && !d[x].s);
  if (!h) {
    if (THU.some(x => !d[x])) return;   // còn nơi chưa báo về
    await P.remove('az'); const t = await mayTab(); if (t) await chrome.tabs.update(t.id, { active: true }).catch(() => 0);
    if (a.hien) await thuNho(w.id); if (a.bd) await lenh('start', 'du'); return nhip();
  }
  const t = await mayTab(NOI[h][0]); if (!t) return;
  if (!a.hien) { await P.set({ az: { ...a, hien: 1 } }); await chrome.windows.update(w.id, { state: 'normal', focused: true }).catch(() => 0); await chrome.windows.update(w.id, { width: 1100, height: 820 }).catch(() => 0); }
  await chrome.tabs.update(t.id, { active: true });
  if (a.moc > d[h].at) { await quenDn(h); await lanLuot(() => vaoTrang(...NOI[h])); }   // vừa đăng nhập nơi khác: có khi nơi này vào được luôn
}
/** 15 phút trước mỗi việc: vào lại đúng trang đó xem còn đăng nhập không, còn kịp báo người đăng nhập */
async function xemTruoc(tl) {
  const n = new Date(), p = n.getHours() * 60 + n.getMinutes(), so = s => { const m = /^\s*(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : -99; }, cf = await lay('g:cv_cfg', {}), V = [];
  ((tl || {}).quy || []).forEach(q => V.push([so(q.g), 'k']));
  if (cf.autoOn !== false) ['c', 'k'].forEach(h => V.push([so(cf.autoTime || '21:00'), h]));
  if (await lay('g:usePC', true)) String(await lay('g:pcTimes', '08:00, 15:30')).split(',').forEach(x => V.push([so(x), 'o']));
  for (const h of ['o', 'c', 'k']) if (V.some(x => x[1] === h && p >= x[0] - 15 && p < x[0] - 2) && Date.now() - (await layP('ktr' + h, 0)) > 14 * 60000) { await P.set({ ['ktr' + h]: Date.now() }); await lanLuot(() => vaoTrang(...NOI[h])); }
}
/** Máy chạy đứng ở trang đăng nhập quá 25 giây = hết phiên */
async function ktDn() { const a = await layP('auth', 0); if (a && Date.now() - a >= 24000 && !(await lay('dn', 0))) { await L.set({ dn: Date.now() }); nhip(); } }
async function lenh(t, a) {
  if (t === 'start' && a !== 'du' && (await layP('tt', {})).lam) { const d = await lay('dnh', {}); if (THU.some(h => !(d[h] && d[h].s))) return az(true); }   // đăng nhập đủ mới bắt đầu
  if (t === 'stop') await L.set({ 'g:running': false, 'g:pendingScan': false });
  else { const q = (await lay('g:mayLenh', [])).filter(x => Date.now() - x.at < 300000); await L.set({ 'g:mayLenh': q.concat({ id: crypto.randomUUID().slice(0, 8), t, a: a === 'du' ? null : a || null, at: Date.now() }) }); }
}
chrome.runtime.onMessage.addListener((m, s, tra) => {
  const V = {
    trang: () => trang(m, s), kham: () => kham(m), dnh: () => dnh(m, s), az: () => az(), lam: () => lamViec(m.ds), xhr: () => goiMang(m.o), goi: async () => nhip(), lenh: () => lenh(m.x), nhip: () => nhip(),
    tm: async () => { const c = await cauHinh(); await chrome.tabs.create({ url: c.goc + '/api/cvql/s/' + c.ma + '/cvql.user.js' }); },
    mo: async () => { if (/^https:\/\//.test(m.url)) await chrome.tabs.create({ url: m.url }); },
    app: () => app(m.b),
    giao: async () => { const r = await app({ giao: m.id }); if (!r.error) { await P.set({ tt: { ...(await layP('tt', {})), may: r.may, giao: m.id ? { den: m.id, het: 1440 } : null } }); nhip(); } return r; },
    dat: async () => { await L.set({ may: { ...(await may()), ...m.may } }); await nhip(); },
    chinh: async () => { const c = await cauHinh(); await fetch(c.goc + '/api/cvql/may', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Cvql-Key': c.ma }, body: JSON.stringify({ chinh: (await may()).id }) }); await nhip(); },
  };
  if (!V[m.t]) return;
  V[m.t]().then(r => tra(r || { ok: 1 }), e => tra({ loi: e.message })); return true;
});
const batDau = () => { chrome.alarms.create('nhip', { periodInMinutes: 0.5 }); nhip(); };
chrome.alarms.onAlarm.addListener(async () => { await ktDn(); nhip(); });
chrome.runtime.onStartup.addListener(async () => { await L.set({ dn: 0 }); await lanLuot(() => donCua().catch(() => 0)); batDau(); });
chrome.runtime.onInstalled.addListener(async () => { await lanLuot(() => donCua(true).catch(() => 0)); batDau(); const v = await lay('vuaLen'); if (v) { await L.remove('vuaLen'); await chrome.tabs.create({ url: chrome.runtime.getURL('capnhat.html') }); } });
chrome.alarms.get('nhip').then(a => { if (!a) batDau(); });
