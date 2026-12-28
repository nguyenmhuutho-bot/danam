// Thử src/mwgphep.js trên trang giả lập Đăng ký phép hộ (AngularJS, ui-select, select2, datepicker thật; tên và số bịa).
// Chuẩn bị 1 lần ở thư mục tạm: npm i angular@1.6.10 angular-sanitize@1.6.10 ui-select@0.19.8 jquery@2.2.4 bootstrap-datepicker@1.9.0 select2@4.0.13 bootstrap@3.4.1
// Chạy: node app/tools/thu-mwgphep.cjs <thư mục đó>/node_modules. Phải "Đạt cả".
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), N = process.argv[2], doc = f => fs.readFileSync(path.join(N, f), 'utf8');
const LIB = { 'jq.js': 'jquery/dist/jquery.js', 'bs.js': 'bootstrap/dist/js/bootstrap.js', 'bs.css': 'bootstrap/dist/css/bootstrap.css', 'ng.js': 'angular/angular.js', 'sn.js': 'angular-sanitize/angular-sanitize.js', 'ui.js': 'ui-select/dist/select.js', 'ui.css': 'ui-select/dist/select.css', 'dp.js': 'bootstrap-datepicker/dist/js/bootstrap-datepicker.js', 's2.js': 'select2/dist/js/select2.full.js', 's2.css': 'select2/dist/css/select2.css' };
const O = {
  ui: `<ui-select multiple ng-model="o.ds" theme="bootstrap" on-select="chon($item)" style="width:100%"><ui-select-match placeholder="Nhập tên hoặc mã">{{$item.User}} - {{$item.Ten}}</ui-select-match><ui-select-choices refresh="tim($select.search)" refresh-delay="300" repeat="x in ds | limitTo:10"><div>{{x.User}} - {{x.Ten}}</div></ui-select-choices></ui-select>`,
  bang: `<div><input class="form-control" ng-model="o.q" placeholder="Mã nhân viên"><button class="btn" ng-click="tim(o.q)">Tìm</button><table class="table"><tr ng-repeat="x in ds" ng-click="chon(x)"><td>{{x.User}}</td><td>{{x.Ten}}</td></tr></table><p>{{o.da ? o.da.User + ' - ' + o.da.Ten : ''}}</p></div>`,
};
const trang = (c) => `<!doctype html><html ng-app="office"><head><meta charset=utf-8><link rel=stylesheet href="/l/bs.css"><link rel=stylesheet href="/l/ui.css"><link rel=stylesheet href="/l/s2.css"><script src="/l/jq.js"></script><script src="/l/bs.js"></script><script src="/l/ng.js"></script><script src="/l/sn.js"></script><script src="/l/ui.js"></script><script src="/l/dp.js"></script><script src="/l/s2.js"></script></head><body>
<div class="page-content" ng-controller="LeftHelpRegistryController"><div class="col-md-6"><label>Nhân viên</label><searchemployee id="tmp" lstuser="user" text="Tìm" ng-model="Vacation.VacationUser"></searchemployee>
<label>Chọn loại phép</label><select class="form-control select2" ng-model="Vacation.VacationTypeID"><option ng-repeat="item in vacationType" ng-value="item.VacationTypeID">{{item.VacationTypeName}}</option></select>
<div class="form-group" ng-show="Vacation.VacationTypeID == 2"><textarea ng-model="Vacation.UnpaidLeaveReasonNote"></textarea></div>
<div id="dateVacation" class="input-group date-picker input-daterange" data-date="10/11/2012" data-date-format="dd/mm/yyyy"><input type="text" autocomplete="off" class="form-control" style="width:45%" name="from" ng-model="Vacation.DateStart1"><input type="text" autocomplete="off" class="form-control pull-right" style="width:45%" name="to" ng-model="Vacation.DateEnd1"></div>
<label>Thời gian nghỉ phép</label><select class="form-control select2" ng-model="Vacation.VacationTimeID" ng-disabled="IsVacationTime"><option ng-repeat="item in vacationTime" ng-value="{{item.VacationTimeID}}">{{item.VacationTimeName}}</option></select>
<label>Người duyệt</label><div class="input-group"><select class="form-control select2" ng-model="Vacation.ConfirmUser" id="target" ng-disabled="isDis"><option ng-repeat="item in approvers" selected="selected" ng-value="item.Username">{{item.UserInfo}}</option></select></div>
<label class="control-label" ng-if="mess != ''" style="color:red">{{mess}}</label><div><button class="btn btn-primary" ng-click="addVacation()" ng-if="mess == ''">Cập nhật</button><button hidden id="btnApproved"></button></div></div>
<div class="col-md-4" ng-show="ShowInfo"><p>Số ngày phép tiêu chuẩn: <b class="pull-right">12</b></p><p style="color:red">{{VacationDate.RemainMess}} <b class="pull-right">{{VacationDate.RemainDate > 0 ? VacationDate.RemainDate : null}}</b></p></div>
<div class="modal fade in" id="modalApprove"><div class="modal-dialog"><div class="modal-content"><div class="modal-body"><p>Bạn có đồng ý duyệt phép?</p><label><input type=checkbox> Tạo yêu cầu khóa</label></div><div class="modal-footer"><button class="btn btn-primary" onclick="__ghi('DONGY')">Đồng ý</button></div></div></div></div></div>
<div id="Loading" style="position:fixed;inset:0;background:rgba(255,255,255,.8)"></div><div id="toast-container"></div>
<script>const C=${JSON.stringify(c)};window.ShowLoading=()=>$('#Loading').show();window.HideLoading=()=>$('#Loading').fadeOut();
const NV=[{User:'90201',Ten:'Nguyễn Tâm'},{User:'90101',Ten:'Nguyễn An'},{User:'190101',Ten:'Trần Bê'},{User:'58250',Ten:'Quản Lý'},{User:'90102',Ten:'Nguyễn Bình'},{User:'90103',Ten:'Nguyễn Chi'},{User:'90104',Ten:'Nguyễn Dũng'}];
angular.module('office',['ngSanitize','ui.select']).directive('searchemployee',()=>({restrict:'E',template:${JSON.stringify(O[c.o || 'ui'])},controller:['$scope','$timeout',function(s,t){s.o={ds:[]};s.ds=[];s.tim=q=>{if(!q){s.ds=[];return}t(()=>{s.ds=NV.filter(x=>(x.User+x.Ten).includes(q)).concat(C.trung?[{User:q,Ten:'Người Khác'}]:[])},500)};s.chon=x=>{s.o.da=x;s.ds=[];s.nhan(x)};if(C.san)s.o.ds=[NV[3]]}]}))
.controller('LeftHelpRegistryController',['$scope','$timeout',function(s,t){s.Vacation={VacationTypeID:-1,VacationTimeID:1,ConfirmUser:C.duyet==='khac'?'1':C.go?'':'58250'};s.mess='';s.VacationDate={};s.ShowInfo=false;
t(()=>{s.vacationType=[{VacationTypeID:-1,VacationTypeName:'--Chọn loại phép--'},...(C.khong?[]:[{VacationTypeID:1,VacationTypeName:'Nghỉ phép thường niên'}]),{VacationTypeID:2,VacationTypeName:'Nghỉ không lương'}];if(!C.tg)s.vacationTime=[{VacationTimeID:1,VacationTimeName:'Cả ngày'},{VacationTimeID:2,VacationTimeName:'Buổi sáng'}];else{s.Vacation.VacationTimeID=C.tg===2?null:-1;t(()=>{s.vacationTime=C.tg===3?[{VacationTimeID:-1,VacationTimeName:'--Chọn thời gian--'},{VacationTimeID:2,VacationTimeName:'Buổi sáng'},{VacationTimeID:3,VacationTimeName:'Theo ca'}]:C.tg===2?[{VacationTimeID:1,VacationTimeName:'Cả ngày'},{VacationTimeID:2,VacationTimeName:'Buổi sáng'}]:[{VacationTimeID:-1,VacationTimeName:'--Chọn thời gian--'},{VacationTimeID:2,VacationTimeName:'1/2 ngày (sáng)'},{VacationTimeID:1,VacationTimeName:'1 ngày'}]},C.tg===1?6500:0)}s.approvers=C.go?[{Username:'',UserInfo:'--Chọn người duyệt--'}]:C.duyet==='khac'?[{Username:'1',UserInfo:'1 - Sếp Khác'}]:[{Username:'58250',UserInfo:'58250 - Quản Lý'}];HideLoading()},700);
s.nhan=x=>{s.Vacation.VacationUser=x.User;ShowLoading();t(()=>{if(C.khong){if(C.khong!==1)$('#toast-container').append('<div class="toast">'+C.khong+'</div>');HideLoading();return}s.ShowInfo=true;s.VacationDate={RemainMess:'Tổng số ngày phép đến thời điểm hiện tại:',RemainDate:C.con};HideLoading()},900)};
if(C.go){s.isDis=C.go===6;const NG=[{id:'58250',ten:'Quản Lý'},{id:'158250',ten:'Người Lạ'},{id:'7',ten:'Quản Lý Kho'}],dung=()=>{const e=$('#target');if(e.data('select2'))return;e.select2({width:'300px',minimumInputLength:2,ajax:{delay:250,transport:(p,ok)=>{const q=p.data.term||p.data.q||'';setTimeout(()=>ok({results:C.go===4?[]:NG.filter(x=>(x.id+' '+x.ten).includes(q)).map(x=>C.go===3?{id:'u'+x.id,text:x.ten}:{id:x.id,text:x.id+' - '+x.ten})}),700);return{abort(){}}}}}).on('select2:select',v=>{if(C.go!==5)t(()=>{s.Vacation.ConfirmUser=v.params.data.id.replace('u','')})})};if(C.go===2)$(()=>$('#target').one('mousedown',()=>setTimeout(dung,300)));else t(dung,C.go===6?500:5500)}
s.addVacation=()=>{if(s.Vacation.VacationTimeID!==1){$('#toast-container').append('<div class="toast">Chưa chọn thời gian nghỉ</div>');return}window.__ghi(JSON.stringify(s.Vacation));ShowLoading();t(()=>{HideLoading();if(C.kq==='hoi')$('#modalApprove').modal('show');else if(C.kq==='alert')alert('Đăng ký thành công');else if(C.kq==='im')return;else $('#toast-container').append('<div class="toast">'+(C.kq||'Đăng ký phép thành công')+'</div>')},600)};
}]);$(()=>{$('.date-picker').datepicker({autoclose:true})});</script></body></html>`;
const DON = { don: { id: 'd1', u: '90101', full: 'Nguyễn An', ngay: '28/12/2026', duyet: '58250', dten: 'Quản Lý' } };
let br, hong = 0;
async function thu(ten, c, viec, xet, o = {}) {
  const p = await br.newPage({ viewport: { width: 1200, height: 850 } }), ghi = [], bao = []; let lan = 0; const loi = []; p.on('pageerror', e => loi.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => 0));
  await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.pathname.startsWith('/l/')) return r.fulfill({ contentType: u.pathname.endsWith('css') ? 'text/css' : 'text/javascript', body: doc(LIB[u.pathname.slice(3)]) }); if (/dang-ky-phep-ho/.test(u.pathname)) { lan++; return r.fulfill({ contentType: 'text/html; charset=utf-8', body: trang(c) }); } return r.fulfill({ status: 404, body: '' }); });
  await p.exposeFunction('__ghi', x => { ghi.push(x); }); await p.exposeFunction('__app', (m, u, d) => { if (/viec/.test(u)) { const v = lan === 1 && !bao.length ? viec : {}; return JSON.stringify(v); } const x = JSON.parse(d); bao.push(x); return JSON.stringify(x.bam ? (o.dung ? { dung: 1 } : { ok: 1 }) : { ok: 1 }); });
  await p.addInitScript(`(()=>{const K58=${o.tay ? '{}' : '{phep:true}'},API='https://app.test/api/lich/import',KEY='k';const GM_xmlhttpRequest=o=>{__app(o.method,o.url,o.data||'').then(t=>o.onload({responseText:t}))};${o.an ? "Object.defineProperty(document,'hidden',{get:()=>true});" : ''}const lam=()=>{(function(){${o.ma}})()};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',lam);else lam()})()`);
  await p.goto('https://newinsite.thegioididong.com/office/dang-ky-phep-ho');
  const t0 = Date.now(), cuoi = () => bao.find(x => x.st || x.quet); while (Date.now() - t0 < (o.ms || 40000) && !cuoi()) await p.waitForTimeout(200); await p.waitForTimeout(o.ms ? 0 : 300);
  const V = ghi.filter(x => x[0] === '{').map(x => JSON.parse(x)), k = cuoi(), ok = !loi.length && xet({ k, V, ghi, bao }); if (!ok) hong++; console.log((ok ? '✓ ' : '✗ ') + ten + ' (' + Math.round((Date.now() - t0) / 1000) + 's)' + (ok ? '' : ' → ' + JSON.stringify({ k, V, ghi, loi }).slice(0, 900))); await p.close();
}
(async () => {
  const ma = (await import(path.resolve(__dirname, '../src/mwgphep.js'))).PHEP; br = await chromium.launch(); const T = (a, b, c, d, o) => thu(a, b, c, d, { ma, ...o }), Q = { quet: { u: '90101', full: 'Nguyễn An' } };
  const dung = V => V.length === 1 && V[0].VacationUser === '90101' && V[0].VacationTypeID === 1 && V[0].DateStart1 === '28/12/2026' && V[0].DateEnd1 === '28/12/2026' && V[0].ConfirmUser === '58250';
  const L = [
    () => T('Quét còn 2', { con: 2 }, Q, ({ k, V }) => k.n === 2 && !V.length),
    () => T('Quét hết phép (ô số trống) = 0', { con: 0 }, Q, ({ k, V }) => k.n === 0 && !V.length),
    () => T('Quét, ô nhân viên kiểu bảng + nút Tìm', { con: 1.5, o: 'bang' }, Q, ({ k }) => k.n === 1.5),
    () => T('Trang không hiện dòng số phép thì báo 0', { con: 0, khong: 1 }, Q, ({ k, V }) => k.n === 0 && /Nghỉ không lương/.test(k.kx) && !V.length),
    () => T('Trang báo lỗi máy chủ thì không ghi 0', { con: 0, khong: 'Lỗi kết nối máy chủ' }, Q, ({ k }) => k.n == null && /Lỗi kết nối/.test(k.loi)),
    () => T('Gửi đơn mà không có dòng số phép: hết phép, không bấm', { con: 0, khong: 1 }, DON, ({ k, V }) => k.st === 'loi' && k.k === 'web' && k.n === 0 && !V.length),
    () => T('Gửi đơn đúng, bấm đúng 1 lần', { con: 1 }, DON, ({ k, V }) => k.st === 'xong' && dung(V)),
    () => T('Gửi đơn ở cửa sổ thu nhỏ', { con: 1 }, DON, ({ k, V }) => k.st === 'xong' && dung(V), { an: 1 }),
    () => T('Gửi đơn, trang báo bằng alert', { con: 1, kq: 'alert', o: 'bang' }, DON, ({ k, V }) => k.st === 'xong' && dung(V)),
    () => T('MWG từ chối thì báo nguyên văn', { con: 1, kq: 'Ngày nghỉ đã được đăng ký' }, DON, ({ k, V }) => k.st === 'loi' && k.k === 'web' && /đã được đăng ký/.test(k.ghi) && V.length === 1),
    () => T('"Không thành công" không tính là xong', { con: 1, kq: 'Đăng ký không thành công' }, DON, ({ k }) => k.st === 'loi'),
    () => T('Trang hỏi duyệt luôn thì không bấm', { con: 1, kq: 'hoi' }, DON, ({ k, ghi }) => k.st === 'xem' && /đồng ý duyệt phép/.test(k.ghi) && !ghi.includes('DONGY')),
    () => T('Hết phép thì không bấm Cập nhật', { con: 0 }, DON, ({ k, V }) => k.st === 'loi' && k.k === 'web' && !V.length),
    () => T('App bảo dừng thì không bấm', { con: 1 }, DON, ({ k, V, bao }) => !k && !V.length && bao.some(x => x.bam), { dung: 1, ms: 14000 }),
    () => T('Trùng mã 2 người thì không chọn', { con: 1, trung: 1 }, DON, ({ k, V }) => k.st === 'loi' && !V.length),
    () => T('Ô có sẵn người khác thì dừng', { con: 1, san: 1 }, DON, ({ k, V }) => k.st === 'loi' && !V.length),
    () => T('Không có người duyệt đúng thì không gửi', { con: 1, duyet: 'khac' }, DON, ({ k, V }) => k.st === 'loi' && /người duyệt/i.test(k.ghi) && !V.length),
    () => T('Ô người duyệt dựng trễ, phải gõ tìm', { con: 1, go: 1 }, DON, ({ k, V }) => k.st === 'xong' && dung(V)),
    () => T('Ô người duyệt chỉ dựng khi bấm vào, cửa sổ thu nhỏ', { con: 1, go: 2 }, DON, ({ k, V }) => k.st === 'xong' && dung(V), { an: 1 }),
    () => T('Danh sách người duyệt không ghi mã: nhận theo đúng họ tên', { con: 1, go: 3 }, DON, ({ k, V }) => k.st === 'xong' && dung(V)),
    () => T('Gõ tìm không ra người duyệt thì không gửi', { con: 1, go: 4 }, DON, ({ k, V }) => k.st === 'loi' && /không ra/.test(k.ghi) && /Chọn người duyệt/.test(k.dbg) && !V.length, { ms: 70000 }),
    () => T('Chọn rồi mà form chưa ghi nhận thì không gửi', { con: 1, go: 5 }, DON, ({ k, V }) => k.st === 'loi' && /chưa ghi nhận/.test(k.ghi) && !V.length),
    () => T('Ô người duyệt bị khoá thì không gửi', { con: 1, go: 6 }, DON, ({ k, V }) => k.st === 'loi' && /khoá ô/.test(k.ghi) && !V.length),
    () => T('Thời gian nghỉ hiện trễ, tên "1 ngày"', { con: 1, tg: 1 }, DON, ({ k, V }) => k.st === 'xong' && dung(V) && V[0].VacationTimeID === 1),
    () => T('Ô ghi Cả ngày mà form còn trống', { con: 1, tg: 2, go: 1 }, DON, ({ k, V }) => k.st === 'xong' && dung(V) && V[0].VacationTimeID === 1),
    () => T('Không có lựa chọn cả ngày thì dừng, ghi rõ trang đang có gì', { con: 1, tg: 3 }, DON, ({ k, V, bao }) => k.st === 'loi' && /Buổi sáng, Theo ca/.test(k.ghi) && !V.length && !bao.some(x => x.bam)),
    () => T('Người mở trang bằng tay: đứng im', { con: 1 }, DON, ({ k, bao }) => !k && !bao.length, { tay: 1, ms: 8000 }),
  ];
  const X = L.slice(); await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(async () => { while (X.length) await X.shift()(); })); await br.close(); console.log(hong ? 'HỎNG ' + hong : 'Đạt cả'); process.exit(hong ? 1 : 0);
})();
