/* =====================================================================
 * 劇本背景音樂。每種劇本類型一首，只在遊玩時播放，離開故事就淡出。
 * 音檔頭尾各多留半秒，循環點放在 PAD 到 PAD + len，所以不受 MP3 編碼補白影響。
 * 來源與授權見 assets/music/CREDITS.md。
 * ===================================================================== */
window.MEEROR_MUSIC = (function () {
  const PAD = .5, LEVEL = .55, KEY = 'meeror.music';
  const TRACKS = {
    '科幻': ['scifi', 121.212], '懸疑': ['suspense', 123.4286], '推理': ['detective', 134.4384], '療癒': ['healing', 97.5725],
    '奇幻': ['fantasy', 90.7236], '冒險': ['adventure', 82.7052], '青春': ['youth', 57.5999], '日常': ['daily', 106.6667]
  }, OTHER = '療癒';
  let on = true, ctx = null, want = '', now = null, last = ['', null], onState = () => {}; try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  const pick = genres => (genres || []).find(g => TRACKS[g]) || OTHER;
  const url = g => `assets/music/${TRACKS[g][0]}.mp3`;

  /* 手機瀏覽器只允許在點擊時開啟聲音，所以每次點擊都確認一次；ambient 讓 iPhone 的靜音鍵有效，也不中斷使用者自己的音樂 */
  function open() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {} ctx = new C(); ctx.onstatechange = () => onState(); }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); return ctx;
  }
  /* 只保留最近一首解碼後的資料，避免佔用記憶體 */
  function load(g) {
    if (last[0] === g) return last[1];
    const p = fetch(url(g)).then(r => { if (!r.ok) throw new Error('音樂載入失敗 ' + r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)));
    last = [g, p]; p.catch(() => { if (last[1] === p) last = ['', null]; }); return p;
  }
  function fade(t, to, sec) { const a = t.gain.gain, c = ctx.currentTime; if (a.cancelAndHoldAtTime) a.cancelAndHoldAtTime(c); else { const v = a.value; a.cancelScheduledValues(c); a.setValueAtTime(v, c); } a.linearRampToValueAtTime(to, c + sec); }
  function quit(sec) { if (!now) return; const t = now; now = null; fade(t, 0, sec); t.src.stop(ctx.currentTime + sec + .05); }
  async function sync() {
    const g = on ? want : ''; if (now && now.g === g) return; quit(g ? 1.6 : on ? 1.6 : .35); if (!g || !ctx) return;
    let buf; try { buf = await load(g); } catch (e) { console.warn(e.message); return false; }
    if ((on ? want : '') !== g || (now && now.g === g)) return;
    const src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = buf; src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + TRACKS[g][1]; gain.gain.value = 0; src.connect(gain).connect(ctx.destination); src.start(0, PAD);
    now = { g, src, gain }; fade(now, LEVEL, 2.4);
  }
  /* 畫面每次更新時呼叫：genres 為 null 表示不在故事裡 */
  function scene(genres) { const g = genres ? pick(genres) : ''; if (g === want) return; want = g; if (g && ctx) open(); sync(); }
  async function toggle() { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (on) open(); return (await sync()) !== false; }
  addEventListener('click', e => { if (on && (want || (e.target.closest && e.target.closest('[data-a=startRoom],[data-a=roomOk],[data-a=roomNew],[data-a=roomPick],[data-a=roomAskOne],[data-a=goRoom],[data-a=inviteYes],[data-a=castJoin],[data-a=pmSend],[data-a=pmAuto],[data-a=pmOpen],[data-a=pmNow],[data-a=pmCover],[data-a=pmScope],[data-a=stPlayAsk],[data-a=stResume],[data-s=stPlay] button,[data-s=stJoin] button')))) { const fresh = !ctx; open(); if (fresh) sync(); } }, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (on && want) ctx.resume().catch(() => {}); });
  return { scene, toggle, on: () => on, pick, listen: f => { onState = f; }, debug: () => ({ on, want, state: ctx && ctx.state, playing: now && now.g, gain: now && now.gain.gain.value }) };
})();
