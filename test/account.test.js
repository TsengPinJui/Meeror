/* 刪除資料與註銷帳號：三種範圍不同，對方註銷時的處理。跑模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), KEY = 'meeror.mockdb.v1';
function boot(ls = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: (f, ms) => { const t = setTimeout(f, ms); if (ms > 500) t.unref(); return t; }, clearTimeout, setInterval: (f, ms) => { const t = setInterval(f, ms); t.unref(); return t; }, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  return Object.assign(win.Api, { ls });
}
const plain = x => JSON.parse(JSON.stringify(x));
async function used() {
  const api = boot(); await api.auth.signup({ name: '阿曾', email: 'a@example.com' }); await api.memory.add('喜歡安靜的咖啡店');
  const id = Object.keys(JSON.parse(api.ls[KEY]).progress)[0]; await api.stories.save({ kind: 'tree', id }); await api.safety.block('u7'); return api;
}
test('刪除 AI 記憶：Persona、聊天與故事不受影響', async () => {
  const api = await used(), p = plain(await api.persona.get()), n = (await api.chat.list()).length; await api.persona.deleteMemory();
  assert.equal((await api.memory.list()).length, 0); const q = plain(await api.persona.get()); assert.equal(q.learned.length, 0); assert.deepEqual([q.fields, q.desc], [p.fields, p.desc]); assert.equal((await api.chat.list()).length, n); assert.equal((await api.stories.list()).length, 1);
});
test('刪除所有資料：內容清空，帳號、封鎖留著，重新整理後也一樣', async () => {
  const api = await used(); await api.persona.deleteAll();
  for (const a of [api, boot(api.ls)]) {
    assert.equal((await a.auth.me()).email, 'a@example.com'); const p = await a.persona.get(); assert.ok(p.fields.every(f => !f.value) && !p.desc && !p.traits.length);
    assert.deepEqual([(await a.memory.list()).length, (await a.stories.list()).length, (await a.stories.unsaved()).length, (await a.match.likedMe()).length, (await a.scripts.mine()).length, (await a.rooms.memories()).length], [0, 0, 0, 0, 0, 0]);
    assert.equal((await a.home.feed()).length + (await a.home.notifications()).length, 0);
    const l = await a.chat.list(); assert.deepEqual(plain(l.map(c => c.type)), ['twin-self']); assert.equal((await a.chat.messages(l[0].id)).length, 0); assert.deepEqual(plain((await a.safety.listBlocked()).map(x => x.userId)), ['u7']); assert.ok((await a.match.list()).results.length);
  }
});
test('註銷：帳號和資料都不留，並且登出', async () => {
  const api = await used(); await api.auth.deleteAccount(); assert.equal(await api.auth.me(), null); assert.ok(!api.ls[KEY]); assert.ok(!JSON.stringify(api.ls).includes('阿曾') && !JSON.stringify(api.ls).includes('咖啡店'));
  const b = boot(api.ls); assert.equal(await b.auth.me(), null); assert.equal((await b.stories.list()).length, 0); assert.equal((await b.memory.list()).length, 0);
});
test('對方註銷：名字換掉、離開所有名單、72 小時後關閉，保存的故事留著', async () => {
  const api = boot(); await api.auth.signup({ name: '阿曾', email: 'a@example.com' }); const c = (await api.chat.list()).find(x => x.name === '思妤'), story = (await api.stories.inRoom(c.id))[0]; assert.ok(story); const r = await api.stories.save({ kind: 'tree', id: story.id });
  await api.chat.simulateGone(c.id); await new Promise(f => setTimeout(f, 30)); const now = (await api.chat.list()).find(x => x.id === c.id);
  assert.deepEqual([now.name, now.userId, now.gone, !!now.closing_at], ['已註銷的使用者', null, true, true]); await assert.rejects(api.chat.send(c.id, { t: '在嗎' }));
  assert.ok(!(await api.match.list()).results.some(x => x.id === c.userId)); assert.ok(!(await api.match.likedMe()).some(x => x.user.id === c.userId)); assert.equal((await api.stories.inRoom(c.id)).length, 1);
  const s = plain(await api.stories.get(r.id)); assert.deepEqual(s.mates, ['已註銷的使用者']); assert.ok(!s.content.some(x => (x.who || '').includes('思妤'))); assert.ok(!JSON.stringify(plain(await api.home.notifications())).includes('思妤'));
});
