/* 推薦卡片的分組、反悔、刷新與共同興趣條件。跑的是瀏覽器用的模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
function boot() {
  const ls = {}, win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  return win.Api;
}
const ids = d => d.cards.map(c => c.id);
test('一組 10 張：滑過的不重複、反悔照順序退回、沒看的之後再出現', async () => {
  const { match } = boot(); let d = await match.deck(); const first = ids(d); assert.equal(first.length, 10); assert.ok(d.more > 0);
  await match.act(first[1], 'pass', 'deck'); await match.act(first[2], 'like', 'deck'); d = await match.deck(); assert.equal(d.cards.length, 8); assert.equal(d.done.length, 2);
  assert.equal((await match.undo()).id, first[2]); assert.equal((await match.undo()).id, first[1]); await assert.rejects(match.undo()); assert.equal((await match.deck()).cards.length, 10);
  await match.act(first[3], 'pass', 'deck'); d = await match.nextDeck(); assert.equal(d.changed, true); assert.equal(d.left, 9); assert.ok(!ids(d).some(x => first.includes(x)));
  const seen = new Set(); for (let i = 0; i < 9 && d.cards.length; i++) { for (const c of ids(d)) { assert.ok(!seen.has(c)); seen.add(c); await match.act(c, 'pass', 'deck'); } d = await match.nextDeck(); }
  assert.ok(!seen.has(first[3])); first.filter((x, i) => i !== 3).forEach(x => assert.ok(seen.has(x), x)); assert.equal(d.changed, false); assert.equal(d.more, 0);
});
test('配對成功不能反悔', async () => {
  const { match } = boot(); await match.deck(); assert.equal((await match.act('u1', 'like', 'deck')).status, 'matched'); await assert.rejects(match.undo(), /不能反悔/);
});
test('共同興趣：至少一項相同算符合；自己沒公開是未知，不當成不符合', async () => {
  const { match, ideal, persona } = boot(), I = await ideal.get(); I.conditions.forEach(c => { c.preference_level = c.condition_id === 'common' ? 'must_have' : 'no_preference'; }); await ideal.save(I);
  let d = await match.deck(); assert.ok(d.cards.length); d.cards.forEach(c => { const x = c.conditions.theyFitMe.must[0]; assert.equal(x.status, 'yes'); assert.ok(x.shared.length); x.shared.forEach(t => assert.ok(c.profile.interests.includes(t))); });
  const p = await persona.get(); p.fields.find(f => f.id === 'interests').priv = 'twin'; await persona.save(p);
  const l = (await match.list()).results; assert.ok(l.length > 10); l.forEach(c => { const x = c.conditions.theyFitMe.must[0]; assert.equal(x.status, 'unknown'); assert.equal(x.shared.length, 0); assert.equal(c.common.length, 0); });
});
