// 4.64: Thông báo của quản lý gọn lại. Chạy lúc ĐỌC hộp thư, không xoá dòng nào trong notifs:
//   gk  = khoá gộp (tin cùng khoá thì trang chỉ hiện 1 thẻ mới nhất)
//   ok  = việc trong tin đã xử lý xong (tính từ dữ liệu đang có, không đoán)
//   loi = lỗi máy, nằm ở Cần làm chứ không ở Tiền
//   cnl = từng đơn công nợ trong tin, kèm tình trạng lúc này
const MA = /\b\d{5}SO\d{8,}\b/g;

/** Loại tin của máy CVQL */
export function loaiCvql(t) {
  t = String(t || '');
  return /đơn chưa gán/i.test(t) ? 'don' : /^gán lỗi/i.test(t) ? 'ganloi' : /bị dừng/i.test(t) ? 'dung' : /đã gán \d+ đơn/i.test(t) ? 'dagan' : /^\d+ NV giữ/i.test(t) ? 'giu'
    : /^CVQL lỗi/i.test(t) ? 'cvloi' : /^CVQL xong|Kết quả CVQL/i.test(t) ? 'cvxong' : /^Tổng kết/i.test(t) ? 'tk' : /phân ca/i.test(t) ? 'phanca' : t.toLowerCase().replace(/[\d.,:/–-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}
const LOI = { ganloi: 1, dung: 1, cvloi: 1, phanca: 1 };
const laCn = x => x.kind === 'cn' && /đơn công nợ quá 24 giờ|^Công nợ: \d+ đơn/.test(x.title || '');

const ngay = ms => new Date(ms + 7 * 36e5).toISOString().slice(0, 10);
/** items: tin mới → cũ. S: {don, tien, seen, cn:{mã đơn: dòng cn_don}, cnErr, now} */
export function gomTin(items, S) {
  const D = S.don, T = S.tien, code = new Set(((D && D.list) || []).map(o => o.code));
  items.forEach(x => {
    if (x.kind === 'cvql') {
      const k = loaiCvql(x.title); x.gk = 'cvql:' + k; if (LOI[k]) x.loi = 1;
      const sau = !!D && D.at > x.at, ma = String(x.body || '').match(MA) || [];
      if (k === 'phanca') x.ok = sau && (D.staff || []).length > 0;          // đã đọc lại được NV đang ca
      else if (k === 'don') x.ok = !!D && !code.size;
      else if (k === 'ganloi') x.ok = !!D && ma.length > 0 && !ma.some(m => code.has(m));
      else if (k === 'dung') x.ok = sau;
      else if (k === 'giu') x.ok = !!T && T.at > x.at && !(T.holders || []).length;
      else if (k === 'cvloi') {                                               // từng việc lỗi đã có lượt chạy sau thành công
        const viec = String(x.title).replace(/^CVQL lỗi:\s*/i, '').split(' · ').map(p => p.split(':')[0].trim()).filter(Boolean);
        x.ok = viec.length > 0 && viec.every(v => /^Quỹ$/i.test(v) ? !!T && T.at > x.at : items.some(y => y.at > x.at && y.kind === 'cvql' && /^CVQL xong/i.test(y.title) && y.title.indexOf(v + ':') >= 0));
      }
    } else if (x.kind === 'bc4' && /^(Script CVQL ngừng|Không máy nào chạy MWG)/.test(x.title || '')) { x.gk = 'cvql:ngung'; x.loi = 1; x.ok = S.seen > x.at; }
    else if (x.kind === 'err' && /sheet công nợ/.test(x.title || '')) { x.gk = 'err:cn'; x.ok = !S.cnErr; }
    else if (x.kind === 'cham' && /chưa chấm công$/.test(x.title || '')) {
      // từng bạn: đã chấm chưa, tin nhắc riêng gửi / đọc tới đâu (sổ ntheo trong cùng ngày)
      const d = ngay(x.at), C = S.cham && S.cham.d === d ? S.cham : {}, da = new Set(C.da || []);
      x.chl = String(x.body || '').split('\n').map(l => / · Ca \d/.test(l) ? l.split(' · ') : null).filter(Boolean).map(l => {
        const T = (S.ntheo || []).filter(v => v.who === l[0] && ngay(v.at) === d), t = T.find(v => v.xem) || T[0];
        return { nv: l[0], ca: l.slice(1).join(' · ').replace(/ \(.*$/, ''), da: da.has(l[0]) ? 1 : 0, nay: d === ngay(S.now) ? 1 : 0, t: t ? { at: T[0].at, gui: t.gui, hien: t.hien, xem: t.xem } : null };
      });
      x.ok = x.chl.length > 0 && x.chl.every(v => v.da);
    }
    else if (laCn(x)) {
      x.gk = 'cn';
      const ma = [...new Set(String(x.body || '').match(MA) || [])], con = /đơn nữa/.test(x.body || '');
      x.cnl = ma.map(m => S.cn[m]).filter(Boolean).map(v => { const mo = v.st === 'mo' && !v.het; return { ma: v.mdh, nv: v.nv || '', no: v.no, mo: mo ? 1 : 0, qua: mo && v.han <= S.now ? 1 : 0, t: mo ? '' : v.st === 'bo' ? 'Thôi theo dõi' : v.st === 'mo' ? 'Hết nợ, thiếu bill' : v.nop ? 'Đã nộp bill' : 'Hết nợ' }; });
      x.ok = x.cnl.length > 0 && x.cnl.length === ma.length && !con && !x.cnl.some(v => v.mo);
    }
    if (x.ok) x.ok = 1; else delete x.ok;
  });
  return items;
}

/** Đọc dữ liệu cần thiết rồi gắn khoá; lỗi thì trả tin như cũ, không làm hỏng hộp thư */
export async function gomInbox(env, kvGet, items) {
  try {
    const co = k => items.some(x => x.kind === k), ma = [...new Set(items.filter(laCn).flatMap(x => String(x.body || '').match(MA) || []))].slice(0, 300);
    const may = co('cvql') || co('bc4');
    const [don, tien, seen, cs, cham, R, nt] = await Promise.all([may ? kvGet(env, 'cvql_don') : null, may ? kvGet(env, 'cvql_tien') : null, may ? kvGet(env, 'cvql_seen') : 0, co('err') ? kvGet(env, 'cn_st') : null, co('cham') ? kvGet(env, 'cham_ngay') : null,
      ma.length ? env.DB.prepare('SELECT mdh,nv,no,st,het,han,nop FROM cn_don WHERE mdh IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ma)).all() : null,
      co('cham') ? env.DB.prepare("SELECT who,at,gui,hien,xem FROM ntheo WHERE kind='cham' AND at>? ORDER BY at DESC").bind(Math.min(...items.filter(x => x.kind === 'cham').map(x => x.at)) - 864e5).all().catch(() => null) : null]);
    const cn = {}; ((R && R.results) || []).forEach(v => { cn[v.mdh] = v; });
    return gomTin(items, { don, tien, cham, ntheo: (nt && nt.results) || [], seen: +seen || 0, cn, cnErr: !!(cs && cs.err), now: Date.now() });
  } catch (e) { console.error('gomtin', e && e.message); return items; }
}
