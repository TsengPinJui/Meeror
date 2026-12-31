/* =====================================================================
 * 個人簡介：給別人看的資料。和 Persona（給 AI 用）分開儲存，互不覆蓋。
 *   view 是「我」的卡片編輯分頁；user 查看別人的公開簡介。
 * 別人的資料一律來自後端過濾後的 publicProfile，畫面不自行決定能不能看。
 * ===================================================================== */
window.MEEROR_PROFILE = function (C) {
  const { API, S, V, VIEWS, SHEETS, A, F, I, CH, $, esc, ic, av, subTop, toast, failToast, render, renderSheet, go, openChat } = C, R = window.MeerorEngine.social, L = R.LIMIT;
  const HUES = [220, 190, 160, 40, 20, 340, 300, 265], words = t => [...new Set(String(t || '').split(/[、,，;；\n]/).map(x => x.trim()).filter(Boolean))];
  /* 頭像：插畫或自己上傳的照片。照片只接受後端檢查過的 data: 圖片 */
  const face = (a, name, size) => a && a.kind === 'photo' ? `<div class="av" style="width:${size}px;height:${size}px"><img src="${esc(a.photo)}" alt="${esc(name || '')}的頭像"></div>` : av(name || '', (a || {}).hue, size);
  const chips = l => `<div class="ptags">${l.map(t => `<span>#${esc(t)}</span>`).join('')}</div>`;
  const basicsOf = p => p.basics.length ? `<dl class="pfields">${p.basics.map(b => `<div><dt>${esc(b.label)}</dt><dd>${esc(b.value)}${b.unit ? ' ' + esc(b.unit) : ''}</dd></div>`).join('')}</dl>` : '';
  /* 簡介的主要內容，配對推薦、聊天對象與候選名單共用 */
  const body = (p, { bio = true, interests = true, recent = true } = {}) => `${bio ? `<p class="pbio">${esc(p.bio || '還沒有填寫簡介')}</p>` : ''}${recent ? now(p) : ''}${basicsOf(p)}${interests && p.interests.length ? `<h3>興趣</h3>${chips(p.interests)}` : ''}${p.tags.length ? `<h3>個人標籤</h3>${chips(p.tags)}` : ''}${p.extras.map(x => `<h3>${esc(x.label)}</h3><p>${esc(x.value)}</p>`).join('')}`;
  /* 眼睛看向右邊的微笑表情 */
  const LOOK = '<svg class="look" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#ffd35c"/><ellipse cx="9.6" cy="9.6" rx="2.6" ry="3" fill="#fff"/><ellipse cx="16.4" cy="9.6" rx="2.6" ry="3" fill="#fff"/><circle cx="10.9" cy="9.8" r="1.35" fill="#33260a"/><circle cx="17.7" cy="9.8" r="1.35" fill="#33260a"/><path d="M8.6 15.2c1.3 1.7 2.9 2.4 4.6 2.3 1.6-.1 3-.8 4-2.2" fill="none" stroke="#33260a" stroke-width="1.6" stroke-linecap="round"/></svg>';
  /* 最近與破冰話題：沒填的不顯示 */
  const now = p => `${p.recent ? `<h3 class="pnow">${LOOK}最近</h3><p>${esc(p.recent)}</p>` : ''}${(p.topics || []).length ? `<h3 class="pnow">破冰話題<small>我喜歡聊什麼</small></h3><ul class="ptop">${p.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
  const full = p => `<div class="pface">${face(p.avatar, p.nickname, 104)}<h2>${esc(p.nickname)}</h2>${p.online ? '<span class="small mute">在線上</span>' : ''}</div><div class="card pview">${body(p)}</div>`;
  const refresh = async () => { S.profile = await API.profile.get(); return S.profile; };

  /* ---------- 查看個人檔案 ---------- */
  VIEWS.user = () => { const u = V.up || {}, p = u.p; return `<div class="psoc">${subTop(u.me ? '別人看到的你' : '個人簡介', 'data-a="upBack"')}<div class="pad">${!p ? '<p class="empty">載入中…</p>' : `${u.me ? `<p class="note">${p.bio_draft ? '你還沒寫簡介，別人目前看到的是系統草稿。' : '只會顯示你在個人簡介打開的項目。'}</p>` : ''}${full(p)}${u.me ? `<button class="btn block" style="margin-top:16px" data-a="pfOpen">${ic('edit')}編輯個人簡介</button>` : '<p class="note" style="margin-top:12px">這是對方自己決定公開的內容。</p>'}`}</div></div>`; };
  async function openUser(id, back) {
    const me = id === 'me'; V.up = { me, id, back }; try { const p = await (me ? API.profile.preview() : API.profile.of(id)); V.up = { me, id, back, p }; go('user'); } catch (e) { V.up = null; failToast(e); }
  }
  A.userOpen = id => { if (id === 'me') return A.pfOpen(); const r = V.route, chat = V.chat && V.chat.meta.id; V.sheet = null; renderSheet(); return openUser(id, chat ? () => openChat(chat) : () => go(r === 'user' ? 'persona' : r)); };
  A.upBack = () => { const b = V.up && V.up.back; return b ? b() : go('persona'); };

  /* ---------- 卡片編輯 ----------
   * 畫面照配對頁的樣子，點哪一塊就在原地改。修改自動暫存成草稿，按「公開」別人才看得到。
   * V.pc：{ d 表單內容, base 已公開的內容, open 正在編輯的區塊, st 暫存狀態, undo 魔法棒生成前的內容, busy } */
  const copy = o => JSON.parse(JSON.stringify(o)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const form = p => ({ nickname: p.nickname || '', avatar: copy(p.avatar), bio: p.bio || '', recent: p.recent || '', topics: (p.topics || []).join('\n'), basics: Object.fromEntries(R.PROFILE_BASICS.map(b => [b.id, { value: '', show: false, ...(p.basics || {})[b.id] }])), interests: (p.interests || []).join('、'), tags: (p.tags || []).join('、'), extras: copy(p.extras || []), autoBio: p.autoBio !== false });
  const out = f => ({ ...f, topics: f.topics.split('\n'), interests: words(f.interests), tags: words(f.tags) }), tidy = f => R.cleanProfile(out(f), true);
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
  /* 一個區塊：平常和別人看到的一樣，點了就在原地變成輸入欄 */
  const sec = (k, name, show, edit) => V.pc.open === k ? `<section class="ced on" aria-label="編輯${name}">${edit()}${done}</section>` : `<section class="ced">${show}<button class="cedb" data-a="ceOpen" data-v="${k}" aria-label="編輯${name}">${ic('edit')}</button></section>`;
  const area = (k, label, max, ph, note) => `<label class="f pfl" for="ce-${k}">${label}</label><textarea class="inp" id="ce-${k}" ${max ? `maxlength="${max}"` : ''} placeholder="${ph}" data-i="ce" data-v="${k}" aria-describedby="ce-${k}-u">${esc(V.pc.d[k])}</textarea>${use(note, `ce-${k}-u`)}`;
  const empty = t => `<p class="cempty">${t}</p>`, tag = '<span class="pstate">系統草稿</span>';
  const card = () => {
    const c = V.pc, d = c.d, p = R.publicProfile('me', { ...tidy(d), own: true }, S.persona), v = k => (p.basics.find(b => b.id === k) || {}).value;
    const pic = d.avatar.kind === 'photo' ? `<img src="${esc(d.avatar.photo)}" alt="你的照片">` : C.portrait({ name: p.nickname, hue: d.avatar.hue });
    return `<div class="cstat">${bar()}</div>
    <article class="mperson cardme ${c.busy ? 'busy' : ''}" aria-label="你的卡片" ${c.busy ? 'inert' : ''}><div class="pic">${pic}
        <button class="cpick" data-a="cePhoto" aria-label="更換照片">${ic('photo')}更換照片</button>
        <button class="ov" data-a="cePhoto" aria-label="編輯暱稱與照片"><h2>${esc(p.nickname || '還沒填暱稱')} <span>${esc(v('age') || '')}</span>${ic('edit')}</h2><span class="loc">${ic('pin')}${esc([v('city'), v('job')].filter(Boolean).join('・') || '未提供地區')}</span></button></div>
      <div class="in">
      ${sec('bio', '個人簡介', `<h3>個人簡介${p.bio_draft ? tag : ''}</h3>${p.bio ? `<p class="pbio">${esc(p.bio)}</p>` : empty('點這裡介紹自己')}`, () => `${area('bio', '個人簡介', L.bio, '用自己的話介紹自己', USE)}
        <div class="row between cauto"><span><b>沒寫時顯示系統草稿</b><br><span class="use">只用你公開的資料整理，適用簡介和破冰話題</span></span><button type="button" class="sw ${d.autoBio ? 'on' : ''}" role="switch" aria-checked="${d.autoBio}" aria-label="沒寫時顯示系統草稿" data-a="ceAuto"></button></div>`)}
      ${sec('recent', '最近', p.recent ? now({ recent: p.recent }) : `<h3 class="pnow">${LOOK}最近</h3>${empty('點這裡寫最近的事。沒寫就不會顯示')}`, () => area('recent', LOOK + '最近', L.recent, '最近在忙什麼、迷上什麼', USE + '。留空就不顯示'))}
      ${sec('topics', '破冰話題', p.topics.length ? now({ topics: p.topics }).replace('</small></h3>', `</small>${p.topics_draft ? tag : ''}</h3>`) : `<h3 class="pnow">破冰話題<small>我喜歡聊什麼</small></h3>${empty('點這裡寫喜歡聊的事。沒寫就不會顯示')}`, () => area('topics', '破冰話題（我喜歡聊什麼）', 0, `一行一個，最多 ${L.topics} 個，每個 ${L.topic} 字以內`, USE + '。配對成功後，對方可以點來開場'))}
      <div class="cond cphold"><b>符合幾項條件</b><p class="use">對方會在這裡看到你符合幾項，依對方的理想型計算，不能編輯。</p></div>
      ${sec('interests', '興趣', `<h3>興趣</h3>${p.interests.length ? `<div class="chips">${p.interests.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : empty('點這裡填興趣')}`, () => `<label class="f" for="ce-interests">興趣（用頓號分開，最多 ${L.interests} 個）</label><input class="inp" id="ce-interests" value="${esc(d.interests)}" data-i="ce" data-v="interests" aria-describedby="ce-int-u">${use(USE, 'ce-int-u')}`)}
      <div class="pbits">
      ${sec('basics', '基本資料', `<h3>基本資料</h3>${basicsOf(p) || empty('點這裡選擇要公開的基本資料')}`, () => `<b>基本資料</b>${R.PROFILE_BASICS.map(b => { const x = d.basics[b.id]; return `<div class="pfb"><label class="f" for="ce-${b.id}">${b.label}${b.unit ? `（${b.unit}）` : ''}</label><div class="row">${b.options ? `<select class="inp grow" id="ce-${b.id}" data-c="ceBasic" data-v="${b.id}" aria-describedby="ce-${b.id}-u"><option value="">未填寫</option>${b.options.map(o => `<option ${o === x.value ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input class="inp grow" id="ce-${b.id}" maxlength="${b.max || 3}" ${b.whole ? 'inputmode="numeric"' : ''} value="${esc(x.value)}" data-i="ceBasic" data-v="${b.id}" aria-describedby="ce-${b.id}-u">`}<button type="button" class="sw ${x.show ? 'on' : ''}" role="switch" aria-checked="${!!x.show}" aria-label="顯示${b.label}" data-a="ceShow" data-v="${b.id}"></button></div>${use(x.value ? shows(x.show) : '還沒填寫，不會顯示', `ce-${b.id}-u`)}</div>`; }).join('')}`)}
      ${sec('tags', '個人標籤', `<h3>個人標籤</h3>${p.tags.length ? chips(p.tags) : empty('例如：慢熟、愛拍照')}`, () => `<label class="f" for="ce-tags">個人標籤（用頓號分開，最多 ${L.tags} 個）</label><input class="inp" id="ce-tags" value="${esc(d.tags)}" placeholder="例如：慢熟、愛拍照" data-i="ce" data-v="tags" aria-describedby="ce-tag-u">${use(USE, 'ce-tag-u')}`)}
      ${sec('extras', '其他想展示的', p.extras.length ? p.extras.map(x => `<h3>${esc(x.label)}</h3><p>${esc(x.value)}</p>`).join('') : `<h3>其他想展示的</h3>${empty('例如：最喜歡的書')}`, () => `<b>其他想展示的</b>${d.extras.map((x, i) => `<div class="pfx"><div class="row"><input class="inp grow" maxlength="${L.extraLabel}" value="${esc(x.label)}" placeholder="標題，例如：最喜歡的書" aria-label="第 ${i + 1} 項標題" data-i="ceExtra" data-v="${i}|label"><button type="button" class="ibtn" data-a="ceExtraDel" data-v="${i}" aria-label="移除第 ${i + 1} 項">${ic('close')}</button></div><input class="inp" maxlength="${L.extraValue}" value="${esc(x.value)}" placeholder="內容" aria-label="第 ${i + 1} 項內容" data-i="ceExtra" data-v="${i}|value"></div>`).join('')}${use(USE)}${d.extras.length < L.extras ? `<button type="button" class="btn line sm block" data-a="ceExtraAdd">${ic('plus')}新增一項</button>` : ''}`)}
      </div></div></article>
    ${c.open ? '' : `<div class="cwand">${c.undo ? `<button class="btn sm wundo" data-a="ceUndo">${ic('undo')}復原生成前</button>` : ''}<button class="wandb" data-a="ceWand" aria-label="一鍵生成卡片" title="一鍵生成" ${c.busy ? 'disabled aria-busy="true"' : ''}>${ic('wand')}</button></div>`}`;
  };
  const view = () => { if (!V.pc) fresh(); return card(); };
  const onCard = () => V.route === 'persona' && V.ptab === 'card';
  /* 進入分頁時重新讀取；還有沒送出的修改就沿用 */
  async function enter() { if (V.pc && (waiting || V.pc.busy)) return; try { await refresh(); } catch (e) { return failToast(e); } if (waiting || V.pc && V.pc.open) return; const undo = V.pc && V.pc.undo; fresh(); V.pc.undo = undo; if (onCard()) render(); }
  A.pfOpen = () => { V.sheet = null; renderSheet(); if (V.route !== 'persona') go('persona'); if (V.route !== 'persona') return; A.ptab('card'); };

  A.ceOpen = k => { if (V.pc.busy) return; V.pc.open = k; render(); const e = k && $(k === 'basics' ? '#ce-gender' : k === 'extras' ? '.pfx input' : '#ce-' + k); if (e) { e.focus({ preventScroll: true }); e.closest('.ced').scrollIntoView({ block: 'nearest' }); if (e.setSelectionRange && e.value) e.setSelectionRange(e.value.length, e.value.length); } };
  I.ce = el => { V.pc.d[el.dataset.v] = el.value; touch(); };
  /* 第一次填寫時預設不顯示，由使用者打開 */
  const basic = (k, v) => { const x = V.pc.d.basics[k]; x.value = v; const b = R.PROFILE_BASICS.find(z => z.id === k), u = $(`#ce-${k}-u`), wrong = b.whole && v && !/^[1-9]\d{0,2}$/.test(v.normalize('NFKC').trim()); if (u) { u.textContent = wrong ? b.label + '請填整數，改好才能公開' : v ? shows(x.show) : '還沒填寫，不會顯示'; u.classList.toggle('bad', !!wrong); } touch(); };
  I.ceBasic = el => basic(el.dataset.v, el.value); CH.ceBasic = el => basic(el.dataset.v, el.value);
  A.ceShow = k => { const x = V.pc.d.basics[k]; if (!x.value) return toast('先填寫內容，才能顯示'); x.show = !x.show; touch(); render(); };
  A.ceAuto = () => { V.pc.d.autoBio = !V.pc.d.autoBio; touch(); render(); };
  I.ceExtra = el => { const [i, k] = el.dataset.v.split('|'); V.pc.d.extras[+i][k] = el.value; touch(); };
  A.ceExtraAdd = () => { V.pc.d.extras.push({ label: '', value: '' }); render(); const l = document.querySelectorAll('.pfx .grow'); if (l.length) l[l.length - 1].focus(); };
  A.ceExtraDel = i => { V.pc.d.extras.splice(+i, 1); touch(); render(); };

  A.cePhoto = () => { if (V.pc.busy) return; V.sheet = { k: 'cePhoto' }; renderSheet(); };
  SHEETS.cePhoto = () => { const d = V.pc.d; return `<h3>照片與暱稱</h3><div class="stack" style="margin-top:12px"><div><label class="f" for="ce-name">暱稱</label><input class="inp" id="ce-name" maxlength="${L.nickname}" value="${esc(d.nickname)}" data-i="ceName" aria-describedby="ce-name-u">${use(USE, 'ce-name-u')}</div>
    <div><b>照片</b>${use(USE)}<div class="row" style="margin-top:8px"><label class="btn sm ghost pfup">${ic('photo')}上傳照片<input type="file" accept="image/*" data-c="cePhoto"></label>${d.avatar.kind === 'photo' ? '<button type="button" class="btn sm line" data-a="ceHue" data-v="220">改用插畫</button>' : ''}</div>
    ${d.avatar.kind === 'photo' ? '' : `<div class="hues" role="radiogroup" aria-label="插畫">${HUES.map((h, i) => `<button type="button" role="radio" aria-checked="${d.avatar.hue === h}" aria-label="插畫 ${i + 1}" class="${d.avatar.hue === h ? 'on' : ''}" data-a="ceHue" data-v="${h}">${av('', h, 44)}</button>`).join('')}</div>`}</div>
    <p class="note">年齡、地區和職業在卡片下方的「基本資料」修改。</p><button class="btn block" data-a="closeSheet">完成</button></div>`; };
  I.ceName = el => { V.pc.d.nickname = el.value; const u = $('#ce-name-u'); u.textContent = el.value.trim() ? USE : '暱稱不能空白，填好才能公開'; u.classList.toggle('bad', !el.value.trim()); const h = $('.cardme .ov h2'); if (h) h.firstChild.textContent = (el.value.trim() || '還沒填暱稱') + ' '; touch(); };
  A.ceHue = h => { V.pc.d.avatar = { kind: 'art', hue: +h }; touch(); render(); };
  /* 照片裁成正方形並縮小，重新編碼時會去掉拍攝地點等資訊 */
  CH.cePhoto = async el => {
    const file = el.files[0]; if (!file) return; const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode(); const n = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); let photo = '';
      for (const [size, q] of [[720, .8], [600, .75], [480, .7], [360, .6], [200, .5]]) { c.width = c.height = size; c.getContext('2d').drawImage(im, (im.naturalWidth - n) / 2, (im.naturalHeight - n) / 2, n, n, 0, 0, size, size); photo = c.toDataURL('image/jpeg', q); if (photo.length <= L.avatar) break; }
      V.pc.d.avatar = { kind: 'photo', photo }; touch(); render();
    } catch (e) { toast('這張圖片無法使用，請換一張'); } finally { URL.revokeObjectURL(url); }
  };

  A.ceRetry = () => { waiting = true; V.pc.st = 'saving'; paintBar(); flush(); };
  A.ceDrop = () => { V.sheet = { k: 'ceDrop' }; renderSheet(); };
  SHEETS.ceDrop = () => `<h3>放棄還沒公開的修改？</h3><p class="small">卡片會回到${S.profile.own ? '上次公開的版本' : '依你公開資料整理的內容'}，這次的草稿會刪除。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="ceDropOk">放棄修改</button><button class="btn line block" data-a="closeSheet">繼續編輯</button></div>`;
  A.ceDropOk = async () => { V.sheet = null; renderSheet(); clearTimeout(timer); waiting = false; await chain; try { S.profile = await API.profile.dropDraft(); } catch (e) { return failToast(e); } fresh(); render(); toast('已回到公開的版本'); };
  /* 公開：先把最後的修改存好，再由後端檢查並取代公開的版本 */
  A.cePublish = async () => {
    const pc = V.pc; if (pc.busy) return;
    try { R.cleanProfile(out(pc.d)); } catch (e) { const age = R.PROFILE_BASICS.find(b => e.message.startsWith(b.label)); toast(e.message); return age ? A.ceOpen('basics') : A.cePhoto(); }
    pc.busy = true; pc.open = ''; render();
    try { waiting = true; await flush(); if (pc.st === 'fail') throw new Error('草稿沒有存成功，請再試一次'); S.profile = await API.profile.publish(); fresh(); render(); toast('已公開，別人會看到新的卡片'); C.scanBody(); } catch (e) { pc.busy = false; render(); failToast(e); }
  };
  A.ceWand = async () => {
    const pc = V.pc; if (pc.busy) return; pc.busy = true; pc.open = ''; render();
    try { const was = copy(pc.d), w = await API.profile.compose(out(pc.d)); if (V.pc !== pc) return; pc.d = form(w.card); pc.undo = was; touch(); if (!w.ai) toast('目前沒有接上 AI，只補上空白的部分'); } catch (e) { failToast(e); }
    pc.busy = false; if (onCard()) { render(); if (pc.undo) $('#view').scrollTop = 0; }
  };
  A.ceUndo = () => { V.pc.d = V.pc.undo; V.pc.undo = null; V.pc.open = ''; touch(); render(); toast('已復原'); };
  addEventListener('beforeunload', e => { if (waiting) { flush(); e.preventDefault(); e.returnValue = ''; } });

  return { face, now, body, full, chips, refresh, view, enter };
};
