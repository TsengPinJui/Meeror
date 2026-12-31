/* Persona 每日整理與理想型魔法棒。模型用固定回覆代替，只測規則 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const R = require('../js/engine/social.js'), PA = require('../js/engine/persona-ai.js'), { ask } = require('../js/engine/llm.js'), openStore = require('../server/store.js'), Social = require('../server/social.js');
const DAY = 864e5, fill = (vals, priv = {}, o = {}) => ({ desc: '我喜歡安靜思考。', traits: [], fields: Object.entries(vals).map(([id, value]) => ({ id, value, priv: priv[id] || R.PERSONA_FIELDS.find(f => f.id === id).priv })), ...o });
/* 2027-01-01 12:00（台北） */
function setup() {
  let t = Date.parse('2027-01-01T04:00:00Z'), n = 0; const store = openStore(':memory:'), s = { reply: null, seen: '', ready: true, calls: 0, hook: null }; ['a', 'b'].forEach(u => store.users.add(u, 'h' + u));
  const model = { ready: async () => ({ ready: s.ready }), complete: async o => { s.calls++; s.seen = o.prompt; if (s.hook) await s.hook(); return JSON.stringify(s.reply); } };
  return Object.assign(s, { store, ...Social.create({ store, model, clock: () => t + n++ }), to: iso => { t = Date.parse(iso); } });
}
const item = (content, quote, kind = 'said') => ({ content, quote, kind });
test('每日整理：過了當地 0 點才跑、一天一次、只用本人說的話', async () => {
  const s = setup(), { api, system } = s; await api.savePersona('a', fill({ city: '台中', weight: '68', interests: '登山' })); const me = await system.openRoom('a', 'a'), h = await system.openRoom('a', 'b');
  await api.send('a', me, { content: { text: '我最近迷上做陶藝' } }); await system.twinPost('a', me, 'Twin 自己說的話'); await system.twinPost('a', h, '代聊說的話'); await api.saveTwin('b', { autoChat: false, memory: false }); await api.mode('b', h, { mode: 'takeover' }); await api.send('b', h, { content: { text: '對方說的話' } });
  s.reply = { items: [item('喜歡做陶藝', '迷上做陶藝'), item('可能喜歡手作', '做陶藝', 'guess')], desc: '我喜歡安靜思考，也喜歡做陶藝。' };
  assert.equal(await system.organize('a'), 'none'); s.to('2027-01-01T15:59:00Z'); assert.equal(await system.organize('a'), 'wait'); assert.equal(s.calls, 0);
  s.to('2027-01-01T16:05:00Z'); assert.equal(await system.organizeAll(), 1); assert.equal(await system.organize('a'), 'wait'); assert.equal(s.calls, 1);
  assert.match(s.seen, /迷上做陶藝/); assert.ok(!/Twin 自己說|代聊說|對方說|68/.test(s.seen), s.seen);
  const p = await api.persona('a'); assert.deepEqual(p.learned.map(x => [x.kind, x.day]), [['said', '2027-01-01'], ['guess', '2027-01-01']]); assert.match(p.desc, /陶藝/); assert.ok(p.digest.at); assert.equal(p.fields.find(f => f.id === 'interests').value, '登山');
  s.to('2027-01-02T17:00:00Z'); assert.equal(await system.organize('a'), 'none'); assert.equal(s.calls, 1); assert.equal((await api.persona('a')).digest.at, p.digest.at);
  await api.savePersona('a', fill({ city: '台中' })); assert.equal((await api.persona('a')).learned.length, 2);
});
test('每日整理的內容只給 Twin：別人看不到、不對外說、可以刪除', async () => {
  const s = setup(), { api, system } = s; await api.savePersona('a', fill({ city: '台中', interests: '登山' })); const me = await system.openRoom('a', 'a'), h = await system.openRoom('a', 'b'); await api.send('a', me, { content: { text: '我很怕打雷，也常去登山' } });
  await system.organize('a'); s.to('2027-01-01T17:00:00Z'); s.reply = { items: [item('很怕打雷', '很怕打雷'), item('常去登山', '常去登山')], desc: '我喜歡安靜思考。' }; assert.equal(await system.organize('a'), 'done');
  const v = await system.twinContext('a'); assert.ok(!/打雷/.test(JSON.stringify(v.say))); assert.match(JSON.stringify(v.know), /打雷/); assert.ok(!/打雷/.test(JSON.stringify([await api.profileOf('b', 'a'), await api.personaPublic('a')])));
  assert.equal((await system.twinPost('a', h, '其實他很怕打雷')).reason, 'permission'); assert.equal((await system.twinPost('a', h, '他常去登山')).sent, true);
  const id = (await api.persona('a')).learned[0].id; await assert.rejects(api.forget('b', id), /找不到/); await api.forget('a', id); assert.equal((await api.persona('a')).learned.length, 1);
  await api.saveTwin('a', { memory: false }); assert.ok(!/登山/.test(JSON.stringify((await system.twinContext('a')).know))); await api.clearMemory('a'); assert.deepEqual((await api.persona('a')).learned, []);
});
test('每日整理：權限關閉不讀也不回頭補讀；整理途中關閉就不寫入', async () => {
  const s = setup(), { api, system } = s; await api.savePersona('a', fill({ city: '台中' })); const me = await system.openRoom('a', 'a'); s.reply = { items: [item('喜歡看海', '喜歡看海')], desc: '新的描述' }; await system.organize('a');
  await api.send('a', me, { content: { text: '我喜歡看海' } }); await api.saveTwin('a', { memory: false }); s.to('2027-01-01T17:00:00Z'); assert.equal(await system.organize('a'), 'off'); await api.saveTwin('a', { memory: true }); assert.equal(await system.organize('a'), 'wait'); assert.equal(s.calls, 0);
  await api.send('a', me, { content: { text: '我真的喜歡看海' } }); s.to('2027-01-02T17:00:00Z'); s.hook = () => api.saveTwin('a', { memory: false }); assert.equal(await system.organize('a'), 'off'); const p = await api.persona('a'); assert.deepEqual([p.learned, p.desc], [[], '我喜歡安靜思考。']);
});
test('每日整理：編造的依據、敏感內容不收；失敗最多試 3 次；沒有 AI 就等', async () => {
  const s = setup(), { api, system } = s; await api.savePersona('a', fill({ city: '台中' })); const me = await system.openRoom('a', 'a'); await system.organize('a'); await api.send('a', me, { content: { text: '我年薪 90 萬，週末想看展' } }); s.to('2027-01-01T17:00:00Z');
  s.ready = false; assert.equal(await system.organize('a'), 'wait'); s.ready = true;
  for (const bad of [[item('喜歡游泳', '我喜歡游泳')], [item('年薪 90 萬', '年薪 90 萬')]]) { s.reply = { items: bad, desc: '描述' }; await assert.rejects(system.organize('a'), e => e.ai); }
  s.reply = { items: [], desc: '' , x: 1 }; s.reply.items = null; await assert.rejects(system.organize('a'), e => e.ai); const n = s.calls; assert.equal(await system.organize('a'), 'wait'); assert.equal(s.calls, n);
  /* 隔天會把還沒整理的那天一起補上 */
  s.to('2027-01-02T17:00:00Z'); s.reply = { items: [item('週末喜歡看展', '週末想看展')], desc: '描述' }; assert.equal(await system.organize('a'), 'done');
});
test('描述設為公開或完全私人時，每日整理不改寫描述；私人的描述也不交給 AI', async () => {
  for (const level of ['public', 'private']) {
    const s = setup(), { api, system } = s; await api.savePersona('a', fill({ city: '台中' }, {}, { descPriv: level })); const me = await system.openRoom('a', 'a'); await system.organize('a'); await api.send('a', me, { content: { text: '我喜歡看海' } }); s.to('2027-01-01T17:00:00Z');
    s.reply = { items: [item('喜歡看海', '喜歡看海')], desc: '被改掉的描述' }; assert.equal(await system.organize('a'), 'done'); const p = await api.persona('a'); assert.equal(p.desc, '我喜歡安靜思考。'); assert.equal(p.learned.length, 1); assert.ok(!/安靜思考/.test(s.seen));
  }
});
test('日期範圍：第一次只看昨天，停很久最多回頭 7 天', () => {
  const now = Date.parse('2027-01-20T00:30:00+08:00'); assert.deepEqual(PA.pendingDays(null, now, PA.ZONE), { from: '2027-01-19', to: '2027-01-19' }); assert.equal(PA.pendingDays('2027-01-19', now, PA.ZONE), null);
  assert.deepEqual(PA.pendingDays('2027-01-17', now, PA.ZONE), { from: '2027-01-18', to: '2027-01-19' }); assert.deepEqual(PA.pendingDays('2026-12-01', now, PA.ZONE), { from: '2027-01-13', to: '2027-01-19' });
});

const root = path.join(__dirname, '..'), win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
Object.assign(win, { localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, console, setTimeout: (f, n) => setTimeout(f, Math.min(n, 5)), clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
const ctx = vm.createContext(win); [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx));
const plain = x => JSON.parse(JSON.stringify(x)), schema = plain(win.MOCK_DATA.idealSchema), blank = () => ({ strict: 100, conditions: schema.conditions.map(d => ({ condition_id: d.condition_id, preference_level: 'no_preference', selected_value: ['multi', 'tags'].includes(d.condition_type) ? [] : '', min_value: null, max_value: null })) });
const persona = (v, priv) => ({ ...R.cleanPersona(fill(v, priv)), learned: [] }), ai = reply => ({ ask, model: { ready: async () => ({ ready: !!reply }), complete: async () => JSON.stringify(reply) } });
test('理想型魔法棒：只列 Persona 有依據的條件，私人欄位不用，不碰性別、外型與年薪', async () => {
  const p = persona({ gender: '男', age: '26', height: '178', city: '台中', interests: '登山、推理桌遊、IG:hiker88', communication: '直接坦率', humor: '喜歡幽默', mbti: 'INTJ' }, { humor: 'private' }), r = await PA.composeIdeal(ai(), { schema, ideal: blank(), persona: p, auth: R.AUTH0 });
  assert.equal(r.ai, false); assert.deepEqual(r.items.map(x => x.id).sort(), ['city', 'common', 'communication', 'interests']); assert.deepEqual(r.items.find(x => x.id === 'interests').value, ['登山', '桌遊']); r.items.forEach(x => assert.ok(x.from && !x.had));
  await assert.rejects(PA.composeIdeal(ai(), { schema, ideal: blank(), persona: { ...persona({}), desc: '' }, auth: R.AUTH0 }), /Persona/); await assert.rejects(PA.composeIdeal(ai(), { schema, ideal: blank(), persona: p, auth: { paused: true } }), /暫停/);
});
test('理想型魔法棒：套用後是加分且不公開；本人設過的標示出來，取代時保留必要', async () => {
  const I = blank(), of = (x, id) => x.conditions.find(c => c.condition_id === id); Object.assign(of(I, 'communication'), { preference_level: 'must_have', selected_value: '委婉體貼' }); const p = persona({ interests: '登山', communication: '直接坦率' });
  const r = await PA.composeIdeal(ai(), { schema, ideal: I, persona: p, auth: R.AUTH0 }); assert.equal(r.items.find(x => x.id === 'communication').had, true); assert.equal(r.items.find(x => x.id === 'interests').had, false);
  let n = PA.applyIdeal(I, r.items.filter(x => !x.had)); assert.equal(of(n, 'communication').selected_value, '委婉體貼'); assert.deepEqual([of(n, 'interests').preference_level, of(n, 'interests').is_public], ['nice_to_have', false]); assert.equal(of(I, 'interests').preference_level, 'no_preference');
  n = PA.applyIdeal(I, r.items); assert.deepEqual([of(n, 'communication').preference_level, of(n, 'communication').selected_value], ['must_have', '直接坦率']); assert.deepEqual((await PA.composeIdeal(ai(), { schema, ideal: n, persona: p, auth: R.AUTH0 })).items, []);
});
test('理想型魔法棒：AI 給年薪、編造依據或不存在的選項都不採用', async () => {
  const p = persona({ interests: '登山' }), run = items => PA.composeIdeal(ai({ items }), { schema, ideal: blank(), persona: p, auth: R.AUTH0 }), ok = { id: 'habits', value: ['規律運動'], quote: '登山', why: '常戶外活動' };
  const r = await run([ok]); assert.deepEqual([r.ai, r.items[0].value, r.items[0].from], [true, ['規律運動'], '興趣：登山']);
  for (const bad of [{ id: 'income', value: '100', quote: '登山', why: 'x' }, { ...ok, quote: '我愛早起' }, { ...ok, value: ['愛乾淨'] }, { id: 'humor', value: '超好笑', quote: '登山', why: 'x' }]) await assert.rejects(run([bad]), e => e.ai);
});
