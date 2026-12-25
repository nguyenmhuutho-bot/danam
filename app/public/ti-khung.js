// Trang ẩn của tiện ích: giữ khung trang MWG đang làm việc. nen.js ra lệnh, ở đây chỉ dựng / gỡ khung.
const co = {};
function dat(ten, url, moi) {
  if (co[ten] && (!url || moi)) { co[ten].remove(); delete co[ten]; }
  if (!url || co[ten]) return;
  const f = document.createElement('iframe');
  f.name = 'k58-' + ten; f.src = url; f.style.cssText = 'width:1440px;height:900px;border:0';
  document.body.appendChild(co[ten] = f);
  f.getBoundingClientRect();   // trang ẩn không tự vẽ: phải buộc tính bố cục, không thì khung rộng 0
}
chrome.runtime.onMessage.addListener((m, _s, tra) => {
  if (m.den !== 'khung') return;
  if (m.do) dat('do', m.do, true); else dat('may', m.may, m.moi); if (!m.do) dat('lich', m.lich, false);
  tra({ may: !!co.may, lich: !!co.lich });
});
