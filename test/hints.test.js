/* 小提示：什麼時候出現、什麼時候不再出現，模擬後端和伺服器的紀錄是否一致 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const H = require('../js/engine/hints.js'), DAY = require('../js/engine/day.js'), openStore = require('../server/store.js'), Social = require('../server/social.js');
const root = path.join(__dirname, '..'), KEY = 'meeror.mockdb.v1', D0 = '2027-03-01', at = n => DAY.shift(D0, n);
const ctx = (o = {}) => H.ctxOf({ twin: { memory: true }, style: 0, onboarding: {}, busy: false, ...o });
/* 照畫面的用法過一段日子：每天先開首頁再開 Persona，出現就記一次。act 決定當天看到之後做什麼 */
function live(days, { state = H.fresh(D0), c = () => ctx(), act = () => '' } = {}) {
  const log = []; for (let n = 0; n < days; n++) for (const spot of ['home', 'persona']) { const id = H.pick(state, c(n), spot, at(n)); if (!id) continue; log.push([n, spot, id]); state = H.mark(state, id, 'shown', spot, at(n)); const e = act(n, id); if (e) state = H.mark(state, id, e, spot, at(n)); } return { log, state };
}

test('出現的節奏：第一天不出現、隔 3 天一次、每種最多 3 天，一天只有一種、只在一個位置', () => {
  const { log } = live(60); assert.deepEqual(log.map(x => x.join()), ['1,home,twin', '4,home,twin', '7,home,twin', '10,home,import', '13,home,import', '16,home,import']);
});
test('同一天回到同一個位置還看得到，換到別的位置不會再多一則', () => {
  const s = H.mark(H.fresh(D0), 'twin', 'shown', 'home', at(1)); assert.equal(H.pick(s, ctx(), 'home', at(1)), 'twin'); assert.equal(H.pick(s, ctx(), 'persona', at(1)), null); assert.equal(H.mark(s, 'twin', 'shown', 'home', at(1)).shown.length, 1);
});
test('關掉就不再出現，其他提示休息 14 天；點過的當天不再出現', () => {
  const a = live(60, { act: (n, id) => id === 'twin' ? 'closed' : '' }).log; assert.deepEqual(a.map(x => x[0] + x[2]), ['1twin', '15import', '18import', '21import']);
  const s = H.mark(H.mark(H.fresh(D0), 'twin', 'shown', 'home', at(1)), 'twin', 'opened', 'home', at(1)); assert.equal(H.pick(s, ctx(), 'home', at(1)), null); assert.equal(H.pick(s, ctx(), 'home', at(4)), 'twin');
  const both = ['twin', 'import'].reduce((x, id) => H.mark(x, id, 'closed', 'home', at(1)), H.fresh(D0)); assert.equal(H.pick(both, ctx(), 'home', at(300)), null);
});
test('已經做過就不再提示', () => {
  const s = H.mark(H.fresh(D0), 'twin', 'done', '', D0); assert.equal(H.pick(s, ctx(), 'home', at(1)), 'import'); const t = H.mark(s, 'import', 'done', '', D0); ['home', 'persona'].forEach(x => assert.equal(H.pick(t, ctx(), x, at(90)), null)); assert.equal(H.mark(s, 'twin', 'done', '', at(9)).done.twin, D0);
});
test('不該出現的時候：引導或其他卡片還在、Twin 暫停或撤銷、關閉記憶、相處風格已經填了', () => {
  const s = H.fresh(D0), none = (o, spot = 'home') => assert.equal(H.pick(s, ctx(o), spot, at(5)), null, JSON.stringify(o)); none({ busy: true }); none({ twin: { paused: true } }); none({ twin: { revoked: true } }); none({ twin: { memory: false } }); none({ twin: null });
  none({ style: H.RULES.style }, 'persona'); assert.equal(H.pick(s, ctx({ style: H.RULES.style - 1 }), 'persona', at(5)), 'import');
  ['chat', 'chatroom', 'room', 'aistory', 'summary', 'match', 'scripts', ''].forEach(x => assert.equal(H.pick(s, ctx(), x, at(5)), null, x)); assert.deepEqual(H.SPOTS, ['home', 'persona']);
});
test('收起首頁的「還有設定可以補完」之後：休息 3 天，首頁也不再請他補資料', () => {
  const s = H.mark(H.fresh(D0), '', 'quiet', '', at(5)), c = ctx({ onboarding: { hidden: true } }); [5, 6, 7].forEach(n => assert.equal(H.pick(s, c, 'home', at(n)), null)); assert.equal(H.pick(s, c, 'home', at(8)), 'twin');
  const t = H.mark(s, 'twin', 'done', '', at(8)); assert.equal(H.pick(t, c, 'home', at(9)), null); assert.equal(H.pick(t, c, 'persona', at(9)), 'import');
});
test('設定關閉後完全不出現；重新打開會從頭算，做過的仍然不提示', () => {
  let s = live(8, { act: () => 'closed' }).state; s = H.mark(s, 'import', 'done', '', at(8)); const off = H.turn(s, false, at(9)); assert.equal(H.pick(off, ctx(), 'home', at(90)), null); assert.equal(off.closed.twin, at(1));
  const on = H.turn(off, true, at(10)); assert.equal(H.pick(on, ctx(), 'home', at(10)), 'twin'); assert.deepEqual([on.shown, on.closed, Object.keys(on.done)], [[], {}, ['import']]); assert.deepEqual(H.turn(on, true, at(11)), on);
});
test('紀錄壞掉或收到不認得的內容時，不會出錯，也不會存進去', () => {
  [null, 3, 'x', { shown: 'a', closed: 5 }, { shown: [{ id: 'ad', spot: 'home', day: D0 }, { id: 'twin', spot: 'chat', day: D0 }], closed: { twin: '昨天', x: D0 } }].forEach(x => { const s = H.clean(x, D0); assert.deepEqual([s.on, s.shown, s.closed], [true, [], {}]); });
  const s = H.fresh(D0); [['ad', 'closed'], ['twin', 'buy'], ['twin', '__proto__']].forEach(([id, e]) => assert.deepEqual(H.mark(s, id, e, 'home', D0), s)); assert.deepEqual(H.mark(s, 'twin', 'shown', 'chat', D0).shown, []);
});

/* ---------- 模擬後端 ---------- */
function boot(ls = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: (f, ms) => { const t = setTimeout(f, ms); if (ms > 500) t.unref(); return t; }, clearTimeout, setInterval: (f, ms) => { const t = setInterval(f, ms); t.unref(); return t; }, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const c = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), c, { filename: m[1] }));
  return Object.assign(win.Api, { ls });
}
const plain = x => JSON.parse(JSON.stringify(x));
test('模擬後端：紀錄跟著帳號，重新打開還在；刪除所有資料後，關掉的提示不會回來', async () => {
  const a = boot(); await a.auth.signup({ name: '阿曾', email: 'a@example.com' }); let s = plain(await a.hints.get()); assert.equal(s.since, DAY.today()); assert.equal(H.pick(s, ctx(), 'home', DAY.today()), null);
  await a.hints.mark('twin', 'shown', 'home'); await a.hints.mark('twin', 'closed'); const b = boot(a.ls); s = plain(await b.hints.get()); assert.equal(s.closed.twin, DAY.today()); assert.equal(s.shown.length, 1);
  await b.persona.deleteAll(); assert.equal(plain(await b.hints.get()).closed.twin, DAY.today()); assert.equal(plain(await b.hints.set(false)).on, false); assert.equal(plain(await boot(b.ls).hints.get()).on, false);
});
test('模擬後端：沒有紀錄的舊帳號當天就可以出現；已經和 Twin 說過話的不提示', async () => {
  const a = boot(); await a.auth.signup({ name: '阿曾', email: 'a@example.com' }); const db = JSON.parse(a.ls[KEY]); delete db.hints; const ls = { [KEY]: JSON.stringify(db) }, b = boot(ls); assert.equal(H.pick(plain(await b.hints.get()), ctx(), 'home', DAY.today()), 'twin');
  const me = (await b.chat.list()).find(c => c.type === 'twin-self'); await b.chat.send(me.id, { t: '今天很開心' }); assert.ok(plain(await b.hints.get()).done.twin);
});

/* ---------- 伺服器 ---------- */
test('伺服器：每個帳號各自一份、從註冊那天算起、換裝置一樣；和 Twin 說過話就記成做過', async () => {
  let t = Date.parse('2027-03-02T04:00:00Z'); const store = openStore(':memory:'); ['a', 'b'].forEach(u => store.users.add(u, 'h' + u)); const made = DAY.dayOf(Date.parse(store.users.since('a')));
  const { api, system } = Social.create({ store, model: { ready: async () => ({ ready: false }) }, clock: () => t }); const s = await api.hints('a'); assert.equal(s.since, made);
  await api.markHint('a', { id: 'twin', event: 'shown', spot: 'home' }); await api.markHint('a', { id: 'twin', event: 'closed' }); await api.markHint('a', { id: 'x', event: 'closed' }); await api.markHint('a', {});
  const again = await api.hints('a'); assert.deepEqual([again.shown, again.closed], [[{ id: 'twin', spot: 'home', day: '2027-03-02' }], { twin: '2027-03-02' }]); assert.deepEqual((await api.hints('b')).closed, {});
  await Promise.all([api.markHint('b', { id: 'import', event: 'done' }), api.markHint('b', { id: 'twin', event: 'opened' })]); const b = await api.hints('b'); assert.ok(b.done.import && b.opened.twin);
  const me = await system.openRoom('b', 'b'); await system.twinPost('b', me, '嗨'); assert.ok(!(await api.hints('b')).done.twin); await api.send('b', me, { content: { text: '今天去看海' } }); assert.equal((await api.hints('b')).done.twin, '2027-03-02');
  assert.equal((await api.setHints('a', { on: false })).on, false); assert.equal((await api.hints('a')).on, false); assert.deepEqual((await api.setHints('a', { on: true })).closed, {});
});
test('伺服器的紀錄只有日期與種類，不含聊天和 Persona 的內容', async () => {
  const store = openStore(':memory:'); store.users.add('a', 'h'); const { api } = Social.create({ store, model: { ready: async () => ({ ready: false }) } }); await api.markHint('a', { id: 'twin', event: 'shown', spot: 'home', text: '秘密', state: { x: 1 } });
  assert.ok(!/秘密|"x"/.test(JSON.stringify(await store.get('user_hints', 'a'))));
});
