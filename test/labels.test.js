/* 素材的編號與標籤：每張都填齊、用字都在清單裡；AI 只回報條件，程式依標籤挑圖；人、角色、動物要和劇情對得上 */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
globalThis.self = globalThis; const E = globalThis.MeerorEngine = { schema: require('../js/engine/schema.js'), scenes: require('../js/engine/scenes.js') }; require('../js/engine/store-browser.js');
const SC = E.scenes, LB = require('../js/engine/labels.js'), BD = require('../js/engine/backdrops.js'), TH = require('../js/engine/themes.js'), AD = require('../admin/engine.js'), root = path.join(__dirname, '..');
const ls = () => { const m = new Map(); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }, files = { async put() {}, async remove() {}, url: k => k };
const mk = (store, more) => { const lib = SC.create({ store, files, ...more }); return { store, lib, u: lib.forUser('u1'), a: AD.create({ lib, admin: { is: async () => true } }).forUser('boss') }; }, ALL = SC.SEED_ASSETS, byId = id => ALL.find(a => a.scene_asset_id === id);

test('每張素材都有編號和完整的標籤，用字都在清單裡；沒有人、角色、動物的明確寫 none', () => {
  const ids = ALL.map(a => a.scene_asset_id); assert.equal(new Set(ids).size, ids.length); ids.forEach(id => assert.match(id, /^(SC|BG)\d{3}$/)); assert.deepEqual(BD.LIST.map(r => +r[0].slice(2)), BD.LIST.map((r, i) => i + 1), '編號依序接著編，不跳號也不改號');
  const subs = SC.seedVocab().categories.flatMap(c => c.subs.map(s => s.key));
  for (const a of ALL) {
    assert.deepEqual(LB.lacks(a), [], a.scene_asset_id + ' ' + a.name); assert.ok(a.roles.every(k => LB.has('role', k)) && a.animals.every(k => LB.has('animal', k)) && a.also.every(k => subs.includes(k)), a.name); assert.ok(a.people !== 'none' || !a.roles.length, a.name + ' 沒有人就不能有角色');
    for (const k of ['mood', 'genre_tags', 'tags', 'tone', 'roles', 'animals', 'also']) assert.equal(new Set(a[k]).size, a[k].length, a.name + ' 重複的標籤 ' + k); assert.ok(a.tone.length <= 2 && a.mood.length <= 4 && a.tags.length <= 8, a.name); assert.match(LB.describe(a), /^(寫實插畫|攝影)，.+，.+$/);
  }
  for (const r of BD.LIST) { assert.ok(r.length >= 14 && r.slice(0, 14).every(x => typeof x === 'string' && x), r[0] + ' 每一項都要填，沒有的寫 none'); assert.ok(r[9] === 'none' || !/\bnone\b/.test(r[9])); }
  for (const t of TH.TAGS) assert.ok(ALL.filter(a => a.tags.includes(t)).length >= 5, '分類標籤至少要有 5 張：' + t);
});
test('漏填或寫錯會被擋下來：說得出少了哪一項', () => {
  const a = byId('BG001'), miss = o => LB.lacks({ ...a, ...o }); assert.deepEqual(miss({ tone: [] }), ['色調']); assert.deepEqual(miss({ shot: '遠景', people: '' }), ['人數', '鏡頭']); assert.deepEqual(miss({ tags: ['不存在'], genre_tags: [] }), ['主題', '分類標籤']); assert.deepEqual(miss({ mood: ['calm', 'nope'], weather: '', time_of_day: undefined }), ['時段', '天氣', '氛圍']);
  assert.deepEqual(LB.lacks({ ...a, mood: ['holy'] }, { mood: ['holy'] }), [], '後台自己加的氛圍也算數'); assert.equal(LB.NONE, '無'); for (const [k, l] of Object.entries(LB.LISTS)) { assert.equal(new Set(l.map(x => x.key)).size, l.length, k); assert.equal(new Set(l.map(x => x.name)).size, l.length, k); assert.ok(l.every(x => /^[a-z_]+$/.test(x.key) && x.name), k); }
  const T = SC.seedVocab().tags; for (const k of ['mood', 'role', 'animal', 'style', 'weather', 'time_of_day']) assert.deepEqual(T[k], LB.LISTS[k], '後台一開始的標籤和清單相同');
});
test('後台：用編號、標籤、風格描述都找得到；沒填齊的列得出來', async () => {
  const { a } = mk(E.storeBrowser(ls())), ids = async q => (await a.assets({ size: 60, ...q })).items.map(x => x.scene_asset_id); assert.deepEqual(await ids({ q: 'bg096' }), ['BG096']);
  const cats = await ids({ q: '貓 溫馨' }); assert.ok(cats.length && cats.every(id => byId(id).animals.includes('cat'))); const far = await a.assets({ tags: '武俠', shot: 'wide', size: 60 }); assert.ok(far.total >= 5 && far.items.every(x => x.tags.includes('武俠') && x.shot === 'wide')); const two = await a.assets({ people: 'two', tone: 'warm', size: 60 }); assert.ok(two.total && two.items.every(x => x.people === 'two' && x.tone.includes('warm')));
  assert.equal((await a.assets({ lacking: '1' })).total, 0); const x = await a.asset('BG001'); assert.deepEqual([x.lacks, x.people], [[], 'none']); await a.patchAsset('BG001', { status: 'disabled' }); await a.patchAsset('BG001', { shot: '' }); await assert.rejects(a.patchAsset('BG001', { status: 'active' }), /還沒填：鏡頭/); assert.deepEqual((await a.assets({ lacking: '1' })).items.map(x => x.scene_asset_id), ['BG001']);
});

const need = (o, more) => SC.clean({ scene_change: true, category: 'nature', subcategory: 'forest', time_of_day: 'night', ...o }, more), put = (id, o) => ({ scene_asset_id: id, category: 'nature', subcategory: 'forest', time_of_day: 'night', weather: 'any', mood: [], genre_tags: ['ancient', 'adventure'], tags: [], people: 'none', roles: [], animals: [], also: [], visual_style: 'photo', aspect_ratio: '9:16', created_by: 'seed', ...o });
test('場景需求：人數認得代號、中文和數字；角色、動物、分類標籤只留清單裡的', () => {
  assert.deepEqual(['two', '一個人', 0, 1, 2, 5, 40, '很多', ''].map(v => SC.clean({ people: v }).people), ['two', 'one', 'none', 'one', 'two', 'group', 'crowd', '', '']); const n = SC.clean({ roles: ['劍客', 'woman', '外星總統'], animals: '狼' }, { tags: ['武俠', '沒有這種', '推理'] }); assert.deepEqual([n.roles, n.animals, n.tags], [['swordsman', 'woman'], ['wolf'], ['武俠', '推理']]); assert.deepEqual(SC.clean({ tags: ['武俠'] }).tags, [], '分類標籤由劇本決定，不聽 AI 的');
});
test('人、角色、動物對不上的圖不能用，沒有人的圖一定可以用', () => {
  const fit = (a, n) => SC.castFits(put('X', a), need({ genre_tags: ['ancient'], ...n })); assert.ok(fit({}, { people: 'crowd', roles: ['knight'], animals: ['horse'] }));
  assert.ok(fit({ people: 'one', roles: ['swordsman', 'historical'] }, { people: 'one', roles: ['swordsman', 'historical', 'woman'] })); assert.ok(!fit({ people: 'one', roles: ['swordsman'] }, { people: 'two', roles: ['swordsman'] }), '人數不同'); assert.ok(!fit({ people: 'one', roles: ['swordsman', 'man'] }, { people: 'one', roles: ['swordsman', 'woman'] }), '圖上是男的，劇情是女的'); assert.ok(!fit({ people: 'one', roles: ['man'] }, { people: 'one', roles: ['man', 'astronaut'] }), '劇情是太空人，圖上是普通人'); assert.ok(fit({ people: 'one' }, { people: 'one', roles: ['man', 'detective'] }), '剪影看不出是偵探也可以');
  assert.ok(!fit({ people: 'one', genre_tags: ['scifi'] }, { people: 'one' }), '主題不同的人物圖不借用'); assert.ok(!fit({ animals: ['wolf'] }, { people: 'one' }), '劇情沒有狼'); assert.ok(fit({ animals: ['wolf'] }, { animals: ['wolf'] })); assert.ok(fit({ animals: ['butterfly'] }, {}), '蝴蝶只是點綴'); assert.ok(fit({ people: 'one', roles: ['rider'], animals: ['horse'] }, { people: 'one', roles: ['rider'] }));
  assert.ok(fit({ people: 'two' }, { people: '' }) && !fit({ people: 'one', roles: ['knight'] }, { people: '' }), '沒說有沒有人：遠遠的人影可以，看得出身分的不行');
});
test('挑圖：有人的時候優先選同樣的人；分類標籤決定差不多的圖誰先；預設圖對不上就改用沒有人的', () => {
  const l = [put('A'), put('B', { people: 'one', roles: ['swordsman'] }), put('C', { people: 'two' }), put('D', { tags: ['靈異'] })], go = (n, more) => SC.search(l, need({ genre_tags: ['ancient'], ...n }, more)).asset.scene_asset_id; assert.equal(go({ people: 'one', roles: ['swordsman'] }), 'B'); assert.equal(go({ people: 'two' }), 'C'); assert.equal(go({ people: 'group' }), 'A'); assert.equal(go({ people: 'none' }), 'A'); assert.equal(go({ people: 'none' }, { tags: ['靈異', '推理'] }), 'D');
  const far = [put('P', { people: 'two', subcategory: 'beach' }), put('Q', { subcategory: 'cave', genre_tags: ['scifi'] })], r = SC.search(far, need({ people: 'one', genre_tags: ['romance'] }), { defaults: { nature: 'P' } }); assert.deepEqual([r.asset.scene_asset_id, r.level], ['Q', 'category']); assert.equal(SC.search(far, need({ people: 'two', genre_tags: ['ancient'] }), { defaults: { nature: 'P' } }).asset.scene_asset_id, 'P');
  const also = put('E', { subcategory: 'cave', also: ['forest'] }); assert.equal(SC.search([also], need({})).level, 'exact', '標了也適合的地點也找得到'); assert.ok(SC.score(put('F'), need({})) > SC.score(also, need({})));
});
test('故事進行中：多了一個人、狼出現就換圖；人走了也不會留著有人的圖', async () => {
  const { u } = mk(E.storeBrowser(ls())), step = (prev, o) => u.resolve({ scene_change: true, category: 'nature', subcategory: 'snow_forest', time_of_day: 'day', weather: 'snow', mood: ['calm'], genre_tags: ['adventure'], ...o, prev }); let r = await step(null, { people: 'none' }); const empty = r.asset; assert.equal(empty.people, 'none');
  r = await step(r.session, { people: 'one', animals: ['wolf'], mood: ['tense'] }); assert.equal(r.reason, 'cast'); assert.deepEqual(r.asset.animals, ['wolf']); r = await step(r.session, { people: 'one', animals: [], scene_change: false }); assert.ok(r.changed, '狼走了，AI 沒說要換也要換'); assert.ok(!r.asset.animals.includes('wolf')); const same = await step(r.session, { people: 'one', scene_change: false }); assert.ok(!same.changed);
});
test('內建的圖真的挑得到：不同人數、角色、動物', async () => {
  const { u } = mk(E.storeBrowser(ls())), at = async (place, o, theme, tags) => { const [category, subcategory] = place.split('/'); return (await u.resolve({ category, subcategory, ...o, genre_tags: [theme], tags })).asset; };
  assert.deepEqual((await at('nature/cliff', { people: 'one', roles: ['swordsman', 'historical', 'man'] }, 'ancient')).roles.includes('swordsman'), true); assert.ok((await at('indoor/window_side', { time_of_day: 'day', people: 'none', animals: ['cat'] }, 'heartwarming')).animals.includes('cat')); assert.ok((await at('city/ruined_city', { people: 'crowd', roles: ['zombie'] }, 'disaster')).roles.includes('zombie')); assert.equal((await at('nature/beach', { time_of_day: 'dusk', people: 'two', roles: ['couple'] }, 'romance')).people, 'two');
  for (const t of TH.THEMES) { const l = ALL.filter(a => a.genre_tags.includes(t.key)); for (const p of ['none', 'one', 'two', 'group']) assert.ok(l.some(a => a.people === p), t.name + ' 沒有這種人數的圖：' + p); assert.ok(l.some(a => a.animals.length), t.name + ' 沒有動物'); }
});
test('已經在用的素材庫：補上新的標籤，改過的只補空的欄位；不會重複補', async () => {
  const store = E.storeBrowser(ls()), k = mk(store), strip = async id => { const { tags, tone, shot, people, also, ...r } = await store.get('scene_assets', id); await store.batch([{ put: 'scene_assets', row: r }]); }; await k.lib.core.init(); for (const id of ['SC002', 'BG016', 'BG017']) await strip(id); await store.batch((await store.find('scene_asset_tags', { tag_id: 'mood:nostalgic' })).map(t => ({ del: 'scene_asset_tags', id: t.id })).concat({ del: 'scene_tags', id: 'mood:nostalgic' }, { put: 'scene_tags', row: { id: 'mood:nostalgic', kind: 'mood', key: 'nostalgic', name: '懷念', pos: 3, created_at: 'x' } }));
  const old = await store.get('scene_assets', 'BG017'); await store.batch([{ put: 'scene_assets', row: { ...old, name: '我改的', updated_at: '2027-02-01T00:00:00.000Z' } }, { del: 'scene_asset_tags', id: 'BG017|mood:hopeful' }]);
  const n = mk(store), g = async id => n.a.asset(id); for (const id of ['SC002', 'BG016', 'BG017']) { const a = await g(id), b = byId(id); assert.deepEqual([a.tags, a.tone, a.shot, a.people, a.also], [b.tags, b.tone, b.shot, b.people, b.also], id); } assert.ok((await g('BG016')).mood.includes('nostalgic')); assert.deepEqual([(await g('BG017')).name, (await g('BG017')).mood.includes('hopeful')], ['我改的', false]); assert.equal((await n.u.vocab()).tags.mood.find(t => t.key === 'nostalgic').name, '懷念');
});
test('瀏覽器端：內建圖只存改過的部分，讀回來一筆不差；省下的空間留給草稿和故事', async () => {
  const s = ls(), k = mk(E.storeBrowser(s)); await k.lib.core.init(); await k.a.patchAsset('BG002', { name: '我的駕駛艙', mood: ['calm'] }); await k.a.removeAsset('BG003'); const raw = s.m.get('meeror.studio.v1'); assert.ok(raw.length < ALL.length * 420, '存了 ' + raw.length); const before = await k.store.find('scene_assets', {}), tags = await k.store.find('scene_asset_tags', {}), key = l => l.map(x => JSON.stringify(Object.entries(x).sort())).sort();
  const again = E.storeBrowser(s); assert.deepEqual(key(await again.find('scene_assets', {})), key(before)); assert.deepEqual(key(await again.find('scene_asset_tags', {})), key(tags)); const n = mk(again); assert.deepEqual([(await n.a.asset('BG002')).name, (await n.a.asset('BG002')).mood], ['我的駕駛艙', ['calm']]); await assert.rejects(n.a.asset('BG003'), /找不到/);
  const other = E.storeBrowser(s); await other.batch([{ put: 'scripts', row: { id: 'x1', title: '另一個分頁' } }]); assert.equal((await again.get('scripts', 'x1')).title, '另一個分頁', '別的分頁改過就重讀');
});
test('給 AI 的說明只有分類和標籤，不會把整份素材清單交給它', async () => {
  const { u } = mk(E.storeBrowser(ls())), g = SC.guide(await u.vocab(), null); assert.ok(g.length < 4500, String(g.length)); assert.doesNotMatch(g, /BG\d{3}|SC\d{3}/); for (const t of LB.LISTS.role.concat(LB.LISTS.animal)) assert.ok(g.includes(t.key + t.name), t.key);
  for (const f of ['index.html', 'admin/index.html']) { const h = fs.readFileSync(path.join(root, f), 'utf8'), at = n => h.indexOf(`js/engine/${n}.js`); assert.ok(at('themes') > 0 && at('themes') < at('labels') && at('labels') < at('scenes'), f); } assert.match(fs.readFileSync(path.join(root, 'server/index.js'), 'utf8'), /labels\|scenes/);
  const ctx = vm.createContext({}); ctx.window = ctx.self = ctx; for (const f of ['themes', 'backdrops', 'labels', 'scenes']) vm.runInContext(fs.readFileSync(path.join(root, 'js/engine', f + '.js'), 'utf8'), ctx); assert.equal(ctx.MeerorEngine.scenes.SEED_ASSETS.length, ALL.length);
});
