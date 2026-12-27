// Thử script CVQL khi trang Điều phối bị treo (trang giả lập, đồng hồ 3 phút rút còn 15 giây): node app/tools/thu-cvql.cjs <tệp script> [A,B,…]
// Tệp script lấy bằng cvql-script.mjs lay. Xem số lần nạp trang + số đơn đã gán: H phải nạp 1 lần, D dừng ở 3 lần, A C E E2 F gán đủ 4/4.
const {chromium}=require('playwright'),fs=require('fs');
let src=fs.readFileSync(process.argv[2],'utf8');
const rp=(a,b)=>{if(!src.includes(a))throw new Error('thiếu '+a);src=src.split(a).join(b)};
if(src.includes('const F5_MS'))rp('const F5_MS = 3 * 60000','const F5_MS = 15000');
rp('waitFor(getDlg, 20000)','waitFor(getDlg, 1500)');rp('!isLoading(), 15000)','!isLoading(), 1000)');rp('!isLoading(), 45000)','!isLoading(), 2000)');rp('30000, 500\n    );','3000, 300\n    );');rp('const CV_STEP_MAX_MS = 6 * 60e3','const CV_STEP_MAX_MS = 40e3');
rp('setTimeout(() => end(null), 15000)','setTimeout(() => end(null), 500)');
const HTML=`<!doctype html><meta charset=utf-8><body><select id=ddlOutputStoreID><option value="-1">Tất cả</option><option value="1896">1896 - ĐMM_DNA_NHS - 7 Lê Văn Hiến</option></select><select id=ddlInputStoreID><option value="-1">Tất cả</option><option value="1896">1896 - x</option></select><select id=ddlStatusID><option value=0>Tất cả</option></select><button ng-click="PMSaleOrderGetAllByDelivery()">Tìm</button><button ng-click="AddUserDeliveryPopup()">Gán</button><table><tbody id=tb></tbody></table>
<script>(async()=>{const K=await __st();const q=s=>document.querySelector(s),B=q('[ng-click="PMSaleOrderGetAllByDelivery()"]');
if(K.hong==='trang'){B.remove();}
const ve=l=>{q('#tb').innerHTML=l.map(o=>'<tr ng-repeat="item in lstSaleOrders" data-c="'+o.c+'"><td><input type=checkbox></td><td></td><td>23:00<br>(Xe máy)<br>IN Đ.HÀNG Chờ giao</td><td><span ng-bind-html="item.DELIVERYADDRESS">1 A, Phường Ngũ Hành Sơn, Đà Nẵng</span> (1km)</td><td>'+(o.nv?'ĐP: 1 - QL<br>NV: '+o.nv+' - A':'')+'</td><td><a>'+o.c+'</a><br>ĐMM_DNA_NHS - 7 Lê Văn Hiến<br>Callcenter 1</td></tr>').join('')};
B.onclick=async()=>{q('#tb').innerHTML='<tr><td>Đang tải dữ liệu</td></tr>';const l=await __ds();if(K.hong==='xoay')return;setTimeout(()=>ve(l),200)};
q('[ng-click="AddUserDeliveryPopup()"]').onclick=async()=>{if(await __popupHong())return;const c=document.querySelector('#tb input:checked')?.closest('tr').dataset.c;const d=document.createElement('div');d.className='ngdialog';d.innerHTML='<input id=txtDeliverySearch><button ng-click="SearchUser()">t</button><table><tbody></tbody></table><button ng-click="AddUserManyDelivery()">Lưu</button><a class=ngdialog-close>x</a>';document.body.append(d);d.querySelector('.ngdialog-close').onclick=()=>d.remove();
d.querySelector('[ng-click="SearchUser()"]').onclick=()=>{d.querySelector('tbody').innerHTML='<tr ng-repeat="item in lstDeliveryUser"><td><input type=checkbox> </td><td>'+d.querySelector('#txtDeliverySearch').value+' - Nguyễn Văn A</td></tr>';d.querySelector('tr').innerHTML='<td>'+d.querySelector('#txtDeliverySearch').value+' - Nguyễn Văn A<input type=checkbox></td>'};
d.querySelector('[ng-click="AddUserManyDelivery()"]').onclick=async()=>{await __luu(c,d.querySelector('#txtDeliverySearch').value);d.remove()}};
})()</script>`;
const URLDP='https://logistic.thegioididong.com/Delivery/CoordinateDeliveryList';
let br;
async function chay(ten,{tai,popup,luu,st={},giay=60,vai='may',url=URLDP,html=HTML,luc,dk,dau='01896'}){
 const c=await br.newContext(),p=await c.newPage();let n=0,lan=0,pc=0;const T0=Date.now();
 const D=['A1','A2','A3','A4'].map((x,i)=>({c:dau+'SO2612069000'+i,nv:''}));
 const ST={appLink:'https://app.test/?cvql=k',running:false,unOn:false,workOn:false,usePC:false,kho:'1896',routeOn:false,filter:'shop_online',ver:'4.17.0',...st};const gui=[],lam=[],tin=[];
 await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith(url.split('?')[0])){n++;lan=0;return r.fulfill({contentType:'text/html; charset=utf-8',body:html});}return r.abort();});
 await p.exposeFunction('__st',()=>({hong:(tai||(()=>''))(n)}));await p.exposeFunction('__ds',()=>D);
 await p.exposeFunction('__popupHong',()=>{pc++;lan++;return !!(popup&&popup(n,lan))});
 await p.exposeFunction('__luu',(cc,nv)=>{D.find(o=>o.c===cc).nv=nv;return luu&&luu(n,cc)});
 await p.exposeFunction('__dat',(k,v)=>{ST[k]=JSON.parse(v)});await p.exposeFunction('__tatca',()=>JSON.stringify(ST));
 await p.exposeFunction('__xhr',(u,d)=>{const t=u.split('/').pop();if(t!=='poll')gui.push([t,JSON.parse(d||'{}')]);return '{"ok":true,"cmds":[]}'});await p.exposeFunction('__lam',d=>{lam.push(d)});
 p.on('dialog',d=>d.accept().catch(()=>0));const loi=[];p.on('pageerror',e=>loi.push(e.message));
 await p.addInitScript(`(()=>{if(self!==top)return;const go=async()=>{const ST=JSON.parse(await __tatca());const L={};const ch=v=>v===undefined?v:JSON.parse(JSON.stringify(v));
 const G={GM_getValue:(k,m)=>k in ST?ch(ST[k]):m,GM_setValue:(k,v)=>{ST[k]=ch(v===undefined?null:v);__dat(k,JSON.stringify(ST[k]))},GM_listValues:()=>Object.keys(ST),GM_addValueChangeListener:(k,f)=>0,GM_registerMenuCommand:()=>0,GM_getTab:f=>f({}),GM_saveTab:()=>0,GM_openInTab:()=>0,GM_xmlhttpRequest:o=>{__xhr(o.url,o.data).then(t=>o.onload&&o.onload({status:200,responseText:t}))},unsafeWindow:window,K58:{may:${vai==='may'},viec:'${vai==='may'?'':vai}',ten:'t',goi:()=>0,lam:d=>__lam(d)}};
 window.__ST=ST;(function({GM_getValue,GM_setValue,GM_listValues,GM_addValueChangeListener,GM_registerMenuCommand,GM_getTab,GM_saveTab,GM_openInTab,GM_xmlhttpRequest,unsafeWindow,K58}){${src}
})(G)};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go,{once:true});else go()})()`);
 await p.goto(url);if(luc)setTimeout(()=>p.evaluate(luc).catch(()=>0),25000);
 while(Date.now()-T0<giay*1000){await new Promise(r=>setTimeout(r,500));if(dk&&dk({n,D,gui,ST}))break;}
 console.log(`\n== ${ten} · ${Math.round((Date.now()-T0)/1000)}s · nạp trang ${n} lần · đã gán ${D.filter(o=>o.nv).length}/4 · popup ${pc}`);
 gui.filter(x=>x[0]!=='nvdon'&&x[0]!=='don').forEach(x=>console.log('  app',x[0],JSON.stringify(x[1]).slice(0,330)));
 console.log('  log',JSON.stringify((ST.logs||[]).slice().reverse()).slice(0,1500));if(lam.length)console.log('  lam',JSON.stringify(lam));if(loi.length)console.log('  LỖI',loi.slice(0,3));
 console.log('  còn hàng chờ',JSON.stringify(ST.cv_ganQueue||[]).slice(0,200),'GD',JSON.stringify(ST.mayLacGD||null));await c.close();
}
const lenh=()=>({kind:'gan',app:true,codes:[0,1,2,3].map(i=>'01896SO2612069000'+i),staff:'900001',by:'ADMIN',text:'Gán 4 đơn',id:'x1',at:Date.now()});
const xong=o=>o.gui.some(x=>x[0]==='res'&&x[1].retry===false);
const NVx=[{u:'900001',name:'A',on:true,from:'00:00',to:'23:59'}];
const Q={
 A:()=>chay('A popup đơ lần nạp 1, gán 4 đơn',{popup:n=>n===1,st:{cv_ganQueue:[lenh()]},dk:xong}),
 B:()=>chay('B trang thiếu nút lần 1, để yên',{tai:n=>n===1?'trang':'',giay:40}),
 C:()=>chay('C đơ từ đơn thứ 3 (đơn 3 đã lưu nhưng trang đứng)',{popup:(n,l)=>n===1&&l>3,luu:(n,c)=>n===1&&c.endsWith('2')?new Promise(()=>0):0,st:{cv_ganQueue:[lenh()]},dk:xong}),
 D:()=>chay('D popup hỏng mãi',{popup:()=>true,st:{cv_ganQueue:[lenh()]},dk:xong,giay:58}),
 E:()=>chay('E quét tự động, bảng xoay mãi lần 1',{tai:n=>n===1?'xoay':'',st:{running:true,pendingScan:true,extraStaff:NVx,interval:30},dau:'00001',giay:45,dk:o=>o.D.every(x=>x.nv)&&o.gui.some(x=>x[0]==='nvdon')}),
 E2:()=>chay('E2 quét tự động, popup đơ lần 1',{popup:(n,l)=>n===1&&l>1,st:{running:true,pendingScan:true,extraStaff:NVx,interval:30},dau:'00001',giay:58,dk:o=>o.D.every(x=>x.nv)&&o.gui.some(x=>x[0]==='nvdon')}),
 G:()=>chay('G Quét lại từ app, bảng xoay mãi lần 1',{tai:n=>n===1?'xoay':'',st:{cv_ganQueue:[{kind:'ds',app:true,text:'Quét lại',id:'q1',at:Date.now()}]},dk:o=>o.gui.some(x=>x[0]==='res'&&!x[1].retry),giay:45}),
 K:()=>chay('K kiểm đơn chưa gán theo giờ, xoay lần 1',{tai:n=>n===1?'xoay':'',st:{unOn:true,unFrom:'00:00',unTo:'23:59'},dk:o=>o.gui.some(x=>x[0]==='nvdon'),giay:45}),
 L:()=>chay('L xoay mãi mọi lần',{tai:()=>'xoay',st:{running:true,pendingScan:true,extraStaff:NVx,interval:30},dau:'00001',giay:50}),
 F:()=>chay('F để yên 25 giây rồi mới có lệnh',{luc:`__ST.cv_ganQueue=${JSON.stringify([lenh()])};__dat('cv_ganQueue',JSON.stringify(__ST.cv_ganQueue))`,dk:xong}),
 H:()=>chay('H trang tốt, để yên',{giay:50}),
 I:()=>chay('I tab Kiểm quỹ đứng im',{vai:'tien',url:'https://accounting.dienmayxanh.com/payment/filed-receive-money',html:'<!doctype html><meta charset=utf-8><body>trắng',st:{cv_chain:{id:'c1',par:1,keys:['tien'],i:0,start:Date.now(),stepStart:Date.now()}},giay:50}),
 J:()=>chay('J tab việc không khởi động',{st:{cv_chain:{id:'c1',par:1,keys:['tien'],i:0,start:Date.now(),stepStart:Date.now()}},giay:30}),
};
(async()=>{br=await chromium.launch();const k=process.argv[3]?process.argv[3].split(','):Object.keys(Q);await Promise.all(k.map(x=>Q[x]()));await br.close();})();
