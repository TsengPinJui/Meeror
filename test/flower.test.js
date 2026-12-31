/* 送花後直接聊天：回應前最多兩則，本人回應視同配對成功。前半跑模擬後端，後半跑伺服器 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
function boot(ls = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  /* 示範回應的 6 秒縮成立刻，其餘不變 */
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: (f, ms) => { const t = setTimeout(f, ms === 6000 ? 5 : ms); if (ms !== 6000 && ms > 500) t.unref(); return t; }, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  return Object.assign(win.Api, { ls, later: days => vm.runInContext(`(() => { const n = Date.now; Date.now = () => n() + ${days} * 864e5; })()`, ctx) });
}
const someone = async (api, online) => { await api.match.deck(); const known = (await api.match.likedMe()).map(x => x.user.id).concat((await api.chat.list()).map(c => c.userId)); return (await api.match.list()).results.find(c => !!c.online === online && !known.includes(c.id)); };
const chatOf = async (api, id) => (await api.chat.list()).find(c => c.id === id);
test('送花直接開聊天室：最多兩則，貼圖也算，圖片與劇本不能傳，Twin 不代聊', async () => {
  const api = boot(), c = await someone(api, false), r = await api.match.act(c.id, 'flower', 'deck'); assert.equal(r.status, 'liked'); assert.ok(r.room_id);
  let m = await chatOf(api, r.room_id); assert.deepEqual({ ...m.flower }, { by: 'me', sent: 0 }); assert.equal(m.mode, 'takeover'); assert.equal((await api.chat.messages(r.room_id)).length, 0);
  await api.chat.twinMode(r.room_id, 'watch'); await api.chat.twinAll(true); assert.equal((await chatOf(api, r.room_id)).mode, 'takeover');
  await assert.rejects(api.chat.send(r.room_id, { kind: 'image', image: 'x' }), /文字和貼圖/); await assert.rejects(api.chat.send(r.room_id, { kind: 'invite', script: 's1' }), /文字和貼圖/);
  await api.chat.send(r.room_id, { t: '嗨' }); await api.chat.send(r.room_id, { kind: 'sticker', sticker: 'yao01' }); await assert.rejects(api.chat.send(r.room_id, { t: '第三則' }), /對方回應後/);
  await new Promise(f => setTimeout(f, 40)); assert.equal((await api.chat.messages(r.room_id)).length, 2); assert.ok(!(await api.match.likedMe()).some(x => x.user.id === c.id));
  assert.equal((await api.match.act(c.id, 'flower')).room_id, r.room_id); await assert.rejects(api.chat.send(r.room_id, { t: '再送一次花也不會重來' }), /對方回應後/);
  await assert.rejects(boot(api.ls).chat.send(r.room_id, { t: '重新整理也一樣' }), /對方回應後/);
});
test('對方回應後配對成功，不再限制則數', async () => {
  const api = boot(), c = await someone(api, true), { room_id } = await api.match.act(c.id, 'flower', 'deck'), got = new Promise(f => api.realtime.subscribe('matches', f));
  await api.chat.send(room_id, { t: '嗨' }); await api.chat.send(room_id, { t: '你好' }); assert.equal((await got).user_id, c.id);
  assert.equal((await chatOf(api, room_id)).flower, null); assert.equal((await api.match.likedMe()).find(x => x.user.id === c.id).status, 'matched'); for (let i = 0; i < 3; i++) await api.chat.send(room_id, { t: '繼續' + i });
  assert.equal((await api.match.deck()).done.find(x => x.user.id === c.id).status, 'matched'); await assert.rejects(api.match.undo(), /不能反悔/);
});
test('反悔送花：還沒傳訊息可以，聊天室一起收回；傳過就不行', async () => {
  const api = boot(), c = await someone(api, false); let r = await api.match.act(c.id, 'flower', 'deck'); await api.match.undo(); assert.equal(await chatOf(api, r.room_id), undefined);
  r = await api.match.act(c.id, 'flower', 'deck'); await api.chat.send(r.room_id, { t: '嗨' }); assert.equal((await api.match.deck()).done.pop().talked, true); await assert.rejects(api.match.undo(), /不能反悔/);
});
test('收花的人：喜歡我與聊天列表都看得到；回應、喜歡都會配對；略過就從列表消失', async () => {
  const like = async api => (await api.match.likedMe()).find(x => x.user.id === 'u6');
  let api = boot(), l = await like(api); assert.equal(l.kind, 'flower'); assert.ok(l.message); let c = await chatOf(api, l.room_id); assert.equal(c.flower.by, 'mate'); assert.equal(c.unread, 2);
  await api.chat.send(l.room_id, { t: '嗨，謝謝你的花' }); assert.equal((await like(api)).status, 'matched'); assert.equal((await chatOf(api, l.room_id)).flower, null);
  api = boot(); await api.match.act('u6', 'like'); assert.equal((await chatOf(api, l.room_id)).flower, null); assert.equal((await api.chat.messages(l.room_id)).length, 2);
  api = boot(); await api.match.deck(); await api.match.act('u6', 'pass', 'deck'); assert.equal(await chatOf(api, l.room_id), undefined); assert.equal(await like(api), undefined); await api.match.undo(); assert.ok(await chatOf(api, l.room_id));
  api = boot(); for (const x of (await api.match.likedMe()).filter(x => x.kind === 'like')) { const had = (await api.chat.list()).some(c => c.userId === x.user.id), r = await api.match.act(x.user.id, 'flower'), c = await chatOf(api, r.room_id); assert.equal(r.status, 'matched'); assert.equal(c.flower, null); if (!had) assert.equal(c.mode, 'takeover'); }   // 對方早就喜歡我
});
test('伺服器：兩則上限、同時送出也擋得住、只有本人回應才算、送花不會重新計算', async () => {
  const open = require('../server/store.js'), social = require('../server/social.js'), store = open(':memory:'), won = []; ['a', 'b', 'c'].forEach(u => store.users.add(u, 'h' + u));
  const { api, system } = social.create({ store, onMatch: async (...x) => { won.push(x); await system.openRoom(x[0], x[1]); } }), id = await system.openFlower('a', 'b'), say = (u, text, type = 'text') => api.send(u, id, { type, content: type === 'text' ? { text } : { sticker: 'yao01', image: 'x', script: 's' } }), stop = s => x => x.status === s;
  assert.deepEqual((await api.chats('b'))[0].flower, { by: 'mate', sent: 0 }); await assert.rejects(api.messages('c', id), stop(404));
  await assert.rejects(say('a', '', 'image'), stop(409)); await assert.rejects(api.mode('b', id, { mode: 'watch' }), stop(409)); await api.modeAll('b', { on: true }); assert.equal((await api.chats('b'))[0].mode, 'takeover');
  assert.equal((await system.twinPost('b', id, '你好')).reason, 'flower'); await assert.rejects(system.canPlay('b', id), stop(409));
  const all = await Promise.allSettled(['1', '2', '3', '4'].map(t => say('a', t))); assert.equal(all.filter(x => x.status === 'fulfilled').length, 2);
  assert.equal(await system.openFlower('a', 'b'), id); await assert.rejects(say('a', '5'), stop(409)); assert.equal(won.length, 0);
  await say('b', '謝謝'); assert.deepEqual(won, [['a', 'b', id]]); await say('a', '5'); await say('a', '6'); assert.equal((await api.chats('a'))[0].flower, null);
  const two = await system.openFlower('a', 'c'); assert.equal(await system.openFlower('c', 'a'), two); assert.equal((await api.chats('c'))[0].flower, null);   // 互相送花
});
