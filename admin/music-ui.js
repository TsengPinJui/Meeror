/* =====================================================================
 * 鏡伴 Meeror｜素材後台的「音樂」分頁：每個主題的通用音樂、全部音樂、試聽、新增與編輯
 * 由 admin/ui.js 啟動，版面、面板與表單事件都共用它的。規則在 admin/music.js，這裡只管畫面。
 * 試聽用和遊戲相同的方式循環播放，「聽接回開頭」從循環結束前幾秒開始，用來確認接縫順不順。
 * ===================================================================== */
window.MeerorMusicDesk = function (C) {
  const { X, esc, ic, opt, pill, rights, statusOf, toast, run, reload, openPane, paint, STATUS, RIGHTS } = C, E = window.MeerorEngine, { FILE, inspect, fileWhy } = E.musicAdmin, FALLBACK = E.music.FALLBACK, LEAD = 4;
  const genres = () => C.V.tags.genre, nameOf = k => (genres().find(g => g.key === k) || {}).name || k, names = l => l.map(nameOf).join('、') || '沒有主題', time = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`, find = id => C.data.items.find(a => a.id === id);
  const MOMENTS = E.themes.MOMENTS, momentsOf = a => MOMENTS.filter(m => a.moments.includes(m.key)).map(m => m.name).join('、'), named = (l, ks) => l.filter(x => ks.includes(x.key)).map(x => x.name).join('、'), places = () => C.V.categories.flatMap(c => [c, ...c.subs]);
  const M = E.music, word = (l, v) => (l.find(([k]) => k === v) || [0, ''])[1], tools = a => named(M.INSTRUMENTS.map(([key, name]) => ({ key, name })), a.instruments);
  /* 找音樂：編號、曲名、作者、主題、標籤、情境、氛圍、節奏、強度、樂器與風格描述都找得到，空格分開的每個詞都要符合 */
  const hay = a => [a.id, a.name, a.artist, ...a.themes.map(nameOf), ...a.tags, momentsOf(a), named(C.V.tags.mood, a.moods), named(places(), a.places), word(M.TEMPO, a.tempo), word(M.ENERGY, a.energy), tools(a), a.style].join(' ').toLowerCase();
  const fits = a => a.themes.map(nameOf).concat(momentsOf(a) || a.tags).join('、') || '沒有主題';
  const serves = id => C.data.themes.filter(t => t.default_asset_id === id).map(t => t.name);
  let only = '', when = '', seek = '', ctx = null, now = null, seq = 0;

  /* ---------- 試聽 ---------- */
  function stop() { seq++; if (now) { try { now.src && now.src.stop(); } catch (e) {} now = null; } }
  async function play(key, get, from, to, tail) {
    const same = now && now.key === key; stop(); if (same) return paint(); const me = seq, N = window.AudioContext || window.webkitAudioContext; if (!N) return toast('這個瀏覽器不能試聽'); ctx = ctx || new N(); ctx.resume(); now = { key }; paint();
    try { const bytes = await get(), buf = await new Promise((ok, no) => ctx.decodeAudioData(bytes, ok, no)); if (me !== seq) return; const src = ctx.createBufferSource(), end = Math.min(to, buf.duration); src.buffer = buf; src.loop = true; src.loopStart = from; src.loopEnd = end; src.connect(ctx.destination); src.start(0, tail ? Math.max(from, end - LEAD) : from); now.src = src; }
    catch (e) { console.warn(e.message); if (me === seq) { now = null; toast('這首音樂播不出來'); paint(); } }
  }
  const fetchOf = a => async () => { const r = await fetch(X.url(a.url)); if (!r.ok) throw new Error('音檔讀取失敗 ' + r.status); return r.arrayBuffer(); };
  const hear = (v, tail) => { const key = v + (tail ? '|tail' : ''), p = C.pane, d = p && p.d && (v === 'new' || (p.a && p.a.id === v)) ? p.d : null; if (v === 'new') return play(key, async () => p.bytes.slice().buffer, +d.loop_start || 0, +d.loop_end || p.duration, tail); const a = find(v); return play(key, fetchOf(a), d ? +d.loop_start || 0 : a.loop_start, d ? +d.loop_end || a.duration : a.loop_end, tail); };
  const key = (v, name) => { const on = now && now.key === v; return `<button type="button" class="ibtn" data-do="mPlay" data-v="${v}" aria-pressed="${!!on}" aria-label="${on ? '停止' : '試聽'}${esc(name)}">${ic(on ? 'stop' : 'play')}</button>`; };
  const listen = id => `<div class="saacts">${[['', '試聽'], ['|tail', '聽接回開頭']].map(([t, label]) => { const on = now && now.key === id + t; return `<button type="button" class="btn sm line" data-do="${t ? 'mTail' : 'mPlay'}" data-v="${id}" aria-pressed="${!!on}">${ic(on ? 'stop' : 'play')}${on ? '停止' : label}</button>`; }).join('')}</div>`;

  /* ---------- 分頁 ---------- */
  const line = a => a ? `${esc(a.name)}・${esc(a.artist || '作者沒有填寫')}` : '';
  function theme(t) {
    const set = find(t.default_asset_id), on = find(t.playing_id), note = !on ? `還沒有可用的音樂，遊戲會改播「${esc(nameOf(FALLBACK))}」的` : set && set !== on ? `「${esc(set.name)}」不能用，暫時改播：${line(on)}` : set ? line(on) : `還沒指定，先播：${line(on)}`;
    return `<div class="satag">${on ? key(on.id, on.name) : '<i class="sagap"></i>'}<span><b>${esc(t.name)}</b><small>${note}</small></span><button class="salink" data-do="mPick" data-v="${esc(t.key)}">${set ? '更換' : '選一首'}</button></div>`;
  }
  const row = a => `<div class="satag">${key(a.id, a.name)}<button class="saopen" data-do="mOpen" data-v="${a.id}"><b>${esc(a.name)}</b><small>${a.id}・${esc(fits(a))}・${time(a.duration)}</small></button>${pill(a)}${a.heard ? '' : '<span class="sapill trial">沒試聽</span>'}</div>`;
  function view() {
    const d = C.data, l = d.items.filter(a => (!only || a.themes.includes(only)) && (!when || a.moments.includes(when)) && seek.toLowerCase().split(/\s+/).every(w => hay(a).includes(w))), quiet = d.items.filter(a => !a.heard).length, open = d.items.filter(a => a.rights_status === 'unconfirmed').length;
    return `${quiet ? `<p class="sanote sawarn">有 ${quiet} 首還沒有人試聽過。聽過後打開那一首，按「聽過了，適合」。</p>` : ''}${open ? `<p class="sanote sawarn">有 ${open} 首還沒確認授權，確認後才能啟用。</p>` : ''}
      <h2>每個主題的通用音樂</h2><p class="sasub">作者沒有替劇本選音樂時，AI 每一輪依情境和氛圍從下面挑；挑不到才播這裡的通用音樂。</p><div class="satl">${d.themes.map(theme).join('')}</div>
      <h2>全部音樂</h2><div class="sasearch"><input class="inp" type="search" data-m="seek" placeholder="編號、曲名、標籤、樂器" aria-label="找音樂" value="${esc(seek)}"><select class="inp" data-m="only" aria-label="只看一個主題">${opt(genres().map(g => [g.key, g.name]), only, '所有主題')}</select><select class="inp" data-m="when" aria-label="只看一種情境">${opt(MOMENTS.map(m => [m.key, m.name]), when, '所有情境')}</select></div><div class="satl">${l.map(row).join('') || '<p class="sanote">沒有符合的音樂。</p>'}</div>`;
  }
  /* 總覽上的一行 */
  const brief = d => { const miss = d.themes.filter(t => !t.playing_id); return `<button class="satodo" data-do="tab" data-v="music"><span><b>音樂 ${d.items.length} 首</b>${miss.length ? `${esc(miss.map(t => t.name).join('、'))}還沒有通用音樂` : `${d.themes.length} 個主題都有通用音樂`}</span>${ic('chev')}</button>`; };

  /* ---------- 右側面板 ---------- */
  const picks = (d, k, name, groups) => `<details class="safilter" ${d[k].length ? 'open' : ''}><summary>${name}${d[k].length ? `（${d[k].length}）` : ''}</summary>${groups.map(([g, l]) => `<div class="satags" role="group" aria-label="${esc(g)}"><span>${esc(g)}</span>${l.map(([v, t]) => `<button type="button" class="chip ${d[k].includes(v) ? 'on' : ''}" aria-pressed="${d[k].includes(v)}" data-do="dtag" data-v="${k}:${esc(v)}">${esc(t)}</button>`).join('')}</div>`).join('')}</details>`;
  const themes = d => `<div class="satags" role="group" aria-label="主題"><span>主題</span>${genres().map(t => `<button type="button" class="chip ${d.themes.includes(t.key) ? 'on' : ''}" aria-pressed="${d.themes.includes(t.key)}" data-do="dtag" data-v="themes:${t.key}">${esc(t.name)}</button>`).join('')}</div><details class="safilter" ${d.tags.length ? 'open' : ''}><summary>適合的分類標籤${d.tags.length ? `（${d.tags.length}）` : ''}</summary>${E.themes.TAG_GROUPS.map(g => `<div class="satags" role="group" aria-label="${g.name}"><span>${g.name}</span>${g.tags.map(([t]) => `<button type="button" class="chip ${d.tags.includes(t) ? 'on' : ''}" aria-pressed="${d.tags.includes(t)}" data-do="dtag" data-v="tags:${t}">${t}</button>`).join('')}</div>`).join('')}</details>${picks(d, 'moments', '適合的情境', E.themes.MOMENT_GROUPS.map(g => [g.name, g.moments.map(([k, n]) => [k, n])]))}${picks(d, 'moods', '氛圍', [['氛圍', C.V.tags.mood.map(t => [t.key, t.name])]])}${picks(d, 'instruments', '主要樂器', [['主要樂器', M.INSTRUMENTS]])}${picks(d, 'places', '特別適合的地點（選填）', C.V.categories.map(c => [c.name, [[c.key, '全部' + c.name]].concat(c.subs.map(x => [x.key, x.name]))]))}`;
  const form = (d, sec, id) => `${listen(id)}<div class="safields"><label><span>曲名</span><input class="inp" data-t="name" maxlength="60" required value="${esc(d.name)}"></label><label><span>作者（選填）</span><input class="inp" data-t="artist" maxlength="60" value="${esc(d.artist)}"></label></div><label><span>風格描述（一句話）</span><input class="inp" data-t="style" maxlength="60" placeholder="例如：緩慢懷舊的鋼琴，像在看老照片" value="${esc(d.style)}"></label><div class="safields"><label><span>節奏</span><select class="inp" data-t="tempo">${opt(M.TEMPO, d.tempo, '請選擇')}</select></label><label><span>強度</span><select class="inp" data-t="energy">${opt(M.ENERGY, d.energy, '請選擇')}</select></label></div>${themes(d)}
      <div class="safields"><label><span>循環開始（秒）</span><input class="inp" type="number" data-t="loop_start" min="0" max="${sec}" step="any" value="${esc(d.loop_start)}"></label><label><span>循環結束（秒，最多 ${sec}）</span><input class="inp" type="number" data-t="loop_end" min="0" max="${sec}" step="any" value="${esc(d.loop_end)}"></label></div><p class="sasub">播到「循環結束」就接回「循環開始」。按「聽接回開頭」確認接得順。</p>
      ${rights(d, { it: '這首音樂', check: `<label class="sacheck"><input type="checkbox" data-c="heard" ${d.heard ? 'checked' : ''}><span>我聽過整首，適合放進故事<small>沒有歌詞、人聲或突然的巨響</small></span></label>` })}${statusOf(d)}<button class="btn block" ${C.busy ? 'disabled' : ''}>${C.busy || '儲存'}</button>`;
  const PANES = {
    mview() {
      const a = C.pane.a, g = a.usage_rights || {}, mine = serves(a.id), dl = (k, v) => `<div class="sadl"><dt>${k}</dt><dd>${v}</dd></div>`;
      return `${listen(a.id)}<p>${pill(a)}</p><dl>${dl('編號', a.id)}${dl('作者', esc(a.artist || '沒有填寫'))}${dl('主題', esc(names(a.themes)))}${dl('風格', esc(a.style) || '還沒填')}${dl('適合的標籤', esc(a.tags.join('、') || M.NONE))}${dl('情境', momentsOf(a) || '無，AI 不會自己挑這首')}${dl('氛圍', esc(named(C.V.tags.mood, a.moods)) || '還沒填')}${dl('節奏與強度', [word(M.TEMPO, a.tempo), word(M.ENERGY, a.energy)].filter(Boolean).join('、') || '還沒填')}${dl('主要樂器', tools(a) || '還沒填')}${dl('地點', esc(named(places(), a.places)) || M.NONE)}${dl('通用音樂', mine.length ? esc(mine.join('、')) : '目前沒有主題用它')}${dl('長度', `${time(a.duration)}，循環 ${a.loop_start} 到 ${a.loop_end} 秒${a.bytes ? `，${Math.round(a.bytes / 1024)} KB` : ''}`)}${dl('來源', esc(g.source || '沒有填寫') + (g.source_url ? `<br><a href="${esc(g.source_url)}" target="_blank" rel="noopener noreferrer">${esc(g.source_url)}</a>` : ''))}${dl('授權', `${esc(g.license || '沒有填寫')}（${RIGHTS[a.rights_status]}）`)}${a.rights_confirmed_by === E.music.CHECKED ? dl('核對', esc(a.rights_confirmed_by)) : ''}${dl('使用範圍', esc(g.scope || '沒有填寫'))}${g.note ? dl('備註', esc(g.note)) : ''}${dl('試聽', a.heard ? '聽過了' : `還沒有人聽過${a.created_by === 'seed' ? '。標示是依音檔分析和曲名寫的，聽過後覺得不對可以直接改' : ''}`)}</dl>
        <div class="saacts">${a.heard ? '' : '<button class="btn" data-do="mSet" data-v="heard">聽過了，適合</button>'}<button class="btn ${a.heard ? '' : 'line'}" data-do="mEdit">編輯</button>${a.status === 'active' || a.status === 'trial' ? '<button class="btn line" data-do="mSet" data-v="off">停用</button>' : ''}${a.status === 'disabled' && a.rights_status === 'confirmed' ? '<button class="btn line" data-do="mSet" data-v="on">重新啟用</button>' : ''}<button class="btn line" data-do="mSet" data-v="${a.rights_status === 'rejected' ? 'open' : 'reject'}">${a.rights_status === 'rejected' ? '改回未確認' : '標為不可使用'}</button><button class="btn danger" data-do="mRemove">刪除</button></div><p class="sasub">正在當通用音樂的，要先換一首才能停用或刪除。標為不可使用後就不再提供，遊戲改播同主題的其他音樂。</p>`;
    },
    medit: () => `<form class="saform" data-f="medit" data-form="pane">${form(C.pane.d, C.pane.a.duration, C.pane.a.id)}</form>`,
    madd: () => `<form class="saform" data-f="madd" data-form="pane"><label class="sadrop"><input type="file" accept="audio/mpeg,.mp3" data-audio><b>${C.pane.bytes ? '換一個音檔' : '選擇音檔'}</b><small>MP3，${FILE.minSec} 秒到 ${FILE.maxSec / 60} 分鐘，${FILE.maxBytes / 1048576} MB 以內。</small></label>${C.pane.bytes ? form(C.pane.d, C.pane.duration, 'new') : ''}</form>`,
    mpick() {
      const k = C.pane.theme, l = C.data.items.filter(a => a.usable).sort((a, b) => b.themes.includes(k) - a.themes.includes(k)), at = C.data.themes.find(t => t.key === k).default_asset_id;
      return `<p class="sasub">選一首當「${esc(nameOf(k))}」的通用音樂。標了這個主題的排在前面。</p>${l.map(a => `<div class="satag">${key(a.id, a.name)}<span><b>${esc(a.name)}</b><small>${esc(fits(a))}・${esc(a.artist)}</small></span>${a.id === at ? '<span class="sapill active">使用中</span>' : `<button class="salink" data-do="mTheme" data-v="${a.id}">用這首</button>`}</div>`).join('')}`;
    }
  };

  /* ---------- 操作 ---------- */
  const META = ['name', 'artist', 'themes', 'tags', 'moments', 'moods', 'places', 'tempo', 'energy', 'instruments', 'style', 'loop_start', 'loop_end', 'usage_rights', 'rights_status', 'heard', 'status'], pickMeta = d => Object.fromEntries(META.map(k => [k, d[k]]));
  const saved = async a => { C.pane = { k: 'mview', title: a.name, a }; await reload(); };
  const DO = {
    mPlay: v => hear(v), mTail: v => hear(v, true), mOpen: v => { const a = find(v); openPane({ k: 'mview', title: a.name, a }); },
    mAdd: () => openPane({ k: 'madd', title: '新增音樂', bytes: null, d: { name: '', artist: '', themes: only ? [only] : [], tags: [], moments: when ? [when] : [], moods: [], places: [], tempo: '', energy: '', instruments: [], style: '', loop_start: 0, loop_end: '', usage_rights: {}, rights_status: 'unconfirmed', heard: false, status: 'draft' } }),
    mEdit: () => { const a = C.pane.a; openPane({ k: 'medit', title: '編輯音樂', a, d: JSON.parse(JSON.stringify({ ...pickMeta(a), usage_rights: a.usage_rights || {} })) }); },
    async mSet(v) { const a = await X.music.patch(C.pane.a.id, { heard: { heard: true }, off: { status: 'disabled' }, on: { status: 'active' }, reject: { rights_status: 'rejected' }, open: { rights_status: 'unconfirmed' } }[v]); await saved(a); toast({ heard: '已標為試聽過', off: '已停用', on: '已啟用', reject: '已標為不可使用', open: '已改回未確認' }[v]); },
    mRemove: () => { const a = C.pane.a, mine = serves(a.id); if (mine.length) return toast(`這首是「${mine.join('」「')}」的通用音樂，請先換一首`); openPane({ k: 'ask', title: '刪除音樂', text: `刪除「${a.name}」？${a.asset_uri.startsWith('file:') ? '音檔會一起刪除，無法復原。' : ''}`, yes: '確定刪除', go: async () => { stop(); await X.music.remove(a.id); C.pane = null; await reload(); toast('已刪除'); } }); },
    mPick: v => openPane({ k: 'mpick', title: '換通用音樂', theme: v }),
    async mTheme(v) { await X.music.setTheme(C.pane.theme, { default_asset_id: v }); C.pane = null; await reload(); toast('已更換，下次進入故事就播這首'); }
  };
  async function take(file) {
    const p = C.pane, bytes = new Uint8Array(await file.arrayBuffer()), m = inspect(bytes), why = fileWhy(m, bytes.length); if (why) return toast(why); stop();
    Object.assign(p, { bytes, duration: m.duration, file: '', dirty: true }); Object.assign(p.d, { name: p.d.name || file.name.replace(/\.\w+$/, '').slice(0, 60), loop_start: 0, loop_end: m.duration }); paint();
  }
  /* 有處理就回傳 true */
  function change(t) { if (t.matches('[data-audio]')) { const f = t.files[0]; t.value = ''; if (f) take(f).catch(e => { console.warn(e.message); toast('讀不到這個檔案'); }); return true; } const m = t.dataset.m; if (m === 'only' || m === 'when' || m === 'seek') { if (m === 'only') only = t.value; else if (m === 'when') when = t.value; else seek = t.value.trim(); paint(); return true; } return false; }
  function submit(k) {
    const p = C.pane; if (k === 'medit') return run('儲存中', async () => { const a = await X.music.patch(p.a.id, pickMeta(p.d)); p.dirty = false; stop(); await saved(a); toast('已儲存'); });
    /* 音檔先傳，已經傳好的記著，資料沒填對再按一次時不重傳 */
    if (k === 'madd') return run('上傳中', async () => { if (!p.bytes) return; if (!p.file) p.file = (await X.music.upload(p.bytes)).file; const a = await X.music.add({ file: p.file, ...pickMeta(p.d) }); p.dirty = false; stop(); await saved(a); toast('已新增'); }); return null;
  }
  return { view, brief, PANES, DO, change, submit, stop };
};
