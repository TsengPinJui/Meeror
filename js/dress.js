/* =====================================================================
 * 鏡伴 Meeror｜畫面：劇本的封面、遊玩背景與背景音樂，創作（js/studio.js）與編輯頁共用
 * ---------------------------------------------------------------------
 *   封面  作者自己上傳一張。先在裝置上縮小、重新存成 JPEG（同時去掉拍攝資訊），再交給 API.covers
 *   背景  從素材庫選一張，可以不選
 *   音樂  從素材庫選一首，可以不選
 * 背景和音樂沒有選，就由 AI 從開場起依場景和當下的氣氛挑，一場可以換很多次。
 * 選了之後再決定範圍：全局相同（整場不換），或只當開場（之後交給 AI）。排在前面的是適合這個主題和標籤的。
 * ===================================================================== */
window.MEEROR_DRESS = function (C) {
  const { API, V, A, I, CH, SHEETS, MUSIC, TH, $, esc, ic, img, toast, failToast, renderSheet, shrink } = C, E = window.MeerorEngine, CV = E.covers, MU = E.music;
  let scenes = [], lib = null, asked = false, busy = false;

  async function load() { if (!scenes.length) scenes = await API.scenes.list(); }
  const src = s => { const a = CV.asset(s || {}, scenes); return a ? API.scenes.url(a) : ''; };
  /* 音樂清單讀好後重畫一次 */
  function library(paint) { if (!lib && !asked) { asked = true; MUSIC.library().then(l => { lib = l; paint(); }).catch(e => { asked = false; console.warn(e.message); }); } return lib; }
  /* 目前的劇本 { cover, backdrop, backdrop_scope, music, music_scope, theme, tags } 在哪裡、改了之後存到哪裡 */
  const host = () => V.sheet && V.sheet.k === 'serEdit' ? C.SERIES.dress() : V.route === 'edit' ? { get: () => ({ ...V.ed.w, ...V.ed.dress }), set: (k, v) => { V.ed.dress[k] = v; paintEdit(); }, paint: () => paintEdit(), server: V.ed.w.engine === 'ai' } : C.STUDIO.dress;
  function paintEdit() { const e = $('#dress'); if (e && V.route === 'edit') e.innerHTML = edit(); }

  const cover = s => { const up = !!CV.keyOf(s.cover), old = !up && /^SC/.test(s.cover || ''); return `<div class="drcov"><span class="drpic">${img(src(up ? s : { ...s, cover: s.cover || s.plain }), '')}</span><div class="grow"><p class="small">${up ? '你上傳的封面' : old ? '目前用素材庫的圖' : s.none || '還沒有上傳，先用這個主題的預設圖'}</p>
      <div class="row"><label class="btn sm line drup">${ic('photo')}${busy ? '處理中' : up ? '換一張' : '上傳封面'}<input type="file" accept="image/*" data-c="drCover" ${busy ? 'disabled' : ''}></label>${up && !busy ? '<button type="button" class="btn sm line" data-a="drCoverOff">移除</button>' : ''}</div><p class="note">放一張直式的圖最合適。請用自己的作品，或確定可以使用的圖片。</p></div></div>`; };
  /* ---------- 背景與音樂：沒有選交給 AI，選了再決定範圍 ---------- */
  const themeName = s => (TH.themeOf(s.theme) || { name: '' }).name, SCOPE = E.schema.SCOPE, AFTER = { all: '整場都用這個，不會換', open: '開場用這個，之後由 AI 依劇情換' };
  const scopeOf = (s, k) => s[k + '_scope'] === 'open' ? 'open' : 'all', NOTE = { backdrop: 'AI 依當下的場景和氣氛換背景', music: 'AI 依當下的場景和氣氛換音樂' };
  const backdropOf = s => s.backdrop ? scenes.find(x => x.scene_asset_id === s.backdrop) || null : null, songOf = s => s.music && lib ? lib.tracks.find(x => x.music_asset_id === s.music) || null : null;
  const scope = (s, k) => `<div class="chips drscope" role="radiogroup" aria-label="使用範圍">${SCOPE.map(([v, t]) => { const on = scopeOf(s, k) === v; return `<button type="button" class="chip ${on ? 'on' : ''}" role="radio" aria-checked="${on}" data-a="drScope" data-v="${k}|${v}">${t}</button>`; }).join('')}</div><p class="note">${AFTER[scopeOf(s, k)]}。</p>`;
  const line = (s, k, x, name, pic, act) => `<div class="drmus">${pic}<span class="grow"><b>${x ? esc(name) : '由 AI 依劇情挑'}</b><small>${x ? '你選的' : NOTE[k]}</small></span><button type="button" class="btn sm line" data-a="${act}">${x ? '換一個' : '從素材庫選'}</button></div>${x ? scope(s, k) : ''}`;
  const backdrop = s => { const x = backdropOf(s); return line(s, 'backdrop', x, x && x.name, x ? `<span class="drthumb">${img(API.scenes.url(x), '')}</span>` : ic('photo'), 'drBack'); };
  const music = s => { if (s.music) library(() => host().paint()); const x = songOf(s); return s.music && !lib ? `<div class="drmus">${ic('music')}<span class="grow"><b>讀取中</b></span></div>` : line(s, 'music', x, x && x.name, ic('music'), 'drMusic'); };
  const scopeName = (s, k) => SCOPE.find(([v]) => v === scopeOf(s, k))[1], text = (s, k, x) => x ? `${esc(x.name)}<small class="mute">（${scopeName(s, k)}）</small>` : '由 AI 依劇情挑';
  const backdropText = s => text(s, 'backdrop', backdropOf(s)), musicText = s => { if (s.music) library(() => host().paint()); return s.music && !lib ? '' : text(s, 'music', songOf(s)); };
  const edit = () => { const s = host().get(); return `<div class="stack"><div><p class="f">封面</p>${cover(s)}</div><div><p class="f">遊玩背景</p>${backdrop(s)}</div><div><p class="f">背景音樂</p>${music(s)}</div><div><p class="f" id="lk-l">介面風格</p>${C.LOOKS.field({ ...s, look: C.LOOKS.of(s) })}</div></div>`; };

  /* ---------- 封面 ---------- */
  CH.drCover = async el => {
    const f = el.files && el.files[0]; if (!f || busy) return; const h = host(); if (!/^image\//.test(f.type) || f.size > 25e6) { el.value = ''; return toast(f.size > 25e6 ? '圖片太大，請選 25 MB 以下的檔案' : '請選擇圖片檔'); }
    busy = true; h.paint();
    try {
      let pic; try { pic = await shrink(f, CV.FILE.sendSide, .86); } catch (e) { console.warn(e); throw Object.assign(new Error('這張圖片無法讀取，請換一張'), { user: true }); }
      const small = CV.why({ width: pic.w, height: pic.h }, pic.blob.size); if (small) throw Object.assign(new Error(small), { user: true });
      const v = await API.covers.upload(pic.blob, h.server); busy = false; await h.set('cover', v); toast('封面已換好');
    } catch (e) { busy = false; h.paint(); failToast(e); }
  };
  A.drCoverOff = async () => { await host().set('cover', ''); };

  /* ---------- 從素材庫選 ---------- */
  /* 清單另外畫：打字找的時候只換清單，輸入框不會跳掉。一次先放 24 個，圖片捲到才載入 */
  const more = { backdrop: 0, music: 0 }, PAGE = 24, LISTS = {};
  const open = k => { V.sheet = { k: k === 'music' ? 'drMusic' : 'drBack', by: '', q: '' }; more[k] = 0; if (k === 'music') library(renderSheet); else if (!scenes.length) load().then(renderSheet, e => { console.warn(e.message); toast('讀不到素材庫，請再試一次'); }); renderSheet(); };
  A.drMusic = () => open('music'); A.drBack = () => open('backdrop');
  A.drScope = async v => { const [k, x] = v.split('|'); await host().set(k + '_scope', x); if (V.sheet && /^dr/.test(V.sheet.k)) renderSheet(); };
  A.drBy = v => { V.sheet.by = v; more.backdrop = more.music = 0; renderSheet(); };
  A.drMore = k => { more[k]++; renderSheet(); };
  I.drFind = el => { V.sheet.q = el.value; more.backdrop = more.music = 0; const b = $('#dr-list'); if (b) b.innerHTML = LISTS[V.sheet.k](V.sheet); };
  const find = (d, label) => `<div class="rsearch">${ic('search')}<input class="inp" type="search" data-i="drFind" value="${esc(d.q)}" placeholder="${label}" aria-label="${label}" autocomplete="off"></div>`;
  const hits = (d, words) => d.q.trim().toLowerCase().split(/\s+/).every(w => words.join(' ').toLowerCase().includes(w));   // 空格分開的每個詞都要符合
  A.drPic = id => use('backdrop', id);
  const use = async (k, id) => { await host().set(k, id); if (V.sheet && /^dr/.test(V.sheet.k)) renderSheet(); };
  const filters = (l, by) => `<div class="chips drby" role="group" aria-label="分類">${[['', '全部']].concat(l).map(([v, t]) => `<button type="button" class="chip ${by === v ? 'on' : ''}" aria-pressed="${by === v}" data-a="drBy" data-v="${v}">${t}</button>`).join('')}</div>`;
  const auto = (k, on) => `<div class="drrow drauto ${on ? 'on' : ''}"><button type="button" class="grow" role="radio" aria-checked="${on}" data-a="${k === 'music' ? 'drUse' : 'drPic'}" data-v=""><b>由 AI 依劇情挑</b><small>${NOTE[k]}，一場可以換很多次</small></button>${on ? ic('tick') : ''}</div>`;
  const rest = (k, n) => n > 0 ? `<button type="button" class="btn block line" data-a="drMore" data-v="${k}">再看 ${Math.min(n, PAGE)} ${k === 'music' ? '首' : '張'}</button>` : '', done = '<button class="btn block" style="margin-top:16px" data-a="closeSheet">完成</button>';
  const cut = (k, l, own) => { const n = (more[k] + 1) * PAGE, a = l.slice(0, n); return own && !a.includes(own) && l.includes(own) ? [own].concat(a) : a; };

  const TAGS = () => E.scenes.seedVocab().tags, nameIn = (l, ks) => l.filter(x => ks.includes(x.key)).map(x => x.name), none = '<p class="note">沒有符合的，換個詞找找看。</p>';
  LISTS.drBack = d => {
    const s = host().get(), own = backdropOf(s), t = TH.themeOf(s.theme), T = TAGS(), V0 = E.scenes.seedVocab().categories, fit = x => !!t && x.genre_tags.includes(t.key);
    const words = x => { const c = V0.find(k => k.key === x.category) || { name: '', subs: [] }; return [x.scene_asset_id, x.name, c.name, ...nameIn(c.subs, [x.subcategory]), ...nameIn(T.mood, x.mood), ...nameIn(T.genre, x.genre_tags), ...nameIn(T.time_of_day, [x.time_of_day]), ...nameIn(T.weather, [x.weather]), x.style || '', ...[].concat(x.tags || [])]; };
    const l = scenes.filter(x => (!d.by || x.category === d.by) && hits(d, words(x))).map((x, i) => ({ x, i })).sort((a, b) => fit(b.x) - fit(a.x) || a.i - b.i).map(y => y.x), a = cut('backdrop', l, own);
    return `<div class="drgrid">${a.map(x => { const on = own === x; return `<button type="button" class="drtile ${on ? 'on' : ''}" role="radio" aria-checked="${on}" data-a="drPic" data-v="${esc(x.scene_asset_id)}"><span>${img(API.scenes.url(x), '')}${on ? `<i>${ic('tick')}</i>` : ''}</span><small>${esc(x.name)}</small><small class="mute">${esc(x.scene_asset_id)}</small></button>`; }).join('')}</div>${l.length ? '' : none}${rest('backdrop', l.length - a.length)}`;
  };
  SHEETS.drBack = d => {
    const s = host().get(), own = backdropOf(s), t = TH.themeOf(s.theme), cats = E.scenes.seedVocab().categories.map(c => [c.key, c.name]);
    return `<h3>遊玩背景</h3><p class="small mute">可以不選。${t ? `適合「${t.name}」的排在前面。` : ''}</p>${own ? `<p class="f">${esc(own.name)}</p>${scope(s, 'backdrop')}` : ''}${scenes.length ? `<div role="radiogroup" aria-label="遊玩背景">${auto('backdrop', !own)}${find(d, '編號、地點或氛圍')}${filters(cats, d.by || '')}<div id="dr-list">${LISTS.drBack(d)}</div></div>` : '<p class="note" role="status">正在讀取素材庫</p>'}${done}`;
  };

  /* 一首音樂的說明：風格描述，加上它適合的情境 */
  const momentsOf = x => TH.MOMENTS.filter(m => x.moments.includes(m.key) && m.key !== 'daily').map(m => m.name), word = (l, v) => (l.find(([k]) => k === v) || [0, ''])[1];
  const about = x => [x.style || x.artist, [x.music_asset_id, word(MU.TEMPO, x.tempo) && `節奏${word(MU.TEMPO, x.tempo)}`, word(MU.ENERGY, x.energy) && `強度${word(MU.ENERGY, x.energy)}`, ...momentsOf(x).slice(0, 3)].filter(Boolean).join('・')];
  LISTS.drMusic = d => {
    const s = host().get(), own = songOf(s), probe = MUSIC.probing(), by = TH.MOMENT_GROUPS[d.by], T = TAGS();
    const words = x => [x.music_asset_id, x.name, x.artist, x.style, ...x.tags, ...momentsOf(x), ...nameIn(T.genre, x.themes), ...nameIn(T.mood, x.moods), word(MU.TEMPO, x.tempo), word(MU.ENERGY, x.energy), ...MU.INSTRUMENTS.filter(([k]) => x.instruments.includes(k)).map(([, n]) => n)];
    const l = MU.suit(lib, s).filter(x => (!by || by.moments.some(([k]) => k !== 'daily' && x.moments.includes(k))) && hits(d, words(x))), a = cut('music', l, own && l.find(x => x.music_asset_id === own.music_asset_id));
    const row = x => { const id = x.music_asset_id, on = !!own && own.music_asset_id === id, [line, info] = about(x); return `<div class="drrow ${on ? 'on' : ''}"><button type="button" class="ibtn" data-a="drHear" data-v="${esc(id)}" aria-pressed="${probe === id}" aria-label="${probe === id ? '停止試聽' : '試聽'} ${esc(x.name)}">${ic(probe === id ? 'pause' : 'play')}</button><button type="button" class="grow" role="radio" aria-checked="${on}" data-a="drUse" data-v="${esc(id)}"><b>${esc(x.name)}</b><small>${esc(line)}</small><small>${esc(info)}</small></button>${on ? ic('tick') : ''}</div>`; };
    return a.map(row).join('') + (l.length ? '' : none) + rest('music', l.length - a.length);
  };
  SHEETS.drMusic = d => {
    const s = host().get(), own = songOf(s), t = themeName(s), groups = TH.MOMENT_GROUPS.map((g, i) => [String(i), g.name]);
    return `<h3>背景音樂</h3><p class="small mute">可以不選。${t ? `適合「${t}」的排在前面。` : ''}遊玩時循環播放。</p>${own ? `<p class="f">${esc(own.name)}</p>${scope(s, 'music')}` : ''}${lib ? `<div class="drlist" role="radiogroup" aria-label="背景音樂">${auto('music', !own)}${find(d, '編號、情境、氛圍或樂器')}${filters(groups, d.by || '')}<div id="dr-list">${LISTS.drMusic(d)}</div></div>` : '<p class="note" role="status">正在讀取素材庫</p>'}${done}`;
  };
  A.drHear = async id => { const t = lib && lib.tracks.concat(lib.themes.map(x => x.music).filter(Boolean)).find(x => x.music_asset_id === id); if (!t) return; const p = MUSIC.preview(t); renderSheet(); if (!await p) { MUSIC.preview(null); renderSheet(); toast('這首音樂播不出來，請再試一次'); } };
  A.drUse = id => use('music', id);
  return { load, src, cover, backdrop, backdropText, music, musicText, edit, host: () => host() };
};
