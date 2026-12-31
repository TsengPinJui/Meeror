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
  const { match } = boot(); let d = await match.deck(); const liked = (await match.likedMe()).map(x => x.user.id), first = ids(d), like = first.findIndex((x, i) => i > 3 && !liked.includes(x)); assert.equal(first.length, 10); assert.ok(d.more > 0);
  await match.act(first[1], 'pass', 'deck'); await match.act(first[like], 'like', 'deck'); d = await match.deck(); assert.equal(d.cards.length, 8); assert.equal(d.done.length, 2);
  assert.equal((await match.undo()).id, first[like]); assert.equal((await match.undo()).id, first[1]); await assert.rejects(match.undo()); assert.equal((await match.deck()).cards.length, 10);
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
test('卡片：照片 3 到 6 張；理想型只有公開的條件，拿不到也推不出未公開的', async () => {
  const api = boot(), l = (await api.match.list()).results; let part = 0; assert.ok(l.length > 10);
  l.forEach(c => {
    const { photos, ideal } = c.profile; assert.ok(photos.length >= 3 && photos.length <= 6); assert.equal(photos[0].hue, c.hue);
    const back = c.conditions.iFitThem, ids = back.must.concat(back.nice).map(x => x.id); assert.deepEqual(ids.slice().sort(), ideal.map(x => x.id).sort());
    back.must.concat(back.nice).forEach(x => assert.ok(!('shown' in x))); if (back.must.length < 3) part++; assert.ok(!('wants' in c) && !/hidden|private_count/.test(JSON.stringify(c)));
  }); assert.ok(part > 0, '示範資料要有只公開部分條件的人');
});
const setIdeal = async (api, o) => { const I = await api.ideal.get(); I.conditions.forEach(c => { c.preference_level = 'no_preference'; Object.assign(c, o[c.condition_id] || {}); }); await api.ideal.save(I); };
test('相容度兩個方向都算：我符合對方的程度改變，分數跟著變', async () => {
  const api = boot(); await setIdeal(api, {}); const of = async id => (await api.match.list()).results.find(c => c.id === id), a = await of('u1'), p = await api.persona.get();
  p.fields.find(f => f.id === 'interests').value = '烹飪'; await api.persona.save(p); const b = await of('u1');
  assert.ok(b.conditions.theyFitMe.must.length === 0 && b.conditions.theyFitMe.nice.length === 0); assert.notEqual(JSON.stringify(a.conditions.iFitThem), JSON.stringify(b.conditions.iFitThem)); assert.equal(a.reasons.some(x => /對方符合你/.test(x)), false);
  await setIdeal(api, { habits: { preference_level: 'nice_to_have', selected_value: ['不抽菸'] } }); assert.ok((await of('u1')).score < b.score, '不符合加分條件要扣分');
  await setIdeal(api, { habits: { preference_level: 'nice_to_have', selected_value: ['不抽菸'] }, interests: { preference_level: 'must_have', selected_value: ['旅行'] } }); const m = (await of('u1')).score;
  await setIdeal(api, { habits: { preference_level: 'nice_to_have', selected_value: ['不抽菸'] }, interests: { preference_level: 'nice_to_have', selected_value: ['旅行'] } }); assert.ok(m > (await of('u1')).score, '必要條件的影響大於加分條件');
});
test('對方沒公開的加分條件會計分，但不出現在任何回傳內容', async () => {
  const api = boot(); await setIdeal(api, {}); const of = async id => (await api.match.list()).results.find(c => c.id === id), raw = c => JSON.stringify(c);
  const p = await api.persona.get(), at = p.fields.find(f => f.id === 'attitude'); at.priv = 'public'; at.value = '積極上進'; await api.persona.save(p); const hi = await of('u2');
  at.value = '隨性自在'; await api.persona.save(p); const lo = await of('u2');
  assert.ok(hi && lo); assert.ok(hi.score > lo.score); assert.deepEqual({ ...hi, score: 0 }, { ...lo, score: 0 }); assert.ok(!/積極上進|closed|未公開/.test(raw(hi.reasons) + raw(hi.conditions) + raw(hi.profile.ideal)));
});
test('今日精選：三位相容度最高、當天固定、隔天不重複、人不夠才再出現', async () => {
  const { match, ideal } = boot(), who = d => Array.from(d.items, x => x.user.id), top = Array.from((await match.list()).results, c => c.id);
  const a = await match.daily('2027-01-01'); assert.deepEqual(who(a), top.slice(0, 3)); assert.deepEqual(who(await match.daily('2027-01-01')), who(a));
  await match.act(top[1], 'pass'); await match.act(top[2], 'like'); const b = await match.daily('2027-01-01'); assert.deepEqual(who(b), [top[0], top[2]]); assert.notEqual(b.items[1].status, 'none');
  assert.deepEqual(who(await match.daily('2027-01-02')), top.slice(3, 6)); const got = new Set(who(a)); let day = 2, back = 0;
  while (day < 30) { const l = who(await match.daily('2027-01-' + String(day++).padStart(2, '0'))); assert.equal(l.length, 3); l.forEach(x => { assert.ok(x !== top[1] && x !== top[2]); if (got.has(x)) back = back || got.size; got.add(x); }); }
  assert.ok(back >= top.length - 3, '全部輪過才重複');
  const I = await ideal.get(); I.conditions.find(c => c.condition_id === 'age').min_value = 27; await ideal.save(I); const c = await match.daily('2027-01-29'); assert.ok(c.items.length > 0 && c.items.every(x => +x.user.age >= 27));
  for (const x of (await match.list()).results) await match.act(x.id, 'pass'); const z = await match.daily('2027-01-30'); assert.equal(z.items.length, 0); assert.equal(z.none, true);
});
test('從今日精選點進去，會排在推薦頁最前面，一組仍最多 10 位', async () => {
  const { match } = boot(), out = (await match.list()).results.map(c => c.id)[14], before = await match.deck(), d = await match.focus(out); assert.equal(d.cards[0].id, out); assert.equal(d.cards.length, 10); assert.ok(!ids(before).includes(out));
  await match.act(out, 'pass', 'deck'); await assert.rejects(match.focus(out)); assert.equal((await match.undo()).id, out);
});
test('劇本瀏覽紀錄：打開三部才推算，預設收藏不算，關閉個人化就刪除', async () => {
  const A = boot(), wand = async () => (await A.profile.compose({ ...await A.profile.get(), nickname: '我' })).card; const l = (await A.scripts.list()).filter(s => !s.mine && s.genres.includes('療癒')).slice(0, 3); assert.equal(l.length, 3);
  for (const s of l.slice(0, 2)) await A.scripts.viewed(s.id); assert.notEqual((await wand()).genresFrom, 'act'); await A.scripts.viewed(l[2].id); const c = await wand(); assert.equal(c.genresFrom, 'act'); assert.ok(c.genres.includes('療癒'));
  await A.twin.save({ ...await A.twin.get(), scriptPersonal: false }); assert.deepEqual({ ...(await A.persona.exportData()).scriptViews }, {}); assert.equal((await A.scripts.viewed(l[0].id)).ok, false); assert.notEqual((await wand()).genresFrom, 'act');
});
