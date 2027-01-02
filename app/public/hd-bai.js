/* Nội dung hướng dẫn sử dụng (window.HD5BAI), chạy bằng hd.js. Thêm / sửa chức năng nào thì sửa bài đó ở đây, rồi chạy lại app/tools/hd (xem CLAUDE.md).
   Bài: k khoá · n tên · s mô tả ngắn · g nhóm · v vai trò xem [nv, pg, ld, ql] · i,c icon + màu · tk từ khoá tìm · gio giờ mẫu (HH:MM, mặc định 10:05) · di mở gì khi bấm "Mở…" (khoá ô, '#link', 'tab:x') · mo:0 = không có nút Mở
        truoc(H) chuẩn bị · tra {'POST /api/..': kết quả hoặc hàm(body, tìm mẫu)} · b các bước (mảng hoặc hàm(vai)).
   Bước: o ô cần khoanh ('css', 'css@@chữ' = phần tử có chữ đó, thêm ^ ở cuối = lấy cái đầu; mặc định cái cuối đang hiện) · t tên bước · d chú thích
        b làm gì khi bấm Tiếp (1 = bấm chính ô đó · 'css' = bấm ô khác · hàm(H)) · f(H) làm gì TRƯỚC khi khoanh (điền ví dụ) · cho chờ phần tử · kh khung con (iframe). */
(function () {
  'use strict';
  const cv = H => H.tab('cv'), mc = k => '.mc[data-a3t=' + k + ']';
  /** Bước 1: mở ô công cụ (NV: nhóm Công cụ trang Hôm nay · Quản lý: Menu) */
  const mo = (k, ten, d) => v => v === 'ql' ? { o: '#tab-mn ' + mc(k), t: 'Mở ' + ten, d: 'Bấm nút Menu, rồi bấm ô này.' + (d ? ' ' + d : ''), b: 1, f: H => H.tab('mn') } : { o: '#tab-cv ' + mc(k), t: 'Mở ' + ten, d: 'Ở trang Hôm nay, kéo xuống nhóm Công cụ rồi bấm ô này.' + (d ? ' ' + d : ''), b: 1 };
  const B = (...L) => v => L.map(x => typeof x === 'function' ? x(v) : x).flat().filter(Boolean);
  const ANH = 'Bạn chọn ảnh ở bước này, app tự gửi lên.';
  const g1 = 'Bắt đầu', g2 = 'Việc mỗi ngày', g3 = 'Bán hàng', g4 = 'Siêu thị', g5 = 'Lịch và cá nhân';
  const BAI = [];
  const T = (k, n, s, g, v, i, c, b, x) => BAI.push(Object.assign({ k, n, s, g, v, i, c, b }, x));

  /* ================= Bắt đầu ================= */
  T('nut', 'Các nút trên màn hình', 'Mỗi nút dùng làm gì', g1, ['nv', 'pg'], 'home', 'blue', B(
    { o: '.tb4 [data-tab=cv]', t: 'Hôm nay', d: 'Trang chính. Mọi việc cần làm trong ngày nằm ở đây, việc gấp ở trên.' },
    { o: '.tb4 [data-tab=tb]', t: 'Thông báo', d: 'Tin của Quản lý và lời nhắc của app. Số đỏ là tin chưa đọc.' },
    v => v === 'pg' ? { o: '.tb4 [data-a3=bh]', t: 'Bán hàng', d: 'PG nhập đơn đã bán ở đây.' } : { o: '.tb4 [data-tab=db]', t: 'Số liệu', d: 'Doanh số siêu thị và số của riêng bạn.' },
    { o: '.tb4 [data-a3=toi]', t: 'Tôi', d: 'Lịch làm, vi phạm, góp ý và tài khoản của bạn.' },
    { o: '#tmTop', t: 'Tìm', d: 'Gõ tên chức năng, tên khách, số điện thoại hoặc mã đơn là ra.' },
    { o: '#hdTop', t: 'Hướng dẫn', d: 'Quên cách làm thì bấm dấu ? này, chọn đúng việc cần xem.' },
    { o: '#thB', t: 'Nền sáng, nền tối', d: 'Bấm để đổi màu nền cho dễ nhìn.' }), { mo: 0, tk: 'menu thanh dưới bắt đầu' });
  T('cai', 'Cài app, bật thông báo, đổi mật khẩu', 'Làm 1 lần khi mới dùng', g1, ['nv', 'pg', 'ql'], 'gear', 'slate', B(
    { t: 'Cài app lên điện thoại', d: 'iPhone: mở app bằng Safari, bấm nút Chia sẻ, chọn Thêm vào MH chính. Android: mở bằng Chrome, bấm dấu 3 chấm, chọn Thêm vào màn hình chính. Từ nay mở app bằng biểu tượng đó.' },
    { o: 'header.top .brand', t: 'Mở Tài khoản', d: 'Bấm ảnh của bạn ở góc trên bên trái.', b: H => window.TB.menu() },
    { o: '[data-m=push]', t: 'Bật thông báo', d: 'Bấm dòng này rồi chọn Cho phép. Có bật thì việc gấp mới báo ra ngoài màn hình khoá.', cho: '[data-m=push]' },
    { o: '[data-m=pw]', t: 'Đổi mật khẩu', d: 'Đổi mật khẩu mặc định sang mật khẩu của riêng bạn. Quên thì bấm Quên mật khẩu ở màn đăng nhập, Quản lý duyệt lại cho.' },
    { o: '[data-m=av]', t: 'Đổi ảnh đại diện', d: 'Chọn ảnh của bạn để mọi người dễ nhận ra.' }), { mo: 0, tk: 'cai dat iphone android thong bao day mat khau dang nhap' });

  /* ================= Việc mỗi ngày ================= */
  T('viec', 'Danh sách việc hôm nay', 'Đọc và làm việc theo giờ hạn', g2, ['nv', 'pg'], 'check', 'green', B(
    { o: '#tab-cv .hx', t: 'Tiến độ hôm nay', d: 'Cho biết bạn đã xong mấy việc và còn mấy việc quá hạn.' },
    { o: '.vi5-m^', t: 'Việc gấp nhất ở trên cùng', d: 'Bên trái là giờ hạn. Chữ đỏ là quá hạn, làm việc này trước.' },
    { o: '.vi5-cta', t: 'Nút lớn', d: 'Bấm là vào thẳng chỗ làm việc đó, không cần đi tìm.' },
    { o: '.vi5-b^', t: 'Nút nhanh', d: 'Việc khác có nút nhỏ bên phải, bấm cũng vào thẳng.' },
    { t: 'Làm xong thì sao?', d: 'Việc tự chuyển xuống mục Đã xong. Bạn không cần đánh dấu gì thêm.' }), { di: 'tab:cv', mt: 'trang Hôm nay' });
  T('share', 'Nộp ảnh share bài', 'Share sáng và share chiều', g2, ['nv', 'pg'], 'share', 'blue', B(
    { o: '#tab-cv .vi5-m[data-go="task:sang"]', t: 'Mở Share sáng', d: 'Bấm việc Share sáng trong danh sách. Share chiều làm y như vậy.', b: 1 },
    { o: '.u032-zone', t: 'Chọn ảnh minh chứng', d: 'Share bài lên Facebook xong, chụp màn hình rồi chọn ảnh ở đây. ' + ANH },
    { t: 'Nộp đúng hạn', d: 'Ảnh lên xong app báo Đã hoàn tất. Nộp sau giờ hạn sẽ bị ghi trễ.' }), { di: 'tt', mt: 'Truyền thông', tk: 'facebook anh minh chung truyen thong' });
  T('tiktok', 'Gửi link TikTok', 'Dán link video, bấm Hoàn tất', g2, ['nv', 'pg'], 'ttb', 'pink', B(
    { o: '#tab-cv .vi5-m[data-go="task:tiktok"]', t: 'Mở TikTok', d: 'Bấm việc TikTok trong danh sách.', b: 1 },
    { o: ['#ttInput', '[data-act=ttPaste]'], t: 'Dán link video', d: 'Vào TikTok bấm Chia sẻ, chọn Sao chép liên kết, rồi quay lại bấm Dán.', f: H => H.dien('#ttInput', 'https://vt.tiktok.com/ZSvidu/') },
    { o: '#ttBtn', t: 'Hoàn tất', d: 'Bấm nút này để nộp link.' }), { di: 'tt', mt: 'Truyền thông' });
  T('vs', 'Báo cáo vệ sinh', 'Xem khu của bạn, tick đủ, nộp ảnh', g2, ['nv', 'pg'], 'vs', 'teal', B(
    { o: '#tab-cv .vi5-m[data-go="task:vesinh"]', t: 'Mở Báo cáo vệ sinh', d: 'Bấm việc này trong danh sách.', b: 1 },
    v => v === 'nv' && [{ o: '.vs-chip', t: 'Khu của bạn', d: 'Đây là khu bạn phụ trách. Khu của bạn nổi màu vàng, bấm để xem nằm chỗ nào trong siêu thị.' }],
    { o: ['.vs-ck^', '.vs-ck'], t: 'Tick từng tiêu chí', d: 'Dọn xong mục nào thì tick mục đó. Tick đủ mới nộp được ảnh.', b: async H => { for (let i = 0; i < 20; i++) { const x = [...document.querySelectorAll('[data-vsck]')].find(y => !y.checked); if (!x) break; x.click(); await H.wait(40); } } },
    { o: '.u032-zone', t: 'Chụp ảnh khu vực', d: 'Chụp rõ toàn khu sau khi dọn. ' + ANH, ms: 2500 }), { di: 'vs', mt: 'Vệ sinh', tk: 'don dep khu vuc so do' });
  T('cca', 'Báo cáo Cuối ca', 'Kho, Thu ngân làm trước khi về', g2, ['nv'], 'lock', 'ink', B(
    { o: '#tab-cv [data-cca-open]', t: 'Mở Cuối ca', d: 'Ai có ca cuối ngày thì thấy việc này trong danh sách. Người cùng tổ tick chung 1 bảng.', b: 1 },
    { o: ['[data-cc=st][data-id=k1]^', '[data-cc=st][data-id=k1]'], t: 'Chọn cho từng việc', d: 'Xong: đã làm. Chưa: phải ghi lý do, mai app nhắc tiếp. Không có: hôm nay không phát sinh.' },
    { o: '[data-cc=st][data-st=x][data-id=k2]', t: 'Việc cần ảnh', d: 'Bấm Xong thì app mở máy ảnh. Chụp tại chỗ, không dùng được ảnh cũ.' },
    { o: '[data-cc=gui]', t: 'Gửi báo cáo', d: 'Chọn đủ mọi việc thì nút này sáng lên. Riêng Jobcard app tự đếm, hết máy là tự Xong. Gửi được từ 21:00, hạn 22:30.' }), { gio: '21:10', di: 'q_cca', tk: 'chot ca kho thu ngan ban giao' });
  T('dk', 'Việc định kỳ', 'Lau kính, kiểm kệ, làm theo lịch', g2, ['nv', 'pg'], 'check', 'violet', B(
    { o: '#tab-cv .vi5-m[data-b4=dk1]^', t: 'Mở việc', d: 'Tới lịch thì việc tự hiện trong danh sách, có giờ hạn.', b: 1 },
    { o: '.sh.on .a3-btn^', t: 'Báo hoàn tất', d: 'Làm xong thì chụp ảnh rồi bấm nút này. Việc cần nhiều ảnh thì mỗi ảnh 1 nút, đủ ảnh là app tự gửi.', ms: 2500 }), { mo: 0, tk: 'lau kinh tong ve sinh' });
  T('nghi', 'Báo nghỉ đột xuất', 'Bận hoặc ốm trong ngày', g2, ['nv', 'pg'], 'ca', 'red', B(
    mo('ca', 'Lịch làm việc'),
    { o: '[data-a3g=ngh]', t: 'Báo nghỉ đột xuất', d: 'Bấm ô này khi hôm nay bạn không đi làm được.', b: 1 },
    { o: ['#ngW', 'label[for=ngW]'], t: 'Ghi lý do', d: 'Bắt buộc ghi lý do.', f: H => H.dien('#ngW', 'Bị sốt, đi khám') },
    { o: '#ngGo', t: 'Gửi', d: 'Quản lý nhận tin ngay, việc hôm nay của bạn được miễn. Báo nhầm thì vào lại đây huỷ.' }), { di: 'ca', mt: 'Lịch làm việc', tk: 'om benh xin nghi' });
  T('tb', 'Xem thông báo, làm việc', 'Việc cần làm và tin để biết', g2, ['nv', 'pg'], 'tb', 'amber', B(
    { o: '.tb4 [data-tab=tb]', t: 'Mở Thông báo', d: 'Số đỏ là số việc chưa làm và tin quản lý chưa đọc.', b: 1 },
    { o: '#tab-tb .a3-seg', t: 'Hai mục', d: 'Cần làm: mọi việc hôm nay, việc gấp nền đỏ nằm trên cùng. Để biết: tin chỉ để đọc.' },
    v => v === 'nv' && { o: '#tab-tb .tn6-n^', t: 'Bấm nút để làm luôn', d: 'Nút mở thẳng đúng chỗ. Làm xong thì việc tự xuống Đã xong, không phải bấm Hoàn tất.' },
    { o: '#tab-tb [data-s=chung]', t: 'Để biết', d: 'Tin của Quản lý và tin không cần làm gì nằm ở mục này.', b: 1 },
    { o: '#tab-tb .tn6-r^', t: 'Bấm vào tin để đọc', d: 'Chấm xanh là tin chưa đọc. Quản lý thấy bạn đã đọc hay chưa.' }), { di: 'tab:tb', mt: 'Thông báo' });

  /* ================= Bán hàng ================= */
  T('q_bg', 'Lập báo giá gửi khách', 'Ra file PDF gửi Zalo, mail', g3, ['nv', 'ql'], 'tr', 'green', B(
    mo('q_bg', 'Báo giá'),
    { o: '#bg4Hd', t: 'Khách cần hợp đồng', d: 'Bấm Hợp đồng mua bán để mở trang làm hợp đồng ở ngoài app.' },
    { o: '[data-bg=moi]', t: 'Lập báo giá mới', d: 'Báo giá đã lập nằm ở bên dưới, bấm vào để xem hoặc gửi lại.', b: 1 },
    { o: ['#bg4-sdt', '#bg4-ten', 'label[for=bg4-sdt]'], t: 'Nhập khách', d: 'Số điện thoại và tên khách. Khách cũ thì app tự điền tên.', f: H => { H.dien('#bg4-sdt', '0905000113'); H.dien('#bg4-ten', 'Chị Lan'); } },
    { o: ['.bg4-sp[data-i] [data-s=ten]', '.bg4-sh+.a3-lb', '.bg4-sp[data-i] .bg4-2'], t: 'Nhập máy và giá', d: 'Giá do bạn tự nhập. Máy có giảm thì ghi thêm ô Giá sau giảm.', f: H => { H.dien('.bg4-sp[data-i] [data-s=ten]', 'Máy lạnh Daikin Inverter 1 HP'); H.dien('[data-s=gia]', '11990000'); H.dien('[data-s=giam]', '10490000'); H.$q('[data-s=gia]').value = '11.990.000'; H.$q('[data-s=giam]').value = '10.490.000'; } },
    { o: '.bg4-sp[data-i] .bg4-km', t: 'Chọn khuyến mãi', d: 'Chạm để in lên báo giá, chạm lần nữa là bỏ.', f: H => { const b = H.$q('[data-km="Miễn phí công lắp đặt"]'); if (b && !b.classList.contains('on')) b.click(); } },
    { o: '.bg4-ft>div', t: 'Xem báo giá', d: 'Kiểm tổng tiền bên trái, đúng rồi thì bấm Xem báo giá.', b: '.bg4-ok' },
    { o: '.bg4-pv', t: 'Soát lại tờ báo giá', d: 'Chạm vào tờ giấy để phóng to, xem lại giá và số lượng.', cho: '.bg4-pv canvas' },
    { o: '[data-a=pdf]', t: 'Gửi cho khách', d: 'Bấm Gửi PDF rồi chọn Zalo hoặc mail. Ngày mai app nhắc bạn gọi lại khách.' },
    { o: ['[data-a=chot]', '[data-a=khong]'], t: 'Khách trả lời thì báo app', d: 'Bấm Khách chốt hoặc Khách không mua để app thôi nhắc.' }),
    { mt: 'Báo giá', tk: 'pdf bang gia', tra: { 'POST /api/bg/luu': (b, m) => m('/api/bg').then(d => m('/api/bg/xem?id=' + (d.ds[0] || d.ca[0]).id)), 'GET /api/bg/khach': { co: false } } });
  T('q_pbh', 'Gửi thông tin bảo hành cho khách', 'Chụp phiếu, ra ảnh gửi Zalo', g3, ['nv', 'ql'], 'qt', 'teal', B(
    mo('q_pbh', 'Bảo hành khách'),
    { o: '[data-pb=chup]', t: 'Chụp phiếu bán hàng', d: 'Chụp rõ cả phiếu, app tự đọc mã đơn, ngày và sản phẩm. Tên và số điện thoại khách được che trước khi gửi đi đọc.' },
    { o: '[data-pb=tay]', t: 'Hoặc nhập tay', d: 'Phiếu mờ, máy không đọc được thì bấm vào đây.', b: 1 },
    { o: ['#pbh-sdt', 'label[for=pbh-sdt]', '#pbh-ten'], t: 'Khách', d: 'Kiểm lại số điện thoại và tên khách.', f: H => { H.dien('#pbh-sdt', '0905000113'); H.dien('#pbh-ten', 'Chị Lan'); } },
    { o: ['#pbh-ngay'], t: 'Ngày mua', d: 'Kiểm lại ngày mua trên phiếu, ngày này in trên ảnh gửi khách.' },
    { o: ['#pbh-sp [data-s=ten]'], t: 'Sản phẩm', d: 'Ghi tên kèm mã máy. App tìm hạn bảo hành theo mã, không có thì bạn chọn số tháng.', f: H => H.dien('#pbh-sp [data-s=ten]', 'Nồi cơm Toshiba RC-18') },
    { o: '[data-l=luu]', t: 'Tạo ảnh gửi khách', d: 'App ra 1 ảnh ghi ngày mua và bảo hành mấy năm. Bấm Gửi Zalo khách, vào khung chat chỉ việc Dán.' }), { mt: 'Bảo hành khách', tk: 'phieu ban hang doi tra' });
  T('q_pop', 'In popup giá', 'Chụp bảng giá, chọn khổ, bấm In', g3, ['nv', 'pg', 'ql'], 'print', 'amber', B(
    mo('q_pop', 'In popup giá'),
    { o: '[data-x=anh]', t: 'Chụp bảng giá', d: 'Chụp hoặc chọn ảnh bảng giá, máy đọc tên và giá. Không có ảnh thì dùng tab Từ Excel hoặc Gõ / Dán.' },
    { o: ['[data-o=loai][data-v=thuong]', '[data-o=loai][data-v=ev]'], t: 'Chọn kiểu popup', d: 'Popup thường để ở quầy. EVENT số rất to, để khách đi ngang nhìn thấy.' },
    { o: ['[data-o=kho][data-v=a4]', '[data-o=kho][data-v=a8]'], t: 'Chọn khổ', d: 'A4 là 1 popup 1 tờ. Khổ nhỏ hơn thì nhiều popup 1 tờ, cắt theo nét đứt.' },
    { o: '#ppL', t: 'Kiểm lại giá', d: 'Dòng máy đọc từ ảnh phải bấm xác nhận giá mới in được. Sai thì bấm vào sửa. Hình cạnh tiêu đề tự theo tên, sai nhóm thì đổi ở ô Hình.', f: async H => { if (H.$q('.pop5-r,#ppL [data-i]')) return; H.bam('[data-x=them]'); await H.wait(200); const l = [...document.querySelectorAll('#ppL input')]; const s = (i, v) => { if (l[i]) { const P = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; P.call(l[i], v); l[i].dispatchEvent(new Event('input', { bubbles: true })); l[i].dispatchEvent(new Event('change', { bubbles: true })); } }; s(0, 'Quạt điều hoà 40 lít'); s(1, '3990000'); s(2, '2990000'); await H.wait(400); } },
    { o: '#ppV', t: 'Xem bản in thử', d: 'Đúng như tờ giấy sẽ ra. Nền vàng chỉ là màu giấy.' },
    { o: '#ppM', t: 'Nối Wi‑Fi trước khi in', d: 'In từ điện thoại thì PG nối Wi‑Fi Demo, nhân viên nối MWG hoặc Demo. Dùng 4G, 5G thì không thấy máy in.' },
    { o: '.pop5-ft', t: 'In', d: 'Bỏ giấy vàng vào máy in rồi bấm In, nối đúng Wi‑Fi, chọn máy in Brother.' }), { mt: 'In popup giá', tk: 'bang gia giay vang event' });
  T('q_pmh', 'Lấy phiếu mua hàng', 'Nhận mã coupon giờ vàng cho khách', g3, ['nv', 'pg', 'ql'], 'cart', 'pink', B(
    mo('q_pmh', 'Phiếu mua hàng'),
    v => v === 'ql' ? [{ o: '[data-pm=do]', t: 'Dò mail', d: 'Sáng thứ 6 máy tính có tiện ích 58250 tự đọc mail coupon 1 lần, không có thì báo bạn. Có mail rồi thì bấm đây để dò lại.' }, { o: '[data-pm=mail]', t: 'Dán mail', d: 'Dự phòng khi máy không dò được: copy cả mail coupon trên portal rồi dán vào. App bỏ mã trùng và mã quá hạn.' }, { o: '[data-pm=tk]', t: 'Thống kê', d: 'Xem bạn nào lấy nhiều mã giờ vàng, bạn nào chưa lấy mã nào.' }] : [],
    { o: '[data-pm=hd]', t: 'Xem hướng dẫn trước', d: 'Cách nhập coupon và cách xử lý khi APPOS báo lỗi, chép từ mail.' },
    { o: '[data-pm=lay]^', t: 'Chọn sản phẩm', d: 'Có giá bán và số mã còn lại. Mã dùng chung cả đợt, 06:00 thứ 2 là hết.', b: 1 },
    { o: '#pmDon', t: 'Nhập SĐT khách', d: 'Gõ hoặc dán SĐT 10 số của khách, rồi bấm Lấy mã. Chưa cần có đơn. Mỗi SĐT lấy 1 mã cho mỗi loại trong đợt.' },
    { o: '[data-pm=ok]', t: 'Lấy mã', d: 'App hiện mã kèm QR. Mã đã lấy nằm ở cuối màn: khách không dùng thì bấm Hoàn trả, APPOS không nhận mã thì bấm Báo đã dùng để đổi mã khác.' }), { tk: 'pmh coupon voucher ma giam gia gio vang' });
  T('q_snv', 'Sổ nhắc việc', 'Ghi việc hứa với khách, app nhắc', g3, ['nv'], 'clock', 'violet', B(
    mo('q_snv', 'Sổ nhắc việc'),
    { o: '[data-sn=tao]', t: 'Tạo nhắc việc', d: 'Hứa gì với khách thì ghi vào đây để không quên.', b: 1 },
    { o: ['[data-loai=km]', '[data-loai=khac]'], t: 'Chọn loại việc', d: 'Nợ khuyến mãi, bao giá, khách hẹn mua, chờ hàng về, bảo hành hoặc việc khác.', b: '[data-loai=km]' },
    { o: ['[data-o=mdh]', '[data-o=nd]'], t: 'Mã đơn và nội dung', d: 'Copy mã đơn rồi bấm Dán, ghi rõ còn nợ khách món gì.', f: H => { H.dien('[data-o=mdh]', '01896SO26120000015'); H.dien('[data-o=nd]', 'Nợ 1 quạt, chờ hàng về'); } },
    { o: ['[data-o=ngay]', '[data-ng="7"]', '[data-ng="1"]'], t: 'Chọn ngày', d: 'App nhắc trước 1 ngày và đúng ngày. Trúng ngày bạn nghỉ thì nhắc sớm hơn.', b: 0, f: H => H.bam('[data-ng="3"]') },
    { o: '#snF [data-x]', t: 'Lưu', d: 'Xong việc thì mở lại, bấm Hoàn tất và gửi 1 ảnh.' }), { mt: 'Sổ nhắc việc', tk: 'no khuyen mai bao gia khach hen' });
  T('q_cn', 'Công nợ: thu tiền, nộp bill', 'Đơn đã giao mà khách chưa trả đủ', g3, ['nv'], 'bill', 'red', B(
    { o: '#tab-cv .vi5-m[data-cn-open]^', t: 'Mở đơn còn nợ', d: 'Đơn bạn phụ trách mà chưa thu đủ tiền sẽ hiện trong danh sách việc.', b: 1 },
    { o: '.qs-big', t: 'Số tiền còn nợ', d: 'Phải thu trong 24 giờ kể từ lúc xuất hàng. Quá hạn thì chữ chuyển đỏ và app nhắc liên tục.', cho: '.qs-big' },
    { o: '[data-a=nop]', t: 'Nộp bill', d: 'Thu xong thì bấm nút này.', b: 1 },
    { o: '#cnA', t: 'Chụp bill', d: 'Bắt buộc có ảnh bill thu tiền hoặc chuyển khoản.' }), { di: 'q_cn', mt: 'Công nợ', tk: 'no tien khach thu tien' });
  T('ck', 'Cam kết doanh thu, thi đua', 'Hứa số đầu kỳ, chốt số cuối ca', g3, ['nv'], 'trophy', 'amber', B(
    { o: '#tab-cv .vi5-m@@am kết', t: 'Mở Cam kết', d: 'Sáng thứ 2 và thứ 6, bạn nào số còn thấp thì việc này hiện trong danh sách. Không thấy việc này thì bạn không phải làm. Áp dụng từ 01/01/2027.', b: 1 },
    { o: ['.sh.on [data-ck=mon]^', '.sh.on [data-ck="m+"]^', '.sh.on [data-ck=mon]'], t: 'Chọn môn sẽ kéo lên', d: 'Bấm dấu + để tăng số. Số thấp nhất app đã tính sẵn cho bạn.', cho: '[data-ck=mon]' },
    { o: '.sh.on .a3-chips@@Tự ghi', t: 'Việc sẽ làm mỗi ngày', d: 'Chọn ít nhất 1 việc, hoặc tự ghi.', f: H => { const b = [...document.querySelectorAll('[data-ck=viec]')][2]; if (b && !b.classList.contains('on')) b.click(); } },
    { o: '[data-ck=gui]', t: 'Gửi trước 12:00', d: 'Không gửi thì app lấy mức thấp nhất và ghi lỗi. Trước khi về, bấm việc Chốt số để ghi hôm nay bán được bao nhiêu.' }), { di: '#camket', mt: 'Cam kết' });
  T('kem', 'Đang được kèm: xem tiến bộ', 'Học gì, luyện gì, số bán tăng chưa', g3, ['nv'], 'chart', 'green', B(
    { o: '#tab-cv .vi5-m@@uổi kèm', t: 'Mở phiếu kèm', d: 'Bạn nào thiếu 1 môn thì quản lý kèm trong 2 tuần, 3 buổi. Hôm nào có buổi thì việc này hiện ở đây.', b: 1 },
    { o: '.sh.on .ck-n', t: 'Đã bán tới đâu', d: 'Số đã bán từ lúc bắt đầu kèm so với mục tiêu 2 tuần.', cho: '.sh.on .ck-n .big' },
    { o: '.sh.on .ck-w', t: 'Trước và sau khi kèm', d: 'Cột xám là trước khi kèm, cột đậm là trong lúc kèm. App tự đo từ số bán của bạn.' },
    { o: '.sh.on .ck-l', t: '3 buổi kèm', d: 'Mỗi buổi quản lý xem bạn tư vấn 1 khách rồi chấm điểm trên 10. Chưa đạt mục tiêu thì học tiếp, không bị phạt.' }), { di: '#camket=kem', mt: 'Cam kết', tk: 'kem cap hoc tien bo' });

  /* ================= Siêu thị ================= */
  const TR = 'iframe[src*="/toroi"]';
  T('rsd', 'Chạy roadshow độc lập', 'Xem ngày chạy, gửi 2 ảnh', g4, ['nv', 'pg'], 'mega', 'orange', B(
    mo('rsd', 'Roadshow'),
    { o: '#dlTom', kh: TR, t: 'Đợt đang chạy', d: 'Mỗi buổi gửi 1 ảnh trước khi chạy và 1 ảnh Strava là xong.', cho: '#dlTom' },
    { o: '#dlToi', kh: TR, t: 'Buổi của bạn', d: 'Ngày, giờ, khu chạy và các bạn đi cùng. Bấm vào buổi để xem vùng chạy và gửi ảnh.', cho: '#dlToi' }), { mt: 'Roadshow độc lập', tk: 'roadshow doc lap strava anh truoc khi chay' });
  T('tr', 'Phát tờ rơi, roadshow', 'Xem tuyến, chụp ảnh, ghi khách', g4, ['nv', 'pg'], 'map', 'green', B(
    mo('tr', 'Tờ rơi'),
    { o: '#nvSo', kh: TR, t: 'Số tháng này của bạn', d: 'Số tờ đã phát, số lần roadshow và phát chợ. Quản lý dựa vào đây để chia đều cho mọi người.', cho: '#nvSo' },
    v => v === 'nv' && [{ o: '.dotNv [data-m=tuyen]^', kh: TR, t: 'Chọn tuyến để đi phát', d: 'Tuyến xếp theo ngày nên đi. Bấm vào để xem bản đồ.', b: 1 },
      { o: '#tyK', kh: TR, t: 'Chọn xe máy hoặc đi bộ', d: 'Rồi bấm Chỉ đường ở từng kiệt bên dưới, Google Maps dẫn tới đúng chỗ. Kiệt nào phát xong thì trên bản đồ chuyển màu xanh.', cho: '#tyK button' },
      { o: '#day label', kh: TR, t: 'Chụp ảnh', d: 'Phát tới đâu chụp tới đó, chọn nhiều ảnh một lần được. Bật định vị để app xếp ảnh vào đúng kiệt. Đủ ảnh là xong, không cần bấm gì thêm.' },
      { o: '#day [data-a=khach]', kh: TR, t: 'Ghi khách', d: 'Gặp khách quan tâm thì ghi số điện thoại, món khách cần.' },
      { o: '#dau .bk', kh: TR, t: 'Quay lại', d: 'Về danh sách việc.', b: 1 },
      { o: '#nvViec [data-m=rs]^', kh: TR, t: 'Buổi roadshow', d: 'Bấm để xem vùng chạy, ai đi cùng và số tờ phát chợ của bạn. Chạy xong gửi 1 ảnh Strava và 5 ảnh lúc chạy.', cho: '#nvViec' }],
    { o: '#nvKhach button', kh: TR, t: 'Khách của tôi', d: 'Danh sách khách bạn đã xin số. Gọi trong 24 giờ rồi bấm khách nói sao: hẹn ghé, đang cân nhắc, không nghe máy…', cho: '#nvKhach' }), { mt: 'Tờ rơi', tk: 'tuyen phat roadshow khach strava' });
  T('q_kk', 'Kiểm kê', 'Kiểm nhóm hàng được chia', g4, ['nv'], 'clip', 'teal', B(
    { o: '#tab-cv [data-kk-open]', t: 'Mở Kiểm kê', d: 'Được chia nhóm thì việc này hiện trong danh sách, có giờ hạn.', b: 1 },
    { o: '[data-kk=tick]^', t: 'Chọn nhóm đã kiểm', d: 'Kiểm thật xong nhóm nào mới chạm nhóm đó.', cho: '[data-kk=tick]', b: 1, lai: 1 },
    { o: '[data-kk=done]', t: 'Hoàn tất', d: 'Bấm rồi tick cam kết đã kiểm đúng. Hoàn tất rồi thì không tự huỷ được.' }), { mt: 'Kiểm kê' });
  T('q_qst', 'Quỹ siêu thị', 'Mua đồ chung, xin tạm ứng, nộp quỹ', g4, ['nv', 'pg'], 'cash', 'green', B(
    mo('q_qst', 'Quỹ ST'),
    { o: '[data-qs=chi]', t: 'Đã mua bằng tiền của mình', d: 'Bấm Nhập khoản chi để thủ quỹ trả lại tiền.', b: 1 },
    { o: ['#qcT', '#qcT'], t: 'Nhập số tiền', d: 'Từ 500.000đ trở lên phải có Quản lý duyệt trước.', f: H => H.dien('#qcT', '85000') },
    { o: ['#qcD', '#qcA'], t: 'Mua gì và ảnh hoá đơn', d: 'Bắt buộc có ảnh hoá đơn hoặc món đã mua, rồi bấm Gửi thủ quỹ.', f: H => H.dien('#qcD', '2 thùng nước suối'), b: H => H.dongBang(1) },
    { o: '[data-qs=ung]', t: 'Hoặc xin tạm ứng', d: 'Nhận tiền trước để đi mua, xong nộp hoá đơn trong 2 ngày.' },
    v => v === 'nv' && { o: '[data-qs=gd]^', t: 'Việc của bạn', d: 'Khoản đang chờ bạn nằm ở đây. Nhận được tiền thì bấm Đã nhận, được chia thưởng thì nộp quỹ đúng hạn.' }), { mt: 'Quỹ ST', tk: 'tam ung hoa don thu chi thuong' });
  T('q_qt', 'Quy trình: tra nhanh theo tình huống', 'Khách hỏi khó thì gõ vào đây', g4, ['nv'], 'sach', 'blue', B(
    mo('q_qt', 'Quy trình'),
    { o: '.qt5-q', t: 'Gõ tình huống', d: 'Gõ như đang nói, không cần dấu. Ví dụ: khách mất sđt.', cho: '.qt5-g', f: H => H.dien('.qt5-q input', 'mất sđt') },
    { o: '.qt5-a.top', t: 'Trả lời ngay', d: 'Câu trả lời ngắn kèm số trang. Bấm vào để xem cả quy trình.', cho: '.qt5-a.top', b: 1 },
    { o: '.qt5-o', t: 'Cách làm từng bước', d: 'Kéo xuống có phần Cần nhớ và các câu hay hỏi.', cho: '.qt5-o', b: H => H.dongBang(1) },
    { o: '.qt5-v [data-x=hoi]', t: 'Không thấy câu cần hỏi', d: 'Gửi cho Quản lý. Trả lời xong app báo bạn, lần sau ai tìm cũng thấy.' },
    { t: 'Có quy trình mới', d: 'App báo và hiện trong việc hôm nay. Đọc xong thì bấm Đã nắm.' }), { mt: 'Quy trình', tk: 'chinh sach huong dan doi tra khui seal xuyen kho otp cach lam' });
  T('q_jc', 'Jobcard: trả máy bảo hành, thanh lý', 'Làm xong thì app tự chọn trong sheet', g4, ['nv'], 'jc', 'orange', B(
    mo('q_jc', 'Jobcard'),
    { o: '.sh.on [data-jc=ct]^', t: 'Mở máy cần xử lý', d: 'Mỗi dòng gồm mã Jobcard, tên máy, IMEI, nội dung. Máy không có IMEI thì bỏ trống.', cho: '[data-jc=ct]', b: 1 },
    { o: '.jc5-n', t: 'Làm trên WMS trước', d: 'Trả Jobcard hoặc chuyển kho trên WMS xong rồi mới bấm ở đây.', cho: '.jc5-n' },
    { o: '[data-a=hen]', t: 'Khách chưa tới nhận', d: 'Ghi lý do, lý do vào cột Ghi chú trong sheet. Khách tới lấy thì mở lại máy này.' },
    { o: '[data-a=tra]', t: 'Đã trả khách', d: 'Bấm nút này khi khách đã nhận máy.', b: 1 },
    { o: '#jcA', t: 'Gửi 1 ảnh', d: 'Bắt buộc có ảnh. Bấm Hoàn tất là app tự chọn đúng ô trong sheet.', cho: '#jcA' }), { mt: 'Jobcard', tk: 'bao hanh sua chua imei thanh ly tra khach chuyen kho wms' });
  T('q_nm', 'Nhà mới: báo nhà đang xây', 'Tìm nhà, hẹn chốt, chốt combo', g3, ['nv'], 'home', 'teal', B(
    mo('q_nm', 'Nhà mới'),
    { o: '.sh.on .qs-k', t: 'Phần của bạn', d: 'Số nhà đã báo trên số nhà được giao, còn thiếu mấy nhà tới hôm nay và khu nên đi.', cho: '.nm5-4' },
    { o: '[data-nm=them]', t: 'Thêm nhà', d: 'Bấm ngay khi đang đứng tại nhà đang xây.', b: 1 },
    { o: '#nmA', t: 'Chụp hình', d: 'Hình phải thấy bạn và căn nhà. App tự ghi ngày giờ, vị trí. Mỗi nhà 1 hình riêng. ' + ANH, cho: '#nmA' },
    { o: '#nmD', t: 'Địa chỉ', d: 'Số nhà hoặc lô, tên đường, phường.', f: H => H.dien('#nmD', 'Lô 7 Mai Đăng Chơn, Hòa Quý') },
    { o: '#nmS', t: 'SĐT chủ nhà', d: 'Ghi đủ 10 số. File của Vùng chỉ hiện 4 số cuối.', f: H => H.dien('#nmS', '0905000999') },
    { o: '.sh.on [data-k=kq]', t: 'Kết quả', d: 'Hẹn ngày chốt thì ghi ngày, tới hôm đó app nhắc. Đã chốt combo thì ghi mã đơn và số tiền.' },
    { o: '.sh.on [data-x]', t: 'Gửi', d: 'Quản lý duyệt xong, app tự ghi lên file của Vùng.', b: H => H.dongBang(1) },
    { o: '[data-nm=thay]', t: 'Chụp nhanh khi đang chạy', d: 'Đang chạy roadshow thì chụp 1 tấm là xong, app lưu vị trí. Nút này có cả trong buổi Roadshow. Chạy xong quay lại phát thư ngỏ, lúc đó mới tính 1 nhà.' },
    { o: '.sh.on [data-nm=ct][data-id=nm9]', t: 'Chưa gặp chủ nhà', d: 'Nhờ thợ cho số chủ nhà, hoặc để lại thư ngỏ có tên và Zalo của bạn. Mở nhà này, bấm Chưa gặp chủ nhà, app nhắc quay lại vào giờ khác. Tới 3 lần không gặp thì thôi.' },
    { o: '.sh.on [data-nm=ct]^', t: 'Cập nhật sau', d: 'Khách trả lời thì mở lại nhà đó, bấm Cập nhật kết quả.' }), { mt: 'Nhà mới', tk: 'combo nha dang xay thu ngo bao cao vung chot hen' });
  T('q_vpp', 'Đặt văn phòng phẩm', 'Chọn món vào đơn chung', g4, ['nv'], 'box', 'indigo', B(
    mo('q_vpp', 'Đặt VPP'),
    { o: '.vp5-g^', t: 'Chọn nhóm hàng', d: 'Chạm hình tròn để nhảy tới nhóm đó, hoặc gõ tên món ở ô tìm.', cho: '.vp5-g' },
    { o: '[data-n="1"]', t: 'Bấm dấu +', d: 'Mỗi lần bấm là thêm 1. Cả siêu thị đặt chung 1 đơn.' },
    { o: '[data-vp=seg][data-s=don]^', t: 'Xem trong đơn', d: 'Ai đặt món gì đều thấy ở đây. Quản lý chốt đơn rồi gửi nhà cung cấp.', b: 1 }), { mt: 'Đặt VPP', tk: 'van phong pham but giay' });

  /* ================= Lịch và cá nhân ================= */
  T('lich', 'Xem ca làm', 'Ca của tôi và cả siêu thị', g5, ['nv', 'pg'], 'ca', 'violet', B(
    mo('ca', 'Lịch làm việc'),
    { o: '[data-a3g=me]', t: 'Ca của tôi', d: 'Bấm để xem lịch cả tuần của bạn.', b: 1 },
    { o: '.ch-w', t: 'Lịch 7 ngày', d: 'Cột tô đậm là hôm nay.', ms: 3000 },
    { o: ['[data-ca="-7"]', '[data-ca="7"]'], t: 'Đổi tuần', d: 'Bấm mũi tên để xem tuần trước hoặc tuần sau.', b: H => H.dongBang(1) },
    { o: '[data-a3g=team]', t: 'Cả ST', d: 'Xem hôm nay ai đi làm, ai nghỉ.' }), { di: 'ca', mt: 'Lịch làm việc', tk: 'ca lam' });
  T('off', 'Đăng ký ngày OFF', 'Chọn trước 08:00 thứ 6', g5, ['nv'], 'moon', 'indigo', B(
    mo('ca', 'Lịch làm việc'),
    { o: '[data-a3g=dk]', t: 'Đăng ký lịch', d: 'App mở sẵn tuần tới.', b: 1 },
    { o: ['.li-o^', '.li-o'], t: 'Chọn 1 ngày muốn nghỉ', d: 'Mỗi tuần 1 ngày, mỗi ngày tối đa 1 bạn. Ô ghi Hết là đã có bạn khác. Không chọn nghĩa là đi làm bình thường.', cho: '.li-o' },
    { t: 'Khi nào phải chờ duyệt?', d: 'Doanh thu dự kiến từ 100% trở lên thì được OFF luôn và được ưu tiên dù đăng ký sau. Dưới 100% thì chờ Quản lý duyệt.' },
    { t: 'Khoá lúc 08:00 thứ 6', d: 'Sau giờ đó không đổi được nữa. Lịch chính thức do Quản lý xếp, có lịch thì app báo.' }), { di: 'ca', mt: 'Lịch làm việc', tk: 'dang ky nghi tuan' });
  T('phep', 'Đăng ký ngày phép', 'Mở ngày 28, khoá 08:00 ngày 30', g5, ['nv'], 'ca', 'teal', B(
    mo('ca', 'Lịch làm việc'),
    { o: '[data-a3g=q_ph]', t: 'Đăng ký phép', d: 'Nằm trong Lịch làm việc.', cho: '[data-a3g=q_ph]', b: 1 },
    { o: '.pe5-k', t: 'Số ngày phép còn lại', d: 'App lấy từ trang nhân sự MWG. Còn mấy ngày thì chọn được tối đa mấy ngày.', cho: '.pe5-k' },
    { t: 'Đăng ký từ ngày 28', d: 'Tới ngày 28 app hiện lịch của tháng. Bạn chạm ngày muốn dùng phép, nên chọn ngày OFF, rồi bấm Gửi đăng ký.' },
    { t: 'Khoá lúc 08:00 ngày 30', d: 'Quản lý duyệt xong app tự gửi lên MWG và báo lại cho bạn. Không dùng phép thì bấm Không dùng phép để app thôi nhắc.' }), { di: 'ca', mt: 'Lịch làm việc', tk: 'nghi phep nam xin nghi' });
  T('pgca', 'PG chọn ca tuần tới', 'Sáng, Chiều, Gãy, OFF', g5, ['pg'], 'ca', 'violet', B(
    mo('ca', 'Lịch làm việc'),
    { o: '[data-a3g=dk]', t: 'Đăng ký lịch', d: 'App mở sẵn tuần tới. Khoá lúc 08:00 Chủ nhật.', b: 1 },
    { o: ['[data-lisel]^', '[data-lisel]'], t: 'Chọn ca từng ngày', d: 'Chạm từng ô: Sáng, Chiều, Gãy, OFF hoặc ST khác.', cho: '[data-lisel]' },
    { t: 'Ngày nào cũng phải đủ người', d: 'Mỗi ngày cần có PG sáng và PG tối. Người chọn sau cùng chỉ chọn được ca còn thiếu.' },
    { o: '[data-li=hedit]', t: 'Xin đổi giờ ca', d: 'Giờ ca của bạn khác giờ chung thì bấm vào đây, Quản lý duyệt.' }), { di: 'ca', mt: 'Lịch làm việc', tk: 'dang ky lich' });
  const PG = 'iframe[src*="/pgs"]';
  T('bh', 'Nhập đơn bán hàng', 'Bán được đơn nào nhập đơn đó', g3, ['pg'], 'cart', 'orange', B(
    { o: '.tb4 [data-a3=bh]', t: 'Mở Bán hàng', d: 'Bấm nút này để bắt đầu.', b: 1 },
    { o: ['.chip.p^', '.chip.p', '.chip.p@@Dũng'], kh: PG, t: 'Nhân viên bán hàng', d: 'Chọn nhân viên cùng bán đơn này.', cho: '.chip.p', f: H => H.bam('.chip.p[data-n=An]', PG) },
    { o: '.tile^', kh: PG, t: 'Sản phẩm chính', d: 'Chọn nhóm hàng của máy vừa bán.' },
    { o: '#spTen', kh: PG, t: 'Tên và giá', d: 'Ghi tên máy, rồi nhập giá bán ở ô bên dưới.', f: H => H.dien('#spTen', 'Tivi Samsung 55 inch', PG) },
    { o: '#btnLuu', kh: PG, t: 'Lưu', d: 'Kiểm lại rồi bấm Lưu. Có ca mà chưa nhập đơn thì 15:00 và 19:00 app nhắc.' },
    { o: '#navTK', kh: PG, t: 'Thống kê', d: 'Xem hôm nay và tháng này bạn bán được bao nhiêu.' }), { di: 'bh', mt: 'Bán hàng', tk: 'doanh so don hang' });
  const DB = '#dbFr';
  T('db', 'Xem số liệu của bạn', 'Doanh số, hạng, so sánh tuần', g3, ['nv'], 'chart', 'indigo', B(
    { o: '.tb4 [data-tab=db]', t: 'Mở Số liệu', d: 'Bấm nút này để bắt đầu.', b: 1 },
    { o: '#b4Kd', t: 'Doanh số siêu thị', d: 'Số to là % dự kiến cả tháng. Bên dưới là số đã bán, còn thiếu và thi đua.', cho: '#b4Kd' },
    { o: '#b4dbSeg', t: 'Các mục', d: 'Doanh số: số tháng này. Tuần: so với tuần trước. Chuyên cần: việc đúng hạn và lỗi.' },
    { o: '[data-s=tu]', t: 'Xem Tuần', d: 'Bấm để so doanh thu, thi đua của mọi người với tuần trước.', b: 1 },
    { o: '#b4dbTu .tug^', t: 'Từng bạn theo tuần', d: 'Số trung bình mỗi ngày đi làm. Xanh là tăng, đỏ là giảm so với tuần trước.', cho: '#b4dbTu .tug' },
    { o: '#tuNg .tug^', t: 'Đạt số từng ngày', d: 'Xanh là ngày đạt, đỏ là chưa. Chạm ngày ở trên để xem 7 ngày khác.', cho: '#tuNg .tug' }), { di: 'tab:db', mt: 'Số liệu', tk: 'doanh thu thi dua xep hang dashboard' });
  T('vp', 'Nộp biên bản, gửi khiếu nại', 'Nộp ảnh biên bản, khiếu nại khi bị ghi sai', g5, ['nv', 'pg'], 'alert', 'red', B(
    { o: '.tb4 [data-a3=toi]', t: 'Mở Tôi', d: 'Bấm nút này để bắt đầu.', b: 1 },
    { o: '[data-a3t=t_vp]', t: 'Vi phạm của tôi', d: 'Xem biên bản phải nộp và các lỗi bị ghi trong tháng.', b: 1 },
    v => v === 'nv' && { o: '[data-bbt]^', t: 'Biên bản phải nộp', d: 'Ghi rõ nội dung vi phạm, bậc mấy trên 4 và hạn nộp. Nộp trễ phải viết thêm 1 biên bản.', cho: '[data-bbt]' },
    v => v === 'nv' && { o: '[data-vp=bb]', t: 'Nộp ảnh biên bản', d: 'Tự viết ra giấy, chụp 1 ảnh rồi nộp ở đây. Cần mẫu giấy thì bấm Lấy mẫu.' },
    v => v === 'nv' && { o: '[data-vp=open]^', t: 'Khiếu nại', d: 'Thấy ghi sai thì bấm, viết lý do. Quản lý trả lời, bạn nhận tin.', cho: '[data-vp=open]' },
    { o: ['[data-vp=m][data-n="-1"]', '[data-vp=m][data-n="1"]'], t: 'Đổi tháng', d: 'Bấm mũi tên để xem tháng khác.' }), { di: 'vp', mt: 'Vi phạm của tôi', tk: 'loi tre khieu nai bien ban mo ta su viec ky luat' });
  T('gn', 'Khắc phục lời nhắc nhở', 'Sửa xong thì báo lại', g5, ['nv'], 'clip', 'amber', B(
    { o: '#tab-cv .vi5-m[data-b4=gn]', t: 'Mở việc Khắc phục', d: 'Bị nhắc nhở thì việc này hiện trong danh sách, có giờ hạn.', b: 1 },
    { o: '[data-fix]', t: 'Báo đã sửa', d: 'Sửa xong bấm nút này. Có yêu cầu ảnh thì chọn ảnh. Quá hạn thì app báo Quản lý.', cho: '[data-fix]' }), { di: '#gn', mt: 'Ghi nhận', tk: 'nhac nho tac phong' });
  T('tim', 'Tìm trong app', 'Tên khách, SĐT, mã đơn, chức năng', g5, ['nv', 'pg'], 'tim', 'blue', B(
    { o: '#tmTop', t: 'Bấm kính lúp', d: 'Nằm ở đầu trang, bên phải.', b: 1 },
    { o: '.sh.on .tm5-q label', t: 'Gõ cần tìm gì', d: 'Tên chức năng, tên khách, số điện thoại hoặc mã đơn. Không cần gõ dấu.', f: async H => { H.dien('.sh.on input', 'lich'); await H.wait(500); } }), { mo: 0 });
  T('gy', 'Góp ý cho Quản lý', 'Có thể giấu tên', g5, ['nv', 'pg'], 'msg', 'sky', B(
    { o: '.tb4 [data-a3=toi]', t: 'Mở Tôi', d: 'Bấm nút này để bắt đầu.', b: 1 },
    { o: '[data-a3t=t_gy]', t: 'Góp ý cho Quản lý', d: 'Bấm dòng này.', b: 1 },
    { o: '#gyB', cho: '#gyB', t: 'Viết góp ý', d: 'Chọn loại góp ý ở trên, rồi viết rõ chuyện gì và nên làm thế nào.', f: H => H.dien('#gyB', 'Kho thiếu kệ, nên thêm 1 kệ ở góc trái') },
    { o: '#gyAn', t: 'Gửi ẩn danh', d: 'Bật thì Quản lý không thấy tên bạn, bạn vẫn nhận được trả lời.' },
    { o: '#gyGo', t: 'Gửi', d: 'Bấm nút này là xong.' }), { di: 'gopy', mo: 0 });

  /* ================= Leader ================= */
  const gl = 'Leader hôm nay';
  T('ld_vc', 'Việc của Leader trong ngày', 'Leader ngày và Leader hình ảnh', gl, ['ld'], 'ld', 'amber', B(
    { o: '#ldChip', t: 'Bạn là Leader hôm nay', d: 'Ai tới lượt trực thì có huy hiệu này. Bấm vào để xem nhiệm vụ.' },
    { o: '#tab-cv [data-cca-open]', t: 'Bảng Cuối ca Leader', d: 'Mail BCNB, trả lời khách Facebook Zalo, bài truyền thông. Làm được cả ngày.', b: 1 },
    { o: '[data-cc=st]^', t: 'Làm xong việc nào thì chọn', d: 'Bấm Xong rồi gửi ảnh theo yêu cầu. Chưa làm được thì chọn Chưa và ghi lý do.', cho: '[data-cc=st]' },
    { o: '[data-cc=gui]', t: 'Gửi báo cáo', d: 'Gửi được cả ngày, hạn 22:30.' }), { di: 'q_cca', mt: 'Cuối ca', tk: 'mail bcnb 8nttt truc' });
  T('ld_nhac', 'Nhắc nhân viên chưa làm', '1 chạm là gửi lời nhắc', gl, ['ld'], 'bellR', 'orange', B(
    { o: '#tab-cv ' + mc('nh'), t: 'Mở Nhắc NV', d: 'Nằm trong nhóm Leader ở trang Hôm nay.', b: 1 },
    { o: '[data-a3=nhac]^', t: 'Bấm Nhắc', d: 'Số bên cạnh là số người chưa làm. Mỗi người chỉ nhận lời nhắc việc của mình.' }), { di: 'nh', mt: 'Nhắc NV' });
  T('ld_giao', 'Giao việc cho nhân viên', 'Có hạn chót, có thể yêu cầu ảnh', gl, ['ld'], 'send', 'indigo', B(
    { o: '#tab-cv ' + mc('gv'), t: 'Mở Giao việc', d: 'Nằm trong nhóm Leader ở trang Hôm nay.', b: 1 },
    { o: ['#gvT', 'label[for=gvT]'], t: 'Việc cần làm', d: 'Ghi ngắn, rõ 1 việc.', f: H => H.dien('#gvT', 'Dọn kệ tivi khu A') },
    { o: ['[data-to=all]', '[data-to=now]', '[data-to=nv]', '[data-to=pick]'], t: 'Giao cho ai', d: 'Tất cả, người đang trong ca, từng ca, hoặc chọn từng người. Việc của ngày khác thì đổi Ngày làm ở trên.' },
    { o: '#gvD', t: 'Hạn chót', d: 'Quá giờ này mà chưa xong thì app báo bạn.' },
    { o: '#gvNeed', t: 'Bắt buộc ảnh', d: 'Bật lên nếu cần xem kết quả bằng ảnh.' },
    { o: '#gvGo', t: 'Giao việc', d: 'Bấm là người nhận có thông báo ngay.' }), { di: 'gv', mt: 'Giao việc' });
  T('ld_bai', 'Thêm bài cho nhân viên share', 'Dán link bài Fanpage', gl, ['ld'], 'fb', 'blue', B(
    { o: '#tab-cv ' + mc('bshare'), t: 'Mở Bài share Fanpage', d: 'Nằm trong nhóm Leader ở trang Hôm nay.', b: 1 },
    { o: '[data-st=sang]', cho: '[data-st=sang]', t: 'Tiêu đề bài', d: 'Ghi ngắn để nhân viên biết share bài nào.', f: H => H.dien('[data-st=sang]', 'Noel giá sốc, giảm đến 50%') },
    { o: '[data-su=sang]', t: 'Link bài', d: 'Mở bài trên Fanpage, sao chép liên kết rồi dán vào đây.', f: H => H.dien('[data-su=sang]', 'https://facebook.com/vidu') },
    { o: '[data-sa=sang]', t: 'Thêm bài', d: 'Thêm trước 10:00 (ca chiều trước 14:30). Sau giờ đó chỉ thêm được Bài gấp, app báo khẩn cho mọi người.' }), { di: 'bshare', mt: 'Bài share Fanpage' });

  /* ================= Quản lý, Trưởng ca ================= */
  const q2 = 'Mỗi ngày', q3 = 'Số liệu', q5 = 'Tiền, đơn hàng', q7 = 'Nhân viên', q8 = 'BOT và cài đặt', ql = ['ql'];
  const mq = (k, ten, d) => ({ o: '#tab-mn [data-a3t=' + k + ']', t: 'Mở ' + ten, d: 'Bấm nút Menu, rồi bấm ô này.' + (d ? ' ' + d : ''), b: 1, f: H => H.tab('mn') });
  const mcf = (k, ten, d) => [mq('mncf', 'Cài đặt'), { o: '.sh.on [data-a3t=' + k + ']', t: ten, d, b: 1 }];
  T('qnut', 'Các nút trên màn hình', 'Mỗi nút dùng làm gì', g1, ql, 'home', 'blue', B(
    { o: '.tb4 [data-tab=cv]', t: 'Hôm nay', d: 'Mở app xem trang này trước: việc cần xử lý và tiến độ cả nhóm.' },
    { o: '.tb4 [data-ch=tab],.tb4 .chT,.tb4 button@@Tin nhắn', t: 'Tin nhắn', d: 'Khách nhắn Facebook, Zalo. Số đỏ là khách đang chờ.' },
    { o: '.tb4 [data-a3=gtb]', t: 'Giao việc', d: 'Giao việc hoặc gửi thông báo cho nhân viên.' },
    { o: '.tb4 [data-tab=db]', t: 'Số liệu', d: 'Doanh số, thi đua, Event, so sánh tuần.' },
    { o: '.tb4 [data-tab=mn]', t: 'Menu', d: 'Tất cả công cụ còn lại, chia theo nhóm.' },
    { o: '#tbTop', t: 'Chuông thông báo', d: 'Tin khẩn, việc cần làm và báo cáo gửi về đây.' },
    { o: '#hdTop', t: 'Hướng dẫn', d: 'Bấm dấu ? để xem cách làm từng việc. Quản lý xem được cả bản của Nhân viên và PG.' }), { mo: 0 });
  T('qhn', 'Đọc trang Hôm nay', 'Việc sai, tiến độ, việc chờ duyệt', q2, ql, 'home', 'red', B(
    { o: '#tab-cv .b4x', t: 'Cần xử lý ngay', d: 'Khách chờ, việc sai và việc chờ duyệt gom ở đây, bấm dòng nào mở đúng chỗ xử lý. Ai báo nghỉ đột xuất thì nằm ở thẻ Để biết ngay dưới.' },
    { o: '#tab-cv .hx', t: 'Cả nhóm hôm nay', d: 'Đã xong bao nhiêu lượt việc. Bấm từng ô số để xem danh sách người. Số đỏ là đang có vấn đề.' },
    { o: '#tab-cv .hx-s@@Trễ việc', t: 'Trễ việc', d: 'Đếm số người đang trễ. Bấm vào để nhắc.' },
    { o: ['#tab-cv .dc.og^', '#tab-cv .dc.og'], t: 'Theo dõi hôm nay', d: 'Xanh là đạt, đỏ là chưa đạt. Bấm vào xem ai chưa làm.' }), { di: 'tab:cv', mt: 'trang Hôm nay' });
  T('qnhac', 'Nhắc người chưa làm', 'Nhắc cả nhóm hoặc từng người', q2, ql, 'bellR', 'orange', B(
    { o: '#tab-cv .hx-b[data-a3t=nh]', t: 'Bấm Nhắc chưa làm', d: 'Nút nằm trong thẻ tiến độ ở trang Hôm nay.', b: 1 },
    { o: '[data-a3=nhac]^', t: 'Bấm Nhắc', d: 'Số trên nút là số người chưa làm. Mỗi người chỉ nhận tin về việc của mình.' }), { di: 'nh', mt: 'Nhắc chưa làm', tk: 'tre share tiktok ve sinh' });
  T('qgv', 'Giao việc cho nhân viên', 'Có hạn chót, có thể yêu cầu ảnh', q2, ql, 'send', 'indigo', B(
    { o: '.tb4 [data-a3=gtb]', t: 'Bấm Giao việc', d: 'Bấm nút này để bắt đầu.', b: 1 },
    { o: '.sh.on [data-a3g=gv]', t: 'Chọn Giao việc', d: 'Dùng khi cần nhân viên báo đã làm xong.', b: 1 },
    { o: ['#gvT', 'label[for=gvT]'], t: 'Việc cần làm', d: 'Ghi ngắn, rõ 1 việc.', f: H => H.dien('#gvT', 'Dọn kệ tivi khu A') },
    { o: ['[data-to=all]', '[data-to=now]', '[data-to=nv]', '[data-to=pick]'], t: 'Giao cho ai', d: 'Tất cả, người đang trong ca, từng ca, hoặc chọn từng người. Việc của ngày khác thì đổi Ngày làm ở trên.' },
    { o: '#gvD', t: 'Hạn chót', d: 'Quá giờ này mà chưa xong thì app báo lại cho bạn.' },
    { o: '#gvNeed', t: 'Bắt buộc ảnh', d: 'Bật lên nếu cần xem kết quả bằng ảnh.' },
    { o: '#gvGo', t: 'Giao việc', d: 'Bấm là người nhận có thông báo ngay.' }), { di: 'gv', mt: 'Giao việc' });
  T('qtbx', 'Gửi thông báo', 'Gửi ngay, hẹn giờ hoặc tin khẩn', q2, ql, 'tb', 'amber', B(
    { o: '.tb4 [data-a3=gtb]', t: 'Bấm Giao việc', d: 'Bấm nút này để bắt đầu.', b: 1 },
    { o: '.sh.on [data-a3g=tbx]', t: 'Chọn Tạo thông báo', d: 'Dùng khi chỉ cần mọi người biết.', b: 1 },
    { o: ['#tbTitle', '#tbBody'], t: 'Tiêu đề và nội dung', d: 'Tin hay dùng thì bấm Lưu làm mẫu, lần sau chọn lại ở Mẫu tin.', cho: '#tbTitle', f: H => { H.dien('#tbTitle', 'Họp đầu ca 8:00'); H.dien('#tbBody', 'Mọi người có mặt đủ giúp nhé.'); } },
    { o: ['.sh.on [data-to=all]', '.sh.on [data-to=toi]', '.sh.on [data-to=pick]'], t: 'Gửi tới ai', d: 'Bấm Ngày mai hoặc Chọn ngày để gửi theo lịch làm ngày đó. Bên dưới có tên từng người sẽ nhận.' },
    { o: '#tbUrg', t: 'Tin khẩn', d: 'Hiện khung đỏ giữa màn hình, nhắc lại 15 phút 1 lần tới khi nhân viên hoàn tất.' },
    { o: '#tbXn', t: 'Cần xác nhận', d: 'Bật cho tin quan trọng. Nhân viên phải bấm Đã nắm, chưa bấm thì app nhắc lại.' },
    { o: '#tbAt', t: 'Hẹn giờ', d: 'Để trống là gửi ngay.' },
    { o: '#tbGo', t: 'Gửi', d: 'Gửi xong, vào Menu, Theo dõi tin để xem ai đã đọc, ai đã nắm.' }), { di: 'tbx', mt: 'Tạo thông báo', tk: 'tin khan hen gio' });
  T('qtb', 'Đọc thông báo', 'Khẩn, cần làm, báo cáo, tiền', q2, ql, 'bellR', 'red', B(
    { o: '#tbTop', t: 'Bấm chuông', d: 'Số đỏ chỉ đếm tin khẩn và việc cần làm.', b: 1 },
    { o: '#tab-tb .a3-seg', t: 'Năm mục', d: 'Khẩn, Cần làm, Báo cáo, Tiền và Chung. Số đỏ là việc phải xử lý, chấm cam là có tin mới. Xem Khẩn trước.' },
    { o: '#tab-tb [data-s=xl]', t: 'Cần làm', d: 'Khiếu nại, lịch, việc quá hạn, lỗi máy. Bấm tin là mở thẳng chỗ xử lý. Xong rồi thì tin tự ghi Đã xử lý.' },
    { o: '#tab-tb [data-s=bc]', t: 'Báo cáo', d: 'Báo cáo sáng 07:30, tối 22:05, cuối tuần và cuối tháng.' }), { di: 'tab:tb', mt: 'Thông báo' });
  T('qchat', 'Trả lời tin nhắn khách', 'Facebook, Zalo chung 1 chỗ', q2, ql, 'msg', 'blue', B(
    { o: '.tb4 button@@Tin nhắn', t: 'Mở Tin nhắn', d: 'Số đỏ là số khách đang chờ.', b: 1 },
    { o: ['.chZ [data-f=wait]', '.chZ [data-f=done]'], t: 'Chọn mục', d: 'Chờ: chỉ những khách cần người trả lời, gấp nhất nằm trên. Của tôi: khách giao cho bạn.', cho: '.chZI' },
    { o: '.chZI^', t: 'Mở cuộc trò chuyện', d: 'Nhãn ghi vì sao khách chờ và chờ bao lâu. Màu đỏ thì trả lời trước. Vuốt trái để Nhận hoặc Xong.', b: 1 },
    { o: '.chZC .chZO button', t: 'Nhận khách', d: 'Khách đặt hàng thì điện thoại báo liên tục tới khi có người bấm nút này.', cho: '.chZC.on .chZO button' },
    { o: '.chZC .chZF', t: 'Trả lời', d: 'Bấm tia sét để chọn câu mẫu, hoặc gõ rồi gửi. Bạn trả lời thì máy tự dừng.', cho: '.chZC.on .chZF' },
    { o: '.chZC .chZH button', t: 'Thêm', d: 'Báo giá cho khách, lưu số điện thoại, gắn nhãn, đánh dấu Xong.' }), { di: '#chat', mt: 'Tin nhắn', tk: 'facebook zalo khach bao gia' });
  T('qtim', 'Tìm nhanh và hồ sơ nhân viên', 'Mã đơn, SĐT, tên người, chức năng', q2, ql, 'tim', 'sky', B(
    { o: '#tab-mn .tm5-bar', t: 'Bấm ô tìm', d: 'Nằm trên cùng trang Menu.', b: 1, f: H => H.tab('mn') },
    { o: '.sh.on .tm5-q label', t: 'Gõ cần tìm gì', d: 'Tên nhân viên, tên khách, số điện thoại hoặc mã đơn. Không cần gõ dấu.', f: async H => { H.dien('.sh.on .tm5-q input', 'an'); await H.wait(600); }, b: H => window.TIM5.nv('An') },
    { o: '.sh.on [data-v=gv]', t: 'Hồ sơ nhân viên', d: 'Bấm tên nhân viên là ra: ca làm, số tháng này, việc hôm nay, tiền đang giữ. Giao việc hoặc ghi nhận ngay tại đây.', cho: '.sh.on [data-v=gv]' }), { mo: 0, tk: 'ho so' });

  const DS = H => H.tab('db');
  T('qdb', 'Up ảnh báo cáo, đọc doanh số', 'App đọc ảnh rồi tự ra số', q3, ql, 'chart', 'indigo', B(
    { o: '.tb4 [data-tab=db]', t: 'Mở Số liệu', d: 'Bấm nút này để bắt đầu.', b: 1 },
    { o: '#b4Kd', t: 'Doanh số siêu thị', d: 'Số to là % dự kiến cả tháng. Vạch trắng là mốc phải đạt hôm nay.', cho: '#b4Kd' },
    { o: ['[data-tab=st]', '[data-tab=target]'], kh: DB, t: 'Bốn mục', d: 'Lũy Kế ST: số cả tháng. Realtime: trong ngày. Chi Tiết NV: thi đua từng người. Target NV: đặt chỉ tiêu.', cho: '[data-tab=st]' },
    { o: 'button@@Tải ảnh', kh: DB, t: 'Tải ảnh', d: 'Chụp màn hình ĐMXwork rồi chọn hết ảnh 1 lần. App tự nhận ra từng loại và đọc số. Số nào chưa chắc thì hiện dòng vàng ở đây, bấm Chọn rồi chọn đúng số trên ảnh.' },
    { o: '[data-copyspec=rt]', kh: DB, t: 'Copy ảnh báo cáo', d: 'Đọc xong app dựng sẵn ảnh. Bấm nút này rồi dán vào nhóm. Bot LINE tự có hình này, để màn hình mở thêm vài giây là xong.' }), { di: 'tab:db', mt: 'Số liệu', tk: 'luy ke realtime cuoi ngay target thi dua anh dmxwork' });
  T('qev', 'Theo dõi Event', 'Đặt target, xem còn thiếu bao nhiêu', q3, ql, 'trophy', 'amber', B(
    { o: '#b4dbSeg [data-s=ev]', t: 'Mở Event', d: 'Vào Số liệu rồi bấm Event.', f: DS, cho: '#b4dbSeg [data-s=ev]', b: 1 },
    { o: '[data-ev=cfg]', t: 'Cài đặt Event', d: 'Nhập tên, ngày bắt đầu, kết thúc, target và cho nhân viên xem hay không.', cho: '[data-ev=cfg]', ms: 2500, f: H => H.wait(900) },
    { o: '[data-evgo],.ev2', t: 'Nhân viên và thi đua hôm nay', d: 'Mỗi người cần bán bao nhiêu hôm nay, còn thiếu bao nhiêu.' },
    { o: '[data-ev=copy][data-k=nv]', t: 'Copy ảnh', d: 'Bấm để copy bảng này gửi vào nhóm.' },
    { o: '[data-ev=day]^', t: 'Sửa số từng ngày', d: 'Số tự lấy từ ảnh Cuối ngày. Thiếu ngày nào thì chạm cột đó để nhập tay.' }), { di: '#ev', mt: 'Event' });
  T('qtu', 'So sánh tuần, chuyên cần', 'Ai tăng, ai giảm, ai hay trễ', q3, ql, 'chart', 'teal', B(
    { o: '#b4dbSeg [data-s=tu]', t: 'Mở Tuần', d: 'Vào Số liệu rồi bấm Tuần.', f: DS, cho: '#b4dbSeg [data-s=tu]', b: 1 },
    { o: '#b4dbSeg~*,#b4Tu', t: 'So với tuần trước', d: 'So theo trung bình mỗi ngày. Xanh là tăng, đỏ là giảm. Kéo xuống xem từng ngành và từng người.', ms: 2500 },
    { o: '#b4dbSeg [data-s=cc]', t: 'Chuyên cần', d: 'Tỷ lệ việc đúng hạn của từng người, mỗi lỗi trừ 5 điểm.', b: 1 }), { di: 'tab:db', mt: 'Số liệu' });

  T('qsnv', 'Sổ nhắc việc của nhân viên', 'Xem ai còn hứa gì với khách', g3, ql, 'clock', 'violet', B(
    mq('q_snv', 'Sổ nhắc việc'),
    { o: '#snQ', t: 'Tìm', d: 'Gõ mã đơn, số điện thoại hoặc tên khách khi khách gọi hỏi.', cho: '#snQ' },
    { o: '[data-sn=loc][data-nv]^', t: 'Xem theo nhân viên', d: 'Bấm vào để xem từng việc. Nhân viên tự ghi, app tự nhắc họ.' }), { di: 'q_snv', mt: 'Sổ nhắc việc' });
  T('qbh', 'Xem bán hàng của PG', 'Doanh thu, xếp hạng, ngày chưa nhập', g3, ql, 'cart', 'orange', B(
    mq('bh', 'Bán hàng PG'),
    { o: ['[data-k=ngay]', '[data-k="7ngay"]'], kh: PG, t: 'Chọn thời gian', d: 'Hôm nay, 7 ngày, tháng này. Bấm Khác để xem tháng trước hoặc tự chọn ngày.', cho: '[data-k=ngay]' },
    { o: 'h2@@Xếp hạng PG', kh: PG, t: 'Xếp hạng PG', d: 'Xếp theo doanh thu hoặc theo % chỉ tiêu. Nút copy bên phải để lấy ảnh gửi nhóm.' },
    { o: 'h2@@% PG - NV', kh: PG, t: '% PG - NV', d: 'Hàng là nhân viên, cột là PG, ô càng đậm là bán cùng nhau càng nhiều. Đổi sang Tiền, Đơn, Mỗi ngày ở trên. Bấm ô hoặc tên để xem chi tiết.' },
    { o: 'h2@@Từng PG', kh: PG, t: 'Từng PG', d: 'Thanh màu là tiến độ so với chỉ tiêu. Bấm tên PG để xem từng đơn.' },
    { o: 'h2@@Lịch theo dõi', kh: PG, t: 'Lịch theo dõi', d: 'Ô nhấp nháy đỏ là PG có ca hôm nay mà chưa nhập đơn.' },
    { o: '#gear', kh: PG, t: 'Quản lý', d: 'Nhập target cả nhóm để app tự chia cho từng PG, sửa nhóm hàng, sửa hoặc xoá đơn nhập sai.' }), { di: 'bh', mt: 'Bán hàng PG' });
  T('qtt', 'Theo dõi truyền thông', 'Ai đã share, ai chưa gửi TikTok', g3, ql, 'share', 'blue', B(
    mq('tt', 'Truyền thông'),
    { o: '[data-a3=nhac1]^', t: 'Nhắc từng người', d: 'Danh sách chia theo Share sáng, Share chiều, TikTok.', cho: '[data-a3=nhac1]' },
    { o: '[data-a3=nhac]^', t: 'Nhắc cả nhóm', d: 'Bấm 1 lần, app nhắc hết người chưa làm.' }), { di: 'tt', mt: 'Truyền thông' });
  T('qbai', 'Thêm bài cho nhân viên share', 'Dán link bài Fanpage', g3, ql, 'fb', 'indigo', B(
    mq('bshare', 'Bài share Fanpage'),
    { o: '[data-st=sang]', cho: '[data-st=sang]', t: 'Tiêu đề bài', d: 'Ghi ngắn để nhân viên biết share bài nào.', f: H => H.dien('[data-st=sang]', 'Noel giá sốc, giảm đến 50%') },
    { o: '[data-su=sang]', t: 'Link bài', d: 'Mở bài trên Fanpage, sao chép liên kết rồi dán vào đây.', f: H => H.dien('[data-su=sang]', 'https://facebook.com/vidu') },
    { o: '[data-sa=sang]', t: 'Thêm bài', d: 'Thêm trước 10:00 (ca chiều trước 14:30). Sau giờ đó chỉ thêm được Bài gấp, app báo khẩn cho mọi người.' }), { di: 'bshare', mt: 'Bài share Fanpage' });
  const trM = mq('tr', 'Tờ rơi');
  T('qtr', 'Xem tiến độ tờ rơi, roadshow', 'Ai phát tới đâu, ai đi ít', g3, ql, 'map', 'green', B(
    trM,
    { o: '#khoTo .n', kh: TR, t: 'Điền số tờ đang có', d: 'Điền tờ của ngày 1–15 và 16 đến cuối tháng, có Event thì thêm riêng. App tự trừ phần đã giao để biết còn bao nhiêu.', cho: '#khoTo' },
    { o: '#dangChay .r^', kh: TR, t: 'Đang chạy', d: 'Mỗi đợt phát, roadshow, chợ có 1 thanh tiến độ. Bấm vào để xem ảnh, đổi người, đổi ngày.' },
    { o: '#tongThang .n', kh: TR, t: 'Theo từng bạn', d: 'Bấm để xem mỗi bạn phát bao nhiêu tờ, đi mấy roadshow, mấy lần phát chợ.', b: 1 },
    { o: '#than table', kh: TR, t: 'Chia cho công bằng', d: 'Bạn ít lượt nhất nằm trên cùng. Lần giao tới app tự ưu tiên các bạn này.', cho: '#than table' }), { di: 'tr', mt: 'Tờ rơi', tk: 'cong bang so luong to khach hang' });
  T('qtrd', 'Tạo đợt phát tờ rơi', 'Chọn đường, app chia người', g3, ql, 'map', 'teal', B(
    trM,
    { o: '#taoDot', kh: TR, t: 'Tạo đợt phát tờ', d: 'Bấm để bắt đầu.', cho: '#taoDot', b: 1 },
    { o: '#kkK', kh: TR, t: 'Chọn khu', d: 'Bấm khu nào thì bản đồ mở đúng khu đó. Chọn đường ở nhiều khu trong 1 đợt được.', cho: '#kkK button' },
    { o: '.mp', kh: TR, t: 'Chọn đường trên bản đồ', d: 'Chạm số của đường để chọn. Nhà màu đỏ là chỗ đông, đường màu xanh lá là vừa phát trong 20 ngày.' },
    { o: '#chonGiup', kh: TR, t: 'Chọn giúp', d: 'Nhập số tờ cần phát, app chọn đường lâu chưa phát và đông nhà trước. Tab Chợ, Trường nằm ngay trên.' },
    { o: '#dsT [data-a=tuyen]^', kh: TR, t: 'Hoặc chọn trong danh sách', d: 'Mỗi đường ghi sẵn số tờ, số kiệt, lần phát trước.', b: 1, lai: 1 },
    { o: '#day [data-a=tiep]', kh: TR, t: 'Chia người', d: 'App chia nhiều hơn cho bạn có nhiều buổi ngoài ca, bạn tháng này phát ít thì bù thêm. Sửa số tờ từng bạn được, rồi bấm Giao việc.', b: 1 },
    { o: '#taoNg .st^', kh: TR, t: 'Sửa số tờ của 1 bạn', d: 'Bấm trừ hoặc cộng, app tự bù cho các bạn còn lại. Xong bấm Giao việc ở dưới, app báo từng bạn.', cho: '#taoNg' }), { di: 'tr', mt: 'Tờ rơi', tk: 'chia tuyen duong cho truong hoc' });
  T('qtrs', 'Tạo roadshow', 'Khoanh vùng chạy, kèm phát chợ', g3, ql, 'map', 'orange', B(
    trM,
    { o: '#taoRs', kh: TR, t: 'Tạo roadshow', d: 'Bấm để bắt đầu.', cho: '#taoRs', b: 1 },
    { o: '#rsK', kh: TR, t: 'Chọn khu', d: 'Dưới tên khu là lần chạy gần nhất.', cho: '#rsK button' },
    { o: 'input[type=range]', kh: TR, t: 'Kéo bán kính vùng chạy', d: 'Chạm bản đồ để dời tâm vùng. App đếm số mái nhà trong vùng, chỗ vừa chạy 14 ngày qua bị tô mờ.' },
    { o: '#rsD [data-a=kem]^', kh: TR, t: 'Kèm phát chợ', d: 'Bật nếu buổi này phát luôn ở chợ gần đó. App tính 1 roadshow và 1 lần phát chợ.', cho: '#rsD [data-a=kem]', b: 1, lai: 1 },
    { o: '#day [data-a=tiep]', kh: TR, t: 'Chọn ngày và người', d: 'Bấm để qua bước sau.', b: 1 },
    { o: '#rsNgay', kh: TR, t: 'Ngày và giờ', d: 'Đổi ngày giờ thì app xem lại ai đang ngoài ca.', cho: '#rsNgay' },
    { o: '#rsTo', kh: TR, t: 'Số tờ phát chợ', d: 'App chia đều cho các bạn được chọn, sửa từng bạn được.' },
    { o: '#nh_ngoai', kh: TR, t: 'Ai đi', d: 'App chọn sẵn bạn ngoài ca và đi ít nhất. Bạn OFF nằm cuối, vẫn chọn được. Xong bấm Giao.', cho: '#nh_ngoai' }), { di: 'tr', mt: 'Tờ rơi', tk: 'vung chay ban kinh cho' });
  T('qrsd', 'Xếp roadshow độc lập', 'App chia đều lượt theo lịch ca', g3, ql, 'mega', 'orange', B(
    mq('rsd', 'Roadshow'),
    { o: '#dlTom', kh: TR, t: 'Đợt đang chạy', d: 'Số ngày đã xong, số bạn mỗi ngày và giờ chạy. App ưu tiên buổi chiều, chiều thiếu người thì chuyển sang sáng.', cho: '#dlTom' },
    { o: '#dlNgay .r^', kh: TR, t: 'Từng ngày', d: 'Ai chạy, khu nào, gửi ảnh tới đâu. Bấm vào để đổi giờ, đổi người, xoá ngày đó.', cho: '#dlNgay .r' },
    { o: '#dlTab [data-v=ban]', kh: TR, t: 'Theo bạn', d: 'Xem mỗi bạn chạy mấy lượt, ngày nào.', b: 1 },
    { o: '#dlBan', kh: TR, t: 'Chia đều', d: 'App chọn bạn ít lượt trước, không chọn bạn OFF hoặc làm siêu thị khác. Ai đổi ca, báo nghỉ hoặc lệch từ 2 lượt thì app tự đổi và báo các bạn.', cho: '#dlBan' },
    { o: '#dlXep', kh: TR, t: 'Xếp lại', d: 'App lấy lịch ca mới nhất, chia đều lại từ ngày mai. Bạn anh tự chọn thì giữ nguyên.', cho: '#dlXep' }), { di: 'rsd', mt: 'Roadshow độc lập', tk: 'roadshow doc lap dot chia luot strava' });
  T('qgh', 'Gán đơn giao', 'Đơn tới giờ mà chưa có người giao', q5, ql, 'send', 'orange', B(
    mq('q_gh', 'Giao hàng'),
    { o: '[data-cq=o]^', t: 'Chọn đơn', d: 'Chạm từng đơn, hoặc bấm Chọn hết.', cho: '[data-cq=o]', b: 1 },
    { o: '.sh.on .cq-n:not([disabled])^', t: 'Xem đơn đang có', d: 'Số đơn chưa giao của từng bạn. Bấm vào để xem giờ, mã đơn, địa chỉ.', b: 1 },
    { o: '.sh.on .cq-p[data-cq=nv]^', t: 'Chọn người giao', d: 'Bạn nào đang có đơn cùng phường với đơn vừa chọn thì nằm trên cùng.', b: 1 },
    { o: '[data-cq=gan]', t: 'Gán đơn', d: 'Máy tính ở siêu thị sẽ gán giúp, xong thì báo người giao. Máy tính phải đang mở.' }), { di: 'q_gh', mt: 'Giao hàng', tk: 'don chua gan cvql' });
  T('qcn', 'Theo dõi công nợ', 'Đơn đã xuất mà chưa thu đủ tiền', q5, ql, 'bill', 'red', B(
    mq('q_cn', 'Công nợ'),
    { o: '[data-cn=don]^', t: 'Đơn quá 24 giờ', d: 'Nằm trên cùng, có tên người phụ trách và trễ bao lâu.', cho: '[data-cn=don]', b: 1 },
    { o: ['[data-a=gan]', '[data-a=bo]'], t: 'Đổi người hoặc thôi theo dõi', d: 'Giao sai người thì đổi lại. Thôi theo dõi phải ghi lý do.', cho: '[data-a=gan]', b: H => H.dongBang(1) },
    { o: '[data-cn=copy]', t: 'Copy danh sách', d: 'Lấy danh sách dạng chữ để dán vào nhóm.' }), { di: 'q_cn', mt: 'Công nợ' });
  T('qqt', 'Quy trình: duyệt bản mới, trả lời NV', 'Bản mới trên link công ty chờ gửi cho NV', q5, ql, 'sach', 'blue', B(
    mq('q_qt', 'Quy trình'),
    { o: '.qt5-d^', t: 'Chờ duyệt', d: 'App tự đọc link công ty mỗi thứ 2. Có bản mới hoặc bản vừa sửa thì nằm ở đây, NV chưa thấy.', cho: '.qt5-d' },
    { o: '.qt5-d [data-x=gui]^', t: 'Gửi cho NV', d: 'Có tóm tắt rồi mới gửi được. NV nhận thông báo và phải bấm Đã nắm. Nếu chỉ dành cho quản lý thì bấm Xem trước, chọn Chỉ để quản lý xem.' },
    { o: '.qt5-v [data-tl]^', t: 'NV hỏi', d: 'Trả lời 1 lần, từ đó ai tìm câu này cũng thấy.' },
    { o: '.qt5-v [data-m=mau2]', t: 'Ai chưa nắm', d: 'Dòng này cho biết bao nhiêu bạn đã nắm, bấm vào để xem tên bạn chưa nắm.' }), { di: 'q_qt', mt: 'Quy trình', tk: 'chinh sach da nam duyet link cong ty' });
  T('qjc', 'Theo dõi Jobcard', 'Máy cần trả khách, hàng tới hạn thanh lý', q5, ql, 'jc', 'orange', B(
    mq('q_jc', 'Jobcard'),
    { o: '.sh.on .qs-k', t: 'Số máy cần xử lý', d: 'App tự đọc 2 sheet 15 phút 1 lần, chỉ lấy máy của siêu thị mình. Số này cũng hiện trong Cuối ca Kho.', cho: '.jc5-3' },
    { o: '.sh.on [data-jc=ct]^', t: 'Mở 1 máy', d: 'Xem ai đã làm, ảnh và lịch sử.', b: 1 },
    { o: '[data-a=gan]', t: 'Giao cho 1 bạn', d: 'Không giao thì ai làm cũng được. Bạn được giao nhận thông báo ngay.', cho: '[data-a=gan]', b: H => H.dongBang(1) },
    { o: '[data-jc=link]', t: 'Đổi link sheet', d: 'Sheet thanh lý mỗi tháng 1 file. Sang tháng thì dán link mới vào đây.' }), { di: 'q_jc', mt: 'Jobcard', tk: 'bao hanh thanh ly sheet' });
  T('qnm', 'Nhà mới: chia việc, xem tiến độ', 'Duyệt nhà NV báo, app ghi lên file Vùng', q5, ql, 'home', 'teal', B(
    mq('q_nm', 'Nhà mới'),
    { o: '.sh.on .qs-k', t: 'Tiến độ cả siêu thị', d: 'Số nhà trên chỉ tiêu, số đã chốt, tỷ lệ chốt và doanh thu.', cho: '.nm5-4' },
    { o: '.sh.on [data-nm=ct]^', t: 'Duyệt từng nhà', d: 'Bấm vào để xem hình, vị trí, SĐT. Duyệt xong app mới ghi lên file của Vùng. Sai thì Trả lại kèm lý do.' },
    { o: '.nm5-t', t: 'Từng bạn', d: 'Số đỏ là chưa đủ phần tính tới hôm nay. Bấm vào tên để xem các nhà của bạn đó.' },
    { o: '.sh.on [data-nm=seg][data-k=lai]', t: 'Cần quay lại', d: 'Nhà các bạn chụp lúc chạy roadshow mà chưa phát thư ngỏ, số nhà thấy theo từng buổi. Để từ 2 ngày thì hiện đỏ.' },
    { o: '[data-nm=chia]', t: 'Chia việc', d: 'Để trống thì app tính 1 nhà mỗi ngày đi làm.', b: 1 },
    { o: '.sh.on [data-ct]^', t: 'Chỉ tiêu và khu', d: 'Sửa số nhà và khu của từng bạn, rồi bấm Lưu và báo cho các bạn. PG ở cuối danh sách, chỉ có phần vào ngày chạy roadshow.', cho: '[data-ct]' }), { di: 'q_nm', mt: 'Nhà mới', tk: 'combo nha dang xay vung chi tieu doanh thu dm phuc tra' });
  T('qquy', 'Tiền nhân viên đang giữ', 'Ai chưa nộp quỹ sau ca', q5, ql, 'cash', 'amber', B(
    mq('q_quy', 'Tiền NV giữ'),
    { o: '.sh.on .a3c,.sh.on .qz,.sh.on .mr@@Nguyễn', t: 'Từng người đang giữ', d: 'Xanh là đang trong ca, đỏ là ngoài ca, kèm giờ hết ca hoặc vào ca. Chưa xem nghĩa là người đó chưa mở tin nhắc nộp tiền.', ms: 2500 },
    { o: '[data-q=copy]', t: 'Copy hình gửi LINE', d: 'Bấm rồi qua nhóm LINE dán hình vào.' },
    { o: '[data-q=run]', t: 'Kiểm quỹ lại', d: 'Máy tính ở siêu thị kiểm lại rồi gửi số mới. App tự kiểm lúc 14:45, 15:30, 21:00, 21:45.' }), { di: 'q_quy', mt: 'Tiền NV giữ', tk: 'kiem quy' });
  T('qqst', 'Quỹ siêu thị', 'Duyệt chi, chia thưởng, chốt tháng', q5, ql, 'box', 'green', B(
    mq('q_qst', 'Quỹ ST'),
    { o: '[data-qs=gd]^', t: 'Khoản cần làm', d: 'Ai chưa nộp quỹ, khoản nào chờ duyệt đều nằm ở đây. Chi từ 500.000đ phải có Quản lý duyệt.', cho: '[data-qs=gd]' },
    { o: '[data-qs=thuong]', t: 'Nhân viên nhận thưởng', d: 'Dùng khi công ty chuyển thưởng vào tài khoản nhân viên để nộp lại quỹ.', b: 1 },
    { o: ['[data-them]^', '[data-them]'], t: 'Chọn người nhận', d: 'App gợi ý người ít được nhận nhất trong 12 tháng để chia đều.', cho: '[data-them]', b: H => H.dongBang(1) },
    { o: '[data-qs=seg][data-s=bc]', t: 'Báo cáo', d: 'Thu chi từng tháng và nút chốt tháng.' }), { di: 'q_qst', mt: 'Quỹ ST', tk: 'thu quy thu chi' });

  T('qcca', 'Xem báo cáo Cuối ca', 'Kho, Thu ngân, Leader đã gửi chưa', g4, ql, 'lock', 'ink', B(
    mq('q_cca', 'Cuối ca'),
    { o: ['[data-cc=bp][data-bp=ld]', '[data-cc=bp][data-bp=tn]'], t: 'Bốn bảng', d: 'Leader ngày, Hình ảnh, Kho, Thu ngân. Bấm từng bảng để xem việc nào chưa xong.', cho: '[data-cc=bp]' },
    { o: ['[data-cc=ng]^', '[data-cc=ng]'], t: 'Xem ngày khác', d: 'Bấm mũi tên. Ảnh app nghi ngờ sẽ hiện để bạn bấm Đúng hoặc Không đạt.' },
    { o: '[data-cc=cf]', t: 'Cài đặt', d: 'Sửa danh sách việc, giờ hạn, chọn ai thuộc tổ Kho, tổ Thu ngân.' }), { di: 'q_cca', mt: 'Cuối ca' });
  T('qkk', 'Tạo kỳ kiểm kê', 'Chia nhóm, theo dõi, kiểm lại', g4, ql, 'clip', 'teal', B(
    mq('q_kk', 'Kiểm kê'),
    { o: '[data-kk=seg][data-s=tao]', t: 'Tạo kỳ', d: 'Bấm mục này để mở kỳ mới.', cho: '[data-kk=seg]', b: 1 },
    { o: ['#kkN', '[data-f=hg]'], t: 'Ngày kiểm và hạn chót', d: 'Quá hạn mà chưa xong thì app báo nhân viên và Quản lý.', cho: '#kkN' },
    { o: '[data-kk=tao]', t: 'Tạo kỳ', d: 'Bỏ bớt nhóm không cần kiểm ở trên, rồi bấm nút này.' },
    { o: '[data-kk=seg][data-s=run]', t: 'Đang chạy', d: 'Vào đây chia nhóm và theo dõi.', b: 1 },
    { o: ['[data-kk=auto]', '[data-kk=nhac]'], t: 'Chia và nhắc', d: 'Tự chia đều cho mọi người, hoặc chia tay từng nhóm. 3 phút sau app báo từng người.', cho: '[data-kk=auto]' }), { di: 'q_kk', mt: 'Kiểm kê' });
  T('qvpp', 'Chốt đơn văn phòng phẩm', 'Ra file gửi nhà cung cấp', g4, ql, 'box', 'indigo', B(
    mq('q_vpp', 'Đặt VPP'),
    { o: '[data-vp=seg][data-s=don]^', t: 'Trong đơn', d: 'Món cả siêu thị đã đặt.', cho: '[data-vp=seg]', b: 1 },
    { o: '.sh.on .a3-btn@@hốt', t: 'Chốt đơn', d: 'App tạo file Excel để gửi nhà cung cấp. Nhận hàng xong bấm Đã nhận hàng.', ms: 2500 },
    { o: '[data-vp=dm]', t: 'Danh mục, định mức', d: 'Sửa món, giá và số lượng tối đa mỗi tháng.' }), { di: 'q_vpp', mt: 'Đặt VPP' });
  T('qvs', 'Theo dõi vệ sinh, sửa sơ đồ', 'Ai chưa nộp, đổi người từng khu', g4, ql, 'vs', 'teal', B(
    mq('vs', 'Vệ sinh'),
    { o: '[data-a3=nhac1]^', t: 'Nhắc người chưa làm', d: 'Bấm Nhắc từng người, hoặc nhắc cả nhóm ở cuối danh sách.', cho: '[data-a3=nhac1]', b: H => H.dongBang(0) },
    ...mcf('vsed', 'Sơ đồ vệ sinh', 'Muốn đổi khu, đổi người phụ trách thì vào đây.'),
    { o: ['[data-a=new]', '[data-a=size]'], t: 'Thêm khu', d: 'Bấm Thêm khu, chạm ô đầu và ô cuối trên sơ đồ, rồi chọn người. Khu xanh là đã có người, khu đỏ là chưa.', cho: '[data-a=new]' },
    { o: '[data-a=save]', t: 'Lưu', d: 'Chọn người thì app tự lưu. Sửa tiêu chí, cỡ lưới thì bấm Lưu.' }), { di: 'vs', mt: 'Vệ sinh' });
  T('qdk', 'Đặt việc định kỳ', 'Lau kính, kiểm kệ theo lịch', g4, ql, 'check', 'violet', B(
    mq('dkq', 'Việc định kỳ'),
    { o: '[data-k=new]', t: 'Thêm việc', d: 'Bấm chữ Thêm việc bên phải mục Mẫu việc.', cho: '[data-k=new]', b: 1 },
    { o: '#dkN', t: 'Tên việc', d: 'Ghi ngắn, rõ việc phải làm.', cho: '#dkN', f: H => H.dien('#dkN', 'Lau quạt trần') },
    { o: '.sh.on .a3-chips@@Hằng tuần', t: 'Bao lâu 1 lần', d: 'Mỗi ngày, hằng tuần, hằng tháng hoặc 1 lần.' },
    { o: '.sh.on .a3-chips@@Xoay vòng', t: 'Ai làm', d: 'Cả nhóm cùng làm, xoay vòng mỗi lần 1 người, hoặc cả nhóm nhận mà 1 bạn báo cáo là đủ.' },
    { o: '.sh.on .a3-chips@@Chọn người', t: 'Nhóm nhận việc', d: 'Tất cả, nhân viên nam, nhân viên nữ, hoặc bấm Chọn người để chọn đúng từng bạn.' },
    { o: '#dkSave', t: 'Lưu', d: 'Tới ngày app tự giao, nhắc trước hạn và báo bạn ai chưa làm.' }), { di: 'dkq', mt: 'Việc định kỳ' });

  T('qlich', 'Lịch làm việc', 'Xem cả siêu thị, xếp PG', q7, ql, 'ca', 'violet', B(
    mq('ca', 'Lịch làm việc'),
    { o: '.sh.on [data-a3g=team]', t: 'Cả ST', d: 'Xem lịch cả tuần của nhân viên All In One và PG.', b: 1 },
    { o: '.ca-t^', t: 'Đọc bảng', d: 'S sáng, T tối, Đ đúp, G gãy, gạch ngang là nghỉ. Cột đóng khung là hôm nay. Bảng PG nằm ngay dưới.', ms: 3000, b: H => H.dongBang(1) },
    { o: '.sh.on [data-a3g=dk]', t: 'Xếp, đăng ký lịch', d: 'Xem ai xin OFF và lịch PG tuần tới.', b: 1 },
    { o: ['[data-li=tab][data-t=nv]', '[data-li=tab][data-t=pg]'], t: 'Nhân viên hoặc PG', d: 'Mục NV: duyệt đơn OFF của bạn có doanh thu dự kiến dưới 100%. Mục PG: PG nào chưa chọn ca thì bạn xếp thay.', cho: '[data-li=tab]' }), { di: 'ca', mt: 'Lịch làm việc', tk: 'xep lich off pg' });
  T('qdn', 'Đã triển khai', 'Thông báo LINE nào đã đăng, ai chưa nắm', q7, ql, 'mega', 'green', B(
    mq('q_dn', 'Đã triển khai'),
    { o: '.dn5-i^', t: 'Từng thông báo', d: 'Xanh là nắm đúng hạn, vàng là nắm trễ. Số bên phải là bao nhiêu bạn đã nắm.', cho: '.dn5-i', b: 1 },
    { o: '[data-dn=nhac]', t: 'Nhắc bạn chưa nắm', d: 'App gửi thông báo riêng cho các bạn chưa bấm. Danh sách từng bạn nằm ngay dưới.', cho: '[data-dn=nhac]' },
    { o: '[data-dn=copy]', t: 'Copy hình', d: 'Copy xong mở nhóm LINE rồi Dán.', b: H => H.dongBang(1) },
    { o: '[data-dn=tab][data-k=nv]', t: 'Theo nhân viên', d: 'Trong tháng mỗi bạn nắm đúng hạn bao nhiêu, trễ mấy lần, bỏ mấy lần.', cho: '[data-dn=tab]', b: 1 },
    { o: '[data-dn=nv]^', t: 'Xem 1 bạn', d: 'Bấm tên để xem bạn đó chưa nắm thông báo nào.', cho: '[data-dn=nv]' }), { di: 'q_dn', mt: 'Đã triển khai', tk: 'da nam thong bao line trien khai ai chua nam nhac' });
  T('qcvv', 'Việc Vùng giao', 'Điền sheet, gửi ảnh cho Vùng ngay trong app', g4, ql, 'send', 'blue', B(
    mq('q_vtb', 'VTB - CV QL'),
    { o: '[data-cv=viec]^', t: 'Việc cần làm', d: 'App tự đọc các bảng của Vùng, chỉ lấy phần của siêu thị mình. Việc gần hạn nằm trên. Bấm vào để làm.', cho: '[data-cv=viec]', b: 1 },
    { o: '.cv-o^', t: 'Điền ngay ở đây', d: 'Chọn hoặc nhập ô còn trống. Mã người chịu trách nhiệm app tự điền.', cho: '.cv-o' },
    { o: '[data-cv=luu]', t: 'Lưu lên sheet', d: 'App ghi thẳng vào đúng dòng của siêu thị mình trên bảng của Vùng.' }), { di: 'q_vtb', mt: 'VTB - CV QL', tk: 'cv vung viec vung giao sheet tet truyen thong cuoi thang hanh chinh event tuyen dung phuon' });
  T('qvtb', 'Nhờ DM hỗ trợ', 'Chuyển kho, giờ công, duyệt chứng từ', g4, ql, 'send', 'blue', B(
    mq('q_vtb', 'VTB - CV QL'),
    { o: '[data-vt=tab][data-i="0"]', t: 'Nhờ DM', d: 'Mục thứ hai, ngay sau CV Vùng.', cho: '[data-vt=tab]', b: 1 },
    { o: '#vtKq', t: 'Yêu cầu đã gửi', d: 'App tự đọc bảng của vùng. DM trả lời thì app báo, quá 1 ngày chưa ai trả lời thì hiện đỏ.', cho: '#vtKq' },
    { o: '[data-vt=kq]^', t: 'Nhắc DM', d: 'Bấm vào yêu cầu đang chờ để copy câu nhắc hoặc gửi lại.' },
    { o: '.vt-dg^', t: 'Đóng yêu cầu', d: 'Việc đã xong ngoài app thì bấm Đã xử lý, không cần nữa thì Huỷ yêu cầu. Bấm nhầm thì mở lại trong mục Đã xong.' },
    { o: '[data-vt=viec]^', t: 'Gửi yêu cầu mới', d: 'Chọn việc cần nhờ, app mở ô nhập.', b: 1 },
    { o: '#vt_x', t: 'Nhập phần còn trống', d: 'User, họ tên, mã siêu thị app đã điền sẵn.', cho: '#vt_x', f: H => H.dien('#vt_x', '852') },
    { o: '[data-vt=form]', t: 'Mở form đã điền sẵn', d: 'Google Form mở ra đủ thông tin. Bạn bấm Tiếp rồi Gửi, app không tự gửi.' }), { di: 'q_vtb', mt: 'VTB - CV QL', tk: 'vtb vung form chuyen kho gio cong led apple' });
  T('qvtm', 'Mẫu báo cáo nội bộ', 'Nghỉ phép, thôi việc, chi phí 0.1', g4, ql, 'bill', 'violet', B(
    mq('q_vtb', 'VTB - CV QL'),
    { o: '[data-vt=tab][data-i="1"]', t: 'Mẫu BCNB', d: 'Các mẫu gửi vùng, chia theo nhóm.', cho: '[data-vt=tab]', b: 1 },
    { o: '[data-vt=mau]^', t: 'Chọn mẫu', d: 'Chạm mẫu cần gửi.', cho: '[data-vt=mau]', b: 1 },
    { o: ['label[for=vt_ngay]', '#vt_ngay'], t: 'Nhập thông tin', d: 'Ô nào thiếu thì trong phần Xem trước tô đỏ.', cho: '#vt_ngay', f: H => H.dien('#vt_ngay', '2026-12-29') },
    { o: '.vt-3', t: 'Copy từng phần', d: 'Copy Người nhận, Tiêu đề, Nội dung rồi dán sang BCNB.' },
    { o: '[data-vt=sua]', t: 'Sửa mẫu', d: 'Muốn đổi câu chữ, người nhận thì bấm đây. Vùng đổi link thì bấm Cập nhật ở cuối màn trước.' }), { di: 'q_vtb', mt: 'VTB - CV QL', tk: 'vtb bcnb nghi phep thoi viec thuyen chuyen hop dong off copy' });
  T('qvtd', 'Đầu mối liên hệ', 'Việc này hỏi DM nào', g4, ql, 'user', 'teal', B(
    mq('q_vtb', 'VTB - CV QL'),
    { o: '[data-vt=tab][data-i="2"]', t: 'Đầu mối', d: 'Danh sách DM và việc từng người phụ trách.', cho: '[data-vt=tab]', b: 1 },
    { o: '.vt-dh.me', t: 'DM của siêu thị mình', d: 'Phép, xác nhận công, tuyển dụng thì hỏi người phụ trách tỉnh.', cho: '.vt-dh.me' },
    { o: '[data-vt=so]^', t: 'Số điện thoại', d: 'Nhập số 1 lần là có nút Gọi và Zalo.' },
    { o: '#vtQ', t: 'Tìm theo việc', d: 'Gõ việc cần hỏi, ví dụ công nợ, app chỉ ra người liên hệ.', f: H => H.dien('#vtQ', 'công nợ') }), { di: 'q_vtb', mt: 'VTB - CV QL', tk: 'vtb dau moi lien he dm so dien thoai zalo bang thi dua' });
  T('qxc', 'Xếp ca tự động', 'App chia ca tuần sau, bạn sửa và duyệt', q7, ql, 'ca', 'indigo', B(
    mq('ca', 'Lịch làm việc'),
    { o: '.sh.on [data-a3g=q_xc]', t: 'Xếp ca tự động', d: 'Nằm trong Lịch làm việc.', cho: '.sh.on [data-a3g=q_xc]', b: 1 },
    { o: '.xc-t', t: 'Đọc bảng', d: '123 là buổi sáng, 456 là buổi tối, 1-6 là cả ngày. Chỗ nào thiếu người app ghi rõ ở trên bảng.', cho: '.xc-t', ms: 2500 },
    { o: '[data-xc=o]^', t: 'Đổi ca', d: 'Chạm vào ô của bạn cần đổi.', b: 1 },
    { o: '.xc-k', t: 'Chọn ca khác', d: 'Hoặc chọn 1 bạn bên dưới để 2 bạn đổi ca cho nhau, số người mỗi ca giữ nguyên.', cho: '.xc-k', b: H => H.dongBang(2) },
    { o: '[data-xc=xep]', t: 'Xếp lại', d: 'Muốn app chia lại từ đầu thì bấm nút này. Bình thường 08:00 thứ 6 app khoá đăng ký OFF rồi tự chia.' },
    { o: '[data-xc=ok]', t: 'Duyệt', d: 'Duyệt xong có nút Cập nhật lên MWG. Máy tính đang mở trang phân ca tự xếp ca, Kho, Thu ngân, lưu rồi gửi lịch về app.' },
    { o: '[data-xc=cf]', t: 'Cài đặt', d: 'Số bạn mỗi ca, ai là nhân viên cứng, mốc doanh thu được OFF.' }), { di: 'q_xc', mt: 'Lịch làm việc', tk: 'chia ca xep lich 123 456 cung' });
  T('qph', 'Duyệt ngày phép', 'Máy tự nhập lên trang đăng ký phép hộ', q7, ql, 'ca', 'teal', B(
    mq('ca', 'Lịch làm việc'),
    { o: '.sh.on [data-a3g=q_ph]', t: 'Đăng ký phép', d: 'Nằm trong Lịch làm việc. Nhân viên đăng ký từ ngày 28, khoá 08:00 ngày 30.', cho: '.sh.on [data-a3g=q_ph]', b: 1 },
    { o: '[data-pe=duyet]^', t: 'Duyệt từng bạn', d: 'Chữ đỏ là ngày đó bạn ấy đang có ca. Từ chối thì ghi lý do.', cho: '[data-pe=duyet]' },
    { o: '[data-pe=het]', t: 'Hoặc duyệt hết', d: 'Duyệt xong máy tính có tiện ích 58250 tự nhập lên MWG rồi báo lại.' },
    { o: '[data-pe=quet]', t: 'Quét số phép', d: 'Sáng ngày 28 máy tự quét. Cần số mới thì bấm nút này.' },
    { o: '[data-pe=ng][data-u="90201"]', t: 'Đăng ký cho Tiếp Đón, cho mình', d: 'Tiếp Đón, trưởng ca, quản lý: bấm tên, chọn ngày rồi Đăng ký, không cần duyệt lại.', b: 1 },
    { o: '#pe5Cal', t: 'Chọn ngày', d: 'Chạm ngày phép, nút Đăng ký nằm ngay dưới.', cho: '#pe5Cal' }), { di: 'ca', mt: 'Lịch làm việc', tk: 'nghi phep duyet phep ho tiep don' });
  T('qkh', 'Kế hoạch tháng', 'Từ ngày 25 lập kế hoạch tháng sau, 3 phần', q7, ql, 'ca', 'blue', B(
    mq('q_kh', 'Kế hoạch'),
    { o: '.sh.on [data-kh=phan][data-v=ch]', t: '3 phần phải lập', d: 'Cơ hội, Tài nguyên, Phần cứng. Ngày 25 app soạn sẵn bản nháp tháng sau và nhắc mỗi sáng tới khi xong. Bấm Cơ hội.', cho: '[data-kh=phan]', b: 1 },
    { o: '.sh.on .kh-w button^', t: 'Lịch cơ hội', d: 'Chạm 1 mốc để sửa tên, ngày. Thêm mốc mới ở nút dưới lịch.', cho: '.kh-w' },
    { o: '.sh.on [data-kh=tab][data-v=co]', t: 'Cơ hội bán hàng', d: 'Mỗi cơ hội có sản phẩm, hành động và số đo.', b: 1 },
    { o: '.sh.on [data-kh=may]', t: 'Soạn từ CTKM', d: 'Dán chương trình khuyến mãi công ty gửi, máy tách thành từng cơ hội. Bạn xem lại rồi mới thêm.', cho: '[data-kh=may]' },
    { o: '.sh.on [data-kh=tab][data-v=le]', t: 'Việc phải làm', d: 'Ai làm, ngày nào, đo bằng số nào. App tự đếm share, TikTok, tờ rơi, roadshow, khách mới.', b: 1 },
    { o: '.sh.on [data-kh=duyet]', t: 'Gửi và duyệt', d: 'Trưởng ca bấm Gửi duyệt. Quản lý xem từng ô thay đổi, ghi thử ra bản sao, rồi mới ghi thật vào file trên Drive. Link và khung giữ nguyên.', cho: '[data-kh=duyet]' },
    { t: 'Theo dõi trong tháng', d: 'Quay lại màn Kế hoạch sẽ thấy việc nào chậm, chỗ nào chưa khớp với Tờ rơi, Roadshow, Event. Mỗi sáng app báo 1 tin.' }), { di: 'q_kh', mt: 'Kế hoạch', tk: 'ke hoach thang co hoi tai nguyen phan cung drive' });
  T('qpc', 'Phân công Leader', 'BCNB - MXH và 8NTTT', q7, ql, 'ld', 'amber', B(
    mq('q_pc', 'Phân công'),
    { o: ['[data-pc=d]^', '[data-pc=d]'], t: 'BCNB - MXH', d: 'Mỗi ngày 1 người làm đúp. Người này là Leader ngày.', cho: '[data-pc=d]', b: H => { if (!H.$q('[data-pc=pick]')) H.bam('[data-pc=d][data-i="5"]'); } },
    { o: ['.sh.on [data-pc=pick]^', '.sh.on [data-pc=pick]'], t: 'Đổi người', d: 'Chạm 1 ngày rồi chọn người khác. Chỉ hiện người làm đúp hôm đó.', cho: '[data-pc=pick]' },
    { o: '[data-pc=re]', t: 'Phân công lại', d: 'Phân công đã khoá, lịch đổi cũng không tự đổi người. Chỉ bấm khi muốn chia lại từ hôm nay tới hết tuần.' }), { di: 'q_pc', mt: 'Phân công', tk: 'bcnb mxh 8nttt leader' });
  T('qnt', 'Theo dõi tin đã gửi', 'Nhân viên nhận chưa, đọc lúc nào', q7, ql, 'msg', 'green', B(
    mq('q_nt', 'Theo dõi tin'),
    { o: '.sh.on [data-seg=nv]', t: 'Theo nhân viên', d: 'Hôm nay mỗi bạn đọc mấy tin. Bạn chưa bật thông báo, bạn chưa đọc nằm trên cùng, có nút Nhắc.', cho: '.sh.on [data-seg=nv]' },
    { o: '.sh.on [data-seg=tin]', t: 'Theo tin đã gửi', d: 'Từng tin trong 3 ngày qua, bao nhiêu bạn đã đọc.', b: 1 },
    { o: '.sh.on [data-seg=xn]', t: 'Cần xác nhận', d: 'Tin quan trọng: ai đã bấm Đã nắm, ai chưa.', b: 1 },
    { o: '.sh.on [data-seg=nv]', t: 'Xem 1 bạn', d: 'Quay lại danh sách nhân viên.', b: 1 },
    { o: '.sh.on [data-n=An]', t: 'Chạm tên', d: 'Mở mọi tin app đã gửi bạn đó.', cho: '.sh.on [data-n=An]', b: 1 },
    { o: '.sh.on [data-c="1"]', t: 'Tin chưa đọc', d: 'Mỗi tin ghi giờ gửi, điện thoại đã hiện chưa, đọc lúc mấy giờ.', cho: '.sh.on [data-c="1"]' }), { di: 'q_nt', mt: 'Theo dõi tin', tk: 'thong bao da doc chua doc nhan duoc' });
  T('qgn', 'Ghi nhận nhắc nhở, vi phạm', 'Ghi lỗi, đặt hạn khắc phục', q7, ql, 'clip', 'orange', B(
    mq('gnq', 'Ghi nhận'),
    { o: '.sh.on [data-n=An]', t: 'Chọn nhân viên', d: 'Chạm tên người bị ghi nhận.', cho: '.sh.on [data-n=An]', b: 1 },
    { o: '.sh.on .a3-chips@@Đồng phục', t: 'Chọn lỗi', d: 'Tác phong, đồng phục, điện thoại hoặc lỗi khác.', b: '.sh.on [data-l="Tác phong"]' },
    { o: ['.sh.on [data-m=nhac]', '.sh.on [data-m=vp]'], t: 'Nhắc nhở hay vi phạm', d: 'Chọn Vi phạm thì app tự yêu cầu viết biên bản theo 4 bậc, hạn 22:00 hôm sau.' },
    { o: '#gnNote', t: 'Ghi rõ', d: 'Ghi chuyện gì, lúc mấy giờ.', f: H => H.dien('#gnNote', 'Không đeo bảng tên lúc 9:00') },
    { o: '#gnFix', t: 'Hạn khắc phục', d: 'Bật lên nếu cần nhân viên sửa và báo lại. Quá hạn app báo bạn.' },
    { o: '#gnGo', t: 'Ghi nhận', d: 'Nhân viên nhận tin ngay, khiếu nại được nếu thấy sai.' }), { di: 'gnq', mt: 'Ghi nhận' });
  T('qvp', 'Vi phạm, biên bản, khiếu nại', 'Ai chưa nộp biên bản, đang ở bậc mấy', q7, ql, 'alert', 'red', B(
    mq('vp', 'Vi phạm'),
    { o: '[data-bbt]^', t: 'Biên bản chưa nộp', d: 'Bạn nào, lỗi gì, hạn mấy giờ. Nộp xong thì ảnh hiện ngay ở đây.', cho: '[data-bbt]' },
    { o: '.bb-g', t: 'Đang ở bậc nào', d: 'Bấm tên để xem các biên bản trước. 3 tháng không vi phạm thì về bậc 1.' },
    { o: ['[data-vp=m][data-n="-1"]', '[data-vp=m][data-n="1"]'], t: 'Chọn tháng', d: 'Danh sách bên dưới là mọi lỗi trong tháng, kể cả lỗi app tự ghi.', cho: '[data-vp=m]' },
    { t: 'Có khiếu nại', d: 'Khiếu nại hiện trên cùng. Chấp nhận là huỷ lỗi đó. Từ chối thì phải ghi câu trả lời.' }), { di: 'vp', mt: 'Vi phạm' });
  T('qck', 'Cam kết của nhân viên', 'Theo dõi số hứa mỗi kỳ', q7, ql, 'trophy', 'pink', B(
    mq('q_ck', 'Cam kết'),
    { o: '.sh.on [data-ck=nhac]', t: 'Nhắc người chưa gửi', d: 'Hạn gửi là 12:00 thứ 2 và thứ 6.', cho: '.sh.on [data-ck=nhac]' },
    { o: ['.sh.on .ck-m[data-ck=nv]^', '.sh.on .ck-m[data-ck=nv]'], t: 'Đang tới đâu', d: 'Đã bán trên số đã hứa. Bấm tên để xem bạn đó mạnh gì, thiếu gì và các kỳ trước.' },
    { o: '[data-ck=cfg]', t: 'Cài đặt', d: 'Đổi mức chọn người phải cam kết. Bắt đầu chạy từ 01/01/2027, sáng thứ 2 và thứ 6 nhớ up đủ ảnh cá nhân.' }), { di: 'q_ck', mt: 'Cam kết' });
  T('qkem', 'Kèm cặp: ai cần học gì', 'Điểm mạnh, điểm thiếu, lập phiếu, chấm buổi', q7, ql, 'chart', 'green', B(
    mq('q_kem', 'Kèm cặp'),
    { o: '.sh.on [data-ck=viec]^', t: 'Quản lý cần làm', d: 'Bạn chưa đạt cam kết cần lập phiếu, buổi kèm tới ngày cần chấm.', cho: '[data-ck=viec]' },
    { o: ['.sh.on .ck-r[data-ck=nv]^', '.sh.on [data-ck=nv]^'], t: 'Xem 1 bạn', d: 'App so số bán từng môn với mức giữa của team rồi chọn môn bạn thiếu nhiều tiền nhất.', b: 1 },
    { o: '.sh.on .ck-3', t: 'So với team', d: 'Số đơn, tiền mỗi đơn, bán kèm. Đỏ là thấp hơn mức giữa. Bên dưới là 3 môn mạnh, 3 môn cần học.', cho: '.sh.on [data-ck=luu]' },
    { o: '.sh.on .ck-s', t: 'Lập phiếu 2 tuần', d: 'Chọn môn, người kèm, mục tiêu. App gợi ý mục tiêu bằng nửa đường tới mức giữa team.' },
    { o: '.sh.on [data-ck=luu]', t: 'Bắt đầu kèm', d: 'App báo cả người học lẫn người dạy, chia sẵn 3 buổi, trúng ngày OFF thì tự dời.' }), { di: 'q_kem', mt: 'Cam kết', tk: 'kem cap diem yeu diem manh dao tao' });
  T('qkem2', 'Chấm buổi kèm, xem thay đổi', 'Chấm 5 ý, đo trước và sau khi kèm', q7, ql, 'chart', 'green', B(
    mq('q_kem', 'Kèm cặp'),
    { o: '.sh.on [data-ck=viec]@@Chấm', t: 'Chấm buổi kèm', d: 'Xem bạn đó tư vấn 1 khách rồi bấm Chấm.', b: 1, cho: '[data-ck=viec]' },
    { o: '.sh.on .ck-y^', t: 'Chấm 5 ý', d: 'Chưa, Được hoặc Tốt. Buổi sau chấm lại để thấy tiến bộ.', cho: '.sh.on .ck-y' },
    { o: '.sh.on .ck-gy', t: 'Gợi ý dạy gì', d: 'Bấm 1 gợi ý để điền sẵn, sửa lại theo ý bạn. Người học thấy phần này trên máy của mình.' },
    { o: '.sh.on [data-ck=luu]', t: 'Lưu buổi', d: 'Muốn xem kèm có hiệu quả không thì vào mục Thay đổi: số bán mỗi tuần trước và sau, đã trừ phần cả team cùng tăng, và 2 tuần sau có giữ được không.' }), { di: 'q_kem', mt: 'Cam kết', tk: 'do luong thay doi hieu qua' });
  T('qnv', 'Nhân viên và mật khẩu', 'Thêm người mới, cho nghỉ, đặt lại mật khẩu', q7, ql, 'users', 'sky', B(
    mq('qnv', 'Tài khoản NV'),
    { o: '.sh.on [data-a3g=pwq]', t: 'Yêu cầu mật khẩu', d: 'Ai quên mật khẩu thì hiện ở đây. Duyệt xong mật khẩu về mặc định.' },
    { o: '.sh.on [data-a3g=acc]', t: 'Tài khoản nhân viên', d: 'Thêm, sửa, cho nghỉ nhân viên và PG.', b: 1 },
{ o: ['.sh.on [data-ns=nv]', '.sh.on [data-ns=pg]'], t: 'Thêm người mới', d: 'Nhân viên cần mã, họ tên. PG cần tên, hãng. Thêm xong có sẵn tin cách đăng nhập để gửi.', cho: '[data-ns=nv]' },
    { o: '.sh.on [data-ns=mo]^', t: 'Chạm vào tên', d: 'Xem mật khẩu, đặt lại, sửa mã hoặc hãng.', b: 1 },
    { o: '.sh.on [data-m=nghi]', t: 'Cho nghỉ', d: 'App liệt kê việc còn dở để chuyển cho bạn khác, rồi khoá tài khoản. Dữ liệu cũ vẫn giữ, khôi phục được.', cho: '[data-m=nghi]' }), { di: 'qnv', mt: 'Nhân viên', tk: 'tai khoan quen mat khau them xoa nghi viec nhan vien pg' });

  T('qbot', 'Bot trả lời khách', 'Bật tắt máy, dạy máy trả lời', q8, ql, 'bot', 'blue', B(
    mq('q_bot', 'BOT'),
    { o: '.sh.on [data-a3g=qbk]', t: 'Bot tin nhắn khách', d: 'Máy tự trả lời Facebook, Zalo khi chưa có ai vào.', b: 1 },
    { o: '.chSec summary@@Máy trả lời', t: 'Máy trả lời', d: 'Bật tắt máy, và ô Dạy máy: mỗi dòng 1 điều muốn máy nói đúng.', cho: '.chSec', b: H => { const d = H.$q('.chSec summary@@Máy trả lời'); if (d && !d.parentElement.open) d.click(); } },
    { o: '#cfTeach', t: 'Dạy máy', d: 'Ghi như đang dặn nhân viên mới. Không ghi giá.', cho: '#cfTeach' },
    { o: '[data-c=aiT]', t: 'Thử hỏi máy', d: 'Gõ câu khách hay hỏi, bấm Thử để xem máy đáp thế nào trước khi lưu.' }), { di: 'q_bot', mt: 'BOT', tk: 'facebook zalo ai', tra: { 'POST /api/chat/import': { st: '', n: {} } } });
  T('qline', 'Bot LINE', 'Tag bot trong nhóm LINE', q8, ql, 'bot', 'green', B(
    mq('q_bot', 'BOT'),
    { o: '.sh.on [data-a3g=qln]', t: 'Bot LINE', d: 'Trong nhóm LINE, tag bot rồi nói bình thường: "ai giữ tiền", "ai dưới 80% phản hồi cho anh", "nhắc công nợ". Bạn nhân viên được giao việc thì bấm Trả lời tin bot, ghi "xong".', b: 1 },
    { o: ['[data-ln=seg]^', '[data-ln=seg]'], t: 'Bốn mục', d: 'Nhật ký lệnh, các nhóm có bot, ghép tài khoản và cài đặt.', cho: '[data-ln=seg]' },
    { o: '[data-ln=sw][data-k="nhom.vp"]', t: 'Bật tắt việc của bot', d: 'Tắt việc nào thì bot không nhận việc đó nữa.' }), { di: 'q_bot', mt: 'BOT', tk: 'lenh nhom tag bot giai trinh ghi loi doanh so' });
  T('qmnan', 'Bật tắt menu của NV và PG', 'Chọn chức năng nào nhân viên thấy', q8, ql, 'users', 'indigo', B(
    mcf('mnan', 'Menu của NV và PG'),
    { o: '.mna-h^', t: '2 cột công tắc', d: 'Cột NV cho nhân viên, cột PG cho PG. Mục nào PG không dùng thì ghi Không có.', cho: '.mna' },
    { o: '[data-an=nv][data-k=q_pmh]', t: 'Tắt 1 chức năng', d: 'Gạt tắt là lưu ngay, ô đó mất khỏi trang Hôm nay của nhân viên. Gạt lại là hiện như cũ.' },
    { t: 'Còn việc dở thì sao?', d: 'Việc đang giao vẫn hiện ở trang Hôm nay và vẫn được nhắc, nên không ai bị sót việc.' }), { di: 'mnan', mt: 'Menu của NV và PG', tk: 'an hien chuc nang cong tac' });
  T('qcf', 'Cài đặt chung', 'Nhắc việc, báo cáo, kết nối', q8, ql, 'gear', 'slate', B(
    mq('mncf', 'Cài đặt'),
    { o: '.sh.on [data-a3t=qtb]', t: 'Loại tin ai được nhận', d: 'Chọn loại tin nào gửi cho nhân viên, loại nào chỉ Quản lý nhận.' },
    { o: '.sh.on [data-a3t=lichcf]', t: 'Cài đặt lịch', d: 'Đánh dấu ai là PG, giờ ca của từng PG, link lấy lịch từ MWG.' },
    { o: ['.sh.on [data-a3t=qkn]', '.sh.on [data-a3t=qlk]'], t: 'Kết nối', d: 'Google, LINE, Facebook, Zalo, Gemini. Mất kết nối thì vào đây kết nối lại.' },
    { o: '.sh.on [data-a3t=b4cf]', t: 'Nhắc việc, vi phạm, báo cáo', d: 'Bấm vào để bật tắt từng thứ.', b: 1 },
    { o: ['[data-c=nhac]', '[data-c=bc]'], t: 'Bật tắt', d: 'Nhắc trước hạn, tự ghi vi phạm, kiểm quỹ, gửi báo cáo. Sửa xong bấm Lưu.', cho: '[data-c=nhac]' }), { di: 'mncf', mt: 'Cài đặt', tk: 'google gemini telegram ket noi' });

  /* thứ tự nhóm trong danh sách của Quản lý */
  BAI.thu = { ql: [g1, q2, q3, g3, q5, g4, q7, q8], ld: [gl, g1] };

  window.HD5BAI = BAI;
})();
