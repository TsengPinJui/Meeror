/* =====================================================================
 * 鏡伴 Meeror｜API 介面層
 * ---------------------------------------------------------------------
 * 畫面程式只呼叫 window.Api。這裡決定要用模擬資料還是真實伺服器。
 * 每個方法都回傳 Promise。真實版的 HTTP 路徑是建議值，可依後端調整；
 * 方法名稱與回傳格式保持一致，畫面就不需要改。
 *
 * 即時事件（Api.realtime.subscribe）使用的頻道：
 *   chat:<chatId>        → { type:'message', msg } / { type:'typing' }
 *   room:<roomId>        → { type:'choices', nodeId, others, decided, rule }
 *                          { type:'tally', nodeId, counts, total }
 *                          { type:'comment', text }
 *                          { type:'player-left', name, role }
 *                          { type:'decided', nodeId, decided, rule }   （觀戰者收到玩家決定）
 *                          { type:'takeover', status:'queued'|'approved', position }
 * ===================================================================== */
(function () {
  const C = window.MEEROR_CONFIG || {};
  let token = null;
  try { token = localStorage.getItem('meeror.token'); } catch (e) {}

  async function req(method, path, body) {
    const res = await fetch(C.API_BASE_URL + path, {
      method,
      headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    if (!res.ok) throw new Error('API ' + res.status + ' ' + path);
    return res.status === 204 ? null : res.json();
  }
  function setToken(t) { token = t; try { t ? localStorage.setItem('meeror.token', t) : localStorage.removeItem('meeror.token'); } catch (e) {} }

  /* 即時連線：真實版用 WebSocket，伺服器推播 { channel, data } */
  const subs = {};
  let ws = null;
  function ensureWs() {
    if (ws || !C.WS_URL) return;
    ws = new WebSocket(C.WS_URL + (token ? '?token=' + encodeURIComponent(token) : ''));
    ws.onmessage = e => { try { const m = JSON.parse(e.data); (subs[m.channel] || []).forEach(f => f(m.data)); } catch (er) {} };
    ws.onclose = () => { ws = null; setTimeout(ensureWs, 2000); };
  }

  const Http = {
    auth: {
      login: async b => { const r = await req('POST', '/auth/login', b); setToken(r.token); return r; },
      signup: async b => { const r = await req('POST', '/auth/signup', b); setToken(r.token); return r; },
      oauth: async provider => { location.href = C.API_BASE_URL + '/auth/oauth/' + provider; },     // google｜apple，導向第三方登入
      forgot: email => req('POST', '/auth/password/forgot', { email }),
      logout: async () => { setToken(null); },
      me: () => token ? req('GET', '/me') : Promise.resolve(null)
    },
    persona: {
      get: () => req('GET', '/persona'),
      save: p => req('PUT', '/persona', p),
      generate: () => req('POST', '/persona/generate'),
      importParse: text => req('POST', '/persona/import/parse', { text }),       // 原始文字解析後不保存
      publicView: () => req('GET', '/persona/public-preview'),                    // 後端依權限過濾
      exportData: () => req('GET', '/persona/export'),
      deleteMemory: () => req('DELETE', '/twin/memory'),
      deleteAll: () => req('DELETE', '/me')
    },
    ideal: {
      schema: () => req('GET', '/ideal/schema'),                                    // 條件定義：分類、輸入類型、選項、範圍
      get: () => req('GET', '/ideal'),
      save: d => req('PUT', '/ideal', d),
      preview: d => req('POST', '/ideal/preview', d)                               // { count }，試算符合人數，不儲存
    },
    twin: { get: () => req('GET', '/twin/settings'), save: d => req('PUT', '/twin/settings', d), log: () => req('GET', '/twin/log') },
    interests: { get: () => req('GET', '/interests'), save: d => req('PUT', '/interests', d) },
    onboarding: { get: () => req('GET', '/onboarding'), save: d => req('PUT', '/onboarding', d) },   // { persona, stories: ''｜done｜skipped, hidden? }；沒有紀錄回傳 null
    home: { feed: () => req('GET', '/home/feed'), notifications: () => req('GET', '/notifications'), continueStories: () => req('GET', '/home/continue'),
      shortcuts: () => req('GET', '/home/shortcuts'), saveShortcuts: list => req('PUT', '/home/shortcuts', list) },   // 入口代號陣列，依顯示順序；沒設定過回傳 null
    match: {
      list: () => req('GET', '/match/recommendations'),
      saved: () => req('GET', '/match/saved'),                                      // 收藏的對象：[{ user, status: none｜liked｜matched }]，只有自己看得到
      likedMe: () => req('GET', '/match/liked-me'),                                // [{ user, status: pending｜matched, at }]
      resetPasses: () => req('DELETE', '/match/passes'),
      act: (id, action) => req('POST', '/match/' + encodeURIComponent(id) + '/' + action)
    },
    scripts: {
      list: () => req('GET', '/scripts'),                                          // 公開劇本庫，每筆帶 rights（read、play、derive、share）
      mine: () => req('GET', '/me/scripts'),
      get: id => req('GET', '/scripts/' + encodeURIComponent(id)),
      lineage: id => req('GET', '/scripts/' + encodeURIComponent(id) + '/lineage'),   // { script, ancestors, derivatives }
      interview: from => req('GET', '/scripts/interview' + (from ? '?parent=' + encodeURIComponent(from) : '')),
      generate: (from, answers) => req('POST', '/scripts', { parent_script_id: from || null, answers }),   // AI 產生草稿
      update: (id, d) => req('PATCH', '/scripts/' + encodeURIComponent(id), d),
      publish: id => req('POST', '/scripts/' + encodeURIComponent(id) + '/publish'),
      delist: id => req('POST', '/scripts/' + encodeURIComponent(id) + '/delist'),
      removeDraft: id => req('DELETE', '/scripts/' + encodeURIComponent(id)),
      shareLink: (id, type) => req('POST', '/scripts/' + encodeURIComponent(id) + '/links', { type }),      // type：read｜play
      revokeLink: token => req('DELETE', '/share-links/' + encodeURIComponent(token)),
      openLink: token => req('GET', '/share-links/' + encodeURIComponent(token)),
      requestTakedown: (id, target, scope, reason) => req('POST', '/scripts/' + encodeURIComponent(id) + '/takedown-requests', { target_script_id: target, scope, reason }),   // 送平台審核
      story: id => req('GET', '/scripts/' + encodeURIComponent(id) + '/story'),
      fav: (id, on) => req(on ? 'PUT' : 'DELETE', '/scripts/' + encodeURIComponent(id) + '/favorite')
    },
    scenes: {
      resolve: need => req('POST', '/scenes/resolve', need),                      // 回傳 { asset, fallback }
      url: asset => asset && asset.asset_uri ? (/^https?:/.test(asset.asset_uri) ? asset.asset_uri : C.ASSET_BASE_URL + asset.asset_uri) : ''
    },
    rooms: {
      join: (scriptId, as, resume) => req('POST', '/rooms/join', { scriptId, as, resume: !!resume }),   // resume 為 true 時，回傳的房間帶 progress
      saveProgress: (roomId, p) => req('PUT', '/rooms/' + roomId + '/progress', p),   // { node, picks, log }，私人房間每一幕自動保存
      sync: (roomId, nodeId, n) => req('POST', '/rooms/' + roomId + '/sync', { nodeId }),   // 回合同步／重連
      choose: (roomId, nodeId, idx) => req('POST', '/rooms/' + roomId + '/choice', { nodeId, idx }),
      vote: (roomId, nodeId, idx) => req('POST', '/rooms/' + roomId + '/vote', { nodeId, idx }),
      requestTakeover: (roomId, role) => req('POST', '/rooms/' + roomId + '/takeover', { role }),
      becomePlayer: (roomId, role) => req('POST', '/rooms/' + roomId + '/takeover/accept', { role }),
      leave: roomId => req('POST', '/rooms/' + roomId + '/leave'),
      history: () => req('GET', '/me/stories'),   // 完成過的故事：[{ id, script_id, end, picks, completed_at }]
      finish: (roomId, ended_by, story) => req('POST', '/rooms/' + roomId + '/finish', Object.assign({ ended_by }, story)),   // player｜ending，回傳完成紀錄
      saveMemory: (roomId, summary) => req('POST', '/memories', { roomId, summary }),
      memories: () => req('GET', '/memories'),
      removeMemory: id => req('DELETE', '/memories/' + encodeURIComponent(id))
    },
    reviews: {
      list: (id, sort) => req('GET', '/scripts/' + encodeURIComponent(id) + '/reviews?sort=' + (sort || 'new')),   // { script, summary, mine, items, can_review }
      submit: (id, d) => req('PUT', '/scripts/' + encodeURIComponent(id) + '/reviews/mine', d),
      remove: id => req('DELETE', '/scripts/' + encodeURIComponent(id) + '/reviews/mine'),
      helpful: (reviewId, on) => req(on ? 'PUT' : 'DELETE', '/reviews/' + encodeURIComponent(reviewId) + '/helpful'),
      report: (reviewId, reason) => req('POST', '/reviews/' + encodeURIComponent(reviewId) + '/reports', { reason }),
      insight: id => req('GET', '/scripts/' + encodeURIComponent(id) + '/reviews/insight')   // 只有作者能讀
    },
    chat: {
      list: () => req('GET', '/chats'),
      messages: id => req('GET', '/chats/' + id + '/messages'),
      send: (id, msg) => req('POST', '/chats/' + id + '/messages', msg),
      /* 直接上傳檔案內容，回傳圖片 id；訊息列表裡的圖片訊息要帶 url */
      uploadImage: async (id, blob) => {
        const res = await fetch(C.API_BASE_URL + '/chats/' + id + '/images', { method: 'POST', headers: Object.assign({ 'Content-Type': blob.type }, token ? { Authorization: 'Bearer ' + token } : {}), body: blob });
        if (!res.ok) throw new Error('API ' + res.status + ' images'); return (await res.json()).id;
      },
      read: id => req('POST', '/chats/' + id + '/read'),
      twinMode: (id, mode) => req('PUT', '/chats/' + id + '/twin-mode', { mode }),  // watch | assist | takeover | paused
      twinWelcome: async () => (await req('POST', '/chats/twin/welcome')).id,        // 引導結束後由自己的 Twin 開場
      openWith: name => req('POST', '/chats', { with: name })
    },
    safety: {
      listBlocked: () => req('GET', '/safety/blocks'),
      block: userId => req('POST', '/safety/blocks', { userId }),
      unblock: userId => req('DELETE', '/safety/blocks/' + encodeURIComponent(userId)),
      report: (userId, reason, details) => req('POST', '/safety/reports', { userId, reason, details })
    },
    realtime: {
      subscribe(channel, fn) {
        ensureWs(); (subs[channel] = subs[channel] || []).push(fn);
        if (ws && ws.readyState === 1) ws.send(JSON.stringify({ op: 'sub', channel }));
        return () => { subs[channel] = (subs[channel] || []).filter(f => f !== fn); };
      }
    }
  };

  window.Api = C.USE_MOCK && window.MockApi ? window.MockApi : Http;
  window.Api.isMock = !!(C.USE_MOCK && window.MockApi);
})();
