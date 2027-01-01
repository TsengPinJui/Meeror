/* =====================================================================
 * 鏡伴 Meeror｜畫面：遊玩中的「手冊」（狀態、資訊、筆記、紀錄）
 * ---------------------------------------------------------------------
 * 房間和 AI 故事共用同一個面板，遊玩畫面只有一個入口，關掉就回到劇情。
 * 狀態與資訊由 js/engine/tracks.js 依座位過濾後給的內容畫出來，這裡拿不到看不到的項目。
 * 筆記走 API.notes，權限由 js/engine/notes.js 檢查。筆記的內容只在這個檔案裡出現，不會交給劇情。
 *   C.LED.use(route, get)   get() → { id 故事編號, book, state, round, mine 座位, names, notes 能不能寫筆記, log 紀錄的 HTML }
 *   C.LED.turn(get(), was)  新的一輪寫好時，短暫顯示這一輪的變化
 * ===================================================================== */
window.MEEROR_LEDGER = function (C) {
  const { API, V, SHEETS, A, F, I, H, $, esc, ic, toast, failToast, renderSheet, calm } = C, SRC = {}, TABS = [['state', '狀態'], ['info', '資訊'], ['notes', '筆記'], ['log', '紀錄']];
  const L = { tab: 'state', cat: '', icat: '', q: '', nq: '', log: 'story', seat: '', sid: '', fresh: {} }, src = () => (SRC[V.route] || (() => null))(), nl = t => esc(t).replace(/\n/g, '<br>');
  let list = null, note = null;   // list：這個故事的筆記；note：正在編輯的那一篇

  const chips = (a, l, cur) => l.length > 2 ? `<div class="chips ldchips" role="group">${l.map(([k, n]) => `<button class="chip ${k === cur ? 'on' : ''}" aria-pressed="${k === cur}" data-a="${a}" data-v="${esc(k)}">${esc(n)}</button>`).join('')}</div>` : '';
  /* 同一台裝置輪流玩時，只屬於其中一人的內容先收起來，由本人自己打開 */
  const shared = s => s.mine.length > 1, seen = s => x => !(x.only || []).length || !shared(s) || x.only.includes(L.seat);
  const veil = (s, l) => shared(s) ? s.mine.filter(a => a !== L.seat && l.some(x => (x.only || []).includes(a))).map(a => `<button class="ldveil" data-a="ldSeat" data-v="${a}">${ic('lock')}<span>只給${esc(s.names[a])}看的內容，本人再打開</span></button>`).join('') : '';
  const onlyTag = (s, x) => (x.only || []).length ? `<small class="ldonly">${shared(s) ? '只給' + esc(s.names[x.only[0]]) : '只有你知道'}</small>` : '';

  /* ---------- 狀態 ---------- */
  const signed = c => c.delta > 0 ? '+' + c.delta : String(c.delta).replace('-', '−'), moveText = c => c.delta ? signed(c) + (c.unit || '') : c.after;
  function gauge(t, last) {
    const pct = v => Math.max(0, Math.min(100, Math.round((v - t.min) / (t.max - t.min) * 100))), p = pct(t.value), from = last && t.animate && last.delta != null ? pct(t.value - last.delta) : p, n = t.display === 'percent' ? p + '%' : t.show_number ? t.text + (t.display === 'bar' ? `<small> / ${t.max}</small>` : '') : '';
    if (t.display === 'ring') return `<span class="ldring" style="--p:${p};--f:${from}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5"/><circle class="v" cx="18" cy="18" r="15.5" pathLength="100"/></svg><b>${n}</b></span>`;
    return `<b class="ldnum">${n}</b><span class="ldbar" style="--p:${p}%;--f:${from}%" role="img" aria-label="${esc(t.name)} ${p}%"><i></i></span>`;
  }
  const PICT = { coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.500 10.500h5M9.500 13.500h5"/>', bag: '<path d="M6 9h12l1 11H5zM9 9V7a3 3 0 0 1 6 0v2"/>', key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M15 7l3 3"/>', heart: '<path d="M12 20s-7-4.400-9-9a4.800 4.800 0 0 1 9-3 4.800 4.800 0 0 1 9 3c-2 4.600-9 9-9 9z"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', star: '<path d="M12 4v16M4 12h16M7 7l10 10M17 7L7 17"/>' }, pict = k => `<svg class="ldpic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PICT[k] || PICT.star}</svg>`;
  function track(s, t) {
    const hist = s.book.changes.filter(c => c.kind === 'track' && c.key === t.key), last = hist.find(c => c.round === s.round), v = t.value;
    const body = t.type === 'number' ? ['bar', 'percent', 'ring'].includes(t.display) ? gauge(t, last) : `<b class="ldnum">${t.display === 'icon' ? pict(t.icon) : ''}${t.show_number ? t.text : ''}</b>` : t.type === 'list' ? v.length ? `<span class="ldlist">${v.map(x => `<span>${esc(x)}</span>`).join('')}</span>` : '<b class="ldnum mute">沒有</b>' : t.type === 'object' ? `<span class="ldlist">${Object.entries(v).map(([k, x]) => `<span>${esc(k)}：${esc(x)}</span>`).join('') || '<b class="mute">沒有</b>'}</span>` : `<b class="ldnum">${esc(t.text)}</b>`;
    const head = `<span class="ldname">${t.pinned ? '<i class="ldpin" aria-label="重要"></i>' : ''}${esc(t.name)}${t.of ? `<small>${esc(t.of)}</small>` : ''}${onlyTag(s, t)}</span>${last ? `<em class="ldmove ${last.tone}">${esc(moveText(last))}</em>` : ''}${body}`;
    return hist.length ? `<details class="ldrow ${t.type} ${t.display}"><summary>${head}</summary><ol class="ldhist">${hist.map(c => `<li><span>第 ${c.round} 輪</span><p>${esc(c.before)} → ${esc(c.after)}${c.reason ? `<small>${esc(c.reason)}</small>` : ''}</p></li>`).join('')}</ol></details>` : `<div class="ldrow ${t.type} ${t.display}">${head}</div>`;
  }
  const plain = (n, v, sub) => `<div class="ldrow text"><span class="ldname">${esc(n)}</span><b class="ldnum">${esc(v)}</b>${sub ? `<p class="ldsub">${esc(sub)}</p>` : ''}</div>`;
  const QS = { active: '進行中', done: '已完成', failed: '已失敗', cancelled: '已取消', waiting: '尚未開始' }, CS = { active: '', left: '已離場', dead: '已死亡' };
  function groups(s) {
    const x = s.state, out = [['character', '角色'], ['relation', '關係'], ['quest', '任務'], ['world', '世界'], ['resource', '資源'], ['event', '事件']].map(([k, n]) => ({ k, n, rows: [] })), at = (k, n) => out.find(g => g.k === k) || (out.push({ k, n, rows: [] }), out[out.length - 1]), vis = s.book.tracks.filter(seen(s));
    vis.filter(t => !t.pinned).forEach(t => at(t.category, t.category_label).rows.push(track(s, t)));
    x.characters.forEach(c => at('character').rows.push(plain(c.name, [CS[c.status] == null ? c.status : CS[c.status], c.place].filter(Boolean).join('・') || '在場', c.attitude)));
    at('quest').rows.push(...x.quests.map(q => plain(q.name, QS[q.status] || '', q.note))); at('world').rows.unshift(...[['地點', x.place], ['時間', x.time]].filter(r => r[1]).map(r => plain(...r)));
    return { pins: vis.filter(t => t.pinned), list: out.filter(g => g.rows.length) };
  }
  function stateTab(s) {
    const g = groups(s), cur = g.list.some(x => x.k === L.cat) ? L.cat : '', show = cur ? g.list.filter(x => x.k === cur) : g.list;
    return `${s.state.situation ? `<p class="ldnow">${esc(s.state.situation)}</p>` : ''}${g.pins.length ? `<div class="ldpins">${g.pins.map(t => track(s, t)).join('')}</div>` : ''}${veil(s, s.book.tracks)}${chips('ldCat', [['', '全部'], ...g.list.map(x => [x.k, x.n])], cur)}${show.map(x => `<section><h4>${esc(x.n)}</h4>${x.rows.join('')}</section>`).join('')}`;
  }

  /* ---------- 資訊 ---------- */
  function infoRows(s) {
    const q = L.q.trim(), all = s.book.info.filter(seen(s)), l = all.filter(i => (!L.icat || i.cat === L.icat) && (!q || (i.title + i.body).includes(q)));
    return l.map(i => `<article class="ldinfo ${i.status}"><header><b>${esc(i.title)}</b>${i.status === 'confirmed' ? '' : `<small>${esc(i.status_label)}</small>`}${i.updated === s.round && s.round > 1 ? `<small class="new">${i.unlocked ? '剛解鎖' : '新'}</small>` : ''}${onlyTag(s, i)}</header><p>${nl(i.body)}</p><span class="ldfrom">${esc(i.cat_label)}${i.round ? `・第 ${i.round} 輪得知` : ''}</span></article>`).join('') || `<p class="empty">${q || L.icat ? '沒有符合的資訊' : '還沒有得知任何事'}</p>`;
  }
  function infoTab(s) {
    const all = s.book.info.filter(seen(s)), cats = [...new Map(all.map(i => [i.cat, i.cat_label]))]; if (L.icat && !cats.some(c => c[0] === L.icat)) L.icat = ''; const f = s.state.facts;
    return `${s.about ? C.PRO.fold('about|' + s.id, '劇本背景', s.about()) : ''}${all.length > 5 || L.q ? `<div class="rsearch">${ic('search')}<input class="inp" type="search" enterkeyhint="search" maxlength="20" value="${esc(L.q)}" placeholder="搜尋人物、地點或線索" aria-label="搜尋資訊" data-i="ldFind"></div>` : ''}${chips('ldICat', [['', '全部'], ...cats], L.icat)}<div id="ld-info">${infoRows(s)}</div>${veil(s, s.book.info)}
      ${f.length && !L.icat ? `<section><h4>目前已知的事</h4>${f.map(x => plain(x.key, x.value)).join('')}</section>` : ''}${s.book.locked ? `<p class="ldlock">${ic('lock')}還有 ${s.book.locked} 則資訊沒有解鎖</p>` : ''}`;
  }

  /* ---------- 紀錄 ---------- */
  function logTab(s) {
    const l = s.book.changes.filter(seen(s)), by = new Map(); l.forEach(c => by.set(c.round, (by.get(c.round) || []).concat(c)));
    return `<div class="chips ldchips">${[['story', '劇情與選擇'], ['moves', '變化']].map(([k, n]) => `<button class="chip ${L.log === k ? 'on' : ''}" aria-pressed="${L.log === k}" data-a="ldLog" data-v="${k}">${n}</button>`).join('')}</div>${L.log === 'story' ? s.log() || '<p class="empty">故事才剛開始</p>' : [...by].map(([r, l]) => `<section><h4>第 ${r} 輪</h4>${l.map(c => `<div class="ldlog"><b>${esc(c.name)}${c.of ? `<small>${esc(c.of)}</small>` : ''}</b><span>${c.kind === 'info' ? c.before ? '內容更新' : '得知' : `${c.before ? esc(c.before) + ' → ' : ''}${esc(c.after)}`}</span>${c.reason && c.kind !== 'info' ? `<p>${esc(c.reason)}</p>` : ''}</div>`).join('')}</section>`).join('') + veil(s, s.book.changes) || '<p class="empty">還沒有變化</p>'}`;
  }

  /* ---------- 筆記 ---------- */
  const store = () => API.notes.of(L.sid), when = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'), same = d.toDateString() === new Date().toDateString(); return `${same ? '' : `${d.getMonth() + 1}/${d.getDate()} `}${p(d.getHours())}:${p(d.getMinutes())}`; };
  const permOf = n => n.kind === 'shared' ? '兩人都能編輯' : !n.mine ? n.can_edit ? '對方開放你編輯' : '對方給你看' : n.visibility === 'private' ? '只有你' : n.collaboration_permission === 'edit' ? '同伴能編輯' : '同伴看得到';
  async function load(force) {
    const sid = L.sid; if (list && !force) return; try { const r = await API.notes.of(sid).list(); if (sid !== L.sid) return; list = r; L.pair = r.together; } catch (e) { if (sid !== L.sid) return; list = { mine: [], shared: [], partner: [], together: false, err: e.message }; } if (on('notes') && !note) renderSheet();
  }
  const on = t => !!V.sheet && V.sheet.k === 'ledger' && L.tab === t;
  const card = n => `<button class="ldnote" data-a="ldNote" data-v="${esc(n.note_id)}"><b>${esc(n.title || n.content.split('\n')[0].slice(0, 24) || '還沒寫內容')}</b>${n.title && n.content ? `<p>${esc(n.content.slice(0, 60))}</p>` : ''}<span>${n.mine && n.kind === 'private' && n.visibility === 'private' ? ic('lock') : ''}${permOf(n)}・${when(n.updated_at)}</span></button>`;
  const noteList = () => { const q = L.nq.trim(), hit = n => !q || (n.title + n.content).includes(q), part = (t, l, kind, tip) => `<section><div class="ldhead"><h4>${t}</h4>${kind ? `<button class="ibtn" data-a="ldNew" data-v="${kind}" aria-label="新增${t}">${ic('plus')}</button>` : ''}</div>${l.filter(hit).map(card).join('') || `<p class="note">${q ? '沒有符合的筆記' : tip}</p>`}</section>`;
    return part('私人筆記', list.mine, 'private', '寫下你的猜測與想法。') + (list.together || list.shared.length ? part('共同筆記', list.shared, 'shared', '兩個人都能看、能改。') : '') + (list.partner.length ? part('同伴給你看的', list.partner) : ''); };
  function notesTab(s) {
    if (note) return editor(); if (!list) { load(); return '<div class="skel" aria-label="載入中"><i></i><i></i></div>'; }
    const n = list.mine.length + list.shared.length + list.partner.length;
    return `${list.err ? `<p class="stnote" role="alert">${esc(list.err)}</p>` : ''}${n > 4 || L.nq ? `<div class="rsearch">${ic('search')}<input class="inp" type="search" enterkeyhint="search" maxlength="20" value="${esc(L.nq)}" placeholder="搜尋筆記" aria-label="搜尋筆記" data-i="ldNFind"></div>` : ''}<div id="ld-notes">${noteList()}</div><p class="note ldfoot">${shared(s) ? '同一台裝置輪流玩，另一位也看得到這裡。' : ''}AI 不會讀${list.together || shared(s) ? '你們' : '你'}的筆記。</p>`;
  }
  /* 輸入時不重畫，只更新保存狀態；note.base 是畫上去時的內容 */
  function editor() {
    const n = note, x = n.data, lock = x && !x.can_edit, own = !x || x.mine, share = n.kind === 'private' && own && L.pair, lv = !x || x.visibility === 'private' ? '' : x.collaboration_permission === 'edit' ? 'edit' : 'view';
    if (n.old) return `<div class="ldhead"><button class="lnk" data-a="ldOld">${ic('back')}回到筆記</button></div>${n.old.length ? n.old.map(o => `<article class="ldinfo"><header><b>${esc(o.title || '沒有標題')}</b><small>${when(o.at)}${o.edited_by === 'me' ? '' : '・' + esc(o.edited_by)}</small></header><p>${nl(o.content.slice(0, 200))}</p><button class="btn sm line" data-a="ldBack" data-v="${o.version}">還原成這個版本</button></article>`).join('') : '<p class="empty">還沒有之前的版本</p>'}`;
    return `<div class="ldhead"><button class="lnk" data-a="ldClose">${ic('back')}所有筆記</button><span class="small mute" id="ld-save" role="status">${n.say || ''}</span></div>
      ${n.clash ? `<div class="stnote" role="alert"><p>${esc(n.clash.edited_by === 'me' ? '這篇筆記' : n.clash.edited_by)}剛改過這篇，要留下哪一份？</p><p class="note">${nl(n.clash.content.slice(0, 120)) || '（空白）'}</p><div class="row"><button class="btn sm" data-a="ldKeep" data-v="mine">留我寫的</button><button class="btn sm line" data-a="ldKeep" data-v="">用上面這份</button></div><p class="note">另一份會留在之前的版本。</p></div>` : ''}
      <input class="inp ldtitle" maxlength="40" placeholder="標題（可以不寫）" aria-label="標題" data-i="ldTitle" value="${esc(n.base.title)}" ${lock ? 'readonly' : ''}><textarea class="inp ldtext" rows="8" maxlength="5000" placeholder="寫點什麼" aria-label="內容" data-i="ldText" ${lock ? 'readonly' : ''}>${esc(n.base.content)}</textarea>
      ${share ? `<div class="seg" role="radiogroup" aria-label="誰看得到">${[['', '只有我'], ['view', '給同伴看'], ['edit', '一起編輯']].map(([k, t]) => `<button role="radio" aria-checked="${k === lv}" class="${k === lv ? 'on' : ''}" data-a="ldShare" data-v="${k}">${t}</button>`).join('')}</div>` : `<p class="note">${n.kind === 'shared' ? '兩個人都能看、能編輯。' : own ? '只有你看得到。' : x.can_edit ? '對方開放你一起編輯。' : '對方只開放閱讀。'}</p>`}
      ${(share && lv || n.kind === 'shared') && API.isMock && V.route === 'room' ? '<p class="note">這裡的同伴是模擬的，不會真的收到。</p>' : ''}${x ? `<div class="row between ldact">${own || n.kind === 'shared' ? '<button class="lnk" data-a="ldOld">之前的版本</button>' : '<span></span>'}${x.can_delete ? `<button class="lnk warn" data-a="ldDel">${n.ask ? '再按一次就刪除' : '刪除'}</button>` : ''}</div>` : ''}`;
  }
  const say = (n, t) => { n.say = t; const el = $('#ld-save'); if (el && note === n) el.textContent = t; }, dirty = n => !n.data || n.title !== n.data.title || n.text !== n.data.content;
  const rebase = n => { n.base = { title: n.title, content: n.text }; };
  const start = (kind, x) => { note = { kind, data: x || null, title: x ? x.title : '', text: x ? x.content : '', base: { title: x ? x.title : '', content: x ? x.content : '' }, say: '', box: store() }; renderSheet(); const p = $('#sheet .panel'); if (p) p.scrollTop = 0; };
  /* 自動保存。一次只送一個；送出期間又改了就再送一次。新筆記有內容才建立 */
  function save(n) {
    clearTimeout(n.t); if (n.busy) { n.again = true; return n.busy; } if (n.clash || !dirty(n) || (!n.data && !n.title.trim() && !n.text.trim())) return Promise.resolve(true); const d = { title: n.title, content: n.text }; say(n, '保存中');
    return n.busy = (async () => {
      try { const was = n.data; n.data = was ? await n.box.save(was.note_id, { ...d, version: was.version }) : await n.box.create({ kind: n.kind, ...d }); list = null; say(n, '已保存'); if (!was && note === n && on('notes')) { rebase(n); paint(); } return true; }
      catch (e) { if (e.status === 409 && e.current) { n.clash = e.current; say(n, ''); rebase(n); if (note === n && on('notes')) renderSheet(); else toast('筆記和同伴的修改衝突，打開筆記再決定要留哪一份'); } else { say(n, '還沒保存'); n.err = e.message; failToast(e); } return false; }
      finally { n.busy = null; if (n.again) { n.again = false; await save(n); } }
    })();
  }
  /* 新筆記第一次保存後才有權限與刪除；重畫時把游標放回去 */
  function paint() { const a = document.activeElement, k = a && a.matches('.ldtitle,.ldtext') ? a.className.includes('ldtitle') ? '.ldtitle' : '.ldtext' : '', p = k && a.selectionStart; renderSheet(); if (k) { const el = $('#sheet ' + k); if (el) { el.focus({ preventScroll: true }); el.setSelectionRange(p, p); } } }
  const typed = k => el => { const n = note; if (!n) return; n[k] = el.value; say(n, '還沒保存'); clearTimeout(n.t); n.t = setTimeout(() => save(n), 800); };
  I.ldTitle = typed('title'); I.ldText = typed('text'); const flush = () => { if (note) save(note).catch(console.error); }; addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  A.ldNew = k => start(k); A.ldNote = async id => { try { start(null, null); note.kind = ''; const box = note.box, x = await box.get(id); if (note && note.box === box) start(x.kind, x); } catch (e) { note = null; failToast(e); load(true); } };
  A.ldClose = async () => { const n = note; if (!await save(n) && (n.clash || n.say === '還沒保存')) return; if (note === n) note = null; await load(true); renderSheet(); };
  A.ldShare = async k => { const n = note; if (!n.data && !n.title.trim() && !n.text.trim()) return toast('先寫一點內容'); if (!await save(n)) return; try { n.data = await n.box.share(n.data.note_id, { visibility: k ? 'partner' : 'private', edit: k === 'edit' }); list = null; H.play('tap'); rebase(n); renderSheet(); } catch (e) { failToast(e); } };
  A.ldDel = async () => { const n = note; if (!n.ask) { n.ask = true; rebase(n); return renderSheet(); } clearTimeout(n.t); try { await n.box.remove(n.data.note_id); note = null; await load(true); renderSheet(); toast('已刪除'); } catch (e) { failToast(e); } };
  A.ldOld = async () => { const n = note; if (n.old) { n.old = null; return renderSheet(); } if (!await save(n)) return; try { n.old = await n.box.revisions(n.data.note_id); rebase(n); renderSheet(); } catch (e) { failToast(e); } };
  A.ldBack = async v => { const n = note; try { const x = await n.box.restore(n.data.note_id, { version: +v }); list = null; start(x.kind, x); say(note, '已還原'); } catch (e) { failToast(e); } };
  A.ldKeep = async v => { const n = note, c = n.clash; n.clash = null; n.data = c; if (!v) { n.title = c.title; n.text = c.content; } rebase(n); renderSheet(); await save(n); };
  /* 共同筆記打開著、自己沒有在改的時候，跟上同伴的修改 */
  setInterval(async () => { const n = note; if (!n || !n.data || n.busy || n.clash || n.old || !on('notes') || dirty(n) || document.hidden || (n.data.visibility === 'private')) return; try { const x = await n.box.get(n.data.note_id); if (note === n && x.version !== n.data.version && !dirty(n) && !n.busy) { Object.assign(n, { data: x, title: x.title, text: x.content }); rebase(n); paint(); } } catch (e) { console.warn(e.message); } }, 5000);

  /* ---------- 面板 ---------- */
  SHEETS.ledger = () => { const s = src(); if (!s) return ''; const tabs = TABS.filter(t => t[0] !== 'notes' || s.notes); if (!tabs.some(t => t[0] === L.tab)) L.tab = 'state';
    return `<div class="ldtop"><h3 class="sr">手冊</h3><div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${k === L.tab}" class="${k === L.tab ? 'on' : ''}" data-a="ldTab" data-v="${k}">${t}</button>`).join('')}</div><button class="ibtn" data-a="ldDone" aria-label="回到劇情">${ic('close')}</button></div><div class="ld">${{ state: stateTab, info: infoTab, notes: notesTab, log: logTab }[L.tab](s)}</div>`; };
  A.ledger = () => { const s = src(); if (!s) return; if (L.sid !== s.id) { if (note) flush(); Object.assign(L, { sid: s.id, cat: '', icat: '', q: '', nq: '' }); list = null; note = null; } else if (!note) { list = null; } L.seat = ''; delete L.fresh[s.id]; [$('.lddot'), $('#ldfx')].forEach(el => el && el.remove()); H.play('tap'); V.sheet = { k: 'ledger' }; renderSheet(); };
  C.openLog = () => { L.tab = 'log'; L.log = 'story'; A.ledger(); };   // 「查看紀錄」的捷徑
  A.ldDone = () => { flush(); return A.closeSheet(); };
  A.ldTab = k => { if (note) { rebase(note); flush(); } L.tab = k; if (k === 'notes' && !note) list = null; renderSheet(); const p = $('#sheet .panel'); if (p) p.scrollTop = 0; };
  A.ldCat = k => { L.cat = k; renderSheet(); }; A.ldICat = k => { L.icat = k; renderSheet(); }; A.ldLog = k => { L.log = k; renderSheet(); }; A.ldSeat = k => { L.seat = k; renderSheet(); };
  I.ldFind = el => { L.q = el.value; const s = src(), b = $('#ld-info'); if (s && b) b.innerHTML = infoRows(s); }; I.ldNFind = el => { L.nq = el.value; const b = $('#ld-notes'); if (b && list) b.innerHTML = noteList(); };
  const button = (s, cls, label) => `<button class="${cls || ''} ldbtn" data-a="ledger" aria-label="手冊：狀態、資訊、筆記與紀錄">${ic('book')}${label ? `<span>${label}</span>` : ''}${s && L.fresh[s.id] ? '<i class="lddot" aria-label="有新的變化"></i>' : ''}</button>`;

  /* 這一輪的變化：最多三則，幾秒後自己消失，不擋操作 */
  function turn(s) {
    const old = $('#ldfx'); if (old) old.remove(); if (!s || s.round < 2) return; const l = s.book.changes.filter(c => c.round === s.round && !(shared(s) && c.only.length)); if (!l.length) return; L.fresh[s.id] = true;
    const rank = { mark: 0, down: 1, up: 1, info: 2, set: 3 }, show = l.filter(c => c.kind === 'info' || c.animate).sort((a, b) => rank[a.tone] - rank[b.tone]).slice(0, 3); if (!show.length) return;
    const el = document.createElement('div'); el.id = 'ldfx'; el.setAttribute('role', 'status'); el.innerHTML = show.map((c, i) => `<p class="ldt-${c.tone}" style="--i:${i}"><span>${c.kind === 'info' ? c.before ? '資訊更新' : '得知' : esc(c.name) + (c.of ? `<small>${esc(c.of)}</small>` : '')}</span><b>${esc(c.kind === 'info' ? c.name : moveText(c))}</b></p>`).join(''); $('#app').append(el);
    if (show.some(c => c.tone === 'mark')) H.play('warn'); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), calm() ? 0 : 500); }, 3200);
  }
  return { use: (route, get) => { SRC[route] = get; }, turn, button };
};
