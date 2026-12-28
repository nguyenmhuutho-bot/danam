// Bot LINE · bot học cách hiểu câu (anh duyệt 25/12). Chỉ quản lý dạy, chỉ học từ tin có tag bot. Lưu kv line_hoc:
//   {id, k: 'tu', q: chữ riêng, la: nghĩa}  "chốt sổ" = "kiểm quỹ"  · thay chữ rồi hiểu như thường
//   {id, k: 'cau', q: câu đã hiểu sai, la: ý đúng}  · gặp lại câu đó (hoặc câu gần giống mà bot không hiểu) thì hiểu theo ý đúng
import { norm, fold } from './core.js';
import { timTen } from './tn.js';
export const HOC_MAX = 80;
const sach = s => norm(s).replace(/["'“”?!.,;:()]+/g, ' ').replace(/\s+/g, ' ').trim(), bo = s => String(s).trim().replace(/^["'“”\s:,.]+|["'“”\s,.!]+$/g, '').replace(/\s+(nhé|nha|nghe|em|em nhé|nhé em|nha em)$/i, '').replace(/["'“”]+$/g, '').trim();

/** Câu dạy → {k: 'tu', q, la} | {k: 'sua', la} | {k: 'ds'} | {k: 'quen', id|q} | null */
export function cauDay(t, staff) {
  const f = sach(t); let m;
  if (/^(em |bot )*(da |dang )?(hoc|nho|biet) (duoc |them )?(nhung |cac )?(gi|dieu gi) (ve|cua) (anh|chi|minh|tui)( vay| roi| the| e| em)*$/.test(f)) return { k: 'ds', toi: 1 };
  if (/^(em |bot )*(da |dang )?(hoc|nho) (duoc |them )?(nhung |cac )?(gi|cau nao|tu nao|chu nao)( roi| vay| the)*$/.test(f) || /^(xem |danh sach )(cau |tu |nhung gi )?(em |bot |anh )?da (hoc|day)( em| bot)?$/.test(f)) return { k: 'ds' };
  if ((m = /^quen( di)?( giup anh)? (cau|chu|tu|muc|so)( so)? (\d{1,4})( di| nhe| nha| em)*$/.exec(f))) return { k: 'quen', id: +m[5] };
  if (/^quen( di)? (chu|tu) /.test(f)) return { k: 'quen', q: bo(String(t).trim().split(/\s+/).slice(/^quen di/.test(f) ? 3 : 2).join(' ')) };
  const T = String(t).normalize('NFC').trim(), s = fold(T);
  // sở thích riêng: "nhớ nhé, báo cáo thì gửi thẻ" · "nhớ nhé, báo cáo sáng thì gửi kèm sim vas"
  if ((m = /^(?:(?:em|bot)\s+)?(?:ghi nho|nho)(?:\s+(?:nhe|nha|giup|cho|anh|em|rang|luon|di|nay|la))*\s*[:,.]?\s+(?:khi )?(.+?)\s+thi\s+(?:cu |luon |nho )?(?:gui|dua|xem|them)\s+(?:(?:bang|cho anh|anh|luon)\s+)*(?:(the|flex|chu|hinh|anh|hinh anh)(?:\s+(?:nhe|nha|em|thoi|flex))*|(?:kem|them)(?:\s+(?:cho anh|ca|luon))*\s+(.+))$/.exec(s.replace(/\n/g, ' ')))) {
    const i = s.replace(/\n/g, ' ').indexOf(m[1]); return { k: 'thich', q: bo(T.slice(i, i + m[1].length)), kieu: m[3] ? 'kem' : /^(the|flex|chu)$/.test(m[2]) ? 'the' : 'hinh', la: m[3] ? bo(T.slice(T.length - m[3].length)) : /^(the|flex|chu)$/.test(m[2]) ? 'gửi thẻ' : 'gửi hình' };
  }
  // "nhớ nhé, chốt sổ là xem kiểm quỹ"
  if ((m = /^(?:(?:em|bot)\s+)?(?:ghi nho|nho|hoc)(?:\s+(?:nhe|nha|giup|cho|anh|em|them|rang|luon|di|nay|la))*\s*[:,.]?\s+(.+?)\s+(?:co nghia la|nghia la|tuc la|la|=)\s+(.+)$/.exec(s.replace(/\n/g, ' ')))) {
    const j = s.length - m[2].length, i = s.replace(/\n/g, ' ').indexOf(m[1]), q = bo(T.slice(i, i + m[1].length)), la = bo(T.slice(j)), k = sach(q);
    if (!q || !la || k.split(' ').length > 6 || /^(nhac|gui|bao|giao|goi|nhan|dan|kiem tra|lam|nop|mai|hom|chieu|sang|toi)\b/.test(k) || timTen(q, [], staff).ten.length) return null;
    return { k: 'tu', q, la };
  }
  // "sai rồi, ý anh là thông báo" · "không phải, anh muốn xem công nợ"
  if ((m = /^(?:(?:sai|nham|khong phai|ko phai|khong dung|chua dung|hieu sai|hieu nham)(?:\s+(?:roi|y|em|bot|a|vay|the|y anh|anh))*\s*[,.:!\n]*\s*)?(?:y (?:cua )?(?:anh|chi|minh|tui) (?:la|muon)(?: noi)?|(?:anh|chi|minh) (?:muon|can|noi)(?: la)?|phai la|dung ra la|dung la|(?<=[,.:\n]\s*)la)\s*:?\s+([\s\S]+)$/.exec(s)) && (/^(sai|nham|khong|ko|chua|hieu|y |phai la|dung)/.test(s))) return { k: 'sua', la: bo(T.slice(T.length - m[1].length)) };
  if ((m = /^(sai|nham|khong phai|ko phai|khong dung|chua dung|hieu sai|hieu nham)( roi| y| em| bot| a| y anh| anh| vay)*$/.exec(f))) return { k: 'sua', la: '' };
  return null;
}
/** Thay chữ riêng bằng nghĩa đã dạy, giữ phần còn lại */
export function thayTu(t, L) {
  let W = String(t).split(/(\s+)/), dung = false; const kh = w => sach(w);
  L.filter(x => x.k === 'tu').sort((a, b) => b.q.length - a.q.length).forEach(x => {
    const Q = sach(x.q).split(' ').filter(Boolean); if (!Q.length) return;
    for (let i = 0; i < W.length; i++) {
      const vt = []; for (let j = i; j < W.length && vt.length < Q.length; j++) if (W[j].trim()) vt.push(j);
      if (vt.length < Q.length || vt[0] !== i || !vt.every((j, n) => kh(W[j]) === Q[n])) continue;
      const cuoi = /[,.;:?!]+$/.exec(W[vt[vt.length - 1]]); W.splice(i, vt[vt.length - 1] - i + 1, x.la + (cuoi ? cuoi[0] : '')); dung = true;
    }
  });
  return dung ? W.join('') : null;
}
const BO = new Set('anh em chi oi a nhe nha giup cho voi di roi the vay bot ban minh'.split(' '));
const bang = (s, staff) => { const T = timTen(s, [], staff || []); return new Set(sach(T.con || '').split(' ').filter(w => w && !BO.has(w)).map(w => /^\d/.test(w) ? '#' : w)); };
/** Câu giống câu đã dạy: 1 = y hệt (không kể tên, số), từ 0,6 = gần giống */
export function giong(t, L, staff) {
  const a = bang(t, staff); let tot = null; if (!a.size) return null;
  L.filter(x => x.k === 'cau').forEach(x => { const b = bang(x.q, staff); let c = 0; a.forEach(w => { if (b.has(w)) c++; }); const d = c / (a.size + b.size - c || 1); if (d >= 0.6 && (!tot || d >= tot.d)) tot = { x, d }; });
  return tot;
}
/** Câu áp dụng cho người đang nói: của mình trước, của người khác chỉ khi mình chưa dạy câu đó. Sở thích (thich) chỉ của riêng mình */
export const cuaToi = (L, by) => { const M = L.filter(x => (x.by || '') === by), co = new Set(M.map(x => x.k + '|' + sach(x.q))); return M.concat(L.filter(x => (x.by || '') !== by && x.k !== 'thich' && !co.has(x.k + '|' + sach(x.q)))); };
export function them(L, x) {
  const k = sach(x.q); L = L.filter(y => !(y.k === x.k && sach(y.q) === k && (y.by || '') === (x.by || '') && (y.k !== 'thich' || (y.kieu === 'kem') === (x.kieu === 'kem')))); if (L.length >= HOC_MAX) return null;
  const id = L.reduce((m, y) => Math.max(m, y.id), 0) + 1; return L.concat([Object.assign({ id }, x)]);
}
