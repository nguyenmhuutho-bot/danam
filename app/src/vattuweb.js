// Đồng bộ giá vật tư theo trang "Chính sách và bảng giá Dịch vụ - Vật tư - Vận chuyển" của dienmayxanh.com (4.48.0).
// Đọc mọi bảng giá trong trang, khớp từng dòng với bảng trong app rồi CHỈ đổi giá. Dòng không khớp chắc chắn, giá gõ lỗi hoặc lệch quá 3 lần thì giữ giá cũ và báo lại.
const kd = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const chu = h => String(h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&Oslash;|&#216;/g, 'Ø').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).normalize('NFC').replace(/\s+/g, ' ').trim();
const NHOM = [['ln', /loc nuoc/], ['nn', /nuoc nong/], ['ml', /may lanh|dieu hoa/], ['mg', /may giat/], ['tv', /tivi|ti vi|khung treo/], ['qt', /quat tran/], ['ba', /bep/]];
const nhomOf = t => { let k = '', at = -1; for (const [n, r] of NHOM) { for (const m of kd(t).matchAll(new RegExp(r.source, 'g'))) if (m.index > at) { at = m.index; k = n; } } return k; };

/** Trang web → [{ nhom, dau: [ô đầu bảng], dong: [[ô…]] }], ô gộp dòng (rowspan) được chép xuống các dòng dưới */
export function docBang(html) {
  const h = String(html || '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' '), out = []; let prev = 0, truoc = '';
  for (const m of h.matchAll(/<table\b[\s\S]*?<\/table>/gi)) {
    const giua = h.slice(Math.max(prev, m.index - 6000), m.index); prev = m.index + m[0].length;
    const H = [...giua.matchAll(/<h[2-5]\b[^>]*>([\s\S]*?)<\/h[2-5]>/gi)].map(x => chu(x[1])), G = [], giu = [];
    for (const r of m[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const d = []; let c = 0; const nap = () => { while (giu[c] && giu[c].n > 0) { d[c] = giu[c].t; giu[c].n--; c++; } }; nap();
      for (const x of r[1].matchAll(/<(td|th)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
        const so = a => +((new RegExp(a + '\\s*=\\s*["\']?(\\d+)', 'i').exec(x[2]) || [])[1] || 1), t = chu(x[3]), rs = so('rowspan'), cs = Math.min(12, so('colspan'));
        for (let i = 0; i < cs; i++) { d[c] = i ? '' : t; giu[c] = { t: i ? '' : t, n: rs - 1 }; c++; } nap();
      }
      if (d.some(Boolean)) G.push([...d].map(x => x || ''));
    }
    if (!G.length) continue;
    const nhom = [...H].reverse().map(nhomOf).find(Boolean) || nhomOf(G[0].join(' ')) || nhomOf(chu(giua).slice(-500)) || (H.length ? '' : truoc); truoc = nhom;
    out.push({ nhom, tieu: H[H.length - 1] || '', dau: G[0], dong: G });
  }
  return out;
}
/** "252.000 đ/mét" → 252000 · gõ lỗi ("250,0000") hoặc không có giá → 0 */
export function giaOf(t) { const m = /\d[\d.,]*/.exec(String(t || '').replace(/[.,](?=\s|$)/g, '')); if (!m) return 0; const s = m[0].replace(/[.,]+$/, ''); return /^\d{1,3}([.,]\d{3})+$/.test(s) || /^\d{4,8}$/.test(s) ? +s.replace(/\D/g, '') : 0; }
/** Mọi dòng có giá: [{ nhom, ten, g }] */
export function docGia(html) {
  const R = [];
  for (const b of docBang(html)) {
    const cot = b.dau.findIndex(x => /don gia|muc gia|gia ban|chi phi|^gia$|^phi$/.test(kd(x)));
    for (const d of b.dong) {
      let i = cot >= 0 ? cot : d.findIndex((x, j) => j && giaOf(x) >= 1000); if (i < 1) continue;
      const g = giaOf(d[i]), ten = [...new Set(d.slice(0, i).filter(Boolean))].join(' · '); if (!ten || d === b.dau || !/\d/.test(d[i])) continue;
      R.push({ nhom: b.nhom, ten, g: g >= 1000 && g < 1e8 ? g : 0, tho: d[i] });
    }
  }
  return R;
}
const tu = s => [...new Set(kd(s).replace(/ø|phi(?= ?\d)/g, ' ').replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)\s*(kg|cm|mm|inch|tac)\b/g, '$1 $2').replace(/\/(?!\d)|(?<!\d)\//g, ' ').split(/[^a-z0-9/.]+/).map(x => x.replace(/^\.+|\.+$/g, '')).filter(x => x && !/^(cua|cho|va|bo|day|mm|do)$/.test(x) || x === 'day'))];
const CHAT = /^(nhua|thau|inox|son)$/;
/** Khớp bảng trong app với các dòng trên web, mỗi dòng web dùng 1 lần → [chỉ số dòng web hoặc -1] */
export function ghep(cu, web) {
  const W = web.map(w => tu(w.ten)), cap = [];
  cu.forEach((r, i) => {
    const A = tu(r.n), can = A.filter(x => /\d/.test(x) || CHAT.test(x));
    W.forEach((B, j) => { if (can.some(x => B.indexOf(x) < 0)) return; const c = A.filter(x => B.indexOf(x) >= 0).length, p = c / A.length; if (p < .7) return; const du = B.filter(x => /\d/.test(x) && A.indexOf(x) < 0).length; cap.push([p + c / (A.length + B.length - c) - du * .06, i, j]); });
  });
  const ra = cu.map(() => -1), dung = new Set(); cap.sort((a, b) => b[0] - a[0]).forEach(([, i, j]) => { if (ra[i] < 0 && !dung.has(j)) { ra[i] = j; dung.add(j); } }); return ra;
}
/** ds = bảng đang dùng → { ds mới, doi: [{t,n,cu,moi}], giu: [{t,n,vi}], them: [{k,n,g}], hong: [tên nhóm không đọc được], ngay } */
export function dongBo(ds, html) {
  const W = docGia(html), K = { doi: [], giu: [], them: [], hong: [], khop: 0, tong: 0 };
  K.ngay = (/cập nhật (?:vào )?ngày (\d{2}\/\d{2}\/\d{4}) và/i.exec(chu(html)) || /cập nhật (?:vào )?ngày (\d{2}\/\d{2}\/\d{4})/i.exec(chu(html)) || [])[1] || '';
  K.ds = ds.map(v => {
    const w = W.filter(x => x.nhom === v.k), g = ghep(v.d, w), n = g.filter(j => j >= 0).length; K.tong += v.d.length;
    if (v.d.length && n < v.d.length * .6) { K.hong.push(v.t); return v; } K.khop += n;
    const d = v.d.map((r, i) => {
      const x = g[i] < 0 ? null : w[g[i]]; if (!x) { K.giu.push({ t: v.t, n: r.n, vi: 'không thấy trên trang' }); return r; }
      if (!x.g) { K.giu.push({ t: v.t, n: r.n, vi: 'trang ghi giá lỗi: ' + x.tho.slice(0, 30) }); return r; } if (x.g === r.g) return r;
      if (x.g > r.g * 3 || x.g < r.g / 3) { K.giu.push({ t: v.t, n: r.n, vi: 'giá lệch quá nhiều: ' + x.tho.slice(0, 30) }); return r; }
      K.doi.push({ t: v.t, n: r.n, cu: r.g, moi: x.g }); return Object.assign({}, r, { g: x.g });
    });
    const co = new Set(g.filter(j => j >= 0)), giaCo = new Set([...co].map(j => w[j].ten.split(' · ')[0] + w[j].g));
    w.forEach((x, j) => { if (x.g && !co.has(j) && !/^dat (tu )?\d/.test(kd(x.ten)) /* bảng giá vệ sinh máy, không phải vật tư */ && !giaCo.has(x.ten.split(' · ')[0] + x.g)) K.them.push({ k: v.k, n: x.ten.slice(0, 120), g: x.g }); });
    return Object.assign({}, v, { d });
  });
  return K;
}
