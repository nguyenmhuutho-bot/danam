// Kết nối Google (Drive + đọc Sheet) bằng OAuth của chính tài khoản anh. Mã bí mật chỉ nằm trong D1 (bảng kv).
import { fail } from './gas/core.js';

const SCOPES = 'https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/spreadsheets.readonly';
const DRIVE = 'https://www.googleapis.com/drive/v3';

async function kvGet(db, k) { const r = await db.prepare('SELECT v FROM kv WHERE k=?').bind(k).first(); try { return r ? JSON.parse(r.v) : null; } catch { return null; } }
async function kvSet(db, k, v) { await db.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, JSON.stringify(v)).run(); }

export async function googleInfo(db) {
  const g = (await kvGet(db, 'google')) || {};
  return { hasClient: !!(g.clientId && g.clientSecret), clientHint: g.clientId ? g.clientId.slice(0, 12) + '…' : '', connected: !!g.refresh, email: g.email || '', at: g.at || '' };
}
export async function saveClient(db, clientId, clientSecret) {
  clientId = String(clientId || '').trim(); clientSecret = String(clientSecret || '').trim();
  if (!/\.apps\.googleusercontent\.com$/.test(clientId)) fail('Client ID phải kết thúc bằng .apps.googleusercontent.com');
  if (clientSecret.length < 10) fail('Client secret chưa đúng.');
  const g = (await kvGet(db, 'google')) || {};
  await kvSet(db, 'google', Object.assign(g, { clientId, clientSecret }));
}
export async function authUrl(db, origin, state) {
  const g = (await kvGet(db, 'google')) || {};
  if (!g.clientId) fail('Chưa nhập Client ID.');
  const q = new URLSearchParams({
    client_id: g.clientId, redirect_uri: origin + '/api/google/callback', response_type: 'code', scope: SCOPES + ' email',
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state
  });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + q;
}
export async function callback(db, origin, code) {
  const g = (await kvGet(db, 'google')) || {};
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: g.clientId, client_secret: g.clientSecret, redirect_uri: origin + '/api/google/callback', grant_type: 'authorization_code' })
  });
  const j = await r.json();
  if (!j.refresh_token) throw new Error('Google không trả mã: ' + (j.error_description || j.error || r.status));
  let email = '';
  try {
    const u = await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + j.access_token } })).json();
    email = u.email || '';
  } catch (e) {}
  await kvSet(db, 'google', Object.assign(g, { refresh: j.refresh_token, email, at: new Date().toISOString() }));
  await kvSet(db, 'google_at', { t: j.access_token, exp: Date.now() + (j.expires_in - 120) * 1000 });
}

async function token(G) {
  const c = await kvGet(G.db, 'google_at');
  if (c && c.exp > Date.now()) return c.t;
  const g = (await kvGet(G.db, 'google')) || {};
  if (!g.refresh) fail('Chưa kết nối Google (ADMIN vào 🔔 Thông báo › Cài đặt › Kết nối Google).');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: g.clientId, client_secret: g.clientSecret, refresh_token: g.refresh, grant_type: 'refresh_token' })
  });
  const j = await r.json();
  if (!j.access_token) fail('Kết nối Google bị lỗi (' + (j.error || r.status) + '). ADMIN kết nối lại giúp.');
  await kvSet(G.db, 'google_at', { t: j.access_token, exp: Date.now() + (j.expires_in - 120) * 1000 });
  return j.access_token;
}
export async function gfetch(G, url, opt = {}) {
  const t = await token(G);
  const r = await fetch(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + t }, opt.headers || {}) }));
  if (!r.ok) {
    const txt = await r.text();
    throw new Error('Google ' + r.status + ': ' + txt.slice(0, 200));
  }
  return r;
}

/* ---------- Drive ---------- */
const qEsc = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
export async function rootFolder(G) {
  const id = await G.prop('FOLDER_ID');
  if (id) return id;
  const r = await (await gfetch(G, DRIVE + '/files', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: '58250 - AI - Ảnh', mimeType: 'application/vnd.google-apps.folder' })
  })).json();
  await G.setProp('FOLDER_ID', r.id);
  return r.id;
}
export async function findOrCreateFolder(G, parent, name) {
  const q = "'" + parent + "' in parents and name='" + qEsc(name) + "' and mimeType='application/vnd.google-apps.folder' and trashed=false";
  const r = await (await gfetch(G, DRIVE + '/files?fields=files(id)&q=' + encodeURIComponent(q))).json();
  if (r.files && r.files.length) return r.files[0].id;
  const c = await (await gfetch(G, DRIVE + '/files?fields=id', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', parents: [parent] })
  })).json();
  return c.id;
}
export async function dayFolder(G, date) {
  const c = await kvGet(G.db, 'dayfolder');
  if (c && c.date === date) return c.id;
  const id = await findOrCreateFolder(G, await rootFolder(G), date);
  await kvSet(G.db, 'dayfolder', { date, id });
  return id;
}
export async function upload(G, folder, name, mime, bytes, pub) {
  const b = 'b' + crypto.randomUUID().replace(/-/g, '');
  const head = '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name, parents: [folder] }) +
    '\r\n--' + b + '\r\nContent-Type: ' + mime + '\r\n\r\n';
  const enc = new TextEncoder();
  const h = enc.encode(head), t = enc.encode('\r\n--' + b + '--');
  const body = new Uint8Array(h.length + bytes.length + t.length);
  body.set(h, 0); body.set(bytes, h.length); body.set(t, h.length + bytes.length);
  const r = await (await gfetch(G, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body
  })).json();
  if (pub) {
    try {
      await gfetch(G, DRIVE + '/files/' + r.id + '/permissions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'reader', type: 'anyone' })
      });
    } catch (e) { console.warn('share', e.message); }
  }
  return r.id;
}
export async function parents(G, id) {
  try { return (await (await gfetch(G, DRIVE + '/files/' + encodeURIComponent(id) + '?fields=parents')).json()).parents || []; } catch (e) { return []; }
}
export async function inFolder(G, id, folder) { return (await parents(G, id)).indexOf(folder) >= 0; }
/** Chỉ xoá ảnh nằm trong thư mục ngày của app (an toàn cho Drive). */
export async function trashIds(G, ids) {
  if (!ids || !ids.length) return;
  const root = await G.prop('FOLDER_ID');
  for (const id of ids) {
    try {
      for (const day of await parents(G, id)) {
        if ((await parents(G, day)).indexOf(root) >= 0) {
          await gfetch(G, DRIVE + '/files/' + encodeURIComponent(id), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
          break;
        }
      }
    } catch (e) { console.warn('trash', e.message); }
  }
}

/* ---------- Sheet (chỉ đọc) ---------- */
export async function sheetValues(G, spreadsheetId, range) {
  const r = await (await gfetch(G, 'https://sheets.googleapis.com/v4/spreadsheets/' + spreadsheetId + '/values/' + encodeURIComponent(range) + '?valueRenderOption=FORMATTED_VALUE')).json();
  return r.values || [];
}
