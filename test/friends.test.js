/* 玩完後加朋友：資格、雙方同意、被略過不告知、封鎖後不能加也看不到卡片。跑的是瀏覽器用的模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
function boot(sessions, friends) {
  const ls = {}, win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  const timer = (f, ms) => { const t = setTimeout(f, ms); if (t.unref && ms > 1000) t.unref(); return t; };
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: timer, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), files = [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].map(m => m[1]);
  const load = () => files.forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));
  load(); return win.Api.auth.signup({ name: '小光', email: 'a@example.com' }).then(() => {
    const k = Object.keys(ls).find(k => { try { return JSON.parse(ls[k]).sessions; } catch (e) { return false; } }), db = JSON.parse(ls[k]);
    db.sessions = sessions.map(([id, who, more]) => ({ id, script_id: 's2', status: 'completed', mate: { id: who, name: '' }, ...more })); if (friends) db.friends = friends; ls[k] = JSON.stringify(db); load();
    return Object.assign(win.Api, { later: ms => vm.runInContext(`(() => { const n = Date.now; Date.now = () => n() + ${ms}; })()`, ctx) });
  });
}
test('接受後才成為朋友並開啟聊天室', async () => {
  const { friends, chat, later } = await boot([['a', 'p1']]), n = (await chat.list()).length;
  assert.equal((await friends.mate('a')).status, 'none'); assert.equal((await friends.add('a')).status, 'sent'); assert.equal((await friends.add('a')).status, 'sent'); assert.equal((await chat.list()).length, n);
  later(6000); assert.equal((await friends.mate('a')).status, 'friend'); assert.equal((await chat.list()).length, n + 1); const c = (await chat.list()).filter(c => c.userId === 'p1'); assert.equal(c.length, 1); const t = (await chat.messages(c[0].id)).map(m => m.t || m.text || '').join(); assert.match(t, /一起玩完一個故事/); assert.doesNotMatch(t, /配對/);
});
test('對方沒有接受時，看到的仍是已邀請；沒開放的卡片看不到', async () => {
  const { friends, later } = await boot([['a', 'p5']]); await friends.add('a'); later(9e8); const m = await friends.mate('a'); assert.deepEqual([m.status, m.card], ['sent', false]); await assert.rejects(friends.card('p5', 'a'));
});
test('沒玩完、作者試玩、沒一起玩過的人都不能加，也不能拿別場的紀錄看卡片', async () => {
  const { friends } = await boot([['a', 'p1', { status: 'playing' }], ['b', 'p1', { tryout: true }], ['c', 'p2'], ['d', 'p2', { script_id: 's1' }]]);
  for (const id of ['a', 'b', 'x']) { assert.equal(await friends.mate(id), null); await assert.rejects(friends.add(id)); await assert.rejects(friends.card('p1', id)); } await assert.rejects(friends.card('p1', 'c')); await assert.rejects(friends.card('p1'));
  const c = await friends.card('p2', 'c'); assert.equal(c.nickname, '小米'); assert.ok(!JSON.stringify(c).includes('persona'));
});
test('封鎖或檢舉後邀請取消，不能加也看不到卡片', async () => {
  const { friends, safety, home, later, chat } = await boot([['a', 'p1'], ['b', 'p2']], { list: [], sent: [], received: [{ userId: 'p2', at: '2026-12-31T00:00:00Z' }] });
  await friends.add('a'); await safety.block('p1'); later(9000); assert.equal((await friends.mate('a')).status, 'unavailable'); await assert.rejects(friends.add('a')); await assert.rejects(friends.card('p1', 'a')); assert.ok(!(await chat.list()).some(c => c.userId === 'p1'));
  await safety.unblock('p1'); assert.equal((await friends.mate('a')).status, 'none');
  assert.ok((await home.notifications()).some(n => n.friend)); await safety.report('p2', '其他'); assert.ok(!(await home.notifications()).some(n => n.friend)); await assert.rejects(friends.respond('p2', true));
});
test('對方先邀請：略過後可以再加，接受就成為朋友', async () => {
  const TWO = [['a', 'p4'], ['a2', 'p4'], ['b', 'p6']], rec = { list: [], sent: [], received: [{ userId: 'p4', at: '2026-12-31T00:00:00Z' }, { userId: 'p6', at: '2026-12-31T00:00:00Z' }] }, { friends, home } = await boot(TWO, rec);
  assert.equal((await friends.mate('a')).status, 'received'); assert.ok((await friends.card('p4')).nickname); assert.equal((await friends.respond('p4', false)).status, 'none'); assert.equal((await friends.add('b')).status, 'friend'); assert.ok(!(await home.notifications()).some(n => n.friend));
});
