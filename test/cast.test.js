/* 招募廣播：同時一則、到期、滿員結束、私人房間的加入權限、封鎖。跑的是瀏覽器用的模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
async function boot(edit, fast) {
  const ls = {}, win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win;
  const timer = (f, ms) => { const t = setTimeout(f, fast && ms === 11000 ? 40 : ms); if (t.unref) t.unref(); return t; };
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: (f, ms) => ms < 1000 ? setTimeout(f, ms) : timer(f, ms), clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), files = [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].map(m => m[1]);
  const load = () => files.forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));
  load(); await win.Api.auth.signup({ name: '小光', email: 'a@example.com' });
  if (edit) { const k = Object.keys(ls).find(k => { try { return JSON.parse(ls[k]).sessions; } catch (e) { return false; } }), db = JSON.parse(ls[k]); edit(db); ls[k] = JSON.stringify(db); load(); }
  return Object.assign(win.Api, { later: ms => vm.runInContext(`(() => { const n = Date.now; Date.now = () => n() + ${ms}; })()`, ctx) });
}
const kinds = l => l.map(c => c.kind).join();
test('一次一則；到期後才能再發，停止後馬上可以', async () => {
  const { rooms, later } = await boot(), n = (await rooms.broadcasts()).length; assert.ok(n > 0);
  const r = await rooms.broadcast({ scriptId: 's1' }); assert.equal(r.visibility, 'private'); assert.ok(r.cast); assert.equal(kinds(await rooms.broadcasts()).startsWith('mine'), true);
  const before = (await rooms.list('mine')).length; await assert.rejects(rooms.broadcast({ scriptId: 's4' }), /已經有一則/); assert.equal((await rooms.list('mine')).length, before);   // 被拒絕時不留下空房間
  later(11 * 60000); assert.equal((await rooms.get(r.id)).cast, null); assert.equal((await rooms.broadcasts()).length, n);
  assert.ok((await rooms.broadcast({ roomId: r.id })).cast); assert.equal((await rooms.stopBroadcast(r.id)).cast, null); assert.ok((await rooms.broadcast({ roomId: r.id })).cast);
});
test('有人加入就結束招募並提醒房主，關閉房間後消失', async () => {
  const { rooms, realtime } = await boot(null, true), ev = []; realtime.subscribe('broadcasts', e => ev.push(e.type)); const r = await rooms.broadcast({ scriptId: 's1' });
  await new Promise(ok => setTimeout(ok, 150)); const l = await rooms.broadcasts(); assert.equal(l[0].kind, 'ready'); assert.ok(l[0].mate); assert.ok(!kinds(l).includes('mine')); assert.ok(ev.includes('joined')); assert.equal((await rooms.get(r.id)).cast, null);
  await rooms.quit(r.id); assert.ok((await rooms.broadcasts()).every(c => c.kind === 'open'));
});
test('加入別人的招募；單人劇本、不是房主不能廣播；封鎖的人不出現', async () => {
  const { rooms } = await boot(), c = (await rooms.broadcasts())[0]; const r = await rooms.join(c.room_id); assert.ok(r.my_seat); assert.ok((await rooms.broadcasts()).every(x => x.room_id !== c.room_id));
  await assert.rejects(rooms.broadcast({ roomId: c.room_id }), /房主/); await assert.rejects(rooms.broadcast({ scriptId: 's6' }), /雙人/);
  const b = await boot(db => { db.blocked = ['p4', 'p3']; }); assert.equal((await b.rooms.broadcasts()).length, 0);
});
test('開始前房主可以切換公開或私人；別人的房間不行', async () => {
  const { rooms } = await boot(), r = await rooms.create('s1', 'private'), pub = async () => (await rooms.list('public')).some(x => x.id === r.id);
  assert.equal(await pub(), false); assert.equal((await rooms.setVisibility(r.id, 'public')).visibility, 'public'); assert.equal(await pub(), true); assert.equal((await rooms.setVisibility(r.id, 'private')).visibility, 'private'); assert.equal(await pub(), false);
  const o = (await rooms.list('public')).find(x => !x.is_owner); await assert.rejects(rooms.setVisibility(o.id, 'private'), /房主/);
});
