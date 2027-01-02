/* =====================================================================
 * 鏡伴 Meeror｜劇本的介面風格
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用。作者創建劇本時一定要選一種，遊玩的畫面（劇情、選項、手冊、選單、進場）跟著變，版面、圖案和字型每種都不同；圖、故事、選項、自己寫、倒數的順序和玩法不變。
 * 這裡只有名稱、說明和預設規則；每種的樣子在 css/looks.css，掛上去與預覽在 js/looks.js。
 *
 * 每個主題先有一種基本的（使用者 2027-01-03：「主題風格也要先有基本的可以選擇，背景和音樂都差不多了以後再來擴展主題數量」），創作時排在最前面並標「推薦」，作者可以改選別的。
 * 有這個功能以前的劇本沒有選過，用主題對應的那一種，不會打不開，也不會被擋住。
 *
 * 加一種：在 LOOKS 加一筆，再到 css/looks.css 補一段 [data-look=代號]，就會出現在選擇、預覽和遊玩裡。同一個主題可以有好幾種，排在前面的是預設。
 *         要用新的字型，在 js/looks.js 的 FONT 與 USE 各加一筆，檔案放 assets/fonts/。
 * 拿掉一種：刪掉那一筆，選過它的劇本會自動改用主題對應的那一種。
 * 改名：只改 name，key 不要動，劇本存的是 key。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./themes.js')); else { const E = root.MeerorEngine = root.MeerorEngine || {}; E.looks = make(E.themes); }
})(typeof self !== 'undefined' ? self : this, function (T) {
  /* theme 是最適合的主題；line 給作者看。順序和主題相同 */
  const LOOKS = [
    { key: 'letter', name: '信箋', theme: '浪漫', line: '信封上貼著郵票形的圖，對話是便箋，選項用蠟封' },
    { key: 'case', name: '卷宗', theme: '懸疑', line: '牛皮資料夾、迴紋針照片和筆錄，選項是證物標籤' },
    { key: 'scroll', name: '墨卷', theme: '古風', line: '掛軸裡的圖、直排的毛筆書名，選項是竹簡' },
    { key: 'quilt', name: '拼布', theme: '溫馨', line: '一字一塊布的書名、彩旗和對話泡泡，選項是縫好的布條' },
    { key: 'hud', name: '光屏', theme: '科幻', line: '取景框、通訊視窗和指令鍵，像站在控制台前' },
    { key: 'rift', name: '裂影', theme: '驚悚', line: '打裂的玻璃、歪掉的書名，選項像撕下來的紙條' },
    { key: 'trail', name: '探路', theme: '冒險', line: '羅盤裡的圖、木牌書名，選項是方向路標' },
    { key: 'ticket', name: '票根', theme: '年代', line: '報紙頭條的書名、泛黃老照片，選項是硬紙車票' },
    { key: 'alert', name: '警報', theme: '災難', line: '新聞快報的畫面、無線電對話，選項是整片的警示牌' },
    { key: 'arena', name: '賽場', theme: '話題', line: '攝影棚的大螢幕、跳出來的字幕和號碼布，選項是搶答鈕' },
    { key: 'plain', name: '素頁', theme: '其它', line: '紙白明體和細線，什麼故事都合適' }
  ];
  const PLAIN = 'plain', get = k => LOOKS.find(l => l.key === k) || null, forTheme = t => (LOOKS.find(l => l.theme === (T.themeOf(t) || {}).name) || get(PLAIN)).key;
  /* 這部劇本用哪一種。s：{ look, theme } */
  const of = s => get((s || {}).look) ? s.look : forTheme((s || {}).theme);
  /* 創作時的排序：推薦的在最前面（同一個主題的都算），其他照原本的順序 */
  const suit = t => { const n = (T.themeOf(t) || {}).name, fit = l => !!n && (l.theme === n || l.key === forTheme(t)), l = LOOKS.map(x => ({ ...x, fit: fit(x) })); return l.filter(x => x.fit).concat(l.filter(x => !x.fit)); };
  return { LOOKS, PLAIN, get, forTheme, of, suit, OPTIONS: LOOKS.map(l => [l.key, l.name]) };
});
