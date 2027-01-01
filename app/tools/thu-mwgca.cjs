// Thử "Cập nhật lên MWG" (src/mwgtu.js) trên trang phân ca giả lập, mã và tên bịa: node app/tools/thu-mwgca.cjs . Phải "Đạt cả".
// kieu: san = bảng đã hiện · moi = mới mở trang, bấm Xem mới có bảng · cham = Siêu thị nạp chậm, lần Xem đầu không ra bảng · hong = bấm Xem mãi không ra · dn = hết đăng nhập
const { chromium } = require('playwright');
const W = '2027-03-01', D = [0, 1, 2, 3, 4, 5, 6].map(i => new Date(Date.parse(W) + i * 864e5).toISOString().slice(0, 10)), NV = ['101', '102', '103', '104'], NAM = { 101: 1, 102: 1, 103: 0, 104: 0 };
const LICH = Object.fromEntries(D.map((d, i) => [d, Object.fromEntries(NV.map((u, k) => [u, i === 2 && k === 0 ? '' : (i + k) % 3 === 0 ? '123456' : (i + k) % 2 ? '123' : '456']))]));
const trang = kieu => `<!doctype html><meta charset=utf-8><div id=app></div><script>
const KIEU=${JSON.stringify(kieu)},NV=${JSON.stringify(NV)},H=['1.5','3','3','3','3','1'],vn=d=>d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4),cong=(d,i)=>new Date(Date.parse(d)+i*864e5).toISOString().slice(0,10);
window.DB={};let S={},tu='2027-02-26',hien=KIEU==='san',lan=0,cd={sua:0,kho:0,tn:0},tai=false;window.xemLan=()=>lan;
const k=(u,d,c)=>u+d+c,doc=x=>S[x]||(S[x]={...(DB[x]||{v:0,k:0,t:0}),c:0,kc:0,tc:0});
function ve(){const a=document.getElementById('app');if(KIEU==='dn'){a.innerHTML='<form>Đăng nhập <button type=button>Vào</button></form>';return}
 const L=Object.values(S),nut=(t,on,f)=>'<button onclick="'+f+'" '+(on?'':'disabled')+'>'+t+'</button>';
 a.innerHTML='<input id=tu value="'+vn(tu)+'"><button id=xem class=ant-btn-primary>Xem</button>'+(tai?'<div class=ant-spin-spinning>Đang tải</div>':'')+(hien&&!tai?['sua','kho','tn'].map(x=>'<label><input type=checkbox '+(cd[x]?'checked':'')+' onclick="mode(\\''+x+'\\')">'+({sua:cd.sua?'Chế độ sửa phân ca':'Chế độ Xem phân ca',kho:'Phân ca vị trí Kho - All in one',tn:'Phân ca thu ngân'})[x]+'</label>').join('')
 +nut('Cập nhật',L.some(x=>x.c),'luu()')+(cd.kho?nut('Cập nhật vị trí Kho - All in one',L.some(x=>x.kc),'luu()'):'')+(cd.tn?nut('Cập nhật thu ngân',L.some(x=>x.tc),'luu()'):'')
 +'<table><tbody>'+NV.map(u=>{let t=0;const o=[0,1,2,3,4,5,6].map(i=>[0,1,2,3,4,5].map(c=>{const d=cong(tu,i),x=doc(k(u,d,c));if(x.v)t+=+H[c];return '<td><input style="width:22px" readonly title="'+vn(d)+'" value="'+(x.v?H[c]:'')+'" data-allinone='+!!x.k+' data-cashier-shift='+!!x.t+' data-ischanged='+!!x.c+' data-isallinonechanged='+!!x.kc+' data-is-cashier-shift-changed='+!!x.tc+' onclick="bam(\\''+u+'\\',\\''+d+'\\','+c+')"></td>'}).join('')).join('');return '<tr><td title="Bạn '+u+' - x"><span>'+u+' - Bạn '+u+'</span></td><td id=sumShift_'+u+'>'+t+'</td>'+o+'</tr>'}).join('')+'</tbody></table>':'');
 document.getElementById('xem').onclick=xem;document.getElementById('tu').onkeydown=e=>{if(e.key!=='Enter')return;const m=e.target.value.split('/');tu=m[2]+'-'+m[1]+'-'+m[0];ve()};}
function xem(){lan++;tai=true;S={};ve();setTimeout(()=>{tai=false;hien=KIEU==='hong'?false:KIEU==='cham'&&lan<2?false:true;ve()},400)}
function mode(x){cd[x]=cd[x]?0:1;ve()}
function bam(u,d,c){const x=doc(k(u,d,c));if(cd.kho){if(x.v){x.k=!x.k;x.kc=1}}else if(cd.tn){for(let j=0;j<6;j++){const y=doc(k(u,d,j));if(y.v){y.t=!y.t;y.tc=1}}}else if(cd.sua){x.v=x.v?0:1;x.c=1}ve()}
function luu(){for(const x in S){const y=S[x];DB[x]={v:y.v,k:y.k,t:y.t};y.c=y.kc=y.tc=0}ve()}
ve();</script>`;
(async () => {
  const { lichRoutes } = await import('../src/lich.js'), KHOA = 'a'.repeat(36);
  const R = lichRoutes({ session: 0, body: 0, kvGet: async () => KHOA, kvSet: 0, notify: 0, staffNames: 0, fail: 0 }), u = 'https://app.test/api/lich/s/' + KHOA + '/mwg.user.js', js = await (await R._userscript({}, { url: u }, new URL(u))).text().then(t => t.replace('doiCho(xem, 60000)', 'doiCho(xem, 6000)').replace('doiCho(co, 20000)', 'doiCho(co, 5000)'));   // trang hết đăng nhập: , không ra bảng: khỏi đợi lâu
  const br = await chromium.launch(); let sai = 0, tong = 0; const la = (t, ok, x) => { tong++; if (!ok) { sai++; console.log('SAI', t, JSON.stringify(x)); } };
  await Promise.all(['san', 'moi', 'cham', 'hong', 'dn'].map(async kieu => {
    const p = await (await br.newContext()).newPage(), bao = []; let da = false, nhap = null, xong; const het = new Promise(r => { xong = r; }); p.on('dialog', d => d.dismiss());
    await p.route('**/*', r => r.fulfill({ contentType: 'text/html', body: trang(kieu) }));
    await p.exposeFunction('__goi', (m, url, data) => { const b = data ? JSON.parse(data) : 0; if (url.includes('/xc/cho')) { if (da) return '{}'; da = true; return JSON.stringify({ lenh: { id: 'L1', w: W, days: LICH, nam: NAM } }); } if (url.includes('/lich/import')) nhap = b; if (url.includes('/xc/bao')) { bao.push(b); if (b.st !== 'chay') xong(b); } return '{"ok":1}'; });
    await p.addInitScript('window.GM_xmlhttpRequest=o=>window.__goi(o.method,o.url,o.data).then(t=>o.onload({responseText:t}));' + `window.addEventListener('DOMContentLoaded',()=>{${js}\n});`);
    await p.goto('https://office.thegioididong.com/quan-ly-phan-ca');
    const k = await Promise.race([het, new Promise(r => setTimeout(() => r({ st: 'hết giờ' }), 55e3))]);
    if (kieu === 'hong') la(kieu, k.st === 'loi' && /Đã bấm Xem 3 lần/.test(k.loi) && await p.evaluate('xemLan()') === 3, k);
    else if (kieu === 'dn') la(kieu, k.st === 'loi' && /hết phiên đăng nhập/.test(k.loi), k);
    else {
      la(kieu + ': chạy xong', k.st === 'xong', k); const DB = await p.evaluate('DB'), lech = [], kho = [], tn = {};
      D.forEach(d => NV.forEach(u => { for (let c = 0; c < 6; c++) { const x = DB[u + d + c] || {}, on = LICH[d][u].includes(String(c + 1)); if (!!x.v !== on) lech.push(u + d + c); if (on && !!x.k !== (NAM[u] === 1)) kho.push(u + d + c); if (on && x.t) (tn[d] = tn[d] || new Set()).add(u); } }));
      la(kieu + ': ca đã lưu đúng lịch', !lech.length, lech); la(kieu + ': Kho = nam', !kho.length, kho); la(kieu + ': Thu ngân 2 nữ mỗi ngày', D.every(d => tn[d] && [...tn[d]].sort().join() === '103,104'), Object.keys(tn)); la(kieu + ': gửi lịch về app', nhap && nhap.people.length === 4, nhap);
    }
  }));
  await br.close(); console.log(sai ? 'Sai ' + sai + '/' + tong : 'Đạt cả ' + tong); process.exit(sai ? 1 : 0);
})();
