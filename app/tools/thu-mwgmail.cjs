// Thử src/mwgmail.js trên trang portal giả (mã, tên bịa). Chạy: node app/tools/thu-mwgmail.cjs. Phải "Đạt cả".
const { chromium } = require('playwright');
const NOW = '2027-01-01T10:20:00+07:00', MAIL = []; for (let i = 0; i < 60; i++) MAIL.push({ id: 900 - i, ng: '300' + i + '-Người Gửi', td: 'Thông báo ' + i, luc: i < 50 ? '0' + (i % 9) + ':00 01/01/2027' : '08:00 20/12/2026' });
const CP = ['TỦ LẠNH', 'MÁY GIẶT', 'TIVI/LOA'].map((l, i) => ({ id: 500 + i, ng: '19497-Người Coupon', td: 'MÃ COUPON ÁP DỤNG CHO ' + l + '- GIỜ VÀNG GIÁ SỐC NGÀY 01/01 - 03/01/2027', luc: '23:0' + i + ' 31/12/2026', sp: l, n: 30 }));
const LA = { id: 1, ng: '111-Kẻ Lạ', td: 'MÃ COUPON ÁP DỤNG CHO GIẢ', luc: '09:00 01/01/2027', sp: 'GIẢ', n: 2 }, CU = { ...CP[0], id: 2, luc: '23:00 20/12/2026' };
/* trang giả: danh sách kéo thêm dần (20 dòng/lần), bấm thì đổi địa chỉ, nội dung mail tới chậm; mail cũ còn nằm đó tới khi mail mới tới */
const trang = c => '<!doctype html><meta charset=utf-8><body style="margin:0"><div id=r style="display:flex;height:100vh"></div><script>const C=' + JSON.stringify(c) + ';' + String.raw`
let so=20,mo=null;const r=document.getElementById('r');window.BAM=[];
const than=m=>'<h1>'+m.td+'</h1><p>Chào Anh/Chị</p><div><b>** LƯU Ý QUAN TRỌNG:</b><p>- Hết 23h</p></div><p>lstUser: (1)</p><p>PMH NÀY DÀNH CHO SIÊU THỊ: (1896)</p>'+Array.from({length:m.n||0},(_,i)=>'<div><b>Ngày 0'+(i%3+1)+'/01/2027 : Mã Coupon '+(i+1)+' - dùng cho '+m.sp+': </b><span>DMX'+m.id+'X'+i+'</span></div>').join('');
function ve(){if(C.login){r.innerHTML='<input type=password>';return}
if(!C.hep||!mo){const d=document.createElement('div');d.id='ds';d.style.cssText='width:420px;overflow-y:auto';const y=(document.getElementById('ds')||{}).scrollTop||0;C.ds.slice(0,so).forEach(m=>{const e=document.createElement('div');e.style.cssText='height:80px';e.innerHTML='<div><div>'+m.ng+'</div><div>Phòng ban</div></div><div><span class=t>'+m.td+'</span><div>'+m.luc+'</div></div>';e.onclick=()=>{BAM.push(m.td);history.pushState({},'','/mail-da-nhan/'+m.id);setTimeout(()=>{mo=m;ve()},700)};d.append(e)});d.onscroll=()=>{if(d.scrollTop+d.clientHeight>d.scrollHeight-50&&so<C.ds.length){so+=20;const k=d.scrollTop;setTimeout(()=>{ve();document.getElementById('ds').scrollTop=k},300)}};r.innerHTML='';r.append(d);d.scrollTop=y}else r.innerHTML='';
if(mo){const x=document.createElement('div');x.style.cssText='flex:1;overflow:auto';if(C.khung){const f=document.createElement('iframe');f.srcdoc=than(mo);x.append(f)}else x.innerHTML=than(mo);r.append(x)}}
onpopstate=()=>{mo=null;ve()};setTimeout(ve,800);` + '</script>';
let br, hong = 0;
async function thu(ten, c, xet, o = {}) {
  const p = await br.newPage({ viewport: { width: 1300, height: 800 } }), bao = [], loi = []; p.on('pageerror', e => loi.push(e.message)); await p.clock.setFixedTime(new Date(NOW)).catch(() => 0);
  await p.route('**/*', r => r.fulfill({ contentType: 'text/html', body: trang(c) })); await p.exposeFunction('__app', d => { bao.push(JSON.parse(d)); });
  const { MAIL: S } = await import('../src/mwgmail.js'); await p.addInitScript('addEventListener("DOMContentLoaded",()=>{const TG=Date.now;let g=performance.now.bind(performance),b=TG();Date.now=()=>b+g();const K58=' + (o.tay ? '{}' : '{mail:"may1"}') + ',API="https://app.test/api/lich/import",KEY="k",GM_xmlhttpRequest=o=>{__app(JSON.stringify({url:o.url,...JSON.parse(o.data)})).then(()=>o.onload({status:200}))};(()=>{' + S + '})()})');
  await p.goto('https://portal.thegioididong.com' + (o.url || '/mail-da-nhan')); const t0 = Date.now(); while (Date.now() - t0 < (o.ms || 58000) && !bao.length) await p.waitForTimeout(200);
  const bam = await p.evaluate(() => window.BAM || []), k = bao[0], ok = !loi.length && xet(k, bam); if (!ok) hong++; console.log((ok ? '✓ ' : '✗ ') + ten + ' (' + Math.round((Date.now() - t0) / 1000) + 's)' + (ok ? '' : ' → ' + JSON.stringify({ k, bam, loi }).slice(0, 900))); await p.close();
}
(async () => {
  br = await chromium.launch(); const { docMail } = await import('../src/pmh.js'), D = MAIL.slice(0, 5).concat(CP, MAIL.slice(5)), du = (k, n) => k && k.st === 'co' && k.ds.length === n && !k.hong.length && k.ds.every((x, i) => { const d = docMail(x.text); return d.ma.length === 30 && !d.loi.length && d.hd.startsWith('** LƯU Ý') && d.ma.every(m => m.ma.startsWith('DMX' + (500 + i) + 'X')); });
  await Promise.all([
    thu('đủ 3 mail, chỉ mở mail coupon', { ds: D }, (k, b) => du(k, 3) && b.length === 3 && b.every(x => /^MÃ COUPON/.test(x)) && /pmh\/may$/.test(k.url) && k.id === 'may1'),
    thu('mail nằm sâu, phải kéo', { ds: MAIL.slice(0, 30).concat(CP, MAIL.slice(30)) }, k => du(k, 3)),
    thu('nội dung trong khung con', { ds: D, khung: 1 }, k => du(k, 3)),
    thu('cửa sổ hẹp, mail che danh sách', { ds: D, hep: 1 }, k => du(k, 3)),
    thu('không có mail, bỏ người lạ và mail cũ', { ds: MAIL.slice(0, 5).concat(LA, MAIL.slice(5), CU) }, (k, b) => k && k.st === 'khong' && !b.length),
    thu('chưa đăng nhập', { ds: [], login: 1 }, k => k && k.st === 'dn', { url: '/login' }),
    thu('người dùng tự mở: đứng im', { ds: D }, (k, b) => !k && !b.length, { tay: 1, ms: 9000 }),
  ]);
  await br.close(); console.log(hong ? hong + ' SAI' : 'Đạt cả'); process.exit(hong ? 1 : 0);
})();
