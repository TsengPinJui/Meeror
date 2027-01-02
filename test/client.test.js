/* 畫面用的 js/api.js 直接對真的伺服器跑一次，確認兩邊的路徑與格式一致 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), { createServer } = require('../server/index.js'), R = require('../js/engine/social.js'), fake = require('./fake-model.js');
const SRC = fs.readFileSync(path.join(__dirname, '../js/api.js'), 'utf8');
function client(base, token) {
  const ls = { 'meeror.token': token }, win = { MEEROR_CONFIG: { USE_MOCK: false, API_BASE_URL: base }, MeerorEngine: { social: R, covers: require('../js/engine/covers.js'), service: require('../js/engine/service.js'), stories: require('../js/engine/stories.js'), scenes: require('../js/engine/scenes.js'), music: require('../js/engine/music.js'), notes: require('../js/engine/notes.js') } };
  const ctx = vm.createContext({ window: win, localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; }, removeItem: k => delete ls[k] }, fetch, console, setTimeout, location: {}, URL, URLSearchParams, Blob }); vm.runInContext(SRC, ctx); return win.Api;
}
/* 素材後台的獨立頁面用的 admin/client.js */
function desk(base) {
  const m = {}, win = { MEEROR_CONFIG: {}, MeerorEngine: { scenes: require('../js/engine/scenes.js'), scenesAdmin: require('../admin/engine.js'), music: require('../js/engine/music.js'), musicAdmin: require('../admin/music.js') } }, ctx = vm.createContext({ window: win, document: { documentElement: { dataset: { api: base } } }, sessionStorage: { getItem: k => m[k] || null, setItem: (k, v) => { m[k] = v; } }, fetch, console, URLSearchParams, Blob });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../admin/client.js'), 'utf8'), ctx); return win.MeerorSceneAdmin;
}
test('前端 API 對伺服器：簡介、Persona、聊天、AI 記憶', async t => {
  const server = createServer({ env: {}, file: ':memory:', model: fake() }); await new Promise(ok => server.listen(0, ok)); t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/v1`, join = async () => (await fetch(base + '/session', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } })).json();
  const a = await join(), b = await join(), A = client(base, a.token), B = client(base, b.token);
  await A.persona.save({ fields: R.PERSONA_FIELDS.map(f => ({ id: f.id, value: { city: '台中', weight: '68' }[f.id] || '', priv: f.priv })), desc: '安靜', traits: [] });
  const room = await server.social.system.openRoom(a.user_id, b.user_id), id = room.id || room;
  assert.match((await B.profile.of(a.user_id)).bio, /台中/); assert.ok(!JSON.stringify({ ...await B.profile.of(a.user_id), id: '' }).includes('68'));   // 帳號 id 是亂數，可能剛好有 68
  const p = await A.profile.get(); await A.profile.saveDraft({ ...p, nickname: '小安', bio: '我寫的簡介', photos: ['A', 'B', 'C'].map(x => ({ kind: 'photo', photo: 'data:image/jpeg;base64,' + x.repeat(100000) })) }); assert.notEqual((await B.profile.of(a.user_id)).bio, '我寫的簡介'); await A.profile.publish(); assert.equal((await B.profile.of(a.user_id)).bio, '我寫的簡介'); assert.equal((await A.persona.get()).desc, '安靜');
  await A.profile.saveDraft({ ...p, nickname: '' }); await assert.rejects(() => A.profile.publish(), /暱稱/); assert.equal((await A.profile.dropDraft()).pending, null);
  const l = await A.chat.list(); assert.ok(l.some(c => c.id === id)); await A.chat.twinMode(id, 'takeover'); const m = await A.chat.send(id, { t: '哈囉' }); assert.equal(m.who, 'me'); assert.equal(m.t, '哈囉');
  await B.chat.list(); const got = await B.chat.messages(id); assert.equal(got[0].who, 'partner-human'); assert.equal(got[0].ai_label, null);
  await A.memory.add('想學攝影'); const mem = await A.memory.list(); assert.equal(mem.length, 1); assert.equal((await B.memory.list()).length, 0); await A.memory.remove(mem[0].id); assert.equal((await A.memory.list()).length, 0);
  assert.ok(Array.isArray(await A.twin.log()));
});

test('前端 API 對伺服器：背景素材後台與故事背景', async t => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'sc-')), s = createServer({ env: { SCENE_ADMIN_CODE: 'k', SCENE_DIR: dir }, model: fake(), file: ':memory:' }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => { s.close(); fs.rmSync(dir, { recursive: true, force: true }); }); const base = 'http://127.0.0.1:' + s.address().port + '/v1', tok = (await (await fetch(base + '/session', { method: 'POST' })).json()).token, { scenes: u } = client(base, tok), a = desk(base);
  assert.equal((await a.me()).admin, false); await assert.rejects(a.login({ code: 'x' }), /不正確/); await a.login({ code: 'k' }); const all = require('../js/engine/scenes.js').SEED_ASSETS; assert.equal((await a.summary()).total, all.length); assert.equal((await a.assets({ mood: 'tense', status: '', page: 1 })).total, all.filter(x => x.mood.includes('tense')).length);
  const png = Buffer.alloc(64); Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13]).copy(png); png.write('IHDR', 12); png.writeUInt32BE(1080, 16); png.writeUInt32BE(1920, 20); const f = await a.upload(new Uint8Array(png), 'image'); await a.addAssets({ items: [{ file: f.file, name: '峽谷', category: 'nature', subcategory: 'canyon', usage_rights: { source: 'a', license: 'b', scope: 'c' }, rights_status: 'confirmed', safety_checked: true, status: 'active' }] });
  assert.equal(client(base, tok).sceneAdmin, undefined); const r = await u.resolve({ category: 'nature', subcategory: 'canyon' }); assert.equal(r.scene_asset_id, 'SC008'); assert.equal((await fetch(u.url(r.asset))).status, 200); assert.equal(u.url(r.background), u.url(r.asset)); assert.equal((await a.patchAssets({ ids: ['SC008'], set: { status: 'disabled' } })).updated, 1); await a.removeAsset('SC008'); await assert.rejects(a.asset('SC008'), /找不到/);
});

test('前端 API 對伺服器：後台換掉主題的通用音樂，App 讀到新的並拿得到音檔', async t => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'mu-')), s = createServer({ env: { SCENE_ADMIN_CODE: 'k', SCENE_DIR: dir }, model: fake(), file: ':memory:' }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => { s.close(); fs.rmSync(dir, { recursive: true, force: true }); }); const base = 'http://127.0.0.1:' + s.address().port + '/v1', tok = (await (await fetch(base + '/session', { method: 'POST' })).json()).token, { music: u } = client(base, tok), a = desk(base), pick = async g => require('../js/engine/music.js').pick(await u.list(), { theme: g });
  await assert.rejects(a.music.all(), /管理者/); await a.login({ code: 'k' }); assert.equal((await a.music.all()).items.length, 16); const now = await pick('浪漫'); assert.deepEqual([now.music_asset_id, u.url(now)], ['MU009', 'assets/music/romance.mp3'], '內建的音檔跟著 App 走，不繞到伺服器'); assert.deepEqual(JSON.parse(JSON.stringify(u.builtIn())), await u.list());
  const f = await a.music.upload(new Uint8Array(fs.readFileSync(path.join(__dirname, '../assets/music/youth.mp3')))), n = await a.music.add({ file: f.file, name: '新的浪漫', themes: ['romance'], usage_rights: { source: 'a', license: 'b', scope: 'c' }, rights_status: 'confirmed', heard: true, status: 'active' }); await a.music.setTheme('romance', { default_asset_id: n.id }); await assert.rejects(a.music.remove(n.id), /請先換一首/);
  const got = await pick('浪漫'), file = await fetch(u.url(got)); assert.equal(got.name, '新的浪漫'); assert.deepEqual([file.status, (await file.arrayBuffer()).byteLength], [200, f.bytes]); await a.music.setTheme('romance', { default_asset_id: 'MU009' }); await a.music.remove(n.id); assert.equal((await pick('浪漫')).music_asset_id, 'MU009');
});

test('前端 API 對伺服器：筆記的新增、衝突與權限', async t => {
  const server = createServer({ env: { AI_PER_MINUTE: '99' }, file: ':memory:', model: fake() }); await new Promise(ok => server.listen(0, ok)); t.after(() => server.close()); const base = `http://127.0.0.1:${server.address().port}/v1`, join = async () => (await fetch(base + '/session', { method: 'POST', body: '{}' })).json(), A = client(base, (await join()).token), B = client(base, (await join()).token), X = A.studio;
  const id = (await X.create({})).id; for (const [m, d] of [['basic', { title: '霧城', theme: '懸疑', tags: ['推理'], summary: '簡介' }], ['world', { background: '永夜' }], ['story', { opening: '醒來', player_a: '記者', player_b: '警察', goal: '離開' }], ['interaction', { mode: 'duo', decision: 'both' }]]) await X.patch(id, m, d); assert.equal((await X.addTrack(id, { name: '體力', initial: 5 })).tracks[0].initial, 5); await X.generate(id); const st = await X.startStory(id, { link: 'online', name: '小安' }); await B.studio.join({ code: st.join_code, name: '阿哲' });
  const NA = A.notes.of(st.id), NB = B.notes.of(st.id), n = await NA.create({ kind: 'shared', content: '一' }), m = (await NB.list()).shared[0]; await NB.save(m.note_id, { content: '二', version: 1 }); await assert.rejects(NA.save(n.note_id, { content: '三', version: 1 }), e => e.status === 409 && e.current.content === '二'); const p = await NA.create({ content: '私人' }); await assert.rejects(NB.get(p.note_id), e => e.status === 404);
});

test('前端 API 對伺服器：小提示的紀錄與匯入 Persona 的解析', async t => {
  const server = createServer({ file: ':memory:', model: fake() }); await new Promise(ok => server.listen(0, '127.0.0.1', ok)); t.after(() => server.close()); const base = `http://127.0.0.1:${server.address().port}/v1`, join = async () => (await fetch(base + '/session', { method: 'POST', body: '{}' })).json(), A = client(base, (await join()).token), B = client(base, (await join()).token);
  const h = await A.hints.get(); assert.deepEqual([h.on, h.shown, h.closed], [true, [], {}]); await A.hints.mark('twin', 'shown', 'home'); assert.ok((await A.hints.mark('twin', 'closed')).closed.twin); assert.equal((await A.hints.get()).shown.length, 1); assert.deepEqual((await B.hints.get()).closed, {}); assert.equal((await A.hints.set(false)).on, false);
  const r = await A.persona.importParse('【我說過或確認過的】\n- 性別：女\n- 電話：0912-345-678\n【你推測的】\n- 外向程度：內向'); assert.deepEqual([r.facts, r.unconfirmed, r.dropped], [[{ id: 'gender', label: '性別', value: '女' }], [{ id: 'extraversion', label: '外向程度', value: '內向' }], 1]); await assert.rejects(A.persona.importParse('哈哈'), /讀不出/); assert.equal((await A.persona.get()).fields.find(f => f.id === 'gender').value, '');
});
