/* Dashboard 1896 trong app 58250: thay các dịch vụ của trang Claude (window.claude.use) bằng API của app.
   db      → bảng D1 dash_doc qua /api/dash/sync (đọc, ~8 giây/lần) + /api/dash/write (chỉ ADMIN)
   sample  → Gemini đọc ảnh qua /api/dash/ai (key nằm ở máy chủ)
   mcp     → Google Drive (gửi bot LINE) qua /api/dash/drive
   assets  → ảnh giữ trên máy (blob), không tải lên đâu cả
   DASH.admin: true = ADMIN (thấy hết) · false = NV (chỉ số chung + của mình) · null = đang tải */
(function () {
  var LS = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var DASH = window.DASH = { admin: null, me: '', name: '', err: '' };
  function api(path, b) {
    return fetch(path, { method: b ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (LS('tok') || '') }, body: b ? JSON.stringify(b) : undefined })
      .then(function (r) { return r.json().catch(function () { return { error: 'Lỗi mạng (HTTP ' + r.status + ')' }; }).then(function (j) {
        if (!r.ok || j.error) { var e = new Error(j.error || ('HTTP ' + r.status)); e.status = r.status; e.code = r.status === 404 ? 'not_found' : ''; throw e; }
        return j;
      }); });
  }
  DASH.api = api;

  /* ---------- db giả lập (giống API của trang cũ) ---------- */
  var DOCS = new Map(), docL = new Map(), colL = new Map(), since = 0, ready = null;
  var clone = function (o) { return o == null ? undefined : JSON.parse(JSON.stringify(o)); };
  function snapDoc(p) { var d = DOCS.get(p); return { exists: d != null, id: p.split('/').slice(1).join('/'), data: function () { return clone(d); } }; }
  function snapCol(c) { var out = []; DOCS.forEach(function (_, p) { if (p.indexOf(c + '/') === 0) out.push(snapDoc(p)); }); return { docs: out }; }
  function fire(ch) {
    var cols = {};
    ch.forEach(function (p) { (docL.get(p) || []).forEach(function (cb) { try { cb(snapDoc(p)); } catch (e) { console.error(e); } }); cols[p.split('/')[0]] = 1; });
    Object.keys(cols).forEach(function (c) { (colL.get(c) || []).forEach(function (cb) { try { cb(snapCol(c)); } catch (e) { console.error(e); } }); });
  }
  function apply(list, full) {
    var ch = [], seen = {};
    list.forEach(function (x) {
      seen[x.p] = 1;
      var a = JSON.stringify(DOCS.has(x.p) ? DOCS.get(x.p) : null), b = JSON.stringify(x.d == null ? null : x.d);
      if (a === b) return;
      if (x.d == null) DOCS.delete(x.p); else DOCS.set(x.p, x.d);
      ch.push(x.p);
    });
    if (full) DOCS.forEach(function (_, p) { if (!seen[p]) { DOCS.delete(p); ch.push(p); } });
    if (ch.length) fire(ch);
  }
  var pending = 0;
  function sync() {
    if (pending) return Promise.resolve();   // đang ghi dở: đợi ghi xong mới đọc lại
    return api('/api/dash/sync' + (DASH.admin && since ? '?since=' + since : '')).then(function (j) {
      var first = DASH.admin === null;
      DASH.admin = !!j.admin; DASH.me = j.me || ''; DASH.name = j.name || ''; DASH.err = '';
      since = j.now - 5000;
      apply(j.docs || [], j.full);
      if (first && window.renderAll) try { renderAll(); } catch (e) { console.error(e); }
    }, function (e) { DASH.err = e.message; if (DASH.admin === null && window.renderAll) try { renderAll(); } catch (x) {} });
  }
  /* gom các lệnh ghi liền nhau thành 1 lần gửi */
  var Q = [], qT = null;
  function write(p, d) {
    if (d == null) DOCS.delete(p); else DOCS.set(p, clone(d));
    return new Promise(function (ok, no) {
      Q.push({ op: { p: p, d: d == null ? null : clone(d) }, ok: ok, no: no });
      if (!qT) qT = setTimeout(flush, 0);
    });
  }
  function flush() {
    qT = null; var b = Q.splice(0, 150); if (!b.length) return;
    pending++;
    api('/api/dash/write', { ops: b.map(function (x) { return x.op; }) })
      .then(function () { b.forEach(function (x) { x.ok(); }); }, function (e) { b.forEach(function (x) { x.no(e); }); })
      .then(function () { pending--; if (Q.length) flush(); });
  }
  function docRef(p) {
    return {
      set: function (d) { return write(p, d); },
      delete: function () { return write(p, null); },
      onSnapshot: function (cb) { if (!docL.has(p)) docL.set(p, []); docL.get(p).push(cb); setTimeout(function () { cb(snapDoc(p)); }, 0); return function () {}; }
    };
  }
  var db = {
    doc: docRef,
    collection: function (c) {
      return {
        doc: function (id) { return docRef(c + '/' + id); },
        onSnapshot: function (cb) { if (!colL.has(c)) colL.set(c, []); colL.get(c).push(cb); setTimeout(function () { cb(snapCol(c)); }, 0); return function () {}; }
      };
    }
  };

  /* ---------- đọc ảnh bằng Gemini ---------- */
  // Ảnh gửi Gemini: luôn đổi sang JPEG, rộng tối đa 2400px, ≤ 6 triệu điểm ảnh (chữ vẫn rõ, nhẹ hơn PNG nhiều lần).
  // File xuất hình (rộng hơn 1500px, chữ nhỏ so với khổ ảnh): gửi kèm 2–4 mảnh cắt ngang giữ nguyên cỡ để máy nhìn rõ từng số.
  // Mỗi ảnh chỉ đổi 1 lần (các lần đọc sau dùng lại).
  var B64 = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function fileB64(file) {
    if (B64 && B64.has(file)) return B64.get(file);
    var pr = new Promise(function (ok, no) {
      var rd = function (blob, mime) { var fr = new FileReader(); fr.onload = function () { ok({ data: String(fr.result).split(',')[1], mime: mime }); }; fr.onerror = no; fr.readAsDataURL(blob); };
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        var k = Math.min(1, 2400 / Math.max(w, 1), Math.sqrt(6e6 / Math.max(1, w * h))), cv = document.createElement('canvas');
        cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
        var manh = [], W = cv.width, H = cv.height;
        if (W > 1500) for (var n = Math.max(2, Math.min(4, Math.ceil(H / (W * 0.6)))), i = 0; i < n; i++) {
          var c = document.createElement('canvas'), y0 = Math.max(0, Math.round(H * i / n - H * 0.04)), y1 = Math.min(H, Math.round(H * (i + 1) / n + H * 0.04)); c.width = W; c.height = y1 - y0;
          c.getContext('2d').drawImage(cv, 0, y0, W, y1 - y0, 0, 0, W, y1 - y0); manh.push(c.toDataURL('image/jpeg', 0.88).split(',')[1]); c.width = 0;
        }
        var xong = ok; ok = function (r) { cv.width = 0; r.manh = manh; xong(r); };
        cv.toBlob(function (b) { if (b && (b.size < file.size || k < 1)) rd(b, 'image/jpeg'); else rd(file, file.type || 'image/png'); }, 'image/jpeg', 0.9);
      };
      img.onerror = function () { URL.revokeObjectURL(u); rd(file, file.type || 'image/png'); };
      img.src = u;
    });
    if (B64) B64.set(file, pr);
    return pr;
  }
  var sample = {
    json: function (prompt, o) {
      var f = o && o.images && o.images[0];
      return (f ? fileB64(f) : Promise.resolve(null)).then(function (b) {
        return api('/api/dash/ai', { prompt: prompt, img: b && b.data, mime: b && b.mime, lite: !!(o && o.lite), manh: b && !(o && o.lite) && b.manh && b.manh.length ? b.manh : undefined });
      }).then(function (j) { return j.r; });
    }
  };
  var assets = { upload: function (file) { return Promise.resolve({ url: URL.createObjectURL(file) }); } };
  var mcp = {
    callTool: function (server, tool, a) {
      if (server === 'Google Drive' && tool === 'create_file')
        return api('/api/dash/drive', { folder: a.parentId, name: a.title, mime: a.contentMimeType, b64: a.base64Content, text: a.textContent }).then(function (j) { return { payload: j }; });
      return Promise.reject(Object.assign(new Error('Chức năng này chưa có trong app'), { code: 'tool_error' }));
    }
  };

  window.claude = {
    use: function (name) {
      if (name === 'db') { if (!ready) ready = sync().then(function () { if (DASH.admin === null) throw new Error(DASH.err || 'Không tải được dữ liệu'); return db; }); return ready; }
      if (name === 'sample') return Promise.resolve(sample);
      if (name === 'assets') return Promise.resolve(assets);
      if (name === 'mcp') return Promise.resolve(mcp);
      return Promise.reject(new Error('không có'));   // downloads: trang tự mở ảnh to để nhấn giữ lưu
    }
  };
  setInterval(function () { if (!document.hidden && DASH.admin !== null) sync(); }, 8000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && DASH.admin !== null) sync(); });

  /* ---------- sáng / tối theo app ---------- */
  function appMode() {
    try { var t = parent !== window && parent.document.documentElement.getAttribute('data-theme'); if (t) return t === 'dark' ? 'dark' : 'light'; } catch (e) {}
    var v = LS('theme58'); if (v) return v === 'dark' ? 'dark' : 'light';
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-mode', appMode());
  try { if (parent !== window) new MutationObserver(function () { document.documentElement.setAttribute('data-mode', appMode()); }).observe(parent.document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (e) {}
})();
