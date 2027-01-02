/* =====================================================================
 * 鏡伴 Meeror｜API 介面層
 * ---------------------------------------------------------------------
 * 畫面程式只呼叫 window.Api。這裡決定要用模擬資料還是真實伺服器。
 * 每個方法都回傳 Promise。真實版的 HTTP 路徑是建議值，可依後端調整；
 * 方法名稱與回傳格式保持一致，畫面就不需要改。
 *
 * 即時事件（Api.realtime.subscribe）使用的頻道：
 *   matches              → { type:'matched', user_id, name, room_id }（對方回應送花，或我回應對方的花）
 *   chat:<chatId>        → { type:'message', msg } / { type:'typing' }
 *                          { type:'invite', invite_id, status, room_id }
 *   series               → { type:'answer', series_id, series, script, who, status: accepted｜declined }｜{ type:'invite' }   （作者回覆了我的邀請，或有人邀請我的劇本加入劇集）
 *   friends              → { type:'accepted'|'received', user_id, name }               （被略過時不推播）
 *   lobby:<roomId>       → { type:'joined'|'confirmed'|'start', room }          （等待畫面）
 *                          { type:'declined'|'left', room, name }               （受邀的人婉拒，或同伴在開始前離開；邀請收回，房間留著）
 *   broadcasts           → { type:'change' }｜{ type:'joined', room_id, name, title }   （招募廣播有變動；joined 只推給房主，cast 表示是看到招募廣播加入的）
 *   room:<roomId>        → { type:'vote', vote }                                （發起、票數、結束）
 *                          { type:'comment', channel, from, by, text }
 *                          { type:'player-left', seat, name, role }
 *                          { type:'takeover-request', applicant }              （只推給房主）
 *                          { type:'takeover', status:'approved', by, room, handover }
 *                          { type:'seat-filled', name, room }
 *                          { type:'clock', clock:{ node, ends_at, total, used }, by }   （開始、延長、停止計時；停止時 clock 為 null）
 *                          { type:'timeout', nodeId, me, mine, others, rule, quiet }   （這一輪不是由你送出而結束；mine.auto 是 AI 替你選的，quiet 表示本來就不用你選）
 *                          { type:'turn', turn:{ solo, back, paused, ask }, fallen, need }   （同伴離開、回來、角色死亡；ask 有值時問在場的玩家，期限看 clock）
 *                          { type:'mate-back', name }｜{ type:'ended-away', name, missed }   （同伴回來了；你一直沒有回應，同伴選了結束並保存）
 *                          { type:'decided', nodeId, picks, rule }    （觀戰者收到兩位玩家各自的行動）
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
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw Object.assign(new Error(e.error || 'API ' + res.status + ' ' + path), { lock: e.lock || null }); }   // lock：一起玩完的場數還不夠，見 friends
    return res.status === 204 ? null : res.json();
  }
  function setToken(t) { token = t; uid = null; try { t ? localStorage.setItem('meeror.token', t) : localStorage.removeItem('meeror.token'); } catch (e) {} }

  /* 即時連線：真實版用 WebSocket，伺服器推播 { channel, data } */
  const subs = {};
  let ws = null;
  function ensureWs() {
    if (ws || !C.WS_URL) return;
    ws = new WebSocket(C.WS_URL + (token ? '?token=' + encodeURIComponent(token) : ''));
    ws.onmessage = e => { try { const m = JSON.parse(e.data); if (/^chat:/.test(m.channel) && m.data.type === 'message') seen(m.channel.slice(5), m.data.msg).then(msg => (subs[m.channel] || []).forEach(f => f({ ...m.data, msg }))); else (subs[m.channel] || []).forEach(f => f(m.data)); } catch (er) {} };
    ws.onclose = () => { ws = null; setTimeout(ensureWs, 2000); };
  }

  /* 伺服器回傳 chat_messages 的資料列，在這裡轉成畫面用的格式 */
  const R = window.MeerorEngine.social; let uid = null; const kinds = {};
  const meId = async () => uid || (uid = (await req('GET', '/profile')).id), seen = async (id, m) => R.view(m, await meId(), kinds[id] || 'human');

  const Http = {
    auth: {
      login: async b => { const r = await req('POST', '/auth/login', b); setToken(r.token); return r; },
      signup: async b => { const r = await req('POST', '/auth/signup', b); setToken(r.token); return r; },
      oauth: async provider => { location.href = C.API_BASE_URL + '/auth/oauth/' + provider; },     // google｜apple，導向第三方登入
      forgot: email => req('POST', '/auth/password/forgot', { email }),
      logout: async () => { setToken(null); },
      deleteAccount: async () => { await req('DELETE', '/me'); setToken(null); },   // 註銷：帳號和所有資料都刪除，成功後才登出
      me: () => token ? req('GET', '/me') : Promise.resolve(null)
    },
    persona: {
      get: () => req('GET', '/persona'),
      save: p => req('PUT', '/persona', p),
      generate: () => req('POST', '/persona/generate'),
      importParse: text => req('POST', '/persona/import/parse', { text }),       // 回傳一項一項的資料（js/engine/import.js 的 parse），原始文字不保存
      publicView: () => req('GET', '/persona/public-preview'),                    // 後端依權限過濾
      exportData: () => req('GET', '/persona/export'),
      organize: () => Promise.resolve({ status: 'server' }),                      // 每日整理由伺服器排程執行，畫面只讀結果（get 的 learned 與 digest）
      forget: id => req('DELETE', '/persona/learned/' + encodeURIComponent(id)),  // 刪掉一則從聊天整理的內容，回傳 Persona
      deleteMemory: () => req('DELETE', '/twin/memory'),
      deleteAll: () => req('DELETE', '/me/data')                                // 只清空內容，帳號保留
    },
    /* 個人簡介：給別人看的資料，和 Persona 分開。draft 是沒填時依公開 Persona 欄位代擬的內容 */
    profile: { get: () => req('GET', '/profile'), saveDraft: d => req('PUT', '/profile/draft', d), dropDraft: () => req('DELETE', '/profile/draft'), publish: () => req('POST', '/profile/publish'), compose: d => req('POST', '/profile/compose', d), preview: async () => req('GET', '/users/' + encodeURIComponent(await meId()) + '/profile'), of: id => req('GET', '/users/' + encodeURIComponent(id) + '/profile') },
    memory: { list: () => req('GET', '/twin/memories'), add: content => req('POST', '/twin/memories', { content }), remove: id => req('DELETE', '/twin/memories/' + encodeURIComponent(id)) },
    ideal: {
      schema: () => req('GET', '/ideal/schema'),                                    // 條件定義：分類、輸入類型、選項、範圍
      get: () => req('GET', '/ideal'),
      save: d => req('PUT', '/ideal', d),
      compose: d => req('POST', '/ideal/compose', d),                               // 魔法棒：{ ai, items: [{ id, label, value, from, why?, had }] }，只回傳建議，不儲存
      preview: d => req('POST', '/ideal/preview', d)                               // { count }，試算符合人數，不儲存
    },
    twin: { get: () => req('GET', '/twin/settings'), save: d => req('PUT', '/twin/settings', d), log: () => req('GET', '/twin/log') },   // name?: 自訂名稱，最多 12 字，只有本人看得到
    interests: { get: () => req('GET', '/interests'), save: d => req('PUT', '/interests', d) },
    onboarding: { get: () => req('GET', '/onboarding'), save: d => req('PUT', '/onboarding', d) },   // { persona, stories: ''｜done｜skipped, tour?: done｜skipped, twin?: done｜skipped, hidden? }；沒有紀錄回傳 null
    hints: { get: () => req('GET', '/hints'), mark: (id, event, spot) => req('POST', '/hints', { id, event, spot }), set: on => req('PUT', '/hints', { on }) },   // 小提示出現與關閉的紀錄，規則在 js/engine/hints.js。id：twin｜import；event：shown｜opened｜closed｜done，或不分種類的 quiet。三個都回傳紀錄
    home: { feed: () => req('GET', '/home/feed'), notifications: () => req('GET', '/notifications'), continueStories: () => req('GET', '/home/continue'),
      shortcuts: () => req('GET', '/home/shortcuts'), saveShortcuts: list => req('PUT', '/home/shortcuts', list) },   // 入口代號陣列，依顯示順序；沒設定過回傳 null
    match: {
      list: () => req('GET', '/match/recommendations'),
      likedMe: () => req('GET', '/match/liked-me'),                                // [{ user, status: pending｜matched, kind: like｜flower, at, room_id?, message? }]，flower 是送花，room_id 與 message 是對方先開的聊天室和最後一則訊息
      act: (id, action, from) => req('POST', '/match/' + encodeURIComponent(id) + '/' + action, from ? { from } : undefined),   // from: 'deck' 表示從推薦頁送出，之後可以反悔；送花回傳 room_id，畫面直接打開那間聊天室
      deck: () => req('GET', '/match/deck'),                                       // 目前這一組（最多 10 位）{ cards, done: [{ user, action, status }], more, passed }
      nextDeck: () => req('POST', '/match/deck'),                                  // 換一組，多回傳 { changed, left }
      daily: day => req('GET', '/match/daily?day=' + encodeURIComponent(day)),      // 精選對象，首頁與配對頁共用，最多 3 位 { day, none, items: [{ user, status: none｜liked｜matched }] }，day 是今天的日期（js/engine/day.js）
      explore: () => req('GET', '/match/explore'),                                 // 探索：目前可以出現的人，依相容度排序 [user]
      undo: () => req('POST', '/match/deck/undo')                                  // 反悔這一組的上一位；配對成功的不能反悔
    },
    scripts: {
      list: () => req('GET', '/scripts'),                                          // 公開劇本庫，每筆帶 rights（read、play、derive、share）、published_at 與 popular，「優先顯示」用
      mine: () => req('GET', '/me/scripts'),
      get: id => req('GET', '/scripts/' + encodeURIComponent(id)),
      lineage: id => req('GET', '/scripts/' + encodeURIComponent(id) + '/lineage'),   // { script, ancestors, derivatives }
      adopt: d => req('POST', '/scripts/adopt', d),                                 // AI 劇本正式生成後放進「我的創作」，內容由 studio 保存
      markPlayed: id => req('POST', '/me/played', { script_id: id }),              // AI 劇本開始遊玩時記一筆，給劇本庫的「玩過沒」篩選用
      recordPlay: d => req('POST', '/me/stories', d),                              // AI 劇本玩到結束：{ script_id, end, picks }，取得評價資格
      update: (id, d) => req('PATCH', '/scripts/' + encodeURIComponent(id), d),
      publish: id => req('POST', '/scripts/' + encodeURIComponent(id) + '/publish'),
      delist: id => req('POST', '/scripts/' + encodeURIComponent(id) + '/delist'),
      removeDraft: id => req('DELETE', '/scripts/' + encodeURIComponent(id)),
      shareLink: (id, type) => req('POST', '/scripts/' + encodeURIComponent(id) + '/links', { type }),      // type：read｜play
      revokeLink: token => req('DELETE', '/share-links/' + encodeURIComponent(token)),
      openLink: token => req('GET', '/share-links/' + encodeURIComponent(token)),
      requestTakedown: (id, target, scope, reason) => req('POST', '/scripts/' + encodeURIComponent(id) + '/takedown-requests', { target_script_id: target, scope, reason }),   // 送平台審核
      story: id => req('GET', '/scripts/' + encodeURIComponent(id) + '/story'),
      viewed: id => req('POST', '/me/script-views', { script_id: id }),             // 打開劇本介紹時記一筆，只用於本人的推算，不給別人看
      fav: (id, on) => req(on ? 'PUT' : 'DELETE', '/scripts/' + encodeURIComponent(id) + '/favorite')
    },
    rooms: {
      /* 大廳：每筆是房間摘要 { id, script, visibility, status: waiting｜playing, round, total, players, max, spectators, seats, is_owner, can } */
      list: (scope, q) => req('GET', '/rooms?scope=' + scope + '&q=' + encodeURIComponent(q || '')),         // scope：public｜mine
      get: id => req('GET', '/rooms/' + encodeURIComponent(id)),
      watch: id => req('GET', '/rooms/' + encodeURIComponent(id)),
      create: (scriptId, visibility) => req('POST', '/rooms', { scriptId, visibility }),                      // visibility：public｜private
      invite: (id, userId) => req('POST', '/rooms/' + id + '/invites', { userId }),                           // 只有房主；伺服器檢查雙方體驗授權
      inviteByChat: (scriptId, chatId, visibility) => req('POST', '/rooms/chat-invites', { scriptId, chatId, visibility }),
      respondInvite: (inviteId, ok) => req('POST', '/room-invites/' + encodeURIComponent(inviteId), { accept: ok }),
      /* 招募廣播：{ roomId } 用現有的房間，{ scriptId } 先建立私人房間。伺服器限制每人同時一則、到期與滿員自動結束，並排除互相封鎖的人 */
      broadcast: d => req('POST', '/broadcasts', d),                                                          // 只有房主。回傳房間摘要，cast 為 { ends_at }
      stopBroadcast: roomId => req('DELETE', '/broadcasts/' + encodeURIComponent(roomId)),
      broadcasts: () => req('GET', '/broadcasts'),                                                            // [{ id, kind: open｜mine｜ready, room_id, host, mate, script, role, visibility, ends_at }]
      join: id => req('POST', '/rooms/' + id + '/join'),                                                      // 滿 2 人後拒絕。私人房間只有在招募廣播期間才能直接加入
      setVisibility: (id, visibility) => req('PUT', '/rooms/' + id + '/visibility', { visibility }),             // 開始前由房主切換：public｜private
      confirm: (id, on) => req('PUT', '/rooms/' + id + '/confirm', { on }),                                    // 按「準備」時為 true，離開等待畫面時為 false；連線中斷時伺服器也要改回 false。兩人都是 true 才開始
      quit: id => req('POST', '/rooms/' + id + '/quit'),
      enter: (id, as) => req('POST', '/rooms/' + id + '/enter', { as }),                                       // as：player｜spectator；私人房間拒絕觀戰
      solo: (scriptId, resume) => req('POST', '/rooms/solo', { scriptId, resume: resume || '' }),                  // 單人、作者試玩與接續私人進度（resume 是故事編號），有進度時帶 progress。沒有 resume 就是全新的故事
      saveProgress: (roomId, p) => req('PUT', '/rooms/' + roomId + '/progress', p),   // { node, picks, log }，私人房間每一輪自動保存
      sync: (roomId, nodeId, n) => req('POST', '/rooms/' + roomId + '/sync', { nodeId }),   // 回合同步／重連
      choose: (roomId, nodeId, d) => req('POST', '/rooms/' + roomId + '/choice', { nodeId, ...d }),            // d：{ index } 選 AI 的選項，或 { text } 自訂行動。這一輪收齊才回傳 { mine, others, rule }，others 帶同伴的處境 facing、選擇 t 與那邊的劇情 lines；auto 表示由 AI 代選
      answerAway: (roomId, answer) => req('POST', '/rooms/' + roomId + '/away', { answer }),                   // 同伴連續沒有回應時：ai、wait（第二輪），solo、end（第三輪起）。規則見 js/engine/turns.js
      comeBack: roomId => req('POST', '/rooms/' + roomId + '/back'),                                           // 離開的人回來，下一輪接上。回傳 turn
      stayWatch: roomId => req('POST', '/rooms/' + roomId + '/watch'),                                         // 角色死亡、劇本沒有復活環節：留在房間觀戰，位置保留
      advance: roomId => req('POST', '/rooms/' + roomId + '/advance'),                                        // 由 AI 寫下一輪，回傳 { id, round, scene, lines, choices, end, state, book }，book 是狀態、數值與資訊（js/engine/tracks.js 的 view）。失敗時選擇會保留，可以再呼叫一次
      ai: () => req('GET', '/status').then(r => r.ai),                                                        // { ready, reason }
      extendTime: roomId => req('POST', '/rooms/' + roomId + '/clock/extend'),                                 // 每次 60 秒，每輪每位玩家一次；期限由伺服器計算
      startVote: (roomId, d) => req('POST', '/rooms/' + roomId + '/votes', d),                                 // 只有玩家：{ question, options, seconds, applies: choice｜none }
      endVote: roomId => req('POST', '/rooms/' + roomId + '/votes/end'),
      vote: (roomId, voteId, idx) => req('POST', '/rooms/' + roomId + '/votes/' + voteId, { idx }),            // 只有觀戰者
      comment: (roomId, channel, text) => req('POST', '/rooms/' + roomId + '/comments', { channel, text }),    // channel：public｜spectator
      requestTakeover: roomId => req('POST', '/rooms/' + roomId + '/takeover'),
      decideTakeover: (roomId, userId, ok) => req('POST', '/rooms/' + roomId + '/takeover/' + encodeURIComponent(userId), { approve: ok }),   // 只有房主
      leave: roomId => req('POST', '/rooms/' + roomId + '/leave'),
      played: () => req('GET', '/me/played'),   // 開始玩過的劇本，含還沒玩完的：[{ script_id, done, at }]，最近的在前
      history: () => req('GET', '/me/stories'),   // 完成過的故事：[{ id, script_id, end, picks, completed_at }]
      requestEnd: roomId => req('POST', '/rooms/' + roomId + '/end-requests'), cancelEnd: roomId => req('DELETE', '/rooms/' + roomId + '/end-requests'),   // 等對方回覆後回傳 { agreed, by }
      finish: (roomId, ended_by, story) => req('POST', '/rooms/' + roomId + '/finish', Object.assign({ ended_by }, story)),   // player｜ending｜away（同伴沒有回來）｜fallen（角色死亡後退出），回傳完成紀錄與 mate。雙人的 player 必須先經過雙方同意
      saveMemory: (roomId, summary) => req('POST', '/memories', { roomId, summary }),
      memories: () => req('GET', '/memories'),
      removeMemory: id => req('DELETE', '/memories/' + encodeURIComponent(id))
    },
    /* 劇本匹配：與 match（交友配對）是不同模組，分數不共用 */
    playmatch: {
      settings: () => req('GET', '/playmatch/settings'), saveSettings: d => req('PUT', '/playmatch/settings', d),   // { show, profile }，預設都是 true
      scripts: () => req('GET', '/playmatch/scripts'),
      myRecord: () => req('GET', '/playmatch/me/record'),                                                    // { completion: { rate, done, total }｜null, rating: { avg, count }｜null }
      ratePlayer: (sessionId, stars) => req('PUT', '/play-sessions/' + encodeURIComponent(sessionId) + '/partner-rating', { stars }),   // 1–5，只有一起玩到結束的人
      candidates: c => req('POST', '/playmatch/candidates', c),                                                // { scope: one｜many｜any, ids }
      profile: (userId, scriptId) => req('GET', '/playmatch/players/' + encodeURIComponent(userId) + '?script=' + encodeURIComponent(scriptId || '')),   // 只含公開資料。一起玩完的場數還不夠時 card 是 null，lock 見 friends
      scriptsWith: userId => req('GET', '/playmatch/players/' + encodeURIComponent(userId) + '/scripts'),      // 兩個人都有授權的雙人劇本 [{ id, title, done }]，還沒一起玩過的在前
      auto: c => req('POST', '/playmatch/auto', c),   // 只配對也正在找人的玩家，找到就開好房間直接開始：{ status: found｜none｜cancelled, player, room }。room.status 是 playing，兩人的 twin 都是 false
       cancel: () => req('DELETE', '/playmatch/auto'),
      propose: (userId, scriptId) => req('POST', '/playmatch/proposals', { userId, scriptId })                // 推薦玩家：建立私人房間並邀請。對方答應後，兩人各自 confirm 才開始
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
      list: async () => { return (await req('GET', '/chats')).map(c => { kinds[c.id] = c.type; return { ...c, pinned: c.type === 'twin-self', hue: (c.avatar || {}).hue, time: R.ago(c.last_at), preview: R.preview(c.last) }; }); },
      messages: async id => Promise.all((await req('GET', '/chats/' + id + '/messages')).map(m => seen(id, m))),
      send: async (id, msg) => seen(id, await req('POST', '/chats/' + id + '/messages', R.wire(msg))),
      /* 直接上傳檔案內容，回傳圖片 id；訊息列表裡的圖片訊息要帶 url */
      uploadImage: async (id, blob) => {
        const res = await fetch(C.API_BASE_URL + '/chats/' + id + '/images', { method: 'POST', headers: Object.assign({ 'Content-Type': blob.type }, token ? { Authorization: 'Bearer ' + token } : {}), body: blob });
        if (!res.ok) throw new Error('API ' + res.status + ' images'); return (await res.json()).id;
      },
      read: id => req('POST', '/chats/' + id + '/read'),
      twinMode: (id, mode) => req('PUT', '/chats/' + id + '/twin-mode', { mode }),  // watch | assist | takeover | paused，只有個人聊天室有
      leave: id => req('POST', '/chats/' + id + '/leave'),                           // 退出聊天室，72 小時後關閉，回傳 { closing_at }
      twinAll: on => req('PUT', '/chats/twin-mode', { on }),                         // 所有個人聊天室一起改成 watch 或 takeover
      twinWelcome: async () => (await req('POST', '/chats/twin/welcome')).id,        // 新手引導結束後由自己的 Twin 開場
      openWith: name => req('POST', '/chats', { with: name })
    },
    /* 玩完後加朋友：雙方都同意才成為朋友並開啟聊天室。伺服器只認一起玩到結束的完成紀錄。
     * 玩劇本認識的人，要一起玩完 2 場才能看個人卡片（js/engine/mates.js）。看不到是因為場數不夠時，回傳 lock: { left 還差幾場, need }，拒絕時也放在錯誤裡；
     * 對方或劇本作者關閉、封鎖時 lock 是 null，畫面就不會說再玩幾場。聊天列表與朋友邀請的通知也帶 lock */
    friends: {
      mate: sessionId => req('GET', '/play-sessions/' + encodeURIComponent(sessionId) + '/partner'),           // { user_id, name, hue, online, status: none｜sent｜received｜friend｜unavailable, card, lock, unlocked, again }。被拒絕時仍回傳 sent。unlocked 是這一場剛好讓卡片開放時的場數，again 是還能再邀他玩
      add: sessionId => req('POST', '/friends/requests', { session_id: sessionId }),                           // 對方已經邀請我時，直接成為朋友。回傳 { status }
      respond: (userId, accept) => req('POST', '/friends/requests/' + encodeURIComponent(userId), { accept }),   // 略過時不通知對方
      card: (userId, sessionId) => req('GET', '/friends/' + encodeURIComponent(userId) + '/card?session=' + encodeURIComponent(sessionId || ''))   // 只含公開資料；要一起玩過或對方正在邀請我，而且場數夠了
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
  /* 群組聊天暫緩：在同一個地方濾掉，列表、分享對象與聊天室都看不到群組，資料保留 */
  if (!C.GROUP_CHAT) { const list = window.Api.chat.list; window.Api.chat.list = async () => (await list()).filter(c => c.type !== 'group'); }
  window.Api.isMock = !!(C.USE_MOCK && window.MockApi);

  /* 劇本創作與 AI 遊玩（js/engine/）。介面由 ROUTES 產生，伺服器版與瀏覽器版相同。
   * 有 STUDIO_API_URL 或正式後端時呼叫伺服器；都沒有時，引擎直接在瀏覽器執行，資料存在這台裝置，AI 使用開啟者的 Claude */
  /* 清空內容或註銷時，劇本創作與保存的故事也要一起清掉 */
  const onWipe = clear => [['persona', 'deleteAll'], ['auth', 'deleteAccount']].forEach(([k, f]) => { const wipe = window.Api[k][f]; window.Api[k][f] = async () => { await wipe(); await clear(); return { ok: true }; }; });
  const E = window.MeerorEngine, H = E.stories, N = E.notes; let studioStore = null, vault = null, far = null; const remote = C.STUDIO_API_URL || (window.Api.isMock ? '' : C.API_BASE_URL);
  /* 玩家筆記本（js/engine/notes.js）。房間故事（編號 ps 開頭）在操作版存在這台裝置；AI 故事跟著劇本伺服器，沒有伺服器時也存在這台裝置。
   * Api.notes.of(故事編號) 回傳 { list, create, get, save, share, remove, revisions, restore }，權限都在 notes.js 檢查，不在畫面 */
  let near = null; const partyOf = async id => { if (/^ps/.test(id)) return window.Api.shelf.party(id); const l = studioStore ? await studioStore.find('story_players', { story_id: id }) : []; if (!l.length) throw new Error('找不到這個故事'); return { players: l.map(p => ({ user_id: p.user_id, name: p.name })) }; };
  const gone = async id => { if (near) await near.system.wipeStory(id, (await vault.find('story_records', { source_id: id })).map(r => r.owner_id)); };
  /* 作者上傳的封面（js/engine/covers.js）。正式後端存在伺服器；操作版存在這台裝置的 IndexedDB，開 App 時先讀出來，畫面才能直接顯示。
   * 瀏覽器不給用 IndexedDB 時，只在這次開啟期間保留 */
  const coverBlobs = {}, coverDb = (mode, f) => new Promise((ok, no) => { if (typeof indexedDB === 'undefined') return ok(null); let r; try { r = indexedDB.open('meeror.covers', 1); } catch (e) { return no(e); } r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('f', mode), q = f(t.objectStore('f')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { r.result.close(); no(t.error); }; }; });
  const coverDrop = k => { if (coverBlobs[k]) URL.revokeObjectURL(coverBlobs[k]); delete coverBlobs[k]; }, coverFiles = {
    async put(k, bytes, mime) { const b = new Blob([bytes], { type: mime }); try { await coverDb('readwrite', s => s.put(b, k)); } catch (e) { if (e && e.name === 'QuotaExceededError') throw Object.assign(new Error('這台裝置的儲存空間滿了，封面沒有存起來'), { user: true }); console.warn(e && e.message); } coverBlobs[k] = URL.createObjectURL(b); },
    async remove(k) { await coverDb('readwrite', s => s.delete(k)); coverDrop(k); },
    async load() { const keys = await coverDb('readonly', s => s.getAllKeys()) || [], l = keys.length ? await coverDb('readonly', s => s.getAll()) : []; keys.forEach((k, i) => { if (!coverBlobs[k]) coverBlobs[k] = URL.createObjectURL(l[i]); }); },
    async clear() { await coverDb('readwrite', s => s.clear()); Object.keys(coverBlobs).forEach(coverDrop); }
  };
  /* 劇本背景庫（js/engine/scenes.js）。素材後台是另一個頁面（admin/），這裡沒有後台介面。
   * asset_uri 有四種：完整網址（CDN、blob）、/scene-files/…（伺服器上的圖檔）、assets/…（跟著 App 的圖）、file:cv…（作者上傳的封面） */
  const sceneUrl = x => { const u = (x && typeof x === 'object' ? x.asset_uri : x) || '', k = E.covers.keyOf(u); if (k) return coverBlobs[k] || (remote ? remote + '/scene-files/' + k : sceneUrl((x || {}).plain_uri)); return !u || /^(https?|blob|data):/.test(u) ? u : u.startsWith('/scene-files/') ? remote + u : C.ASSET_BASE_URL + u; };
  const share = (api, more) => { window.Api.scenes = { ...api, url: sceneUrl, ...more }; };
  /* 素材庫的音樂（js/engine/music.js）。list 是每個主題現在播哪一首；builtIn 是後端還沒有這個介面時，跟著 App 的那幾首。
   * 跟著 App 的音檔一律從同一個網站讀，不走圖片的 CDN */
  const tune = list => { window.Api.music = { list, builtIn: () => E.music.builtIn(E.scenes.seedVocab().tags.genre), url: t => t.asset_uri.startsWith('/scene-files/') ? remote + t.asset_uri : t.asset_uri }; };
  /* 沒有伺服器時，在同一個網站的後台上傳的圖檔存在這台裝置的 IndexedDB，這裡只讀 */
  const sceneFile = k => new Promise((ok, no) => { const r = indexedDB.open('meeror.scenes', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = r.result.transaction('f').objectStore('f').get(k); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => { r.result.close(); no(q.error); }; }; });
  const blobs = {}, localFiles = { async url(k) { if (!blobs[k]) { const b = await sceneFile(k).catch(e => { console.warn(e.message); return null; }); if (b) blobs[k] = blobs[k] || URL.createObjectURL(b); } return blobs[k] || ''; } };
  /* 示範資料裡的作品只在這台裝置，所以封面也跟著放這裡；劇本伺服器上的劇本（onServer）封面放伺服器 */
  let covers = null, farCover = null; const coverLib = () => covers || (covers = E.covers.create({ store: vault || (vault = E.storeBrowser(localStorage)), files: coverFiles, used: () => window.Api.shelf ? window.Api.shelf.covers() : [] }));
  window.Api.covers = {
    async ready() { if (!window.Api.isMock) return; try { await coverFiles.load(); await coverLib().system.sweep(); } catch (e) { console.warn('封面讀取失敗', e && e.message); } },
    async upload(blob, onServer) { return (farCover && (onServer || !window.Api.isMock) ? await farCover(blob) : await coverLib().upload('me', new Uint8Array(await blob.arrayBuffer()))).cover; }
  };
  if (window.Api.isMock) onWipe(() => coverFiles.clear().catch(e => console.warn(e && e.message)));
  if (!remote) {
    /* 會用到 AI 的模組拿 store，碰不到筆記的資料表；只有筆記本用 vault */
    vault = vault || E.storeBrowser(localStorage); const store = studioStore = N.fence(vault), lib = E.scenes.create({ store, files: localFiles, trial: true }), songs = E.music.create({ scenes: lib }), svc = E.service.create({ store, model: E.llm.local(window), options: { online: false, mode: 'local', scenes: lib.system, music: songs.system, covers: coverLib().system, wiped: async ids => { for (const x of ids) await gone(x); } } });
    /* 還沒有封面時的預設圖只用跟著 App 的圖：後台上傳的圖只在這台裝置 */
    const mine = lib.forUser('me'); share({ ...mine, list: async () => (await mine.list()).filter(a => a.asset_uri.startsWith('assets/')) }, { note: lib.system.note }); tune(songs.forUser('me').list);
    window.Api.studio = svc.forUser('me'); onWipe(() => vault.clear());
  } else {
    let own = null; try { own = localStorage.getItem('meeror.studio.token'); } catch (e) {}
    const session = async () => { const r = await fetch(remote + '/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: C.STUDIO_ACCESS_CODE || '' }) }), d = await r.json(); if (!r.ok) throw Object.assign(new Error(d.error), { user: true }); own = d.token; try { localStorage.setItem('meeror.studio.token', own); } catch (e) {} };
    const call = async (method, path, body, again) => {
      if (C.STUDIO_API_URL && !own) await session(); let r; const file = typeof Blob !== 'undefined' && body instanceof Blob;
      try { r = await fetch(remote + path, { method, headers: { 'Content-Type': file ? body.type : 'application/json', Authorization: 'Bearer ' + (C.STUDIO_API_URL ? own : token) }, body: body === undefined || file ? body : JSON.stringify(body) }); } catch (e) { throw Object.assign(new Error('連不上劇本伺服器，請稍後再試'), { user: true }); }
      if (r.status === 401 && C.STUDIO_API_URL && !again) { own = null; return call(method, path, body, true); }
      const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || '沒有完成，請再試一次'), { user: true, ai: r.status === 503, code: d.code, status: r.status, current: d.current }); return d;
    };
    farCover = b => call('POST', '/covers', b);
    share({ ...Object.fromEntries(E.scenes.ROUTES.map(([m, p, name]) => [name, d => call(m, p, m === 'GET' ? undefined : d || {})])) }); tune(() => call('GET', '/music'));
    far = Object.fromEntries(N.ROUTES.map(([m, p, name]) => [name, (...a) => call(m, p.replace(/:\w+/g, () => encodeURIComponent(a.shift())), m === 'GET' || m === 'DELETE' ? undefined : a[0] || {})]));
    window.Api.studio = Object.fromEntries(E.service.ROUTES.map(([m, p, name]) => [name, (...a) => call(m, p.replace(/:\w+/g, () => encodeURIComponent(a.shift())), m === 'GET' || m === 'DELETE' ? undefined : a[0] || {})]));
  }

  if (window.Api.isMock) { vault = vault || E.storeBrowser(localStorage); near = N.create({ store: vault, hooks: { party: (u, id) => partyOf(id) } }); window.Api.realtime.subscribe('stories', e => { if (e.type === 'gone') gone(e.id).catch(console.error); }); }
  window.Api.notes = { of: sid => { const b = far && !(window.Api.isMock && /^ps/.test(sid)) ? far : near.forUser('me'); return { ...b, list: () => b.list(sid), create: d => b.create(sid, d) }; } };

  /* 我的故事、聊天室的暫存故事與分享（js/engine/stories.js）。正式後端時呼叫伺服器；
   * 操作版在瀏覽器執行：房間裡的故事從模擬後端讀，從創作區開始的 AI 故事從 studio 讀，保存的副本留在這台裝置 */
  if (!window.Api.isMock) window.Api.stories = Object.fromEntries(H.ROUTES.map(([m, p, name]) => [name, (...a) => req(m, p.replace(/:\w+/g, () => encodeURIComponent(a.shift())), m === 'GET' || m === 'DELETE' ? undefined : a[0] || {})]));
  else {
    const store = studioStore || N.fence(E.storeBrowser(localStorage)), shelf = window.Api.shelf, studio = window.Api.studio;
    const lib = H.create({ store, hooks: {
      snapshot: async (u, d) => { if (d.kind !== 'ai') return shelf.snapshot(d.id); const v = await studio.story(d.id), w = await window.Api.scripts.get(v.script_id).catch(() => null); return H.fromAI(v, { summary: w && w.desc, cover: w && w.cover }); },
      shelf: async () => (await shelf.rows()).concat((await studio.myStories().catch(e => { console.warn(e.message); return []; })).map(x => ({ ...x, kind: 'ai', room_id: null, closing_at: null }))).sort((a, b) => a.updated_at < b.updated_at ? 1 : -1),
      canShare: (u, id) => shelf.canShare(id), member: (u, id) => shelf.member(id),
      removed: async (u, id) => { if (near && !(await partyOf(id).catch(() => null))) await near.system.wipeMine(id, u); }
    } });
    window.Api.stories = { ...lib.forUser('me'), discard: id => shelf.discard(id) };
    window.Api.realtime.subscribe('chats', e => { if (e.type === 'gone') lib.system.renameMate('me', e.was, e.name).catch(console.error); if (e.type === 'closed') lib.system.roomClosed(e.room_id).catch(console.error); });
    /* 註冊新帳號時，模擬資料會重來，前一位使用者保存的故事也要一起清掉 */
    const signup = window.Api.auth.signup; window.Api.auth.signup = async d => { const r = await signup(d); for (const x of await lib.api.list('me')) await lib.api.remove('me', x.id); return r; };
    if (!studioStore) onWipe(() => vault && vault.clear());
  }

  /* 劇集（js/engine/series.js）。正式後端時呼叫伺服器；操作版存在這台裝置，示範的劇集與其他作者的回覆在 js/mock/series.js。
   * 示範資料裡的作品只在這台裝置，所以劇集也跟著放這裡；製作中的草稿從 studio 讀 */
  const Q = E.series; if (!window.Api.isMock) window.Api.series = Object.fromEntries(Q.ROUTES.map(([m, p, name]) => [name, (...a) => req(m, p.replace(/:\w+/g, () => encodeURIComponent(a.shift())), m === 'GET' || m === 'DELETE' ? undefined : a[0] || {})]));
  else {
    const store = studioStore || N.fence(vault || (vault = E.storeBrowser(localStorage))), host = window.Api.seriesHost, sc = E.schema;
    const draft = async id => { const d = await window.Api.studio.get(id).catch(() => null); return d && { id: d.id, owner_id: 'me', title: d.basic.title || '還沒命名的劇本', status: d.status === 'editing' ? 'editing' : 'draft', listed: false, share: false, play: false, card: { id: d.id, title: d.basic.title, cover: d.basic.cover, theme: d.basic.theme, tags: d.basic.tags, mode: sc.isDuo(d) ? '雙人' : '單人' } }; };
    const lib = Q.create({ store, hooks: { script: async (u, id) => await host.script(u, id) || (u === 'me' ? draft(id) : null), name: host.name, blocked: host.blocked, ownsCover: (u, c) => coverLib().system.owns(u, c) } });
    window.Api.series = window.MOCK_SERIES({ lib, store, host, emit: host.emit }).wrap(lib.forUser('me'));
    /* 刪掉的草稿從劇集移出；對方註銷時，他的劇集也消失；註冊新帳號時，前一位使用者的劇集一起清掉 */
    [[window.Api.studio, 'remove'], [window.Api.scripts, 'removeDraft']].forEach(([o, k]) => { const f = o[k]; o[k] = async id => { const r = await f(id); await lib.system.scriptGone(id); return r; }; });
    window.Api.realtime.subscribe('authors', e => { if (e.type === 'gone') lib.system.wipeUser(e.user_id).catch(console.error); });
    const signup = window.Api.auth.signup; window.Api.auth.signup = async d => { const r = await signup(d); for (const s of await store.find('series', {})) await lib.system.wipeUser(s.owner_id); return r; };
  }
  /* 劇集的邀請與結果放進通知，所有讀通知的地方都一起看得到。排在朋友邀請與快關閉的聊天室後面，其他通知前面 */
  const notes = window.Api.home.notifications; window.Api.home.notifications = async () => { const [l, x] = await Promise.all([notes(), window.Api.series.inbox().catch(e => { console.warn(e.message); return { invites: [], answers: [] }; })]); const first = n => n.friend || n.chat; return l.filter(first).concat(x.invites.map(i => ({ series: { invite: i } })), x.answers.map(a => ({ series: { answer: a } })), l.filter(n => !first(n))); };
})();
