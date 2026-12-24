// Gộp các tệp mẫu của chay.mjs --ghi thành 1 tệp: node gop.mjs <ra> <tệp…>. Bỏ mật khẩu mặc định, mã, đường link máy thử; Leader chỉ giữ phần khác Nhân viên.
import fs from 'fs';
const [ra, ...T] = process.argv.slice(2), o = {}, so = (a, b) => JSON.stringify(a) === JSON.stringify(b);
T.forEach(f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); Object.keys(j).forEach(v => { o[v] = Object.assign(o[v] || {}, j[v]); }); });
const KIN = /^(def|key|token|secret|pw|vapid|publicKey)$/i, sach = x => { if (Array.isArray(x)) return x.map(sach); if (x && typeof x === 'object') { const r = {}; Object.keys(x).forEach(k => { r[k] = KIN.test(k) && typeof x[k] === 'string' && x[k] ? '••••••' : sach(x[k]); }); return r; } return typeof x === 'string' ? x.replace(/https?:\/\/(localhost|127\.0\.0\.1):\d+/g, 'https://app').replace(/\/s\/[0-9a-f]{16,}/g, '/s/mau').replace(/cvql=[0-9a-f]+/g, 'cvql=mau') : x; };
Object.keys(o).forEach(v => { o[v] = sach(o[v]); });
if (o.ld && o.nv) Object.keys(o.ld).forEach(k => { if (so(o.ld[k], o.nv[k])) delete o.ld[k]; });
const xep = {}; Object.keys(o).sort().forEach(v => { xep[v] = {}; Object.keys(o[v]).sort().forEach(k => { xep[v][k] = o[v][k]; }); });
fs.writeFileSync(ra, JSON.stringify(xep)); console.log('Đã ghi', ra, Math.round(fs.statSync(ra).size / 1024) + ' KB,', Object.keys(xep).map(v => v + ' ' + Object.keys(xep[v]).length).join(', '));
