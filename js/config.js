/* =====================================================================
 * 鏡伴 Meeror｜環境設定
 * USE_MOCK = true  → 使用 js/mock/ 裡的模擬資料（目前原型）
 * USE_MOCK = false → 改呼叫你的伺服器（填入下面的網址）
 * ===================================================================== */
window.MEEROR_CONFIG = {
  USE_MOCK: true,
  API_BASE_URL: '',      // 例如 'https://api.example.com/v1'
  WS_URL: '',            // 即時通訊（聊天、房間投票、劇情同步），例如 'wss://rt.example.com'
  ASSET_BASE_URL: ''     // 場景圖片 CDN，例如 'https://cdn.example.com/scenes/'
};
