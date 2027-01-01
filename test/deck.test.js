/* 推薦卡片的分組、反悔、刷新與共同興趣條件。跑的是瀏覽器用的模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
function boot(ls = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  return Object.assign(win.Api, { ls, DAY: win.MeerorEngine.day, later: days => vm.runInContext(`(() => { const n = Date.now; Date.now = () => n() + ${days} * 864e5; })()`, ctx) });
}
const ids = d => Array.from(d.cards, c => c.id);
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
const top3 = d => Array.from(d.items, x => x.user.id), order = async m => Array.from((await m.list()).results, c => c.id);
test('精選是相容度前三名，推薦從第四名開始；略過就由下一名補上，喜歡的留到當天結束', async () => {
  const { match, ideal, DAY } = boot(), all = await order(match), D1 = DAY.today(), D2 = DAY.shift(D1, 1); assert.deepEqual(top3(await match.daily(D1)), all.slice(0, 3)); assert.deepEqual(ids(await match.deck()).slice(0, 3), all.slice(3, 6));
  await match.act(all[1], 'pass'); await match.act(all[2], 'like'); const b = await match.daily(D1); assert.deepEqual(top3(b), [all[0], all[2], all[3]]); assert.notEqual(b.items[1].status, 'none'); assert.ok(!ids(await match.deck()).includes(all[3]));
  assert.deepEqual(top3(await match.daily(D2)), [all[0], all[3], all[4]]); const e = Array.from(await match.explore(), c => c.id); assert.ok(e.includes(all[0]) && !e.includes(all[1]) && !e.includes(all[2]));
  const I = await ideal.get(); I.conditions.find(c => c.condition_id === 'age').min_value = 27; await ideal.save(I); assert.ok((await match.daily(D2)).items.every(x => +x.user.age >= 27));
});
test('其他人不夠一組時，精選對象才補在推薦最後面', async () => {
  const { match, DAY } = boot(), all = await order(match); await match.daily(DAY.today()); let d = await match.deck(); const seen = [];
  while (d.cards.length) { for (const c of ids(d)) { seen.push(c); if (!all.slice(0, 3).includes(c)) await match.act(c, 'pass', 'deck'); } if (seen.some(x => all.slice(0, 3).includes(x))) break; d = await match.nextDeck(); }
  assert.deepEqual(seen.slice(-3).sort(), all.slice(0, 3).sort()); assert.ok(seen.length >= all.length - 1);
});
test('配對失敗滿 7 日才再出現，再略過就重新計時', async () => {
  const api = boot(), { match } = api, all = await order(match), x = all[0], has = async () => (await match.explore()).some(c => c.id === x);
  await match.act(x, 'pass'); api.later(6.9); assert.equal(await has(), false); api.later(.2); assert.equal(await has(), true); assert.equal(top3(await match.daily(api.DAY.today()))[0], x);
  await match.act(x, 'pass'); api.later(6); assert.equal(await has(), false); assert.ok(!top3(await match.daily(api.DAY.today())).includes(x)); api.later(1.1); assert.equal(await has(), true);
});
test('封鎖與檢舉的人過了 7 日也不出現', async () => {
  const api = boot(), { match, safety } = api, all = await order(match); await safety.block(all[0]); await safety.report(all[1], '騷擾'); api.later(30);
  const l = (await order(match)).concat(Array.from(await match.explore(), c => c.id), ids(await match.deck()), top3(await match.daily(api.DAY.today())), Array.from(await match.likedMe(), x => x.user.id)); assert.ok(!l.includes(all[0]) && !l.includes(all[1]));
});
test('對方略過我：滿 7 日才再出現，我先前的喜歡同時失效；沒有回應的喜歡是等待中', async () => {
  const a = boot(), all = await order(a.match); await a.match.act(all[4], 'like'); await a.match.act(all[5], 'like'); const key = Object.keys(a.ls).find(k => /passesIn/.test(a.ls[k])); assert.ok(key); const db = JSON.parse(a.ls[key]), at = new Date().toISOString(); db.passesIn = [{ from: all[0], at }, { from: all[4], at }]; db.deck = null; db.daily = null;
  const b = boot({ [key]: JSON.stringify(db) }); const raw = JSON.stringify([await b.match.list(), await b.match.deck(), await b.match.explore(), await b.match.daily(b.DAY.today())]); assert.ok(!/passesIn|turned/.test(raw));
  const vis = async () => Array.from(await b.match.explore(), c => c.id); assert.ok(!(await vis()).includes(all[0])); assert.equal((await b.match.list()).results.find(c => c.id === all[4]).action, 'like');
  b.later(8); assert.ok((await vis()).includes(all[0])); assert.ok((await vis()).includes(all[4])); assert.ok(!(await vis()).includes(all[5]), '沒有回應是等待中，不會再出現');
  await b.match.act(all[4], 'like'); assert.ok(!(await vis()).includes(all[4]), '重新按的喜歡有效'); assert.equal((await b.match.list()).results.find(c => c.id === all[4]).action, 'like');
});
test('相容度的簡介部分只看公開的個人簡介', async () => {
  const api = boot(); await setIdeal(api, {}); const of = async id => (await api.match.list()).results.find(c => c.id === id), a = await of('u1'); assert.ok(!/人格相容|關係相容/.test(a.reasons.join()));
  const p = await api.persona.get(); p.fields.filter(f => f.id === 'mbti').forEach(f => { f.priv = 'private'; f.value = 'INFJ'; }); await api.persona.save(p); assert.equal((await of('u1')).score, a.score, 'Persona 私人內容不影響分數');
  const c = await api.profile.get(), save = async tags => { await api.profile.saveDraft({ ...c, nickname: '我', tags, photos: [1, 2, 3].map(() => ({ kind: 'photo', photo: 'data:image/jpeg;base64,AAAA' })) }); await api.profile.publish(); return of('u1'); };
  const hi = await save(['好奇心強']), lo = await save(['完全不同']); assert.ok(hi.score > lo.score); assert.ok(hi.reasons.some(x => /好奇心強/.test(x)));
});
test('劇本瀏覽紀錄：打開三部才推算，預設收藏不算，關閉個人化就刪除', async () => {
  const A = boot(), wand = async () => (await A.profile.compose({ ...await A.profile.get(), nickname: '我' })).card; const l = (await A.scripts.list()).filter(s => !s.mine && s.genres.includes('療癒')).slice(0, 3); assert.equal(l.length, 3);
  for (const s of l.slice(0, 2)) await A.scripts.viewed(s.id); assert.notEqual((await wand()).genresFrom, 'act'); await A.scripts.viewed(l[2].id); const c = await wand(); assert.equal(c.genresFrom, 'act'); assert.ok(c.genres.includes('療癒'));
  await A.twin.save({ ...await A.twin.get(), scriptPersonal: false }); assert.deepEqual({ ...(await A.persona.exportData()).scriptViews }, {}); assert.equal((await A.scripts.viewed(l[0].id)).ok, false); assert.notEqual((await wand()).genresFrom, 'act');
});
test('年薪條件：最右邊是以上、兩端拉滿是不限、沒填或沒公開是未知且不排除', async () => {
  const api = boot(), run = async (min_value, max_value, preference_level = 'must_have') => { await setIdeal(api, { income: { preference_level, min_value, max_value } }); return (await api.match.list()).results.map(c => ({ id: c.id, x: c.conditions.theyFitMe.must.concat(c.conditions.theyFitMe.nice).find(i => i.id === 'income'), pay: c.profile.basics.find(b => b.id === 'income') })); };
  const all = await run(0, 300); all.forEach(r => assert.equal(r.x, undefined)); assert.ok(all.some(r => r.pay) && all.some(r => !r.pay));
  let l = await run(100, 300); all.forEach(r => assert.equal(l.some(z => z.id === r.id), !r.pay || +r.pay.value >= 100, r.id));
  l.forEach(r => { assert.equal(r.x.status, r.pay ? 'yes' : 'unknown'); if (r.pay) assert.match(r.x.detail, /100 萬元以上/); else assert.ok(!/\d/.test(r.x.detail)); });
  l = await run(0, 80, 'nice_to_have'); assert.equal(l.length, all.length); l.filter(r => r.pay).forEach(r => { assert.equal(r.x.status, +r.pay.value <= 80 ? 'yes' : 'no'); assert.match(r.x.detail, /80 萬元以下/); });
  const u11 = l.find(r => r.id === 'u11'); if (u11) assert.deepEqual([u11.pay, u11.x.status], [undefined, 'unknown']);
});
test('換日：00:00 後推薦重新發一組，昨天選過的不再出現；跨日還在看時，反悔仍照原本那一組', async () => {
  const api = boot(), { match, DAY } = api, a = ids(await match.deck()), n = a.length; await match.act(a[0], 'pass', 'deck'); assert.equal(ids(await match.deck()).length, n - 1, '同一天維持同一組'); assert.equal((await match.deck()).done.length, 1);
  api.later(1); assert.equal((await match.undo()).id, a[0]); await match.act(a[0], 'pass', 'deck'); await match.act(a[1], 'like', 'deck');
  const d = await match.deck(), l = await order(match), top = top3(await match.daily(DAY.today())); assert.equal(d.done.length, 0); assert.ok(!ids(d).includes(a[0]) && !ids(d).includes(a[1])); assert.deepEqual(ids(d), l.filter(x => ![a[0], a[1], ...top].includes(x)).slice(0, 10)); await assert.rejects(match.undo(), /沒有可以反悔/);
  assert.deepEqual(ids(await match.deck()), ids(d));
});
test('有玩過包含還有進度、沒玩完的劇本，和「接著玩」一致', async () => {
  const api = boot(), cont = await api.home.continueStories(), played = await api.rooms.played(); assert.ok(cont.length);
  for (const c of cont) assert.equal((played.find(p => p.script_id === c.script) || {}).done, false);
});
