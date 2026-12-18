// Bảng các hàm giao diện cũ được gọi (google.script.run.xxx). level: quyền tối thiểu · pw: tham số đầu là mật khẩu cũ (bỏ qua).
import * as S from './staff.js';
import { fail } from './core.js';

async function adminUi(G) {
  const r = await G.env.ASSETS.fetch(new Request('https://app/admin-ui.html'));
  if (!r.ok) fail('Thiếu giao diện ADMIN.');
  return r.text();
}
async function adminLogin(G) {
  // Bước 2: ADMIN 2 tạm dùng giao diện ADMIN 1 (bài cần share); khu ADMIN 2 chuyển ở bước 3.
  return { role: 1, data: await S.admin1Data_(G) };
}

export const RPC = {
  getState: { fn: S.getState },
  uploadImage: { fn: S.uploadImage },
  submitTask: { fn: S.submitTask },
  submitLink: { fn: S.submitLink },
  resetTask: { fn: S.resetTask },
  setOff: { fn: S.setOff },
  getSummary: { fn: S.getSummary },
  adminLogin: { fn: adminLogin, level: 1, pw: true },
  adminUi: { fn: adminUi, level: 1, pw: true },
  admin1AddPost: { fn: S.admin1AddPost, level: 1, pw: true },
  admin1DeletePost: { fn: S.admin1DeletePost, level: 1, pw: true }
};
