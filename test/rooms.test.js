/* 劇本房間的三輪逾時、回來與角色死亡。跑的是瀏覽器用的模擬後端，時間是假的，所以可以一秒一秒往前撥。規則本身的測試在 turns.test.js */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), fake = require('./fake-model.js'), root = path.join(__dirname, '..');
function boot(model, ls = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }, timers = new Map(); win.window = win; let now = Date.parse('2027-01-02T02:00:00Z'), seq = 0;
  const add = (f, ms, every) => { timers.set(++seq, { f, at: now + (ms || 0), every }); return seq; }, drop = i => timers.delete(i);
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console: { ...console, warn() {} }, setTimeout: (f, ms) => add(f, ms), clearTimeout: drop, setInterval: () => 0, clearInterval: drop, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder, AbortController, __now: () => now });
  win.claude = { use: async () => async text => ({ text: await model.complete({ system: text, prompt: text }) }) };
  const ctx = vm.createContext(win); vm.runInContext('{ const R = Date; globalThis.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(__now()); } static now() { return __now(); } }; }', ctx);
  [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] })); vm.runInContext('Math.random = () => 0.5', ctx);
  const rest = () => new Promise(r => setImmediate(r));
  /* 把時間往前撥 ms 毫秒，途中到期的計時器依序執行 */
  async function pass(ms) { const end = now + ms; for (;;) { for (let i = 0; i < 4; i++) await rest(); const l = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!l) break; timers.delete(l[0]); now = Math.max(now, l[1].at); l[1].f(); } now = end; for (let i = 0; i < 4; i++) await rest(); }
  /* 等一個呼叫完成，最多往前撥 3 秒 */
  async function done(p) { let ok = false; const q = Promise.resolve(p).finally(() => { ok = true; }); q.catch(() => {}); for (let i = 0; i < 60 && !ok; i++) await pass(50); if (!ok) assert.fail('沒有完成'); return q; }
  return { api: win.Api, win, pass, done, ls };
}
const plain = x => JSON.parse(JSON.stringify(x));
/* 和模擬的同伴開始一間私人房間，寫好第 1 輪並開始倒數。say 收集房間事件 */
async function play(over, edit) {
  const model = fake(over), k = boot(model), R = k.api.rooms, say = []; if (edit) await k.done(edit(k)); const r = await k.done(R.create('s1', 'private')); await k.done(R.invite(r.id, 'p4')); await k.pass(5000); await k.done(R.confirm(r.id, true)); await k.pass(2000);
  const x = await k.done(R.enter(r.id, 'player')); k.api.realtime.subscribe('room:' + x.id, e => say.push(plain(e))); const o = { ...k, R, id: x.id, say, model, n: 0, last: t => say.filter(e => e.type === t).at(-1) };
  o.next = async () => { const n = await k.done(R.advance(x.id)); o.n = n.round; await k.done(R.sync(x.id, n.id)); return plain(n); }; await o.next(); return o;
}

test('同伴第一次沒回應：你選好後倒數到底，AI 替同伴選最保守的，中間不會問你', async () => {
  const g = await play(); await g.R.simulateAway(g.id, true); let c = null; g.R.choose(g.id, 'r1', { index: 0 }).then(x => { c = plain(x); }); await g.pass(55000); assert.equal(c, null); assert.ok(!g.say.some(e => e.type === 'turn' && e.turn.ask)); await g.pass(6000); assert.ok(c); assert.equal(c.others[0].auto, true); assert.equal(c.others[0].t, '西停下來聽'); assert.match(c.rule, /沒有回應，AI 替/); assert.equal((await g.next()).round, 2); assert.match(g.model.calls.at(-1), /第二位玩家這一輪沒有回應/);
});
const missOnce = async g => { await g.R.simulateAway(g.id, true); const p = g.R.choose(g.id, 'r' + g.n, { index: 0 }); await g.pass(61000); await p; return g.next(); };
test('同伴第二次沒回應：第 40 秒才問你；AI 代替選擇立刻往下走', async () => {
  const g = await play(); await missOnce(g); let c = null; g.R.choose(g.id, 'r2', { index: 1 }).then(x => { c = plain(x); }); await g.pass(38000); assert.ok(!(g.last('turn') || { turn: {} }).turn.ask); await g.pass(3000); const q = g.last('turn').turn.ask; assert.equal(q.kind, 'ai'); assert.ok(q.name); assert.equal(c, null);
  await g.done(g.R.answerAway(g.id, 'ai')); await g.pass(10); assert.ok(c); assert.equal(c.others[0].auto, true); assert.equal((await g.next()).round, 3);
});
test('繼續等待：不再問，倒數完一樣由 AI 選；等待時同伴回來就用他自己的選擇', async () => {
  const g = await play(); await missOnce(g); let c = null; g.R.choose(g.id, 'r2', { index: 1 }).then(x => { c = plain(x); }); await g.pass(41000); await g.done(g.R.answerAway(g.id, 'wait')); assert.equal(g.last('turn').turn.ask, null); await g.pass(15000); assert.equal(c, null); await g.pass(5000); assert.equal(c.others[0].auto, true);
  const h = await play(); await missOnce(h); let d = null; h.R.choose(h.id, 'r2', { index: 1 }).then(x => { d = plain(x); }); await h.pass(41000); await h.done(h.R.answerAway(h.id, 'wait')); await h.R.simulateAway(h.id, false); await h.pass(2000); assert.ok(d); assert.ok(!d.others[0].auto); assert.ok(d.others[0].t);
});
test('第三次：我自己繼續，之後不倒數、同伴的角色由 AI 決定；同伴回來後下一輪接上', async () => {
  const g = await play(); await missOnce(g); await missOnce(g); let c = null; g.R.choose(g.id, 'r3', { index: 1 }).then(x => { c = plain(x); }); await g.pass(41000); assert.equal(g.last('turn').turn.ask.kind, 'go'); await g.done(g.R.answerAway(g.id, 'solo')); await g.pass(500); assert.ok(c); assert.match(c.rule, /不在，.*由 AI 決定/); let n = await g.next(); assert.equal(n.round, 4); assert.equal(n.turn.solo, 'A'); assert.equal(n.auto.t, '跟在後面照看燈火'); assert.equal(g.last('clock').clock, null);
  const p = await g.done(g.R.choose(g.id, 'r4', { index: 0 })); assert.ok(p); n = await g.next(); assert.equal(n.round, 5, '只等自己'); await g.R.simulateAway(g.id, false); assert.ok(g.last('mate-back')); await g.done(g.R.choose(g.id, 'r5', { index: 0 })); n = await g.next(); assert.equal(n.turn.solo, ''); assert.ok(g.last('clock').clock, '恢復倒數'); const e = await g.done(g.R.choose(g.id, 'r6', { index: 0 })); assert.ok(e.others[0].t && !e.others[0].auto);
});
test('第三次：結束並保存，不必等同伴同意，也不影響自己的完成率', async () => {
  const g = await play(); await missOnce(g); await missOnce(g); g.R.choose(g.id, 'r3', { index: 1 }).catch(() => {}); await g.pass(41000); await g.done(g.R.answerAway(g.id, 'end')); const was = plain(await g.done(g.api.playmatch.myRecord())); const s = await g.done(g.R.finish(g.id, 'away', { log: [{ cls: 'host', t: 'x' }], rounds: [{ me: 0, mine: 'a', others: [], texts: ['a'] }], end: '' })); await g.done(g.R.leave(g.id));
  assert.equal(s.ended_by, 'away'); const r = await g.done(g.api.stories.save({ kind: 'tree', id: s.id })); assert.match(r.text, /有人沒有回來，故事提早結束/); assert.ok((await g.done(g.api.playmatch.myRecord())).completion == null || was.completion); assert.equal((await g.done(g.api.scripts.get('s1'))).rounds.finished, (await g.done(boot(fake()).api.scripts.get('s1'))).rounds.finished);
});
test('你離開：第一輪 AI 代選，第二輪由同伴請 AI 代選，第三輪同伴結束並保存；回來看得到 AI 選了什麼', async () => {
  const g = await play(); await g.pass(61000); let t = g.last('timeout'); assert.equal(t.mine.auto, true); assert.match(t.rule, /時間到了，AI 替你/); let n = await g.next(); assert.deepEqual(n.missed.map(x => x.round), [1]); await g.pass(44000); t = g.last('timeout'); assert.match(t.rule, /請 AI 先替你選/); n = await g.next(); assert.deepEqual(n.missed.map(x => x.round), [1, 2]); await g.pass(44000); const e = g.last('ended-away'); assert.ok(e); assert.equal(e.missed.length, 2); const k = g.model.calls.length; await g.pass(300000); assert.equal(g.model.calls.length, k, '結束後不再寫');
});
test('你離開而同伴自己繼續：同伴走兩輪就停下來等你；按回到故事後，下一輪接上', async () => {
  const g = await play(); await g.R.simulateAnswer(g.id, 'solo'); await g.pass(61000); await g.next(); await g.pass(44000); await g.next(); await g.pass(44000); let n = await g.next(); assert.equal(n.turn.solo, 'B'); assert.equal(n.choices.length, 0); await assert.rejects(g.R.choose(g.id, n.id, { index: 0 }), /自己繼續/); await g.pass(4000); n = await g.next(); await g.pass(4000); n = await g.next(); const r = n.round, k = g.model.calls.length; await g.pass(60000); assert.equal(g.model.calls.length, k); assert.equal(n.missed.length, r - 1);
  await g.done(g.R.comeBack(g.id)); await g.pass(3000); n = await g.next(); assert.equal(n.round, r + 1); assert.equal(n.turn.solo, ''); assert.equal(n.choices.length, 3); const c = await g.done(g.R.choose(g.id, n.id, { index: 0 })); assert.ok(c.others[0].t); n = await g.next(); assert.deepEqual(n.missed, []);
});
test('回來選過之後重新計算：不連續的逾時只算第一次', async () => { const g = await play(); await g.pass(61000); await g.next(); await g.done(g.R.choose(g.id, 'r2', { index: 0 })); await g.next(); await g.pass(50000); assert.equal(g.last('timeout').nodeId, 'r1', '第三輪前 50 秒沒有人代選'); await g.pass(11000); assert.match(g.last('timeout').rule, /時間到了/); });
test('延長：加 60 秒，每輪一次；延長的那一輪不會先問同伴', async () => { const g = await play(); await g.pass(61000); await g.next(); await g.pass(30000); await g.done(g.R.extendTime(g.id)); await assert.rejects(g.R.extendTime(g.id), /已經延長過/); await g.pass(80000); assert.equal(g.last('timeout').nodeId, 'r1'); await g.pass(11000); assert.equal(g.last('timeout').nodeId, 'r2'); });
test('你的角色死亡，沒有復活環節：不能再選；留下來觀戰看得到兩邊；位置不開放接替', async () => {
  const g = await play({ round: (v, p) => { if (/這是第 2 輪/.test(p)) v.state.players = { a: { status: 'dead', cause: '留下來擋住艙門' } }; } }); await g.done(g.R.choose(g.id, 'r1', { index: 0 })); let n = await g.next(); const f = n.fallen[0]; assert.deepEqual([f.me, f.out, f.cause, f.stay], [true, true, '留下來擋住艙門', null]); assert.equal(n.choices.length, 0); assert.ok(n.lines.some(l => l.who === 'side'), '看得到同伴那邊'); await assert.rejects(g.R.choose(g.id, 'r2', { index: 0 }), /已經死亡/);
  const k = g.model.calls.length; await g.pass(120000); assert.equal(g.model.calls.length, k); assert.ok(!g.last('timeout'), '還沒決定留下之前先停著'); await g.done(g.R.stayWatch(g.id)); await g.pass(2000); assert.ok(g.last('timeout').others[0].t); n = await g.next(); assert.equal(n.round, 3); assert.equal(n.fallen[0].stay, true); await g.pass(4000); assert.equal(g.last('timeout').nodeId, 'r3'); assert.ok(!g.say.some(e => e.type === 'player-left' || e.type === 'takeover-request'));
});
test('同伴的角色死亡：你繼續，不再倒數也不必等他；結束不需要他同意', async () => {
  const g = await play({ round: (v, p) => { if (/這是第 2 輪/.test(p)) v.state.players = { b: { status: 'dead', cause: '被捲進星雲' } }; } }); await g.done(g.R.choose(g.id, 'r1', { index: 0 })); let n = await g.next(); assert.equal(n.fallen[0].me, false); assert.equal(n.choices.length, 3); assert.equal(g.last('clock').clock, null); const c = await g.done(g.R.choose(g.id, 'r2', { index: 0 })); assert.equal(c.others.length, 0); n = await g.next(); assert.equal(n.round, 3); assert.deepEqual(plain(await g.R.requestEnd(g.id)), { agreed: true, by: '' });
});
test('離開後接著玩：不會把離開算成逾時，原本自己繼續的狀態也留著', async () => {
  const g = await play(); await missOnce(g); await missOnce(g); g.R.choose(g.id, 'r3', { index: 1 }).catch(() => {}); await g.pass(41000); await g.done(g.R.answerAway(g.id, 'solo')); await g.pass(500); const n = await g.next(); await g.done(g.R.saveProgress(g.id, { picks: [{ me: 0, mine: 'a', others: [], texts: ['a'] }], log: [{ cls: 'host', t: 'x' }] })); await g.done(g.R.leave(g.id)); const y = plain(await g.done(g.R.enter(g.id, 'player'))); assert.equal(y.turn.solo, 'A'); assert.deepEqual(y.need, ['A']); assert.equal(y.story.now.round, n.round);
});
test('一起玩完幾場：自己一個人走完的不算，雙方同意結束的算', async () => {
  const g = await play(), f = g.api.friends; await missOnce(g); await missOnce(g); g.R.choose(g.id, 'r3', { index: 1 }).catch(() => {}); await g.pass(41000); await g.done(g.R.answerAway(g.id, 'solo')); await g.pass(500); await g.next(); await g.done(g.R.requestEnd(g.id));
  const a = await g.done(g.R.finish(g.id, 'player', { log: [], picks: [] })); assert.equal(a.mate.id, 'p4'); const m = plain(await g.done(f.mate(a.id))); assert.deepEqual([m.card, m.lock], [false, { left: 2, need: 2 }]);
  const h = await play(); await h.done(h.R.requestEnd(h.id)); const b = await h.done(h.R.finish(h.id, 'player', { log: [], picks: [] })), n = plain(await h.done(h.api.friends.mate(b.id))); assert.deepEqual([b.ended_by, n.card, n.lock], ['agreed', false, { left: 1, need: 2 }]);
});
