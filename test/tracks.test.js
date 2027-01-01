/* 故事狀態、數值與故事資訊：作者設定、AI 更新、座位可見範圍、每次遊玩各自獨立 */
const test = require('node:test'), assert = require('node:assert/strict'), TR = require('../js/engine/tracks.js'), T = require('../js/engine/story.js'), Service = require('../js/engine/service.js'), openStore = require('../server/store.js'), fake = require('./fake-model.js');
const mk = over => { const model = fake(over), store = openStore(':memory:'), svc = Service.create({ store, model, random: () => .5, options: { online: true } }); return { model, store, u: svc.forUser('u1'), v: svc.forUser('u2') }; };
async function draft(u, mode = 'duo') {
  const s = await u.create({}); await u.patch(s.id, 'basic', { title: '霧城', genres: ['懸疑'], summary: '簡介' }); await u.patch(s.id, 'world', { background: '永夜的城市' }); await u.patch(s.id, 'story', { opening: '在地鐵站醒來', player_a: '記者', player_b: '警察', goal: '離開城市', hidden: '整座城市其實是一場漫長的夢' }); await u.patch(s.id, 'interaction', { mode, decision: 'both' }); await u.addCharacter(s.id, { name: '老周', goal: '找女兒', secret: '他就是點燃鐘塔的人' }); return s.id;
}
const TRACKS = [{ name: '生命', category: 'character', scope: 'players', type: 'number', min: 0, max: 100, initial: 80, step: 30, low_mark: 30, display: 'bar' }, { name: '信任', category: 'relation', scope: 'between', type: 'number', min: 0, max: 100, initial: 50, visibility: 'self' }, { name: '金錢', category: 'resource', initial: 10, min: 0, unit: '枚' }, { name: '警戒', category: 'world', type: 'enum', options: ['低', '中', '高'], visibility: 'ai' }, { name: '口袋', category: 'resource', type: 'list', scope: 'players', initial: ['車票'], visibility: 'A' }, { name: '伏筆', category: 'world', type: 'bool', visibility: 'author' }];
/* 從提示詞讀出編號，確認給 AI 的編號和套用時一致 */
const no = (p, name, of) => +(new RegExp(`\\[(\\d+)\\] ${name}${of ? `（${of}）` : ''}＝`).exec(p) || [])[1];
async function begin(x, mode) { const id = await draft(x.u, mode); for (const t of TRACKS) await x.u.addTrack(id, t); await x.u.addInfo(id, { cat: 'place', title: '鐘塔', body: '城中央的高塔' }); await x.u.addInfo(id, { cat: 'clue', title: '地下密道', body: '密道入口藏在售票亭後方', unlock_when: '玩家檢查售票亭' }); await x.u.addInfo(id, { cat: 'item', title: '警徽', body: '只有警察知道它是假的', audience: 'B' }); await x.u.generate(id); return id; }
async function start(x, id) { const st = await x.u.startStory(id, { link: 'online', name: '小安' }); await x.v.join({ code: st.join_code, name: '阿哲' }); await x.u.advance(st.id); return st.id; }
async function round(x, sid, over) { x.model.set({ round: over }); await x.u.choose(sid, { text: '檢查售票亭' }); await x.v.choose(sid, { text: '守住門口' }); await x.v.advance(sid); return [await x.u.story(sid), await x.v.story(sid)]; }
const val = (v, name, of) => { const t = v.book.tracks.find(t => t.name === name && (of == null || t.of === of)); return t && t.value; };

test('設定：整理範圍與類型，缺少的會說明；正式生成後鎖定；別人看不到', async () => {
  const x = mk(), id = await draft(x.u); await assert.rejects(x.u.addTrack(id, { name: '' }), /名稱/); await assert.rejects(x.u.addTrack(id, { name: '生命', min: 9, max: 1 }), /最大值/); await assert.rejects(x.u.addTrack(id, { name: '天氣', type: 'enum', options: ['雨'] }), /兩個/); await assert.rejects(x.u.addTrack(id, { name: '生命', display: 'bar' }), /最小值和最大值/);
  let s = await x.u.addTrack(id, { ...TRACKS[0], initial: 999 }); assert.equal(s.tracks[0].initial, 100); await assert.rejects(x.u.addTrack(id, TRACKS[0]), /已經有/); s = await x.u.patchTrack(id, s.tracks[0].id, { initial: 60, category: '自訂分類' }); assert.equal(s.tracks[0].initial, 60); assert.equal(s.tracks[0].category, '自訂分類');
  await assert.rejects(x.v.addTrack(id, TRACKS[1]), /只有作者/); await x.u.patch(id, 'story', { goal: '離開' }); await x.u.generate(id); await assert.rejects(x.u.patchTrack(id, s.tracks[0].id, { initial: 1 }), /不能直接修改/); await assert.rejects(x.u.addInfo(id, { title: 'a', body: 'b' }), /不能直接修改/);
  const n = await x.u.revise(id); assert.equal(n.tracks.length, 1); await x.u.removeTrack(n.id, n.tracks[0].id); assert.equal((await x.u.get(id)).tracks.length, 1);
});
test('AI 建議的項目採用後才是正式設定；角色改名時一起更新', async () => {
  const x = mk({ raw: () => JSON.stringify({ items: [{ name: '體溫', category: 'character', type: 'number', scope: 'players', min: 30, max: 42, initial: 36, reason: '天氣很冷' }, { name: '好感', category: 'relation', type: 'number', scope: 'bonds', targets: ['老周', '沒這個人'], reason: '關係' }, { name: '壞的', type: 'enum', options: [] }] }) }), id = await draft(x.u);
  let s = await x.u.assist(id, { module: 'tracks' }); assert.equal(s.tracks.length, 0); const g = s.suggestions.filter(g => g.module === 'tracks'); assert.deepEqual(g.map(g => g.value.name), ['體溫', '好感']);
  s = await x.u.decide(id, g[1].id, { accept: true }); assert.deepEqual(s.tracks[0].targets, ['老周']); assert.equal(s.tracks[0].source, 'ai_accepted'); s = await x.u.decide(id, g[0].id, { accept: false }); assert.equal(s.tracks.length, 1); s = await x.u.patchCharacter(id, s.characters[0].id, { name: '周伯' }); assert.deepEqual(s.tracks[0].targets, ['周伯']);
});
test('一輪仍只呼叫一次 AI；數值依範圍與每輪上限更新，留下前後數值、原因與事件', async () => {
  const x = mk(), id = await begin(x), sid = await start(x, id), n = x.model.calls.length; const [a, b] = await round(x, sid, (v, p) => ({ ...v, tracks: [{ n: no(p, '生命', '第一位玩家'), to: 10, why: '被掉落的燈具砸傷', e: 1 }, { n: no(p, '金錢'), to: -5, why: '買票', e: 1 }, { n: no(p, '口袋', '第一位玩家'), to: { add: ['鑰匙'], remove: [] }, why: '撿到鑰匙', e: 1 }, { n: 99, to: 1, why: 'x', e: 1 }, { n: no(p, '警戒'), to: '超高', why: 'x', e: 1 }] }));
  assert.equal(x.model.calls.length, n + 1); assert.equal(val(a, '生命', '你'), 50, '一輪最多變化 30'); assert.equal(val(a, '生命', '阿哲'), 80); assert.equal(val(a, '金錢'), 0, '不低於最小值'); assert.deepEqual(val(a, '口袋', '你'), ['車票', '鑰匙']); assert.ok(!JSON.stringify(b.book).includes('鑰匙'), '同伴看不到只給第一位玩家的項目');
  const h = (await x.store.find('state_history', { story_id: sid })).find(h => h.name === '生命'); assert.deepEqual([h.before, h.after, h.delta, h.reason, h.event, h.round, h.source], [80, 50, -30, '被掉落的燈具砸傷', '玩家往前走了一步', 2, 'ai']); assert.ok(h.at && h.item_id); const c = a.book.changes.find(c => c.name === '生命'); assert.equal(c.tone, 'down'); assert.equal(c.delta, -30);
});
test('沒有對應事件或原因的變化不採用；開場不更新；通過重要門檻會標示', async () => {
  const x = mk({ round: (v, p) => ({ ...v, tracks: [{ n: no(p, '金錢'), to: 99, why: '開場', e: 1 }] }) }), id = await begin(x), sid = await start(x, id); assert.equal(val(await x.u.story(sid), '金錢'), 10); let [a] = await round(x, sid, (v, p) => ({ ...v, events: v.events.concat({ summary: '燈閃了一下', importance: 1, people: [] }), tracks: [{ n: no(p, '金錢'), to: 99, why: '沒有事件', e: 9 }] })); assert.equal(val(a, '金錢'), 10);
  [a] = await round(x, sid, (v, p) => ({ ...v, tracks: [{ n: no(p, '金錢'), to: 99, e: 1 }] })); assert.equal(val(a, '金錢'), 10); await round(x, sid, (v, p) => ({ ...v, tracks: [{ n: no(p, '生命', '第一位玩家'), to: 50, why: '跌倒', e: 1 }] })); [a] = await round(x, sid, (v, p) => ({ ...v, tracks: [{ n: no(p, '生命', '第一位玩家'), to: 25, why: '又跌倒', e: 1 }] })); assert.equal(a.book.changes.find(c => c.name === '生命').tone, 'mark');
});
test('關係分方向：甲對乙和乙對甲各自存，只有自己看得到自己的', async () => {
  const x = mk(), id = await begin(x), sid = await start(x, id), [a, b] = await round(x, sid, (v, p) => ({ ...v, tracks: [{ n: no(p, '信任', '第一位玩家對第二位玩家'), to: 20, why: '對方沒有回答', e: 1 }] })); assert.equal(val(a, '信任', '你對阿哲'), 20); assert.equal(a.book.tracks.filter(t => t.name === '信任').length, 1); assert.equal(val(b, '信任', '你對小安'), 50); assert.ok(!b.book.changes.some(c => c.name === '信任'));
});
test('只給 AI 與只給作者的項目：玩家拿不到，連名稱都沒有', async () => {
  const x = mk(), id = await begin(x), sid = await start(x, id), [a, b] = await round(x, sid, (v, p) => ({ ...v, tracks: [{ n: no(p, '警戒'), to: '高', why: '有人報警', e: 1 }] })); for (const v of [a, b]) assert.ok(!JSON.stringify(v.book).includes('警戒')); assert.ok(!JSON.stringify(b.book).includes('伏筆')); assert.ok(a.book.tracks.find(t => t.name === '伏筆').author_only); assert.equal((await x.store.find('story_track_values', { story_id: sid })).find(r => r.category === 'world' && r.value === '高').round, 2);
});
test('資訊：未解鎖只給數量，不給標題與內容；條件達成才公開；只給一方的另一方看不到', async () => {
  const x = mk(), id = await begin(x), sid = await start(x, id); let a = await x.u.story(sid), b = await x.v.story(sid); assert.deepEqual(a.book.info.map(i => i.title), ['鐘塔']); assert.equal(a.book.locked, 1); assert.ok(!/密道|售票亭|警徽/.test(JSON.stringify(a.book))); assert.ok(b.book.info.some(i => i.title === '警徽' && i.only.join() === 'B'));
  [a, b] = await round(x, sid, v => ({ ...v, unlock: [{ n: 1, e: 1 }] })); for (const v of [a, b]) { const i = v.book.info.find(i => i.title === '地下密道'); assert.ok(i.unlocked); assert.match(i.body, /售票亭/); assert.equal(v.book.locked, 0); }
});
test('資訊：一個人得知的不會讓同伴看到；告訴對方後才共有；推測與已確認分開', async () => {
  const x = mk(), id = await begin(x), sid = await start(x, id); let [a, b] = await round(x, sid, v => ({ ...v, info: [{ cat: 'person', title: '穿風衣的人', body: '可能跟蹤了記者', status: 'guess', to: ['A'], e: 1 }] })); const i = a.book.info.find(i => i.title === '穿風衣的人'); assert.equal(i.status, 'guess'); assert.deepEqual(i.only, ['A']); assert.ok(!JSON.stringify(b.book).includes('風衣'));
  [a, b] = await round(x, sid, v => ({ ...v, info: [{ id: i.id, cat: 'person', title: '穿風衣的人', body: '他是便衣警察', status: 'confirmed', to: ['A', 'B'], e: 1 }] })); assert.equal(b.book.info.find(i => i.title === '穿風衣的人').status, 'confirmed'); assert.ok(!JSON.stringify(b.book).includes('可能跟蹤'), '同伴不會看到自己得知之前的版本'); assert.ok(a.book.changes.some(c => /可能跟蹤/.test(c.before)));
  [a, b] = await round(x, sid, v => ({ ...v, info: [{ id: i.id, cat: 'person', title: '穿風衣的人', body: '他偷偷塞了紙條', status: 'confirmed', to: ['A'], e: 1 }] })); assert.ok(!JSON.stringify(b.book).includes('紙條')); assert.ok(a.book.info.some(i => /紙條/.test(i.body)));
});
test('防止提前洩漏：秘密、隱藏內容與同伴那邊剛發生的事不會寫進資訊或原因', async () => {
  const x = mk(), id = await begin(x), sid = await start(x, id), [a, b] = await round(x, sid, (v, p) => { v.sides.b.beats = [{ who: 'narrator', text: '她在月台盡頭撿到一張染血的照片。' }]; return { ...v, info: [{ cat: 'person', title: '老周', body: '他就是點燃鐘塔的人', status: 'confirmed', to: ['A', 'B'], e: 1 }, { cat: 'world', title: '城市', body: '整座城市其實是一場漫長的夢', status: 'guess', to: ['A'], e: 1 }, { cat: 'clue', title: '照片', body: '月台盡頭撿到一張染血的照片', status: 'confirmed', to: ['A'], e: 1 }], tracks: [{ n: no(p, '金錢'), to: 12, why: '她在月台盡頭撿到一張染血的照片', e: 1 }] }; });
  assert.ok(!/點燃|漫長的夢|染血/.test(JSON.stringify(a.book))); assert.equal(val(a, '金錢'), 12); assert.ok(!/點燃|漫長的夢/.test(JSON.stringify(b.book)));
});
test('重玩是獨立的狀態，不寫回劇本；刪除故事時一起刪除', async () => {
  const x = mk(), id = await begin(x), s1 = await start(x, id); await round(x, s1, (v, p) => ({ ...v, tracks: [{ n: no(p, '金錢'), to: 90, why: '撿到錢', e: 1 }], info: [{ cat: 'clue', title: '紙條', body: '寫著三點', status: 'unverified', to: ['A', 'B'], e: 1 }] })); x.model.set({}); const s2 = await start(x, id), b = await x.u.story(s2); assert.equal(val(b, '金錢'), 10); assert.ok(!b.book.info.some(i => i.title === '紙條')); assert.equal(val(await x.u.story(s1), '金錢'), 90); assert.equal((await x.u.get(id)).tracks.find(t => t.name === '金錢').initial, 10);
  await x.u.remove(id); for (const t of Object.keys(TR.TABLES)) assert.equal((await x.store.find(t, t.startsWith('script') || t === 'state_definitions' ? { script_id: id } : { story_id: s1 })).length, 0, t);
});
test('任務可以取消；任務與角色的變化也有紀錄', async () => {
  const x = mk(), id = await begin(x), sid = await start(x, id); await round(x, sid, v => { v.state.quests = [{ name: '找到燈', kind: 'side', status: 'active' }]; return v; }); const [a] = await round(x, sid, v => { v.state.quests = [{ name: '找到燈', status: 'cancelled', note: '燈已經碎了' }]; return v; }); assert.equal(a.state.quests.find(q => q.name === '找到燈').status, 'cancelled'); const c = a.book.changes.find(c => c.kind === 'quest' && c.after === '已取消'); assert.equal(c.before, '進行中'); assert.equal(c.reason, '燈已經碎了');
});
test('單人故事與沒有追蹤項目的舊劇本照常進行', async () => {
  const x = mk(), id = await draft(x.u, 'solo'); await x.u.generate(id); const st = await x.u.startStory(id, {}); await x.u.advance(st.id); x.model.set({ round: v => ({ ...v, info: [{ cat: 'item', title: '手電筒', body: '電力不足', status: 'confirmed', e: 1 }] }) }); await x.u.choose(st.id, { text: '往前' }); const v = await x.u.advance(st.id); assert.equal(v.book.info[0].title, '手電筒'); assert.deepEqual(v.book.info[0].only, []); assert.doesNotMatch(x.model.calls.at(-1), /"tracks"/);
  assert.ok(T.view);
});
