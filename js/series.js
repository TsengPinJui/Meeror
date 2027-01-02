/* =====================================================================
 * 鏡伴 Meeror｜畫面：劇集
 * ---------------------------------------------------------------------
 * 規則與權限都在 js/engine/series.js，這裡只依回傳的資料顯示。公開、下架與分享的畫面照劇本的做法（js/app.js 的授權與發布、分享）。
 *   V.ser     目前打開的劇集 { d 內容, from 從哪裡來, script 從哪一部劇本的介紹來, link 用分享連結打開時是 read 或 play }
 *   S.series 公開的劇集　S.mySeries 我的劇集　S.serAsk 等我回覆的邀請
 * ===================================================================== */
window.MEEROR_SERIES = function (C) {
  const { API, S, V, VIEWS, SHEETS, A, F, I, DRESS, TIPS, qm, $, esc, ic, av, img, scriptById, subTop, toast, failToast, render, renderSheet, go, freshRoute, copy, brandMark, openChat, shelf } = C;
  const Q = window.MeerorEngine.series, X = API.series, nl = t => esc(t).replace(/\n/g, '<br>'), sheet = s => { V.sheet = s; renderSheet(); };
  const pic = h => DRESS.src({ cover: h.cover || (h.pic || {}).cover, theme: (h.pic || h).theme }), who = h => h.mine ? '你' : h.creator, nOf = h => `${h.count} 部`;
  const STATE = { draft: ['lock', '私人', '只有你，以及劇本在裡面的作者打得開'], public: ['eye', '已公開', '出現在劇本庫，所有人都看得到'], delisted: ['eyeoff', '已下架', '劇本庫看不到，有連結的人仍然打得開'] };
  TIPS.series = ['劇集', '把相關的劇本收在一起，讓玩家照順序接著玩。', '只有創建者可以新增、刪減和排順序。別人的劇本要先邀請，那位作者同意後才會加入。', '還沒公開或已經下架的劇本，就算放在公開的劇集裡，別人也看不到。', '刪除劇集只是拆開，裡面的劇本都還在。'];

  async function load() { const [l, m, i] = await Promise.all([X.list(), X.mine(), X.inbox()]); S.series = l; S.mySeries = m; S.serAsk = i.invites; Object.keys(REL).forEach(k => delete REL[k]); }
  const inMine = id => (S.mySeries || []).filter(h => h.scripts.includes(id));
  /* 存好之後：更新清單，打開中的劇集換成新的內容 */
  async function took(d, text) { if (d && V.ser && V.ser.d.id === d.id) V.ser.d = d; await load().catch(e => console.warn(e.message)); render(); if (text) toast(text); }
  let busy = false; const act = f => async (...a) => { if (busy) return; busy = true; try { return await f(...a); } catch (e) { failToast(e); } finally { busy = false; } };

  /* ---------- 劇本庫的一排、搜尋與我的創作 ---------- */
  const card = h => `<button class="mini-cover ser" data-a="serOpen" data-v="${esc(h.id)}" aria-label="劇集：${esc(h.title)}，${nOf(h)}"><span class="im">${img(pic(h), '')}</span><span class="tx"><b>${esc(h.title)}</b><small>${nOf(h)}・${esc(who(h))}</small></span></button>`;
  /* 跟著劇本庫的篩選走（shelf，在 js/app.js）。only 是只看劇集時的整頁清單，clear 是清除搜尋與篩選的按鍵 */
  const hits = q => shelf.series(S.series || []).filter(h => !q || [h.title, h.summary].some(x => x.includes(q)));
  const rail = () => { const l = shelf.on('series') ? hits('') : []; return l.length ? `<div class="sec"><h2>劇集</h2></div><div class="hscroll rail" data-keep="series">${l.map(card).join('')}</div>` : ''; };
  const found = q => { const l = hits(q); return l.length ? `<p class="note lcount" role="status">找到 ${l.length} 個劇集</p><div class="lgrid serfound">${l.map(card).join('')}</div>` : ''; };
  const only = (q, clear) => {
    const l = hits(q); if (l.length) return `<p class="note lcount" role="status">${q ? '找到 ' : ''}${l.length} 個劇集${V.stab === 'fav' ? '，裡面有你收藏的劇本' : ''}</p><div class="lgrid">${l.map(card).join('')}</div>`;
    return `<div class="empty" style="color:var(--dmute)"><p>${!S.series ? '現在讀不到劇集' : S.series.length ? '沒有符合的劇集' : '目前還沒有公開的劇集'}</p>${!S.series ? '<button class="btn sm glass" data-a="serReload">再試一次</button>' : `${S.series.length ? shelf.why('裡面至少要有一部劇本同時符合所有條件，才會列出來。') : ''}${clear}`}</div>`;
  };
  A.serReload = act(async () => { await load(); render(); });
  const row = (h, sub, attrs) => `<div class="wrow"><button class="grow" ${attrs || `data-a="serOpen" data-v="${esc(h.id)}"`}><span class="th serth">${img(pic(h), '')}</span><span class="grow"><b>${esc(h.title)}</b><span class="small mute">${sub}</span></span></button></div>`;
  const askRow = i => `<div class="wrow serask"><button class="grow" data-a="serAsk" data-v="${esc(i.id)}"><span class="th serth">${img(pic(i.series), '')}</span><span class="grow"><b>${esc(i.from.name)}想收錄《${esc(i.script.title)}》</b><span class="small mute">加入劇集《${esc(i.series.title)}》</span></span></button><button class="btn sm" data-a="serAsk" data-v="${esc(i.id)}" aria-label="查看${esc(i.from.name)}的劇集邀請">查看</button></div>`;
  /* 我的創作裡的劇集：先是別人的邀請，再是自己的 */
  const studio = () => `<button class="newwork sernew" data-a="serNew"><i>${ic('layers')}</i><span class="grow"><b>新增劇集</b><span class="small">把相關的劇本收在一起</span></span>${ic('chev')}</button>
    ${(S.serAsk || []).length ? `<div class="sec" style="margin:24px 0 6px"><h2>等你回覆的邀請</h2></div>${S.serAsk.map(askRow).join('')}` : ''}
    ${(S.mySeries || []).length ? `<div class="sec" style="margin:24px 0 6px"><h2>我的劇集</h2>${qm('series')}</div>${S.mySeries.map(h => row(h, `${STATE[h.publication_status][1]}・${nOf(h)}${h.waiting ? `・${h.waiting} 部等作者回覆` : ''}`)).join('')}` : ''}`;

  /* ---------- 劇本介紹：這部劇本的相關劇集 ---------- */
  const REL = {}, asked = new Set();
  /* 公開的和自己的已經在手上；別人私人的劇集收了我的劇本時，要另外問一次 */
  const relOf = w => { const l = REL[w.id] || inMine(w.id).concat((S.series || []).filter(h => !h.mine && h.scripts.includes(w.id))); if (w.mine && !REL[w.id] && !asked.has(w.id)) { asked.add(w.id); X.of(w.id).then(r => { REL[w.id] = r; if (V.sheet && V.sheet.k === 'script' && V.sheet.id === w.id) renderSheet(); }).catch(e => console.warn(e.message)).then(() => asked.delete(w.id)); } return l; };
  const relRow = (h, id) => { const n = h.scripts.indexOf(id) + 1; return row(h, [n ? `第 ${n} 部，共 ${h.count} 部` : nOf(h), esc(who(h)), h.publication_status === 'public' ? '' : STATE[h.publication_status][1]].filter(Boolean).join('・'), `data-a="serOpen" data-v="${esc(h.id)}"`); };
  const related = w => { const l = w && w.id ? relOf(w) : []; return l.length ? `<section class="serrel" aria-label="相關劇集"><h4 class="qh">相關劇集</h4>${l.map(h => relRow(h, w.id)).join('')}</section>` : ''; };

  /* ---------- 劇集頁：創建者在同一頁管理 ---------- */
  function show(d, more) {
    const was = V.route === 'series' && V.ser, s = V.sheet, from = was ? was.from : V.route === 'reader' && V.rd ? V.rd.from === 'series' && V.ser ? V.ser.from : { rd: V.rd } : V.route === 'chatroom' && V.chat ? { chat: V.chat.meta.id } : ['studio', 'home'].includes(V.route) ? V.route : 'scripts';
    V.ser = { d, from, script: was ? was.script : s && s.k === 'script' ? s.id : '', ...more }; V.sheet = null; freshRoute(); go('series');
  }
  A.serOpen = async id => { try { show(await X.get(id)); } catch (e) { failToast(e); } };
  A.serBack = async () => { const P = V.ser; if (!P) return go('scripts'); if (P.from.rd) { V.rd = P.from.rd; return go('reader'); } if (P.from.chat) { if ((S.chats || []).some(c => c.id === P.from.chat)) return openChat(P.from.chat); return go('chat'); } go(P.from); if (P.script && P.from !== 'studio') await A.openScript(P.script); };
  const meta = x => [x.mine ? '你' : x.creator, x.theme, x.mode].filter(Boolean).map(esc).join('・');
  const one = (x, i, own) => `<li class="wrow${x.hidden ? ' off' : ''}"><button class="grow" data-a="serScript" data-v="${esc(x.id)}"><span class="serno" aria-hidden="true">${i + 1}</span><span class="th">${x.hidden && !x.mine ? ic('lock') : img(DRESS.src(x), '')}</span><span class="grow"><b>${esc(x.title)}</b><span class="small mute">${meta(x)}</span>${x.hidden ? `<span class="small serwhy">${ic('lock')}${esc(x.why)}，別人看不到</span>` : ''}</span></button>${own ? `<button class="ibtn" data-a="serMore" data-v="${esc(x.id)}" aria-label="《${esc(x.title)}》的順序與移出">${ic('more')}</button>` : ''}</li>`;
  VIEWS.series = () => {
    const P = V.ser; if (!P) return `<div class="lib">${subTop('劇集', 'data-a="go" data-v="scripts"')}<p class="empty">請從劇本庫選一個劇集</p></div>`;
    const d = P.d, own = d.mine && !P.link, st = STATE[d.publication_status], seen = d.items.filter(x => !x.hidden).length, ask = d.invites || [];
    return `<div class="lib serpage">${subTop('劇集', 'data-a="serBack"', own ? qm('series') : '')}<div class="stcover">${img(pic(d), '')}<div><h1>${esc(d.title)}</h1><p>${nOf(d)}・${esc(who(d))}</p></div></div>
      <div class="pad">${d.summary ? `<p class="ddesc">${nl(d.summary)}</p>` : ''}
      ${own ? `<p class="serst">${ic(st[0])}<span><b>${st[1]}</b><small>${st[2]}</small></span></p>${d.publication_status === 'public' && !seen ? '<p class="stnote">裡面還沒有已公開的劇本，所以劇本庫暫時不會列出這個劇集。</p>' : ''}
      <div class="tri"><button data-a="serEdit">${ic('edit')}封面與名稱</button><button data-a="serLic">${ic('lock')}公開設定</button><button data-a="serShare" ${d.rights.share ? '' : 'disabled'}>${ic('link')}分享</button></div>`
      : P.link ? '' : `<div class="tri serone"><button data-a="serShare" ${d.rights.share ? '' : 'disabled'}>${ic('link')}分享</button></div>`}
      <div class="sec" style="margin:24px 0 6px"><h2>劇本</h2></div>${d.items.length ? `<ol class="serlist">${d.items.map((x, i) => one(x, i, own)).join('')}</ol>` : `<p class="note">${own ? '還沒有劇本。先放進自己的，或邀請其他作者。' : '目前沒有公開的劇本。'}</p>`}
      ${own ? `<button class="btn block serplus" data-a="serPick">${ic('plus')}加入劇本</button>
      ${ask.length ? `<div class="sec" style="margin:24px 0 6px"><h2>邀請</h2></div>${ask.map(i => `<div class="wrow"><span class="grow"><b>《${esc(i.title)}》</b><span class="small mute">${i.status === 'pending' ? `等${esc(i.to)}回覆` : `${esc(i.to)}婉拒了`}</span></span>${i.status === 'pending' ? `<button class="btn sm line" data-a="serCancel" data-v="${esc(i.id)}" aria-label="收回《${esc(i.title)}》的邀請">收回</button>` : ''}</div>`).join('')}` : ''}
      <button class="tlink" data-a="serDelAsk">刪除這個劇集</button>` : ''}${P.link ? brandMark() : ''}</div></div>`;
  };
  A.serScript = async (id, el) => {
    const x = V.ser.d.items.find(i => i.id === id); if (x.hidden && !x.mine) return toast('作者目前沒有公開這部劇本'); if (x.mine && x.why === '還在製作') return A.stOpen(id);
    return V.ser.link === 'read' ? A.readScript(id, null, true) : A.openScript(id, el);
  };

  /* ---------- 新增與編輯：取名、封面、簡介，新增時一起決定要不要公開 ---------- */
  const PUB = [['private', '先自己保存'], ['public', '公開到劇本庫']];
  A.serNew = (v, el, script) => sheet({ k: 'serEdit', id: '', title: '', summary: '', cover: '', pub: 'private', script: script || '', back: V.sheet && V.sheet.k === 'serFor' ? V.sheet.id : '' });
  A.serEdit = () => { const d = V.ser.d; sheet({ k: 'serEdit', id: d.id, title: d.title, summary: d.summary, cover: d.cover, theme: (d.pic || {}).theme, plain: (d.pic || {}).cover }); };
  SHEETS.serEdit = s => `<h3>${s.id ? '封面與名稱' : '新增劇集'}</h3><form data-s="serEdit" class="stack serform">
    <div><label class="f" for="ser-t">劇集名稱</label><input class="inp" id="ser-t" name="title" maxlength="${Q.LIMIT.title}" data-i="serTitle" value="${esc(s.title)}" autocomplete="off"></div>
    <div><p class="f">封面</p>${DRESS.cover({ cover: s.cover, plain: s.plain, theme: s.theme, none: '還沒有上傳，先用裡面第一部劇本的封面' })}</div>
    <div><label class="f" for="ser-d">簡介（選填）</label><textarea class="inp" id="ser-d" name="summary" rows="3" maxlength="${Q.LIMIT.summary}" data-i="serSum">${esc(s.summary)}</textarea></div>
    ${s.id ? '' : `<div><p class="f" id="ser-p">發布</p><div class="seg" role="radiogroup" aria-labelledby="ser-p">${PUB.map(([k, t]) => `<button type="button" role="radio" aria-checked="${s.pub === k}" class="${s.pub === k ? 'on' : ''}" data-a="serPub" data-v="${k}">${t}</button>`).join('')}</div></div>`}
    <button class="btn block" type="submit">${s.id ? '儲存' : '建立劇集'}</button></form>`;
  I.serTitle = el => { V.sheet.title = el.value; }; I.serSum = el => { V.sheet.summary = el.value; }; A.serPub = k => { V.sheet.pub = k; renderSheet(); };
  /* js/dress.js 的封面元件讀寫的地方 */
  const dress = () => { const s = V.sheet, paint = () => { if (V.sheet === s) renderSheet(); }; return { server: false, get: () => ({ cover: s.cover }), set: async (k, v) => { s.cover = v; paint(); }, paint }; };
  F.serEdit = act(async () => {
    const s = V.sheet, d = { title: s.title, summary: s.summary, cover: s.cover }; if (!s.title.trim()) { $('#ser-t').focus(); return toast('請替劇集取名'); }
    if (s.id) { const r = await X.update(s.id, d); V.sheet = null; return took(r, '已儲存'); }
    let r = await X.create({ ...d, ...(s.script ? { script_id: s.script } : {}) }); if (s.pub === 'public') r = await X.publish(r.id);
    if (s.back) { V.sheet = { k: 'serFor', id: s.back }; return took(r, `已加入新的劇集《${r.title}》`); } await load(); show(r); toast('劇集建立好了');
  });

  /* ---------- 公開設定、分享：和劇本同一套 ---------- */
  A.serLic = () => sheet({ k: 'serLic', share: V.ser.d.share_permission }); A.serLicShare = () => { V.sheet.share = !V.sheet.share; renderSheet(); };
  SHEETS.serLic = s => { const d = V.ser.d, pub = d.publication_status === 'public'; return `<h3>公開設定</h3><div class="row between" style="padding:14px 0"><span><b>允許分享連結</b><br><span class="small mute">別人可以建立閱讀或體驗連結</span></span><button class="sw ${s.share ? 'on' : ''}" role="switch" aria-checked="${!!s.share}" aria-label="允許分享連結" data-a="serLicShare"></button></div>
    <div class="stack">${pub ? '' : `<button class="btn block" data-a="serLicSave" data-v="1">${d.publication_status === 'delisted' ? '重新公開' : '公開到劇本庫'}</button>`}<button class="btn ${pub ? '' : 'ghost'} block" data-a="serLicSave">只儲存設定</button>${pub ? '<button class="btn line block" data-a="serDelist">從公開劇本庫下架</button>' : ''}</div>
    <p class="note" style="margin-top:10px">公開劇集不會改變裡面的劇本。還沒公開的劇本別人看不到，要到那部劇本的「授權與發布」公開。${API.isMock ? '原型的公開劇本庫只存在這台裝置。' : ''}</p>`; };
  A.serLicSave = act(async pub => { const id = V.ser.d.id; let d = await X.update(id, { share_permission: !!V.sheet.share }); if (pub) d = await X.publish(id); V.sheet = null; return took(d, pub ? '已公開到劇本庫' : '已儲存設定'); });
  A.serDelist = act(async () => { const d = await X.delist(V.ser.d.id); V.sheet = null; return took(d, '已從公開劇本庫下架'); });
  const linkUrl = l => location.href.split('#')[0] + '#series=' + l.token;
  A.serShare = () => sheet({ k: 'serShare', links: {} });
  SHEETS.serShare = s => `<h3>分享《${esc(V.ser.d.title)}》</h3>
    ${[['read', '閱讀連結', '只能看劇集和劇本介紹，不能體驗、衍生或編輯'], ['play', '體驗連結', '邀請對方進入裡面的劇本體驗']].map(([k, t, d]) => `<div class="slk"><div class="row between"><span class="grow"><b>${t}</b><br><span class="small mute">${d}</span></span>${s.links[k] ? '' : `<button class="btn sm ghost" data-a="serMk" data-v="${k}" aria-label="建立${t}">建立</button>`}</div>${s.links[k] ? `<input class="inp" readonly value="${esc(linkUrl(s.links[k]))}" aria-label="${t}"><div class="row"><button class="btn sm ghost grow" data-a="serCp" data-v="${k}">${ic('copy')}複製</button><button class="btn sm line grow" data-a="serRv" data-v="${k}">撤銷</button></div>` : ''}</div>`).join('')}
    <button class="btn block" style="margin-top:14px" data-a="serChat">${ic('send')}傳到聊天室</button><p class="note" style="margin-top:10px">用連結打開時，只看得到已公開、而且作者允許分享的劇本。${API.isMock ? '原型的連結只能在這台裝置打開。' : ''}</p>`;
  A.serMk = act(async type => { const s = V.sheet; s.links[type] = await X.shareLink(V.ser.d.id, { type }); renderSheet(); });
  A.serCp = type => copy(linkUrl(V.sheet.links[type])); A.serRv = act(async type => { await X.revokeLink(V.sheet.links[type].token); delete V.sheet.links[type]; renderSheet(); toast('連結已撤銷'); });
  A.serChat = () => sheet({ k: 'serChat' });
  SHEETS.serChat = () => { const l = (S.chats || []).filter(c => c.type === 'human' && !c.closing_at && !c.flower || c.type === 'group'); return `<h3>傳給誰？</h3>${l.length ? `<div class="stack">${l.map(c => `<button class="citem" style="padding:8px 0" data-a="serSend" data-v="${esc(c.id)}">${av(c.name, c.hue, 44, c.type === 'group' ? 'group' : '')}<span class="grow"><b>${esc(c.name)}</b></span>${ic('send')}</button>`).join('')}</div>` : '<p class="note">還沒有可以傳送的聊天室。</p>'}`; };
  A.serSend = act(async chat => { const d = V.ser.d; await API.chat.send(chat, { kind: 'series', series: d.id, title: d.title }); V.sheet = null; S.chats = await API.chat.list(); await openChat(chat); toast('已分享劇集'); });
  /* 聊天室裡的劇集卡片。內容打開時才讀，所以改名、下架都會跟著變 */
  const SEEN = {};
  const chatCard = m => {
    const k = m.series; if (!(k in SEEN)) { SEEN[k] = null; X.get(k).then(d => { SEEN[k] = d; }, () => { SEEN[k] = false; }).then(() => { if (V.route === 'chatroom' && !V.sheet) render(); }); }
    const d = SEEN[k]; return `<div class="inv ${m.me ? 'me' : ''}"><div class="im">${d ? img(pic(d), '') : ''}</div><div class="in">${m.from ? `<span class="small" style="color:#a9c4ff">${esc(m.from)} 分享了劇集</span><br>` : ''}<b>${esc(d ? d.title : m.title || '劇集')}</b><p class="small" style="color:#c3cbe0">劇集${d ? `・${nOf(d)}・${esc(who(d))}` : ''}</p><div class="row iact">${d === false ? '<p class="note">這個劇集目前無法查看</p>' : `<button class="btn sm grow" data-a="serOpen" data-v="${esc(k)}">看這個劇集</button>`}</div>${brandMark()}</div></div>`;
  };
  /* 分享連結：網址 #series=代碼。還沒登入時先記著（js/app.js 的 openShare 呼叫） */
  async function openLink() {
    const m = /^#series=([\w-]+)$/.exec(location.hash); if (m) { V.serLink = m[1]; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    if (!V.serLink || !S.user) return; const t = V.serLink; V.serLink = ''; const l = await X.openLink(t).catch(() => null); if (!l) return toast('這個分享連結已失效'); show(l.series, { link: l.type, from: 'home', script: '' });
  }

  /* ---------- 加入劇本：衍生劇本、我的劇本在前，其他作者的用邀請 ---------- */
  const SHOW = 20;
  A.serPick = () => sheet({ k: 'serPick', q: '' }); I.serFind = el => { V.sheet.q = el.value; const b = $('#ser-picks'); if (b) b.innerHTML = picks(); };
  const drafts = () => (S.drafts || []).map(d => ({ ...d, title: d.title || '還沒命名的劇本', mine: true, parent: null, tail: '製作中' + (d.parent_title ? `・衍生自《${d.parent_title}》` : '') }));
  function picks() {
    const d = V.ser.d, q = (V.sheet.q || '').trim(), state = new Map((d.invites || []).map(i => [i.script_id, i.status])), all = (S.works || []).filter(w => w.publication_status !== 'violation').concat(S.scripts.filter(s => !s.mine), drafts());
    const g = Q.sortPicks(all, d.items.map(x => x.id)), hit = w => !q || [w.title, w.creator, (w.parent || {}).title].some(x => x && x.includes(q));
    const sub = w => esc([w.mine ? '你' : w.creator, w.tail, w.parent ? `衍生自《${w.parent.title}》` : '', w.mine && w.publication_status && w.publication_status !== 'public' ? { draft: '還沒公開', delisted: '已下架' }[w.publication_status] : ''].filter(Boolean).join('・'));
    const btn = w => w.mine ? `<button type="button" class="btn sm" data-a="serAdd" data-v="${esc(w.id)}" aria-label="加入《${esc(w.title)}》">加入</button>` : state.get(w.id) === 'pending' ? '<span class="small mute">等作者回覆</span>' : state.get(w.id) === 'declined' ? '<span class="small mute">作者婉拒了</span>' : `<button type="button" class="btn sm line" data-a="serInvite" data-v="${esc(w.id)}" aria-label="邀請${esc(w.creator)}加入《${esc(w.title)}》">邀請</button>`;
    const sec = (t, l, note) => { const m = l.filter(hit), a = q ? m : m.slice(0, SHOW); return a.length ? `<h4 class="qh">${t}${note ? `<small>${note}</small>` : ''}</h4>${a.map(w => `<div class="wrow"><span class="th">${img(DRESS.src(w), '')}</span><span class="grow"><b>${esc(w.title)}</b><span class="small mute">${sub(w)}</span></span>${btn(w)}</div>`).join('')}${m.length > a.length ? `<p class="note">還有 ${m.length - a.length} 部，輸入名稱可以找到。</p>` : ''}` : ''; };
    return sec('衍生劇本', g.derived, '從這個劇集或你的劇本延伸') + sec('我的劇本', g.mine) + sec('其他作者的劇本', g.others, '作者同意後才會加入') || `<p class="note">${q ? '沒有符合的劇本' : '沒有可以加入的劇本'}</p>`;
  }
  SHEETS.serPick = s => `<h3>加入劇本</h3><div class="rsearch serfind">${ic('search')}<input class="inp" id="ser-q" data-i="serFind" value="${esc(s.q)}" placeholder="找劇本或作者" aria-label="找劇本或作者" autocomplete="off"></div><div id="ser-picks">${picks()}</div><button class="btn block" style="margin-top:16px" data-a="closeSheet">完成</button>`;
  A.serAdd = act(async id => took(await X.add(V.ser.d.id, { script_id: id }), '已加入劇集'));
  A.serInvite = act(async id => { const w = scriptById(id); return took(await X.invite(V.ser.d.id, { script_id: id }), `已邀請${w.creator || '作者'}，同意後就會加入`); });
  A.serCancel = act(async id => took(await X.cancel(id), '已收回邀請'));
  A.serMore = id => sheet({ k: 'serMore', id });
  SHEETS.serMore = s => { const l = V.ser.d.items, i = l.findIndex(x => x.id === s.id), x = l[i]; return x ? `<h3>${esc(x.title)}</h3><p class="small mute" role="status">第 ${i + 1} 部，共 ${l.length} 部</p><div class="row pair" style="margin-top:14px"><button class="btn line grow" data-a="serMove" data-v="-1" ${i ? '' : 'disabled'}>${ic('up')}往前</button><button class="btn line grow" data-a="serMove" data-v="1" ${i < l.length - 1 ? '' : 'disabled'}>${ic('down')}往後</button></div><div class="stack" style="margin-top:10px"><button class="btn danger block" data-a="serDrop">移出劇集</button><button class="btn line block" data-a="closeSheet">完成</button></div><p class="note" style="margin-top:10px">移出後劇本還在${x.mine ? '' : '，之後要再放進來，得重新邀請作者'}。</p>` : ''; };
  A.serMove = act(async n => { const d = V.ser.d, l = d.items.map(x => x.id), i = l.indexOf(V.sheet.id), j = i + +n; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; return took(await X.order(d.id, { ids: l })); });
  A.serDrop = act(async () => { const d = await X.drop(V.ser.d.id, V.sheet.id); V.sheet = null; return took(d, '已移出劇集'); });
  A.serDelAsk = () => sheet({ k: 'serDel' });
  SHEETS.serDel = () => `<h3>刪除《${esc(V.ser.d.title)}》？</h3><p class="small">只會拆開劇集，裡面的劇本都還在。分享連結會失效，還沒回覆的邀請也會收回。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="serDel">確定刪除</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
  A.serDel = act(async () => { await X.remove(V.ser.d.id); V.sheet = null; V.ser = null; await load(); go('studio'); toast('劇集已刪除'); });

  /* ---------- 從劇本這邊選劇集：創建時與「我的創作」共用 ---------- */
  A.serFor = id => sheet({ k: 'serFor', id });
  SHEETS.serFor = s => { const l = S.mySeries || []; return `<h3>加入劇集</h3><p class="small mute">可以放進好幾個劇集。劇本還沒公開以前，別人在劇集裡看不到它。</p><div class="drlist">${l.map(h => { const on = h.scripts.includes(s.id); return `<div class="drrow ${on ? 'on' : ''}"><button type="button" class="grow" role="checkbox" aria-checked="${on}" data-a="serTick" data-v="${esc(h.id)}"><b>${esc(h.title)}</b><small>${STATE[h.publication_status][1]}・${nOf(h)}</small></button>${on ? ic('tick') : ''}</div>`; }).join('')}</div><div class="stack" style="margin-top:14px"><button class="btn line block" data-a="serNewFor">${ic('plus')}新增劇集</button><button class="btn block" data-a="closeSheet">完成</button></div>`; };
  A.serNewFor = () => A.serNew('', null, V.sheet.id);
  A.serTick = act(async id => { const sid = V.sheet.id, h = S.mySeries.find(x => x.id === id), on = h.scripts.includes(sid), d = on ? await X.drop(id, sid) : await X.add(id, { script_id: sid }); return took(d, on ? `已移出《${h.title}》` : `已加入《${h.title}》`); });
  const field = id => { const l = inMine(id); return `<div class="stf serfield"><div class="stl"><span class="serlab">劇集</span></div><p class="note">可以放進你的劇集，或開一個新的。之後也能再改。</p><div class="drmus">${ic('layers')}<span class="grow"><b>${l.length ? l.map(h => `《${esc(h.title)}》`).join('') : '還沒有加入劇集'}</b></span><button type="button" class="btn sm line" data-a="serFor" data-v="${esc(id)}">${l.length ? '修改' : '選擇劇集'}</button></div></div>`; };

  /* ---------- 別人邀請我的劇本 ---------- */
  A.serAsk = id => sheet({ k: 'serAsk', id });
  SHEETS.serAsk = s => { const i = (S.serAsk || []).find(x => x.id === s.id); if (!i) return '<h3>這則邀請已經處理過了</h3><button class="btn block" style="margin-top:16px" data-a="closeSheet">知道了</button>'; const h = i.series;
    return `<h3>${esc(i.from.name)}邀請你的劇本加入劇集</h3><div class="serinv"><span class="th serth">${img(pic(h), '')}</span><span class="grow"><b>${esc(h.title)}</b><small>${STATE[h.publication_status][1]}・${nOf(h)}・${esc(h.creator)}</small></span></div>${h.summary ? `<p class="small">${nl(h.summary)}</p>` : ''}
    <div class="serinv"><span class="th">${img(DRESS.src(i.script), '')}</span><span class="grow"><small>要收錄的劇本</small><b>${esc(i.script.title)}</b></span></div>
    <button class="btn line block" data-a="serOpen" data-v="${esc(h.id)}">先看看這個劇集</button><p class="note" style="margin:12px 0">同意之後，只有${esc(i.from.name)}能把它移出劇集。劇本仍然是你的，授權不變；你下架後，別人在劇集裡也看不到。</p>
    <div class="row pair"><button class="btn glass grow" data-a="serReply" data-v="${esc(i.id)}|0">婉拒</button><button class="btn grow" data-a="serReply" data-v="${esc(i.id)}|1">同意加入</button></div>`; };
  A.serReply = act(async v => { const [id, yes] = v.split('|'), i = (S.serAsk || []).find(x => x.id === id); try { await X.respond(id, { accept: yes === '1' }); } finally { V.sheet = null; S.notes = await API.home.notifications(); await load(); render(); } toast(yes === '1' ? `《${i.script.title}》已加入劇集` : '已婉拒邀請'); });
  /* 通知裡的邀請與結果 */
  const note = n => { const i = n.series.invite, a = n.series.answer; return i ? `<div class="feed">${av(i.from.name, 210, 40)}<span class="grow">${esc(i.from.name)}邀請你的《${esc(i.script.title)}》加入劇集《${esc(i.series.title)}》</span><button class="btn sm" data-a="serAsk" data-v="${esc(i.id)}">查看</button></div>`
    : `<div class="feed">${av('通', 220, 40, 'bell')}<span class="grow">${esc(a.who)}${a.status === 'accepted' ? `同意了，《${esc(a.script)}》已加入劇集《${esc(a.series)}》` : `婉拒了讓《${esc(a.script)}》加入劇集《${esc(a.series)}》`}</span></div>`; };
  API.realtime.subscribe('series', async e => {
    if (!S.user) return; try { S.notes = await API.home.notifications(); await load(); if (V.ser && V.ser.d.mine && !V.ser.link && V.ser.d.id === e.series_id) V.ser.d = await X.get(e.series_id); } catch (x) { console.warn(x.message); } V.notesSeen = false;
    if (['series', 'studio', 'home', 'scripts', 'persona', 'chat'].includes(V.route)) render(); toast(e.type === 'answer' ? e.status === 'accepted' ? `${e.who}同意了，《${e.script}》已加入劇集` : `${e.who}婉拒了《${e.script}》的邀請` : '有人邀請你的劇本加入劇集');
  });
  return { load, rail, found, only, studio, related, field, note, chatCard, openLink, dress };
};
