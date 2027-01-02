/* 內建劇本與 AI 劇本同一種玩法：兩人各自的處境與選項、三個 AI 選項加自訂、失敗可以重試、沒有 AI 時不開始。跑的是瀏覽器用的模擬後端 */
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
    const r = await E.story.run(E.llm.local(api.win), { script: t.script, blueprint: t.blueprint, story: { mode: t.script.interaction.mode, round: 0 }, state: E.story.init(t.script), rounds: [], events: [], decisions: [] }); (r.round.sides ? [r.round.sides.A, r.round.sides.B] : [r.round]).forEach(x => assert.equal(x.choices.length, 3, w.id));
    const pub = JSON.stringify(await api.scripts.story(w.id)); assert.ok(!('nodes' in await api.scripts.story(w.id))); if (t.script.story.hidden) assert.ok(!pub.includes(t.script.story.hidden)); t.script.story.endings.forEach(e => assert.ok(!pub.includes(e.condition), w.id)); t.script.characters.forEach(c => assert.ok(!pub.includes(c.secret), w.id));
  }
});
test('雙人：各自的處境與選項，選完才看得到同伴那邊；兩邊的選擇都交給 AI', async () => {
  const model = fake(), api = boot(model, {}, 0.99), x = await duo(api, 's1'); assert.equal(x.story.now, null); const n = await api.rooms.advance(x.id); assert.equal(n.id, 'r1'); assert.equal(n.choices.length, 3); assert.match(n.facing, /^東/); assert.ok(n.choices.every(c => /^東/.test(c.t))); assert.ok(!/西/.test(JSON.stringify(n)), '還沒選之前看不到同伴的處境'); assert.equal(n.state.place, '東區'); await api.rooms.sync(x.id, 'r1');
  await assert.rejects(api.rooms.choose(x.id, 'r1', {}), /請選一個/); const c = await api.rooms.choose(x.id, 'r1', { text: '把車票撕成兩半' }), o = c.others[0]; assert.match(o.t, /^西/); assert.match(o.facing, /^西/); assert.match(o.lines[0].t, /西/); assert.equal(c.rule, '');
  await assert.rejects(api.rooms.choose(x.id, 'r1', { index: 0 }), /已經結束/); assert.equal((await api.rooms.advance(x.id)).round, 2); const p = model.calls.at(-1); assert.match(p, /把車票撕成兩半（自訂行動）/); assert.ok(p.includes('第二位玩家：' + o.t)); assert.match(p, /不能只採用其中一方/); assert.match(p, /（第二位玩家那邊）/); assert.match(p, /第二位玩家：在西區/); assert.doesNotMatch(p, /折衷|投票/); assert.equal(model.calls.length, 2, '一輪只呼叫一次');
});
test('AI 失敗時選擇保留，離開後回來也能接著寫；同時呼叫只寫一次', async () => {
  const model = fake(), ls = {}, api = boot(model, ls), x = await duo(api, 's2'); await api.rooms.advance(x.id); const c = await api.rooms.choose(x.id, 'r1', { text: '檢查時鐘' }); await api.rooms.saveProgress(x.id, { picks: [{ me: -1, mine: '檢查時鐘', others: c.others, decided: null, rule: c.rule, texts: [] }], log: [] });
  model.set({ fail: () => Object.assign(new Error('x'), { code: 'rate_limited' }) }); await assert.rejects(api.rooms.advance(x.id), /上限/); await api.rooms.leave(x.id); model.set({});
  const back = boot(model, ls), id = (await back.home.continueStories()).find(s => s.script === 's2').id, y = await back.rooms.solo('s2', id); assert.equal(y.story.now, null); const k = model.calls.length, [a, b] = await Promise.all([back.rooms.advance(y.id), back.rooms.advance(y.id)]); assert.equal(a.round, 2); assert.equal(b.round, 2); assert.equal(model.calls.length, k + 1); assert.match(model.calls.at(-1), /檢查時鐘（自訂行動）/);
});
test('逾時由 AI 選最保守的行動；作者設定只由一方選時另一方不能選', async () => {
  const api = boot(fake()); await api.scripts.update('w1', { tale: { decision: 'one', decider: 'B', opening: '新的開場' } }); assert.equal((await api.scripts.story('w1')).opening, '新的開場'); assert.equal((await api.scripts.story('w1')).decision, 'one');
  const x = await api.rooms.solo('w1'); assert.deepEqual(plain(x.need), ['B']); await api.rooms.advance(x.id); await assert.rejects(api.rooms.choose(x.id, 'r1', { index: 0 }), /由同伴/); let got = null; api.realtime.subscribe('room:' + x.id, e => { if (e.type === 'timeout') got = e; }); await api.rooms.sync(x.id, 'r1'); await until(() => got); assert.equal(got.quiet, true); assert.equal(got.me, null); assert.equal((await api.rooms.advance(x.id)).round, 2);
  const model = fake(), q = boot(model, {}, 0.5, true), y = await duo(q, 's4'), once = async r => { let t = null; const off = q.realtime.subscribe('room:' + y.id, e => { if (e.type === 'timeout') t = e; }); await q.rooms.sync(y.id, r); await until(() => t); off(); return t; };
  await q.rooms.advance(y.id); let t = await once('r1'); assert.equal(t.mine.auto, true); assert.equal(t.mine.t, '東停下來聽'); assert.ok(t.others[0].t); assert.ok(!t.others[0].auto); assert.match(t.rule, /AI 替你選了最保守/); await q.rooms.advance(y.id); assert.match(model.calls.at(-1), /第一位玩家：東停下來聽（沒有回應，由 AI 代選）/);
  await q.rooms.simulateIdle(y.id); t = await once('r2'); assert.equal(t.others[0].auto, true); assert.equal(t.others[0].t, '西停下來聽'); await q.rooms.advance(y.id); assert.match(model.calls.at(-1), /第一位玩家、第二位玩家這一輪沒有回應[^。]*。[^。]*重大/); assert.ok(!('setTwin' in q.rooms));
});
test('沒有接上 AI：不能開始並說明原因，大廳、介紹與等待畫面照常', async () => {
  const api = boot(null); assert.equal((await api.rooms.ai()).ready, false); await assert.rejects(api.rooms.solo('s6'), /沒有接上 AI/); await assert.rejects(api.rooms.enter('MIST01', 'spectator'), /沒有接上 AI/); assert.ok((await api.rooms.list('public')).length); assert.ok((await api.scripts.story('s1')).goal); assert.equal((await api.rooms.create('s1', 'private')).status, 'waiting');
});
test('觀戰看得到兩邊的劇情，決定後才看得到選擇；回來沿用劇情', async () => {
  const api = boot(fake()), x = await api.rooms.enter('MAIL10', 'spectator'), n = await api.rooms.advance(x.id); assert.equal(n.groups.length, 2); assert.equal(n.lines.filter(l => l.who === 'side').length, 2); let d = null; api.realtime.subscribe('room:MAIL10', e => { if (e.type === 'decided') d = e; }); await api.rooms.sync('MAIL10', 'r1'); await until(() => d); assert.equal(d.picks.length, 2); assert.match(d.picks[1].t, /^西/); assert.equal((await api.rooms.advance('MAIL10')).round, 2); await api.rooms.leave('MAIL10'); assert.equal((await api.rooms.enter('MAIL10', 'spectator')).round, 2);
});
test('以前固定分支的進度：劇情與選擇都保留，由 AI 接著寫', async () => {
  const model = fake(), ls = {}, a = boot(model, ls); await a.auth.login({ email: 'x@y' }); const key = Object.keys(ls).find(k => /"progress"/.test(ls[k])), db = JSON.parse(ls[key]), t = ['流星', '晚餐'];
  db.progress = { psX: { script: 's1', with: '思妤', node: 'a2', at: '2026-12-29T12:00:00Z', picks: [{ me: 0, others: [{ name: '思妤', role: '觀測員', idx: 1 }], decided: 1, rule: '意見不同', texts: t }], log: [{ cls: 'host', t: '啟航了。' }, { cls: '', who: '思妤・觀測員', t: '你先說。' }, { cls: 'me', who: '你・領航員', t: '流星' }, { cls: '', who: '思妤・觀測員', t: '晚餐' }, { cls: 'sys', t: '意見不同，這一輪由思妤決定（兩人輪流）：晚餐' }, { cls: 'host', t: '舊的下一段' }] } }; ls[key] = JSON.stringify(db);
  const b = boot(model, ls), l = await b.home.continueStories(); assert.equal(l[0].round, 2); const x = await b.rooms.solo('s1', 'psX'); assert.equal(x.story.now, null); assert.equal(x.progress.log.length, 5); assert.equal((await b.rooms.advance(x.id)).round, 2); const p = model.calls.at(-1); assert.match(p, /啟航了/); assert.match(p, /第一位玩家：流星/); assert.match(p, /第二位玩家：晚餐/);
});
test('這次改版前進行到一半的雙人故事：還沒分開的那一輪照舊選，下一輪開始各自有處境', async () => {
  const model = fake(), ls = {}, a = boot(model, ls); await a.auth.login({ email: 'x@y' }); const key = Object.keys(ls).find(k => /"progress"/.test(ls[k])), id = Object.keys(JSON.parse(ls[key]).progress).find(k => JSON.parse(ls[key]).progress[k].script === 's1'); assert.ok(id);
  const x = await a.rooms.solo('s1', id); assert.equal(x.story.now.choices.length, 3); assert.equal(x.story.now.asking, true); const c = await a.rooms.choose(x.id, x.story.now.id, { index: 1 }); assert.ok(c.others[0].t); const n = await a.rooms.advance(x.id); assert.equal(n.round, 3); assert.match(n.facing, /^東/);
});
test('兩人分開時各看各的背景，留在原地的不換圖；會合後回到共同那一張', async () => {
  const F = { scene_change: true, category: 'nature', subcategory: 'forest', time_of_day: 'night', weather: 'foggy', mood: ['mysterious'] }, B = { ...F, subcategory: 'beach', time_of_day: 'dawn', weather: '', mood: ['calm'] }; let b = null, main = F; const model = fake({ round: v => { v.scene = main; v.sides.b.scene = b; } }), api = boot(model), x = await duo(api, 's1'), go = async r => { const n = r > 1 ? (await api.rooms.choose(x.id, 'r' + (r - 1), { index: 0 }), await api.rooms.advance(x.id)) : await api.rooms.advance(x.id); return n; };
  await go(1); main = B; b = { ...F, scene_change: false }; await go(2); assert.match(model.calls.at(-1), /目前的背景/); b = { ...F, scene_change: false }; main = { ...B, scene_change: false }; await go(3); assert.match(model.calls.at(-1), /第二位玩家那邊目前的背景：nature\/forest/); b = null; await go(4); await go(5); assert.doesNotMatch(model.calls.at(-1), /第二位玩家那邊目前的背景/);
});

test('房間的狀態與筆記：只看得到自己這邊；重新整理後還在；重玩從頭開始；筆記不進提示詞；故事刪除時一起刪除', async () => {
  const no = (p, n, of) => +(new RegExp(`\\[(\\d+)\\] ${n}${of ? `（${of}）` : ''}＝`).exec(p) || [])[1], model = fake({ round: (v, p) => ({ ...v, tracks: [{ n: no(p, '列車能源'), to: 60, why: '開燈', e: 1 }, { n: no(p, '信任', '第二位玩家對第一位玩家'), to: 40, why: '同伴先開口', e: 1 }], info: [{ cat: 'clue', title: '第二道光', body: '跟在列車後面', status: 'guess', to: ['B'], e: 1 }] }) }), ls = {}, api = boot(model, ls), x = await duo(api, 's1'), sid = x.story_id;
  assert.ok(!/星星/.test(JSON.stringify(x.book)), '未解鎖的內容不交給畫面'); assert.equal(x.book.locked, 1); const N = api.notes.of(sid), a = await N.create({ title: '暗號', content: '獨角鯨' }); await N.create({ kind: 'shared', content: '獨角鯨共同' }); assert.equal((await N.list()).together, true); assert.equal((await N.share(a.note_id, { visibility: 'partner', edit: true })).collaboration_permission, 'edit');
  await api.rooms.advance(x.id); await api.rooms.choose(x.id, 'r1', { index: 0 }); const n = await api.rooms.advance(x.id), v = t => n.book.tracks.find(k => k.name === t); assert.equal(v('列車能源').value, 60); assert.equal(v('信任').value, 30, '同伴對我的信任不會顯示，也不會混進我對同伴的'); assert.ok(!/第二道光|同伴先開口/.test(JSON.stringify(n.book))); assert.ok(!JSON.stringify(model.calls).includes('獨角鯨'));
  await api.rooms.saveProgress(x.id, { picks: [{ me: 0, mine: 'a', others: [], decided: null, rule: '', texts: ['a'] }], log: [{ cls: 'host', t: 'x' }] }); const back = boot(model, ls), y = await back.rooms.solo('s1', sid); assert.equal(y.book.tracks.find(k => k.name === '列車能源').value, 60); assert.equal((await back.notes.of(sid).list()).mine[0].content, '獨角鯨');
  const again = await duo(back, 's1'); assert.equal(again.book.tracks.find(k => k.name === '列車能源').value, 70); assert.equal((await back.notes.of(again.story_id).list()).mine.length, 0);
  await back.rooms.finish(y.id, 'ending', { log: [{ cls: 'host', t: 'x' }], rounds: [], picks: [], end: '完' }); await back.rooms.leave(y.id); assert.equal((await back.notes.of(sid).list()).mine.length, 1); await back.stories.discard(sid); await until(async () => !Object.keys(JSON.parse(ls['meeror.studio.v1']).private_notes).length); await assert.rejects(back.notes.of(sid).list());
});

/* ---------- 《滿水位之前》：設定寫滿的內建劇本 ---------- */
const OF = api => { const D = api.win.MOCK_DATA, w = D.scripts.find(x => x.id === 's8'); return { D, w, t: api.win.MOCK_TALES.make(w, null, D.sceneLibrary[0]) }; };
test('設定寫滿的內建劇本：角色的每一欄、追蹤項目與資訊都用得到，沒有被截斷', () => {
  const api = boot(fake()), { w, t } = OF(api), E = api.win.MeerorEngine, S = E.schema, s = t.script; assert.equal(s.world.limits.length, 2); assert.equal(s.story.betrayal, 'yes'); assert.equal(s.story.leave, 'yes'); assert.equal(s.basic.duration, 'long'); assert.equal(s.interaction.think_seconds, '120');
  assert.equal(s.characters.length, 9); s.characters.forEach(c => Object.keys(S.MODULES.characters.fields).forEach(k => assert.ok(c[k], c.name + ' ' + k))); assert.equal(s.tracks.length, 17); assert.equal(s.infos.length, 20); assert.equal(s.story.endings.length, 8);
  const full = (v, max, at) => assert.ok(!max || v.length < max, `${at} 可能被截斷`), mod = (m, o, at) => Object.entries(S.MODULES[m].fields).forEach(([k, d]) => [].concat(o[k] || []).forEach(v => typeof v === 'string' && full(v, d.max, at + k)));
  ['basic', 'world', 'story'].forEach(m => mod(m, s[m], m + '.')); s.characters.forEach(c => mod('characters', c, c.name + '.')); s.tracks.forEach(d => { full(d.rule, 160, d.name); assert.equal(E.tracks.problem(plain(d), []), '', d.name); }); s.infos.forEach(i => full(i.body, 200, i.title));
  assert.equal(w.cover, 'SC002'); s.world.rules.concat(s.world.limits).forEach(r => assert.ok(!r.includes('；'), '規則會用「；」接起來顯示'));
});
test('設定寫滿的內建劇本：卡片、介紹與開局都不劇透，主持方式只交給 AI', async () => {
  const model = fake(), api = boot(model), { t } = OF(api), pub = JSON.stringify([await api.scripts.get('s8'), await api.scripts.story('s8')]);
  ['卷宗', '周思', '檔案', '假話', '剪斷', '麻繩', '低街十二號', '母子', '119.', '22:08', '22:31', '第 38 次', '第 45 次', '主持方式', '紙背'].concat(t.script.story.endings.map(e => e.name).filter(x => x.length > 3)).forEach(x => assert.ok(!pub.includes(x), '介紹露出「' + x + '」')); t.script.characters.forEach(c => ['background', 'abilities', 'goal', 'relations'].forEach(k => assert.ok(!pub.includes(c[k]), c.name + k)));
  const x = await duo(api, 's8'), me = JSON.stringify(x); assert.equal(x.book.locked, 14, '還沒解鎖的只算數量'); assert.ok(me.includes('你瞞著的事：水位')); ['你瞞著的事：廣播', '卷宗', '周思', '剪斷', '柯守正的戒心', '跟著柯守正的人', '讀的人', '主持方式'].forEach(k => assert.ok(!me.includes(k), '開局露出「' + k + '」'));
  await api.rooms.advance(x.id); const p = model.calls.at(-1); assert.match(p, /主持方式/); assert.match(p, /押注：/); assert.match(p, /推測：水位過了 80 格/); assert.match(p, /各押一句話/);
});
test('設定寫滿的內建劇本：押注與推測只有自己看得到；水滿以後歸零、進入下一次循環，離場的角色會回來', async () => {
  const no = (p, n, of) => +(new RegExp(`\\[(\\d+)\\] ${n}${of ? `（${of}）` : ''}＝`).exec(p) || [])[1], A = '第一位玩家', B = '第二位玩家'; let n = 0;
  const model = fake({ round: (v, p) => { n++; const set = (name, to, of) => ({ n: no(p, name, of), to, why: '剛才發生的事', e: 1 });
    if (n === 2) v.tracks = [set('水位', 95), set('我押的那句話', { '六支喇叭': '東這邊押的話' }, A), set('我押的那句話', { '六支喇叭': '西這邊押的話' }, B), set('追問', 1, A), set('口供背面的推測', { '第 41 次': '東這邊的推測' }, A)], v.state.characters = [{ name: '江渡', status: 'left' }];
    if (n === 3) v.tracks = [set('水位', 0), set('第幾次循環', 42)], v.state.characters = [{ name: '江渡', status: 'active' }]; return v; } }), api = boot(model), x = await duo(api, 's8'), go = async r => { if (r > 1) await api.rooms.choose(x.id, 'r' + (r - 1), { index: 0 }); return api.rooms.advance(x.id); }, val = (b, k) => b.tracks.filter(t => t.name === k).map(t => t.value);
  await go(1); let y = await go(2); assert.deepEqual(plain(val(y.book, '水位')), [95]); assert.deepEqual(plain(val(y.book, '我押的那句話')), [{ '六支喇叭': '東這邊押的話' }]); assert.ok(JSON.stringify(y.book).includes('東這邊的推測')); assert.ok(!JSON.stringify(y.book).includes('西這邊押的話'), '同伴押什麼不會先看到'); assert.ok(val(y.book, '追問').includes(1));
  y = await go(3); assert.match(model.calls.at(-1), /江渡：已離場/); assert.deepEqual(plain([val(y.book, '水位'), val(y.book, '第幾次循環')]), [[0], [42]], '水滿以後一次歸零'); assert.ok(JSON.stringify(y.book).includes('東這邊的推測'), '推測留到下一次循環');
  await go(4); assert.match(model.calls.at(-1), /江渡：活動中/);
});
