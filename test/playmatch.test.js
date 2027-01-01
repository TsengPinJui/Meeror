/* 劇本匹配的「共同想玩」：雙方都有興趣才列。跑的是瀏覽器用的模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
async function boot(favs, picks) {
  const ls = {}, win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  const timer = (f, ms) => { const t = setTimeout(f, ms); if (t.unref && ms > 1000) t.unref(); return t; };
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: timer, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), files = [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].map(m => m[1]);
  const load = () => files.forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));
  load(); await win.Api.auth.signup({ name: '小光', email: 'a@example.com' });
  const k = Object.keys(ls).find(k => { try { return JSON.parse(ls[k]).sessions; } catch (e) { return false; } }), db = JSON.parse(ls[k]);
  db.favs = favs; db.interests = picks ? { picks } : null; ls[k] = JSON.stringify(db); load();
  return async c => Object.fromEntries((await win.Api.playmatch.candidates(c || { scope: 'any' })).list.map(p => [p.id, { ...p, ids: [...p.shared].map(s => s.id) }]));
}
const script = p => p.parts.find(x => x.id === 'script').level;
test('自己沒有興趣的劇本不列入，也不算共同劇本興趣', async () => {
  const l = await (await boot([]))(); Object.values(l).forEach(p => { assert.deepEqual(p.ids, []); assert.equal(script(p), 'unknown'); });
  assert.ok(l.p1.eligible && l.p1.script);
});
test('都喜歡同一個類型才列入，各自喜歡不同類型的不算', async () => {
  const l = await (await boot([], ['懸疑推理']))();
  assert.ok(l.p2.ids.includes('s2')); assert.ok(!l.p2.ids.includes('s7')); assert.ok(!l.p4.ids.includes('w1')); assert.deepEqual(l.p4.ids, []); assert.equal(script(l.p4), 'low');
});
test('都收藏的排最前，也是預選的劇本', async () => {
  const l = await (await boot(['s4'], ['日常療癒', '懸疑推理']))();
  assert.equal(l.p2.ids[0], 's4'); assert.equal(l.p2.script.id, 's4'); assert.ok(l.p2.ids.includes('s2'));
});
test('主動選的劇本算自己想玩，但對方仍要有興趣而且能玩', async () => {
  const l = await (await boot([]))({ scope: 'many', ids: ['s2', 's4'] });
  assert.deepEqual(l.p1.ids, ['s2']); assert.deepEqual(l.p6.ids, ['s4']); assert.deepEqual(l.p5.ids, []); assert.equal(script(l.p5), 'low'); assert.equal(l.p5.script.id, 's4');
});

/* ---------- 兩條路：即時配對直接開始；邀請推薦玩家要兩人都準備 ---------- */
async function bootApi() {
  const ls = {}, win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; const timer = (f, ms) => setTimeout(f, Math.min(ms, 30));
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: timer, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, URLSearchParams, TextEncoder, crypto: globalThis.crypto, structuredClone });
  const ctx = vm.createContext(win); [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  const ai = require('./fake-model')(); win.MeerorEngine.llm.local = () => ai; await win.Api.auth.signup({ name: '小光', email: 'a@example.com' }); return win.Api;
}
const until = async f => { for (let i = 0; i < 60; i++) { const v = await f(); if (v) return v; await new Promise(r => setTimeout(r, 10)); } assert.fail('等不到'); };
test('即時配對找到人就直接開始，取消的搜尋不留下房間', async () => {
  const { rooms, playmatch } = await bootApi(), mine = async () => (await rooms.list('mine')).length, n = await mine();
  const gone = playmatch.auto({ scope: 'any', ids: [] }); await playmatch.cancel(); assert.equal((await gone).status, 'cancelled'); assert.equal(await mine(), n);
  const r = await playmatch.auto({ scope: 'one', ids: ['s2'] }); assert.equal(r.status, 'found'); assert.equal(r.room.status, 'playing'); assert.equal(r.room.script.id, 's2'); assert.equal(r.room.visibility, 'private');
  assert.ok(r.room.seats.every(s => s.ok && !s.twin)); assert.equal(r.room.seats.find(s => !s.me).name, r.player.name); assert.equal(await mine(), n + 1);
});
test('邀請推薦玩家：對方同意後，要等自己按準備才開始', async () => {
  const { rooms, playmatch } = await bootApi(), p = (await playmatch.candidates({ scope: 'any' })).list.find(p => p.eligible && p.script), me = r => r.seats.find(s => s.me), mate = r => r.seats.find(s => !s.me);
  let r = await playmatch.propose(p.id, p.script.id); assert.equal(r.status, 'waiting'); assert.equal(me(r).ok, false); assert.equal(mate(r).invited, p.name);
  r = await until(async () => { const x = await rooms.get(r.id); return mate(x).ok && x; }); assert.equal(r.status, 'waiting'); assert.equal(me(r).ok, false);
  assert.equal((await rooms.confirm(r.id, true)).status, 'playing');
});
