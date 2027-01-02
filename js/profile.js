/* =====================================================================
 * 個人簡介：給別人看的資料。和 Persona（給 AI 用）分開儲存，互不覆蓋。
 *   view 是「我的」的卡片編輯分頁；user 查看別人的公開簡介。
 * 別人的資料一律來自後端過濾後的 publicProfile，畫面不自行決定能不能看。
 * ===================================================================== */
window.MEEROR_PROFILE = function (C) {
  const { img, coverUrl, API, S, V, VIEWS, SHEETS, A, F, I, CH, $, esc, ic, av, subTop, toast, failToast, render, renderSheet, go, openChat, TH } = C, R = window.MeerorEngine.social, LIB = window.MeerorEngine.library, L = R.LIMIT;
  const words = t => [...new Set(String(t || '').split(/[、,，;；\n]/).map(x => x.trim()).filter(Boolean))];
  /* 頭像：插畫或自己上傳的照片。照片只接受後端檢查過的 data: 圖片 */
  const face = (a, name, size) => a && a.kind === 'photo' ? `<div class="av" style="width:${size}px;height:${size}px"><img src="${esc(a.photo)}" alt="${esc(name || '')}的頭像"></div>` : av(name || '', (a || {}).hue, size);
  const chips = l => `<div class="ptags">${l.map(t => `<span>#${esc(t)}</span>`).join('')}</div>`;
  const basicsOf = p => p.basics.length ? `<dl class="pfields">${R.shownBasics(p.basics).map(b => `<div><dt>${esc(b.label)}</dt><dd>${esc(b.value)}${b.unit ? ' ' + esc(b.unit) : ''}</dd></div>`).join('')}</dl>` : '';
  /* 推薦的劇本：先寫出最多兩個名稱（第二個放不下就不顯示），按右邊的書本往下展開，看到全部的封面與名稱。超過 3 部就排成一排左右滑，10 部也不會把卡片撐得很長。
     名稱與封面讀目前公開的劇本庫，已經下架的不列出來。own 是自己的卡片編輯，封面不能點 */
  const open = id => S.scripts.find(s => s.id === id), recsOf = p => LIB.cleanRecs(p.recs).map(open).filter(Boolean);
  function recs(p, own) {
    const l = recsOf(p), id = String(p.id || ''), on = V.recOpen === id; if (!l.length) return '';
    return `<div class="precs${on ? ' on' : ''}"><h4>推薦的劇本</h4><div class="prow"><p class="prn">${l.slice(0, LIB.RECS.names).map(s => `<span>《${esc(s.title)}》</span>`).join('')}</p><button type="button" class="prb" data-a="recOpen" data-v="${esc(id)}" aria-expanded="${on}" aria-label="推薦的劇本，共 ${l.length} 部，看封面與名稱">${ic('book')}<span>${l.length}</span></button></div>
      <div class="prg${l.length > 3 ? ' strip hscroll' : ''}" ${l.length > 3 ? `data-keep="precs-${esc(id)}"` : ''} ${on ? '' : 'hidden'}>${l.map(s => { const t = `<span class="im">${img(coverUrl(s), '')}</span><b>${esc(s.title)}</b>`; return own ? `<div class="prc">${t}</div>` : `<button type="button" class="prc" data-a="openScript" data-v="${esc(s.id)}">${t}</button>`; }).join('')}</div></div>`;
  }
  /* 只改這一段，不重畫整張卡片，所以滑動到一半的位置不會跳掉 */
  A.recOpen = (id, el) => { const b = el.closest('.precs'), on = !b.classList.contains('on'); V.recOpen = on ? id : ''; b.classList.toggle('on', on); b.querySelector('.prg').hidden = !on; el.setAttribute('aria-expanded', on); if (on) b.querySelector('.prg').scrollIntoView({ block: 'nearest', behavior: C.calm() ? 'auto' : 'smooth' }); };
  /* 簡介的主要內容，配對推薦、聊天對象與候選名單共用 */
  const body = (p, { bio = true, interests = true, recent = true } = {}) => `${bio ? `<p class="pbio">${esc(p.bio || '還沒有填寫簡介')}</p>` : ''}${recent ? now(p) : ''}${basicsOf(p)}${interests && p.interests.length ? `<h3>興趣</h3>${chips(p.interests)}` : ''}${(p.genres || []).length ? `<h3>喜歡的主題和標籤</h3>${chips(p.genres)}` : ''}${recs(p)}${p.tags.length ? `<h3>個人標籤</h3>${chips(p.tags)}` : ''}${p.extras.map(x => `<h3>${esc(x.label)}</h3><p>${esc(x.value)}</p>`).join('')}`;
  /* 眼睛看向右邊的微笑表情 */
  const LOOK = '<svg class="look" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#ffd35c"/><ellipse cx="9.6" cy="9.6" rx="2.6" ry="3" fill="#fff"/><ellipse cx="16.4" cy="9.6" rx="2.6" ry="3" fill="#fff"/><circle cx="10.9" cy="9.8" r="1.35" fill="#33260a"/><circle cx="17.7" cy="9.8" r="1.35" fill="#33260a"/><path d="M8.6 15.2c1.3 1.7 2.9 2.4 4.6 2.3 1.6-.1 3-.8 4-2.2" fill="none" stroke="#33260a" stroke-width="1.6" stroke-linecap="round"/></svg>';
  /* 最近與破冰話題：沒填的不顯示 */
  const now = p => `${p.recent ? `<h3 class="pnow">${LOOK}最近</h3><p>${esc(p.recent)}</p>` : ''}${(p.topics || []).length ? `<h3 class="pnow">破冰話題<small>我喜歡聊什麼</small></h3><ul class="ptop">${p.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
  const full = p => `<div class="pface">${face(p.avatar, p.nickname, 104)}<h2>${esc(p.nickname)}</h2>${p.online ? '<span class="small mute">在線上</span>' : ''}</div><div class="card pview">${body(p)}</div>`;
  /* 卡片上的理想型是公開當時的內容。之後改了設定，要在卡片編輯更新才會換 */
  const idealOld = l => (l || []).some(x => { const y = C.idealList().find(z => z.id === x.id); return !y || y.value !== x.value || y.level !== x.level; });
  const refresh = async () => { S.profile = await API.profile.get(); return S.profile; };

  /* ---------- 查看個人檔案 ---------- */
  VIEWS.user = () => { const u = V.up || {}, p = u.p; return `<div class="psoc">${subTop(u.me ? '別人看到的你' : '個人簡介', 'data-a="upBack"')}<div class="pad">${!p ? '<div class="spinrow"><i class="spin" role="status" aria-label="載入中"></i></div>' : `${u.me ? `<p class="note">${p.bio_draft ? '你還沒寫簡介，別人目前看到的是系統草稿。' : '只會顯示你在個人簡介打開的項目。'}</p>` : ''}${full(p)}${u.me ? `<button class="btn block" style="margin-top:16px" data-a="pfOpen">${ic('edit')}編輯個人簡介</button>` : '<p class="note" style="margin-top:12px">這是對方自己決定公開的內容。</p>'}`}</div></div>`; };
  async function openUser(id, back) {
    const me = id === 'me'; V.up = { me, id, back }; try { const p = await (me ? API.profile.preview() : API.profile.of(id)); V.up = { me, id, back, p }; go('user'); } catch (e) { V.up = null; failToast(e); }
  }
  /* 聊天室裡看對方，打開和配對頁同一張個人卡片（js/friends.js） */
  A.userOpen = id => { if (id === 'me') return A.pfOpen(); if (V.chat) return A.chatCard(id); const r = V.route; V.sheet = null; renderSheet(); return openUser(id, () => go(r === 'user' ? 'persona' : r)); };
  A.upBack = () => { const b = V.up && V.up.back; return b ? b() : go('persona'); };

  /* ---------- 卡片編輯 ----------
   * 畫面照配對頁的樣子，點哪一塊就在原地改。修改自動暫存成草稿，按「公開」別人才看得到。
   * V.pc：{ d 表單內容, base 已公開的內容, open 正在編輯的區塊, st 暫存狀態, undo 魔法棒生成前的內容, busy } */
  const copy = o => JSON.parse(JSON.stringify(o)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const form = p => ({ nickname: p.nickname || '', avatar: copy(p.avatar), photos: copy(R.photosOf(p)), ideal: copy(p.ideal || []), bio: p.bio || '', recent: p.recent || '', topics: (p.topics || []).join('\n'), basics: Object.fromEntries(R.PROFILE_BASICS.map(b => [b.id, { value: '', show: false, ...(p.basics || {})[b.id] }])), interests: (p.interests || []).join('、'), genres: copy(p.genres || []), genresFrom: p.genresFrom || '', recs: LIB.cleanRecs(p.recs), tags: (p.tags || []).join('、'), extras: copy(p.extras || []), autoBio: p.autoBio !== false });
  const out = f => ({ ...f, avatar: f.photos[0] || (f.avatar && f.avatar.kind === 'art' ? f.avatar : null), topics: f.topics.split('\n'), interests: words(f.interests), tags: words(f.tags) }), tidy = f => R.cleanProfile(out(f), true);
  /* 目前公開的內容。還沒公開過的人，別人看到的是依公開 Persona 欄位整理的資料，從那裡開始改 */
  const live = () => { const p = S.profile, d = R.draftProfile(S.persona); return form(p.own ? p : { ...p, basics: d.basics, interests: d.interests }); };
  const fresh = () => { const base = live(), d = S.profile.pending ? form(S.profile.pending) : copy(base); V.pc = { d, base, open: '', st: '', undo: null, busy: false }; };
  const changed = () => !same(tidy(V.pc.d), tidy(V.pc.base));
  let timer = 0, chain = Promise.resolve(), waiting = false;
  /* 暫存：停手半秒後送出，依序執行。改回和公開版一樣時，草稿就拿掉 */
  function flush() {
    clearTimeout(timer); if (!waiting) return chain; waiting = false; const pc = V.pc, d = tidy(pc.d), diff = changed();
    return chain = chain.then(async () => { try { if (diff) await API.profile.saveDraft(d); else await API.profile.dropDraft(); S.profile.pending = diff ? d : null; if (!waiting) pc.st = ''; } catch (e) { console.warn(e.message); pc.st = 'fail'; waiting = true; } paintBar(); });
  }
  const touch = () => { waiting = true; V.pc.st = 'saving'; paintBar(); clearTimeout(timer); timer = setTimeout(flush, 500); };
  const bar = () => { const c = V.pc, on = changed(), t = c.st === 'fail' ? '草稿沒有存成功' : c.st === 'saving' ? '正在暫存…' : on ? '有未公開的修改' : S.profile.own ? '已公開，沒有新的修改' : '還沒公開過';
    return `<span class="grow"><b class="${on ? 'new' : ''}" role="status">${t}</b><small>${c.st === 'fail' ? '<button data-a="ceRetry">再試一次</button>' : on ? '草稿只有你看得到' : S.profile.own ? '別人看到的就是這個版本' : '別人看到系統整理的內容'}</small></span>${on ? '<button class="btn sm line" data-a="ceDrop">放棄修改</button>' : ''}<button class="btn sm" data-a="cePublish" ${on && !c.busy ? '' : 'disabled'}>公開</button>`; };
  const paintBar = () => { const e = $('.cstat'); if (e) e.innerHTML = bar(); };

  const USE = '公開後，配對推薦、候選名單和聊天對象看得到', use = (t, id) => `<p class="use" ${id ? `id="${id}"` : ''}>${t}</p>`, shows = on => on ? USE : '不顯示，只有你看得到';
  const done = '<div class="cdone"><button class="btn sm" data-a="ceOpen" data-v="">完成</button></div>';
  const area = (k, label, max, ph, note) => `<label class="f pfl" for="ce-${k}">${label}</label><textarea class="inp" id="ce-${k}" ${max ? `maxlength="${max}"` : ''} placeholder="${ph}" data-i="ce" data-v="${k}" aria-describedby="ce-${k}-u">${esc(V.pc.d[k])}</textarea>${use(note, `ce-${k}-u`)}`;
  const empty = t => `<p class="cempty">${t}</p>`, tag = '<span class="pstate">系統草稿</span>';
  /* 每一段：[名稱, 沒內容時的提示, 編輯欄]。順序由共用的卡片元件決定 */
  const EDIT = {
    recent: ['最近', () => `<h3 class="pnow">${LOOK}最近</h3>${empty('點這裡寫最近的事。沒寫就不會顯示')}`, () => area('recent', LOOK + '最近', L.recent, '最近在忙什麼、迷上什麼', USE + '。留空就不顯示')],
    basics: ['基本資訊', () => `<h3>基本資訊</h3>${empty('點這裡選擇要公開的項目')}`, d => `<b>基本資訊</b>${R.PROFILE_BASICS.map(b => { const x = d.basics[b.id]; return `<div class="pfb"><label class="f" for="ce-${b.id}">${b.label}${b.unit ? `（${b.unit}）` : ''}</label><div class="row">${b.options ? `<select class="inp grow" id="ce-${b.id}" data-c="ceBasic" data-v="${b.id}" aria-describedby="ce-${b.id}-u"><option value="">未填寫</option>${b.options.map(o => `<option ${o === x.value ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input class="inp grow" id="ce-${b.id}" maxlength="${b.max || 3}" ${b.whole ? 'inputmode="numeric"' : ''} value="${esc(x.value)}" data-i="ceBasic" data-v="${b.id}" aria-describedby="ce-${b.id}-u">`}${swBtn(x.show, '顯示' + b.label, 'ceShow', b.id)}</div>${use((b.hint || '') + (x.value ? shows(x.show) : '還沒填寫，不會顯示'), `ce-${b.id}-u`)}</div>`; }).join('')}`],
    interests: ['興趣', () => `<h3>興趣</h3>${empty('點這裡填興趣')}`, d => `<label class="f" for="ce-interests">興趣（用頓號分開，最多 ${L.interests} 個）</label><input class="inp" id="ce-interests" value="${esc(d.interests)}" data-i="ce" data-v="interests" aria-describedby="ce-int-u">${use(USE, 'ce-int-u')}`],
    genres: ['喜歡的主題和標籤', () => `<h3>喜歡的主題和標籤</h3>${empty('點這裡選主題、標籤和推薦的劇本。沒選就不會顯示')}`, d => { const l = liked().filter(x => !d.genres.includes(x)); return `<b id="ce-genres-l">喜歡的主題和標籤</b><p class="use" role="status">已選 ${d.genres.length} 個，最多 ${TH.MAX_LIKES} 個</p>${TH.LIKE_GROUPS.map(g => `<h4 class="qh" id="ce-g-${g.name}">${g.name}</h4><div class="chips cgen" role="group" aria-labelledby="ce-g-${g.name}">${g.tags.map(x => { const on = d.genres.includes(x); return `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-a="ceGenre" data-v="${x}">${x}</button>`; }).join('')}</div>`).join('')}${fromNote(d)}${use(USE + '。沒選就不顯示，也不影響相容度')}
        ${l.length ? `<button type="button" class="btn line sm block" data-a="ceGenreLiked">帶入我的故事喜好：${l.join('、')}</button>` : ''}${recEdit(d)}`; }],
    bio: ['個人簡介', () => `<h3>個人簡介</h3>${empty('點這裡介紹自己')}`, d => `${area('bio', '個人簡介', L.bio, '用自己的話介紹自己', USE)}
        <div class="row between cauto"><span><b>沒寫時顯示系統草稿</b><br><span class="use">只用你公開的資料整理，適用簡介和破冰話題</span></span>${swBtn(d.autoBio, '沒寫時顯示系統草稿', 'ceAuto')}</div>`],
    topics: ['破冰話題', () => `<h3 class="pnow">破冰話題<small>我喜歡聊什麼</small></h3>${empty('點這裡寫喜歡聊的事。沒寫就不會顯示')}`, () => area('topics', '破冰話題（我喜歡聊什麼）', 0, `一行一個，最多 ${L.topics} 個，每個 ${L.topic} 字以內`, USE + '。配對成功後，對方可以點來開場')],
    tags: ['個人標籤', () => `<h3>個人標籤</h3>${empty('例如：慢熟、愛拍照')}`, d => `<label class="f" for="ce-tags">個人標籤（用頓號分開，最多 ${L.tags} 個）</label><input class="inp" id="ce-tags" value="${esc(d.tags)}" placeholder="例如：慢熟、愛拍照" data-i="ce" data-v="tags" aria-describedby="ce-tag-u">${use(USE, 'ce-tag-u')}`],
    extras: ['其他想展示的', () => `<h3>其他想展示的</h3>${empty('例如：最喜歡的書')}`, d => `<b>其他想展示的</b>${d.extras.map((x, i) => `<div class="pfx"><div class="row"><input class="inp grow" maxlength="${L.extraLabel}" value="${esc(x.label)}" placeholder="標題，例如：最喜歡的書" aria-label="第 ${i + 1} 項標題" data-i="ceExtra" data-v="${i}|label"><button type="button" class="ibtn" data-a="ceExtraDel" data-v="${i}" aria-label="移除第 ${i + 1} 項">${ic('close')}</button></div><input class="inp" maxlength="${L.extraValue}" value="${esc(x.value)}" placeholder="內容" aria-label="第 ${i + 1} 項內容" data-i="ceExtra" data-v="${i}|value"></div>`).join('')}${use(USE)}${d.extras.length < L.extras ? `<button type="button" class="btn line sm block" data-a="ceExtraAdd">${ic('plus')}新增一項</button>` : ''}`],
    photos: ['更多照片', () => `<h3>更多照片</h3>${empty('第 2 張以後的照片會顯示在這裡')}`],
    ideal: ['理想型', () => `<h3>理想型</h3>${empty('目前沒有公開任何條件，別人看不到這一段')}`, d => { const l = C.idealList(); return `<b>理想型</b>${use('打開的條件會放上卡片。沒打開的不會顯示給對方，但仍會用來配對。')}
        ${l.map(x => { const on = d.ideal.some(y => y.id === x.id); return `<div class="pfb row between"><span class="grow"><b>${esc(x.label)}</b><small class="cid">${x.level === 'must' ? '必要' : '加分'}　${esc(x.value)}</small>${use(on ? USE : '不公開，只用來配對')}</span>${swBtn(on, '公開' + x.label, 'ceIdeal', x.id)}</div>`; }).join('') || empty('你還沒有設定理想型')}
        <button type="button" class="btn line sm block" data-a="toIdeal">前往理想型設定</button>`; }]
  };
  /* 推薦的劇本：自己挑，上限在 js/engine/library.js 的 RECS。選過但現在沒有公開的留在清單裡，只有本人看得到，可以移除 */
  const recEdit = d => `<b class="recl">推薦的劇本（${d.recs.length}/${LIB.RECS.max}）</b>${d.recs.map(id => { const s = open(id), t = s ? s.title : (C.scriptById(id).title || '這部劇本'); return `<div class="recw"><span class="th">${img(coverUrl(s || C.scriptById(id)), '')}</span><span class="grow"><b>${esc(t)}</b>${s ? '' : '<small>目前沒有公開，別人看不到</small>'}</span><button type="button" class="ibtn" data-a="ceRecDel" data-v="${esc(id)}" aria-label="不再推薦《${esc(t)}》">${ic('close')}</button></div>`; }).join('')}${use(USE + '。卡片上先顯示 2 個名稱，其他的點書本展開')}<button type="button" class="btn line sm block" data-a="ceRecs">${ic('book')}${d.recs.length ? '調整推薦的劇本' : '選擇推薦的劇本'}</button>`;
  /* 類型是怎麼推算的，只在自己的編輯頁顯示 */
  const fromNote = d => d.genresFrom ? use((d.genresFrom === 'act' ? '依你在劇本庫的瀏覽、收藏與遊玩紀錄推算' : '劇本庫的紀錄還不夠，依你公開的 Persona 資料推算') + '。這行只有你看得到') : '';
  /* 選過的故事喜好對應到的類型。只給本人參考，按了才放進草稿 */
  const liked = () => TH.cleanLikes((S.interests || {}).picks);
  const swBtn = (on, name, a, v) => `<button type="button" class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${name}" data-a="${a}" ${v ? `data-v="${v}"` : ''}></button>`;
  const card = () => {
    const c = V.pc, d = c.d, p = R.publicProfile('me', { ...tidy(d), own: true }, S.persona), n = d.photos.length;
    const wrap = (k, html) => {
      if (k === 'cond') return html; const [name, none, edit] = EDIT[k], drafted = k === 'bio' && p.bio_draft || k === 'topics' && p.topics_draft;
      if (c.open === k && edit) return `<section class="ced on" aria-label="編輯${name}">${edit(d)}${done}</section>`;
      const old = k === 'ideal' && idealOld(d.ideal) ? `<div class="cold"><p>你改過理想型設定，卡片上還是之前的內容。</p><button class="btn sm ghost" data-a="ceIdealSync">更新內容</button></div>` : '';
      return `<section class="ced">${k === 'bio' && !p.bio ? none() : html || none()}${drafted ? tag : ''}${k === 'genres' ? fromNote(d) : ''}<button class="cedb" ${k === 'photos' ? 'data-a="cePhoto"' : `data-a="ceOpen" data-v="${k}"`} aria-label="編輯${name}">${ic('edit')}</button></section>${old}`;
    };
    return `<div class="cstat">${bar()}</div>
    ${C.CARD.view(p, { wrap, cls: 'cardme' + (c.busy ? ' busy' : ''), label: '你的卡片',
      mark: `<span class="cmark" aria-hidden="true"><span>${C.cicon('yes')}<b>符合幾項</b></span></span>`,
      cond: '<div class="cond cphold"><b>符合幾項條件</b><p class="use">對方會在照片右下角看到你符合幾項，點開看明細。依對方的理想型計算，不能編輯。</p></div>',
      foot: '<div class="cond cphold"><b>推薦依據</b><p class="use">示意區塊。對方會在這裡看到為什麼推薦你，由系統依雙方的理想型計算，不能編輯。</p></div>',
      over: `<button class="cpick" data-a="cePhoto" aria-label="編輯照片與暱稱，目前 ${n} 張照片">${ic('photo')}照片 ${n}/${L.photos}</button><button class="ov" data-a="cePhoto" aria-label="編輯暱稱與照片"><h2><span class="nm">${esc(p.nickname || '還沒填暱稱')}</span>${ic('edit')}</h2></button>` })}
    ${c.open ? '' : `<div class="cwand">${c.undo ? `<button class="btn sm wundo" data-a="ceUndo">${ic('undo')}復原生成前</button>` : ''}<button class="wandb" data-a="ceWand" aria-label="一鍵生成卡片" title="一鍵生成" ${c.busy ? 'disabled aria-busy="true"' : ''}>${ic('wand')}</button></div>`}`;
  };
  const view = () => { if (!V.pc) fresh(); return card(); };
  const onCard = () => V.route === 'persona' && V.ptab === 'card';
  /* 進入分頁時重新讀取；還有沒送出的修改就沿用 */
  async function enter() { if (V.pc && (waiting || V.pc.busy)) return; try { await refresh(); } catch (e) { return failToast(e); } if (waiting || V.pc && V.pc.open) return; const undo = V.pc && V.pc.undo; fresh(); V.pc.undo = undo; if (onCard()) render(); }
  A.pfOpen = () => { V.sheet = null; renderSheet(); if (V.route !== 'persona') go('persona'); if (V.route !== 'persona') return; A.ptab('card'); };

  A.ceOpen = k => { if (V.pc.busy) return; V.pc.open = k; render(); const e = k && $(k === 'basics' ? '#ce-gender' : k === 'extras' ? '.pfx input' : k === 'ideal' || k === 'genres' ? '.ced.on button' : '#ce-' + k); if (e) { e.focus({ preventScroll: true }); e.closest('.ced').scrollIntoView({ block: 'nearest' }); if (e.tagName !== 'BUTTON' && e.setSelectionRange && e.value) e.setSelectionRange(e.value.length, e.value.length); } };
  I.ce = el => { V.pc.d[el.dataset.v] = el.value; touch(); };
  /* 第一次填寫時預設不顯示，由使用者打開。年薪（auto）填了就打開，清空就關掉，都還要按公開 */
  const basic = (k, v) => { const x = V.pc.d.basics[k], b = R.PROFILE_BASICS.find(z => z.id === k), first = !x.value !== !v; x.value = v; if (b.auto && first) { x.show = !!v; const w = $(`[data-a=ceShow][data-v="${k}"]`); if (w) { w.classList.toggle('on', x.show); w.setAttribute('aria-checked', x.show); } } const u = $(`#ce-${k}-u`), wrong = b.whole && v && !R.wholeOk(b, v.normalize('NFKC').trim()); if (u) { u.textContent = wrong ? b.label + '請填整數，改好才能公開' : (b.hint || '') + (v ? shows(x.show) : '還沒填寫，不會顯示'); u.classList.toggle('bad', !!wrong); } touch(); };
  I.ceBasic = el => basic(el.dataset.v, el.value); CH.ceBasic = el => basic(el.dataset.v, el.value);
  A.ceShow = k => { const x = V.pc.d.basics[k]; if (!x.value) return toast('先填寫內容，才能顯示'); x.show = !x.show; touch(); render(); };
  A.ceAuto = () => { V.pc.d.autoBio = !V.pc.d.autoBio; touch(); render(); };
  I.ceExtra = el => { const [i, k] = el.dataset.v.split('|'); V.pc.d.extras[+i][k] = el.value; touch(); };
  A.ceExtraAdd = () => { V.pc.d.extras.push({ label: '', value: '' }); render(); const l = document.querySelectorAll('.pfx .grow'); if (l.length) l[l.length - 1].focus(); };
  A.ceExtraDel = i => { V.pc.d.extras.splice(+i, 1); touch(); render(); };

  A.cePhoto = () => { if (V.pc.busy) return; V.sheet = { k: 'cePhoto' }; renderSheet(); };
  /* 照片：第 1 張是主照片。可以一次選多張，也能逐張更換、刪除、調整順序 */
  SHEETS.cePhoto = () => { const l = V.pc.d.photos, n = l.length, b = (a, i, icon, t, off) => `<button type="button" data-a="${a}" data-v="${i}" aria-label="${t}" title="${t}" ${off ? 'disabled' : ''}>${ic(icon)}</button>`;
    return `<h3>照片與暱稱</h3><div class="stack" style="margin-top:12px"><div><label class="f" for="ce-name">暱稱</label><input class="inp" id="ce-name" maxlength="${L.nickname}" value="${esc(V.pc.d.nickname)}" data-i="ceName" aria-describedby="ce-name-u" aria-invalid="${nameNote(V.pc.d.nickname)[1]}"><p class="use${nameNote(V.pc.d.nickname)[1] ? ' bad' : ''}" id="ce-name-u" role="status">${esc(nameNote(V.pc.d.nickname)[0])}</p></div>
    <div><div class="row between"><b>照片</b><span class="use" role="status">${n} / ${L.photos} 張</span></div>${use(n < L.photosMin ? `公開卡片需要 ${L.photosMin} 到 ${L.photos} 張，還差 ${L.photosMin - n} 張。草稿會先幫你存著。` : USE)}${use('比例在直式 3:4 到橫式 4:3 之間，超出的部分會置中裁掉，可以按「裁剪」調整。')}
      <ul class="cph">${l.map((x, i) => `<li><div class="cphi"><img src="${esc(x.photo)}" alt="第 ${i + 1} 張照片">${i ? '' : '<span>主照片</span>'}<button type="button" class="cphc" data-a="ceCrop" data-v="${i}" aria-label="裁剪第 ${i + 1} 張照片">${ic('crop')}裁剪</button></div><div class="cphb">${b('cePhMove', `${i}|-1`, 'back', `第 ${i + 1} 張往前移`, !i)}${b('cePhMove', `${i}|1`, 'chev', `第 ${i + 1} 張往後移`, i === n - 1)}<label title="更換">${ic('refresh')}<input type="file" accept="image/*" data-c="cePhoto" data-v="${i}" aria-label="更換第 ${i + 1} 張照片"></label>${b('cePhDel', i, 'close', `刪除第 ${i + 1} 張照片`)}</div></li>`).join('')}
        ${n < L.photos ? `<li><label class="cphadd">${ic('plus')}新增照片<input type="file" accept="image/*" multiple data-c="cePhoto" aria-label="新增照片"></label></li>` : ''}</ul></div>
    <p class="note">年齡、地區和職業在卡片的「基本資訊」修改。</p><button class="btn block" data-a="closeSheet">完成</button></div>`; };
  /* 暱稱欄位下方的說明：[文字, 是否要修正]。以前取的長名字可以留著，別人看到的是截短的樣子 */
  const nameNote = v => { v = v.replace(/\s+/g, ' ').trim(); return !v ? ['暱稱不能空白，填好才能公開', true] : !R.nameErr(v) ? [`${R.NAME_HINT}。${USE}`, false] : v === S.profile.nickname ? [`這個名字比較長，畫面上會顯示成「${R.shortName(v)}」。改名時${R.NAME_HINT}。`, false] : [R.nameErr(v) + '。改短才能公開', true]; };
  I.ceName = el => { V.pc.d.nickname = el.value; const u = $('#ce-name-u'), [t, bad] = nameNote(el.value); if (u.textContent !== t) u.textContent = t; u.classList.toggle('bad', bad); el.setAttribute('aria-invalid', bad); touch(); const h = $('.cardme .ov .nm'); if (h) h.textContent = R.shortName(el.value.trim()) || '還沒填暱稱'; };
  A.cePhMove = v => { const [i, k] = v.split('|').map(Number), l = V.pc.d.photos; if (!l[i + k]) return; [l[i], l[i + k]] = [l[i + k], l[i]]; touch(); render(); const b = $(`[data-a=cePhMove][data-v="${i + k}|${k}"]`); if (b && !b.disabled) b.focus(); };
  A.cePhDel = i => { V.pc.d.photos.splice(+i, 1); touch(); render(); };
  /* 照片比例在直式 3:4 到橫式 4:3 之間，超出的部分裁掉。沒有調整就置中裁剪。
     存下來和公開的只有裁剪後的圖，重新編碼時會去掉拍攝地點等資訊；原圖只留在這次開啟的頁面裡，方便再調整 */
  const RMIN = 3 / 4, RMAX = 4 / 3, SHAPES = [['直式 3:4', RMIN], ['方形', 1], ['橫式 4:3', RMAX]], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), origin = new Map();
  const pic = async src => { const im = new Image(); im.src = src; await im.decode(); if (!im.naturalWidth || !im.naturalHeight) throw new Error('empty'); return im; };
  const natural = im => clamp(im.naturalWidth / im.naturalHeight, RMIN, RMAX);
  /* 裁剪框：r 比例、z 放大倍數、x 與 y 是中心在原圖的位置（0 到 1）。順便把中心限制在圖片內 */
  function cropBox(c) {
    const W = c.im.naturalWidth, H = c.im.naturalHeight, w = Math.min(W, H * c.r) / c.z, h = w / c.r;
    c.x = clamp(c.x, w / 2 / W, 1 - w / 2 / W); c.y = clamp(c.y, h / 2 / H, 1 - h / 2 / H); return { x: c.x * W - w / 2, y: c.y * H - h / 2, w, h, W, H };
  }
  function bake(c) {
    const a = cropBox(c), cv = document.createElement('canvas'), long = Math.max(a.w, a.h); let photo = '';
    for (const [size, q] of [[960, .8], [800, .78], [720, .75], [600, .72], [480, .68], [360, .6], [200, .5]]) { const k = Math.min(1, size / long); cv.width = Math.max(1, Math.round(a.w * k)); cv.height = Math.max(1, Math.round(a.h * k)); cv.getContext('2d').drawImage(c.im, a.x, a.y, a.w, a.h, 0, 0, cv.width, cv.height); photo = cv.toDataURL('image/jpeg', q); if (photo.length <= 90000) break; }
    origin.set(photo, { im: c.im, r: c.r, z: c.z, x: c.x, y: c.y }); return { kind: 'photo', photo };
  }
  async function shrink(file) { const url = URL.createObjectURL(file); try { const im = await pic(url); return bake({ im, r: natural(im), z: 1, x: .5, y: .5 }); } catch (e) { URL.revokeObjectURL(url); throw e; } }
  /* 調整裁剪範圍：拖曳移動，兩指或拉桿縮放，方向鍵也能移動 */
  A.ceCrop = async i => {
    const p = V.pc.d.photos[+i]; if (!p) return; let c = origin.get(p.photo);
    try { if (!c) { const im = await pic(p.photo); c = { im, r: natural(im), z: 1, x: .5, y: .5, only: true }; } } catch (e) { return toast('這張圖片無法使用，請換一張'); }
    V.sheet = { k: 'ceCrop', i: +i, was: p.photo, c: { ...c } }; renderSheet(); const f = $('.ccrop'); if (f) f.focus({ preventScroll: true });
  };
  const cropCss = c => { const a = cropBox(c); return `width:${a.W / a.w * 100}%;height:${a.H / a.h * 100}%;left:${-a.x / a.w * 100}%;top:${-a.y / a.h * 100}%`; };
  const paintCrop = () => { const s = V.sheet, im = $('.ccrop img'); if (!s || s.k !== 'ceCrop' || !im) return; im.style.cssText = cropCss(s.c); const z = $('#ce-zoom'); if (z) z.value = s.c.z; };
  SHEETS.ceCrop = s => { const c = s.c, n = natural(c.im), l = SHAPES.some(x => Math.abs(x[1] - n) < .01) ? SHAPES : [['原比例', n]].concat(SHAPES);
    return `<h3>調整裁剪範圍</h3><p class="small mute">拖曳照片移動位置，用兩指或拉桿放大。框內就是別人看到的樣子。</p>
    <div class="ccwrap"><div class="ccrop" tabindex="0" role="group" aria-label="裁剪範圍，用方向鍵移動" style="aspect-ratio:${c.r};width:min(100%,calc(42vh*${c.r}))"><img src="${esc(c.im.src)}" alt="第 ${s.i + 1} 張照片" draggable="false" style="${cropCss(c)}"></div></div>
    <div class="chips ccs" role="group" aria-label="照片比例">${l.map(([t, r]) => `<button class="chip ${Math.abs(r - c.r) < .01 ? 'on' : ''}" aria-pressed="${Math.abs(r - c.r) < .01}" data-a="ceShape" data-v="${r}">${t}</button>`).join('')}</div>
    <label class="f" for="ce-zoom">放大</label><input type="range" id="ce-zoom" min="1" max="4" step="0.01" value="${c.z}" data-i="ceZoom">
    ${c.only ? '<p class="note">原圖沒有保存，只能在目前的範圍內再裁。想看到更大的範圍，請重新選照片。</p>' : ''}
    <div class="row" style="margin-top:12px"><button class="btn line grow" data-a="cePhoto">取消</button><button class="btn grow" data-a="ceCropOk">套用</button></div>`; };
  A.ceShape = r => { V.sheet.c.r = +r; renderSheet(); const b = $(`[data-a=ceShape][data-v="${r}"]`); if (b) b.focus(); };
  I.ceZoom = el => { V.sheet.c.z = clamp(+el.value || 1, 1, 4); paintCrop(); };
  A.ceCropOk = () => { const s = V.sheet, l = V.pc.d.photos, i = l[s.i] && l[s.i].photo === s.was ? s.i : l.findIndex(x => x.photo === s.was); if (i >= 0) { l[i] = bake(s.c); touch(); } A.cePhoto(); render(); };
  const crop = () => V.sheet && V.sheet.k === 'ceCrop' ? V.sheet.c : null, move = (dx, dy) => { const c = crop(), b = $('.ccrop').getBoundingClientRect(), a = cropBox(c); c.x -= dx / b.width * a.w / a.W; c.y -= dy / b.height * a.h / a.H; paintCrop(); };
  const touches = new Map(), span = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  document.addEventListener('pointerdown', e => { const f = e.target.closest && e.target.closest('.ccrop'); if (!f || !crop() || e.button) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { f.setPointerCapture(e.pointerId); } catch (x) {} });
  document.addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId), c = crop(); if (!t || !c) return; const n = touches.size, was = n === 2 ? span() : 0, dx = e.clientX - t.x, dy = e.clientY - t.y; t.x = e.clientX; t.y = e.clientY;
    if (was > 0) c.z = clamp(c.z * span() / was, 1, 4); move(dx / n, dy / n);
  });
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, e => touches.delete(e.pointerId)));
  document.addEventListener('keydown', e => { const d = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (!d || !crop() || !e.target.classList.contains('ccrop')) return; e.preventDefault(); move(...d); });
  CH.cePhoto = async el => {
    const pc = V.pc, at = el.dataset.v, files = [...el.files], room = L.photos - pc.d.photos.length, take = at != null ? files.slice(0, 1) : files.slice(0, room); let bad = 0;
    const got = (await Promise.all(take.map(f => shrink(f).catch(() => { bad++; return null; })))).filter(Boolean); if (V.pc !== pc) return;
    if (at != null) { if (got[0] && pc.d.photos[at]) pc.d.photos[at] = got[0]; } else pc.d.photos = pc.d.photos.concat(got).slice(0, L.photos);
    if (got.length) { touch(); render(); } if (bad) toast(`${bad} 張圖片無法使用，請換一張`); else if (at == null && files.length > room) toast(`最多 ${L.photos} 張，多的沒有加入`);
  };
  const setGenres = f => { const l = TH.LIKES.filter(f); if (l.length > TH.MAX_LIKES && l.length > V.pc.d.genres.length) return C.toast(`最多選 ${TH.MAX_LIKES} 個`); V.pc.d.genres = l; V.pc.d.genresFrom = ''; touch(); render(); };
  A.ceGenre = v => { const l = V.pc.d.genres; setGenres(x => x === v ? !l.includes(x) : l.includes(x)); const b = $(`[data-a=ceGenre][data-v="${v}"]`); if (b) b.focus({ preventScroll: true }); };
  A.ceGenreLiked = () => { const l = V.pc.d.genres.concat(liked()); setGenres(x => l.includes(x)); };
  /* 挑選推薦的劇本。清單是公開劇本庫；打字與勾選只更新清單，輸入框不會失去焦點 */
  const recList = s => { const on = V.pc.d.recs, full = on.length >= LIB.RECS.max, q = s.q.trim(), l = S.scripts.filter(x => !q || [x.title, ...TH.all(x)].some(t => t.includes(q)));
    return `<p class="use" role="status">已選 ${on.length} 部，最多 ${LIB.RECS.max} 部${full ? '。想換的話，先取消一部' : ''}</p>${l.length ? `<div class="prg pick">${l.map(x => { const k = on.includes(x.id); return `<button type="button" class="prc${k ? ' on' : ''}" aria-pressed="${k}" data-a="ceRec" data-v="${esc(x.id)}" ${full && !k ? 'disabled' : ''}><span class="im">${img(coverUrl(x), '')}${k ? `<i>${ic('tick')}</i>` : ''}</span><b>${esc(x.title)}</b></button>`; }).join('')}</div>` : '<p class="empty">找不到符合的劇本</p>'}`; };
  SHEETS.ceRecs = s => `<h3>推薦的劇本</h3><div class="rsearch">${ic('search')}<input class="inp" type="search" enterkeyhint="search" maxlength="20" value="${esc(s.q)}" placeholder="劇本名稱、主題或標籤" aria-label="搜尋劇本" data-i="ceRecQ"></div><div id="ce-recs">${recList(s)}</div><div class="recdone"><button class="btn block" data-a="closeSheet">完成</button></div>`;
  const paintRecs = () => { const e = $('#ce-recs'); if (e) e.innerHTML = recList(V.sheet); };
  I.ceRecQ = el => { V.sheet.q = el.value; paintRecs(); };
  A.ceRecs = () => { V.sheet = { k: 'ceRecs', q: '' }; renderSheet(); };
  A.ceRec = id => { const r = LIB.toggleRec(V.pc.d.recs, id); if (r.full) return toast(`最多推薦 ${LIB.RECS.max} 部，先取消一部再選`); V.pc.d.recs = r.list; touch(); render(); paintRecs(); const b = $(`#ce-recs [data-v="${id}"]`); if (b) b.focus({ preventScroll: true }); };
  A.ceRecDel = id => { V.pc.d.recs = V.pc.d.recs.filter(x => x !== id); touch(); render(); const b = $('[data-a=ceRecs]'); if (b) b.focus({ preventScroll: true }); };
  A.ceIdeal = id => { const d = V.pc.d, has = d.ideal.some(x => x.id === id), l = C.idealList(); d.ideal = l.filter(x => x.id === id ? !has : d.ideal.some(y => y.id === x.id)); touch(); render(); };
  A.ceIdealSync = () => { const d = V.pc.d; d.ideal = C.idealList().filter(x => d.ideal.some(y => y.id === x.id)); touch(); render(); };

  A.ceRetry = () => { waiting = true; V.pc.st = 'saving'; paintBar(); flush(); };
  A.ceDrop = () => { V.sheet = { k: 'ceDrop' }; renderSheet(); };
  SHEETS.ceDrop = () => `<h3>放棄還沒公開的修改？</h3><p class="small">卡片會回到${S.profile.own ? '上次公開的版本' : '依你公開資料整理的內容'}，這次的草稿會刪除。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="ceDropOk">放棄修改</button><button class="btn line block" data-a="closeSheet">繼續編輯</button></div>`;
  A.ceDropOk = async () => { V.sheet = null; renderSheet(); clearTimeout(timer); waiting = false; await chain; try { S.profile = await API.profile.dropDraft(); } catch (e) { return failToast(e); } fresh(); render(); toast('已回到公開的版本'); };
  /* 公開：先把最後的修改存好，再由後端檢查並取代公開的版本 */
  A.cePublish = async () => {
    const pc = V.pc; if (pc.busy) return;
    try { R.publishable(out(pc.d), S.profile); } catch (e) { const age = R.PROFILE_BASICS.find(b => e.message.startsWith(b.label)); toast(e.message); return age ? A.ceOpen('basics') : A.cePhoto(); }
    pc.busy = true; pc.open = ''; render();
    try { waiting = true; await flush(); if (pc.st === 'fail') throw new Error('草稿沒有存成功，請再試一次'); S.profile = await API.profile.publish(); fresh(); render(); toast('已公開，別人會看到新的卡片'); C.scanBody(); } catch (e) { pc.busy = false; render(); failToast(e); }
  };
  A.ceWand = async () => {
    const pc = V.pc; if (pc.busy) return; pc.busy = true; pc.open = ''; render();
    try { const was = copy(pc.d), w = await API.profile.compose({ ...out(pc.d), photos: [], avatar: null }); if (V.pc !== pc) return; pc.d = { ...form(w.card), photos: was.photos, avatar: was.avatar }; pc.undo = was; touch(); if (!w.ai) toast(w.only ? '沒有公開的資料可以寫簡介，只推算了喜歡的主題和標籤' : '目前沒有接上 AI，只補上空白的部分和喜歡的主題、標籤'); } catch (e) { failToast(e); }
    pc.busy = false; if (onCard()) { render(); if (pc.undo) $('#view').scrollTop = 0; }
  };
  A.ceUndo = () => { V.pc.d = V.pc.undo; V.pc.undo = null; V.pc.open = ''; touch(); render(); toast('已復原'); };
  addEventListener('beforeunload', e => { if (waiting) { flush(); e.preventDefault(); e.returnValue = ''; } });

  return { recs, face, now, body, full, chips, refresh, idealOld, view, enter };
};
