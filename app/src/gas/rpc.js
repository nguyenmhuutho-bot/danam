// Bảng các hàm giao diện cũ được gọi (google.script.run.xxx). level: quyền tối thiểu · pw: tham số đầu là mật khẩu cũ (bỏ qua).
import * as S from './staff.js';
import { fail } from './core.js';
import * as V from './vesinh.js';

async function adminLogin(G) {
  // Dữ liệu Bài share Fanpage (trang shareSheet trong app3.js). Khu ADMIN 2 cũ của GAS đã bỏ.
  return { role: 1, data: await S.admin1Data_(G) };
}

export const RPC = {
  getState: { fn: S.getState },
  uploadImage: { fn: S.uploadImage },
  submitTask: { fn: S.submitTask },
  vsGetData: { fn: V.vsGetData },
  vsSubmit: { fn: V.vsSubmit },
  vsAdmSave: { fn: V.vsAdmSave, level: 2 },
  vsAdmHinh: { fn: V.vsAdmHinh, level: 2 },
  vsAdmImport: { fn: V.vsAdmImport, level: 2 },
  submitLink: { fn: S.submitLink },
  resetTask: { fn: S.resetTask },
  setOff: { fn: S.setOff },
  getSummary: { fn: S.getSummary },
  adminLogin: { fn: adminLogin, level: 1, pw: true },
  admin1AddPost: { fn: S.admin1AddPost, level: 1, pw: true },
  admin1EditPost: { fn: S.admin1EditPost, level: 1, pw: true },
  admin1DeletePost: { fn: S.admin1DeletePost, level: 1, pw: true }
};
