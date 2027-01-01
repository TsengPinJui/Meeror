/* 內建劇本與 AI 劇本同一種玩法：三個 AI 選項加自訂、選得不同時折衷、失敗可以重試、沒有 AI 時不開始。跑的是瀏覽器用的模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), fake = require('./fake-model.js'), root = path.join(__dirname, '..');
function boot(model, ls = {}, random, fast) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console: { ...console, warn() {} }, setTimeout: (f, ms) => { const t = setTimeout(f, ms > 15000 && !fast ? ms : Math.min(ms || 0, 5)); if (ms > 15000) t.unref(); return t; }, clearTimeout, setInterval: () => 0, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder, AbortController });
  if (model) win.claude = { use: async () => async text => ({ text: await model.complete({ system: text, prompt: text }) }) };
  const ctx = vm.createContext(win); [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  if (random != null) vm.runInContext(`Math.random = () => ${random}`, ctx); return Object.assign(win.Api, { win });
}
const plain = x => JSON.parse(JSON.stringify(x)), until = async f => { for (let i = 0; i < 200; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 5)); } assert.fail('等不到'); };
async function duo(api, id) { const r = await api.rooms.create(id, 'private'); await api.rooms.invite(r.id, 'p4'); await until(async () => !(await api.rooms.get(r.id)).seats.some(s => s.empty)); await api.rooms.confirm(r.id, true); await until(async () => (await api.rooms.get(r.id)).status === 'playing'); return api.rooms.enter(r.id, 'player'); }

test('每部內建劇本的設定都完整，能寫出三個選項的第一輪；介紹不透露秘密與結局', async () => {
  const model = fake(), api = boot(model), E = api.win.MeerorEngine, D = api.win.MOCK_DATA;
  for (const w of D.scripts.concat(D.works)) {
    assert.ok(api.win.MOCK_TALES.has(w.id), w.id); const t = api.win.MOCK_TALES.make(w, null, D.sceneLibrary[0]); assert.deepEqual(plain(E.schema.missing(t.script)), [], w.id); assert.ok(t.script.story.endings.length && t.questions.length, w.id); assert.equal(t.script.interaction.mode, w.mode === '雙人' ? 'duo' : 'solo');
    const r = await E.story.run(E.llm.local(api.win), { script: t.script, blueprint: t.blueprint, story: { mode: t.script.interaction.mode, round: 0 }, state: E.story.init(t.script), rounds: [], events: [], decisions: [] }); assert.equal(r.round.choices.length, 3, w.id);
    const pub = JSON.stringify(await api.scripts.story(w.id)); assert.ok(!('nodes' in await api.scripts.story(w.id))); if (t.script.story.hidden) assert.ok(!pub.includes(t.script.story.hidden)); t.script.story.endings.forEach(e => assert.ok(!pub.includes(e.condition), w.id)); t.script.characters.forEach(c => assert.ok(!pub.includes(c.secret), w.id));
  }
});
test('雙人：自訂行動和同伴的選擇不同，兩邊都交給 AI 折衷，不再輪流決定', async () => {
  const model = fake(), api = boot(model, {}, 0.99), x = await duo(api, 's1'); assert.equal(x.story.now, null); const n = await api.rooms.advance(x.id); assert.equal(n.id, 'r1'); assert.equal(n.choices.length, 3); await api.rooms.sync(x.id, 'r1');
  await assert.rejects(api.rooms.choose(x.id, 'r1', {}), /請選一個/); const c = await api.rooms.choose(x.id, 'r1', { text: '把車票撕成兩半' }); assert.equal(c.decided, null); assert.match(c.rule, /折衷/); assert.equal(c.others[0].t, n.choices[c.others[0].idx].t);
  await assert.rejects(api.rooms.choose(x.id, 'r1', { index: 0 }), /已經結束/); assert.equal((await api.rooms.advance(x.id)).round, 2); const p = model.calls.at(-1); assert.match(p, /把車票撕成兩半（自訂行動）/); assert.ok(p.includes('第二位玩家：' + c.others[0].t)); assert.match(p, /折衷/);
});
test('兩人選得一樣時直接採用', async () => { const api = boot(fake(), {}, 0), x = await duo(api, 's1'); await api.rooms.advance(x.id); const c = await api.rooms.choose(x.id, 'r1', { index: 2 }); assert.equal(c.decided, 2); assert.match(c.rule, /意見一致/); });
test('AI 失敗時選擇保留，離開後回來也能接著寫；同時呼叫只寫一次', async () => {
  const model = fake(), ls = {}, api = boot(model, ls), x = await duo(api, 's2'); await api.rooms.advance(x.id); const c = await api.rooms.choose(x.id, 'r1', { text: '檢查時鐘' }); await api.rooms.saveProgress(x.id, { picks: [{ me: -1, mine: '檢查時鐘', others: c.others, decided: null, rule: c.rule, texts: [] }], log: [] });
  model.set({ fail: () => Object.assign(new Error('x'), { code: 'rate_limited' }) }); await assert.rejects(api.rooms.advance(x.id), /上限/); await api.rooms.leave(x.id); model.set({});
  const back = boot(model, ls), id = (await back.home.continueStories()).find(s => s.script === 's2').id, y = await back.rooms.solo('s2', id); assert.equal(y.story.now, null); const k = model.calls.length, [a, b] = await Promise.all([back.rooms.advance(y.id), back.rooms.advance(y.id)]); assert.equal(a.round, 2); assert.equal(b.round, 2); assert.equal(model.calls.length, k + 1); assert.match(model.calls.at(-1), /檢查時鐘（自訂行動）/);
});
test('Twin 只從三個 AI 選項代選；作者設定只由一方選時另一方不能選', async () => {
  const api = boot(fake()); await api.scripts.update('w1', { tale: { decision: 'one', decider: 'B', opening: '新的開場' } }); assert.equal((await api.scripts.story('w1')).opening, '新的開場'); assert.equal((await api.scripts.story('w1')).decision, 'one');
  const x = await api.rooms.solo('w1'); assert.deepEqual(plain(x.need), ['B']); await api.rooms.advance(x.id); await assert.rejects(api.rooms.choose(x.id, 'r1', { index: 0 }), /由同伴/); let got = null; api.realtime.subscribe('room:' + x.id, e => { if (e.type === 'timeout') got = e; }); await api.rooms.sync(x.id, 'r1'); await until(() => got); assert.equal(got.auto, true); assert.equal(got.me, null); assert.equal((await api.rooms.advance(x.id)).round, 2);
  const q = boot(fake(), {}, 0.5, true), y = await duo(q, 's4'), n = await q.rooms.setTwin(y.id, true).then(() => q.rooms.advance(y.id)); let t = null; q.realtime.subscribe('room:' + y.id, e => { if (e.type === 'timeout') t = e; }); await q.rooms.sync(y.id, 'r1'); await until(() => t); assert.equal(t.twin, true); assert.ok(n.choices[t.me]);
});
test('沒有接上 AI：不能開始並說明原因，大廳、介紹與等待畫面照常', async () => {
  const api = boot(null); assert.equal((await api.rooms.ai()).ready, false); await assert.rejects(api.rooms.solo('s6'), /沒有接上 AI/); await assert.rejects(api.rooms.enter('MIST01', 'spectator'), /沒有接上 AI/); assert.ok((await api.rooms.list('public')).length); assert.ok((await api.scripts.story('s1')).goal); assert.equal((await api.rooms.create('s1', 'private')).status, 'waiting');
});
test('觀戰看不到個別玩家的選擇；接替後沿用劇情', async () => {
  const api = boot(fake()), x = await api.rooms.enter('MAIL10', 'spectator'); await api.rooms.advance(x.id); let d = null; api.realtime.subscribe('room:MAIL10', e => { if (e.type === 'decided') d = e; }); await api.rooms.sync('MAIL10', 'r1'); await until(() => d); assert.ok(!('others' in d)); assert.ok(!('who' in d)); assert.equal((await api.rooms.advance('MAIL10')).round, 2); await api.rooms.leave('MAIL10'); assert.equal((await api.rooms.enter('MAIL10', 'spectator')).round, 2);
});
test('以前固定分支的進度：劇情與選擇都保留，由 AI 接著寫', async () => {
  const model = fake(), ls = {}, a = boot(model, ls); await a.auth.login({ email: 'x@y' }); const key = Object.keys(ls).find(k => /"progress"/.test(ls[k])), db = JSON.parse(ls[key]), t = ['流星', '晚餐'];
  db.progress = { psX: { script: 's1', with: '思妤', node: 'a2', at: '2026-12-29T12:00:00Z', picks: [{ me: 0, others: [{ name: '思妤', role: '觀測員', idx: 1 }], decided: 1, rule: '意見不同', texts: t }], log: [{ cls: 'host', t: '啟航了。' }, { cls: '', who: '思妤・觀測員', t: '你先說。' }, { cls: 'me', who: '你・領航員', t: '流星' }, { cls: '', who: '思妤・觀測員', t: '晚餐' }, { cls: 'sys', t: '意見不同，這一輪由思妤決定（兩人輪流）：晚餐' }, { cls: 'host', t: '舊的下一段' }] } }; ls[key] = JSON.stringify(db);
  const b = boot(model, ls), l = await b.home.continueStories(); assert.equal(l[0].round, 2); const x = await b.rooms.solo('s1', 'psX'); assert.equal(x.story.now, null); assert.equal(x.progress.log.length, 5); assert.equal((await b.rooms.advance(x.id)).round, 2); const p = model.calls.at(-1); assert.match(p, /啟航了/); assert.match(p, /第一位玩家：流星/); assert.match(p, /第二位玩家：晚餐/);
});
