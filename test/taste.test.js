/* 故事喜好：調查的答案與滑過的劇本怎麼影響推薦。規則在 js/engine/taste.js */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const T = require('../js/engine/taste.js'), TH = require('../js/engine/themes.js'), { createServer } = require('../server/index.js'), fake = require('./fake-model.js'), root = path.join(__dirname, '..'), plain = x => JSON.parse(JSON.stringify(x));
const S = (id, theme, tags = [], o = {}) => ({ id, title: id, theme, tags, mode: '雙人', popular: { plays: 1, favs: 1 }, match: 75, ...o });
const score = (s, d, o = {}) => T.apply(s, o.base || 75, T.lean(d, { find: id => (o.list || []).find(x => x.id === id), heard: o.heard }));

test('滑幾張：什麼都沒選 5 張，每多選一個多一張，最多 15 張', () => {
  assert.deepEqual([0, 1, 4, 9, 10, 11, 40].map(T.deckSize), [5, 6, 9, 14, 15, 15, 15]); assert.deepEqual([T.DECK.min, T.DECK.max], [5, 15]);
});

test('整理答案：不認得的舊答案留著，喜歡和不想看到重複時以不想看到為準，同一部只留最後一次', () => {
  const d = T.clean({ picks: ['懸疑', '電玩', '深刻感人', '時間旅行', '懸疑', 7], avoid: ['驚悚', '亂填的'], cards: [{ id: 'a', v: 1 }, { id: 'b', v: -1 }, { id: 'a', v: -1 }, { id: '<b>', v: 1 }, { id: 'c', v: 5 }] });
  assert.deepEqual(d, { picks: ['懸疑', '電玩', '深刻感人', '時間旅行'], avoid: ['驚悚'], cards: [{ id: 'b', v: -1, at: '' }, { id: 'a', v: -1, at: '' }] });
  assert.deepEqual(T.clean({ picks: ['驚悚'], avoid: ['驚悚'] }).picks, []); assert.equal(T.clean({}).skipped, true); assert.ok(T.isEmpty(null) && T.isEmpty({ picks: [] }) && !T.isEmpty({ avoid: ['驚悚'] }));
  assert.deepEqual(T.swipe(T.swipe(d, 'n', 1, '2027-01-03T00:00:00Z'), 'n', 0).cards, d.cards, '復原後和滑之前一樣');
  assert.deepEqual([['單人沉浸'], ['雙人共遊'], ['單人沉浸', '雙人共遊'], []].map(picks => T.modeOf({ picks })), ['單人', '雙人', 'any', '']);
});

test('沒有答案時，契合度和原本一樣', () => { for (const b of [30, 74, 94.4, 99]) assert.equal(score(S('a', '懸疑', ['推理']), null, { base: b }).fit, b); });

test('選了喜好：符合主題的比只符合標籤的高，都不符合的比原本低；人數也算', () => {
  const d = { picks: ['懸疑', '推理', '雙人共遊'] }, both = score(S('a', '懸疑', ['推理']), d), theme = score(S('b', '懸疑'), d), tag = score(S('c', '科幻', ['推理']), d), none = score(S('d', '科幻', ['宇宙']), d), solo = score(S('e', '懸疑', ['推理'], { mode: '單人' }), d);
  assert.ok(both.fit > theme.fit && theme.fit > tag.fit && tag.fit > 75 && none.fit < 75 && solo.fit < both.fit); assert.deepEqual(both.hits, ['懸疑', '推理']); assert.match(both.reasons[0], /懸疑、推理/); assert.ok(both.match <= 99);
  assert.ok(score(S('x', '古風'), { picks: ['古風'] }, { base: 70 }).fit > score(S('y', '科幻'), { picks: ['古風'] }, { base: 94 }).fit, '原本分數低，合口味也排得到前面');
});

test('滑喜歡：那一部排最前面，相關的主題和標籤加重；滑不喜歡相反', () => {
  const list = [S('a', '懸疑', ['推理']), S('b', '懸疑', ['推理']), S('c', '懸疑'), S('d', '浪漫')], up = { cards: [{ id: 'a', v: 1 }] }, down = { cards: [{ id: 'a', v: -1 }] }, f = (i, d, base) => score(list[i], d, { list, base }).fit;
  assert.ok(f(0, up, 60) > f(3, up, 99), '滑喜歡的優先於其他'); assert.ok(f(1, up) > f(2, up) && f(2, up) > 75); assert.equal(f(3, up), 75, '不相關的不變'); assert.ok(f(0, down) < f(1, down) && f(1, down) < f(2, down) && f(2, down) < 75);
  assert.ok(f(1, { cards: [{ id: 'a', v: -1 }] }) > 60, '一張不喜歡不會把整個主題藏起來');
});

test('明確選的比滑卡大：選了喜歡的主題不會因為滑不喜歡變扣分；不想看到的不會因為滑喜歡推薦', () => {
  const list = [1, 2, 3, 4, 5].map(i => S('n' + i, '懸疑', ['推理'])), cards = list.slice(0, 4).map(s => ({ id: s.id, v: -1 })), d = { picks: ['懸疑'], cards }, x = list[4];
  assert.ok(score(x, d, { list }).fit > 75); assert.ok(score(x, { cards }, { list }).fit < 75);
  const no = score(list[0], { avoid: ['推理'], cards: [{ id: 'n1', v: 1 }] }, { list }); assert.ok(no.avoid && no.fit < 40 && !T.fair(no)); assert.ok(T.W.theme > T.W.nearTheme * T.W.deep && T.W.tag > T.W.nearTag * T.W.deep && T.W.near < T.W.theme);
});

test('玩過的劇本不再看滑卡，不會算兩次', () => { const list = [S('a', '懸疑')], d = { cards: [{ id: 'a', v: 1 }] }; assert.equal(score(list[0], d, { list, heard: id => id === 'a' }).fit, 75); });

test('滑哪幾部：依選的挑熱門的，主題輪流；不夠用相近的補，再用整體熱門的；不重複', () => {
  const pop = n => ({ popular: { plays: n, favs: 0 } }), list = [S('s1', '懸疑', ['推理'], pop(9)), S('s2', '懸疑', [], pop(8)), S('s3', '懸疑', [], pop(7)), S('r1', '浪漫', [], pop(2)), S('k1', '其它', ['靈異'], pop(1)), S('x1', '科幻', [], pop(50)), S('x2', '冒險', [], pop(40)), S('mine', '懸疑', [], { mine: true, ...pop(99) }), S('seen', '懸疑', [], pop(98)), S('no', '懸疑', ['怪物'], pop(97))];
  const d = { picks: ['懸疑', '浪漫'], avoid: ['怪物'] }, ids = T.deck(list.concat(list[0]), d, { skip: id => id === 'seen' }).map(s => s.id); assert.deepEqual(ids, ['s1', 'r1', 's2', 's3', 'k1', 'x1', 'x2']);
  assert.deepEqual(T.deck(list, {}).map(s => s.id), ['seen', 'x1', 'x2', 'r1', 'k1'], '沒選就用整體熱門的，各主題輪流'); assert.equal(new Set(ids).size, ids.length);
  const many = Array.from({ length: 30 }, (_, i) => S('m' + i, TH.LIKE_THEMES[i % 9], [], pop(i))); assert.equal(T.deck(many, {}).length, 5); assert.equal(T.deck(many, { picks: TH.LIKE_THEMES.slice(0, 4) }).length, 9); assert.equal(T.deck(many, { picks: TH.LIKES.slice(0, 20) }).length, 15);
  assert.equal(T.deck(list, { ...d, cards: [{ id: 's1', v: 1 }] }, { skip: id => id === 'seen' }).at(-1).id, 's1', '重做時，滑過的排在最後'); assert.deepEqual(T.deck([], d), []);
});

test('標籤的排列：相近的在前，已經選的一定看得到；名稱都在清單裡', () => {
  Object.entries(T.NEAR).forEach(([k, l]) => { assert.ok(TH.themeOf(k), k); l.forEach(x => assert.ok(TH.LIKES.includes(x), x)); }); const l = T.firstTags(['科幻'], ['宮鬥']); assert.equal(l[0], '宇宙'); assert.ok(l.includes('宮鬥') && l.length >= 12 && l.every(x => !TH.LIKE_THEMES.includes(x)));
  const no = T.noList(['驚悚'], ['鄉村']); assert.ok(!no.includes('驚悚') && no.includes('鄉村') && no.includes('災難')); assert.ok(!no.includes('政治') && !no.includes('宗教'));
});

/* ---------- 操作版（瀏覽器用的模擬後端） ---------- */
function boot(store = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; class U extends URL { static createObjectURL() { return 'blob:1'; } static revokeObjectURL() {} }
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  Object.assign(win, { localStorage: ls, console: { ...console, warn() {} }, setTimeout, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, navigator: {}, document: { addEventListener() {}, createElement: () => ({}) }, structuredClone, AbortController, AbortSignal, TextEncoder, TextDecoder, Blob, URL: U, crypto, Uint8Array });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] })); return Object.assign(win.Api, { store });
}
const top = async A => (await A.scripts.list()).sort(T.byFit);
test('操作版：選的喜好真的改變推薦，不想看到的不推薦但劇本庫還在；清掉就回到原本', async () => {
  const A = boot(), before = plain(await top(A)); await A.interests.save({ picks: ['浪漫', '青春'] }); const l = await top(A); assert.equal(l[0].title, '時光信件'); assert.notDeepEqual(l.map(s => s.id), before.map(s => s.id)); assert.match(l[0].match_reasons[0], /浪漫/);
  await A.interests.save({ picks: ['浪漫'], avoid: ['懸疑'] }); const m = await top(A); assert.ok(m.filter(s => s.theme === '懸疑').every(s => s.avoid && !T.fair(s))); assert.equal(m.length, before.length); assert.ok(!T.fair(m.at(-1)));
  await A.interests.save({ picks: [] }); assert.deepEqual(plain(await top(A)).map(s => [s.id, s.match]), before.map(s => [s.id, s.match]));
});
test('操作版：滑過的劇本影響推薦、不等於收藏；關掉個人化推薦就停用，選的喜好還在', async () => {
  const A = boot(), at = new Date().toISOString(); await A.interests.save({ cards: [{ id: 's6', v: 1, at }, { id: 's1', v: -1, at }] }); let l = await top(A); assert.equal(l[0].id, 's6'); assert.equal(l[0].fav, false); assert.ok(l.find(s => s.id === 's1').fit < 75 && !T.fair(l.find(s => s.id === 's1')));
  assert.equal(JSON.stringify((await A.profile.get()).genres || []).includes('宇宙'), false); await A.twin.save({ ...await A.twin.get(), scriptPersonal: false }); await A.interests.save({ ...await A.interests.get(), picks: ['浪漫'] }); l = await top(A); assert.equal(l.find(s => s.id === 's6').card, 0); assert.equal(l[0].theme, '浪漫'); assert.equal((await A.interests.get()).cards.length, 2, '紀錄留著，打開後再用');
});
test('操作版：以前存的答案（含現在不再問的）都留著，Twin 開場只提主題或標籤', async () => {
  const A = boot(); await A.auth.signup({ name: '阿曾', email: 'a@b.c' }); await A.interests.save({ picks: ['單人沉浸', '電玩', '懸疑'] }); const k = Object.keys(A.store).find(x => A.store[x].includes('"works"')), db = JSON.parse(A.store[k]); db.interests = { picks: ['電玩', '深刻感人', '和朋友', '時間旅行', '懸疑'], v: 2 };
  const B = boot({ ...A.store, [k]: JSON.stringify(db) }); assert.deepEqual(plain(await B.interests.get()), { picks: ['電玩', '深刻感人', '和朋友', '時間旅行', '懸疑'], avoid: [], cards: [] }); const id = await B.chat.twinWelcome(), m = JSON.stringify(await B.chat.messages(id)); assert.match(m, /你選了「懸疑」/);
});
test('操作版：劇本匹配不推薦有不想看到的內容的劇本，自己收藏的除外', async () => {
  const A = boot(); await A.interests.save({ picks: ['科幻', '懸疑'], avoid: ['推理'] }); const { list } = await A.playmatch.candidates({ scope: 'any' }), ids = new Set(list.flatMap(p => p.shared.map(s => s.id))); assert.ok(!ids.has('s8')); assert.ok(ids.size);
});

test('伺服器：存取自己的答案，別人讀不到，亂填的不收；格式和操作版一樣', async t => {
  const server = createServer({ env: {}, file: ':memory:', model: fake() }); await new Promise(ok => server.listen(0, '127.0.0.1', ok)); t.after(() => server.close()); const base = `http://127.0.0.1:${server.address().port}/v1`, join = async () => (await fetch(base + '/session', { method: 'POST' })).json(), { token: a, user_id } = await join(), { token: b } = await join();
  const req = async (tok, m, d) => (await fetch(base + '/interests', { method: m, headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: d && JSON.stringify(d) })).json(), at = '2027-01-03T00:00:00.000Z', d = { picks: ['懸疑', '電玩'], avoid: ['驚悚'], cards: [{ id: 's1', v: 1, at }] };
  assert.equal(await req(a, 'GET'), null); await req(a, 'PUT', { ...d, avoid: ['驚悚', 'x'], extra: 1 }); assert.deepEqual(await req(a, 'GET'), d); assert.equal(await req(b, 'GET'), null); await req(a, 'PUT', {}); assert.equal((await req(a, 'GET')).skipped, true); await server.taste.system.wipeUser(user_id); assert.equal(await req(a, 'GET'), null);
});

test('進度只在調查的滑卡顯示，配對頁沒有', () => {
  const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8'), deck = app.slice(app.indexOf('function deckHud()'), app.indexOf('function matchTop()')); assert.ok(deck.length > 500 && !/progressbar|svprog|第 \$\{|共 \$\{/.test(deck)); assert.match(fs.readFileSync(path.join(root, 'js/survey.js'), 'utf8'), /第 \$\{i\} 張，共 \$\{n\} 張/);
});
