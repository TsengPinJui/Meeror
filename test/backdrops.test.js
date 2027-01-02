/* 擴充的遊玩背景：資料、圖檔與授權對得上；舊的素材庫只補一次；劇情走到哪裡找得到圖；動態在該安靜的時候安靜 */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
globalThis.self = globalThis; const E = globalThis.MeerorEngine = { schema: require('../js/engine/schema.js'), scenes: require('../js/engine/scenes.js') }; require('../js/engine/store-browser.js');
const SC = E.scenes, BD = require('../js/engine/backdrops.js'), TH = require('../js/engine/themes.js'), AD = require('../admin/engine.js'), root = path.join(__dirname, '..'), file = f => path.join(root, f), plain = x => JSON.parse(JSON.stringify(x));
const ls = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };
const files = { async put() {}, async remove() {}, url: k => '/scene-files/' + k };
const mk = (store, more) => { const lib = SC.create({ store, files, ...more }), desk = AD.create({ lib, admin: { is: async () => true } }); return { lib, u: lib.forUser('u1'), a: desk.forUser('boss') }; };
const credits = fs.readFileSync(file('assets/scenes/CREDITS.md'), 'utf8').split('\n');

test('每一張都填得完整：分類與標籤都存在，編號不重複，也不會和後台上傳的撞號', () => {
  const V = SC.seedVocab(), subs = V.categories.flatMap(c => c.subs.map(s => c.key + '/' + s.key)), has = (k, v) => V.tags[k].some(t => t.key === v); assert.equal(new Set(BD.ASSETS.map(a => a.scene_asset_id)).size, BD.ASSETS.length); assert.equal(new Set(BD.ASSETS.map(a => a.asset_uri)).size, BD.ASSETS.length); assert.equal(new Set(subs.map(s => s.split('/')[1])).size, subs.length, '子分類的代號不能重複');
  for (const a of BD.ASSETS) {
    assert.match(a.scene_asset_id, /^BG\d{3}$/); assert.ok(a.name && a.name.length <= 20, a.scene_asset_id); assert.ok(subs.includes(a.category + '/' + a.subcategory), a.name); assert.ok(a.time_of_day === 'any' || has('time_of_day', a.time_of_day), a.name); assert.ok(a.weather === 'any' || has('weather', a.weather), a.name);
    assert.ok(a.mood.length && a.mood.every(m => has('mood', m)), a.name); assert.ok(a.genre_tags.length && a.genre_tags.every(g => TH.themeOf(g)), a.name); assert.ok(has('style', a.visual_style));
  }
});
test('八個主題都夠用：每個主題至少 10 張，而且是不同的地點', () => {
  for (const t of TH.THEMES) { const l = BD.ASSETS.filter(a => a.genre_tags.includes(t.key)); assert.ok(l.length >= 10, t.name + ' ' + l.length); assert.ok(new Set(l.map(a => a.subcategory)).size >= 10, t.name); }
});
test('圖檔與短片都在：900×1600 的 WebP、大小適合手機；短片沒有聲音', () => {
  let all = 0; for (const a of BD.ASSETS) {
    const b = fs.readFileSync(file(a.asset_uri)), m = SC.inspect(new Uint8Array(b)); assert.deepEqual([m.mime, m.width, m.height], ['image/webp', 900, 1600], a.name); assert.ok(b.length < 190 * 1024, `${a.name} ${b.length}`); all += b.length;
    if (!a.video_uri) { assert.ok(!fs.existsSync(file(a.asset_uri.replace('.webp', '.mp4'))), a.name); continue; } const v = fs.readFileSync(file(a.video_uri)); assert.equal(v.toString('latin1', 4, 8), 'ftyp', a.name); assert.ok(v.length < 600 * 1024, `${a.name} ${v.length}`); assert.ok(v.includes('vide') && !v.includes('soun'), a.name + ' 不能有聲音'); assert.ok(v.indexOf('moov') < v.indexOf('mdat'), a.name + ' 要能邊載邊播');
  }
  assert.ok(all / BD.ASSETS.length < 110 * 1024, '平均大小');
});
test('來源與授權：實景素材都有作者與來源頁，和 CREDITS.md 一致；沒有填寫授權的不會啟用', () => {
  for (const a of BD.ASSETS) {
    const g = a.usage_rights, row = credits.find(l => l.startsWith('| ' + a.asset_uri.split('/').pop() + ' ')); assert.ok(row, a.name + ' 沒有寫在 CREDITS.md'); assert.ok(row.includes(a.name)); for (const k of ['source', 'license', 'scope', 'holder']) assert.ok(g[k], a.name + ' ' + k);
    if (a.visual_style === 'photo') { assert.match(g.source_url, /^https:\/\/www\.pexels\.com\/(photo|video)\/[a-z0-9-]+-\d+\/$/); assert.ok(row.includes(g.source_url) && row.includes(g.holder)); assert.equal(row.includes('| 有 |'), !!a.video_uri, a.name); } else assert.equal(g.source_url, '');
  }
  const listed = credits.filter(l => /^\| \w+\.webp/.test(l)).length; assert.equal(listed, BD.ASSETS.length, 'CREDITS.md 多列或少列');
});
test('已經在用的素材庫：補上新背景與子分類，只補一次；改過、刪掉的不動，上傳的照原本的編號', async () => {
  const store = E.storeBrowser(ls()), old = mk(store, { backdrops: [] }); await old.a.patchAsset('SC001', { name: '改名的星空' }); const subs = BD.SUBS.nature.split(' ').map(x => x.split(':')[0]); await store.batch(subs.map(id => ({ del: 'scene_categories', id }))); assert.equal((await old.a.summary()).total, 7);
  let k = mk(store); assert.equal((await k.a.summary()).total, 7 + BD.ASSETS.length); assert.equal((await k.a.asset('SC001')).name, '改名的星空'); const V = await k.u.vocab(); for (const c of V.categories) assert.ok(BD.SUBS[c.key].split(' ').every(x => c.subs.some(s => s.key === x.split(':')[0])), c.key); assert.equal(V.categories.find(c => c.key === 'nature').default_asset_id, 'SC003');
  await k.a.removeAsset('BG001'); await k.a.patchAsset('BG002', { name: '我的駕駛艙', status: 'disabled' }); k = mk(store); assert.equal((await k.a.summary()).total, 6 + BD.ASSETS.length, '刪掉的不會再加回來'); const b = await k.a.asset('BG002'); assert.deepEqual([b.name, b.status], ['我的駕駛艙', 'disabled']); assert.equal((await store.find('scene_assets', {})).length, 7 + BD.ASSETS.length);
  const a = await k.a.asset('BG003'); assert.deepEqual([a.status, a.rights_status, a.rights_confirmed_by, a.aspect_ratio], ['active', 'confirmed', 'Claude Duet', '9:16']);
});
test('挑背景：劇情走到哪裡就有哪裡的圖，同一個地方依時段與天氣換', async () => {
  const { u } = mk(E.storeBrowser(ls())), at = async (place, time_of_day = '', weather = '', mood = []) => { const [category, subcategory] = place.split('/'), r = await u.resolve({ category, subcategory, time_of_day, weather, mood }); return r.asset && r.asset.name; };
  assert.equal(await at('city/palace', 'dusk', 'clear', ['epic']), '宮殿黃昏'); assert.equal(await at('city/station', 'night', 'foggy'), '霧夜月台'); assert.equal(await at('city/station', 'dusk', 'clear'), '傍晚月台'); assert.equal(await at('nature/snow_forest', 'night', 'snow'), '雪夜樹林'); assert.equal(await at('nature/snow_forest', 'day', 'snow'), '雪林小路'); assert.equal(await at('city/flooded_city', 'day', 'rain', ['dangerous']), '淹水的城市'); assert.equal(await at('fantasy/future_city', 'night'), '霓虹未來城'); assert.equal(await at('nature/forest', 'dusk', 'clear', ['warm']), '黃昏森林', '原本的圖照樣用得到');
  const V = await u.vocab(), empty = []; for (const c of V.categories) for (const s of c.subs) { const r = await u.resolve({ category: c.key, subcategory: s.key }); if (r.fallback === 'near' || r.fallback === 'category' || r.fallback === 'neutral') empty.push(s.name); } assert.ok(empty.length <= 16, '還沒有圖的地點：' + empty.join('、'));
});
test('一場故事換很多次背景：每到新的地方就換，留在原地不換；畫面拿得到短片與燈火', async () => {
  const { u } = mk(E.storeBrowser(ls())), go = ['indoor/cafe', 'city/street', 'indoor/hospital', 'city/ruined_city', 'indoor/shelter', 'nature/wildfire', 'city/wasteland', 'nature/campsite'], seen = []; let prev = null;
  for (const p of go) { const [category, subcategory] = p.split('/'), need = { scene_change: true, category, subcategory, time_of_day: 'night', weather: '', mood: ['tense'] }; let r = await u.resolve({ ...need, prev }); assert.ok(r.changed); seen.push(r.scene_asset_id); prev = r.session; r = await u.resolve({ ...need, scene_change: false, prev }); assert.ok(!r.changed); assert.equal(r.scene_asset_id, seen[seen.length - 1]); } assert.equal(new Set(seen).size, go.length);
  const fire = (await u.resolve({ category: 'nature', subcategory: 'campsite' })).background, inn = (await u.resolve({ category: 'indoor', subcategory: 'tavern' })).background, old = (await u.resolve({ category: 'nature', subcategory: 'beach', time_of_day: 'dawn', weather: 'clear', mood: ['romantic', 'calm'] })).background;
  assert.match(fire.video_uri, /campfire\.mp4$/); assert.equal(fire.motion.fx, 'ember'); assert.equal(inn.video_uri, ''); assert.ok(inn.motion.lights.length); assert.equal(inn.weather, ''); assert.equal(inn.shows, 'any'); assert.deepEqual([old.scene_asset_id, old.video_uri, plain(old.motion)], ['SC004', '', {}]); assert.ok((await u.list()).every(a => !a.usage_rights && !a.created_by));
  assert.match(SC.guide(await u.vocab(), null), /可以換很多次背景/); assert.match(SC.guide(await u.vocab(), null), /flooded_city淹水的城市/);
});

/* ---------- 畫面 ---------- */
function page({ calm = false, net, refuse, blob } = {}) {
  const made = [], timers = [], on = {}, doc = { hidden: false, addEventListener: (k, f) => { on[k] = f; }, createElement: t => { const l = {}, e = { tag: t, isConnected: true, style: {}, attrs: {}, cls: new Set(), classList: { add: c => e.cls.add(c), contains: c => e.cls.has(c) }, setAttribute: (k, v) => { e.attrs[k] = v; }, addEventListener: (k, f) => { l[k] = f; }, fire: k => l[k] && l[k](), play: () => { e.played = (e.played || 0) + 1; return refuse ? Promise.reject(Object.assign(new Error('x'), { name: refuse })) : Promise.resolve(); }, pause() { e.paused = true; }, remove() { e.gone = true; e.isConnected = false; made.splice(made.indexOf(e), 1); } }; return e; }, querySelectorAll: () => made.slice() };
  const win = { addEventListener() {}, MEEROR_MOTION: { calm: () => calm }, MEEROR_HAPTICS: {} }; win.window = win; const ctx = vm.createContext(Object.assign(win, { document: doc, navigator: { connection: net }, setTimeout: f => timers.push(f), performance: { now: () => 0 }, fetch: async u => ({ ok: !!blob, status: 404, blob: async () => u }), URL: { createObjectURL: u => 'blob:' + u }, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, console })); for (const f of ['js/feel.js', 'js/scene-view.js']) vm.runInContext(fs.readFileSync(file(f), 'utf8'), ctx, { filename: f });
  const lay = { isConnected: true, querySelector: s => s === 'img' ? { after: v => made.push(v) } : made[0] || null }; return { S: win.MEEROR_SCENE, F: win.MEEROR_FEEL, lay, made, doc, on, tick: () => { timers.splice(0).forEach(f => f()); return new Promise(r => setImmediate(r)); } };
}
const BG = { video_uri: 'a.mp4', focus: [50, 50], effects: { brightness: 'normal', tone: 'none' }, motion: { fx: '', lights: [[10, 20, 8, '#ff8a48', 'flame', .5], ['"><x', 20, 8, 'red;x', 'nope', 9]] } };
test('短片：圖出現之後才載入，靜音循環，播了才淡入；切到別的 App 就停', async () => {
  const p = page(); p.S.play(p.lay, BG, 'a.mp4'); assert.equal(p.made.length, 0, '先看到圖'); await p.tick(); const v = p.made[0]; assert.ok(v.muted && v.loop && v.playsInline && 'playsinline' in v.attrs && 'muted' in v.attrs); assert.equal(v.src, 'a.mp4'); assert.ok(!v.cls.has('on')); v.fire('playing'); assert.ok(v.cls.has('on'));
  p.doc.hidden = true; p.on.visibilitychange(); assert.ok(v.paused); p.doc.hidden = false; p.on.visibilitychange(); assert.equal(v.played, 2); v.fire('error'); await p.tick(); assert.ok(v.gone, '讀不到就留著圖');
  const q = page({ blob: true }); q.S.play(q.lay, BG, 'a.mp4'); await q.tick(); const w = q.made[0]; w.fire('error'); await q.tick(); assert.deepEqual([w.src, w.played, !!w.gone], ['blob:a.mp4', 2, false], '不能分段讀取的主機：整段抓下來再放'); w.fire('error'); assert.ok(w.gone);
  const r = page(), lay = () => { let k = null; return { isConnected: true, querySelector: s => s === 'img' ? { after: v => { k = v; v.isConnected = true; } } : k }; }, one = lay(), two = lay(); r.S.play(one, BG, 'a.mp4'); await r.tick(); const x = one.querySelector('video'); x.fire('playing'); x.isConnected = false; r.S.play(two, BG, 'a.mp4'); assert.equal(two.querySelector('video'), x, '畫面重畫時同一段馬上接著播'); r.S.play(two, BG, 'a.mp4'); assert.equal(x.played, 2);
});
test('短片：關閉動態效果、省流量、網路慢、模糊的畫面、已經換場都不載入；不准自動播放時退回圖', async () => {
  for (const o of [{ calm: true }, { net: { saveData: true } }, { net: { effectiveType: '3g' } }, { net: { effectiveType: 'slow-2g' } }]) { const p = page(o); p.S.play(p.lay, BG, 'a.mp4'); await p.tick(); assert.equal(p.made.length, 0, JSON.stringify(o)); }
  let p = page(); p.S.play(p.lay, { ...BG, effects: { blur: true } }, 'a.mp4'); p.S.play(p.lay, BG, ''); await p.tick(); assert.equal(p.made.length, 0); p.S.play(p.lay, BG, 'a.mp4'); p.lay.isConnected = false; await p.tick(); assert.equal(p.made.length, 0); p = page({ net: { effectiveType: '4g' }, refuse: 'NotAllowedError' }); p.S.play(p.lay, BG, 'a.mp4'); await p.tick(); await p.tick(); assert.equal(p.made.length, 0);
});
test('燈火：位置與顏色只收數字與色碼；沒有燈的圖不放', () => {
  const { S } = page(), h = S.lights(BG); assert.equal(h.split('<i ').length, 3); assert.match(h, /left:10%;top:20%;width:16%;--c:#ff8a48;--a:0\.5/); assert.ok(!/red|nope|"><x/.test(h)); assert.equal(S.lights({ motion: {} }), ''); assert.equal(S.lights(null), '');
});
test('微粒：素材指定的優先；室內不下雨雪；圖裡已經在下的不重複；AI 說不要就不播', () => {
  const { S, F } = page(), k = (need, b) => F.kindOf(S.air(need, b)); assert.equal(k({ category: 'city', subcategory: 'ruined_city', weather: 'cloudy', mood: [] }, { motion: { fx: 'ash' } }), 'ash'); assert.equal(k({ category: 'indoor', subcategory: 'library', weather: 'rain', mood: ['warm'] }, { motion: {} }), 'firefly'); assert.equal(k({ category: 'city', subcategory: 'street', weather: 'rain', mood: [] }, { motion: {} }), 'rain');
  const snow = { video_uri: 'x.mp4', motion: {}, shows: 'snow' }; assert.equal(k({ category: 'nature', subcategory: 'snow_forest', weather: 'snow', mood: [] }, snow), ''); assert.equal(k({ category: 'nature', subcategory: 'snow_forest', weather: 'foggy', mood: [] }, snow), 'mist'); assert.equal(k({ category: 'nature', subcategory: 'campsite', weather: '', mood: [] }, { video_uri: 'x.mp4', motion: { fx: 'ember' }, shows: 'any' }), 'ember');
  assert.equal(k({ category: 'indoor', subcategory: 'laboratory', weather: '', mood: ['tense'] }, { motion: { fx: 'none' } }), ''); assert.equal(k({ category: 'city', subcategory: 'street', weather: 'rain', visual_effects: { particles: false } }, { motion: { fx: 'rain' } }), ''); assert.equal(F.kindOf(null), ''); assert.equal(k({ category: 'nature', subcategory: 'forest', weather: '', mood: [] }, null), 'firefly');
  for (const a of BD.ASSETS) { const fx = a.motion.fx; assert.ok(!fx || fx === 'none' || k({ category: a.category, weather: '', mood: [] }, a) === fx, a.name + ' 的微粒 ' + fx); }
});
