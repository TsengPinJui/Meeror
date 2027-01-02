/* =====================================================================
 * 鏡伴 Meeror｜畫面：劇本的封面與背景音樂，創作（js/studio.js）與編輯頁共用
 * ---------------------------------------------------------------------
 *   封面  作者自己上傳一張。先在裝置上縮小、重新存成 JPEG（同時去掉拍攝資訊），再交給 API.covers
 *   音樂  從素材庫選一首。沒有選就播這個主題的通用音樂；排在前面的是適合這個主題和標籤的
 * 遊玩時的背景圖不在這裡選：由 AI 依當下的劇情從素材庫挑，一場可以換很多張。
 * ===================================================================== */
window.MEEROR_DRESS = function (C) {
  const { API, V, A, CH, SHEETS, MUSIC, TH, $, esc, ic, img, toast, failToast, renderSheet, shrink } = C, E = window.MeerorEngine, CV = E.covers, MU = E.music;
  let scenes = [], lib = null, asked = false, busy = false;

  async function load() { if (!scenes.length) scenes = await API.scenes.list(); }
  const src = s => { const a = CV.asset(s || {}, scenes); return a ? API.scenes.url(a) : ''; };
  /* 音樂清單讀好後重畫一次 */
  function library(paint) { if (!lib && !asked) { asked = true; MUSIC.library().then(l => { lib = l; paint(); }).catch(e => { asked = false; console.warn(e.message); }); } return lib; }
  /* 目前的劇本 { cover, music, theme, tags } 在哪裡、改了之後存到哪裡 */
  const host = () => V.sheet && V.sheet.k === 'serEdit' ? C.SERIES.dress() : V.route === 'edit' ? { get: () => ({ ...V.ed.w, ...V.ed.dress }), set: (k, v) => { V.ed.dress[k] = v; paintEdit(); }, paint: () => paintEdit(), server: V.ed.w.engine === 'ai' } : C.STUDIO.dress;
  function paintEdit() { const e = $('#dress'); if (e && V.route === 'edit') e.innerHTML = edit(); }

  const cover = s => { const up = !!CV.keyOf(s.cover), old = !up && /^SC/.test(s.cover || ''); return `<div class="drcov"><span class="drpic">${img(src(up ? s : { ...s, cover: s.cover || s.plain }), '')}</span><div class="grow"><p class="small">${up ? '你上傳的封面' : old ? '目前用素材庫的圖' : s.none || '還沒有上傳，先用這個主題的預設圖'}</p>
      <div class="row"><label class="btn sm line drup">${ic('photo')}${busy ? '處理中' : up ? '換一張' : '上傳封面'}<input type="file" accept="image/*" data-c="drCover" ${busy ? 'disabled' : ''}></label>${up && !busy ? '<button type="button" class="btn sm line" data-a="drCoverOff">移除</button>' : ''}</div><p class="note">放一張直式的圖最合適。請用自己的作品，或確定可以使用的圖片。</p></div></div>`; };
  /* 這部劇本會播哪一首，以及是不是作者選的 */
  function playing(s) { if (!lib) return null; const t = MU.pick(lib, s); return t && { ...t, own: t.music_asset_id === s.music }; }
  const themeName = s => (TH.themeOf(s.theme) || { name: '' }).name, source = (t, s) => t.own ? '你選的' : themeName(s) ? `「${themeName(s)}」的通用音樂` : '選好主題後，會換成那個主題的通用音樂';
  const music = s => { library(() => host().paint()); const t = playing(s); return `<div class="drmus">${ic('music')}<span class="grow"><b>${t ? esc(t.name) : lib ? '還沒有可以播的音樂' : '讀取中'}</b><small>${t ? source(t, s) : ''}</small></span><button type="button" class="btn sm line" data-a="drMusic">從素材庫選</button></div>`; };
  const musicText = s => { library(() => host().paint()); const t = playing(s); return t ? `${esc(t.name)}<small class="mute">（${source(t, s)}）</small>` : ''; };
  const edit = () => { const s = host().get(); return `<div class="stack"><div><p class="f">封面</p>${cover(s)}</div><div><p class="f">背景音樂</p>${music(s)}</div><div><p class="f" id="lk-l">介面風格</p>${C.LOOKS.field({ ...s, look: C.LOOKS.of(s) })}</div></div>`; };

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

  /* ---------- 音樂 ---------- */
  A.drMusic = () => { V.sheet = { k: 'drMusic' }; library(renderSheet); renderSheet(); };
  const fitText = (x, s) => x.fit === 'theme' ? `適合${themeName(s)}` : x.tags.filter(t => TH.cleanTags(s.tags).includes(t)).concat(x.tags.filter(t => !TH.cleanTags(s.tags).includes(t))).slice(0, 3).join('、');
  SHEETS.drMusic = () => {
    const s = host().get(), l = lib ? MU.suit(lib, s) : [], gen = lib && MU.pick(lib, { theme: s.theme }), probe = MUSIC.probing(), own = l.some(x => x.music_asset_id === s.music);
    const row = (id, t, name, sub, on, cls = '') => `<div class="drrow ${on ? 'on' : ''} ${cls}"><button type="button" class="ibtn" data-a="drHear" data-v="${esc(t.music_asset_id)}" aria-pressed="${probe === t.music_asset_id}" aria-label="${probe === t.music_asset_id ? '停止試聽' : '試聽'} ${esc(t.name)}">${ic(probe === t.music_asset_id ? 'pause' : 'play')}</button><button type="button" class="grow" role="radio" aria-checked="${on}" data-a="drUse" data-v="${esc(id)}"><b>${esc(name)}</b><small>${esc(sub)}</small></button>${on ? ic('tick') : ''}</div>`;
    return `<h3>背景音樂</h3><p class="small mute">遊玩時循環播放。沒有選的話，播這個主題的通用音樂。</p>${lib ? `<div class="drlist" role="radiogroup" aria-label="背景音樂">${gen ? row('', gen, '用主題的通用音樂', `目前是 ${gen.name}`, !own, 'gen') : ''}${l.filter(x => !gen || x.music_asset_id !== gen.music_asset_id || (own && x.music_asset_id === s.music)).map(x => row(x.music_asset_id, x, x.name, [x.artist, fitText(x, s)].filter(Boolean).join('・'), own && x.music_asset_id === s.music)).join('')}</div>` : '<p class="note" role="status">正在讀取素材庫</p>'}<button class="btn block" style="margin-top:16px" data-a="closeSheet">完成</button>`;
  };
  A.drHear = async id => { const t = lib && lib.tracks.concat(lib.themes.map(x => x.music).filter(Boolean)).find(x => x.music_asset_id === id); if (!t) return; const p = MUSIC.preview(t); renderSheet(); if (!await p) { MUSIC.preview(null); renderSheet(); toast('這首音樂播不出來，請再試一次'); } };
  A.drUse = async id => { await host().set('music', id); if (V.sheet && V.sheet.k === 'drMusic') renderSheet(); };
  return { load, src, cover, music, musicText, edit, host: () => host() };
};
