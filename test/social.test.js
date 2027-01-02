const test = require('node:test'), assert = require('node:assert/strict'), R = require('../js/engine/social.js'), { createServer } = require('../server/index.js'), openStore = require('../server/store.js'), Social = require('../server/social.js'), fake = require('./fake-model.js');
const DAY = 864e5, FULL = { age: '26', gender: '男', city: '台中市西屯區文心路12號', interests: '登山、科幻小說、IG:hiker88', mbti: 'INTJ', height: '178', weight: '68', build: '偏瘦、常運動', edu: '資訊工程學系／前端工程師', extra: '曾經休學一年' };
const fill = (vals, priv = {}) => ({ desc: '重視獨處的前端工程師', traits: ['理性'], fields: Object.entries(vals).map(([id, value]) => ({ id, value, priv: priv[id] || R.PERSONA_FIELDS.find(f => f.id === id).priv })) });

function setup() {
  let t = Date.parse('2027-01-01T00:00:00Z'); const store = openStore(':memory:'), s = Social.create({ store, clock: () => t++ });
  ['a', 'b', 'c'].forEach(u => store.users.add(u, 'h' + u)); return { ...s, store, pass: ms => { t += ms; } };
}
test('預設隱私：只公開性別、年齡、居住地、興趣；體重與外型完全私人', () => {
  const by = l => R.PERSONA_FIELDS.filter(f => f.priv === l).map(f => f.id).sort();
  assert.deepEqual(by('public'), ['age', 'city', 'gender', 'interests']); assert.deepEqual(by('private'), ['build', 'weight']); assert.equal(R.cleanPersona({}).descPriv, 'twin');
  assert.equal(R.cleanPersona({ fields: [{ id: 'age', value: '26', priv: '亂填' }] }).fields.find(f => f.id === 'age').priv, 'private');
});
test('沒填個人簡介時，只用公開欄位代擬，不帶出其他權限的內容', async () => {
  const { api } = setup(); await api.savePersona('a', fill(FULL)); const p = await api.profileOf('b', 'a'), all = JSON.stringify(p);
  assert.equal(p.bio_draft, true); assert.match(p.bio, /台中市/); assert.match(p.bio, /登山/);
  for (const x of ['西屯', 'hiker', 'INTJ', '178', '68', '偏瘦', '工程師', '休學', '獨處', '理性']) assert.ok(!all.includes(x), x);
  await api.savePersona('a', fill(FULL, { city: 'private', interests: 'twin', age: 'private', gender: 'private' })); const q = await api.profileOf('b', 'a'); assert.deepEqual([q.bio, q.basics, q.interests], ['', [], []]);
  await api.savePersona('a', fill({ ...FULL, interests: '登山、前端工程師聚會' })); assert.deepEqual((await api.profileOf('b', 'a')).interests, ['登山']);
});
test('個人簡介與 Persona 互不覆蓋', async () => {
  const { api } = setup(); await api.savePersona('a', fill(FULL)); const before = JSON.stringify(await api.persona('a'));
  await api.saveProfile('a', { nickname: '阿曾', bio: '自己寫的', basics: { city: { value: '台北', show: true }, mbti: { value: 'ENFP', show: false } }, interests: ['咖啡'], hacked: 1 });
  assert.equal(JSON.stringify(await api.persona('a')), before); await api.savePersona('a', fill({ ...FULL, city: '高雄', interests: '游泳' }));
  const p = await api.profileOf('b', 'a'); assert.deepEqual([p.nickname, p.bio, p.bio_draft, p.interests], ['阿曾', '自己寫的', false, ['咖啡']]); assert.deepEqual(p.basics.map(x => x.value), ['台北']); assert.ok(!JSON.stringify(p).includes('ENFP'));
  await api.saveProfile('a', { nickname: '阿曾', bio: '', autoBio: false }); assert.equal((await api.profileOf('b', 'a')).bio, '');
  await assert.rejects(api.saveProfile('a', { nickname: '' }), /暱稱/); await assert.rejects(api.saveProfile('a', { nickname: 'x', avatar: { kind: 'photo', photo: 'javascript:1' } }), /頭像/); await assert.rejects(api.profileOf('a', 'nobody'), x => x.status === 404);
});
test('Twin 拿不到完全私人的資料，撤銷後什麼都拿不到', async () => {
  const { api, system } = setup(); await api.savePersona('a', fill(FULL)); await api.addMemory('a', { content: '喜歡安靜的咖啡店' });
  const v = await system.twinContext('a'), s = JSON.stringify(v); assert.ok(!s.includes('68') && !s.includes('偏瘦')); assert.ok(v.know.some(x => x.id === 'mbti') && !v.say.some(x => x.id === 'mbti')); assert.equal(v.memories.length, 1);
  await api.saveTwin('a', { memory: false }); assert.equal((await system.twinContext('a')).memories.length, 0); await assert.rejects(api.addMemory('a', { content: 'x' }), x => x.status === 403);
  await api.saveTwin('a', { revoked: true }); assert.deepEqual(await system.twinContext('a'), { say: [], know: [], memories: [] });
});
test('聊天：模式限制、AI 標示、協作補充只有自己看得到、只有成員能讀', async () => {
  const { api, system } = setup(), id = await system.openRoom('a', 'b'); assert.equal(await system.openRoom('b', 'a'), id);
  await assert.rejects(api.messages('c', id), x => x.status === 404); await assert.rejects(api.send('c', id, { content: { text: 'hi' } }), x => x.status === 404);
  await assert.rejects(api.send('a', id, { type: 'text', content: { text: '嗨' } }), x => x.status === 403); await assert.rejects(api.send('a', id, { type: 'group' }), x => x.status === 403);
  const tw = await system.twinPost('a', id, '你好，想聊聊喜歡的電影嗎？'); assert.deepEqual([tw.message.by_twin, tw.message.ai_label, tw.message.sender_id], [true, 'AI Twin', 'a']);
  await api.mode('a', id, { mode: 'assist' }); await api.send('a', id, { type: 'text', content: { text: '可以聊登山' } }); await assert.rejects(api.send('a', id, { type: 'sticker', content: { sticker: 'yao01' } }), x => x.status === 403);
  assert.equal((await api.messages('a', id)).length, 2); assert.equal((await api.messages('b', id)).length, 1);
  await api.mode('a', id, { mode: 'takeover' }); const m = await api.send('a', id, { type: 'text', content: { text: '換我' }, by_twin: true, sender_id: 'b', ai_label: 'x' }); assert.deepEqual([m.sender_id, m.by_twin, m.ai_label], ['a', false, null]);
  for (const k of ['id', 'room_id', 'sender_id', 'type', 'content', 'sent_at', 'by_twin', 'ai_label', 'status']) assert.ok(k in m, k);
  assert.deepEqual(await system.twinPost('a', id, '我又來了'), { sent: false, reason: 'takeover' });
  const l = (await api.chats('b'))[0]; assert.deepEqual([l.unread, l.mode, l.last.content.text], [2, 'watch', '換我']); await api.read('b', id); assert.equal((await api.chats('b'))[0].unread, 0);
  assert.equal((await api.chats('a'))[0].mode, 'takeover');
  await api.modeAll('b', { on: false }); assert.equal((await api.chats('b'))[0].mode, 'takeover');
});
test('Twin 送出前檢查，並留下可以對應訊息的活動紀錄', async () => {
  const { api, system } = setup(); await api.savePersona('a', fill(FULL)); const id = await system.openRoom('a', 'b'), say = async t => (await system.twinPost('a', id, t)).reason || 'sent';
  assert.deepEqual([await say('主人喜歡登山'), await say('我們約見面吧'), await say('主人和前任分手了'), await say('主人是前端工程師'), await say('他 68 公斤'), await say('我是本人')], ['sent', 'promise', 'boundary', 'permission', 'permission', 'identity']);
  await api.mode('a', id, { mode: 'takeover' }); const l = await api.twinLog('a'); assert.equal(l.length, 7); assert.equal(l[0].action, 'takeover'); assert.equal(l[0].taken_over, true);
  const r = l.find(x => x.action === 'reply'); assert.equal(r.content, '主人喜歡登山'); assert.equal(r.partner_id, 'b'); assert.equal(r.mode, 'watch'); assert.equal((await api.messages('b', id))[0].id, r.message_id); assert.ok(!JSON.stringify(l).includes('公斤')); assert.equal((await api.twinLog('b')).length, 0);
  await api.saveTwin('a', { paused: true }); await api.mode('a', id, { mode: 'watch' }); assert.equal(await say('嗨'), 'stopped');
});
test('90 天只刪聊天訊息，Persona、記憶、活動與劇本資料都留著', async () => {
  const { api, system, store, pass } = setup(); await api.savePersona('a', fill(FULL)); await api.addMemory('a', { content: '喜歡科幻' }); const id = await system.openRoom('a', 'b'); await system.twinPost('a', id, '第一天的訊息');
  await store.batch([{ put: 'stories', row: { id: 's', title: '舊故事', created_at: '2020-01-01' } }, { put: 'event_log', row: { id: 'e', story_id: 's', summary: '事件' } }]); const persona = JSON.stringify(await api.persona('a'));
  pass(89 * DAY); await system.twinPost('a', id, '第 89 天的訊息'); assert.equal(await system.purge(), 0); assert.equal((await api.messages('a', id)).length, 2);
  pass(2 * DAY); assert.equal((await api.messages('a', id)).length, 1); assert.equal(await system.purge(), 1); assert.equal((await store.find('chat_messages', { room_id: id })).length, 1);
  assert.equal(JSON.stringify(await api.persona('a')), persona); assert.equal((await api.memories('a')).length, 1); assert.ok(await store.get('stories', 's')); assert.ok(await store.get('event_log', 'e'));
  const l = await api.twinLog('a'); assert.equal(l.length, 2); assert.deepEqual([l[1].expired, l[1].content], [true, null]);
});
test('HTTP：新的路徑要登入，別人的簡介看不到 Persona', async t => {
  const s = createServer({ env: {}, model: fake(), file: ':memory:' }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => s.close()); const base = 'http://127.0.0.1:' + s.address().port + '/v1';
  const call = async (m, p, b, tok) => { const r = await fetch(base + p, { method: m, headers: tok ? { Authorization: 'Bearer ' + tok } : {}, body: b && JSON.stringify(b) }); return { code: r.status, v: await r.json() }; }, join = async () => (await call('POST', '/session', {})).v, a = await join(), b = await join();
  assert.equal((await call('GET', '/profile')).code, 401); assert.equal((await call('PUT', '/persona', fill(FULL), a.token)).code, 200); const id = await s.social.system.openRoom(a.user_id, b.user_id), r = await call('GET', `/users/${a.user_id}/profile`, null, b.token); assert.equal(r.code, 200); assert.ok(!JSON.stringify(r.v).includes('INTJ'));
  assert.equal((await call('PUT', '/persona', { fields: [{ id: 'age', value: '二十' }] }, a.token)).code, 400); assert.equal((await call('GET', `/chats/${id}/messages`, null, (await join()).token)).code, 404); assert.equal((await call('PUT', `/chats/${id}/twin-mode`, { mode: 'takeover' }, a.token)).code, 200); assert.equal((await call('POST', `/chats/${id}/messages`, { type: 'text', content: { text: '嗨' } }, a.token)).code, 200);
  assert.equal((await call('DELETE', '/twin/memory', null, a.token)).code, 200); assert.equal((await call('GET', '/scripts', null, a.token)).code, 200);
});

test('欄位旁的用途說明和實際行為一致', () => {
  const val = { gender: '男', age: '26', height: '178', city: '台中', interests: '登山', zodiac: '天秤座', mbti: 'INTJ', communication: '直接坦率' };
  R.PERSONA_FIELDS.forEach(d => {
    const v = val[d.id] || (d.options ? d.options[1] : '內容測試'), make = priv => ({ fields: R.PERSONA_FIELDS.map(f => ({ ...f, value: f.id === d.id ? v : '', priv: f.id === d.id ? priv : 'private' })), desc: '', traits: [] });
    const blank = JSON.stringify(R.draftProfile({ fields: [] })), used = p => JSON.stringify(R.draftProfile(make(p))) !== blank;
    assert.equal(used('public'), R.useNote(d.id, 'public').includes('簡介草稿'), d.id); assert.equal(used('twin') || used('private'), false, d.id);
    const t = R.twinView(make('twin'), R.AUTH0), p = R.twinView(make('private'), R.AUTH0); assert.equal(t.say.length, 0); assert.equal(t.know.length, 1); assert.equal(p.say.length + p.know.length, 0);
  });
  const src = require('fs').readFileSync(require('path').join(__dirname, '../js/mock/data.js'), 'utf8').split('wants:').slice(1).join('');
  [...src.matchAll(/field: '(\w+)'/g)].forEach(m => { if (R.PERSONA_FIELDS.some(f => f.id === m[1])) assert.ok(R.MATCH_USE.includes(m[1]), m[1]); });
});
test('最近與破冰話題：可編輯、公開、沒填不顯示；草稿只用公開的興趣', async () => {
  const { api } = setup(); await api.savePersona('a', fill(FULL)); let p = await api.profileOf('b', 'a');
  assert.equal(p.recent, ''); assert.equal(p.topics_draft, true); assert.match(p.topics.join(), /登山/); assert.ok(!/hiker|工程師|INTJ/.test(p.topics.join()));
  await api.savePersona('a', fill(FULL, { interests: 'twin' })); assert.deepEqual((await api.profileOf('b', 'a')).topics, []);
  await api.savePersona('a', fill(FULL)); await api.saveProfile('a', { nickname: '阿曾', recent: ' 在學\n潛水 ', topics: ['海龜', '海龜', '', '1', '2', '3', '4', '5'], interests: ['咖啡'] }); p = await api.profileOf('b', 'a');
  assert.deepEqual([p.recent, p.topics, p.topics_draft], ['在學 潛水', ['海龜', '1', '2', '3', '4'], false]);
  await api.saveProfile('a', { nickname: '阿曾', interests: ['咖啡'] }); p = await api.profileOf('b', 'a'); assert.ok(p.topics.length && !/登山/.test(p.topics.join()), '自己存過的，不會再帶出 Persona 的興趣');
  await api.saveProfile('a', { nickname: '阿曾', interests: ['咖啡'], autoBio: false }); assert.deepEqual((await api.profileOf('b', 'a')).topics, []);
});
test('卡片草稿：公開前只有本人看得到，公開時才檢查並取代', async () => {
  const { api, system, store } = setup(); await api.savePersona('a', fill(FULL)); await api.saveProfile('a', { nickname: '阿曾', bio: '舊的' });
  await api.saveDraft('a', { nickname: '', bio: '祕密草稿', basics: { age: { value: '二十', show: true } } }); const own = await api.profile('a'); assert.deepEqual([own.bio, own.pending.bio], ['舊的', '祕密草稿']);
  assert.ok(!JSON.stringify([await api.profileOf('b', 'a'), await api.profileOf('a', 'a'), await system.twinContext('a')]).includes('祕密草稿')); assert.equal((await api.profile('b')).pending, null);
  await assert.rejects(api.publish('a'), /暱稱/); assert.equal((await api.profileOf('b', 'a')).bio, '舊的'); await api.saveDraft('a', { nickname: '阿曾', bio: '新的' });
  const p = await api.publish('a'); assert.deepEqual([p.bio, p.pending], ['新的', null]); assert.equal((await api.profileOf('b', 'a')).bio, '新的'); assert.equal(await store.get('profile_drafts', 'a'), null); await assert.rejects(api.publish('a'), /沒有還沒公開/);
  await api.saveDraft('a', { nickname: '阿曾', bio: '不要了' }); await api.dropDraft('a'); assert.deepEqual([(await api.profile('a')).bio, (await api.profile('a')).pending], ['新的', null]);
});
test('魔法棒：只送公開內容、不存檔、不編近況、照權限關閉項目', async () => {
  const store = openStore(':memory:'); store.users.add('a', 'h'); let reply = { bio: '我住台中，喜歡登山。', recent: '最近去了冰島', topics: ['第一座山'] }, seen = '', ready = true;
  const { api } = Social.create({ store, model: { ready: async () => ({ ready }), complete: async o => { seen += o.prompt; return JSON.stringify(reply); } } }), P = (o = {}) => fill({ ...FULL, communication: '直接坦率', humor: '喜歡幽默' }, o);
  await api.savePersona('a', P({ humor: 'public' })); await api.addMemory('a', { content: '祕密記憶' }); const f = { nickname: '阿曾', bio: '', tags: ['前端工程師'], basics: { job: { value: '護理師', show: false }, mbti: { value: 'INTJ', show: true }, gender: { value: '男', show: false } } };
  let w = await api.compose('a', f); assert.deepEqual([w.ai, w.card.recent, w.card.topics], [true, '', ['第一座山']]); assert.ok(!/西屯|hiker|INTJ|休學|68|護理師|祕密|阿曾|工程師|坦率/.test(seen), seen); assert.match(seen, /喜歡幽默/);
  assert.deepEqual(['mbti', 'gender', 'age', 'city', 'job'].map(k => w.card.basics[k].show), [false, false, true, true, false]); const p = await api.profile('a'); assert.deepEqual([p.own, p.pending], [false, null]);
  assert.equal((await api.compose('a', { ...f, recent: '爬山' })).card.recent, '最近去了冰島'); reply = { ...reply, bio: '加我 line id abc' }; await assert.rejects(api.compose('a', f), e => e.ai); reply.bio = '我是前端工程師'; await assert.rejects(api.compose('a', f), e => e.ai);
  await api.savePersona('a', P({ city: 'private', interests: 'twin' })); reply = { bio: '你好', recent: '', topics: ['x'] }; seen = ''; w = await api.compose('a', { ...f, bio: '住在台中，平常喜歡登山。', interests: ['登山', '咖啡'], basics: { city: { value: '台中市', show: true } } }); assert.ok(!/台中|登山/.test(seen), seen); assert.deepEqual([w.card.interests, w.card.basics.city.show], [['咖啡'], false]);
  await api.savePersona('a', P()); ready = false; w = await api.compose('a', { ...f, bio: '我自己寫的' }); assert.deepEqual([w.ai, w.card.bio], [false, '我自己寫的']); assert.match(w.card.topics.join(), /登山/);
  await assert.rejects(R.composeCard({ model: {} }, {}, { fields: [] }), /公開/);
});
test('照片與公開的理想型：3 到 6 張、第 1 張當頭像、舊卡片不受影響', async () => {
  const { api, store } = setup(), ph = n => Array.from({ length: n }, (_, i) => ({ kind: 'photo', photo: 'data:image/jpeg;base64,' + 'AAAABBBBCCCCDDDDEEEEFFFFGGGG'.slice(i * 4, i * 4 + 4) })), d = (n, o) => ({ nickname: '阿曾', photos: ph(n), ...o });
  await api.saveDraft('b', d(2)); assert.equal((await api.profile('b')).pending.photos.length, 2); await assert.rejects(api.publish('b'), /至少要 3 張照片/); assert.equal((await api.profile('b')).own, false);
  await api.saveDraft('b', d(8, { ideal: [{ id: 'age', label: '年齡', value: '25–35 歲', level: 'must', secret: 'x' }, { id: 'age', label: '重複', value: 'x' }, { id: 'bad id', label: 'x', value: 'x' }, { id: 'city', label: '', value: 'x' }] })); await api.publish('b'); const p = await api.profileOf('a', 'b');
  assert.equal(p.photos.length, 6); assert.deepEqual(p.avatar, p.photos[0]); assert.deepEqual(p.ideal, [{ id: 'age', label: '年齡', value: '25–35 歲', level: 'must' }]);
  await api.saveDraft('b', d(2)); await assert.rejects(api.publish('b'), /至少要 3 張/); assert.equal((await api.profileOf('a', 'b')).photos.length, 6); await assert.rejects(api.saveDraft('b', { nickname: 'x', photos: [{ kind: 'photo', photo: 'https://x.test/a.jpg' }] }), /格式/);
  /* 改版前公開的卡片：只有一張頭像，也沒有 photos 與 ideal */
  await store.batch([{ put: 'user_profiles', row: { ...R.cleanProfile({ nickname: '舊' }), id: 'a', avatar: ph(1)[0], photos: undefined, ideal: undefined } }]); const old = await api.profileOf('b', 'a'); assert.deepEqual([old.photos, old.ideal], [ph(1), []]);
  await api.saveDraft('a', { ...d(1), bio: '新簡介' }); await api.publish('a'); assert.equal((await api.profileOf('b', 'a')).bio, '新簡介'); await api.saveDraft('a', d(0)); await assert.rejects(api.publish('a'), /至少要 1 張/);
});
test('喜歡的主題和標籤：只收劇本庫有的，公開後別人才看得到，魔法棒只當素材', async () => {
  const store = openStore(':memory:'); ['a', 'b'].forEach(u => store.users.add(u, 'h' + u)); let seen = ''; const { api } = Social.create({ store, model: { ready: async () => ({ ready: true }), complete: async o => { seen += o.prompt; return JSON.stringify({ bio: '我喜歡聽故事。', recent: '', topics: ['最近的故事'] }); } } });
  const photos = ['AAAA', 'BBBB', 'CCCC'].map(x => ({ kind: 'photo', photo: 'data:image/jpeg;base64,' + x })), d = { nickname: '阿曾', photos, bio: '聽故事', genres: ['推理', '不存在', '科幻', '推理', '奇幻'] };
  assert.deepEqual((await api.profileOf('b', 'a')).genres, []); await api.saveDraft('a', d); assert.deepEqual((await api.profile('a')).pending.genres, ['科幻', '魔幻', '推理']); assert.deepEqual((await api.profileOf('b', 'a')).genres, []);
  await api.publish('a'); assert.deepEqual((await api.profileOf('b', 'a')).genres, ['科幻', '魔幻', '推理']); const w = await api.compose('a', d); assert.deepEqual([w.card.genres, w.card.genresFrom], [['科幻', '魔幻', '推理'], '']); assert.match(seen, /喜歡的主題和標籤/); assert.deepEqual(R.cleanProfile({ nickname: 'x', genres: 'x' }).genres, []);
});
test('推算喜歡的主題和標籤：行為紀錄夠就用行為，不夠才用公開的興趣', async () => {
  const act = (likes, o = { view: true }) => ({ likes, ...o }), acts = [act(['科幻']), act(['科幻', '推理']), act(['療癒'], { view: true, play: true })], me = (priv = {}) => fill({ interests: '登山、推理小說' }, priv), d = { nickname: 'x', genres: ['青春'] };
  assert.deepEqual(R.likesByActs(acts.slice(0, 2)), []); assert.deepEqual(R.likesByActs(acts), ['科幻', '療癒']); assert.deepEqual(R.likesByActs([act(['科幻'], {}), act(['科幻']), act(['科幻'])]), []);
  const off = { model: { ready: async () => ({ ready: false }) } }, run = async (p, a, m = off) => { const { card } = await R.composeCard(m, d, p, null, a); return [card.genres, card.genresFrom]; };
  assert.deepEqual(await run(me(), acts), [['科幻', '療癒'], 'act']); assert.deepEqual(await run(me(), []), [['冒險', '推理'], 'persona']);
  /* 興趣沒有公開：不拿來推，保留自己選的 */
  assert.deepEqual(await run(fill({ interests: '登山', city: '台中' }, { interests: 'twin' }), []), [['青春'], '']);
  assert.equal((await R.composeCard(off, d, { fields: [] }, null, acts)).only, 'genres');
  const ai = genres => ({ model: { ready: async () => ({ ready: true }) }, ask: async (m, o) => { const v = { bio: '我喜歡登山', recent: '', topics: ['第一座山'], genres }; assert.equal(o.check(v).length, genres.includes('亂填') ? 1 : 0); return v; } });
  assert.deepEqual(await run(me(), [], ai(['魔幻'])), [['魔幻'], 'persona']); assert.deepEqual(await run(me(), acts, ai(['魔幻'])), [['科幻', '療癒'], 'act']); await run(me(), [], ai(['亂填']));
  const p = R.publicProfile('a', R.cleanProfile({ ...d, genresFrom: 'act' })); assert.ok(!('genresFrom' in p));
});
test('年薪：選填、可到 4 位數、公開才看得到；魔法棒不用不填；Twin 不能帶出未公開的數字', async () => {
  const store = openStore(':memory:'); ['a', 'b'].forEach(u => store.users.add(u, 'h' + u)); let seen = '', reply = { bio: '喜歡登山', recent: '', topics: ['第一座山'] };
  const { api, system } = Social.create({ store, model: { ready: async () => ({ ready: true }), complete: async o => { seen += o.prompt; return JSON.stringify(reply); } } }), card = (value, show) => ({ nickname: '阿曾', bio: '你好', basics: { income: { value, show } } }), see = async () => (await api.profileOf('b', 'a')).basics.find(x => x.id === 'income');
  await api.savePersona('a', fill(FULL)); await api.saveProfile('a', card('', true)); assert.equal(await see(), undefined);
  await api.saveProfile('a', card('１２００', true)); assert.deepEqual([(await see()).value, (await see()).unit], ['1200', '萬元']); for (const v of ['0', '-5', '12.5', '很多', '12345']) await assert.rejects(api.saveProfile('a', card(v, true)), v);
  const w = await api.compose('a', card('1200', true)); assert.ok(!/1200|年薪/.test(seen)); assert.equal(w.card.basics.income.value, '1200'); assert.equal((await api.compose('a', card('', false))).card.basics.income.value, ''); reply.bio = '我年薪很高'; await assert.rejects(api.compose('a', card('', false)), e => e.ai);
  const id = await system.openRoom('a', 'b'), twin = await api.twin('a'); await api.saveTwin('a', { boundaries: [] }); const say = async t => (await system.twinPost('a', id, t)).reason || 'sent';
  assert.equal(await say('大約 1200 萬'), 'sent'); await api.saveProfile('a', card('1200', false)); assert.equal(await see(), undefined); assert.equal(await say('大約 1200 萬'), 'permission'); assert.equal(await say('年薪是 1200'), 'permission'); assert.equal(await say('那座山有 1200 公尺'), 'sent');
  await api.saveDraft('a', card('950', true)); assert.equal(await say('大約 950萬'), 'permission'); assert.ok(!/1200|950/.test(JSON.stringify(await system.twinContext('a')))); assert.ok(twin);
});

test('學校：公開時取代學歷；沒公開就只剩學歷；魔法棒不用不填；Twin 不能帶出沒公開的校名', async () => {
  const store = openStore(':memory:'); ['a', 'b'].forEach(u => store.users.add(u, 'h' + u)); let seen = '', reply = { bio: '喜歡登山', recent: '', topics: ['第一座山'] };
  const { api, system } = Social.create({ store, model: { ready: async () => ({ ready: true }), complete: async o => { seen += o.prompt; return JSON.stringify(reply); } } }), card = show => ({ nickname: '阿曾', bio: '你好', basics: { education: { value: '大學', show: true }, school: { value: '明澤大學', show } } }), see = async () => (await api.profileOf('b', 'a')).basics;
  await api.savePersona('a', fill(FULL)); await api.saveProfile('a', card(true)); assert.deepEqual(R.shownBasics(await see()).map(b => [b.id, b.label, b.value]), [['education', '學歷', '明澤大學']]);
  assert.deepEqual(R.shownBasics([{ id: 'school', label: '學校', value: '明澤大學' }]).map(b => b.label), ['學歷']);
  await api.compose('a', card(true)); assert.ok(!seen.includes('明澤')); for (const bad of ['我念明澤大學', '我是國立晴川畢業的']) { reply.bio = bad; await assert.rejects(api.compose('a', card(true)), e => e.ai); }
  const id = await system.openRoom('a', 'b'); await api.saveTwin('a', { boundaries: [] }); const say = async t => (await system.twinPost('a', id, t)).reason || 'sent'; assert.equal(await say('他念明澤大學'), 'sent');
  await api.saveProfile('a', card(false)); assert.ok(!JSON.stringify(await see()).includes('明澤')); assert.deepEqual(R.shownBasics(await see()).map(b => b.value), ['大學']); assert.equal(await say('他念明澤大學'), 'permission');
});

test('個人名稱最多 5 個中文字或 10 個英文字母，舊的長名字不改、只在顯示時截斷', async () => {
  const ok = ['五個中文字', 'abcdefghij', '小安abcdef', '安 A', '😀😀😀😀😀', '👨‍👩‍👧小安'], over = ['六個中文字喔', 'abcdefghijk', '小安abcdefg', '五個中文字a', 'ＡＢＣＤＥＦ'];
  ok.forEach(n => { assert.equal(R.nameErr(n), '', n); assert.equal(R.shortName(n), n); }); over.forEach(n => assert.match(R.nameErr(n), /最多 5 個中文字/, n));
  assert.deepEqual([R.shortName('六個中文字喔'), R.shortName('abcdefghijk'), R.fitName('john.appleseed'), R.shortName('')], ['六個中文…', 'abcdefghi…', 'john.apple', '']);
  const { api, store } = setup(), old = '很久以前取的長名字'; await store.batch([{ put: 'user_profiles', row: { ...R.cleanProfile({ nickname: old }, true), id: 'a' } }]);
  assert.equal((await api.profile('a')).nickname, old); assert.equal((await api.profileOf('b', 'a')).nickname, '很久以前…');
  await api.saveProfile('a', { nickname: old, bio: '只改簡介' }); assert.equal((await api.profile('a')).nickname, old);
  await assert.rejects(api.saveProfile('a', { nickname: old + '啊' }), /名字太長/); await assert.rejects(api.saveProfile('b', { nickname: 'abcdefghijk' }), /名字太長/);
  await api.saveDraft('a', { nickname: '另一個很長的名字' }); await assert.rejects(api.publish('a'), /名字太長/); assert.equal((await api.profile('a')).nickname, old);
});
