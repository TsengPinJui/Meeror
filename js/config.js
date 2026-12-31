/* =====================================================================
 * 鏡伴 Meeror｜環境設定
 * USE_MOCK = true  → 使用 js/mock/ 裡的模擬資料（目前原型）
 * USE_MOCK = false → 改呼叫你的伺服器（填入下面的網址）
 * ===================================================================== */
window.MEEROR_CONFIG = {
  USE_MOCK: true,
  GROUP_CHAT: false,     // 群組聊天暫緩。改成 true 會恢復群組分頁與群組聊天室
  API_BASE_URL: '',      // 例如 'https://api.example.com/v1'
  STUDIO_API_URL: '',    // 只接劇本創作與 AI 遊玩的伺服器（server/），例如 'http://localhost:8787/v1'。留空時在瀏覽器執行
  STUDIO_ACCESS_CODE: '',// 伺服器有設定 ACCESS_CODE 時填入。寫在網頁裡的代碼看得到，只適合內部測試
  WS_URL: '',            // 即時通訊（聊天、房間投票、劇情同步），例如 'wss://rt.example.com'
  ASSET_BASE_URL: ''     // 場景圖片 CDN，例如 'https://cdn.example.com/scenes/'
};
