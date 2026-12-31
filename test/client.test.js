/* 畫面用的 js/api.js 直接對真的伺服器跑一次，確認兩邊的路徑與格式一致 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), { createServer } = require('../server/index.js'), R = require('../js/engine/social.js'), fake = require('./fake-model.js');
const SRC = fs.readFileSync(path.join(__dirname, '../js/api.js'), 'utf8');
function client(base, token) {
  const ls = { 'meeror.token': token }, win = { MEEROR_CONFIG: { USE_MOCK: false, API_BASE_URL: base }, MeerorEngine: { social: R, service: require('../js/engine/service.js'), stories: require('../js/engine/stories.js') } };
  const ctx = vm.createContext({ window: win, localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; }, removeItem: k => delete ls[k] }, fetch, console, setTimeout, location: {}, URL }); vm.runInContext(SRC, ctx); return win.Api;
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
