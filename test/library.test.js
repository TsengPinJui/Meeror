/* 劇本庫的「優先顯示」與個人卡片上推薦的劇本。前半是共用規則，後半跑瀏覽器用的模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../js/engine/library.js'), R = require('../js/engine/social.js'), root = path.join(__dirname, '..'), ids = l => Array.from(l, x => x.id);
function boot(ls = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, navigator: {}, document: { addEventListener() {}, createElement: () => ({}) }, structuredClone, crypto, AbortController, AbortSignal, TextEncoder, TextDecoder });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  return Object.assign(win.Api, { ls });
}
const s = (id, plays, favs, published_at, average, count) => ({ id, popular: { plays, favs }, published_at, rating: { average, count } });
const list = [s('a', 10, 5, '2026-11-01', 4.2, 8), s('b', 30, 0, '2026-10-01', 4.8, 2), s('c', 10, 5, '2026-12-01', null, 0), s('d', 0, 60, null, 4.8, 9)];

test('熱門：近期開始玩的人數 ×3 加收藏 ×2，同分維持原本順序', () => { assert.deepEqual(ids(L.order(list, 'hot')), ['d', 'b', 'a', 'c']); });
test('最新：依第一次公開的時間，沒有時間的排最後', () => { assert.deepEqual(ids(L.order(list, 'new')), ['c', 'a', 'b', 'd']); });
test('評分：平均高的在前，同分看評價數，還沒有評價的排最後', () => { assert.deepEqual(ids(L.order(list, 'rate')), ['d', 'b', 'a', 'c']); });
test('排序不改動原本的清單，也不會少掉劇本；沒選或不認得就照原本順序', () => {
  const was = JSON.stringify(list); ['hot', 'new', 'rate', '', 'xx'].forEach(k => { const o = L.order(list, k); assert.notEqual(o, list); assert.equal(o.length, list.length); if (!L.isSort(k)) assert.deepEqual(ids(o), ids(list)); }); assert.equal(JSON.stringify(list), was);
  assert.deepEqual(L.SORTS.map(x => x[1]), ['熱門', '最新', '評分']);
});
test('推薦的劇本最多 5 部：滿了加不進去，拿掉一部才能換', () => {
  let l = []; ['s1', 's2', 's3', 's4', 's5'].forEach(id => { const r = L.toggleRec(l, id); assert.equal(r.full, false); l = r.list; }); assert.equal(l.length, 5);
  let r = L.toggleRec(l, 's6'); assert.equal(r.full, true); assert.deepEqual(r.list, l); r = L.toggleRec(l, 's2'); assert.deepEqual(r.list, ['s1', 's3', 's4', 's5']); assert.deepEqual(L.toggleRec(r.list, 's6').list, ['s1', 's3', 's4', 's5', 's6']);
  assert.deepEqual(L.cleanRecs(['s1', 's1', '<b>', 3, null, 's2', 's3', 's4', 's5', 's6']), ['s1', 's2', 's3', 's4', 's5']); assert.deepEqual(L.cleanRecs('s1'), []);
});
test('後端存檔與公開資料都守住 5 部的上限，沒填就是空的', () => {
  const p = R.cleanProfile({ nickname: '阿曾', recs: ['s1', 's2', 's3', 's4', 's5', 's6', 's1'] }, true); assert.deepEqual(p.recs, ['s1', 's2', 's3', 's4', 's5']); assert.deepEqual(R.publicProfile('a', p).recs, p.recs); assert.deepEqual(R.cleanProfile({ nickname: '阿曾' }, true).recs, []); assert.deepEqual(R.blankProfile('阿曾').recs, []);
});

/* ---------- 類型：劇本、劇集、故事 ---------- */
const w = (id, theme, tags, mode, more) => ({ ...s(id, 0, 0, null, null, 0), theme, tags, mode, ...more }), books = [w('a', '懸疑', ['推理'], '雙人', { fav: true, popular: { plays: 1, favs: 0 } }), w('b', '科幻', ['宇宙', '推理'], '單人', { popular: { plays: 9, favs: 0 } }), w('c', '浪漫', ['青春'], '雙人', { popular: { plays: 5, favs: 0 } })];
const at = id => books.find(x => x.id === id) || {}, none = { fav: false, mode: '', played: '', theme: '', tags: [] }, sets = [{ id: 'x', scripts: ['a', 'b'] }, { id: 'y', scripts: ['c'] }, { id: 'z', scripts: ['不見了'] }], pickS = (f, done, key) => ids(L.series(sets, at, { ...none, ...f }, new Set(done), key));
test('類型的選項與順序：全部、劇本、劇集、故事', () => { assert.deepEqual(L.KINDS, [['', '全部'], ['script', '劇本'], ['series', '劇集'], ['story', '故事']]); });
test('劇集：沒有條件就全部列出；有條件時，要有同一部劇本符合全部條件', () => {
  assert.deepEqual(pickS({}), ['x', 'y', 'z']); assert.deepEqual(pickS({ theme: '懸疑' }), ['x']); assert.deepEqual(pickS({ mode: '雙人' }), ['x', 'y']); assert.deepEqual(pickS({ tags: ['推理', '宇宙'] }), ['x']); assert.deepEqual(pickS({ fav: true }), ['x']);
  assert.deepEqual(pickS({ theme: '懸疑', mode: '單人' }), [], '懸疑的是雙人、單人的是科幻，兩部湊起來不算'); assert.deepEqual(pickS({ played: 'yes' }, ['c']), ['y']); assert.deepEqual(pickS({ played: 'no' }, ['a', 'c']), ['x']); assert.deepEqual(pickS({ played: 'no' }, ['a', 'b', 'c']), []);
});
test('劇集的優先顯示：用符合條件的劇本裡最前面的那一部來比，讀不到劇本的排最後，原本的清單不動', () => {
  const was = JSON.stringify(sets); assert.deepEqual(pickS({}, [], 'hot'), ['x', 'y', 'z']); assert.deepEqual(pickS({ mode: '雙人' }, [], 'hot'), ['y', 'x'], '只看雙人時，x 剩下熱門度較低的那一部'); assert.deepEqual(ids(L.series([sets[2], sets[1]], at, none, new Set(), 'hot')), ['y', 'z']); assert.equal(JSON.stringify(sets), was);
});
test('故事：主題和標籤看來自哪一部劇本，人數看那一次幾個人玩；沒玩過時一個都沒有', () => {
  const l = [{ id: '1', script_id: 'a', mode: 'duo' }, { id: '2', script_id: 'a', mode: 'solo' }, { id: '3', script_id: 'b', mode: 'solo' }, { id: '4', script_id: '不見了', mode: 'solo' }], g = f => ids(L.stories(l, at, { ...none, ...f }));
  assert.deepEqual(g({}), ['1', '2', '3', '4']); assert.deepEqual(g({ mode: '單人' }), ['2', '3', '4'], '劇本刪掉了，自己的故事還找得到'); assert.deepEqual(g({ theme: '懸疑' }), ['1', '2']); assert.deepEqual(g({ tags: ['推理'], mode: '單人' }), ['2', '3']); assert.deepEqual(g({ fav: true }), ['1', '2']); assert.deepEqual(g({ played: 'yes' }), ['1', '2', '3', '4']); assert.deepEqual(g({ played: 'no' }), []);
});
test('示範資料：劇集和自己的故事都套得上條件，別人的故事不會出現在劇本庫', async () => {
  const api = boot(), l = await api.scripts.list(), find = id => l.find(x => x.id === id) || {}, sers = await api.series.list(), mine = await api.stories.unsaved(); assert.ok(sers.length && mine.length);
  assert.equal(L.series(sers, find, { ...none, theme: '科幻' }, new Set()).length, 1); assert.equal(L.series(sers, find, { ...none, theme: '古風' }, new Set()).length, 0); mine.forEach(x => assert.ok(['duo', 'solo'].includes(x.mode), x.mode));
  const r = await api.stories.save({ kind: mine[0].kind, id: mine[0].id }); assert.ok(['duo', 'solo'].includes(r.mode)); const view = fs.readFileSync(path.join(root, 'js/stories.js'), 'utf8').match(/劇本庫裡的故事[\s\S]*?\/\* -+ 閱讀/)[0]; assert.ok(!/X\.open|srShared/.test(view)); assert.match(view, /只有你看得到/);
});
test('每一個會清掉篩選的地方都連類型一起清，免得換帳號或回到劇本庫時還停在只看故事', () => {
  const src = ['app', 'tour', 'account'].map(f => fs.readFileSync(path.join(root, `js/${f}.js`), 'utf8')).join('\n'), a = src.match(/V\.fsort = '';|fsort: '',/g).length, b = src.match(/V\.fsort = ''; V\.fkind = '';|fsort: '', fkind: '',/g).length; assert.equal(a, b); assert.ok(a >= 7);
});

test('劇本庫每部都有公開時間、人數與評價，三種排序真的不一樣', async () => {
  const api = boot(), l = await api.scripts.list(); assert.ok(l.length >= 10); l.forEach(x => { assert.ok(Date.parse(x.published_at), x.id); assert.ok(x.popular.plays >= 0 && x.popular.favs >= 0); });
  const o = ['hot', 'new', 'rate'].map(k => ids(L.order(l, k)).join()); assert.equal(new Set(o).size, 3); assert.equal(ids(L.order(l, 'new'))[0], 's8');
  const rate = L.order(l, 'rate').filter(x => x.rating.count); rate.forEach((x, i) => i && assert.ok(rate[i - 1].rating.average >= x.rating.average));
});
test('自己的收藏與開始玩各算一位，取消收藏就扣回來', async () => {
  const api = boot(), pop = async id => (await api.scripts.get(id)).popular, was = await pop('s7'); await api.scripts.fav('s7', true); assert.equal((await pop('s7')).favs, was.favs + 1); await api.scripts.markPlayed('s7'); await api.scripts.markPlayed('s7'); assert.equal((await pop('s7')).plays, was.plays + 1);
  await api.scripts.fav('s7', false); assert.equal((await pop('s7')).favs, was.favs);
});
test('公開時間只記第一次：下架再公開不會變成最新', async () => {
  const api = boot(), d = await api.scripts.adopt({ id: 'mine1', title: '我的新劇本', theme: '科幻', tags: ['宇宙'], mode: '單人', desc: '測試', license_policy: 'derive_public', share: true }); assert.equal(d.published_at, null);
  const a = await api.scripts.publish('mine1'); assert.ok(Date.parse(a.published_at)); await api.scripts.delist('mine1'); await new Promise(r => setTimeout(r, 15)); assert.equal((await api.scripts.publish('mine1')).published_at, a.published_at);
  assert.equal(ids(L.order(await api.scripts.list(), 'new'))[0], 'mine1');
});
test('舊的存檔沒有這兩欄時，從示範資料補上', async () => {
  const api = boot(), ls = api.ls; await api.scripts.fav('s1', true); const db = JSON.parse(ls['meeror.mockdb.v1']); db.works.forEach(w => { delete w.published_at; delete w.popular; }); ls['meeror.mockdb.v1'] = JSON.stringify(db);
  const w = (await boot(ls).scripts.list()).find(x => x.id === 'w1'); assert.equal(w.published_at, '2026-11-30'); assert.equal(w.popular.plays, 58);
});
test('推薦的劇本跟著卡片的草稿走：公開前別人看不到，超過 5 部只存前 5 部', async () => {
  const api = boot(), p = await api.profile.get(), d = { ...p, recs: ['s1', 's2', 's3', 's4', 's5', 's6'], photos: [1, 2, 3].map(n => ({ kind: 'photo', photo: 'data:image/jpeg;base64,AAA' + n })) };
  await api.profile.saveDraft(d); assert.deepEqual(Array.from((await api.profile.preview()).recs || []), []); assert.equal((await api.profile.get()).pending.recs.length, 5);
  await api.profile.publish(); assert.deepEqual(Array.from((await api.profile.preview()).recs), ['s1', 's2', 's3', 's4', 's5']);
});
test('示範人物推薦的劇本都在公開劇本庫裡，也有人沒有推薦', async () => {
  const api = boot(), open = ids(await api.scripts.list()), l = (await api.match.list()).results; let none = 0, many = 0; l.forEach(c => { c.profile.recs.forEach(id => assert.ok(open.includes(id), id)); assert.ok(c.profile.recs.length <= 5); if (!c.profile.recs.length) none++; if (c.profile.recs.length > 2) many++; }); assert.ok(none && many);
});

test('劇本庫標題列放書的圖示，其他地方還是原本的門，圖檔都在', () => {
  const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8'), keys = app.match(/const LOGO = Object\.fromEntries\(\[([^\]]+)\]/)[1].match(/\w+/g);
  assert.match(app, /<img class="tlogo" src="\$\{LOGO\.icon_book\}" alt=""><h1>劇本庫<\/h1>/); assert.equal(app.split('LOGO.icon_book').length, 2); assert.equal(app.split('LOGO.icon_dark').length, 3);
  keys.forEach(k => assert.ok(fs.existsSync(path.join(root, `assets/logo/${k}.webp`)), k));
});
