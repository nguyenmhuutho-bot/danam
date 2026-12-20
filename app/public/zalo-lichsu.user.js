// ==UserScript==
// @name         Zalo lịch sử → app 58250
// @namespace    dmx58250
// @version      1.0
// @description  Lấy tin nhắn Zalo OA cũ qua mạng Việt Nam của máy này (Zalo chặn máy chủ ngoài VN), gửi về app 58250. Chỉ gọi openapi.zalo.me.
// @match        https://dmx58250.nguyenmhuutho.workers.dev/*
// @grant        GM_xmlhttpRequest
// @connect      openapi.zalo.me
// @run-at       document-idle
// ==/UserScript==
// Không chứa mã bí mật: trang app (ADMIN đang đăng nhập) đưa mã truy cập Zalo tạm thời cho từng lần gọi.
(function () {
  'use strict';
  document.documentElement.setAttribute('data-zlr', '1');   // báo cho trang biết đã cài script
  document.addEventListener('zlr-get', function (e) {
    let q; try { q = JSON.parse(e.detail); } catch (er) { return; }
    const reply = o => document.dispatchEvent(new CustomEvent('zlr-res', { detail: JSON.stringify(Object.assign({ id: q.id }, o)) }));
    if (!/^https:\/\/openapi\.zalo\.me\/v2\.0\/oa\/(conversation|listrecentchat)\?/.test(q.url || '')) return reply({ err: 'Link không hợp lệ' });
    GM_xmlhttpRequest({
      method: 'GET', url: q.url, headers: { access_token: q.tok }, timeout: 20000,
      onload: r => reply({ text: r.responseText }),
      onerror: () => reply({ err: 'Không gọi được Zalo' }),
      ontimeout: () => reply({ err: 'Zalo trả lời chậm' })
    });
  });
})();
