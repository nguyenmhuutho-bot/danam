/* Sửa file .xlsx ngay trên máy, giữ nguyên khung (window.KHX, dùng cho Kế hoạch tháng 4.61.0). Chỉ thay nội dung ô, gộp ô, tên trang tính; màu, viền, độ rộng cột, trang tính khác giữ y như file gốc.
   KHX.mo(bytes) → sách; KHX.coHoi(sách, thang, d) · KHX.taiNguyen(sách, d) ghi kế hoạch vào đúng ô và trả danh sách thay đổi; sách.luu() → bytes. Chạy được cả trong Node để thử (app/tools/thu-kehoach.mjs). */
(function (G) {
  'use strict';
  const td = new TextDecoder(), te = new TextEncoder();
  const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
  const cot = s => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0), chu = n => { let s = ''; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; };
  const tach = r => { const m = /^([A-Z]+)(\d+)$/.exec(r); return [cot(m[1]), +m[2]]; };
  const chay = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
  let BANG; const crc = b => { if (!BANG) BANG = Array.from({ length: 256 }, (x, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }); let c = ~0; for (let i = 0; i < b.length; i++) c = BANG[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };

  /* ---------- zip: mục nào không sửa thì chép nguyên phần đã nén ---------- */
  function docZip(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), L = []; let e = b.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('File trên Drive không phải Excel.');
    let p = v.getUint32(e + 16, true);
    for (let n = v.getUint16(e + 10, true); n > 0; n--) {
      const o = { cach: v.getUint16(p + 10, true), crc: v.getUint32(p + 16, true), nen: v.getUint32(p + 20, true), goc: v.getUint32(p + 24, true) }, a = v.getUint16(p + 28, true), x = v.getUint16(p + 30, true), c = v.getUint16(p + 32, true), h = v.getUint32(p + 42, true);
      o.ten = td.decode(b.subarray(p + 46, p + 46 + a)); const d = h + 30 + v.getUint16(h + 26, true) + v.getUint16(h + 28, true); o.b = b.subarray(d, d + o.nen); L.push(o); p += 46 + a + x + c;
    }
    return L;
  }
  function ghiZip(L) {
    const P = [], C = []; let off = 0;
    L.forEach(o => {
      const t = te.encode(o.ten), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(8, o.cach, true); h.setUint16(12, 33, true); h.setUint32(14, o.crc, true); h.setUint32(18, o.b.length, true); h.setUint32(22, o.goc, true); h.setUint16(26, t.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(10, o.cach, true); c.setUint16(14, 33, true); c.setUint32(16, o.crc, true); c.setUint32(20, o.b.length, true); c.setUint32(24, o.goc, true); c.setUint16(28, t.length, true); c.setUint32(42, off, true);
      P.push(new Uint8Array(h.buffer), t, o.b); C.push(new Uint8Array(c.buffer), t); off += 30 + t.length + o.b.length;
    });
    const cd = C.reduce((a, x) => a + x.length, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, L.length, true); z.setUint16(10, L.length, true); z.setUint32(12, cd, true); z.setUint32(16, off, true);
    const A = P.concat(C, [new Uint8Array(z.buffer)]), r = new Uint8Array(A.reduce((a, x) => a + x.length, 0)); let i = 0; A.forEach(x => { r.set(x, i); i += x.length; }); return r;
  }

  /* ---------- trang tính ---------- */
  class Trang {
    constructor(xml, sst) {
      const a = xml.indexOf('<sheetData>') + 11, z = xml.lastIndexOf('</sheetData>'); if (a < 11 || z < 0) throw new Error('Không đọc được trang tính.');
      this.dau = xml.slice(0, a); this.cuoi = xml.slice(z); this.sst = sst; this.R = new Map(); this.sua = [];
      let i = a; while (i < z) { const p = xml.indexOf('<row ', i); if (p < 0 || p >= z) break; const g = xml.indexOf('>', p), tu = xml[g - 1] === '/', q = tu ? g + 1 : xml.indexOf('</row>', g) + 6, at = xml.slice(p + 4, tu ? g - 1 : g); this.R.set(+/ r="(\d+)"/.exec(at)[1], { at: at.replace(/ r="\d+"/, ''), x: tu ? '' : xml.slice(g + 1, q - 6), C: null }); i = q; }
    }
    dong(r) {
      let o = this.R.get(r); if (!o) { o = { at: '', x: '', C: new Map() }; this.R.set(r, o); }
      if (!o.C) { o.C = new Map(); for (const m of o.x.matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) { const k = /r="([A-Z]+)\d+"/.exec(m[1])[1], s = /(?:^| )s="(\d+)"/.exec(m[1]), t = /(?:^| )t="(\w+)"/.exec(m[1]); o.C.set(cot(k), { s: s ? s[1] : '', t: t ? t[1] : '', v: m[2] || '' }); } }
      return o;
    }
    o(ref) { const [c, r] = tach(ref), d = this.dong(r); if (!d.C.has(c)) d.C.set(c, { s: '', t: '', v: '' }); return d.C.get(c); }
    /** Chữ đang có trong ô (số thì ra số) */
    lay(ref) {
      const [c, r] = tach(ref), d = this.R.has(r) && this.dong(r).C.get(c); if (!d) return '';
      if (d.t === 'inlineStr') return [...d.v.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(m => un(m[1])).join('');
      const v = /<v>([\s\S]*?)<\/v>/.exec(d.v); if (!v) return ''; return d.t === 's' ? this.sst[+v[1]] || '' : d.t === 'str' ? un(v[1]) : +v[1];
    }
    /** Đặt giá trị, giữ định dạng ô. v: chữ | số | {f: công thức, v} | '' = để trống. nh = tên ô để báo thay đổi (null = không báo) */
    dat(ref, v, nh, s) {
      const o = this.o(ref), cu = this.lay(ref), moi = v && typeof v === 'object' ? v.v : v == null ? '' : v; if (s != null) o.s = String(s);
      if (nh !== null && String(cu).replace(/\s+/g, ' ').trim() !== String(moi).replace(/\s+/g, ' ').trim()) this.sua.push({ o: ref, nh: nh || '', cu, moi });
      if (v && typeof v === 'object') { o.t = typeof v.v === 'string' ? 'str' : ''; o.v = '<f>' + esc(v.f) + '</f><v>' + esc(v.v) + '</v>'; }
      else if (moi === '') { o.t = ''; o.v = ''; } else if (typeof v === 'number') { o.t = ''; o.v = '<v>' + v + '</v>'; }
      else { o.t = 'inlineStr'; o.v = '<is><t xml:space="preserve">' + esc(moi) + '</t></is>'; }
    }
    /** Dòng `den` lấy khung (định dạng, độ cao) của dòng mẫu, để trống nội dung */
    khung(mau, den) { const m = typeof mau === 'number' ? this.chup(mau) : mau; this.R.set(den, { at: m.at, x: '', C: new Map([...m.C].map(([k, c]) => [k, { s: c.s, t: '', v: '' }])) }); }
    chup(r) { const d = this.dong(r); return { at: d.at, C: new Map([...d.C].map(([k, c]) => [k, Object.assign({}, c)])) }; }
    cao(r, h) { const d = this.dong(r); d.at = d.at.replace(/ (?:ht|customHeight)="[^"]*"/g, '') + (h ? ' ht="' + h + '" customHeight="1"' : ''); }
    get gop() { return [...this.cuoi.matchAll(/<mergeCell ref="([^"]+)"\/>/g)].map(m => m[1]); }
    set gop(L) { const x = L.length ? '<mergeCells count="' + L.length + '">' + L.map(r => '<mergeCell ref="' + r + '"/>').join('') + '</mergeCells>' : ''; this.cuoi = /<mergeCells/.test(this.cuoi) ? this.cuoi.replace(/<mergeCells[\s\S]*?<\/mergeCells>/, x) : this.cuoi.replace('</sheetData>', '</sheetData>' + x); }
    xml() {
      return this.dau + [...this.R.keys()].sort((a, b) => a - b).map(r => { const d = this.R.get(r); return '<row r="' + r + '"' + d.at + '>' + (!d.C ? d.x : [...d.C.keys()].sort((a, b) => a - b).map(k => { const c = d.C.get(k); return !c.s && !c.v ? '' : '<c r="' + chu(k) + r + '"' + (c.s ? ' s="' + c.s + '"' : '') + (c.t ? ' t="' + c.t + '"' : '') + (c.v ? '>' + c.v + '</c>' : '/>'); }).join('')) + '</row>'; }).join('') + this.cuoi;
    }
  }

  async function mo(bytes) {
    const L = docZip(bytes), T = {}, tim = t => L.find(x => x.ten === t), doc = async t => { const x = tim(t); if (!x) return ''; return td.decode(x.cach === 8 ? await chay(x.b, DecompressionStream) : x.b); };
    let wb = await doc('xl/workbook.xml'), st = await doc('xl/styles.xml'); const st0 = st, wb0 = wb, rel = {};
    const kv = (x, k) => { const m = new RegExp('(?:^|\\s)' + k + '="([^"]*)"').exec(x); return m ? un(m[1]) : ''; };
    for (const m of (await doc('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship\s([^>]*?)\/?>/g)) rel[kv(m[1], 'Id')] = kv(m[1], 'Target').replace(/^\/?(xl\/)?/, 'xl/');
    const sst = [...(await doc('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => [...m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => un(x[1])).join(''));
    const ds = [...wb.matchAll(/<sheet\s([^>]*?)\/>/g)].map(m => ({ ten: kv(m[1], 'name'), f: rel[kv(m[1], 'r:id')] }));
    const thay = {};
    const S = {
      ds: ds.map(x => x.ten),
      async trang(re) { const x = ds.find(y => re.test(y.ten.normalize('NFC'))); if (!x) throw new Error('File trên Drive thiếu trang tính "' + re.source.replace(/\W+/g, ' ').trim() + '".'); if (!T[x.f]) { T[x.f] = new Trang(await doc(x.f), sst); T[x.f].f = x.f; T[x.f].ten = x.ten; } return T[x.f]; },
      doiTen(t, moi) { const cu = esc(t.ten); if (t.ten === moi) return; if (ds.some(x => x.ten === moi)) throw new Error('File đã có trang tính "' + moi + '".'); wb = wb.split('name="' + cu + '"').join('name="' + esc(moi) + '"').split("'" + cu + "'!").join("'" + esc(moi) + "'!"); ds.find(x => x.ten === t.ten).ten = moi; t.sua.push({ o: '', nh: 'Tên trang tính', cu: t.ten, moi }); t.ten = moi; },
      /** Kiểu ô mới dựa trên kiểu s: đổi nền, màu chữ, đậm. Có sẵn kiểu y hệt thì dùng lại */
      kieu(s, o) {
        const khoi = k => { const m = new RegExp('<' + k + '( [^>]*)?>([\\s\\S]*?)</' + k + '>').exec(st); return m; }, con = (t, x) => [...x.matchAll(new RegExp('<' + t + '(?: [^>]*)?(?:/>|>[\\s\\S]*?</' + t + '>)', 'g'))].map(m => m[0]);
        const them = (k, t, x) => { const m = khoi(k), l = con(t, m[2]); let i = l.indexOf(x); if (i < 0) { i = l.length; st = st.replace(m[0], () => '<' + k + (m[1] || '').replace(/count="\d+"/, 'count="' + (i + 1) + '"') + '>' + m[2] + x + '</' + k + '>'); } return i; };
        const X = khoi('cellXfs')[2], xs = []; X.replace(/<xf\s[^>]*?\/>|<xf\s[^>]*?>[\s\S]*?<\/xf>/g, m => { xs.push(m); return m; });
        let x = xs[+s || 0], f = con('font', khoi('fonts')[2])[+kv(x.slice(3), 'fontId') || 0];
        if (/\/>$/.test(f) && !/^<font>/.test(f)) f = '<font></font>';
        f = f.replace(/<b\/>|<b [^>]*\/>/g, '').replace(/<color [^>]*\/>/g, '').replace('<font>', '<font>' + (o.dam ? '<b/>' : '')); f = /<name /.test(f) ? f.replace('<name ', '<color rgb="FF' + o.chu + '"/><name ') : f.replace('</font>', '<color rgb="FF' + o.chu + '"/></font>');
        const fi = them('fonts', 'font', f), nn = o.nen ? them('fills', 'fill', '<fill><patternFill patternType="solid"><fgColor rgb="FF' + o.nen + '"/><bgColor rgb="FF' + o.nen + '"/></patternFill></fill>') : 0;
        const da = (t, k, v) => new RegExp('\\s' + k + '="').test(t) ? t.replace(new RegExp('(\\s' + k + '=")[^"]*'), '$1' + v) : t.replace(/^<xf/, '<xf ' + k + '="' + v + '"');
        x = da(da(da(da(x, 'fontId', fi), 'fillId', nn), 'applyFill', 1), 'applyFont', 1);
        let i = xs.indexOf(x); if (i < 0) { i = xs.length; const m = khoi('cellXfs'); st = st.replace(m[0], () => '<cellXfs' + (m[1] || '').replace(/count="\d+"/, 'count="' + (i + 1) + '"') + '>' + m[2] + x + '</cellXfs>'); } return i;
      },
      async bang(t, ref) { const r = t.f.replace('worksheets/', 'worksheets/_rels/') + '.rels', m = /Target="\.\.\/(tables\/[^"]+)"/.exec(await doc(r)); if (!m) return; const f = 'xl/' + m[1], x = thay[f] || await doc(f); thay[f] = x.replace(/(<table [^>]*?\sref=")[^"]*/, '$1' + ref).replace(/(<autoFilter [^>]*?ref=")[^"]*/, '$1' + ref); },
      sua: () => Object.values(T).filter(t => t.sua.length).map(t => ({ ten: t.ten, l: t.sua })),
      async luu() {
        const M = Object.assign({}, thay); Object.values(T).forEach(t => { M[t.f] = t.xml(); }); if (wb !== wb0) M['xl/workbook.xml'] = wb; if (st !== st0) M['xl/styles.xml'] = st;
        const R = []; for (const x of L) { if (M[x.ten] == null) { R.push(x); continue; } const b = te.encode(M[x.ten]); R.push({ ten: x.ten, cach: 8, crc: crc(b), goc: b.length, b: await chay(b, CompressionStream) }); }
        return ghiZip(R);
      }
    };
    return S;
  }

  /* ---------- ngày ---------- */
  const them = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, dow = d => new Date(d + 'T00:00:00Z').getUTCDay() || 7;
  const serial = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5) + 25569, cuoiThang = t => new Date(Date.UTC(+t.slice(0, 4), +t.slice(5), 0)).toISOString().slice(0, 10), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  /** Các tuần của tháng: [7 ngày | '' nếu ngoài tháng] */
  function tuan(th) { const a = th + '-01', z = cuoiThang(th), W = []; for (let d = them(a, 1 - dow(a)); d <= z; d = them(d, 7)) W.push(Array.from({ length: 7 }, (x, i) => { const y = them(d, i); return y >= a && y <= z ? y : ''; })); return W; }
  /** Loại dấu mốc trên lịch: tên, dòng mặc định (v Vụ mùa · k Sự kiện / KM · e Event), nền + chữ như file của siêu thị */
  const LOAI = { km: ['Khuyến mãi', 'k', 'FFFF00', '1F1F1F'], doi: ['Ngày đôi', 'k', 'FFC000', '1F1F1F'], ev: ['Event', 'e', 'ED7D31', '1F1F1F'], le: ['Ngày lễ', 'v', 'EA9999', '1F1F1F'], mua: ['Mùa vụ', 'v', '5B9BD5', 'FFFFFF'], lr: ['Lương resort', 'v', '6AA84F', 'FFFFFF'], lc: ['Lương công nhân', 'e', 'D5A6BD', '1F1F1F'], cty: ['Công ty, trường học', 'k', '8E7CC3', 'FFFFFF'], ct: ['Cuối tuần', 'k', 'FFFF00', '1F1F1F'] };
  /** Các khối của 1 dòng trong 1 tuần: gộp ô liền nhau, mốc trùng ngày thì ghi chung 1 khối */
  function khoi(W, L) {
    const a = W.find(Boolean), z = [...W].reverse().find(Boolean), O = [];
    L.filter(x => x.a <= z && x.b >= a).map(x => ({ i: W.indexOf(x.a < a ? a : x.a), j: W.indexOf(x.b > z ? z : x.b), t: [x.t], c: x.c, ct: x.c === 'ct' })).sort((p, q) => p.ct - q.ct || p.i - q.i || q.j - p.j).forEach(x => {
      let y; if (x.ct && O.some(o => o.i <= x.j && o.j >= x.i)) return;
      while ((y = O.findIndex(o => o.i <= x.j && o.j >= x.i)) >= 0) { const o = O.splice(y, 1)[0]; x = { i: Math.min(o.i, x.i), j: Math.max(o.j, x.j), t: o.t.concat(x.t.filter(t => o.t.indexOf(t) < 0)), c: o.c }; }
      O.push(x);
    });
    return O.sort((p, q) => p.i - q.i);
  }
  const DO = { share: ['Share bài đủ', '%'], tiktok: ['Đăng', 'clip TikTok'], fb: ['Đăng', 'bài Fanpage'], toroi: ['Phát', 'tờ rơi'], loa: ['Chạy', 'buổi roadshow'], khach: ['Tìm', 'khách mới có SĐT'], ds: ['Doanh thu', 'tr'], tay: ['Quản lý kiểm tra', ''] };
  const soV = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.');
  const doText = m => (m || []).map(x => x.k === 'tay' ? DO.tay[0] : DO[x.k][0] + ' ' + soV(x.so) + (x.k === 'share' ? '' : ' ') + DO[x.k][1]).join('\n');

  /** Ghi phần Cơ hội (3 trang tính) */
  async function coHoi(S, th, d) {
    const m = +th.slice(5), L = await S.trang(/^CƠ HỘI T\d+/i), W = tuan(th), R = { v: 'Vụ mùa', k: 'Sự kiện / KM', e: 'Event' };
    // khung: tuần 1 (dòng 3–6) làm mẫu cho mọi tuần, ô ngày lấy kiểu của thứ 3 (thứ 2 của tháng 12 là ô trống, không có kiểu ngày)
    const M = [3, 4, 5, 6].map(r => L.chup(r)), trang = L.chup(40), sN = L.o('F3').s, nhan = L.o('D4').s, trong = S.kieu(nhan, { chu: '1F1F1F' }), KS = {}, ks = c => KS[c] = KS[c] || S.kieu(nhan, { nen: LOAI[c][2], chu: LOAI[c][3], dam: 1 });
    const cu = {}; for (let r = 3; r <= 26; r++) for (let c = 2; c <= 11; c++) cu[chu(c) + r] = L.lay(chu(c) + r);
    const dat = (ref, v, s) => { const x = v && typeof v === 'object' ? v.v : v, r = +ref.replace(/\D/g, ''), n = L.sua.length; L.dat(ref, v, null, s); if (r % 4 !== 3 && String(cu[ref] || '').replace(/\s+/g, ' ').trim() !== String(x).replace(/\s+/g, ' ').trim()) L.sua.push({ o: ref, nh: 'Tuần ' + (Math.floor((r - 3) / 4) + 1), cu: cu[ref] || '', moi: x }); return n; };
    L.dat('B1', 'LỊCH CƠ HỘI THÁNG ' + m, 'Tiêu đề'); const G = L.gop.filter(r => +/\d+/.exec(r)[0] < 3);
    for (let t = 0; t < 6; t++) {
      const r = 3 + t * 4; if (t >= W.length) { for (let i = 0; i < 4; i++) { L.khung(trang, r + i); for (let c = 2; c <= 11; c++) dat(chu(c) + (r + i), ''); } continue; }
      M.forEach((x, i) => L.khung(x, r + i)); dat('B' + r, 'TUẦN ' + (t + 1)); dat('C' + r, 'CƠ HỘI'); dat('D' + r, 'NGÀY'); G.push('B' + r + ':B' + (r + 3), 'C' + r + ':C' + (r + 3));
      W[t].forEach((n, i) => { const c = chu(5 + i), tr = i ? chu(4 + i) + r : 'K' + (r - 4); L.dat(c + r, !n ? '' : n === th + '-01' ? serial(n) : { f: tr + '+1', v: serial(n) }, null, sN); });
      ['v', 'k', 'e'].forEach((k, i) => {
        const y = r + 1 + i, B = khoi(W[t], (d.lich || []).filter(x => x.r === k)); dat('D' + y, R[k]); let cao = 1; const o = {};
        B.forEach(b => { o[b.i] = b; const rong = (b.j - b.i + 1) * 20, v = b.t.join('\n'); cao = Math.max(cao, v.split('\n').reduce((a, s) => a + Math.ceil((s.length || 1) / rong), 0)); if (b.j > b.i) G.push(chu(5 + b.i) + y + ':' + chu(5 + b.j) + y); for (let c = b.i; c <= b.j; c++) dat(chu(5 + c) + y, c === b.i ? v : '', ks(b.c)); });
        for (let c = 0; c < 7; c++) if (!B.some(b => c >= b.i && c <= b.j)) dat(chu(5 + c) + y, '', trong);
        L.cao(y, Math.max(27.75, cao * 16.5 + 6));
      });
    }
    L.gop = G; S.doiTen(L, 'CƠ HỘI T' + m);

    const C = await S.trang(/^CHI TIẾT/i), mau = C.chup(2), n = Math.max(12, d.co.length);
    for (let i = 0; i < n; i++) {
      const r = i + 2, x = d.co[i]; if (!C.R.has(r) || i >= 12) C.khung(mau, r); C.dat('B' + r, i + 1, null);
      const v = x ? [x.t, x.sp, x.hd, x.tg, x.ts, x.ng, x.dl || doText(x.m)] : []; ['C', 'D', 'E', 'F', 'G', 'H', 'I'].forEach((c, j) => C.dat(c + r, v[j] || '', 'Cơ hội ' + (i + 1)));
    }
    if (n > 12) await S.bang(C, 'B2:I' + (n + 1));

    const H = await S.trang(/^HĐ LỄ/i), hm = H.chup(4); H.dat('A1', d.le.t, 'Tiêu đề'); let hc = 3; while (H.lay('C' + hc) !== '' && hc < 60) hc++;
    const g = H.gop.filter(r => +/\d+/.exec(r)[0] < 3), ct = H.o('B3').s, fs = H.o('F3').s, V = d.le.v;
    for (let i = 0; i < Math.max(hc - 3, V.length); i++) {
      const r = i + 3, x = V[i]; if (!x) { ['A', 'B', 'C', 'D', 'E', 'F'].forEach(c => H.dat(c + r, '', 'Dòng ' + (i + 1))); continue; } if (r >= hc) H.khung(hm, r);
      H.dat('A' + r, i + 1, null); const dau = !i || V[i - 1].n !== x.n; H.dat('B' + r, dau ? x.n : '', 'Việc ' + (i + 1), ct); ['C', 'D', 'E'].forEach((c, j) => H.dat(c + r, [x.cv, x.ct, x.tg][j] || '', 'Việc ' + (i + 1)));
      const cung = !dau && V[i - 1].ng === x.ng; H.dat('F' + r, cung ? '' : x.ng || '', 'Việc ' + (i + 1), fs);
      if (dau) { let j = i; while (V[j + 1] && V[j + 1].n === x.n) j++; if (j > i) g.push('B' + r + ':B' + (j + 3)); }
      if (!cung) { let j = i; while (V[j + 1] && V[j + 1].n === x.n && V[j + 1].ng === x.ng) j++; if (j > i) g.push('F' + r + ':F' + (j + 3)); }
    }
    H.gop = g; return S.sua();
  }

  /** Ghi phần Tài nguyên: phân bổ người + hoạt động truyền thông theo cụm dân cư. nhan[tên] = "mã - họ tên". Các trang tuyến đường giữ nguyên */
  async function taiNguyen(S, d, nhan) {
    const P = await S.trang(/^Phân bổ/i), H = await S.trang(/^HĐ truyền thông/i), ten = n => (nhan && nhan[n]) || n;
    d.kv.forEach((k, i) => { P.dat('A' + (i + 3), k.t, 'Khu vực'); P.dat('B' + (i + 3), k.nv.map(x => ten(x.n)).join('\n'), k.t); });
    const K = H.chup(5), N = H.chup(6); let cu = 5; while (H.lay('A' + cu) !== '' && !/^Ghi chú/i.test(String(H.lay('A' + cu))) && cu < 90) cu++;
    let gc = cu; while (gc < cu + 6 && !/^Ghi chú/i.test(String(H.lay('A' + gc)))) gc++; const Gc = gc < cu + 6 ? H.chup(gc) : null, Tr = H.chup(cu), C = 'ABCDEFGHIJKLMNOPQR'.split(''), xoa = {};
    for (let r = 5; r < 90; r++) C.forEach(c => { const v = H.R.has(r) ? H.lay(c + r) : ''; if (v !== '') xoa[c + r] = v; });
    const dat = (r, c, v, nh) => { const x = v && typeof v === 'object' ? v.v : v == null ? '' : v; H.dat(c + r, v, null); if (c !== 'A' && c !== 'B' && String(xoa[c + r] || '').replace(/\s+/g, ' ').trim() !== String(x).replace(/\s+/g, ' ').trim()) H.sua.push({ o: c + r, nh, cu: c === 'D' && typeof xoa[c + r] === 'number' ? dm(new Date((xoa[c + r] - 25569) * 864e5).toISOString()) : xoa[c + r] || '', moi: c === 'D' && typeof x === 'number' ? dm(new Date((x - 25569) * 864e5).toISOString()) : x }); };
    let r = 5; const dv = [];
    d.kv.forEach(k => {
      H.khung(K, r); dv.push('A' + r); dat(r, 'A', k.t); dat(r, 'B', { f: "IFNA(VLOOKUP(A" + r + ",'" + P.ten + "'!A:B,2,0),\"\")", v: k.nv.map(x => ten(x.n)).join('\n') }); r++;
      k.nv.forEach((x, i) => {
        H.khung(N, r); const v = [i + 1, x.n, x.tu, /^\d{4}-\d\d-\d\d$/.test(x.ng || '') ? serial(x.ng) : x.ng, x.to ? soV(x.to) + ' tờ' : '', x.loa, x.gl, x.lng || (x.loa ? x.n : ''), x.kn, x.nd, x.td, x.tp, x.sp, x.gp, x.kq, x.gc, x.tot, x.kem];
        C.forEach((c, j) => dat(r, c, v[j], x.n)); r++;
      });
    });
    const het = r - 1; for (; r <= Math.max(gc, het + 2); r++) H.khung(Tr, r);
    if (Gc) { H.khung(Gc, het + 2); H.dat('A' + (het + 2), xoa['A' + gc], null); H.gop = H.gop.filter(x => +/\d+/.exec(x)[0] < 5).concat('A' + (het + 2) + ':R' + (het + 2)); }
    H.cuoi = H.cuoi.replace(/sqref="A5[^"]*"/, 'sqref="' + dv.join(' ') + '"'); await S.bang(H, 'A5:R' + het); return S.sua();
  }
  G.KHX = { mo, coHoi, taiNguyen, tuan, khoi, LOAI, DO, doText, soV, them, dow, cuoiThang, dm };
})(typeof window === 'undefined' ? globalThis : window);
