/* =====================================================================
 * 鏡伴 Meeror｜素材後台的音樂：上傳檢查、新增、編輯、授權，以及每個主題的通用音樂
 * 架在 js/engine/music.js 上面，授權規則和圖片共用（admin/engine.js 的 mergeRights）。只有後台頁面與伺服器載入，App 不載入。
 * ===================================================================== */
(function (root, make) {
  if (typeof module !== 'undefined' && module.exports) module.exports = make(require('../js/engine/scenes.js'), require('./engine.js'), require('../js/engine/themes.js'), require('../js/engine/music.js'));
  else { const E = root.MeerorEngine; E.musicAdmin = make(E.scenes, E.scenesAdmin, E.themes, E.music); }
})(typeof self !== 'undefined' ? self : this, function (SC, AD, TH, MU) {
  'use strict';
  const { findKey, txt, list, uniq, no } = SC, { STATUS, mergeRights } = AD;
  const ROUTES = [
    ['GET', '/admin/music', 'all'], ['POST', '/admin/music', 'add'], ['PATCH', '/admin/music/:id', 'patch'], ['DELETE', '/admin/music/:id', 'remove'], ['PATCH', '/admin/music/themes/:id', 'setTheme']
  ];   // 上傳音檔是另一條 POST /admin/music/files，直接送檔案內容

  /* ---------- 音檔檢查。只收 MP3：每一種手機瀏覽器都能解碼。長度有上限，因為播放時整首解開放在記憶體裡 ---------- */
  const FILE = { maxBytes: 6 * 1024 * 1024, minSec: 20, maxSec: 180, minLoop: 10 };
  const RATE = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] }, HZ = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  function frame(b, i) {
    if (i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return null; const v = b[i + 1] >> 3 & 3, hz = (HZ[v] || [])[b[i + 2] >> 2 & 3], kbps = RATE[v === 3 ? 1 : 2][b[i + 2] >> 4]; if ((b[i + 1] >> 1 & 3) !== 1 || !hz || !kbps) return null;   // 只收 Layer III
    return { size: Math.floor((v === 3 ? 144000 : 72000) * kbps / hz) + (b[i + 2] >> 1 & 1), sec: (v === 3 ? 1152 : 576) / hz, side: v === 3 ? (b[i + 3] >> 6 === 3 ? 17 : 32) : (b[i + 3] >> 6 === 3 ? 9 : 17) };
  }
  /* 一格一格讀過整個檔案，算出真正的長度，不相信副檔名 */
  function inspect(b) {
    if (!b || b.length < 512) return null; const str = (i, n) => String.fromCharCode(...b.slice(i, i + n)); let i = str(0, 3) === 'ID3' ? 10 + (b[6] * 2097152 + b[7] * 16384 + b[8] * 128 + b[9]) : 0;
    for (const end = Math.min(b.length, i + 65536); ; i++) { if (i >= end) return null; const f = frame(b, i); if (f && frame(b, i + f.size)) break; }
    const from = i; let sec = 0, f = frame(b, i); if (['Xing', 'Info'].includes(str(i + 4 + f.side, 4))) i += f.size;   // 第一格可能只放檔案資訊，沒有聲音
    while ((f = frame(b, i))) { sec += f.sec; i += f.size; }
    return Math.min(i, b.length) - from < (b.length - from) * .9 ? null : { mime: 'audio/mpeg', ext: 'mp3', duration: Math.round(sec * 100) / 100 };   // 中途就讀不下去的檔案是壞的
  }
  function fileWhy(m, bytes) {
    if (bytes > FILE.maxBytes) return `音檔不能超過 ${FILE.maxBytes / 1048576} MB`; if (!m) return '只能上傳 MP3 音檔';
    return m.duration < FILE.minSec ? `音樂太短（${Math.round(m.duration)} 秒），至少要 ${FILE.minSec} 秒` : m.duration > FILE.maxSec ? `音樂太長（${Math.round(m.duration)} 秒），最多 ${FILE.maxSec} 秒` : '';
  }

  /* lib：music.create() 的結果。admin：和圖片後台同一個 */
  function create({ lib, admin }) {
    const { store, files, trial, now, put, del, rid, serial, init, vocab, all, themes, usable, link } = lib.core;
    const must = async u => { if (!(await admin.is(u))) no('只有素材管理者可以使用', 403); await init(); }, genres = async () => (await vocab()).tags.genre, pair = l => l.map(([key, name]) => ({ key, name })), FEEL = TH.MOMENTS.map(m => ({ key: m.key, name: m.name })), LOUD = pair(MU.ENERGY), PACE = pair(MU.TEMPO), TOOL = pair(MU.INSTRUMENTS), FIRST = 1000;   // 上傳的從 MU1001 開始編，前面留給內建的
    const have = async id => (await all()).find(a => a.id === id) || no('找不到這首音樂', 404), sec = (v, d) => { const n = Number(v); return v === '' || v == null || !Number.isFinite(n) ? d : Math.round(n * 1e4) / 1e4; };
    /* 這首目前是哪些主題的通用音樂 */
    const serves = async id => { const G = await genres(); return (await store.find('music_themes', { default_asset_id: id })).map(t => G.find(g => g.key === t.id)).filter(Boolean); }, keep = l => no(`這首是${l.map(t => `「${t.name}」`).join('')}的通用音樂，請先換一首`, 409);
    /* V 是素材庫的分類與標籤。情境、氛圍這些標示是遊玩時選曲的依據，啟用前要填齊；情境留空的只會在作者選它時播 */
    function merge(a, d, V, mine, u) {
      const G = V.tags.genre, P = V.categories.flatMap(c => [c, ...c.subs]);
      const r = { ...a }, has = k => d[k] !== undefined;
      if (has('name')) r.name = txt(d.name, 60); if (!r.name) no('請填寫曲名'); if (has('artist')) r.artist = txt(d.artist, 60);
      if (has('themes')) { r.themes = uniq(list(d.themes).map(x => findKey(G, x) || no(`沒有這個主題：${txt(x, 20)}`))); const lost = mine.filter(t => !r.themes.includes(t.key)); if (lost.length) keep(lost); }
      if (has('tags')) r.tags = uniq(list(d.tags).map(x => TH.TAGS.includes(x) ? x : no(`沒有這個分類標籤：${txt(x, 20)}`)));
      [['moments', FEEL, '情境'], ['moods', V.tags.mood, '氛圍'], ['places', P, '地點'], ['instruments', TOOL, '樂器']].forEach(([k, l, n]) => { if (has(k)) r[k] = uniq(list(d[k]).map(x => findKey(l, x) || no(`沒有這個${n}：${txt(x, 20)}`))); });
      [['tempo', PACE, '節奏'], ['energy', LOUD, '強度']].forEach(([k, l, n]) => { if (has(k)) r[k] = d[k] ? findKey(l, d[k]) || no(`沒有這種${n}：${txt(d[k], 20)}`) : ''; }); if (has('style')) r.style = txt(d.style, 60);
      if (has('loop_start')) r.loop_start = sec(d.loop_start, 0); if (has('loop_end')) r.loop_end = sec(d.loop_end, r.duration);
      if (r.loop_start < 0 || r.loop_end > r.duration + .05 || r.loop_end - r.loop_start < FILE.minLoop) no(`循環範圍要在 0 到 ${r.duration} 秒之間，至少 ${FILE.minLoop} 秒`); if (has('heard')) r.heard = !!d.heard;
      mergeRights(r, a, d, u, now());
      /* 授權沒確認不能啟用，和圖片相同。上傳的音樂要聽過整首才能啟用；內建的已經在播，只標示還沒試聽 */
      const unheard = !r.heard && r.asset_uri.startsWith('file:'), placed = r.themes.length || r.tags.length;
      if (has('status')) { if (!Object.hasOwn(STATUS, d.status)) no('素材狀態不正確'); r.status = d.status; if (d.status === 'active' && r.rights_status !== 'confirmed') no('授權還沒確認，不能標為啟用'); if (d.status === 'trial' && r.rights_status === 'rejected') no('這首音樂不可使用'); if (d.status === 'active' || d.status === 'trial') { if (!placed) no('請至少選一個主題或分類標籤'); const miss = a.status === d.status ? [] : MU.check(r, V); if (miss.length) no(`標示還沒填齊：${miss.join('、')}`); if (unheard) no('請先聽過整首，再標為啟用'); } else if (mine.length && a.status !== d.status) keep(mine); }
      if (r.rights_status === 'rejected' || (r.status === 'active' && (r.rights_status !== 'confirmed' || unheard || !placed)) || (r.status === 'trial' && (unheard || !placed))) r.status = 'disabled';
      r.updated_by = u; r.updated_at = now(); return r;
    }
    const save = a => store.batch([put('music_assets', { ...a, heard: a.heard ? 1 : 0 })]), out = async a => ({ ...a, url: await link(a.asset_uri), usable: usable(a) });
    /* 音樂不多，一次全部給，篩選在畫面上做 */
    async function everything() { const l = await all(), G = await genres(); return { trial, themes: (await themes()).map(t => ({ key: t.key, name: t.name, default_asset_id: t.default_asset_id, playing_id: t.music ? t.music.id : '' })), items: await Promise.all(l.map(a => out({ ...a, themes: a.themes.filter(k => G.some(g => g.key === k)) }))) }; }

    const api = {
      async all(u) { await must(u); return everything(); },
      /* 音檔先由 upload 存好，這裡只送檔名 */
      async add(u, d) {
        await must(u); return serial(async () => {
          const f = d && d.file && await store.get('music_files', String(d.file)); if (!f) no('找不到音檔，請重新上傳'); const rows = await store.find('music_assets', {}); if (rows.some(r => r.asset_uri === 'file:' + f.id)) no('這個音檔已經存成素材了', 409);
          const id = 'MU' + String(rows.reduce((m, r) => Math.max(m, +(/^MU(\d+)$/.exec(r.id) || [0, 0])[1]), FIRST) + 1), at = now();
          const a = merge({ id, name: '', artist: '', themes: [], tags: [], moments: [], moods: [], places: [], instruments: [], tempo: '', energy: '', style: '', asset_uri: 'file:' + f.id, mime: f.mime, bytes: f.bytes, duration: f.duration, loop_start: 0, loop_end: f.duration, usage_rights: {}, rights_status: 'unconfirmed', heard: false, status: 'draft', created_by: u, created_at: at }, d, await vocab(), [], u); await save(a); return out(a);
        });
      },
      async patch(u, id, d) { await must(u); return serial(async () => { const a = merge(await have(id), d || {}, await vocab(), await serves(id), u); await save(a); return out(a); }); },
      /* 刪除後連音檔一起移除；正在當通用音樂的要先換掉 */
      async remove(u, id) { await must(u); return serial(async () => { const a = await have(id), mine = await serves(id); if (mine.length) keep(mine); const k = a.asset_uri.startsWith('file:') ? a.asset_uri.slice(5) : ''; await store.batch([put('music_assets', { ...a, heard: a.heard ? 1 : 0, status: 'deleted', updated_by: u, updated_at: now() }), ...(k ? [del('music_files', k)] : [])]); if (k) await files.remove(k); return { ok: true }; }); },
      /* 換掉一個主題的通用音樂。沒有標過這個主題的音樂會自動加上 */
      async setTheme(u, key, d) {
        await must(u); return serial(async () => {
          const g = (await genres()).find(x => x.key === key) || no('找不到這個主題', 404), a = await have(txt(d && d.default_asset_id, 20)); if (!usable(a)) no('這首還沒啟用，不能當通用音樂'); const by = { updated_by: u, updated_at: now() };
          await store.batch([put('music_themes', { id: g.key, default_asset_id: a.id, ...by }), ...(a.themes.includes(key) ? [] : [put('music_assets', { ...a, heard: a.heard ? 1 : 0, themes: a.themes.concat(key), ...by })])]); return everything();
        });
      }
    };
    /* 存一個音檔。bytes 是 Uint8Array */
    async function upload(u, bytes) {
      await must(u); const m = inspect(bytes), why = fileWhy(m, bytes.length); if (why) no(why); const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
      for (const f of await store.find('music_files', { hash })) { const a = (await all()).find(a => a.asset_uri === 'file:' + f.id); if (a) no(`這首已經在素材庫裡了：${a.id} ${a.name}`, 409); }
      const id = rid('mf') + '.mp3'; await files.put(id, bytes, m.mime); await store.batch([put('music_files', { id, mime: m.mime, duration: m.duration, bytes: bytes.length, hash, created_by: u, created_at: now() })]); return { file: id, duration: m.duration, bytes: bytes.length };
    }
    return { api, upload, forUser: u => ({ ...Object.fromEntries(Object.keys(api).map(k => [k, (...a) => api[k](u, ...a)])), upload: b => upload(u, b) }) };
  }
  return { ROUTES, FILE, inspect, fileWhy, create };
});
