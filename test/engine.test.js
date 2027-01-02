const test = require('node:test'), assert = require('node:assert/strict');
globalThis.self = globalThis; const E = globalThis.MeerorEngine = { schema: require('../js/engine/schema.js') }; require('../js/engine/store-browser.js');
const Service = require('../js/engine/service.js'), P = require('../js/engine/params.js'), L = require('../js/engine/llm.js'), I = require('../js/engine/interview.js'), S = E.schema, TH = require('../js/engine/themes.js'), fake = require('./fake-model.js'), openStore = require('../server/store.js');
console.warn = () => {};
const ls = () => { const m = {}; return { getItem: k => m[k] || null, setItem: (k, v) => { m[k] = v; }, removeItem: k => delete m[k] }; };
const stores = { browser: () => E.storeBrowser(ls()), sqlite: () => openStore(':memory:') };
const mk = (over, o = {}) => { const model = fake(over), store = stores[o.store || 'browser'](), svc = Service.create({ store, model, random: o.random || (() => .5), options: { online: true } }); return { model, store, u: svc.forUser('u1'), v: svc.forUser('u2') }; };
async function script(u, o = {}) {
  let s = await u.create({}); await u.patch(s.id, 'basic', { title: '霧城', theme: '懸疑', look: 'case', tags: ['推理'], summary: '簡介' }); await u.patch(s.id, 'world', { background: '永夜的城市', rules: ['不能發出聲音', '沒有魔法'] });
  await u.patch(s.id, 'story', { opening: '在地鐵站醒來', player_a: '記者', player_b: '警察', goal: '離開城市', stages: ['找到燈', '找到出口'], hidden: '城市是一場夢', endings: [{ type: 'success', name: '黎明', condition: '找到出口' }], ...o.story }); await u.patch(s.id, 'interaction', { mode: 'solo', ...o.interaction }); await u.patch(s.id, 'ai', { ...o.ai });
  for (const c of o.characters || [{ name: '老周', personality: '多疑', goal: '找女兒', secret: '他就是兇手' }]) await u.addCharacter(s.id, c); return (await u.generate(s.id)).id;
}
async function play(u, id, d) { const st = await u.startStory(id, d); return u.advance(st.id); }

for (const kind of ['browser', 'sqlite']) test(`分層儲存：只更新一個模組，其他不變（${kind}）`, async () => {
  const { u, v, store } = mk({}, { store: kind }), s = await u.create({}); await u.patch(s.id, 'world', { era: '近未來', rules: 'A\nB\nA' }); const before = JSON.stringify(await store.get('script_story_configs', s.id)); const r = await u.patch(s.id, 'world', { background: '停電' });
  assert.deepEqual(r.world.rules, ['A', 'B']); assert.equal(r.world.era, '近未來'); assert.equal(JSON.stringify(await store.get('script_story_configs', s.id)), before); assert.equal(r.confirmed['world.era'].source, 'user'); assert.equal(r.confirmed['ai.pov'], undefined);
  await assert.rejects(u.patch(s.id, 'pricing', { status: '100' }), /收費/); await assert.rejects(v.get(s.id), /只有作者/); await assert.rejects(v.patch(s.id, 'world', { era: 'x' }), /只有作者/);
  await u.addCharacter(s.id, { name: '甲', bogus: 1 }); assert.equal((await u.get(s.id)).characters.length, 1); await u.remove(s.id); await assert.rejects(u.get(s.id), /找不到/); assert.equal((await store.find('script_characters', { script_id: s.id })).length, 0);
});
test('不合法的值不會被存進去', () => { assert.equal(S.clean(S.field('ai', 'pov'), '第二人稱'), ''); assert.equal(S.clean(S.field('ai', 'pov'), '第一人稱'), 'first'); assert.deepEqual(S.clean(S.field('basic', 'tags'), ['推理', '亂填', '療癒', '推理']), ['推理', '療癒']); assert.equal(S.clean(S.field('basic', 'theme'), '科幻'), '科幻'); assert.equal(S.clean(S.field('basic', 'theme'), ['科幻', '懸疑']), ''); assert.equal(S.clean(S.field('basic', 'theme'), '推理'), ''); assert.equal(S.clean(S.field('basic', 'tags'), TH.TAGS).length, 5); assert.equal(S.clean(S.field('world', 'era'), { a: 1 }), ''); });
test('缺少必填時不能生成；沒有 AI 時不能生成，草稿不變', async () => { const { u, model } = mk(), s = await u.create({}); await assert.rejects(u.generate(s.id), /劇本名稱.*世界背景.*故事起點/); model.set({ ready: false }); await assert.rejects(u.startInterview(s.id, { idea: 'x' }), e => e.code === 'ai_unavailable'); assert.equal((await u.get(s.id)).status, 'editing'); });
test('生成後鎖定，調整時另存新草稿，授權仍可改', async () => {
  const { u } = mk(), id = await script(u); await assert.rejects(u.patch(id, 'world', { era: 'x' }), /不能直接修改/); const n = await u.revise(id); assert.equal(n.status, 'editing'); assert.equal(n.source_id, id); assert.equal(n.characters.length, 1); await u.patch(n.id, 'world', { era: '未來' }); assert.equal((await u.get(id)).world.era, ''); assert.equal((await u.patch(id, 'license', { publication: 'public' })).license.publication, 'public');
});
test('AI 協助只產生提議，採用後才寫入', async () => {
  const { u } = mk(), s = await u.create({}); await u.patch(s.id, 'world', { background: '停電' }); let r = await u.assist(s.id, { module: 'world' }); assert.equal(r.world.era, ''); const g = r.suggestions.find(x => x.field === 'era'); assert.ok(g); assert.ok(!r.suggestions.some(x => x.field === 'background')); r = await u.decide(s.id, g.id, { accept: true }); assert.equal(r.world.era, '建議內容'); assert.equal(r.confirmed['world.era'].source, 'ai_accepted');
  r = await u.decide(s.id, r.suggestions[0].id, { accept: false }); r = await u.assist(s.id, { module: 'characters' }); assert.equal(r.characters.length, 0); r = await u.decide(s.id, r.suggestions.find(x => x.module === 'characters').id, { accept: true }); assert.equal(r.characters[0].name, '林醫師');
});

const idea = '我想做一個兩個陌生人在末日世界相遇的生存故事';
test('訪談：原話核對、推測分開、一次一題、不重複', async () => {
  const { u } = mk({ turn: () => ({ updates: [{ path: 'story.bond', value: '陌生人', quote: '兩個陌生人' }, { path: 'interaction.mode', value: 'duo', quote: '兩個' }, { path: 'world.background', value: '病毒外洩之後，倖存者躲進地下城，靠配給維生，沒有人知道地面變成什麼樣子', quote: '末日世界' }, { path: 'story.goal', value: '找到妹妹', quote: '找到妹妹' }], guesses: [{ path: 'basic.style', value: '壓抑', reason: '末日' }], reply: '很有畫面。', question: { path: 'story.bond', text: '他們是什麼關係？為什麼相遇？', options: [] } }) });
  const s = await u.create({}); let v = await u.startInterview(s.id, { idea }); const f = v.facts.map(x => x.path), g = v.guesses.map(x => x.path);
  assert.deepEqual(f.sort(), ['interaction.mode', 'story.bond']); assert.ok(g.includes('world.background'), '比原話多出太多的內容是推測'); assert.ok(g.includes('story.goal'), '沒說過的話是推測'); assert.ok(g.includes('basic.style'));
  assert.notEqual(v.question.path, 'story.bond', '已經知道的不再問'); assert.equal((v.question.text.match(/？/g) || []).length, 1); assert.ok(v.todo.some(x => x.path === 'story.death'), '末日題材會問死亡');
  assert.equal((await u.get(s.id)).story.bond, '', '確認前不寫入劇本');
});
test('訪談：依主題與標籤調整順序，單人不問雙人題', () => {
  const p = ([g, ...tags], m) => I.plan({ facts: { 'basic.theme': { value: TH.themeOf(g) ? g : '其它', quote: '' }, 'basic.tags': { value: TH.themeOf(g) ? tags : [g, ...tags], quote: '' }, ...(m ? { 'interaction.mode': { value: m } } : {}) }, skipped: [], asked: [] }); assert.ok(p(['推理']).indexOf('story.hidden') < 5); assert.ok(!p(['日常']).includes('story.conflict')); assert.ok(!p(['推理'], 'solo').includes('story.bond')); assert.ok(p(['魔幻']).indexOf('world.rules') < p(['療癒']).length); });
test('訪談：修改舊回答會撤回相關設定；AI 失敗可以重試；跳過、整理與逐項確認', async () => {
  let n = 0; const { u, model } = mk(), turn = p => /修改了先前/.test(p) ? { updates: [{ path: 'story.player_a', value: '醫生', quote: '醫生' }], reply: '改好了' } : ++n === 1 ? { updates: [], reply: '好', question: { path: 'story.player_a', text: '你是誰' } } : { updates: [{ path: 'story.player_a', value: '記者', quote: '記者' }, { path: 'characters.老周.identity', value: '站長', quote: '站長老周' }], reply: '好' };
  model.set({ turn }); const s = await u.create({}); let v = await u.startInterview(s.id, { idea }); model.set({ fail: () => L.fail('upstream') }); await assert.rejects(u.answer(s.id, { text: '主角是記者，還有站長老周' })); assert.equal((await u.interview(s.id)).waiting, true); await assert.rejects(u.answer(s.id, { text: '再說一句' }), /先再試一次/);
  model.set({ turn }); v = await u.answer(s.id, {}); assert.equal(v.facts.find(x => x.path === 'story.player_a').text, '記者'); v = await u.editAnswer(s.id, 3, { text: '主角是醫生' }); assert.equal(v.facts.find(x => x.path === 'story.player_a').text, '醫生'); assert.ok(!v.facts.some(x => x.path.startsWith('characters.')));
  const q = v.question.path; v = await u.skip(s.id); assert.notEqual(v.question.path, q); assert.ok(!v.todo.some(x => x.path === q)); v = await u.finishInterview(s.id); assert.equal(v.status, 'review'); assert.ok(v.guesses.some(x => x.path === 'basic.title')); assert.equal((await u.get(s.id)).basic.title, '');
  const r = await u.applyInterview(s.id, { items: [{ path: 'story.player_a' }, { path: 'basic.title', value: '我取的名字' }, { path: 'ai.pov' }] }); assert.equal(r.story.player_a, '醫生'); assert.equal(r.confirmed['story.player_a'].source, 'interview'); assert.equal(r.confirmed['basic.title'].source, 'user'); assert.equal(r.confirmed['ai.pov'].source, 'ai_accepted'); assert.equal(r.world.background, '', '沒有確認的不寫入');
});

test('敘事設定：每個選項都改變生成參數', () => {
  const base = S.blank('ai'), key = a => JSON.stringify(P.build(a, {})); Object.entries(S.MODULES.ai.fields).forEach(([k, d]) => { const l = d.options.map(o => key({ ...base, [k]: o[0] })); assert.equal(new Set(l).size, l.length, k); });
  const hit = lv => { const p = P.build({ ...base, randomness: lv }, {}); let n = 0, i = 0; const r = () => ((i = (i * 9301 + 49297) % 233280) / 233280); for (let j = 0; j < 2000; j++) if (P.roll(p, r).event) n++; return n / 2000; }; assert.ok(hit('low') < .12 && hit('high') > .4);
});
test('每一輪都用劇本當下的設定，輸出不符會被退回重寫', async () => {
  const { u, model } = mk({}, {}), id = await script(u, { ai: { pov: 'first', length: 'short', autonomy: 'high', style: 'dialogue' } }); let st = await play(u, id); const p = model.calls.at(-1); assert.match(p, /第一人稱/); assert.match(p, /合計 80 到 200 個/); assert.match(p, /至少要有一位/); assert.equal(st.rounds[0].params.pov, 'first'); assert.equal(st.rounds[0].moves.length, 1);
  const n = model.calls.length; let bad = true; model.set({ round: v => { if (bad) { bad = false; v.beats = [{ who: 'narrator', text: '你' + '字'.repeat(100) }]; } } }); await u.choose(st.id, { index: 0 }); st = await u.advance(st.id); assert.equal(st.round, 2); assert.equal(model.calls.length, n + 2); assert.match(model.calls.at(-1), /旁白不能用「你」/);
});
const rejects = (name, o, round, msg) => test('拒絕：' + name, async () => { const { u, model } = mk({}, { random: () => .5 }), id = await script(u, o); let st = await play(u, id); await u.choose(st.id, { index: 1 }); model.set({ round }); await assert.rejects(u.advance(st.id), e => e.code === 'bad_output'); const x = await u.story(st.id); assert.equal(x.round, 1); assert.equal(x.phase, 'settling'); assert.match(model.calls.at(-1), msg); model.set({}); assert.equal((await u.advance(st.id)).round, 2, '重試後接續'); });
rejects('違反世界規則', {}, v => { v.rule_check[0].ok = false; }, /違反世界規則：不能發出聲音/);
rejects('沒有逐條檢查規則', {}, v => { v.rule_check.pop(); }, /缺少第 2 條/);
rejects('不允許死亡卻寫死角色', { story: { death: 'no' } }, v => { v.state.characters = [{ name: '老周', status: 'dead' }]; }, /不允許角色死亡/);
rejects('選項不是三個', {}, v => { v.choices = ['a', 'a', 'b']; }, /三個不同的行動/);
rejects('不存在的結局', {}, v => { v.ending = { reached: true, id: 'zzz' }; }, /ending\.id/);
rejects('低自主性卻主動行動', { ai: { autonomy: 'low' } }, v => { v.npc_moves = [{ name: '老周', action: 'x', motive: 'y' }]; }, /npc_moves 必須是空陣列/);
rejects('嚴格依照劇本卻新增角色', { ai: { freedom: 'strict' } }, v => { v.new_characters = [{ name: '路人' }]; }, /不能新增角色/);
test('角色死亡後不能再行動', async () => { const { u, model } = mk({ round: v => { v.state.characters = [{ name: '老周', status: 'dead' }]; } }), id = await script(u); const st = await play(u, id); model.set({ round: v => { v.beats.push({ who: '老周', text: '我回來了' }); } }); await u.choose(st.id, { index: 0 }); await assert.rejects(u.advance(st.id)); assert.match(model.calls.at(-1), /已經死亡/); });

test('雙方決策：兩人都選完才結算，選擇在結算前保密', async () => {
  const { u, v, model } = mk(), id = await script(u, { interaction: { mode: 'duo', decision: 'both' } }); let st = await u.startStory(id, { link: 'online', name: '甲' }); assert.equal(st.phase, 'waiting'); await assert.rejects(v.story(st.id), /沒有參與/); let b = await v.join({ code: st.join_code, name: '乙' }); assert.equal(b.phase, 'settling'); await u.advance(st.id); const n = model.calls.length;
  st = await u.choose(st.id, { text: '大喊一聲' }); assert.equal(st.phase, 'choosing'); await u.advance(st.id); assert.equal(model.calls.length, n, '缺一位不呼叫 AI'); b = await v.story(st.id); assert.deepEqual(b.chosen, ['A']); assert.equal(b.rounds[0].decisions.length, 0); assert.ok(!b.rounds[0].sides.A && /^西/.test(b.rounds[0].sides.B.facing), '只看得到自己那邊'); assert.equal(b.state.place, '西區'); await assert.rejects(u.choose(st.id, { seat: 'B', index: 0 }), /不能替/); await assert.rejects(u.choose(st.id, { index: 1 }), /已經選好/);
  b = await v.choose(st.id, { index: 2 }); assert.equal(b.phase, 'settling'); const [x, y] = await Promise.allSettled([u.advance(st.id), v.advance(st.id)]); assert.equal([x, y].filter(r => r.status === 'fulfilled').length >= 1, true); assert.equal(model.calls.length, n + 1, '同時結算只呼叫一次'); assert.match(model.calls.at(-1), /大喊一聲（自訂行動）/); assert.match(model.calls.at(-1), /停下來聽/); st = await u.story(st.id); assert.equal(st.round, 2); assert.equal(st.rounds[0].decisions.length, 2);
  await u.end(st.id, {}); assert.equal((await u.story(st.id)).status, 'playing', '一方同意不會結束'); assert.equal((await v.end(st.id, {})).status, 'completed');
});
test('逾時：連線時由伺服器判斷時間到了才往下走，沒選的人由 AI 選最保守的；對方的內容結算後才看得到', async () => {
  const { u, v, model, store } = mk(), id = await script(u, { interaction: { mode: 'duo', decision: 'both' } }); let st = await u.startStory(id, { link: 'online', name: '甲' }); await v.join({ code: st.join_code, name: '乙' }); await u.advance(st.id); await u.choose(st.id, { index: 0 }); await assert.rejects(u.timeout(st.id, { round: 1 }), /還沒到/);
  await store.batch([{ put: 'stories', row: { ...(await store.get('stories', st.id)), turn: { ...(await store.get('stories', st.id)).turn, clock: { ...(await store.get('stories', st.id)).turn.clock, ends_at: '2026-01-01T00:00:00.000Z' } } } }]); st = await u.timeout(st.id, { round: 1 }); assert.equal(st.phase, 'settling'); assert.ok(st.rounds[0].sides.B); st = await u.advance(st.id); assert.equal(st.round, 2); assert.match(model.calls.at(-1), /第二位玩家：西停下來聽（沒有回應，由 AI 代選）/); assert.deepEqual(st.rounds[0].decisions.map(d => d.kind), ['ai', 'auto']); assert.ok(!st.rounds[1].sides.B);
});
rejects('雙人少了一邊的選項', { interaction: { mode: 'duo', decision: 'one', decider: 'A' } }, v => { v.sides.a.choices = ['x']; }, /sides\.a\.choices/);
test('單方決策：只等指定的玩家', async () => { const { u } = mk(), id = await script(u, { interaction: { mode: 'duo', decision: 'one', decider: 'B' } }); let st = await play(u, id); assert.deepEqual(st.need, ['B']); await assert.rejects(u.choose(st.id, { seat: 'A', index: 0 }), /另一位/); st = await u.choose(st.id, { seat: 'B', index: 0 }); assert.equal(st.phase, 'settling'); });
test('長篇：提示詞不會無限成長，重要事件留著，劇本不被改寫', async () => {
  const { u, model, store } = mk({ round: (v, p) => { if (/這是第 2 輪/.test(p)) v.events = [{ summary: '玩家答應老周不說出鑰匙的秘密', importance: 3 }]; } }), id = await script(u), before = JSON.stringify(await u.get(id)); let st = await play(u, id); const size = {};
  for (let i = 2; i <= 40; i++) { await u.choose(st.id, { index: i % 3 }); st = await u.advance(st.id); size[i] = model.calls.at(-1).length; } assert.equal(st.round, 40); assert.ok(size[40] < size[10] * 1.2, `${size[10]} → ${size[40]}`); assert.match(model.calls.at(-1), /鑰匙的秘密/); assert.match(model.calls.at(-1), /較早的摘要：他們一路走到/);
  assert.equal(JSON.stringify(await u.get(id)), before); assert.equal((await store.find('decision_log', { story_id: st.id })).length, 39); assert.equal((await store.find('event_log', { story_id: st.id })).length, 40);
});
test('走到結局，平均輪數，玩家看不到秘密', async () => {
  const { u, v, model } = mk({ round: x => { x.state.characters = [{ name: '老周', attitude: '友善' }]; } }), id = await script(u); let st = await play(u, id); assert.ok(!/兇手|一場夢|找到出口/.test(JSON.stringify(st))); model.set({ round: x => { x.ending = { reached: true, id: 'e1', reason: '走出去了' }; x.choices = []; } }); await u.choose(st.id, { index: 0 }); st = await u.advance(st.id); assert.equal(st.status, 'completed'); assert.equal(st.ending.name, '黎明'); await assert.rejects(u.choose(st.id, { index: 0 }), /不能選擇/);
  assert.deepEqual((await u.stories(id)).stats, { finished: 1, avg_rounds: 2 }); await assert.rejects(v.publicView(id), /沒有公開/); await assert.rejects(v.startStory(id, {}), /體驗授權/); await u.patch(id, 'license', { publication: 'public' }); const pub = JSON.stringify(await v.publicView(id)); assert.ok(!/兇手|一場夢|找到出口/.test(pub)); await v.startStory(id, {});
});
test('衍生：核心世界觀由原作帶入，不能衍生時拒絕', async () => { const { u, v, model } = mk(), id = await script(u); await u.patch(id, 'license', { publication: 'public', license_policy: 'no_derive' }); await assert.rejects(v.create({ parent: { id, title: '霧城' } }), /不允許衍生/); await u.patch(id, 'license', { license_policy: 'derive_public' }); const d = await v.create({ parent: { id, title: '假名', canon: '亂改世界觀', theme: '懸疑', tags: ['推理'], mode: 'solo' } }); assert.match(d.canon, /永夜的城市/); assert.ok(!/亂改|兇手|一場夢/.test(d.canon)); assert.equal(d.parent_title, '霧城'); await v.startInterview(d.id, { idea: '換成十年後' }); assert.match(model.calls.at(-1), /衍生作品/); });

test('沒有總輪數限制：第 200 輪仍照常推進，提示詞不要求收尾', () => {
  const T = require('../js/engine/story.js'), P = require('../js/engine/params.js'), Sc = require('../js/engine/schema.js'), s = { canon: '', characters: [] }; Object.entries(Sc.MODULES).forEach(([m, M]) => { if (!M.many) s[m] = Sc.blank(m); });
  Object.assign(s.story, { opening: 'o', player_a: 'a', goal: 'g' }); const text = T.prompt({ script: s, blueprint: null, story: { mode: 'solo', round: 199 }, state: { ...T.init(s), summary: '' }, rounds: [], events: [], decisions: [], dice: {}, params: P.build(s.ai, { duo: false }) });
  assert.match(text, /第 200 輪/); assert.match(text, /沒有總輪數限制/); assert.doesNotMatch(text, /[第每]\s*\d*\s*幕/);
});

test('故事裡的玩家名字和暱稱用同一條長度規則', async () => {
  const { u, v } = mk(), id = await script(u, { interaction: { mode: 'duo', decision: 'both' } });
  await assert.rejects(u.startStory(id, { link: 'local', name: '六個中文字喔' }), /名字太長/); await assert.rejects(u.startStory(id, { link: 'local', name: '甲', name_b: 'abcdefghijk' }), /名字太長/);
  const st = await u.startStory(id, { link: 'online', name: '五個中文字' }); assert.equal(st.players[0].name, '五個中文字'); await assert.rejects(v.join({ code: st.join_code, name: '六個中文字喔' }), /名字太長/); assert.equal((await v.join({ code: st.join_code, name: '' })).players[1].name, '第二位玩家');
});
