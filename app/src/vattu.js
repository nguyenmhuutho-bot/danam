// Giá vật tư, công lắp đặt kèm báo giá (4.45.0). Nguồn: dienmayxanh.com › "Chính sách và bảng giá Dịch vụ - Vật tư - Vận chuyển", giá trang ghi cập nhật 17/11/2026.
// Quản lý sửa trong app (Báo giá › Cài đặt › Giá vật tư) thì bản sửa nằm ở kv bg_vt, thay cho bảng này.
export const VT_WEB = 'https://www.dienmayxanh.com/kinh-nghiem-hay/chinh-sach-giao-hang-lap-dat-1261528', VT_NGAY = '17/11/2026';
const KS = 'Hạng mục ngoài danh sách: khảo sát tại nhà rồi báo giá theo thỏa thuận.', AM = 'Chỉ trám hồ cát cố định ống, không trét bột và sơn';
const CB = 'Đã có simili, dây điện, ống nước mềm, móc, băng keo, ốc vít. Ống dày ';
const r = (n, g, dv, gc) => ({ n, g, dv: dv || '', gc: gc || '' });
/** Mỗi nhóm: k mã · t tên máy · vat = trang ghi rõ đã gồm VAT · d dòng giá · gc ghi chú dưới bảng */
export const VT_DEF = [
  { k: 'ml', t: 'Máy lạnh', vat: 1, d: [
    r('Bộ combo ống đồng 6/10', 252000, 'mét', CB + '0,71 mm'), r('Bộ combo ống đồng 6/12', 292000, 'mét', CB + '0,71 mm'),
    r('Bộ combo ống đồng 6/16', 342000, 'mét', CB + '0,71 và 0,8 mm'), r('Bộ combo ống đồng 10/16', 412000, 'mét', CB + '0,8 và 0,81 mm'),
    r('Dây điện đôi 2x1.5 mm', 20000, 'mét', 'Khi mua riêng, không kèm bộ ống đồng'), r('Dây điện Vcmo 2x2.5 mm', 30000, 'mét'),
    r('CB Panasonic 30A', 90000, 'cái'), r('CB Motec 20A', 50000, 'cái'),
    r('Eke sơn tĩnh điện 40 cm', 100000, 'cặp'), r('Eke sơn tĩnh điện 45 cm', 120000, 'cặp'), r('Eke inox 304 45 cm', 500000, 'cặp'),
    r('Ống thoát nước mềm', 6000, 'mét'), r('Móc ống đồng', 3000, 'cái'), r('Móc ống nước', 3000, 'cái'), r('Băng keo điện', 10000, 'cuộn'), r('Simili', 15000, 'cuộn'),
    r('Gas lạnh R32 (3,0 kg)', 950000, 'bình'), r('Gas lạnh R410 (2,8 kg)', 730000, 'bình'), r('Gas lạnh R22 (3,0 kg)', 1000000, 'bình'),
    r('Công âm ống đồng trong tường, la phông', 70000, 'mét', AM), r('Công âm ống nước PVC, dây điện nguồn', 50000, 'mét', AM),
    r('Khoan rút lõi đường kính 60 mm', 100000, 'lỗ'), r('Khoan rút lõi trên 60 đến 90 mm', 200000, 'lỗ'), r('Khoan rút lõi trên 90 đến 120 mm', 300000, 'lỗ'), r('Khoan rút lõi trên 120 đến 200 mm', 400000, 'lỗ')],
    gc: [KS, 'Dàn nóng lắp cao trên 4 m: khách hỗ trợ giàn giáo nếu cần.'] },
  { k: 'mg', t: 'Máy giặt', d: [
    r('Ống nước PVC Ø21-27 mm', 11000, 'mét'), r('Van khóa nước Ø21-27 mm (nhựa)', 35000, 'cái'), r('Van khóa nước Ø21-27 mm (thau)', 60000, 'cái'), r('Nối trơn PVC Ø21-27 mm', 7000, 'cái'),
    r('Nối răng ngoài Ø21-27 mm (thau)', 25000, 'cái'), r('Nối 2 đầu răng ngoài Ø21-27 mm (thau)', 25000, 'cái'), r('T giảm, T răng trong, T răng ngoài Ø21-27 mm (nhựa)', 9000, 'cái'), r('Co răng trong, co răng ngoài Ø21-27 mm (nhựa)', 9000, 'cái'), r('Ống xả nước máy giặt Ø34 mm (nhựa)', 20000, 'cái')],
    gc: [KS] },
  { k: 'nn', t: 'Máy nước nóng', d: [
    r('Ống nước PVC Ø21-27 mm', 11000, 'mét'), r('Ống nước hàn nhiệt Ø20-25 mm', 45000, 'mét'), r('Ống nước hàn nhiệt Ø32-40 mm', 70000, 'mét'), r('Van khóa nước Ø21-27 mm (nhựa)', 35000, 'cái'), r('Van khóa nước Ø21-27 mm (đồng)', 60000, 'cái'), r('Nối trơn PVC Ø21-27 mm', 7000, 'cái'),
    r('Nối răng ngoài Ø21-27 mm (thau)', 25000, 'cái'), r('Nối 2 đầu răng ngoài Ø21-27 mm (thau)', 25000, 'cái'), r('T giảm, T ren trong, T ren ngoài Ø21-27 mm (nhựa)', 9000, 'cái'), r('Co răng trong, co răng ngoài Ø21-27 mm (nhựa)', 9000, 'cái'),
    r('Dây vòi sen inox 120 cm', 90000, 'dây'), r('Dây cấp nước inox 40 cm', 50000, 'dây'), r('Dây cấp nước inox 60 cm', 60000, 'dây'), r('Dây cấp nước inox 80 cm', 80000, 'dây'),
    r('Dây điện đơn Daphaco 2.0 mm', 8000, 'mét'), r('Dây điện đôi 2x1.5 mm', 15000, 'mét'), r('Dây điện đôi Vcmo 2x2.5 mm', 30000, 'mét'), r('CB Panasonic 30A', 90000, 'cái'), r('Giá đỡ máy nước nóng gián tiếp (25-30 cm)', 50000, 'cặp')],
    gc: [KS] },
  { k: 'ln', t: 'Máy lọc nước', vat: 1, d: [
    r('Ống nước PVC Ø21-27 mm', 11000, 'mét'), r('T chia nước gai trong PVC Ø21-27 mm', 15000, 'cái'), r('Combo ống nước PVC Ø6', 22000, 'mét', 'Gồm co nối, chia nước, kẹp nhựa, nút bịt'), r('Combo ống nước PVC Ø10', 22000, 'mét', 'Gồm co nối, chia nước, kẹp nhựa, nút bịt'), r('Công âm ống nước PVC, dây điện nguồn', 50000, 'mét', AM)],
    gc: [KS] },
  { k: 'tv', t: 'Tivi', d: [
    r('Khung cố định 19-40 inch Camel CMT40', 200000, 'cái'), r('Khung cố định 19-40 inch Văn Thành VT-32', 200000, 'cái'), r('Khung nghiêng 19-37 inch Cảnh Phong N4-3', 250000, 'cái'), r('Khung nghiêng 19-40 inch Camel CMN40', 250000, 'cái'), r('Khung xoay 19-37 inch Cảnh Phong X4-3', 300000, 'cái'),
    r('Khung cố định 37-65 inch Văn Thành VT-42', 350000, 'cái'), r('Khung cố định 39-65 inch Cảnh Phong C65T', 350000, 'cái'), r('Khung cố định 42-65 inch Camel CMT65', 350000, 'cái'), r('Khung nghiêng 37-63 inch Cảnh Phong N6-4', 370000, 'cái'), r('Khung nghiêng 42-65 inch Camel CMN65', 370000, 'cái'), r('Khung xoay 37-63 inch Cảnh Phong X7-4', 400000, 'cái'), r('Khung đa năng 32-70 inch Văn Thành X5', 790000, 'cái'), r('Khung cố định 60-85 inch Camel CMT80', 450000, 'cái')],
    gc: [] },
  { k: 'qt', t: 'Quạt trần', d: [r('Trần bê tông: bộ móc treo và ốc vít', 200000, ''), r('Trần thạch cao, la phông: bộ móc treo và ốc vít', 200000, ''), r('Trần thạch cao, la phông: ty đủ bộ', 150000, '')], gc: ['Nhà có sẵn móc treo: miễn phí lắp đặt.'] },
  { k: 'ba', t: 'Bếp điện âm', d: [r('Giao hàng và cắt đá', 350000, ''), r('Giao hàng, cắt đá và cắt bê tông', 800000, ''), r('Chỉ cắt bê tông', 500000, '')], gc: ['Không nhận vá đá. Một số loại đá không nhận cắt (marble, onyx, đá nung kết…), nhân viên xem đá trước khi hẹn.'] }
];
