// Kiểm id_token của LINE ngay tại app (chữ ký ES256, khoá công khai nhớ 24 giờ) thay vì hỏi LINE mỗi lần bấm: nhanh hơn ~0,5 giây.
// Không tự kiểm được (khoá lạ, kiểu mã khác) thì trả null để hỏi LINE như cũ; mã sai / hết hạn thì trả {sai:1}.
const CERT = 'https://api.line.me/oauth2/v2.1/certs', b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const json = s => JSON.parse(new TextDecoder().decode(b64(s)));
let nho = null;
async function khoa(K, env, kid) {
  const co = o => o && (o.keys || []).find(k => k.kid === kid);
  if (!nho) nho = await K.kvGet(env, 'line_jwk');
  const cu = nho && Date.now() - nho.at > 864e5;
  if (co(nho) && !cu) return co(nho);
  if (nho && !cu && Date.now() - nho.at < 6e4) return null;   // vừa tải xong mà vẫn không có: đừng tải liên tục
  const r = await fetch(CERT, { signal: AbortSignal.timeout(4000) }).catch(() => null), j = r && r.ok ? await r.json().catch(() => null) : null;
  if (j && Array.isArray(j.keys) && j.keys.length) { nho = { at: Date.now(), keys: j.keys.map(k => ({ kid: k.kid, x: k.x, y: k.y })) }; await K.kvSet(env, 'line_jwk', nho); }
  return co(nho) || null;
}
export async function docMa(K, env, token, aud, luc) {
  let h, p, s; const t = String(token || '').split('.');
  try { if (t.length !== 3) return { sai: 1 }; h = json(t[0]); p = json(t[1]); s = b64(t[2]); } catch (e) { return { sai: 1 }; }
  if (h.alg !== 'ES256' || !h.kid) return null;
  if (p.iss !== 'https://access.line.me' || String(p.aud) !== String(aud) || !(p.exp * 1000 > (luc || Date.now()) - 6e4)) return { sai: 1 };
  const k = await khoa(K, env, String(h.kid)); if (!k) return null;
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: k.x, y: k.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, s, new TextEncoder().encode(t[0] + '.' + t[1])) ? { sub: p.sub, name: p.name || '', picture: p.picture || '' } : { sai: 1 };
}
export const _quen = () => { nho = null; };
