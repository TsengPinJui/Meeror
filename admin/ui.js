/* =====================================================================
 * 鏡伴 Meeror｜素材後台的畫面：總覽、場景圖、分類與標籤、測試檢索。「音樂」分頁在 admin/music-ui.js
 * 只給管理者用的獨立頁面（admin/index.html），不屬於 App，公開的網站不要放 admin/ 這個資料夾。
 * 資料一律經過 admin/client.js；權限由伺服器檢查，這裡只決定要不要顯示登入。
 * 上傳前在瀏覽器裁成 9:16、1:1 或 16:9（只裁切、不拉伸）並重新編碼，照片裡的拍攝地點等資訊不會上傳。
 * ===================================================================== */
(function () {
  const X = window.MeerorSceneAdmin, SC = window.MeerorEngine.scenes, { STATUS, RIGHTS, KINDS, RATIOS, FILE } = window.MeerorEngine.scenesAdmin, RATIO_ORDER = SC.RATIO_ORDER;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IC = { plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', chev: '<path d="M9 5l7 7-7 7"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', play: '<path d="M8 5l11 7-11 7z"/>', stop: '<path d="M7 7h10v10H7z"/>' }, ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
  let root = null, me = null, V = null, tab = 'home', data = null, err = '', busy = '', sel = new Set(), q = { page: 1, sort: 'new' }, pane = null, seq = 0, typing = 0;
  const $ = s => root.querySelector(s), opt = (l, v, blank) => (blank == null ? '' : `<option value="">${blank}</option>`) + l.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join(''), kn = l => l.map(x => [x.key, x.name]);
  const nameOf = (kind, k) => k === 'any' ? '不限' : ((V.tags[kind] || []).find(t => t.key === k) || {}).name || k || '未設定', catOf = a => { const c = V.categories.find(c => c.key === a.category); return { c: c ? c.name : a.category, s: c && a.subcategory ? (c.subs.find(s => s.key === a.subcategory) || {}).name || a.subcategory : '' }; };
  const subsOf = k => (V.categories.find(c => c.key === k) || { subs: [] }).subs, names = (kind, l) => l.map(k => nameOf(kind, k)).join('、') || '未設定', pill = a => `<span class="sapill ${a.status}">${STATUS[a.status] || a.status}</span>`, pic = a => `<img src="${esc(X.url(a.thumbnail_uri || a.asset_uri))}" alt="" loading="lazy">`;

  function toast(t) { const el = $('.satoast'); el.textContent = t; el.classList.add('on'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('on'), 3200); }
  const fail = e => { console.warn(e.message); toast(e.user ? e.message : '沒有完成，請再試一次'); };
  async function run(label, fn) { if (busy) return; busy = label; paint(); try { await fn(); } catch (e) { fail(e); } busy = ''; paint(); }

  /* ---------- 打開與讀取 ---------- */
  async function open() {
    root = document.getElementById('scene-admin'); root.innerHTML = '<div class="sawrap"></div><div class="sapane" hidden></div><p class="satoast" role="status"></p>';
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onChange); root.addEventListener('submit', onSubmit); root.addEventListener('keydown', e => { if (e.key === 'Escape' && pane) closePane(); });
    paint(); try { me = await X.me(); if (me.admin) await load(); } catch (e) { err = e.message; } paint();
  }
  addEventListener('beforeunload', e => { if (pane && pane.dirty) e.preventDefault(); });
  async function load() { const n = ++seq; if (!V || tab === 'tags') V = await X.vocab(); const d = tab === 'home' ? { ...await X.summary(), music: await X.music.all() } : tab === 'assets' ? await X.assets(q) : tab === 'music' ? await X.music.all() : {}; if (n === seq && root) { data = d; err = ''; if (d.page) q.page = d.page; } }
  const reload = async () => { try { await load(); } catch (e) { fail(e); } if (root) paint(); };
  const show = t => { MUS.stop(); tab = t; data = null; sel.clear(); paint(); return reload(); };

  /* ---------- 畫面 ---------- */
  const TABS = [['home', '總覽'], ['assets', '場景圖'], ['music', '音樂'], ['tags', '分類與標籤'], ['try', '測試檢索']];
  function paint() {
    if (!root) return; const w = $('.sawrap'), top = w.scrollTop, opened = [...w.querySelectorAll('.sacat')].map(d => d.open), f = document.activeElement, keep = f && f.dataset && f.dataset.k && w.contains(f) ? [f.dataset.k, f.selectionStart] : null;
    w.innerHTML = `<header class="sahead"><h1>素材庫</h1>${me && me.admin ? `<button class="btn sm" data-do="${tab === 'music' ? 'mAdd' : 'upload'}">${ic('plus')}${tab === 'music' ? '新增音樂' : '新增場景圖'}</button>` : ''}</header>${!me ? `<p class="sanote">${esc(err || '讀取中')}</p>` : !me.admin ? login() : `${me.local ? '<p class="sanote sawarn">還沒連上正式伺服器。這裡的素材和設定只存在這台裝置，不會更新到其他人的 App。</p>' : ''}<nav class="satabs" aria-label="素材庫分頁">${TABS.map(([k, t]) => `<button data-do="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav><main>${err ? `<p class="sanote">${esc(err)}</p>` : data || tab === 'try' ? { home, assets, tags, music: MUS.view, try: tryView }[tab]() : '<p class="sanote" role="status">讀取中</p>'}</main>`}`;
    w.querySelectorAll('.sacat').forEach((d, i) => { if (opened[i]) d.open = true; }); w.scrollTop = top; if (keep) { const e = w.querySelector(`[data-k="${keep[0]}"]`); if (e) { e.focus(); try { e.setSelectionRange(keep[1], keep[1]); } catch (x) {} } } paintPane();
  }
  const login = () => `<form class="salogin" data-f="login"><h2>管理者登入</h2><label class="f" for="sa-code">管理代碼</label><input class="inp" id="sa-code" name="code" type="password" autocomplete="off" required><button class="btn block">登入</button><p class="sanote">代碼由伺服器的 SCENE_ADMIN_CODE 設定。</p></form>`;
  function home() {
    const s = data, bar = (n, t) => `<i class="sabar"><i style="width:${t ? Math.round(n / t * 100) : 0}%"></i></i>`, go = (k, v) => `data-do="filter" data-v="${k}:${v}"`;
    return `<div class="sastats"><button ${go('', '')}><b>${s.total}</b>全部場景圖</button>${Object.entries(STATUS).map(([k, t]) => `<button ${go('status', k)}><b>${s.status[k] || 0}</b>${t}</button>`).join('')}</div>
      ${s.rights.unconfirmed ? `<button class="satodo" ${go('rights_status', 'unconfirmed')}><span><b>${s.rights.unconfirmed} 張還沒確認授權</b>確認後才能改成啟用。${me.trial ? '試用中的素材目前仍可用在這裡的故事。' : '確認前不會出現在故事裡。'}</span>${ic('chev')}</button>` : ''}
      ${MUS.brief(s.music)}
      <div class="sacols"><section><h2>場景分類</h2>${s.category.map(c => `<button class="sarow" ${go('category', c.key)}><span>${esc(c.name)}</span>${bar(c.count, s.total)}<b>${c.count}</b></button><p class="sasub">${c.empty ? `${c.subs} 個子分類中有 ${c.empty} 個還沒有可用的圖` : '每個子分類都有可用的圖'}</p>`).join('')}</section>
      <section><h2>圖片比例</h2>${[...new Set(RATIO_ORDER.concat(Object.keys(s.ratio)))].map(r => `<button class="sarow" ${go('aspect_ratio', r)}><span>${r}</span>${bar(s.ratio[r] || 0, s.total)}<b>${s.ratio[r] || 0}</b></button>`).join('')}
      <h2>故事最常找不到的場景</h2>${s.gaps.length ? s.gaps.map(g => `<div class="sarow"><span>${esc(g.name)}</span><b>${g.count} 次</b></div>`).join('') : '<p class="sasub">目前沒有紀錄。</p>'}</section></div>
      <h2>最近新增的場景圖</h2><div class="sagrid">${s.recent.map(a => card(a)).join('')}</div>`;
  }
  const card = (a, pick) => { const c = catOf(a); return `<article class="sacard ${sel.has(a.scene_asset_id) ? 'on' : ''}"><button class="saopen" data-do="open" data-v="${a.scene_asset_id}"><span class="saimg">${pic(a)}<em>${esc(a.aspect_ratio)}</em></span><span class="sabody"><b>${esc(a.name)}</b><small>${a.scene_asset_id}・${esc([c.c, c.s].filter(Boolean).join('／'))}</small><small>${esc(nameOf('time_of_day', a.time_of_day))}・${esc(nameOf('weather', a.weather))}</small><small>${esc(names('mood', a.mood))}</small><small>${esc(names('genre', a.genre_tags))}</small>${pill(a)}</span></button>${pick ? `<label class="sapick"><input type="checkbox" data-pick="${a.scene_asset_id}" ${sel.has(a.scene_asset_id) ? 'checked' : ''} aria-label="選取${esc(a.name)}"></label>` : ''}</article>`; };
  function assets() {
    const s = (k, label, l) => `<label><span>${label}</span><select class="inp" data-q="${k}">${opt(l, q[k], '不限')}</select></label>`, multi = (k, kind) => `<div class="satags" role="group" aria-label="${KINDS[kind]}"><span>${KINDS[kind]}</span>${V.tags[kind].map(t => `<button type="button" class="chip ${(q[k] || '').split(',').includes(t.key) ? 'on' : ''}" aria-pressed="${(q[k] || '').split(',').includes(t.key)}" data-do="qtag" data-v="${k}:${t.key}">${esc(t.name)}</button>`).join('')}</div>`, n = ['category', 'subcategory', 'time_of_day', 'weather', 'mood', 'genre_tags', 'visual_style', 'aspect_ratio', 'status', 'rights_status'].filter(k => q[k]).length;
    return `<div class="sasearch"><input class="inp" type="search" data-k="q" data-q="q" value="${esc(q.q || '')}" placeholder="搜尋名稱、編號或標籤" aria-label="搜尋素材"><select class="inp" data-q="sort" aria-label="排序">${opt([['new', '最新'], ['old', '最舊'], ['updated', '最近更新'], ['name', '名稱']], q.sort)}</select></div>
      <details class="safilter" ${q.open ? 'open' : ''}><summary>篩選${n ? `（${n}）` : ''}</summary><div class="safields">${s('category', '分類', kn(V.categories))}${s('subcategory', '子分類', kn(q.category ? subsOf(q.category) : V.categories.flatMap(c => c.subs)))}${s('time_of_day', '時間', kn(V.tags.time_of_day).concat([['any', '不限時間']]))}${s('weather', '天氣', kn(V.tags.weather).concat([['any', '不限天氣']]))}${s('visual_style', '美術風格', kn(V.tags.style))}${s('aspect_ratio', '比例', RATIO_ORDER.concat('2:3').map(r => [r, r]))}${s('status', '狀態', Object.entries(STATUS))}${s('rights_status', '授權', Object.entries(RIGHTS))}</div>${multi('mood', 'mood')}${multi('genre_tags', 'genre')}${n ? '<button class="btn sm line" data-do="clear">清除篩選</button>' : ''}</details>
      <p class="sasub">${data.total} 張${data.items.length ? `<button class="salink" data-do="all">${data.items.every(a => sel.has(a.scene_asset_id)) ? '取消選取這一頁' : '選取這一頁'}</button>` : ''}</p>${data.items.length ? `<div class="sagrid">${data.items.map(a => card(a, true)).join('')}</div>` : '<p class="sanote">沒有符合的素材。</p>'}
      ${data.pages > 1 ? `<nav class="sapages" aria-label="分頁"><button class="btn sm line" data-do="page" data-v="${data.page - 1}" ${data.page < 2 ? 'disabled' : ''}>上一頁</button><span>${data.page}／${data.pages}</span><button class="btn sm line" data-do="page" data-v="${data.page + 1}" ${data.page >= data.pages ? 'disabled' : ''}>下一頁</button></nav>` : ''}${sel.size ? `<div class="sabatch"><b>已選 ${sel.size} 張</b><button class="btn sm" data-do="batch">批次設定</button><button class="btn sm line" data-do="unpick">取消選取</button></div>` : ''}`;
  }
  function tags() {
    const row = (do_, id, name, extra) => `<div class="satag"><span><b>${esc(name)}</b><small>${esc(id.split(':').pop())}</small></span>${extra || ''}<button class="ibtn" data-do="rename" data-v="${do_}|${esc(id)}|${esc(name)}" aria-label="修改${esc(name)}的名稱">${ic('edit')}</button><button class="ibtn" data-do="del" data-v="${do_}|${esc(id)}|${esc(name)}" aria-label="刪除${esc(name)}">${ic('close')}</button></div>`, add = (f, hint) => `<form class="saadd" data-f="${f}"><input class="inp" name="name" maxlength="20" required placeholder="${hint}" aria-label="${hint}"><input class="inp" name="key" maxlength="40" required placeholder="英文代號" aria-label="英文代號" autocapitalize="off"><button class="btn sm">新增</button></form>`;
    return `<p class="sasub">劇本 AI 會從這裡的分類與標籤挑選，改完下一輪就會生效。代號建立後不能修改。</p>${V.categories.map(c => `<details class="sacat"><summary>${esc(c.name)}<small>${c.subs.length} 個子分類</small></summary>${row('cat', c.key, c.name, `<button class="salink" data-do="default" data-v="${c.key}">預設背景：${esc(c.default_asset_id || '未設定')}</button>`)}<div class="satl">${c.subs.map(s => row('cat', s.key, s.name)).join('')}</div>${add('cat:' + c.key, '新的子分類')}</details>`).join('')}${add('cat:', '新的大分類')}
      <h2>標籤</h2>${Object.entries(KINDS).map(([k, t]) => `<details class="sacat"><summary>${t}<small>${V.tags[k].length} 個</small></summary><div class="satl">${V.tags[k].map(x => row('tag', k + ':' + x.key, x.name)).join('')}</div>${add('tag:' + k, '新的' + t)}</details>`).join('')}`;
  }
  let need = { category: 'nature', subcategory: 'forest', time_of_day: 'night', weather: 'foggy', mood: ['mysterious', 'tense'], genre_tags: ['adventure'], visual_style: 'realistic_illustration' }, tried = null;
  const LEVEL = { exact: '符合需求', loose: '同一地點，標籤較寬鬆', near: '同分類的相近氛圍或主題', category: '分類預設背景', neutral: '沒有合適的圖，使用中性背景' };
  const tryView = () => V ? `<p class="sasub">填入一份場景需求，看系統會選哪一張。這裡不會留下使用紀錄。</p><form data-f="try" class="saform" data-form="try">${fields(need, {})}<button class="btn">找圖</button></form>${tried ? `<section class="satry" aria-live="polite"><h2>${LEVEL[tried.level]}</h2><div class="sares">${tried.asset ? pic(tried.asset) : '<i class="saneutral"></i>'}<div><p><b>${tried.asset ? esc(tried.asset.scene_asset_id + ' ' + tried.asset.name) : '中性背景'}</b></p><p class="sasub">符合程度 ${tried.result.match_score}</p><pre>${esc(JSON.stringify(tried.result, null, 2))}</pre></div></div><h2>分數最高的素材</h2>${tried.top.map(t => `<button class="sarow" data-do="open" data-v="${t.scene_asset_id}"><span>${esc(t.scene_asset_id + ' ' + t.name)}</span><b>${t.match_score}</b></button>`).join('') || '<p class="sasub">沒有可用的素材。</p>'}</section>` : ''}` : '<p class="sanote" role="status">讀取中</p>';

  /* ---------- 共用的標籤欄位。o.keep：批次設定時，沒選就不改 ---------- */
  function fields(d, o) {
    const s = (k, label, l, blank) => `<label><span>${label}</span><select class="inp" data-d="${k}">${opt(l, d[k], blank)}</select></label>`, none = o.keep ? '不修改' : null, any = o.keep ? none : o.asset ? null : '未指定', m = (k, kind) => `<div class="satags" role="group" aria-label="${KINDS[kind]}"><span>${KINDS[kind]}${o.keep ? '（加上）' : ''}</span>${V.tags[kind].map(t => `<button type="button" class="chip ${d[k].includes(t.key) ? 'on' : ''}" aria-pressed="${d[k].includes(t.key)}" data-do="dtag" data-v="${k}:${t.key}">${esc(t.name)}</button>`).join('')}</div>`, free = o.asset || o.keep ? [['any', '不限（看不出來）']] : [];
    return `<div class="safields">${s('category', '場景分類', kn(V.categories), o.keep ? none : '請選擇')}${s('subcategory', '子分類', kn(subsOf(d.category)), o.keep ? none : '未指定')}${s('time_of_day', '時間', kn(V.tags.time_of_day).concat(free), any)}${s('weather', '天氣', kn(V.tags.weather).concat(free), any)}${s('visual_style', '美術風格', kn(V.tags.style), any)}</div>${m('mood', 'mood')}${m('genre_tags', 'genre')}`;
  }
  /* o：{ it, check } 換成其他素材的說法，音樂用 */
  const rights = (d, o = {}) => { const g = d.usage_rights, t = (k, label, hint, max) => `<label><span>${label}</span><input class="inp" data-g="${k}" value="${esc(g[k] || '')}" maxlength="${max}" placeholder="${hint}"></label>`; return `<h3>來源與授權</h3><div class="safields">${t('source', '素材來源', '例如：自行拍攝、委託繪製', 200)}${t('source_url', '來源網址（選填）', 'https://', 500)}${t('license', '授權類型', '例如：自有著作、CC0、買斷', 100)}${t('scope', '可使用範圍', '例如：App 內商用', 200)}${t('holder', '權利人（選填）', '', 100)}${t('note', '備註（選填）', '', 300)}</div>
      <label class="sacheck"><input type="checkbox" data-c="rights" ${d.rights_status === 'confirmed' ? 'checked' : ''}><span>我確認可以依上面的範圍使用${o.it || '這張圖'}<small>沒有確認就不能標為啟用</small></span></label>${o.check || `<label class="sacheck"><input type="checkbox" data-c="safe" ${d.safety_checked ? 'checked' : ''}><span>我看過圖片，內容適合放進故事<small>沒有裸露、血腥、仇恨符號或可辨識的真人</small></span></label>`}`; };
  const statusOf = d => `<label><span>素材狀態</span><select class="inp" data-d="status">${opt(Object.entries(STATUS), d.status)}</select></label>`;

  /* ---------- 右側面板：詳細、編輯、新增、批次 ---------- */
  function paintPane() {
    const p = $('.sapane'); p.hidden = !pane; if (!pane) { p.innerHTML = ''; return; } const top = p.scrollTop, f = document.activeElement, keep = f && p.contains(f) && f.dataset.g;
    p.innerHTML = `<div class="saphead"><h2>${esc(pane.title)}</h2><button class="ibtn" data-do="closePane" aria-label="關閉">${ic('close')}</button></div><div class="sapbody">${{ view, edit, add: addView, batch: batchView, ask: askView, pickDefault, ...MUS.PANES }[pane.k]()}</div>`; p.scrollTop = top; if (keep) { const e = p.querySelector(`[data-g="${keep}"]`); if (e) e.focus(); }
  }
  const openPane = p => { dropItems(); pane = p; paintPane(); const p0 = $('.sapane'); p0.scrollTop = 0; p0.querySelector('button').focus(); }, dropItems = () => { if (pane && pane.items) pane.items.forEach(i => URL.revokeObjectURL(i.url)); };
  /* 還沒儲存時，第一次按關閉先提醒，再按一次才離開 */
  function confirmLeave() { if (pane.warned) return true; pane.warned = true; toast('還沒儲存。再按一次就放棄修改'); return false; }
  function closePane() { if (pane && pane.dirty && !confirmLeave()) return; dropItems(); MUS.stop(); pane = null; paint(); }
  function view() {
    const a = pane.a, c = catOf(a), g = a.usage_rights || {}, row = (k, v) => `<div class="sadl"><dt>${k}</dt><dd>${v}</dd></div>`, url = X.url(a.asset_uri);
    return `<div class="sapre"><figure><img src="${esc(url)}" alt="${esc(a.name)}"><figcaption>完整圖片</figcaption></figure><figure class="saphone"><div><img src="${esc(url)}" alt="" style="object-position:${+a.focus_x}% ${+a.focus_y}%"><p>文字會出現在這裡，<br>確認看得清楚。</p></div><figcaption>手機上的樣子</figcaption></figure></div>
      <p>${pill(a)}</p><dl>${row('編號', a.scene_asset_id)}${row('尺寸', `${esc(a.resolution.replace('x', ' × '))}，${esc(a.aspect_ratio)}${a.bytes ? `，${Math.round(a.bytes / 1024)} KB` : ''}`)}${row('分類', esc([c.c, c.s].filter(Boolean).join('／')))}${row('時間', esc(nameOf('time_of_day', a.time_of_day)))}${row('天氣', esc(nameOf('weather', a.weather)))}${row('氛圍', esc(names('mood', a.mood)))}${row('主題', esc(names('genre', a.genre_tags)))}${row('美術風格', esc(nameOf('style', a.visual_style)))}${row('動態', [a.video_uri && '短片循環', (a.motion.lights || []).length && `燈火 ${a.motion.lights.length} 處`].filter(Boolean).join('、') || '只有微粒，沒有短片')}${row('來源', esc(g.source || '沒有填寫') + (g.source_url ? `<br><a href="${esc(g.source_url)}" target="_blank" rel="noopener noreferrer">${esc(g.source_url)}</a>` : ''))}${row('授權', `${esc(g.license || '沒有填寫')}（${RIGHTS[a.rights_status]}）`)}${row('使用範圍', esc(g.scope || '沒有填寫'))}${g.holder ? row('權利人', esc(g.holder)) : ''}${g.note ? row('備註', esc(g.note)) : ''}${row('使用紀錄', a.used ? `選用 ${a.used} 次，${a.scripts} 部劇本` : '還沒有用過')}${row('建立', esc(a.created_at.slice(0, 10)))}${row('更新', esc(a.updated_at.slice(0, 10)))}</dl>
      <div class="saacts"><button class="btn" data-do="edit">編輯</button>${a.status === 'active' || a.status === 'trial' ? '<button class="btn line" data-do="status" data-v="disabled">停用</button>' : ''}${a.status === 'disabled' && a.rights_status === 'confirmed' ? '<button class="btn line" data-do="status" data-v="active">重新啟用</button>' : ''}<button class="btn line" data-do="reject">${a.rights_status === 'rejected' ? '改回未確認' : '標為不可使用'}</button><button class="btn danger" data-do="remove">刪除</button></div><p class="sasub">停用後不會再被選到，已經用到它的故事照常顯示。標為不可使用時，所有故事都會改用預設背景。</p>`;
  }
  function edit() { const d = pane.d; return `<form class="saform" data-f="edit" data-form="pane"><button type="button" class="safocus" data-do="focus" aria-label="點圖片設定重點位置"><img src="${esc(X.url(pane.a.asset_uri))}" alt=""><i style="left:${+d.focus_x}%;top:${+d.focus_y}%"></i></button><p class="sasub">點圖片上最重要的地方，裁切時會盡量留住它。</p><label><span>素材名稱</span><input class="inp" data-t="name" maxlength="40" required value="${esc(d.name)}"></label>${fields(d, { asset: 1 })}${rights(d)}${statusOf(d)}<button class="btn block" ${busy ? 'disabled' : ''}>${busy || '儲存'}</button></form>`; }
  function addView() {
    const d = pane.d, ok = pane.items.filter(i => !i.err).length; return `<form class="saform" data-f="add" data-form="pane"><label class="sadrop"><input type="file" accept="image/jpeg,image/png,image/webp" multiple data-files><b>${pane.items.length ? '再加圖片' : '選擇圖片'}</b><small>JPEG、PNG 或 WebP，可以一次選多張。短邊至少 ${FILE.minSide} 像素，優先使用 9:16 直式。</small></label>
      ${pane.items.map((i, n) => `<div class="saitem"><img src="${i.url}" alt="" style="aspect-ratio:${i.ratio.replace(':', '/')}"><div><input class="inp" data-item="${n}" value="${esc(i.name)}" maxlength="40" aria-label="素材名稱"><select class="inp" data-ratio="${n}" aria-label="圖片比例">${RATIO_ORDER.map(r => `<option ${r === i.ratio ? 'selected' : ''}>${r}</option>`).join('')}</select><small>${i.w} × ${i.h}${i.exact === i.ratio ? '' : '，會從中間裁成 ' + i.ratio}</small>${i.err ? `<small class="saerr">${esc(i.err)}</small>` : ''}</div><button type="button" class="ibtn" data-do="drop" data-v="${n}" aria-label="移除${esc(i.name)}">${ic('close')}</button></div>`).join('')}
      ${pane.items.length ? `<h3>${pane.items.length > 1 ? '全部圖片共用的標籤' : '標籤'}</h3>${fields(d, { asset: 1 })}${rights(d)}${statusOf(d)}<button class="btn block" ${busy || !ok ? 'disabled' : ''}>${busy || `儲存 ${ok} 張素材`}</button>` : ''}</form>`;
  }
  const batchView = () => `<form class="saform" data-f="batch" data-form="pane"><p class="sasub">只會修改你有選的項目。有一張不符合規定時，全部都不會改。</p>${fields(pane.d, { keep: 1 })}<div class="satags" role="group" aria-label="移除的氛圍"><span>氛圍（移除）</span>${V.tags.mood.map(t => `<button type="button" class="chip ${pane.d.drop.includes(t.key) ? 'on' : ''}" aria-pressed="${pane.d.drop.includes(t.key)}" data-do="dtag" data-v="drop:${t.key}">${esc(t.name)}</button>`).join('')}</div>
      <label><span>素材狀態</span><select class="inp" data-d="status">${opt(Object.entries(STATUS), pane.d.status, '不修改')}</select></label><label class="sacheck"><input type="checkbox" data-c="rights" ${pane.d.rights_status ? 'checked' : ''}><span>我確認這 ${sel.size} 張都可以依各自填寫的範圍使用</span></label><button class="btn block" ${busy ? 'disabled' : ''}>${busy || `套用到 ${sel.size} 張`}</button></form>`;
  const askView = () => pane.input != null ? `<form data-f="ask" class="saform"><label><span>${esc(pane.text)}</span><input class="inp" name="v" maxlength="20" required value="${esc(pane.input)}"></label><button class="btn block">儲存</button></form>` : `<p>${esc(pane.text)}</p><div class="saacts"><button class="btn danger" data-do="yes">${esc(pane.yes)}</button><button class="btn line" data-do="closePane">取消</button></div>`;
  const pickDefault = () => `<p class="sasub">找不到合適的圖，或圖片載入失敗時使用。</p><div class="sagrid">${pane.l.map(a => `<button class="sacard saopen ${a.scene_asset_id === pane.now ? 'on' : ''}" data-do="setDefault" data-v="${a.scene_asset_id}"><span class="saimg">${pic(a)}</span><span class="sabody"><b>${esc(a.name)}</b><small>${a.scene_asset_id}</small></span></button>`).join('') || '<p class="sanote">這個分類還沒有素材。</p>'}</div>`;

  /* ---------- 圖片處理：裁成指定比例、縮小、重新編碼 ---------- */
  async function encode(file, ratio, max, type, quality) {
    const b = await createImageBitmap(file), r = RATIOS[ratio], w = Math.min(b.width, b.height * r), h = w / r, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(c.width / r); c.getContext('2d').drawImage(b, (b.width - w) / 2, (b.height - h) / 2, w, h, 0, 0, c.width, c.height); b.close();
    const out = t => new Promise(ok => c.toBlob(ok, t, quality)); let o = await out(type); if (!o || o.type !== type) o = await out('image/jpeg'); return new Uint8Array(await o.arrayBuffer());   // 不支援輸出 WebP 的瀏覽器改用 JPEG
  }
  const check = i => { const r = RATIOS[i.ratio], w = Math.min(i.w, i.h * r); i.err = Math.min(w, w / r) < FILE.minSide ? `裁切後太小，短邊至少要 ${FILE.minSide} 像素` : ''; return i; };
  async function take(files) {
    for (const f of files) { try { const b = await createImageBitmap(f), w = b.width, h = b.height; b.close(); const exact = SC.ratioOf(w, h), ratio = exact || RATIO_ORDER.slice().sort((x, y) => Math.abs(Math.log(w / h / RATIOS[x])) - Math.abs(Math.log(w / h / RATIOS[y])))[0]; pane.items.push(check({ f, w, h, exact, ratio, url: URL.createObjectURL(f), name: f.name.replace(/\.\w+$/, '').slice(0, 40) })); pane.dirty = true; } catch (e) { toast(`讀不到「${f.name}」，請換成 JPEG、PNG 或 WebP`); } } paintPane();
  }

  /* ---------- 操作 ---------- */
  const blank = () => ({ category: '', subcategory: '', time_of_day: 'any', weather: 'any', visual_style: V.tags.style[0] ? V.tags.style[0].key : '', mood: [], genre_tags: [], usage_rights: {}, rights_status: 'unconfirmed', safety_checked: false, status: 'draft' }), formOf = el => el.closest('[data-form]') && el.closest('[data-form]').dataset.form === 'try' ? need : pane && pane.d, flip = (l, v) => l.includes(v) ? l.filter(x => x !== v) : l.concat(v);
  const saved = async a => { pane = { k: 'view', title: a.name, a }; await reload(); };
  const DO = {
    closePane, tab: v => show(v), filter: v => { const [k, x] = v.split(':'), y = v.slice(k.length + 1); q = { page: 1, sort: 'new' }; if (k && x) q[k] = y; return show('assets'); },
    qtag: v => { const [k, x] = v.split(':'); q[k] = flip((q[k] || '').split(',').filter(Boolean), x).join(','); q.page = 1; q.open = true; return reload(); }, clear: () => { q = { page: 1, sort: q.sort, q: q.q, open: true }; return reload(); }, page: v => { q.page = +v; $('.sawrap').scrollTop = 0; return reload(); },
    all: () => { const on = data.items.every(a => sel.has(a.scene_asset_id)); data.items.forEach(a => on ? sel.delete(a.scene_asset_id) : sel.add(a.scene_asset_id)); paint(); }, unpick: () => { sel.clear(); paint(); },
    async open(v) { const a = await X.asset(v); openPane({ k: 'view', title: a.name, a }); },
    edit: () => { const a = pane.a; openPane({ k: 'edit', title: '編輯素材', a, d: { ...blank(), ...JSON.parse(JSON.stringify(a)) } }); },
    async status(v) { await saved(await X.patchAsset(pane.a.scene_asset_id, { status: v })); toast(v === 'disabled' ? '已停用' : '已啟用'); },
    async reject() { await saved(await X.patchAsset(pane.a.scene_asset_id, { rights_status: pane.a.rights_status === 'rejected' ? 'unconfirmed' : 'rejected' })); },
    remove: () => { const a = pane.a; openPane({ k: 'ask', title: '刪除素材', text: `刪除「${a.name}」？${a.used ? '它用在過去的故事裡，圖檔會留著讓那些故事照常顯示，但不會再被選到。' : '它還沒有用過，圖檔會一起刪除，無法復原。'}`, yes: '確定刪除', go: async () => { await X.removeAsset(a.scene_asset_id); sel.delete(a.scene_asset_id); pane = null; await reload(); toast('已刪除'); } }); },
    yes: () => pane.go(), upload: () => openPane({ k: 'add', title: '新增素材', items: [], d: blank() }), drop: v => { URL.revokeObjectURL(pane.items[v].url); pane.items.splice(+v, 1); paintPane(); },
    batch: () => openPane({ k: 'batch', title: `批次設定 ${sel.size} 張`, d: { category: '', subcategory: '', time_of_day: '', weather: '', visual_style: '', mood: [], genre_tags: [], drop: [], status: '', rights_status: '' } }),
    dtag: (v, el) => { const [k, x] = v.split(':'), d = formOf(el); d[k] = flip(d[k], x); if (pane) pane.dirty = true; paint(); },
    focus: (v, el, e) => { const r = el.getBoundingClientRect(); if (!e.clientX && !e.clientY) return; pane.d.focus_x = Math.round((e.clientX - r.left) / r.width * 100); pane.d.focus_y = Math.round((e.clientY - r.top) / r.height * 100); pane.dirty = true; paintPane(); },
    rename: v => { const [k, id, name] = v.split('|'); openPane({ k: 'ask', title: '修改名稱', text: '顯示名稱', input: name, go: async x => { await X[k === 'cat' ? 'patchCategory' : 'patchTag'](id, { name: x }); pane = null; await reload(); } }); },
    del: v => { const [k, id, name] = v.split('|'), c = k === 'cat' && V.categories.find(c => c.key === id); openPane({ k: 'ask', title: '刪除', text: `刪除「${name}」？${c && c.subs.length ? `底下的 ${c.subs.length} 個子分類也會刪除。` : ''}劇本 AI 之後不會再用它。`, yes: '確定刪除', go: async () => { await X[k === 'cat' ? 'removeCategory' : 'removeTag'](id); pane = null; await reload(); } }); },
    async default(v) { const l = []; let p = 1, r; do { r = await X.assets({ category: v, size: 60, page: p }); l.push(...r.items); } while (++p <= r.pages); openPane({ k: 'pickDefault', title: '選擇預設背景', cat: v, now: V.categories.find(c => c.key === v).default_asset_id, l }); },
    async setDefault(v) { await X.patchCategory(pane.cat, { default_asset_id: v }); pane = null; await reload(); toast('已更新預設背景'); }
  };
  const MUS = window.MeerorMusicDesk({ X, esc, ic, opt, pill, rights, statusOf, toast, run, reload, openPane, paint, STATUS, RIGHTS, get V() { return V; }, get data() { return data; }, get busy() { return busy; }, get pane() { return pane; }, set pane(p) { pane = p; } }); Object.assign(DO, MUS.DO);
  const onClick = e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const r = DO[b.dataset.do](b.dataset.v, b, e); if (r && r.catch) r.catch(fail); };
  function onInput(e) {
    const t = e.target, s = t.dataset; if (s.q === 'q') { q.q = t.value; q.page = 1; clearTimeout(typing); typing = setTimeout(reload, 250); return; } if (!pane) return;
    if (s.g) pane.d.usage_rights[s.g] = t.value; else if (s.t) pane.d[s.t] = t.value; else if (s.item) pane.items[s.item].name = t.value; else return; pane.dirty = true; pane.warned = false;
  }
  function onChange(e) {
    const t = e.target, s = t.dataset; if (MUS.change(t)) return; if (t.matches('[data-files]')) { const l = [...t.files]; t.value = ''; return take(l); }
    if (s.pick) { t.checked ? sel.add(s.pick) : sel.delete(s.pick); return paint(); } if (s.q && s.q !== 'q') { q[s.q] = t.value; if (s.q === 'category') q.subcategory = ''; q.page = 1; if (s.q !== 'sort') q.open = true; return reload(); }
    if (s.ratio) { const i = pane.items[s.ratio]; i.ratio = t.value; check(i); return paintPane(); } if (s.c) { if (s.c === 'rights') pane.d.rights_status = t.checked ? 'confirmed' : pane.k === 'batch' ? '' : 'unconfirmed'; else pane.d[s.c === 'safe' ? 'safety_checked' : s.c] = t.checked; pane.dirty = true; return; }
    if (s.d) { const d = formOf(t); d[s.d] = t.value; if (pane) pane.dirty = true; if (s.d === 'category') { d.subcategory = ''; paint(); } }
  }
  const META = ['category', 'subcategory', 'time_of_day', 'weather', 'visual_style', 'mood', 'genre_tags', 'usage_rights', 'rights_status', 'safety_checked', 'status'];
  async function onSubmit(e) {
    e.preventDefault(); const f = e.target, k = f.dataset.f, d = pane && pane.d, [kind, id] = k.split(':');
    if (k === 'login') return run('登入中', async () => { await X.login({ code: f.code.value }); me = await X.me(); await load(); });
    if (k === 'try') return run('', async () => { tried = await X.tryNeed(need); });
    if (k === 'ask') return pane.go(f.v.value).catch(fail);
    const own = MUS.submit(k); if (own) return own;
    if (kind === 'cat' || kind === 'tag') return run('', async () => { await (kind === 'cat' ? X.addCategory({ parent_id: id, key: f.key.value, name: f.name.value }) : X.addTag({ kind: id, key: f.key.value, name: f.name.value })); await load(); toast('已新增'); });
    if (k === 'edit') return run('儲存中', async () => { const a = await X.patchAsset(pane.a.scene_asset_id, { ...Object.fromEntries(META.concat('name', 'focus_x', 'focus_y').map(x => [x, d[x]])) }); pane.dirty = false; await saved(a); toast('已儲存'); });
    if (k === 'batch') return run('套用中', async () => { const set = Object.fromEntries(['category', 'subcategory', 'time_of_day', 'weather', 'visual_style', 'status', 'rights_status'].filter(x => d[x]).map(x => [x, d[x]])), r = await X.patchAssets({ ids: [...sel], set, add: { mood: d.mood, genre_tags: d.genre_tags }, drop: { mood: d.drop } }); pane = null; sel.clear(); await load(); toast(`已更新 ${r.updated} 張`); });
    if (k === 'add') {
      if (!d.category) return toast('請選擇場景分類'); const l = pane.items.filter(i => !i.err); if (l.some(i => !i.name.trim())) return toast('每張圖都要有名稱');
      /* 圖檔先傳，已經傳好的記著，中途失敗再按一次會從沒傳完的接著傳 */
      return run('上傳中', async () => { for (const [n, i] of l.entries()) { busy = `上傳中 ${n + 1}／${l.length}`; paintPane(); if (i.file && i.done === i.ratio) continue; i.file = (await X.upload(await encode(i.f, i.ratio, 2400, 'image/webp', .86), 'image')).file; i.thumb = (await X.upload(await encode(i.f, i.ratio, 480, 'image/webp', .72), 'thumb')).file; i.done = i.ratio; }
        const r = await X.addAssets({ common: Object.fromEntries(META.map(x => [x, d[x]])), items: l.map(i => ({ file: i.file, thumb: i.thumb, name: i.name })) }); dropItems(); pane = null; tab = 'assets'; q = { page: 1, sort: 'new' }; await load(); toast(`已新增 ${r.items.length} 張素材`); });
    }
  }
  open();
})();
