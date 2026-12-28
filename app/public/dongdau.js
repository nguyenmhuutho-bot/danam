/* Đóng dòng giờ + tên lên ảnh nộp (Vệ sinh, Việc định kỳ), cùng kiểu với ảnh Cuối ca.
   Giờ lấy theo thứ tự: giờ chụp gốc ghi trong tệp ảnh (EXIF) → không có thì ghi rõ "Up", KHÔNG đoán là giờ chụp.
   DAU5.tem(file, chữ) → hàm vẽ (g, canvas) truyền cho compress(). */
(function () {
  'use strict';
  let lech = 0, luc = 0;   // máy chủ trừ điện thoại (ms), hỏi lại sau 10 phút
  async function gioMay() {
    if (!luc || Date.now() - luc > 6e5) {
      try {
        const c = new AbortController(), h = setTimeout(() => c.abort(), 3000), r = await fetch('/api/boot', { cache: 'no-store', signal: c.signal }); clearTimeout(h);
        const d = Date.parse(r.headers.get('date') || ''); if (d) { lech = Math.abs(d - Date.now()) > 3000 ? d - Date.now() : 0; luc = Date.now(); }
      } catch (e) {}
    }
    return Date.now() + lech;
  }
  /** Khối TIFF của EXIF bắt đầu ở byte p → 'YYYY-MM-DD HH:mm:ss' theo giờ Việt Nam, hoặc '' */
  function docTiff(v, p) {
    try {
      const le = v.getUint16(p) === 0x4949; if (!le && v.getUint16(p) !== 0x4D4D) return ''; if (v.getUint16(p + 2, le) !== 42) return '';
      const chu = (o) => { const n = v.getUint32(o + 4, le), q = n > 4 ? p + v.getUint32(o + 8, le) : o + 8; let s = ''; for (let i = 0; i < Math.min(n, 40); i++) { const c = v.getUint8(q + i); if (!c) break; s += String.fromCharCode(c); } return s; };
      const tim = (d, ma) => { const n = v.getUint16(d, le); for (let i = 0; i < Math.min(n, 200); i++) { const o = d + 2 + i * 12; if (v.getUint16(o, le) === ma) return o; } return 0; };
      const e = tim(p + v.getUint32(p + 4, le), 0x8769); if (!e) return '';   // chỉ nhận giờ chụp, bỏ 0x0132 (giờ sửa ảnh)
      const x = p + v.getUint32(e + 8, le);
      let o = tim(x, 0x9003), mui = 0x9011; if (!o) { o = tim(x, 0x9004); mui = 0x9012; } if (!o) return '';
      const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(chu(o)); if (!m || +m[1] < 2000) return '';
      const z = tim(x, mui), k = z ? /^([+-])(\d\d):(\d\d)/.exec(chu(z)) : null, ph = k ? (k[1] === '-' ? -1 : 1) * (+k[2] * 60 + +k[3]) : 420;
      const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) + (420 - ph) * 6e4;
      return isNaN(t) ? '' : new Date(t).toISOString().slice(0, 19).replace('T', ' ');
    } catch (e) { return ''; }
  }
  /** Tìm EXIF trong tệp JPEG, HEIC, WebP ("Exif\0\0" rồi tới TIFF) và PNG (khúc eXIf rồi tới TIFF) */
  function docGio(buf) {
    const b = new Uint8Array(buf), v = new DataView(buf), n = b.length - 12;
    for (let i = 0; i < n; i++) {
      if (b[i + 1] !== 0x58 && b[i + 1] !== 0x78) continue;
      const s = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
      if (s !== 'Exif' && s !== 'eXIf' && s !== 'EXIF') continue;
      for (const p of [4, 6, 8]) { const r = docTiff(v, i + p); if (r) return r; }
    }
    return '';
  }
  const vn = ms => new Date(ms + 7 * 36e5).toISOString().slice(0, 19).replace('T', ' '), ms = s => Date.parse(s.replace(' ', 'T') + '+07:00');
  const ghi = s => s.slice(11) + '  ' + s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
  /** → {a: dòng vàng, b: phần phụ, cu: ảnh chụp từ ngày khác} */
  function dongGio(goc, up) {
    if (goc && ms(goc) > up + 5 * 6e4) goc = '';   // giờ trong ảnh ở tương lai = đồng hồ máy chụp sai
    const u = vn(up); if (!goc) return { a: 'Up ' + ghi(u), b: 'ảnh không ghi giờ chụp', cu: false };
    const cu = goc.slice(0, 10) !== u.slice(0, 10);
    return { a: ghi(goc), b: cu || up - ms(goc) > 10 * 6e4 ? 'up ' + u.slice(11, 16) + (cu ? ' ' + u.slice(8, 10) + '/' + u.slice(5, 7) : '') : '', cu };
  }
  function ve(g, c, d, tem) {
    const s = Math.max(16, Math.round(Math.min(c.width, c.height * 1.2) / 34)), le = s * .6, rong = c.width - le * 2, F = ',sans-serif', f2 = '600 ' + Math.round(s * .82) + 'px "Be Vietnam Pro"' + F;
    g.font = f2; const L = ['']; tem.split(' ').forEach(w => { const t = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(t).width > rong && L[L.length - 1]) L.push(w); else L[L.length - 1] = t; });
    if (L.length > 2) { L.length = 2; while (L[1] && g.measureText(L[1] + '…').width > rong) L[1] = L[1].slice(0, -1); L[1] += '…'; }
    const cao = Math.round(s * (1.7 + 1.2 * L.length)), y = c.height - cao;
    g.fillStyle = 'rgba(11,27,63,.78)'; g.fillRect(0, y, c.width, cao); g.textBaseline = 'top'; g.textAlign = 'left';
    g.fillStyle = d.cu ? '#FF9C8F' : '#F5C330'; g.font = '800 ' + s + 'px "Be Vietnam Pro"' + F; g.fillText(d.a, le, y + s * .35, rong);
    const w = g.measureText(d.a).width; if (d.b && w + s < rong) { g.font = f2; g.fillText('(' + d.b + ')', le + w + s * .5, y + s * .47, rong - w - s * .5); }
    g.fillStyle = '#fff'; g.font = f2; L.forEach((t, i) => g.fillText(t, le, y + s * (1.6 + 1.2 * i), rong));
  }
  async function tem(file, chu) {
    let goc = ''; try { goc = docGio(await file.arrayBuffer()); } catch (e) {}
    const d = dongGio(goc, await gioMay());
    try { await Promise.all([document.fonts.load('800 20px "Be Vietnam Pro"', '0đ'), document.fonts.load('600 20px "Be Vietnam Pro"', 'ăạ')]); } catch (e) {}
    return (g, c) => ve(g, c, d, chu);
  }
  window.DAU5 = { tem, _t: { docGio, dongGio } };
})();
