/* =====================================================================
 * 鏡伴 Meeror｜我的故事、聊天室的暫存故事、下載與分享的畫面
 * ---------------------------------------------------------------------
 * 規則在 js/engine/stories.js，這裡只負責顯示與操作。
 *   mystories 我的故事列表、sread 閱讀（自己的、暫存的、別人分享的）。
 *   故事分享（story）和劇本邀請（invite）是兩種訊息：前者只能閱讀，後者接受後是全新的故事。
 * ===================================================================== */
window.MEEROR_STORIES = function (C) {
  const { API, S, V, VIEWS, SHEETS, A, $, esc, ic, img, av, TIPS, qm, coverUrl, scriptById, ensureScript, subTop, toast, failToast, render, renderSheet, go, openChat, copy, brandMark, storyCard, canRich, M, BOOK, TH, shelf } = C, T = window.MeerorEngine.stories, X = API.stories;
  const kept = {}, load = l => Promise.all([...new Set(l.map(x => x.script_id))].map(id => ensureScript(id))), th = id => `<span class="th">${img(coverUrl(scriptById(id)), '')}</span>`;
  const day = T.dateText, left = at => `<b data-close="${esc(at)}">${T.leftText(at)}</b>`;
  const state = x => x.status === 'waiting' ? '等待加入' : x.status === 'playing' ? `第 ${x.kind === 'tree' ? x.round + 1 : x.round} 輪` : x.end ? '結局：' + x.end : '已經結束';
  const sheet = s => { V.sheet = s; renderSheet(); }, attempt = f => async (...a) => { try { return await f(...a); } catch (e) { failToast(e); } };
  setInterval(() => document.querySelectorAll('[data-close]').forEach(el => { const t = T.leftText(el.dataset.close); if (el.textContent !== t) el.textContent = t; }), 20000);

  /* ---------- 下載：在 Claude 的頁面裡要由 claude 提供存檔，其他環境用瀏覽器下載 ---------- */
  let saver = null; if (window.claude && window.claude.use) Promise.resolve(window.claude.use('downloads')).then(d => { saver = d; }, () => {});
  async function download(r) {
    if (window.claude && window.claude.use) { if (!saver) { sheet({ k: 'stText', text: r.text }); return; } try { await saver.save({ filename: r.file, data: new Blob(['\ufeff' + r.text], { type: 'text/plain' }) }); toast('已交給瀏覽器存檔'); } catch (e) { console.warn(e); sheet({ k: 'stText', text: r.text }); } return; }
    const url = URL.createObjectURL(new Blob(['\ufeff' + r.text], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a'); a.href = url; a.download = r.file; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); toast('已下載故事檔案');
  }
  SHEETS.stText = s => `<h3>沒有存成檔案</h3><p class="small mute">這個環境不能下載，或你取消了存檔。可以複製全文貼到其他地方。</p><pre class="prompt" style="max-height:40vh;overflow:auto;white-space:pre-wrap">${esc(s.text)}</pre><button class="btn block" style="margin-top:12px" data-a="skCopy">${ic('copy')}複製全文</button>`;
  A.skCopy = () => copy(V.sheet.text);

  /* ---------- 保存 ---------- */
  const save = async (kind, id) => { const r = await X.save({ kind, id }); kept[id] = r.id; return r; };
  /* 結束並保存：不用再按一次。沒存成功也不影響結束，結算頁還能自己保存 */
  const keep = async (kind, id) => { try { return await save(kind, id); } catch (e) { console.warn(e.message); return null; } };
  A.skKeep = attempt(async v => { const [kind, id] = v.split('|'); await save(kind, id); toast('已保存到我的故事'); if (C.keepMemory) await C.keepMemory(id); await reload(); if (V.sheet && V.sheet.k === 'skItem') V.sheet = null; render(); });
  A.skDown = attempt(async v => { const [kind, id] = v.split('|'); await download(kind === 'rec' ? await X.get(id) : await X.peek({ kind, id })); });
  /* 結算頁與 AI 故事結束時的保存區 */
  function keepBox(id, kind = 'tree') {
    if (!id) return ''; const rec = kept[id];
    return `<div class="skbox"><div class="row">${rec ? `<button class="btn sm grow" data-a="srOpen" data-v="${esc(rec)}">${ic('book')}閱讀與分享</button>` : `<button class="btn sm grow" data-a="skKeep" data-v="${kind}|${esc(id)}">${ic('star')}保存故事</button>`}<button class="btn sm ghost grow" data-a="skDown" data-v="${kind}|${esc(id)}">${ic('import')}下載</button></div></div>`;
  }

  /* ---------- 聊天室：暫存的故事與關閉倒數 ---------- */
  async function loadChat(c) { if (!c || c.meta.type !== 'human') return; try { const l = await X.inRoom(c.meta.id); await load(l); c.stories = l; } catch (e) { console.warn(e.message); } }
  async function reload() { if (V.route === 'chatroom') await loadChat(V.chat); if (['mystories', 'scripts'].includes(V.route)) await fill(); }
  /* 有人退出：關閉倒數與還沒保存的故事 */
  const closing = c => {
    const l = c.stories || [], at = c.meta.closing_at, un = l.filter(x => x.status !== 'waiting' && (!x.record_id || x.stale));
    return at ? `<div class="skclose" role="status"><p><b>${c.meta.gone ? '對方已註銷帳號' : c.meta.left_by === 'me' ? '你已退出' : esc(c.meta.name) + '已退出'}，聊天室還有 ${left(at)}關閉</b><span>關閉後，聊天內容和沒保存的故事都會刪除。${un.length ? `還有 ${un.length} 個故事沒保存。` : l.length ? '故事都保存好了。' : ''}</span></p>${un.length ? '<button class="btn sm" data-a="skAll">全部保存</button>' : ''}</div>` : '';
  };
  /* 標題下面那一行（js/chat-bar.js）中間的故事：先放最近玩、還在進行的，再來是等人加入的，都結束了就放最近結束的（清單本來就照時間排，等人加入的在最前面）。
     +幾個只算其他進行中的：等人加入的還沒開始，結束的點開才看得到。還有別的故事時有小箭頭，點了列出全部；只有一個時直接打開 */
  const okay = x => x.record_id && !x.stale;
  const chip = c => {
    const l = c.stories || [], x = l.find(y => y.status === 'playing') || l[0], n = l.length; if (!x) return ''; const more = l.filter(y => y !== x && y.status === 'playing').length;
    return `<button ${n > 1 ? 'data-a="skList" aria-haspopup="dialog"' : `data-a="skItem" data-v="${esc(x.id)}"`} aria-label="${esc(x.title)}，${esc(state(x))}${okay(x) ? '，已保存' : ''}${more ? `。另外還有 ${more} 個進行中` : ''}${n > 1 ? `。看這個聊天室的全部 ${n} 個故事` : ''}"><span><span class="th">${img(coverUrl(scriptById(x.script_id)), '')}${more ? `<em>+${more}</em>` : ''}</span><span class="cb-t"><b>${esc(x.title)}</b><small>${esc(state(x))}${okay(x) ? `<i class="skok">${ic('starf')}</i>` : ''}</small></span>${n > 1 ? ic('down') : ''}</span></button>`;
  };
  A.skList = () => sheet({ k: 'skList' });
  SHEETS.skList = () => `<h3>這個聊天室的故事</h3><div class="stack" style="margin-top:10px">${((V.chat || {}).stories || []).map(x => `<button class="srow" data-a="skItem" data-v="${esc(x.id)}">${th(x.script_id)}<span class="grow"><b>${esc(x.title)}</b><span class="small mute">${esc(state(x))}${okay(x) ? '・已保存' : ''}</span></span>${ic('chev')}</button>`).join('')}</div>`;
  A.skAll = attempt(async () => { const c = V.chat, l = c.stories.filter(x => x.status !== 'waiting' && (!x.record_id || x.stale)); for (const x of l) await save(x.kind, x.id); await loadChat(c); render(); toast(`已保存 ${l.length} 個故事`); });
  const find = id => [].concat((V.chat || {}).stories || [], (V.mine || {}).temp || []).find(x => x.id === id);
  A.skItem = id => { const x = find(id); if (x) sheet({ k: 'skItem', x }); };
  SHEETS.skItem = s => {
    const x = s.x, v = esc(x.kind + '|' + x.id), closing = !!x.closing_at, ok = x.record_id && !x.stale;
    return `<h3>${esc(x.title)}</h3><p class="small mute">${x.mate ? '和' + esc(x.mate) + '・' : ''}${esc(state(x))}${closing ? `・聊天室還有 ${left(x.closing_at)}關閉` : ''}</p><div class="stack" style="margin-top:14px">
      ${x.status === 'playing' && !closing ? `<button class="btn block" data-a="${x.kind === 'ai' ? 'stResume' : 'startRoom'}" data-v="${x.kind === 'ai' ? esc(x.id) : esc(x.script_id) + '|player|' + esc(x.id)}">${ic('play')}接著玩</button>` : ''}
      ${ok ? '' : `<button class="btn ${x.status === 'playing' && !closing ? 'ghost' : ''} block" data-a="skKeep" data-v="${v}">${ic('star')}${x.stale ? '更新保存的內容' : '保存到我的故事'}</button>`}
      <div class="row pair">${ok ? `<button class="btn ghost grow" data-a="srOpen" data-v="${esc(x.record_id)}">${ic('book')}閱讀與分享</button>` : `<button class="btn ghost grow" data-a="srTemp" data-v="${v}">${ic('book')}先閱讀</button>`}<button class="btn ghost grow" data-a="skDown" data-v="${v}">${ic('import')}下載</button></div>
      ${x.status === 'completed' && x.kind === 'tree' && !ok && X.discard ? `<button class="btn danger block" data-a="skDropAsk">刪除這個故事</button>` : ''}</div>
      ${ok ? '<p class="note" style="margin-top:10px">已保存到我的故事。</p>' : `<p class="note" style="margin-top:10px">${x.room_id ? '故事暫存在聊天室，不會自動永久保存。' : '還沒有保存到我的故事。'}</p>`}`;
  };
  A.skDropAsk = () => sheet({ k: 'skDrop', x: V.sheet.x });
  SHEETS.skDrop = s => `<h3>刪除這個故事？</h3><p class="small">《${esc(s.x.title)}》這一次的內容會刪除，不能復原。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="skDrop">刪除</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
  A.skDrop = attempt(async () => { await X.discard(V.sheet.x.id); V.sheet = null; await reload(); render(); toast('已刪除'); });

  /* 退出 */
  const leaveBtns = s => { const c = V.chat && V.chat.meta; return !c || s.blocked || c.closing_at ? '' : `<button class="btn ghost block" data-a="skLeaveAsk">${ic('back')}退出聊天室</button>${API.isMock ? '<button class="btn line block" data-a="skSimLeave">測試用：讓對方退出</button><button class="btn line block" data-a="skSimGone">測試用：讓對方註銷帳號</button>' : ''}`; };
  A.skLeaveAsk = attempt(async () => { await loadChat(V.chat); sheet({ k: 'skLeave', n: (V.chat.stories || []).filter(x => !x.record_id || x.stale).length }); });
  SHEETS.skLeave = s => `<h3>退出和${esc(V.chat.meta.name)}的聊天室？</h3><p class="small">退出後，雙方都不能再傳訊息或繼續一起玩。聊天室會在 ${T.CLOSE_HOURS} 小時後關閉，聊天內容和沒保存的故事都會刪除。</p>${s.n ? `<p class="small" style="margin-top:8px"><b>還有 ${s.n} 個故事沒有保存</b>，關閉前都可以保存或下載。</p>` : ''}<p class="note" style="margin-top:8px">退出後不能取消。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="skLeave">確定退出</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
  A.skLeave = attempt(async () => { await API.chat.leave(V.chat.meta.id); });
  A.skSimGone = attempt(async () => { await API.chat.simulateGone(V.chat.meta.id); await C.PLAY.refreshMates(); });
  A.skSimLeave = attempt(async () => { await API.chat.simulateLeave(V.chat.meta.id); });
  /* 聊天室開始倒數或已經關閉。在 API 呼叫之後由推播通知，沒有推播時由列表更新 */
  async function onRoom(e) {
    const c = V.chat; if (!c) return; if (e.type === 'closed') { toast('這個聊天室已經關閉'); if (V.route === 'chatroom') go('chat'); return; }
    Object.assign(c.meta, { closing_at: e.closing_at, left_by: e.left_by }); c.typing = false; c.tray = ''; V.sheet = null; [S.chats, S.notes, S.cont] = await Promise.all([API.chat.list(), API.home.notifications(), API.home.continueStories()]); V.notesSeen = false; await loadChat(c); if (V.chat === c) { c.meta = S.chats.find(x => x.id === c.meta.id) || c.meta; if (c.meta.gone) c.msgs = await API.chat.messages(c.meta.id); render(); }
  }
  const rowNote = c => c.closing_at ? `<span class="skleft">還有 ${left(c.closing_at)}關閉，記得保存故事</span>` : '';

  /* 遊玩中換到同一個聊天室的其他故事 */
  A.rsSwitch = attempt(async () => { const R = V.room, c = S.chats.find(x => x.type === 'human' && x.name === R.partner.name), l = c ? (await X.inRoom(c.id)).filter(x => x.status === 'playing' && x.id !== R.sid) : []; await load(l); sheet({ k: 'rsSwitch', l, name: R.partner.name }); });
  SHEETS.rsSwitch = s => `<h3>和${esc(s.name)}的其他故事</h3>${s.l.length ? `<p class="small mute">目前這個故事會保留進度，每個故事的選擇各自分開。</p><div class="stack" style="margin-top:10px">${s.l.map(x => `<button class="srow" data-a="startRoom" data-v="${esc(x.script_id)}|player|${esc(x.id)}">${th(x.script_id)}<span class="grow"><b>${esc(x.title)}</b><span class="small mute">${esc(state(x))}</span></span>${ic('chev')}</button>`).join('')}</div>` : '<p class="mute" style="margin-top:8px">沒有其他進行中的故事。可以在聊天室邀請對方玩另一部劇本。</p>'}`;

  /* ---------- 我的故事 ---------- */
  TIPS.mystories = ['我的故事', '聊天室裡的故事是暫存的，不會自動永久保存。', `有人退出聊天室 ${T.CLOSE_HOURS} 小時後，沒保存的故事會刪除。`, '保存後不受聊天室關閉影響，可以重讀、下載和分享。'];
  const MINE = ['mystories', 'sread'];
  async function fill() { const [list, temp] = await Promise.all([X.list(), X.unsaved()]); await load(list.concat(temp)); if (!S.user) return; V.mine = Object.assign(V.mine || {}, { list, temp }); list.forEach(r => { kept[r.source_id] = r.id; }); }
  A.myStories = attempt(async () => { const from = MINE.includes(V.route) ? (V.mine || {}).from : V.route === 'chatroom' ? 'chat' : ['room', 'aistory', 'summary'].includes(V.route) ? 'scripts' : V.route; await fill(); V.mine.from = from; V.sheet = null; go('mystories'); $('#view').scrollTop = 0; });
  A.myBack = () => go((V.mine || {}).from || 'home');
  const tempRow = x => `<button class="recr" data-a="skItem" data-v="${esc(x.id)}">${th(x.script_id)}<span class="grow"><b>${esc(x.title)}</b><small>${x.mate ? '和' + esc(x.mate) + '・' : ''}${esc(state(x))}${x.stale ? '・有新進度' : ''}</small>${x.closing_at ? `<span class="skleft">還有 ${left(x.closing_at)}關閉</span>` : ''}</span>${ic('chev')}</button>`;
  const savedRow = r => `<button class="recr" data-a="srOpen" data-v="${esc(r.id)}">${th(r.script_id)}<span class="grow"><b>${esc(r.title)}</b><small>${r.mates.length ? '和' + esc(r.mates.map(window.MeerorEngine.schema.shortName).join('、')) + '・' : ''}${esc(T.endText(r))}</small><small>${day(r.played_at)}・${r.rounds} 輪</small></span>${ic('chev')}</button>`;
  VIEWS.mystories = () => {
    const M = V.mine; if (!M) return `<div class="lib">${subTop('我的故事', 'data-a="go" data-v="home"')}</div>`;
    return `<div class="lib">${subTop('我的故事', 'data-a="myBack"', qm('mystories'))}<div class="pad skmine">
      ${M.temp.length ? `<h2>還沒保存</h2>${M.temp.map(tempRow).join('')}` : ''}
      <h2>已保存</h2>${M.list.map(savedRow).join('') || '<div class="empty"><p>玩完一部劇本後，按「保存故事」就會放在這裡。</p><button class="btn sm glass" data-a="toLib">去劇本庫看看</button></div>'}</div></div>`;
  };

  /* ---------- 劇本庫裡的故事：只有自己的，別人看不到 ----------
     跟著劇本庫的篩選走（shelf，在 js/app.js）。rail 是一排，found 是搜尋結果，only 是只看故事時的整頁清單，和「我的故事」一樣分還沒保存與已保存 */
  const RAIL = 10, when = x => x.played_at || x.updated_at || '';
  /* 進劇本庫時重新讀一次，內容有變才重畫。讀不到時只有「故事」這一種會說明，其他照常 */
  const sync = async () => { const sig = () => JSON.stringify([V.mine && [V.mine.temp, V.mine.list], !!V.mineBad]), was = sig(); try { await fill(); V.mineBad = false; } catch (e) { console.warn(e.message); V.mineBad = true; } if (V.route === 'scripts' && sig() !== was) render(); };
  const hits = (l, q) => shelf.stories(l || []).filter(x => !q || [x.title, x.end, x.ending, x.mate, ...(x.mates || []), ...TH.all(scriptById(x.script_id))].some(t => t && t.includes(q)));
  /* 保存過又有新進度的同一個故事只算一個，用比較新的那一份 */
  const both = q => { const M = V.mine || {}, temp = hits(M.temp, q), ids = new Set(temp.map(x => x.id)); return temp.concat(hits(M.list, q).filter(r => !ids.has(r.source_id))).sort((a, b) => when(a) < when(b) ? 1 : -1); };
  const card = x => { const sub = x.source_id ? T.endText(x) : `${state(x)}・${x.stale ? '有新進度' : '還沒保存'}`; return `<button class="mini-cover" data-a="${x.source_id ? 'srOpen' : 'skItem'}" data-v="${esc(x.id)}" aria-label="我的故事：${esc(x.title)}，${esc(sub)}"><span class="im">${img(coverUrl(scriptById(x.script_id)), '')}</span><span class="tx"><b>${esc(x.title)}</b><small>${esc(sub)}</small></span></button>`; };
  const rail = () => { const l = shelf.on('story') ? both('') : []; return l.length ? `<div class="sec"><h2>我的故事</h2></div><div class="hscroll rail" data-keep="libstories">${l.slice(0, RAIL).map(card).join('')}</div>` : ''; };
  const found = q => { const l = both(q); return l.length ? `<p class="note lcount skfound" role="status">找到 ${l.length} 個你的故事</p><div class="lgrid">${l.map(card).join('')}</div>` : ''; };
  const only = (q, clear) => {
    const M = V.mine, say = (t, more) => `<div class="empty" style="color:var(--dmute)"><p>${t}</p>${more || ''}</div>`; if (!M) return V.mineBad ? say('現在讀不到你的故事', '<button class="btn sm glass" data-a="skReload">再試一次</button>') : say('正在讀取你的故事');
    if (!M.temp.length && !M.list.length) return say('還沒有故事。玩完一部劇本後，按「保存故事」就會放在這裡。', '<button class="btn sm glass" data-a="toLib">去找劇本玩</button>');
    const temp = hits(M.temp, q), list = hits(M.list, q); if (!temp.length && !list.length) return say('沒有符合的故事', shelf.why('主題和標籤看的是故事來自哪一部劇本，人數看那一次是幾個人玩。') + clear);
    return `<p class="note lcount" role="status">${q ? '找到 ' : ''}${both(q).length} 個故事${V.stab === 'fav' ? '，來自你收藏的劇本' : ''}，只有你看得到</p><div class="pad skmine sklib">${temp.length ? `<h2>還沒保存</h2>${temp.map(tempRow).join('')}` : ''}${list.length ? `<h2>已保存</h2>${list.map(savedRow).join('')}` : ''}</div>`;
  };
  A.skReload = () => { V.mineBad = false; render(); return sync(); };

  /* ---------- 閱讀 ---------- */
  async function read(d, el) {
    const s = await ensureScript(d.r.script_id), box = el && el.closest('.recr,.scard,.inv,.mini-cover'), at = M.pick(box && box.querySelector('.th,.im')), url = at ? at.url : coverUrl(s);
    return BOOK.open(url && { url, rect: at && at.rect }, { title: d.r.title, text: d.r.summary }, () => shown(d));
  }
  /* 封面翻開後換成閱讀頁 */
  function shown(d) { const from = V.route === 'sread' ? V.sr.from : V.route === 'mystories' || V.route === 'chatroom' ? V.route : ['summary', 'aistory', 'room'].includes(V.route) ? 'mystories' : V.route; V.sr = { from, chat: V.route === 'chatroom' ? V.chat.meta.id : (V.sr || {}).chat, ...d }; V.sheet = null; go('sread'); C.freshRoute(); const me = V.sr, sid = me.r.source_id || ''; if (sid && ['mine', 'temp'].includes(me.mode)) API.notes.of(sid).list().then(l => { me.notes = l.mine; if (V.sr === me && me.notes.length) render(); }, () => {}); }   // 自己留著的筆記；沒有就不顯示
  A.srOpen = attempt(async (id, el) => read({ mode: 'mine', r: await X.get(id) }, el));
  A.srTemp = attempt(async (v, el) => { const [kind, id] = v.split('|'); return read({ mode: 'temp', v, r: await X.peek({ kind, id }) }, el); });
  A.srShared = attempt(async (token, el) => read({ mode: 'shared', r: await X.open(token) }, el));
  A.srBack = () => { const f = V.sr.from; if (V.sr.back) { V.sr = V.sr.back; C.freshRoute(); return render(); } if (f === 'mystories') return A.myStories(); if (f === 'chatroom') return S.chats.some(c => c.id === V.sr.chat) ? openChat(V.sr.chat) : go('chat'); go(f === 'sread' ? 'home' : f); };
  const para = t => String(t).split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
  const body = (r, own) => { let n = 0; return r.content.map(c => { const h = c.r !== n && (n = c.r) ? `<h4 class="skround">第 ${n} 輪</h4>` : '';
    return h + (c.k === 'npc' || c.k === 'mate_say' ? `<p class="say"><b>${esc(c.who)}</b>${esc(c.t)}</p>` : c.k === 'mine' ? `<p class="skpick"><b>${own ? c.auto ? 'AI 替你選擇' : '你的選擇' : '分享者的選擇'}</b>${esc(c.t)}</p>` : c.k === 'mate' ? `<p class="skpick"><b>${c.auto ? `AI 替${esc(String(c.who).split('・')[0])}選擇` : `${esc(String(c.who).split('・')[0])}的選擇`}</b>${esc(c.t)}</p>` : c.k === 'away' ? `<p class="skaway"><b>${esc(String(c.who).split('・')[0])}那邊</b>${esc(c.t)}</p>` : c.k === 'rule' || c.k === 'note' ? `<p class="note">${esc(c.t)}</p>` : para(c.t)); }).join(''); };
  VIEWS.sread = () => {
    const d = V.sr; if (!d) return `<div class="lib">${subTop('故事', 'data-a="myStories"')}</div>`; const r = d.r, own = d.mode === 'mine' || d.mode === 'temp', shared = !own;
    return `<div class="lib longread">${subTop(d.mode === 'preview' ? '分享後別人看到的樣子' : shared ? '分享的故事' : '我的故事', 'data-a="srBack"', C.readBtn + (d.mode === 'mine' ? `<button class="ibtn" data-a="srMore" aria-label="更多">${ic('more')}</button>` : ''))}
      <article class="pad skread"><div class="skcover">${img(coverUrl(scriptById(r.script_id)), '')}</div><h1>${esc(r.title)}</h1><p class="note">${[own ? r.mates.length ? '和' + r.mates.map(window.MeerorEngine.schema.shortName).join('、') + '一起玩' : '單人故事' : r.mode === 'duo' ? '雙人故事' : '單人故事', `${r.rounds} 輪`, own ? day(r.played_at) : ''].filter(Boolean).map(esc).join('・')}</p>
      ${r.summary ? `<p class="sksum">${esc(r.summary)}</p>` : ''}
      ${own ? `<div class="row skact">${d.mode === 'mine' ? `<button class="btn sm grow" data-a="srShare">${ic('send')}分享</button><button class="btn sm ghost grow" data-a="skDown" data-v="rec|${esc(r.id)}">${ic('import')}下載</button>` : `<button class="btn sm grow" data-a="skKeep" data-v="${esc(d.v)}">${ic('star')}保存故事</button><button class="btn sm ghost grow" data-a="skDown" data-v="${esc(d.v)}">${ic('import')}下載</button>`}</div>` : ''}
      <div class="asbeats">${body(r, own)}</div>
      ${own && d.notes && d.notes.length ? `<h4 class="skround">你的筆記</h4>${d.notes.map(n => `<article class="ldinfo"><header><b>${esc(n.title || '筆記')}</b></header><p>${esc(n.content).replace(/\n/g, '<br>')}</p></article>`).join('')}<p class="note">只有你看得到，不會跟著分享或下載。</p>` : ''}
      ${r.cut ? '<p class="stnote">之後的劇情是回應兩個人的選擇寫成的，為了不透露同伴做了什麼，這裡只放開場。</p>' : ''}
      ${shared && r.picks && r.cut && r.picks.length ? `<h4 class="skround">分享者的選擇</h4><ol class="spk">${r.picks.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
      <div class="skend"><span>${r.status === 'playing' ? '' : '結局'}</span><h2>${esc(r.ending || T.endText(r))}</h2>${r.ending_note ? para(r.ending_note) : ''}</div>
      ${d.mode === 'shared' ? `<button class="btn block" data-a="openScript" data-v="${esc(r.script_id)}">看這部劇本</button><p class="note" style="margin-top:8px">這裡只能閱讀。想玩的話，會從頭開始一個屬於你的故事。</p>` : ''}${shared ? brandMark() : ''}</article></div>`;
  };
  A.srMore = () => sheet({ k: 'srMore' });
  SHEETS.srMore = () => `<h3>${esc(V.sr.r.title)}</h3><div class="stack" style="margin-top:12px"><button class="btn danger block" data-a="sheet" data-v="srDel">從我的故事刪除</button></div>`;
  SHEETS.srDel = () => `<h3>刪除這個保存的故事？</h3><p class="small">刪除後不能復原，已經分享出去的閱讀連結也會失效。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="srDel">刪除</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
  A.srDel = attempt(async () => { const r = V.sr.r; await X.remove(r.id); delete kept[r.source_id]; if (V.sr.from === 'scripts') { await fill(); go('scripts'); } else await A.myStories(); toast('已刪除'); });

  /* ---------- 分享：故事卡片、閱讀連結、體驗邀請 ---------- */
  const url = l => location.href.split('#')[0] + '#story=' + l.id, sw = (t, d, on, a, off) => `<div class="row between skrow"><span><b>${t}</b><br><span class="small mute">${d}</span></span><button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${t}" data-a="${a}" ${off ? 'disabled' : ''}></button></div>`;
  A.srShare = () => { const l = V.sr.r.link; sheet({ k: 'srShare', picks: l ? !!l.picks : false }); };
  SHEETS.srShare = s => {
    const r = V.sr.r, w = scriptById(r.script_id), has = r.content.some(c => c.k === 'mine');
    return `<h3>分享這個故事</h3>
      <button class="srow" data-a="srChats"><i class="skic">${ic('chat')}</i><span class="grow"><b>傳到聊天室</b><span class="small mute">封面、名稱、摘要和結局的故事卡片</span></span>${ic('chev')}</button>
      ${w.id && w.rights && w.rights.play && w.publication_status !== 'draft' ? `<button class="srow" data-a="sheet" data-v="shareScript" data-x="${esc(w.id)}"><i class="skic">${ic('clap')}</i><span class="grow"><b>邀請朋友體驗</b><span class="small mute">對方接受後從頭開始新的故事，不會進入這一段</span></span>${ic('chev')}</button>` : ''}
      ${r.can_share ? `${sw('閱讀連結', '拿到連結的人只能閱讀，不能體驗或衍生', r.link, 'srLink')}${r.link ? `<input class="inp" readonly value="${esc(url(r.link))}" aria-label="閱讀連結"><button class="btn sm ghost block" style="margin-top:8px" data-a="srCopy">${ic('copy')}複製連結</button>` : ''}${has ? sw('附上我的選擇', r.mode === 'duo' ? '和最後結果不同的選擇不會顯示' : '會顯示你每一輪選了什麼', s.picks, 'srPicks') : ''}
      <button class="btn line block" style="margin-top:8px" data-a="srPreview">預覽別人看到的樣子</button>` : '<p class="note" style="margin-top:12px">這部劇本的授權目前不允許公開分享內容，所以不能建立閱讀連結。你仍然可以閱讀、下載和傳故事卡片。</p>'}
      ${r.chat_links.length ? `<h4 class="qh">已經傳到聊天室的全文</h4>${r.chat_links.map(l => `<div class="row between skrow"><span class="small">${esc((S.chats.find(c => c.id === l.room_id) || { name: '聊天室' }).name)}・${day(l.created_at)}</span><button class="btn sm line" data-a="srStop" data-v="${esc(l.id)}">停止分享</button></div>`).join('')}` : ''}
      <p class="note" style="margin-top:10px">${r.mode === 'duo' ? '不會附上同伴的名字或選擇。' : ''}${API.isMock ? '原型的連結只能在這台裝置打開。' : ''}</p>`;
  };
  A.srLink = attempt(async () => { const on = !V.sr.r.link; V.sr.r = await X.setLink(V.sr.r.id, { on, picks: V.sheet.picks }); renderSheet(); toast(on ? '已建立閱讀連結' : '連結已失效'); });
  A.srPicks = attempt(async () => { V.sheet.picks = !V.sheet.picks; if (V.sr.r.link) V.sr.r = await X.setLink(V.sr.r.id, { on: true, picks: V.sheet.picks }); renderSheet(); });
  A.srCopy = () => copy(url(V.sr.r.link));
  A.srStop = attempt(async id => { await X.stopLink(id); V.sr.r = await X.get(V.sr.r.id); renderSheet(); toast('已停止分享'); });
  A.srPreview = attempt(async () => { const r = await X.preview(V.sr.r.id, { picks: V.sheet.picks }); V.sr = { mode: 'preview', r, from: V.sr.from, chat: V.sr.chat, back: V.sr }; V.sheet = null; C.freshRoute(); render(); });
  A.srChats = () => sheet({ k: 'srChats' });
  SHEETS.srChats = () => { const l = S.chats.filter(c => c.type === 'human' && !c.closing_at && !c.flower); return `<h3>傳到哪個聊天室？</h3>${l.length ? `<div class="stack">${l.map(c => `<button class="srow" data-a="srTo" data-v="${esc(c.id)}" ${canRich(c) ? '' : 'disabled'}>${av(c.name, c.hue, 44)}<span class="grow"><b>${esc(c.name)}</b>${canRich(c) ? '' : '<span class="small mute">先在聊天室切換到「真人接管」</span>'}</span>${ic('chev')}</button>`).join('')}</div>` : '<p class="mute">還沒有可以傳送的聊天室。</p>'}`; };
  A.srTo = attempt(async id => { const one = pickOf(V.sr.r); V.sheet = null; await openChat(id); sheet({ k: 'storySend', one, picks: false, read: false }); });

  /* 聊天室「＋」裡的故事分享。保存過的可以附上全文，沒保存的只能傳卡片 */
  const pickOf = r => ({ script_id: r.script_id, s: scriptById(r.script_id), title: r.title, summary: r.summary, end: r.ending, picks: r.content ? T.myPicks(r) : [], rec: r.id, can_share: r.can_share, at: r.played_at });
  A.storyPick = attempt(async () => {
    const [list, temp, hist] = await Promise.all([X.list(), X.unsaved(), API.rooms.history()]), seen = new Set(list.map(r => r.source_id)), l = list.map(r => ({ script_id: r.script_id, end: r.ending, rec: r.id, at: r.played_at }));
    temp.filter(x => x.status === 'completed' && !seen.has(x.id)).forEach(x => { seen.add(x.id); l.push({ script_id: x.script_id, end: x.end, src: x.kind + '|' + x.id, at: x.updated_at }); }); hist.filter(x => !x.cleared && !seen.has(x.id) && scriptById(x.script_id).engine !== 'ai').forEach(x => l.push({ script_id: x.script_id, end: x.end, picks: x.picks, at: x.completed_at }));
    await load(l); sheet({ k: 'storyPick', list: l.map(x => ({ ...x, s: scriptById(x.script_id) })).filter(x => x.s.id && x.s.publication_status !== 'draft').sort((a, b) => (a.at || '') < (b.at || '') ? 1 : -1) });
  });
  A.storyOne = attempt(async i => {
    const x = V.sheet.list[+i]; let one = { ...x, title: x.s.title, summary: x.s.desc, picks: x.picks || [] };
    if (x.rec) one = pickOf(await X.get(x.rec)); else if (x.src) { const [kind, id] = x.src.split('|'), r = await X.peek({ kind, id }); one = { ...pickOf(r), rec: '', keep: x.src }; }
    sheet({ k: 'storySend', one, picks: false, read: false });
  });
  SHEETS.storySend = s => { const x = s.one; return `<h3>分享這段故事</h3><div class="inv" style="width:100%;margin:12px 0">${storyCard({ me: true, script: x.script_id, story: { title: x.title, summary: x.summary, end: x.end, picks: s.picks ? x.picks : [] } }).replace(/<button.*?<\/button>/g, '')}</div>
    ${x.picks.length ? sw('附上我的選擇', '可能會透露劇情', s.picks, 'storyPicks') : ''}${x.rec && x.can_share ? sw('讓對方閱讀故事', '只有這間聊天室的人打得開，隨時可以停止', s.read, 'storyRead') : x.keep ? `<p class="note">想讓對方讀故事，要先<button class="lnk" data-a="storyKeep">保存到我的故事</button>。</p>` : x.rec ? '<p class="note">這部劇本的授權不允許分享內容，只能傳卡片。</p>' : ''}
    <p class="note">不會附上同伴的名字或選擇。</p><button class="btn block" style="margin-top:12px" data-a="storySend">${ic('send')}傳送</button>`; };
  A.storyPicks = () => { V.sheet.picks = !V.sheet.picks; renderSheet(); };
  A.storyRead = () => { V.sheet.read = !V.sheet.read; renderSheet(); };
  A.storyKeep = attempt(async () => { const [kind, id] = V.sheet.one.keep.split('|'); V.sheet.one = pickOf(await save(kind, id)); await loadChat(V.chat); V.sheet.read = V.sheet.one.can_share; render(); toast('已保存到我的故事'); });
  A.storySend = attempt(async () => {
    const s = V.sheet, x = s.one; if (s.busy) return; s.busy = true; let link = null;
    try { if (s.read && x.rec) link = await X.chatLink(x.rec, { room_id: V.chat.meta.id, picks: s.picks }); await C.sendRich({ kind: 'story', script: x.script_id, story: { title: x.title, summary: x.summary, end: x.end, picks: s.picks ? x.picks : [], read: link ? link.id : '' } }); }
    catch (e) { s.busy = false; if (link) await X.stopLink(link.id).catch(() => {}); throw e; }
    V.sheet = null; renderSheet();
  });

  /* 閱讀連結：網址 #story=代碼。還沒登入時先記著，進首頁後再打開 */
  async function openLink() { const m = /^#story=([\w-]+)$/.exec(location.hash); if (m) { V.storyLink = m[1]; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} } if (!V.storyLink || !S.user) return; const t = V.storyLink; V.storyLink = ''; return A.srShared(t); }
  return { keep, keepBox, loadChat, closing, chip, leaveBtns, onRoom, rowNote, openLink, sync, rail, found, only };
};
