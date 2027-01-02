/* =====================================================================
 * 鏡伴 Meeror｜瀏覽器端的儲存
 * 沒有接伺服器時，劇本設定與故事紀錄存在這台裝置的 localStorage，不會同步到別台裝置。
 * 介面和 server/store.js 相同。
 * ===================================================================== */
(function (root) {
  const E = root.MeerorEngine = root.MeerorEngine || {}, KEY = 'meeror.studio.v1';
  E.storeBrowser = function (ls) {
    const read = () => { try { return JSON.parse(ls.getItem(KEY)) || {}; } catch (e) { return {}; } }, copy = x => x == null ? null : JSON.parse(JSON.stringify(x)); let mem = null;
    const db = () => { const d = mem || read(); Object.keys(E.schema.TABLES).concat(Object.keys((E.stories || {}).TABLES || {}), Object.keys((E.scenes || {}).TABLES || {}), Object.keys((E.music || {}).TABLES || {}), Object.keys((E.tracks || {}).TABLES || {}), Object.keys((E.notes || {}).TABLES || {}), Object.keys((E.covers || {}).TABLES || {}), Object.keys((E.series || {}).TABLES || {})).forEach(t => { d[t] = d[t] || {}; }); return d; };
    return {
      async get(t, id) { return copy((db()[t] || {})[id]); },
      async find(t, where) { return Object.values(db()[t] || {}).filter(r => Object.entries(where).every(([k, v]) => r[k] === v)).map(copy); },
      async batch(ops) {
        const d = db(); ops.forEach(o => { const t = o.put || o.del; d[t] = d[t] || {}; if (o.put) d[t][o.row.id] = copy(o.row); else delete d[t][o.id]; });
        try { ls.setItem(KEY, JSON.stringify(d)); mem = null; } catch (e) { if (e && e.name === 'QuotaExceededError') throw Object.assign(new Error('這台裝置的儲存空間滿了，請先刪除一些草稿或保存的故事'), { user: true }); mem = d; }   // 瀏覽器不允許儲存時，只在這次開啟期間保留
      },
      /* 清空個人資料。共用的素材庫（場景圖與音樂）不是個人資料，留著 */
      clear() { const d = db(), keep = Object.fromEntries(((E.scenes || {}).LIBRARY || []).concat((E.music || {}).LIBRARY || []).map(t => [t, d[t]])); mem = null; try { ls.removeItem(KEY); if (Object.values(keep).some(t => Object.keys(t).length)) ls.setItem(KEY, JSON.stringify(keep)); } catch (e) {} }
    };
  };
})(typeof self !== 'undefined' ? self : this);
