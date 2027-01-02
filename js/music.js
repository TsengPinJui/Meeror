/* =====================================================================
 * 劇本背景音樂：循環、淡入淡出與開關。只在遊玩時播放，離開故事就淡出。
 * 播哪一首由 js/engine/music.js 決定：每一輪依劇本場景和當下的氣氛從素材庫挑；作者可以指定整場同一首，或只指定開場。
 * 同一個故事裡換歌時，新的載好了才交叉淡入，中間不會空掉。只載入要播的那一首。
 * 創作時也在這裡試聽（preview）。
 * 曲目、循環範圍與授權都在素材庫裡改，這裡沒有寫死的清單。來源與授權見 assets/music/CREDITS.md。
 * ===================================================================== */
window.MEEROR_MUSIC = (function () {
  const LEVEL = .55, CROSS = 3.2, KEY = 'meeror.music', FRESH = 10 * 60000, MU = window.MeerorEngine.music, API = window.Api.music;
  /* want 是這一局的 { key 哪個故事, theme, music, now 這一輪播的編號 }，null 表示不在故事裡。probe 是作者正在試聽的那一首。turn 用來認出過期的載入 */
  let on = true, ctx = null, want = null, probe = null, now = null, turn = 0, lib = null, at = 0, last = ['', null], onState = () => {}; try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}

  /* 素材庫的清單，十分鐘內不重讀。讀不到時沿用上一次的；後端沒有這個介面時用跟著 App 的音樂 */
  async function library() {
    if (lib && Date.now() - at < FRESH) return lib;
    try { lib = await API.list(); } catch (e) { if (e.status === 404) lib = API.builtIn(); else if (!lib) throw e; } at = Date.now(); return lib;
  }
  /* 手機瀏覽器只允許在點擊時開啟聲音，所以每次點擊都確認一次；ambient 讓 iPhone 的靜音鍵有效，也不中斷使用者自己的音樂 */
  function open() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {} ctx = new C(); ctx.onstatechange = () => onState(); }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); return ctx;
  }
  /* 只保留最近一首解碼後的資料，避免佔用記憶體 */
  function load(t) {
    if (last[0] === t.asset_uri) return last[1];
    const p = fetch(API.url(t)).then(r => { if (!r.ok) throw new Error('音樂載入失敗 ' + r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
    last = [t.asset_uri, p]; p.catch(() => { if (last[1] === p) last = ['', null]; }); return p;
  }
  function fade(t, to, sec) { const a = t.gain.gain, c = ctx.currentTime; if (a.cancelAndHoldAtTime) a.cancelAndHoldAtTime(c); else { const v = a.value; a.cancelScheduledValues(c); a.setValueAtTime(v, c); } a.linearRampToValueAtTime(to, c + sec); }
  function quit(sec) { if (!now) return; const t = now; now = null; fade(t, 0, sec); t.src.stop(ctx.currentTime + sec + .05); }
  /* 讓現在播的和 want 一致。同一首就繼續播，不從頭開始。載入失敗回傳 false，不影響遊玩 */
  async function sync() {
    const me = ++turn; if (!probe && (!on || !want)) return quit(on ? 1.6 : .35); if (!ctx) return; let t, buf;
    const key = probe ? '' : want.key, flow = !!now && !!key && now.key === key;   // 同一個故事裡換情境：舊的先播著
    try { t = probe || MU.pick(await library(), want); if (me !== turn || (t && now && now.id === t.music_asset_id)) return; if (!flow || !t) quit(1.6); if (!t) return; buf = await load(t); } catch (e) { console.warn(e.message); if (me === turn && !flow) quit(1.6); return false; }
    if (me !== turn) return; if (flow) quit(CROSS);
    const src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = buf; src.loop = true; src.loopStart = t.loop_start; src.loopEnd = Math.min(t.loop_end, buf.duration); gain.gain.value = 0; src.connect(gain).connect(ctx.destination); src.start(0, t.loop_start);
    now = { id: t.music_asset_id, key, src, gain }; fade(now, LEVEL, flow ? CROSS : 2.4);
  }
  /* 畫面每次更新時呼叫：s 是這一局的劇本 { theme, music }，加上 key 哪個故事與 now 這一輪播哪一首；null 表示不在故事裡 */
  const keyOf = s => s ? [s.key, s.theme, s.music, s.now].join('|') : '', saving = () => !!(navigator.connection || {}).saveData;
  function scene(s) {
    const next = s ? { key: s.key || '', theme: s.theme || '', music: s.music || '', now: s.now || '' } : null; if (next && want && next.key && next.key === want.key && saving()) next.now = want.now;   // 手機開了省流量：整場同一首，不再下載別首
    if (keyOf(next) === keyOf(want)) return; want = next; if (want && ctx) open(); sync();
  }
  /* 試聽：t 是清單裡的一首，再按一次或傳 null 就停。和遊戲用同樣的循環播放，不受音樂開關影響 */
  async function preview(t) { const same = t && probe && probe.music_asset_id === t.music_asset_id; if (!probe && !t) return; probe = same ? null : t; if (probe) open(); return (await sync()) !== false; }
  async function toggle() { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (on) open(); return (await sync()) !== false; }
  addEventListener('click', e => { if (on && (want || (e.target.closest && e.target.closest('[data-a=startRoom],[data-a=roomOk],[data-a=roomNew],[data-a=roomPick],[data-a=roomAskOne],[data-a=goRoom],[data-a=inviteYes],[data-a=castJoin],[data-a=pmSend],[data-a=pmAuto],[data-a=pmOpen],[data-a=pmNow],[data-a=pmCover],[data-a=pmScope],[data-a=stPlayAsk],[data-a=stResume],[data-s=stPlay] button,[data-s=stJoin] button')))) { const fresh = !ctx; open(); if (fresh) sync(); } }, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (probe || (on && want)) ctx.resume().catch(() => {}); });
  return { scene, toggle, preview, probing: () => probe ? probe.music_asset_id : '', library, on: () => on, listen: f => { onState = f; }, debug: () => ({ on, want, state: ctx && ctx.state, playing: now && now.id, gain: now && now.gain.gain.value }) };
})();
