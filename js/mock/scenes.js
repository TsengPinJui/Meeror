/* =====================================================================
 * 模擬場景素材：把 mock://scene/xxx 對應到 assets/scenes 的原創背景圖。
 * 正式版的 asset_uri 會是 CDN 網址，這個檔案可整個刪除。
 * ===================================================================== */
window.MOCK_SCENES = (function () {
  const have = ['space', 'fogcity', 'forest', 'sea', 'temple', 'room', 'nebula'];
  return {
    toUrl(uri) {
      const k = String(uri).replace('mock://scene/', '');
      return have.includes(k) ? `assets/scenes/${k}.webp` : '';
    }
  };
})();
