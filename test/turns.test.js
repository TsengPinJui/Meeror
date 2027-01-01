/* 雙人故事的輪次：三輪逾時、回來、自己繼續、結束並保存，以及角色死亡。規則在 js/engine/turns.js，這裡用真正的服務層加假模型走完 */
const test = require('node:test'), assert = require('node:assert/strict');
const T = require('../js/engine/turns.js'), { mk, script } = require('./kit.js'), ids = d => d.map(x => x.seat + ':' + x.kind);
const both = { interaction: { mode: 'duo', decision: 'both' } };
/* 開一個連線的雙人故事，已經寫好第 1 輪。left(秒) 把倒數撥到剩幾秒 */
async function duo(over = {}, o = both) {
  const k = mk(over, { random: () => .5 }), id = await script(k.u, o), a = await k.u.startStory(id, { link: 'online', name: '甲' }), sid = a.id; await k.v.join({ code: a.join_code, name: '乙' }); await k.u.advance(sid);
  const row = () => k.store.get('stories', sid), left = async s => { const r = await row(); await k.store.batch([{ put: 'stories', row: { ...r, turn: { ...r.turn, clock: { ...r.turn.clock, ends_at: new Date(Date.now() + s * 1000).toISOString() } } } }]); };
  return { ...k, sid, row, left, log: async () => (await k.store.find('decision_log', { story_id: sid })).sort((x, y) => x.round - y.round || (x.seat < y.seat ? -1 : 1)),
    /* 甲選好、乙沒有回應，倒數完，寫出下一輪 */
    async miss() { const r = (await row()).round; await k.u.choose(sid, { index: 0 }); await left(-1); await k.u.timeout(sid, { round: r }); return k.u.advance(sid); } };
}

test('第一輪逾時：倒數完才由 AI 選最保守的行動，不會先問同伴', async () => {
  const d = await duo(); let st = await d.u.story(d.sid); assert.equal(st.turn.clock.total, 60); assert.equal(st.turn.ask, null);
  await d.u.choose(d.sid, { index: 1 }); await d.left(15); st = await d.u.story(d.sid); assert.equal(st.turn.ask, null, '第一輪不問'); await assert.rejects(d.u.timeout(d.sid, { round: 1 }), /還沒到/); await assert.rejects(d.u.answerAway(d.sid, { round: 1, answer: 'ai' }));
  await d.left(-1); st = await d.u.timeout(d.sid, { round: 1 }); assert.equal(st.phase, 'settling'); st = await d.u.advance(d.sid); assert.equal(st.round, 2); const l = await d.log(); assert.deepEqual(ids(l), ['A:ai', 'B:auto']); assert.equal(l[1].text, '西停下來聽', '用 AI 標出最保守的那一個');
  assert.match(d.model.calls.at(-1), /第二位玩家這一輪沒有回應，他的行動是代選的最保守選擇/);
});
test('按了延長：時間加 60 秒，每人每輪一次；延長後沒選只算第一次逾時', async () => {
  const d = await duo(), was = Date.parse((await d.row()).turn.clock.ends_at); let st = await d.v.extend(d.sid, { round: 1 }); assert.equal(Date.parse(st.turn.clock.ends_at) - was, 60000); await assert.rejects(d.v.extend(d.sid, { round: 1 }), /已經延長過/); st = await d.miss(); assert.equal((await d.row()).turn.away.B, 1);
  await d.v.extend(d.sid, { round: 2 }); await d.left(10); assert.equal((await d.u.story(d.sid)).turn.ask, null, '按了延長就是人在，不問同伴'); st = await d.miss(); assert.equal((await d.row()).turn.away.B, 1);
});
test('第二輪逾時：前 40 秒不問，最後 20 秒問同伴；AI 代替選擇馬上往下走', async () => {
  const d = await duo(); await d.miss(); let st = await d.u.story(d.sid); assert.deepEqual([st.turn.ask.kind, st.turn.ask.seat, st.turn.ask.to], ['ai', 'B', 'A']); assert.equal(Date.parse(st.turn.clock.ends_at) - Date.parse(st.turn.ask.at), 20000);
  await d.left(30); await assert.rejects(d.u.answerAway(d.sid, { round: 2, answer: 'ai' }), /再等/); await d.left(15); await assert.rejects(d.v.answerAway(d.sid, { round: 2, answer: 'ai' }), /已經回來/); await assert.rejects(d.u.answerAway(d.sid, { round: 2, answer: 'end' }), /沒有這個選項/);
  await d.u.choose(d.sid, { index: 0 }); st = await d.u.answerAway(d.sid, { round: 2, answer: 'ai' }); assert.equal(st.phase, 'settling'); assert.equal((await d.log()).at(-1).kind, 'auto'); assert.equal((await d.row()).turn.away.B, 2);
});
test('第二輪：還沒選也能先請 AI 代選同伴，等自己選完才往下走', async () => { const d = await duo(); await d.miss(); await d.left(15); let st = await d.u.answerAway(d.sid, { round: 2, answer: 'ai' }); assert.equal(st.phase, 'choosing'); assert.deepEqual(st.chosen, ['B']); await assert.rejects(d.v.choose(d.sid, { index: 0 }), /AI 剛剛已經替你選擇了/); st = await d.u.choose(d.sid, { index: 1 }); assert.equal(st.phase, 'settling'); });
test('第二輪：繼續等待之後不再問，倒數完一樣由 AI 選最保守的；等待時回來的人照樣能選', async () => {
  const d = await duo(); await d.miss(); await d.left(15); let st = await d.u.answerAway(d.sid, { round: 2, answer: 'wait' }); assert.equal(st.turn.ask, null); assert.equal(st.phase, 'choosing'); await assert.rejects(d.u.timeout(d.sid, { round: 2 }), /還沒到/); st = await d.miss(); assert.equal(st.round, 3); assert.equal((await d.log()).at(-1).text, '西停下來聽');
  const e = await duo(); await e.miss(); await e.left(15); await e.u.answerAway(e.sid, { round: 2, answer: 'wait' }); await e.v.choose(e.sid, { index: 1 }); assert.equal((await e.row()).turn.away.B, 0); assert.equal((await e.v.story(e.sid)).missed.length, 0);
});
test('第三輪逾時：問「我自己繼續」或「結束並保存」；自己繼續之後不倒數，離開的角色由 AI 決定', async () => {
  const d = await duo(); await d.miss(); await d.miss(); let st = await d.u.story(d.sid); assert.equal(st.turn.ask.kind, 'go'); await d.left(15); await assert.rejects(d.u.answerAway(d.sid, { round: 3, answer: 'wait' }), /沒有這個選項/);
  await d.u.choose(d.sid, { index: 0 }); st = await d.u.answerAway(d.sid, { round: 3, answer: 'solo' }); assert.equal(st.phase, 'settling'); assert.deepEqual(st.need, ['A']); st = await d.u.advance(d.sid); assert.equal(st.round, 4); assert.equal(st.turn.clock, null, '不再倒數'); assert.deepEqual(st.need, ['A']);
  const p = d.model.calls.at(-1); assert.match(p, /第二位玩家目前不在/); assert.match(p, /只有第一位玩家做選擇/); const l = (await d.log()).filter(x => x.round === 3); assert.deepEqual(ids(l), ['A:ai', 'B:auto']); assert.equal(l[1].text, '跟在後面照看燈火');
  st = await d.u.choose(d.sid, { index: 2 }); assert.equal(st.phase, 'settling', '只等在場的人'); await assert.rejects(d.v.choose(d.sid, { index: 0 }));
});
test('他回來了：下一輪接上，看到 AI 替自己選了什麼；自己選過就不再提', async () => {
  const d = await duo(); await d.miss(); let b = await d.v.story(d.sid); assert.deepEqual(b.missed, [{ round: 1, text: '西停下來聽' }]); await d.v.choose(d.sid, { index: 0 }); assert.deepEqual((await d.v.story(d.sid)).missed, []); assert.deepEqual((await d.u.story(d.sid)).missed, []);
  const e = await duo(); await e.miss(); await e.miss(); await e.left(15); await e.u.choose(e.sid, { index: 0 }); await e.u.answerAway(e.sid, { round: 3, answer: 'solo' }); await e.u.advance(e.sid); await assert.rejects(e.v.choose(e.sid, { index: 0 }), /自己繼續/);
  b = await e.v.comeBack(e.sid); assert.equal(b.turn.back, 'B'); assert.deepEqual(b.missed.map(x => x.round), [1, 2, 3]); assert.deepEqual(b.need, ['A'], '這一輪仍由同伴繼續'); await e.u.choose(e.sid, { index: 0 }); let st = await e.u.advance(e.sid); assert.equal(st.round, 5); assert.deepEqual(st.need, ['A', 'B']); assert.ok(st.turn.clock); assert.equal(st.turn.solo, ''); assert.equal((await e.row()).turn.away.B, 0);
  b = await e.v.choose(e.sid, { index: 1 }); assert.deepEqual(b.chosen, ['B']);
});
test('等 AI 寫的時候按了回來，也會在下一輪接上', async () => {
  const d = await duo(); await d.miss(); await d.miss(); await d.left(15); await d.u.choose(d.sid, { index: 0 }); await d.u.answerAway(d.sid, { round: 3, answer: 'solo' }); let p; d.model.set({ round: v => { p = d.v.comeBack(d.sid); return v; } }); await d.u.advance(d.sid); await p; let st = await d.u.story(d.sid); assert.equal(st.round, 4); assert.equal(st.turn.back, 'B'); d.model.set({}); await d.u.choose(d.sid, { index: 0 }); st = await d.u.advance(d.sid); assert.deepEqual(st.need, ['A', 'B']);
});
test('結束並保存：兩邊都看到故事結束，離開的人仍能讀完整紀錄，也不算進平均輪數', async () => {
  const d = await duo(); await d.miss(); await d.miss(); await d.left(15); const st = await d.u.answerAway(d.sid, { round: 3, answer: 'end' }); assert.deepEqual([st.status, st.ended_by], ['completed', 'away']); const b = await d.v.story(d.sid); assert.equal(b.status, 'completed'); assert.equal(b.rounds.length, 3); assert.equal(b.missed.length, 2); assert.equal((await d.u.stories(st.script_id)).stats.finished, 0); await assert.rejects(d.v.choose(d.sid, { index: 0 }), /不能選擇/);
});
test('兩個人都沒有回應：兩輪之後停下來，不再呼叫 AI；有人回來才重新倒數', async () => {
  const d = await duo(), both = async r => { await d.left(-1); await d.u.timeout(d.sid, { round: r }); return d.u.advance(d.sid); }; await both(1); assert.match(d.model.calls.at(-1), /這一輪不能結束故事/); assert.equal((await d.u.story(d.sid)).turn.ask, null); let st = await both(2); assert.equal(st.round, 3); assert.equal(st.turn.clock, null); assert.equal(st.turn.paused, true); const n = d.model.calls.length;
  st = await d.u.timeout(d.sid, { round: 3 }); assert.equal(st.phase, 'choosing'); assert.equal(d.model.calls.length, n); st = await d.v.choose(d.sid, { index: 0 }); assert.ok(st.turn.clock); assert.equal(st.turn.paused, false); assert.equal(st.turn.ask.seat, 'A', '回來的人可以決定要不要等另一位');
});
test('只由一人選的劇本：做決定的人沒有回應，問的是另一位；選自己繼續就換他選', async () => {
  const d = await duo({}, { interaction: { mode: 'duo', decision: 'one', decider: 'A' } }), skip = async r => { await d.left(-1); await d.v.timeout(d.sid, { round: r }); return d.v.advance(d.sid); }; await skip(1); let st = await d.v.story(d.sid); assert.deepEqual([st.turn.ask.seat, st.turn.ask.to, st.turn.ask.kind], ['A', 'B', 'ai']); await skip(2); st = await d.v.story(d.sid); assert.equal(st.turn.ask.kind, 'go');
  await d.left(15); st = await d.v.answerAway(d.sid, { round: 3, answer: 'solo' }); assert.deepEqual(st.need, ['B']); await d.v.choose(d.sid, { text: '我去開門' }); st = await d.v.advance(d.sid); assert.equal(st.rounds.at(-1).sides.B.choices.length, 3);
});
test('沒有人親自選擇的那一輪不能結束故事；代選的角色也不能死亡', async () => {
  const d = await duo(); await d.left(-1); await d.u.timeout(d.sid, { round: 1 }); d.model.set({ round: v => { v.ending = { reached: true, id: 'e1' }; } }); await assert.rejects(d.u.advance(d.sid)); assert.match(d.model.calls.at(-1), /沒有人做選擇的這一輪不能結束故事/);
  const e = await duo(); await e.u.choose(e.sid, { index: 0 }); await e.left(-1); await e.u.timeout(e.sid, { round: 1 }); e.model.set({ round: v => { v.state.players = { b: { status: 'dead', cause: '摔落' } }; } }); await assert.rejects(e.u.advance(e.sid)); assert.match(e.model.calls.at(-1), /第二位玩家這一輪不在，他的角色不能死亡/);
});

const kill = (x, cause) => v => { v.state.players = { [x]: { status: 'dead', cause } }; }, pair = async d => { await d.u.choose(d.sid, { index: 0 }); await d.v.choose(d.sid, { index: 0 }); return d.u.advance(d.sid); };
test('死亡，沒有復活環節：不能再選，位置保留；留下來觀戰看得到兩邊，另一位不必再等他', async () => {
  const d = await duo(); d.model.set({ round: kill('b', '為了擋住洪水留在閘門後') }); let st = await pair(d); d.model.set({}); assert.deepEqual(st.fallen.map(x => [x.seat, x.out, x.cause]), [['B', true, '為了擋住洪水留在閘門後']]); assert.deepEqual(st.need, ['A']); assert.equal(st.turn.clock, null); assert.equal(st.status, 'playing'); await assert.rejects(d.v.choose(d.sid, { index: 0 }), /已經死亡/);
  let b = await d.v.fallen(d.sid, { stay: true }); assert.equal(b.fallen[0].stay, true); assert.ok(b.rounds.at(-1).sides.A, '觀戰看得到同伴那邊'); assert.equal(b.rounds.at(-1).decisions.length, 0, '同伴還沒送出的選擇看不到'); await assert.rejects(d.u.fallen(d.sid, { stay: true }), /還在故事裡/);
  await assert.rejects(mk().u.join({ code: 'NOPE' })); st = await d.u.choose(d.sid, { index: 1 }); assert.equal(st.phase, 'settling'); st = await d.u.advance(d.sid); assert.equal(st.round, 3); assert.match(d.model.calls.at(-1), /第二位玩家的角色在第 2 輪死亡：為了擋住洪水/); assert.match(d.model.calls.at(-1), /sides\.b 的 beats 和 choices 填空陣列/); assert.equal(st.fallen[0].stay, true);
  b = await d.v.fallen(d.sid, { stay: false }); assert.equal(b.fallen[0].stay, false); assert.equal(b.players.length, 2, '退出後位置還在'); assert.equal((await d.u.end(d.sid, {})).status, 'completed', '結束不需要已經死亡的人同意');
});
test('死亡的人退出後，位置不能被別人取代', async () => { const d = await duo(); d.model.set({ round: kill('b', '墜海') }); await pair(d); await d.v.fallen(d.sid, { stay: false }); const w = d.sv.forUser('w'), code = (await d.row()).join_code; await assert.rejects(w.join({ code, name: '丙' }), /已經有兩位玩家/); await assert.rejects(w.story(d.sid), /沒有參與/); });
test('死亡，有復活環節：照樣有選項，條件達成就回來', async () => {
  const d = await duo({}, { ...both, story: { revival: '同伴敲響鐘樓的鐘' } }); d.model.set({ round: kill('b', '墜樓') }); let st = await pair(d); assert.equal(st.fallen[0].out, false); assert.deepEqual(st.need, ['A', 'B']); assert.equal(st.rounds.at(-1).sides.B || (await d.v.story(d.sid)).rounds.at(-1).sides.B.choices.length, 3); await assert.rejects(d.v.fallen(d.sid, { stay: true }), /還在故事裡/);
  d.model.set({ round: v => { v.state.players = { b: { status: 'active' } }; } }); st = await pair(d); assert.match(d.model.calls.at(-1), /劇本有復活環節：同伴敲響鐘樓的鐘/); assert.match(d.model.calls.at(-1), /正在等待復活/); assert.deepEqual(st.fallen, []);
});
test('沒有復活環節時不能寫成復活；作者不允許死亡時，玩家的角色也不會死', async () => {
  const d = await duo(); d.model.set({ round: kill('b', '墜海') }); await pair(d); d.model.set({ round: v => { v.state.players = { b: { status: 'active' } }; } }); await d.u.choose(d.sid, { index: 0 }); await assert.rejects(d.u.advance(d.sid)); assert.match(d.model.calls.at(-1), /沒有復活環節，不能恢復/);
  const e = await duo({}, { ...both, story: { death: 'no' } }); assert.ok(!/玩家的角色也可能死亡/.test(e.model.calls.at(-1))); e.model.set({ round: kill('a', 'x') }); await assert.rejects(pair(e)); assert.match(e.model.calls.at(-1), /玩家的角色也不能死亡/);
});
test('兩個人都死亡、或單人死亡而沒有復活環節，故事就在這一輪結束', async () => {
  const d = await duo(); d.model.set({ round: v => { v.state.players = { a: { status: 'dead', cause: '墜海' }, b: { status: 'dead', cause: '墜海' } }; } }); const st = await pair(d); assert.equal(st.status, 'completed'); assert.ok(st.ending.name); assert.match(st.ending.reason, /墜海/);
  const k = mk({}, { random: () => .5 }), id = await script(k.u); let s = await k.u.startStory(id, {}); s = await k.u.advance(s.id); k.model.set({ round: kill('a', '走進火場') }); await k.u.choose(s.id, { index: 0 }); s = await k.u.advance(s.id); assert.equal(s.status, 'completed'); assert.match(s.ending.reason, /走進火場/);
});
test('自己繼續的人死亡後，換成等離開的人回來', async () => { const d = await duo(); await d.miss(); await d.miss(); await d.left(15); await d.u.answerAway(d.sid, { round: 3, answer: 'solo' }); await d.u.choose(d.sid, { index: 0 }); d.model.set({ round: v => { kill('a', '墜海')(v); v.sides.b.choices = ['x1', 'x2', 'x3']; } }); let st = await d.u.advance(d.sid); assert.match(d.model.calls.at(-1), /改成替另一位玩家寫/); assert.deepEqual(st.need, ['B']); assert.equal(st.status, 'playing'); st = await d.v.choose(d.sid, { index: 0 }); assert.equal(st.phase, 'settling'); });
test('以前開始的故事沒有期限資料，用開始的時間補上', async () => { const d = await duo(); await d.store.batch([{ put: 'stories', row: { ...(await d.row()), turn: null, updated_at: '2026-01-01T00:00:00.000Z' } }]); const st = await d.u.timeout(d.sid, { round: 1 }); assert.equal(st.phase, 'settling'); assert.deepEqual(ids(await d.log()), ['A:auto', 'B:auto']); });
test('沒有標出最保守的選項時，用不冒險的行動代替', () => { assert.equal(T.safePick({ choices: ['a', 'b', 'c'], safe: 1 }).text, 'b'); assert.equal(T.safePick({ choices: ['a'], safe: null }).text, T.SAFE); assert.equal(T.safePick(null).idx, -1); });
