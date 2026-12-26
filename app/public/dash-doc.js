/* ĐỌC SỐ CHẮC (26/12, app 4.96.0): lớp đối chiếu cho ảnh up ở Số liệu, nạp sau script chính của dash.html (dùng chung STATE, Norm, goiAI… của trang đó).
   1. Bộ đọc chữ chạy ngay trên máy (tesseract 5.1.1, cùng kho lưu doc-chu-v1 với Bảo hành khách) đọc lại từng ô mà AI đã đọc: khớp thì nhận, lệch thì xét tiếp.
   2. Ô lệch: dùng phép tính (tổng, tỉ trọng, thực hiện ÷ target, target đã khoá) để chọn số đúng; chưa phân được thì cho AI đọc lại lần 2; vẫn chưa thì để Anh chọn (S.cho).
   3. Khoá tháng (meta/khoaThang {'YYYY-MM': {mon:[{t,l,g}], chot, nganh:{ten:tb3t}}}): danh sách môn và target chỉ đổi đầu tháng, dòng lạ không bao giờ thành môn mới.
   Bộ đọc chữ không chạy được (máy yếu, mất mạng) thì mọi thứ vẫn chạy như cũ. */
(function(){
'use strict';
const CDN = 'https://cdn.jsdelivr.net/npm/', TEP = [
  ['tesseract.js-core@5.1.1/tesseract-core-simd-lstm.wasm.js', 'ce20eda9533cbed1e6c2b4276fbae1e0adc61b6754b5513084be601787b457cf'],
  ['tesseract.js@5.1.1/dist/worker.min.js', 'aca1229639fc9907d86f96e825955a2b7c5716d17f3bc3acd71f9c7ab66181fc'],
  ['@tesseract.js-data/vie@1.0.0/4.0.0_best_int/vie.traineddata.gz', '2284f610f262a1b19ec8df9f196b9ff6ce38ddb4a66329e998941df4b8961c8d']];
const cho = ms => new Promise(r=>setTimeout(r,ms)), hetGio = (p,ms,t) => Promise.race([p, cho(ms).then(()=>{ throw new Error(t||'lâu quá'); })]);
const giua = a => { const b = [...a].sort((x,y)=>x-y); return b.length ? b[b.length>>1] : 0; };

/* ================= Bộ đọc chữ trên máy ================= */
async function tep([u,bam]){
  const kho = await caches.open('doc-chu-v1').catch(()=>null), dung = async r => { const b = await r.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x=>x.toString(16).padStart(2,'0')).join(''); return h===bam ? b : null; };
  const c = kho && await kho.match(CDN+u).catch(()=>null), cu = c && await dung(c); if(cu) return cu;
  const r = await fetch(CDN+u); if(!r.ok) throw new Error('Mạng yếu'); const b = await dung(r); if(!b) throw new Error('Bộ đọc chữ bị sai');
  if(kho) await kho.put(CDN+u, new Response(b.slice(0))).catch(()=>{}); return b;
}
let MAY = null, TW = null;
const tat = () => { if(TW) TW.terminate(); MAY = TW = null; };
const moMay = () => MAY = MAY || (async()=>{
  const [core,may,vie] = await Promise.all(TEP.map(tep)), u = URL.createObjectURL(new Blob([core,'\n;self.exports=undefined;\n',may],{type:'text/javascript'})), w = TW = new Worker(u); let n = 0; const doi = {};
  w.onmessage = e => { const m = e.data, c = doi[m.jobId]; if(!c || m.status==='progress') return; delete doi[m.jobId]; m.status==='resolve' ? c[0](m.data) : c[1](new Error(String(m.data))); };
  w.onerror = e => { Object.values(doi).forEach(c=>c[1](new Error(e.message||'Bộ đọc chữ lỗi'))); MAY = null; };
  const goi = (action,payload) => new Promise((ok,no)=>{ const jobId = 'j'+(++n); doi[jobId] = [ok,no]; w.postMessage({workerId:'w', jobId, action, payload}); });
  await goi('load',{options:{lstmOnly:true, corePath:'', logging:false}}); await goi('loadLanguage',{langs:[{code:'vie', data:new Uint8Array(vie)}], options:{cacheMethod:'none', gzip:true, lstmOnly:true}});
  await goi('initialize',{langs:'vie', oem:1, config:{}}); URL.revokeObjectURL(u);
  let kieu = '';
  /* psm 11 = tìm chữ rải rác khắp ảnh · 7 = đúng 1 dòng (đọc lại từng ô, chỉ nhận chữ số) */
  return async (cv,psm,chi) => {
    const k = psm+'|'+(chi||''); if(k!==kieu){ await goi('setParameters',{params:{tessedit_pageseg_mode:String(psm), tessedit_char_whitelist:chi||''}}); kieu = k; }
    const b = cv instanceof Blob ? cv : await new Promise(r=>cv.toBlob(r,'image/png')), d = await goi('recognize',{image:new Uint8Array(await b.arrayBuffer()), options:{}, output:{text:false, blocks:true, hocr:false, tsv:false}}), W = [];
    (d.blocks||[]).forEach(k2=>k2.paragraphs.forEach(p=>p.lines.forEach(l=>l.words.forEach(x=>W.push({t:x.text.trim(), c:x.confidence, x0:x.bbox.x0, y0:x.bbox.y0, x1:x.bbox.x1, y1:x.bbox.y1})))));
    return W.filter(x=>x.t);
  };
})().catch(e=>{ MAY = null; throw e; });
/* Ảnh → chỉ còn chữ đậm trên nền trắng (bỏ chữ chìm xám nhạt, nền màu nhạt); giữ nguyên cỡ ảnh */
async function nenTrang(file){
  const bm = await createImageBitmap(file), k = Math.min(1, Math.sqrt(12e6/(bm.width*bm.height))), cv = document.createElement('canvas'); cv.width = Math.round(bm.width*k); cv.height = Math.round(bm.height*k);
  const g = cv.getContext('2d',{willReadFrequently:true}); g.fillStyle = '#fff'; g.fillRect(0,0,cv.width,cv.height); g.drawImage(bm,0,0,cv.width,cv.height); if(bm.close) bm.close();
  const I = g.getImageData(0,0,cv.width,cv.height), d = I.data; let t = 0, n = 0; for(let i=0;i<d.length;i+=4004){ t += d[i]+d[i+1]+d[i+2]; n += 3; } const toi = t/n<95;
  for(let i=0;i<d.length;i+=4){ let a = d[i], b = d[i+1], c = d[i+2]; if(toi){ a = 255-a; b = 255-b; c = 255-c; } const mx = Math.max(a,b,c), mn = Math.min(a,b,c); let v = mx-mn>60 ? mn : (a+b+c)/3; if(v>=170) v = 255; d[i] = d[i+1] = d[i+2] = v; d[i+3] = 255; }
  g.putImageData(I,0,0); return {cv, k};
}
/* Đọc cả ảnh 1 lượt. Trả về chữ + hàm đọc lại từng ô */
async function docAnh(file){
  const doc = await moMay(), {cv,k} = await nenTrang(file), W = cv.width, H = cv.height, png = await new Promise(r=>cv.toBlob(r,'image/png')); cv.width = cv.height = 0;
  const w = await doc(png,11); let bm = null;
  return { w, W, H, k,
    async o(x0,y0,x1,y1){
      x0 = Math.max(0,Math.floor(x0)); y0 = Math.max(0,Math.floor(y0)); x1 = Math.min(W,Math.ceil(x1)); y1 = Math.min(H,Math.ceil(y1)); if(x1-x0<6 || y1-y0<6) return null; bm = bm || await createImageBitmap(png);
      const L = 24, c = document.createElement('canvas'); c.width = x1-x0+2*L; c.height = y1-y0+2*L; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(bm,x0,y0,x1-x0,y1-y0,L,L,x1-x0,y1-y0);
      const r = await doc(c,7,'0123456789.,%-'); c.width = 0; return r.length ? {t:r.map(x=>x.t).join(''), c:Math.min(...r.map(x=>x.c))} : null;
    }, bo(){ if(bm && bm.close) bm.close(); bm = null; } };
}

/* ================= So từng ô ================= */
const COT = { st_nganh_hang:['sl','dt','tt','tb3t'], st_nhan_vien:['sl','dt','tt'], st_thi_dua:['thuc_hien','target','pct_ht','pct_dk'], st_thi_dua_ngay:['thuc_hien','target_ngay','pct_ht'] };
const TEN_O = { sl:'Số lượng', dt:'Doanh thu', tt:'% tỉ trọng', tb3t:'Trung bình 3 tháng', thuc_hien:'Thực hiện', target:'Target', target_ngay:'Target ngày', pct_ht:'% hoàn thành', pct_dk:'% dự kiến' };
/* "1,094" · "7.449" · "14.7%" → mọi cách hiểu có thể */
function so1(t){
  const s = String(t).replace(/[–—]/g,'-').replace(/[^\d.,-]+$/,'').replace(/[.,]+$/,''); if(!/^-?\d[\d.,]*$/.test(s)) return null;
  const A = []; if(/^-?\d{1,3}(,\d{3})+(\.\d+)?$|^-?\d+(\.\d+)?$/.test(s)) A.push(+s.replace(/,/g,'')); if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$|^-?\d+(,\d+)?$/.test(s)) A.push(+s.replace(/\./g,'').replace(',','.'));
  return A.length ? {s, v:[...new Set(A)], d:s.replace(/\D/g,'').replace(/^0+/,'')} : null;
}
/* 2 = đúng · 1 = đúng chữ số nhưng rớt dấu chấm (không tính là lệch) · 0 = khác */
const PC = /^(tt|pct)/, le1 = n => n && /^-?\d+[.,]\d\d$/.test(n.s) ? so1(n.s.slice(0,-1)) : n;   // % luôn ghi 1 số lẻ, dấu % hay bị đọc thành số 7
const hop = (n,v) => !n || v==null ? 0 : n.v.some(x=>Math.abs(x-v)<0.0051) ? 2 : n.d===String(Math.abs(v)).replace(/\D/g,'').replace(/^0+/,'') ? 1 : 0;
const gan = (n,v) => (n.v.concat(!Number.isInteger(v) && !/[.,]/.test(n.s) ? [n.v[0]/10, n.v[0]/100] : [])).reduce((a,b)=>v>0 && Math.abs(Math.log((b||1e-9)/v))<Math.abs(Math.log((a||1e-9)/v)) ? b : a);   // "1,016" có thể là 1016 hoặc 1,016: lấy số cùng cỡ với số AI đọc. "21113" của số có lẻ là 211.13 rớt dấu chấm
function ghepDong(vs, ts){   // các số của 1 dòng AI ↔ các số trên 1 dòng ảnh, đúng thứ tự trái sang phải
  const n = vs.length, m = ts.length, D = Array.from({length:n+1},()=>Array(m+1).fill(0)), h = (i,j)=>hop(PC.test(vs[i].f) ? le1(ts[j].n) : ts[j].n, vs[i].v);
  for(let i=n-1;i>=0;i--) for(let j=m-1;j>=0;j--){ const s = h(i,j); D[i][j] = Math.max(D[i+1][j], D[i][j+1], s ? s+D[i+1][j+1] : 0); }
  const cap = []; let i = 0, j = 0; while(i<n && j<m){ const s = h(i,j); if(s && D[i][j]===s+D[i+1][j+1]){ cap.push([i,j,s]); i++; j++; } else if(D[i][j]===D[i+1][j]) i++; else j++; }
  return { s:D[0][0], chac:cap.filter(c=>c[2]===2).length, cap };
}
async function soi(tb, O){
  const F = COT[tb.loai], R = (tb.data[ARR[tb.loai]]||[]), kq = R.map(()=>({})), TK = O.w.map(w=>({...w, n:so1(w.t), y:(w.y0+w.y1)/2})).filter(w=>w.n);
  const H = giua(TK.map(t=>t.y1-t.y0)) || 30, L = [];
  TK.sort((a,b)=>a.y-b.y).forEach(t=>{ const l = L[L.length-1]; if(l && Math.abs(l.y-t.y)<H*.62){ l.t.push(t); l.y = l.t.reduce((s,x)=>s+x.y,0)/l.t.length; } else L.push({y:t.y, t:[t]}); }); L.forEach(l=>l.t.sort((a,b)=>a.x0-b.x0));
  const V = R.map(r=>F.filter(f=>r[f]!=null).map(f=>({f, v:r[f]}))), n = R.length, m = L.length, G = V.map(vs=>L.map(l=>ghepDong(vs,l.t))), du = (i,j)=>{ const g = G[i][j]; return g.chac>=2 || (g.chac>=1 && V[i].length<=2); };
  const D = Array.from({length:n+1},()=>Array(m+1).fill(0)); for(let i=n-1;i>=0;i--) for(let j=m-1;j>=0;j--) D[i][j] = Math.max(D[i+1][j], D[i][j+1], du(i,j) ? G[i][j].s+D[i+1][j+1] : 0);
  const dong = Array(n).fill(-1); for(let i=0,j=0;i<n && j<m;){ if(du(i,j) && D[i][j]===G[i][j].s+D[i+1][j+1]){ dong[i] = j; i++; j++; } else if(D[i][j]===D[i+1][j]) i++; else j++; }
  // cột nằm ở đâu: học từ các ô đã khớp chắc
  const cot = {}; F.forEach(f=>{ const t = []; dong.forEach((j,i)=>{ if(j<0) return; const k = V[i].findIndex(x=>x.f===f), c = G[i][j].cap.find(x=>x[0]===k && x[2]===2); if(c) t.push(L[j].t[c[1]]); }); if(t.length>=Math.min(2,n)) cot[f] = {x0:Math.min(...t.map(x=>x.x0)), x1:Math.max(...t.map(x=>x.x1)), ph:giua(t.map(x=>x.x1))}; });
  // dòng AI chưa thấy trên ảnh mà nằm giữa 2 dòng đã thấy, số dòng ảnh ở giữa vừa đủ → xếp theo thứ tự
  for(let i=0;i<n;i++){ if(dong[i]>=0) continue; let a = i; while(i<n && dong[i]<0) i++; const tu = a ? dong[a-1] : -1, den = i<n ? dong[i] : m; if(tu<0 && den>=m) continue; if((a && tu<0) || (i<n && den>=m)) continue; const giuaL = []; for(let j=tu+1;j<den;j++) if(L[j].t.filter(t=>F.some(f=>cot[f] && t.x1>cot[f].x0-H && t.x0<cot[f].x1+H)).length>=2) giuaL.push(j); if(a && i<n && giuaL.length===i-a) giuaL.forEach((j,k)=>{ dong[a+k] = j; }); }
  const lai = [];
  dong.forEach((j,i)=>{ F.forEach(f=>{ const v = R[i][f]; if(v==null && j<0) return; if(j<0){ kq[i][f] = {k:'khong'}; return; }
      const k = V[i].findIndex(x=>x.f===f), c = k<0 ? null : G[i][j].cap.find(x=>x[0]===k), t = c ? L[j].t[c[1]] : null;
      if(c && c[2]===2 && (!cot[f] || Math.abs(t.x1-cot[f].ph)<H*2.2)){ kq[i][f] = t.x1>=O.W-3 ? {k:'cat'} : {k:'khop'}; return; }
      if(!cot[f]){ kq[i][f] = {k:'khong'}; return; }
      const o = L[j].t.find(x=>x.x1>cot[f].x0-H*.4 && x.x0<cot[f].x1+H*.4 && Math.abs(x.x1-cot[f].ph)<H*2.2); lai.push([i,f,o,j]); }); });
  for(const [i,f,o,j] of lai.slice(0,30)){
    const v = R[i][f], c = cot[f], y = L[j].y; let r = null; try{ r = await O.o(Math.min(c.x0,o?o.x0:c.x0)-H*.5, y-H*.85, Math.max(c.x1,o?o.x1:c.x1)+H*.5, y+H*.85); }catch(e){}
    const lam = PC.test(f) ? le1 : x=>x, n2 = lam(r && so1(r.t)), n1 = o ? lam(o.n) : null, h2 = hop(n2,v), h1 = hop(n1,v);
    if(h2===2 || h1===2) kq[i][f] = {k:'khop'}; else if(h2===1 || h1===1) kq[i][f] = {k:'mem'};
    else if(o && o.c>=88 && (!n2 || (n2.d!==o.n.d && o.c>=r.c))) kq[i][f] = {k:'lech', ds:[gan(n1,v)], c:o.c};
    else if(n2 && r.c>=55 && (!o || o.n.d===n2.d || r.c>=80)) kq[i][f] = {k:'lech', ds:[gan(n2,v)], c:o && o.n.d===n2.d ? Math.max(r.c,90) : r.c};
    else kq[i][f] = {k:'khong'};
  }
  lai.slice(30).forEach(([i,f])=>{ kq[i][f] = {k:'khong'}; });
  return { kq, y:dong.map(j=>j<0?null:L[j].y), H, cot };
}

/* ================= Phép tính phân xử: mỗi quan hệ khớp +1, không khớp −1 ================= */
function diem(tb, i, f, v, K){
  const R = tb.data[ARR[tb.loai]], r = {...R[i],[f]:v}; let d = 0; const c = ok => { d += ok ? 1 : -1; };
  if(v==null) return -9;
  if(tb.loai==='st_nganh_hang'){
    const T = tb.data.nganh_tong||{}, cong = R.reduce((s,x,j)=>s+((j===i?r:x)[f]||0),0);
    if((f==='dt'||f==='tt') && T.dt>0 && r.dt!=null && r.tt!=null) c(Math.abs(r.dt/T.dt*100-r.tt)<=0.06+60/T.dt);
    if(f==='sl' && T.sl!=null) c(Math.abs(cong-T.sl)<0.5); if((f==='dt'||f==='tb3t') && T[f]!=null) c(Math.abs(cong-T[f])<=R.length*0.5+0.6);
  }
  if(tb.loai==='st_nhan_vien' && (f==='dt'||f==='tt') && r.dt!=null && r.tt!=null){
    const X = R.filter((x,j)=>j!==i && x.dt>0 && x.tt>2), T = K && K.tong, tong = T || (X.length>=2 ? X.reduce((s,x)=>s+x.dt,0)/X.reduce((s,x)=>s+x.tt,0)*100 : 0); if(tong) c(Math.abs(r.dt/tong*100-r.tt)<=(T?0.055:0.12)+60/tong);
  }
  if(/^st_thi_dua/.test(tb.loai)){
    const g = tb.loai==='st_thi_dua' ? 'target' : 'target_ngay', sl = String(r.loai).toUpperCase()==='SL', m = K && K.mon && K.mon.find(x=>chuanTen(x.t)===chuanTen(r.ten));
    if(f!=='pct_dk' && r.thuc_hien!=null && r[g]>0 && r.pct_ht!=null){ const x = r.thuc_hien/r[g]*100; c(Math.abs(x-r.pct_ht)<=(g==='target' ? 0.055+0.55/r[g]*(1+Math.abs(x)/100) : Math.max(0.35,Math.abs(x)*0.006,(sl?50:0.6)/r[g]*(1+Math.abs(x)/100)))); }
    if(f==='target' && m && m.g>0) c(Math.abs(m.g-v)<=Math.max(0.02,m.g*0.002));
    if(tb.loai==='st_thi_dua' && (f==='pct_ht'||f==='pct_dk') && r.pct_ht>5 && r.pct_dk!=null){ const X = R.filter((x,j)=>j!==i && x.pct_ht>5 && x.pct_dk!=null).map(x=>x.pct_dk/x.pct_ht); if(X.length>=3) c(Math.abs(r.pct_dk/r.pct_ht-giua(X))<=giua(X)*0.02); }
  }
  return d;
}

/* ================= Khoá tháng ================= */
const vn = lui => new Date(Date.now()+7*36e5-(lui||0)*864e5).toISOString();
/* ảnh Realtime là số của hôm nay, ảnh lũy kế + cá nhân là số đến hết hôm qua */
const thangCua = kind => vn(kind==='rt'?0:1).slice(0,7);
const tongDem = d => d ? (d.dat||0)+(d.canDich||d.can_dich||0)+(d.chuaDat||d.chua_dat||0) : 0;
function layKhoa(th){
  const D = (STATE.khoaThang||{})[th], ng = (D && D.nganh) || {}; if(D && (D.chot || D.mo)) return JSON.parse(JSON.stringify(D));
  const L = STATE.luyKe||{}, T = STATE.thiDua||{}, m = /^\d{1,2}\/(\d{1,2})/.exec(String(L.denHetNgay||'')), rows = stRows();   // chưa có sổ khoá: danh sách đang lưu của đúng tháng này, đủ số môn thì khoá luôn
  if(m && +m[1]===+th.slice(5) && rows.length>=5 && tongDem(T.dem)===rows.length) return { mon:rows.map(r=>({t:r.ten,l:r.loai,g:r.tg})), chot:true, nganh:{...ng} };
  return { mon:[], chot:false, nganh:{...ng} };
}
async function luuKhoa(th,K){
  const all = {...(STATE.khoaThang||{})}; all[th] = K; Object.keys(all).sort().slice(0,-2).forEach(k=>{ delete all[k]; });
  if(JSON.stringify(all)===JSON.stringify(STATE.khoaThang||{})) return; STATE.khoaThang = all; if(db) await db.doc('meta/khoaThang').set(all).catch(()=>{});
}
let DSMA = null;   // mã + tên theo lịch làm việc MWG: người có trong đây là người thật của siêu thị
const napMa = () => DSMA ? Promise.resolve(DSMA) : (window.DASH && DASH.api ? DASH.api('/api/dash/ds') : Promise.reject(0)).then(j=>{ DSMA = new Map((j.ds||[]).map(x=>[String(x.ma),x.ten])); return DSMA; }).catch(()=>new Map());

/* Hình cắt đúng dòng đang hỏi, để Anh nhìn mà chọn */
async function catDong(file, y, H, k){
  try{
    const bm = await createImageBitmap(file), h = Math.round(H*4.8/k), y0 = Math.max(0,Math.round(y/k-h/2)), w = bm.width, tl = Math.min(1,720/w), c = document.createElement('canvas'); c.width = Math.round(w*tl); c.height = Math.round(h*tl);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(bm,0,y0,w,h,0,0,c.width,c.height); if(bm.close) bm.close(); const u = c.toDataURL('image/jpeg',.72); c.width = 0; return u;
  }catch(e){ return ''; }
}

/* ================= Chạy trong 1 phiên up ảnh ================= */
/* Bắt đầu đọc chữ các ảnh bảng siêu thị, lần lượt, song song với lúc AI đang đọc */
function batDau(its, S){
  let hang = Promise.resolve(); const loi = {n:0};
  its.forEach(it=>{ const loai = (S.anh.find(a=>a.id===it.id)||{}).loai; if(!COT[loai] && loai!=='nhan_vien') return;
    it.chu = hang = hang.then(async()=>{ if(loi.n) return null; try{ return await hetGio(docAnh(it.file), MAY ? 25000 : 50000); }catch(e){ loi.n = 1; logP(S,'Bộ đọc chữ trên máy không chạy được ('+(e.message||e)+'), chỉ dùng AI'); tat(); return null; } }); });
}
/* Nhận tên môn theo danh sách đã khoá. Dòng lạ: ghép theo target nếu khớp đúng 1 môn còn thiếu, không thì hỏi; đủ môn rồi thì là dòng rác, bỏ */
function apKhoa(S, K){
  ['st_thi_dua','st_thi_dua_ngay'].forEach(loai=>{
    const ts = S.bang.filter(t=>t.loai===loai); if(!ts.length || !K.chot) return; const k = ARR[loai], st = K.mon.map(m=>({ten:m.t,m})), co = new Set(), la = [];
    ts.forEach(tb=>{ const giu = new Map(); (tb.data[k]||[]).forEach(r=>{ const s = khopMon(st, r.ten); if(!s){ if(!/^\s*(tổng|cộng)/i.test(r.ten||'')) la.push([tb,r]); return; } r.ten = s.ten; if(!r.loai) r.loai = s.m.l; co.add(s.ten); const cu = giu.get(s.ten); if(!cu) giu.set(s.ten,r); }); tb.data[k] = [...giu.values()];
      if(tb.data2 && Array.isArray(tb.data2[k])) tb.data2[k].forEach(r=>{ const s = khopMon(st, r.ten); if(s) r.ten = s.ten; }); });
    const dem = ts.map(t=>tongDem(t.data.thi_dua_dem)).find(x=>x>0)||0, thieu = () => K.mon.filter(m=>!co.has(m.t));
    if(la.length>=3 && dem && dem!==K.mon.length){ S.cho.push({ id:'c'+S.cho.length, loai:'doi', nhan:'Danh sách môn thi đua', truong:'', hoi:`Ảnh có ${dem} môn, trong đó ${la.length} môn chưa có trong danh sách tháng này (${K.mon.length} môn). Công ty đổi môn giữa tháng?`, ds:[{v:'co',t:'Đúng, nhận môn mới'},{v:'khong',t:'Không, bỏ các dòng lạ'}], dong:la.map(([tb,r])=>({tb:tb.id,r})) }); return; }
    la.forEach(([tb,r])=>{ const T = thieu(); if(!T.length || (r.thuc_hien==null && r.target==null && r.target_ngay==null)){ logP(S,'Bỏ dòng lạ, không phải môn thi đua: '+r.ten); return; }
      const g = loai==='st_thi_dua' && r.target>0 ? T.filter(m=>Math.abs(m.g-r.target)<=Math.max(0.02,m.g*0.002)) : []; if(g.length===1){ logP(S,`"${r.ten}" có target ${r.target} = môn ${g[0].t}`); r.ten = g[0].t; r.loai = r.loai||g[0].l; co.add(g[0].t); tb.data[k].push(r); return; }
      S.cho.push({ id:'c'+S.cho.length, tb:tb.id, loai:'mon', nhan:r.ten, truong:'', hoi:'Dòng này là môn nào?', phu:[r.thuc_hien, r.target??r.target_ngay, r.pct_ht!=null?r.pct_ht+'%':null].filter(x=>x!=null).join(' · '), ds:T.slice(0,6).map(m=>({v:m.t,t:m.t})).concat({v:'',t:'Không phải môn, bỏ'}), r }); });
  });
}
/* Người lạ: mã không có trong danh sách Số liệu và cũng không có trong lịch làm việc */
async function apNguoi(S){
  const M = await napMa(); S.bang.forEach(tb=>{
    const la = (ma)=> M.size && ma && !STATE.nv[ma] && !M.has(String(ma)), ds = (r,them) => S.cho.push({ id:'c'+S.cho.length, tb:tb.id, loai:'nv', nhan:`${r.ten||'?'} (${r.ma})`, truong:'', hoi:'Người này không có trong lịch làm việc của siêu thị', phu:r.dt!=null?`Doanh thu ${RT(r.dt)} tr`:'', ds:[{v:'',t:'Bỏ dòng này'},{v:'them',t:'Thêm người này'}], ...them });
    if(tb.loai==='st_nhan_vien') tb.data.nhan_vien_ds = (tb.data.nhan_vien_ds||[]).filter(r=>{ if(!la(r.ma)) return true; ds(r,{r}); return false; });
    if(tb.loai==='nhan_vien' && tb.data.nhan_vien && la(tb.data.nhan_vien.ma)){ ds({ten:tb.data.nhan_vien.ten, ma:tb.data.nhan_vien.ma, dt:tb.data.nhan_vien.dt_tr},{r:tb.data.nhan_vien}); tb.data.nhan_vien = null; }
  });
}
const khoaDong = (tb,r) => tb.loai==='st_nhan_vien' ? String(r.ma) : chuanTen(tb.loai==='st_nganh_hang' ? boSTT(r.ten) : r.ten);
/* Số đang lưu của đúng ô đó (cùng tháng), dùng tạm trong lúc chờ Anh chọn */
function soCu(tb,r,f,buoi){
  if(buoi!=='luyKe') return null;
  if(tb.loai==='st_nhan_vien'){ const v = STATE.nv[r.ma]; return v ? (f==='dt'?v.dt:f==='sl'?v.soLuong:v.tiTrong) : null; }
  if(tb.loai==='st_thi_dua'){ const s = stRows().find(x=>chuanTen(x.ten)===chuanTen(r.ten)); return s ? {thuc_hien:s.lk,target:s.tg,pct_ht:s.ht,pct_dk:s.dk}[f] : null; }
  const x = ((STATE.luyKe||{}).nganhHang||[]).find(x=>chuanTen(x[0])===chuanTen(boSTT(r.ten))); return x ? x[{sl:1,dt:2,tt:3,tb3t:4}[f]] : null;
}
async function doiChieu(S, its){
  const th = thangCua(S.kind), K = layKhoa(th); S.cho = []; S.dc = {o:0, khop:0, lech:0, sua:0};
  S.bang.forEach(tb=>{ const g3 = tb.loai==='st_nganh_hang' ? (tb.data.nganh_hang||[]).map(r=>r && Norm.so(r.tb3t)) : null; Norm.chuanHoa(tb); if(g3){ tb.goc3T = new Map(); tb.data.nganh_hang.forEach((r,i)=>tb.goc3T.set(r, r.tb3t>g3[i]*100 ? r.tb3t : g3[i])); } });
  await apNguoi(S); apKhoa(S,K); K.tong = (S.bang.filter(t=>t.loai==='st_nganh_hang').map(t=>t.data.nganh_tong && t.data.nganh_tong.dt).find(x=>x>0)) || 0;
  let doiThem = 30000;
  for(const tb of S.bang){
    const F = COT[tb.loai]; if(!F) continue; const it = its.find(x=>x.id===tb.anhId), R = tb.data[ARR[tb.loai]]||[]; let O = null, Z = null;
    if(it && it.chu){ const t0 = Date.now(); O = await hetGio(it.chu, Math.max(500,doiThem)).catch(()=>null); doiThem -= Date.now()-t0; }
    if(O && R.length){ try{ Z = await hetGio(soi(tb,O),20000); }catch(e){ logP(S,'Không đối chiếu được '+tb.anh+': '+(e.message||e)); } }
    const nhin = (i,f) => Z ? (Z.kq[i]||{})[f] : null, ho = [];
    R.forEach((r,i)=>F.forEach(f=>{ if(r[f]==null) return; const z = nhin(i,f); S.dc.o++; if(z && z.k==='khop') S.dc.khop++; if(z && z.k==='cat'){ r[f] = null; return; } if(z && z.k==='lech') S.dc.lech++; if((z && z.k==='lech') || (diem(tb,i,f,r[f],K)<0 && !(z && z.k==='khop'))) ho.push([i,f]); }));
    const FO = F.filter(f=>f!=='pct_dk' && f!=='tb3t'), soO = R.reduce((s,r)=>s+FO.filter(f=>r[f]!=null).length,0);   // % dự kiến và TB 3 tháng có cách soát riêng ở dưới
    const tiLe = Z && soO ? R.reduce((s,r,i)=>s+FO.filter(f=>r[f]!=null && (['khop','mem'].includes((nhin(i,f)||{}).k) || diem(tb,i,f,r[f],K)>0)).length,0)/soO : 0;
    /* AI đọc lần 2 chỉ khi cần: để dành lượt miễn phí trong ngày cho lần đọc chính */
    const thiDua = /^st_thi_dua/.test(tb.loai); let can2 = !!ho.length || (thiDua && tiLe<0.85);
    const D2 = async () => { if(tb.data2 || !it) return; tb.data2 = await goiAI(promptTrichXuat(tb.loai), it.file).catch(()=>null); if(tb.data2){ const t2 = {loai:tb.loai, anh:tb.anh, data:tb.data2}; Norm.chuanHoa(t2); if(thiDua && K.chot){ const st = K.mon.map(m=>({ten:m.t})); (tb.data2[ARR[tb.loai]]||[]).forEach(r=>{ const s = khopMon(st,r.ten); if(s) r.ten = s.ten; }); } } };
    /* chọn được bằng phép tính thì khỏi gọi AI */
    const xet = async lan2 => { const con = []; for(const [i,f] of ho){ const r = R[i], z = nhin(i,f), a = r[f], X = [a]; if(z && z.k==='lech') z.ds.forEach(v=>X.push(v)); let b = null; if(lan2 && tb.data2){ const r2 = (tb.data2[ARR[tb.loai]]||[]).find(x=>khoaDong(tb,x)===khoaDong(tb,r)); b = r2 ? Norm.so(r2[f]) : null; if(b!=null) X.push(b); }
        const U = [...new Set(X)], P = U.map(v=>({v, d:diem(tb,i,f,v,K)})).sort((x,y)=>y.d-x.d); if(U.length>1 && P[0].d>0 && P[0].d>P[1].d){ if(P[0].v!==a){ S.dc.sua++; logP(S,`${r.ten||r.ma} · ${TEN_O[f]}: AI đọc ${a}, sửa thành ${P[0].v}`); r[f] = P[0].v; } continue; }
        if(lan2 && b!=null && z && z.k==='lech' && z.ds.includes(b) && b!==a){ S.dc.sua++; logP(S,`${r.ten||r.ma} · ${TEN_O[f]}: AI đọc ${a}, đọc lại ra ${b}`); r[f] = b; continue; }
        if(U.length===1 && lan2 && b===a) continue;   // chỉ có 1 cách đọc: không có gì để chọn
        con.push([i,f,U,P]); } return con; };
    let con = await xet(false); if(con.length!==ho.length || con.length) ho.splice(0,ho.length,...con.map(x=>[x[0],x[1]]));
    can2 = !!ho.length || (thiDua && tiLe<0.85); if(can2){ await D2(); con = await xet(true); }
    for(const [i,f,U] of con){ const r = R[i], z = nhin(i,f); if(U.length<2) continue; if(z && z.k==='lech' && z.c<75 && diem(tb,i,f,r[f],K)>=0) continue;   // bộ đọc chữ không chắc, số AI không trái phép tính nào: giữ
      const cu = soCu(tb,r,f,S.buoi), a = r[f]; S.cho.push({ id:'c'+S.cho.length, tb:tb.id, loai:'so', k:khoaDong(tb,r), f, nhan:tb.loai==='st_nhan_vien'?((STATE.nv[r.ma]||{}).ten||r.ten):r.ten, truong:TEN_O[f], hoi:'Trên ảnh là số nào?', ds:U.slice(0,4).map(v=>({v,t:Number(v).toLocaleString('vi-VN',{maximumFractionDigits:2})})), cat:Z && Z.y[i]!=null ? await catDong(it.file,Z.y[i],Z.H,O.k) : '' }); if(cu!=null) r[f] = cu; else r[f] = a; }
    /* môn / người AI bỏ sót mà lần đọc 2 thấy thì lấy thêm */
    if(tb.data2){ const co = new Set(S.bang.filter(t=>t.loai===tb.loai).flatMap(t=>(t.data[ARR[tb.loai]]||[]).map(r=>khoaDong(t,r)))), hopLe = r => thiDua ? (K.chot ? K.mon.some(m=>chuanTen(m.t)===chuanTen(r.ten)) : true) : tb.loai==='st_nhan_vien' ? !!STATE.nv[r.ma] : true;
      (tb.data2[ARR[tb.loai]]||[]).forEach(r=>{ if(r && (r.ten||r.ma) && !co.has(khoaDong(tb,r)) && hopLe(r)){ co.add(khoaDong(tb,r)); R.push(r); logP(S,'Lần đọc 2 thấy thêm: '+(r.ten||r.ma)); } }); }
    /* % dự kiến lệch hẳn nhịp chung của bảng: tính lại từ % hoàn thành */
    if(tb.loai==='st_thi_dua'){ const X = R.filter(r=>r.pct_ht>5 && r.pct_dk!=null).map(r=>r.pct_dk/r.pct_ht), t = giua(X); if(X.length>=5) R.forEach(r=>{ if(r.pct_ht!=null && (r.pct_dk==null || (r.pct_ht>5 && Math.abs(r.pct_dk/r.pct_ht-t)>t*0.04))) r.pct_dk = Math.round(r.pct_ht*t*10)/10; }); }
    if(O) O.bo(); tb.dc = Z ? {o:soO, tl:Math.round(tiLe*100)} : null; tick(S);
  }
  await soiCaNhan(S, its); apTB3T(S,K); gopNganh(S); const tl = tongLech(S); S.canh = tl ? [tl] : []; S.khoa = th; S._K = K; tat();
  S.bang.forEach(tb=>{ delete tb.data2; delete tb.goc3T; });   // đã phân xử xong
}
/* TB 3 tháng tăng dần theo ngày (24/12 là 8.075, 25/12 là 8.411) nên không khoá được. Soát bằng tổng: các ngành cộng lại phải bằng TB 3 tháng của siêu thị.
   Ảnh cắt mép phải làm mất chữ số cuối thì bù theo tỉ lệ của lần đọc trọn gần nhất (nhớ trong K.nganh {ngành: số, _t: tổng}); không bù được thì bỏ trống, không để số sai */
function apTB3T(S,K){
  const tq = S.bang.find(t=>t.loai==='st_tong_quan'), Q = tq && tq.data.tong_quan && tq.data.tong_quan.tb3t;
  S.bang.filter(t=>t.loai==='st_nganh_hang' && S.buoi==='luyKe').forEach(tb=>{ const R = tb.data.nganh_hang||[], g = tb.data.nganh_tong, T = Q>0 ? Q : g && g.tb3t, ten = r=>chuanTen(boSTT(r.ten)), cong = () => R.reduce((s,r)=>s+(r.tb3t||0),0), du = () => T>0 && R.length>=5 && R.every(r=>r.tb3t!=null) && Math.abs(cong()-T)<=R.length*0.5+1.6;
    if(!(T>0) || !R.length) return; if(g) g.tb3t = T;
    const N = K.nganh && K.nganh._t>0 ? K.nganh : null;
    if(!du() && N) R.forEach(r=>{ const u = N[ten(r)]!=null ? N[ten(r)]*T/N._t : null, v = tb.goc3T && tb.goc3T.get(r)!=null ? tb.goc3T.get(r) : r.tb3t; if(u==null) return; const X = v==null ? [] : [v].concat([0,1,2,3,4,5,6,7,8,9].map(d=>v*10+d)), x = X.sort((a,b)=>Math.abs(a-u)-Math.abs(b-u))[0]; r.tb3t = x!=null && Math.abs(x-u)<=Math.max(2,u*0.04) ? x : null; });
    if(du()){ if(!tb.tb3tSua) K.nganh = Object.assign({_t:cong()}, Object.fromEntries(R.map(r=>[ten(r),r.tb3t]))); }
    else if(Math.abs(cong()-T)>T*0.03) R.forEach(r=>{ r.tb3t = null; }); });
}
/* 2 ảnh cuộn của bảng ngành hàng: gộp thành 1, mỗi ngành 1 dòng */
function gopNganh(S){
  const ts = S.bang.filter(t=>t.loai==='st_nganh_hang'); if(ts.length<2) return; const m = new Map(); ts.forEach(t=>(t.data.nganh_hang||[]).forEach(r=>{ const k = chuanTen(boSTT(r.ten)); if(!m.has(k)) m.set(k,r); })); const tong = ts.map(t=>t.data.nganh_tong).filter(x=>x && x.dt!=null).sort((a,b)=>b.dt-a.dt)[0]||null;
  ts.forEach(t=>{ t.data.nganh_hang = [...m.values()]; t.data.nganh_tong = tong; });
}
/* Sau khi ghi số: chốt danh sách môn của tháng (chỉ khi đủ số môn ghi trên ảnh) */
async function chotKhoa(S){
  const K = S._K; if(!K) return; delete S._K;
  if(!K.chot && S.bang.some(t=>t.loai==='st_thi_dua')){ const rows = stRows(), n = tongDem((STATE.thiDua||{}).dem); if(rows.length>=5 && n===rows.length){ K.mon = rows.map(r=>({t:r.ten,l:r.loai,g:r.tg})); K.chot = true; delete K.mo; S.cho.push({ id:'c'+S.cho.length, loai:'khoa', nhan:`Danh sách ${n} môn tháng ${+S.khoa.slice(5)}`, truong:'', hoi:'Danh sách này giữ cả tháng', mon:rows.map(r=>r.ten+(r.tg!=null?' · '+RT(r.tg):'')), ds:[{v:'co',t:'Đúng rồi'},{v:'khong',t:'Sai, đọc lại ở ảnh sau'}] }); logP(S,`Khoá danh sách ${n} môn thi đua tháng ${+S.khoa.slice(5)}`); } }
  delete K.tong; if(K.chot || Object.keys(K.nganh||{}).length) await luuKhoa(S.khoa,K);
}

/* ================= Ảnh cá nhân: cộng các bạn lại phải ra số siêu thị ================= */
function lechMon(){
  const st = stRows(), nv = nvHien(), n = nvDem(); if(!st.length || nv.length<2 || nv.some(v=>!(STATE.thiDuaNV||{})[v.ma])) return [];
  const ngay = t => { const d = new Date(t||0); return isNaN(d) ? '' : new Date(d.getTime()+7*36e5).toISOString().slice(0,10); }, D = ngay((STATE.thiDua||{}).capNhat); if(nv.some(v=>ngay(STATE.thiDuaNV[v.ma].capNhat)!==D)) return [];   // số 2 bên khác ngày thì không so
  return st.filter(s=>s.tg>0 && s.lk!=null).map(s=>{ const tm = tgNV(s,n), cong = nv.reduce((a,v)=>{ const r = (STATE.thiDuaNV[v.ma].rows||[]).find(x=>chuanTen(x[0])===chuanTen(s.ten)); return a+(r?r[1]/100*tm:0); },0), sl = String(s.loai).toUpperCase()==='SL'; return {ten:s.ten, cong, st:s.lk, lech:cong-s.lk, tm, sl}; })
    .filter(x=>Math.abs(x.lech)>Math.max(x.sl?0.6:0.3, x.tm*0.08, Math.abs(x.st)*0.015)).sort((a,b)=>Math.abs(b.lech/b.tm)-Math.abs(a.lech/a.tm));
}
async function soatCaNhan(S, its, gnow){
  let L = lechMon(), luot = 4;
  for(const x of L.slice(0,3)){ if(x.lech>=0) continue;   // các bạn cộng lại THIẾU: có ảnh bị rớt môn này, cho AI đọc lại đúng ảnh chưa có số môn đó
    for(const tb of S.bang.filter(t=>t.loai==='nhan_vien' && t.data.nhan_vien && !t.lai)){ if(luot<=0) break; const ma = String(tb.data.nhan_vien.ma), T = STATE.thiDuaNV[ma]; if(!T || !(T.chuaCoSo||[]).some(t=>chuanTen(t)===chuanTen(x.ten))) continue; const it = its.find(i=>i.id===tb.anhId); if(!it) continue; luot--; tb.lai = 1;
      const r = await goiAI(promptTrichXuat('nhan_vien')+`\nChú ý kỹ môn "${x.ten}": lần trước đọc sót môn này.`, it.file).catch(()=>null); if(!r || !r.nhan_vien) continue; const t2 = {loai:'nhan_vien', anh:tb.anh, data:r}; Norm.chuanHoa(t2); const s = (r.nhan_vien.thi_dua||[]).find(y=>{ const k = khopMon(stRows(),y.ten); return k && k.ten===x.ten; });
      if(s && s.pct>0 && s.pct/100*x.tm<=-x.lech*1.25+0.3){ tb.data.nhan_vien.thi_dua = (tb.data.nhan_vien.thi_dua||[]).concat({ten:x.ten,pct:s.pct}); logP(S,`${tb.data.nhan_vien.ten} · ${x.ten}: đọc sót, thêm ${s.pct}%`); await xuLy(Norm.sach(S,tb),{url:null},gnow,S.buoi); if(!lechMon().some(y=>y.ten===x.ten)) break; } }
  }
  const an = Object.values(STATE.nv).filter(v=>v.hien===false && v.dt>0).reduce((s,v)=>s+v.dt,0);   // quản lý cũng có đơn mà không có ảnh cá nhân: thiếu ít thì là đơn của quản lý
  S.canh = lechMon().filter(x=>x.lech>0 || !an || -x.lech>Math.max(x.sl?1.5:0, x.st*0.04) || (!x.sl && -x.lech>an)).slice(0,5).map(x=>`${x.ten}: các bạn cộng lại ${RT(Math.round(x.cong*10)/10)}, siêu thị ${RT(x.st)}`);
}

/* Số AI đọc trên ảnh cá nhân phải có mặt trên ảnh. Vài số không thấy thì cho đọc lại 1 lần, số nào lần 2 khác mà có trên ảnh thì lấy số lần 2 */
async function soiCaNhan(S, its){
  for(const tb of S.bang.filter(t=>t.loai==='nhan_vien' && t.data.nhan_vien)){
    const it = its.find(x=>x.id===tb.anhId), n = tb.data.nhan_vien, O = it && it.chu ? await hetGio(it.chu,30000).catch(()=>null) : null; if(!O) continue;
    const N = O.w.map(w=>so1(w.t)).filter(Boolean), co = v => v==null || N.some(x=>hop(x,v)), DS = o => [{o,f:'dt_tr',t:'doanh thu'}].concat((o.thi_dua||[]).map(r=>({o:r,f:'pct',t:r.ten}))).filter(x=>x.o[x.f]!=null), A = DS(n), xau = A.filter(x=>!co(x.o[x.f]));
    if(!A.length || !xau.length || xau.length>A.length*.4) continue;   // thiếu quá nhiều = bộ đọc chữ không hợp ảnh này, bỏ qua
    const r = await goiAI(promptTrichXuat('nhan_vien'), it.file).catch(()=>null); if(!r || !r.nhan_vien) continue; const t2 = {loai:'nhan_vien', anh:tb.anh, data:r}; Norm.chuanHoa(t2); const B = DS(r.nhan_vien);
    xau.forEach(x=>{ const y = B.find(b=>chuanTen(b.t)===chuanTen(x.t)), v = y && y.o[y.f]; if(v!=null && v!==x.o[x.f] && co(v)){ logP(S,`${n.ten} · ${x.t}: đọc ${x.o[x.f]}, đọc lại ra ${v}`); x.o[x.f] = v; S.dc.sua++; } });
  }
}
/* ================= Thiếu dòng: giữ số cũ, báo đỏ ================= */
/* Sang ngày mới là bộ số cũ bị thay. Ảnh lần này thiếu môn / thiếu bạn thì lấy lại số cũ của đúng dòng đó (cùng tháng) và đánh dấu còn thiếu */
function nhoCu(S){ if(S.kind!=='st') return null; if(S._K && S._K.mo && STATE.thiDua && S.bang.some(t=>t.loai==='st_thi_dua')) STATE.thiDua.rows = []; const m = /^(\d{1,2})\/(\d{1,2})/.exec(String((STATE.luyKe||{}).denHetNgay||'')); return m ? JSON.parse(JSON.stringify({den:m[0], th:+m[2], rows:(STATE.thiDua||{}).rows||[], nv:STATE.nv})) : null; }
async function giuCu(S, C){
  if(!C || !S.khoa || C.th!==+S.khoa.slice(5) || S.cheDo!=='moi') return; const K = S._K || layKhoa(S.khoa), co = l => S.bang.some(t=>t.loai===l && t.ketQua==='ok');
  if(co('st_thi_dua') && K.chot){ const rows = (STATE.thiDua||{}).rows||[], them = K.mon.filter(m=>!rows.some(r=>chuanTen(r[0])===chuanTen(m.t))).map(m=>C.rows.find(r=>chuanTen(r[0])===chuanTen(m.t))).filter(Boolean); if(them.length){ await luuDoc('meta/thiDuaLuyKe','thiDua',{rows:rows.concat(them.map(r=>[...r.slice(0,7), r[7]||C.den]))}); logP(S,'Ảnh thiếu môn, tạm giữ số cũ: '+them.map(r=>r[0]).join(', ')); } }
  if(co('st_nhan_vien')) for(const ma of Object.keys(C.nv)){ const c = C.nv[ma], v = STATE.nv[ma]; if(c.dt==null || c.hien===false || !v || v.dt!=null) continue; await luuNV(ma, sach({dt:c.dt, soLuong:c.soLuong, tiTrong:c.tiTrong, capNhat:c.capNhat})); logP(S,'Ảnh thiếu dòng của '+c.ten+', tạm giữ số cũ'); }
}
/* Tổng các bạn phải khớp tổng siêu thị (cả bản lũy kế lẫn bản trong ngày) */
function tongLech(S){
  const nh = S.bang.find(t=>t.loai==='st_nganh_hang'), tq = S.bang.find(t=>t.loai==='st_tong_quan'), nv = S.bang.filter(t=>t.loai==='st_nhan_vien'); if(!nv.length) return '';
  const T = (nh && nh.data.nganh_tong && nh.data.nganh_tong.dt) || (nh && (nh.data.nganh_hang||[]).reduce((s,r)=>s+(r.dt||0),0)) || (tq && tq.data.tong_quan && tq.data.tong_quan.dt_qd), m = new Map(); nv.forEach(t=>(t.data.nhan_vien_ds||[]).forEach(r=>m.set(String(r.ma||r.ten),r.dt||0)));
  const c = [...m.values()].reduce((a,b)=>a+b,0); return T>0 && Math.abs(c-T)>Math.max(3,T*0.012) ? `Doanh thu các bạn cộng lại ${RT(Math.round(c))} tr, siêu thị ${RT(T)} tr` : '';
}

/* ================= Anh chọn số ================= */
const conCho = S => ((S && S.cho)||[]).filter(c=>!c.xong);
function dai(S){ const n = conCho(S).length, c = ((S && S.canh)||[]).length; if(!n && !c) return ''; return `<button type="button" class="d5-b" data-d5="${esc(S.kind)}"><span><b>${n ? n+' chỗ cần xem lại' : 'Cộng lại chưa khớp'}</b><small>${n ? 'Số khác vẫn dùng bình thường' : S.kind==='nv' ? c+' môn các bạn cộng lại khác siêu thị' : 'Tổng các bạn khác số siêu thị'}</small></span><u>${n?'Chọn':'Xem'}</u></button>`; }
const CSS = '<style>.d5{display:grid;gap:12px;padding-bottom:6px}.d5-i{border:1px solid var(--line,#e5e7eb);border-radius:16px;padding:12px;display:grid;gap:9px}.d5-i>b{font-size:15.5px}.d5-i>small{font-size:13px;opacity:.72;margin-top:-6px}.d5-i img{width:100%;border-radius:10px;border:1px solid var(--line,#e5e7eb);display:block;background:#fff}.d5-c{display:flex;flex-wrap:wrap;gap:8px}.d5-c button{min-height:46px;padding:0 16px;border-radius:13px;border:1.5px solid #0B1B3F;background:none;color:inherit;font:700 16px/1.25 inherit;font-family:inherit;flex:1 1 auto}.d5-c button.p{border-color:var(--line,#d1d5db);font-weight:600;font-size:14.5px}.d5-n{display:flex;gap:8px}.d5-n input{flex:1;min-width:0;min-height:46px;border-radius:13px;border:1.5px solid var(--line,#d1d5db);background:none;color:inherit;padding:0 13px;font:600 16px inherit;font-family:inherit}.d5-n button{min-height:46px;padding:0 16px;border-radius:13px;border:0;background:#0B1B3F;color:#fff;font-weight:700;font-family:inherit;font-size:15px}html[data-mode=dark] .d5-c button,[data-theme=dark] .d5-c button{border-color:#F5C330}html[data-mode=dark] .d5-n button,[data-theme=dark] .d5-n button{background:#F5C330;color:#0B1B3F}.d5-k{font-size:14px;line-height:1.5}</style>';
const the = c => `<div class="d5-i" data-c="${esc(c.id)}"><b>${esc(c.nhan)}${c.truong?' · '+esc(c.truong):''}</b><small>${esc(c.hoi)}${c.phu?' ('+esc(c.phu)+')':''}</small>${c.cat?`<img alt="Dòng này trên ảnh" src="${c.cat}">`:''}${c.mon?`<div class="d5-k">${c.mon.map(esc).join('<br>')}</div>`:''}<div class="d5-c">${c.ds.map((d,i)=>`<button type="button" data-i="${i}"${d.v===''||d.v==='khong'?' class="p"':''}>${esc(d.t)}</button>`).join('')}</div>${c.loai==='so'?'<div class="d5-n"><input inputmode="decimal" placeholder="Số khác" aria-label="Số khác"><button type="button" data-nhap>Lưu</button></div>':''}</div>`;
function mo(kind){
  const S = phienCuoi(kind); if(!S) return; const ve = () => { const L = conCho(S), C = S.canh||[]; return CSS+`<div class="d5">${L.map(the).join('')}${C.length?`<div class="d5-i"><b>Cộng lại chưa khớp siêu thị</b><div class="d5-k">${C.map(esc).join('<br>')}</div><small>${S.kind==='nv'?'Up lại ảnh cá nhân của bạn có bán môn này là khớp.':'Thường là thiếu ảnh cuộn tiếp, up bổ sung là khớp.'}</small></div>`:''}</div>`; };
  let P = null; try{ P = parent!==window && parent.APP3 && parent.APP3.sheet ? parent.APP3 : window.APP3 && window.APP3.sheet ? window.APP3 : null; }catch(e){}
  const sh = P ? P.sheet({title:'Xem lại số', html:ve(), full:false}) : null, body = sh ? sh.body : null; if(!body) return;
  body.addEventListener('click', async e=>{
    const o = e.target.closest('[data-c]'), b = e.target.closest('button'); if(!o || !b) return; const c = conCho(S).find(x=>x.id===o.dataset.c); if(!c) return; let v;
    if(b.hasAttribute('data-nhap')){ const n = so1(o.querySelector('input').value.trim()); if(!n){ o.querySelector('input').focus(); return; } v = n.v[0]; } else v = c.ds[+b.dataset.i].v;
    o.querySelectorAll('button').forEach(x=>{ x.disabled = true; }); try{ await chon(S,c,v); uxBao('Đã lưu'); }catch(err){ uxBao('Chưa lưu được: '+(err.message||err),1); o.querySelectorAll('button').forEach(x=>{ x.disabled = false; }); return; }
    if(conCho(S).length || (S.canh||[]).length) body.innerHTML = ve(); else sh.close();
  });
}
async function chon(S, c, v){
  const tb = S.bang.find(t=>t.id===c.tb), lam = async t => { await xuLy(Norm.sach(S,t), {url:null}, {...gioVN(), hhmm:S.gio, ngay:S.ngay}, S.buoi); };
  if(c.loai==='so' && tb){ const r = (tb.data[ARR[tb.loai]]||[]).find(x=>khoaDong(tb,x)===c.k); if(!r) throw new Error('không thấy dòng này'); r[c.f] = v; await lam(tb); }
  if(c.loai==='mon' && tb && v){ const k = ARR[tb.loai]; tb.data[k] = (tb.data[k]||[]).filter(x=>x.ten!==v).concat({...c.r, ten:v}); await lam(tb); }
  if(c.loai==='nv' && tb && v){ if(tb.loai==='nhan_vien') tb.data.nhan_vien = c.r; else (tb.data.nhan_vien_ds = tb.data.nhan_vien_ds||[]).push(c.r); await lam(tb); }
  if(c.loai==='doi' && v==='co'){ const th = S.khoa||thangCua(S.kind); for(const d of c.dong){ const t = S.bang.find(x=>x.id===d.tb); if(t) (t.data[ARR[t.loai]] = t.data[ARR[t.loai]]||[]).push(d.r); } const K = layKhoa(th); K.mon = []; K.chot = false; delete K.mo; S._K = K; S.khoa = th;
    if(S.kind==='st'){ if(STATE.thiDua) STATE.thiDua.rows = []; } for(const t of S.bang.filter(x=>/^st_thi_dua/.test(x.loai))) await lam(t); await luuKhoa(th,K); await chotKhoa(S); }
  if(c.loai==='khoa' && v==='khong') await luuKhoa(S.khoa||thangCua(S.kind), {mon:[], chot:false, mo:1, nganh:{}});   // mo = lần up tới đọc lại cả danh sách
  c.xong = 1; delete c.cat; delete c.mon; await luuPhien(S); if(S.kind!=='rt' && STATE.ctnv) await tuLayDataCTNV(); renderAll(); vePhien();
}
document.addEventListener('click', e=>{ const t = e.target.closest('[data-d5]'); if(t) mo(t.dataset.d5); });

window.DOC5 = { batDau, doiChieu, nhoCu, giuCu, chotKhoa, soatCaNhan, dai, mo, chon, tat, napMa, _t:{so1, hop, soi, docAnh, diem, layKhoa, lechMon, thangCua, apKhoa, COT} };
})();
