/* 劇集：規則與權限（js/engine/series.js 配真的資料庫）、伺服器介面、操作版的模擬後端 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const Q = require('../js/engine/series.js'), R = require('../js/engine/social.js'), Covers = require('../js/engine/covers.js'), openStore = require('../server/store.js'), { createServer } = require('../server/index.js'), root = path.join(__dirname, '..');
const plain = x => JSON.parse(JSON.stringify(x)), ids = l => Array.from(l, x => x.id), DAY = 864e5;

/* a、b、c 三位作者。a1、a2 是 a 的公開劇本，a3 還沒公開；b1、b2、c1 公開 */
function setup() {
  let t = Date.parse('2027-01-03T00:00:00Z'); const store = openStore(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'meeror-')), 't.db')), blocks = new Set(), W = {}, put = (id, owner_id, status = 'public', share = true) => { W[id] = { id, owner_id, title: '劇本' + id, status, share }; };
  ['a1', 'a2'].forEach(x => put(x, 'a')); put('a3', 'a', 'draft'); ['b1', 'b2'].forEach(x => put(x, 'b')); put('c1', 'c');
  const hooks = { script: async (u, id) => { const w = W[id]; if (!w) return null; const open = ['public', 'delisted'].includes(w.status); return { ...w, listed: w.status === 'public', share: open && w.share, play: open, card: { id, title: w.title, cover: '', theme: '科幻', secret: '簡介' } }; }, name: async u => '作者' + u, blocked: async (u, o) => blocks.has(u + o), ownsCover: async (u, c) => c === 'file:' + u };
  const lib = Q.create({ store, hooks, clock: () => t }); return { store, W, put, blocks, lib, a: lib.forUser('a'), b: lib.forUser('b'), c: lib.forUser('c'), wait: d => { t += d * DAY; } };
}
const join = async (x, id, sid, who) => { const d = await x.a.invite(id, { script_id: sid }); await x[who].respond(d.invites.find(i => i.script_id === sid).id, { accept: true }); return x.a.get(id); };

test('建立劇集：要有名稱，一律從私人開始，封面只能用自己上傳的', async () => {
  const x = setup(); await assert.rejects(x.a.create({ title: '  ' }), /取名/); await assert.rejects(x.a.create({ title: '雨', cover: 'file:b' }), /封面/);
  const s = await x.a.create({ title: '  雨的   故事 ', summary: '第一行\n第二行', cover: 'file:a' }); assert.equal(s.title, '雨的 故事'); assert.equal(s.summary, '第一行\n第二行'); assert.equal(s.cover, 'file:a'); assert.equal(s.publication_status, 'draft'); assert.equal(s.mine, true); assert.deepEqual(s.items, []); assert.deepEqual(s.rights, { read: true, share: false });
  assert.equal((await x.a.update(s.id, { title: '長'.repeat(90) })).title.length, Q.LIMIT.title); assert.equal((await x.a.update(s.id, { summary: '' })).summary, ''); await assert.rejects(x.a.update(s.id, { title: '' }), /取名/); assert.equal((await x.a.update(s.id, { cover: '' })).cover, '');
});
test('創建劇本時就能放進新的劇集；草稿也可以先放，但別人看不到', async () => {
  const x = setup(), s = await x.a.create({ title: '新系列', script_id: 'a3' }); assert.deepEqual(s.scripts, ['a3']); assert.equal(s.items[0].hidden, true); assert.equal(s.items[0].why, '還沒公開');
  await x.a.publish(s.id); assert.deepEqual(await x.b.list(), []); const seen = await x.b.get(s.id); assert.equal(seen.count, 0); assert.ok(!JSON.stringify(seen).includes('a3'));   // 連名稱和數量都不透露
  x.W.a3.status = 'public'; assert.deepEqual((await x.b.list())[0].scripts, ['a3']); await assert.rejects(x.a.create({ title: '偷放', script_id: 'b1' }), /先邀請/); assert.equal((await x.a.mine()).length, 1);
});
test('只有創建者可以新增、移出、排順序、邀請、公開和刪除', async () => {
  const x = setup(), { id } = await x.a.create({ title: '系列' }); await x.a.add(id, { script_id: 'a1' }); await x.a.publish(id); await join(x, id, 'b1', 'b');
  for (const u of [x.b, x.c]) for (const f of [u.add(id, { script_id: 'b2' }), u.drop(id, 'b1'), u.drop(id, 'a1'), u.order(id, { ids: ['b1', 'a1'] }), u.invite(id, { script_id: 'c1' }), u.update(id, { title: '改名' }), u.publish(id), u.delist(id), u.remove(id)]) await assert.rejects(f, /只有劇集創建者/);
  assert.deepEqual((await x.a.get(id)).scripts, ['a1', 'b1']); assert.equal((await x.a.get(id)).title, '系列');
});
test('私人的劇集別人打不開，也不說它存在', async () => {
  const x = setup(), { id } = await x.a.create({ title: '秘密', script_id: 'a1' }); await assert.rejects(x.b.get(id), e => e.status === 404 && !/秘密/.test(e.message)); await assert.rejects(x.b.update(id, { title: 'x' }), e => e.status === 404); assert.deepEqual(await x.b.list(), []); assert.deepEqual(await x.b.of('a1'), []); assert.deepEqual(ids(await x.a.of('a1')), [id]); await assert.rejects(x.b.shareLink(id, { type: 'read' }), /找不到/); await assert.rejects(x.a.shareLink(id, { type: 'read' }), /公開之後/);
});
test('別人的劇本一定要先邀請、本人同意才加入', async () => {
  const x = setup(), { id } = await x.a.create({ title: '合輯' }); await assert.rejects(x.a.add(id, { script_id: 'b1' }), /先邀請/); await assert.rejects(x.a.add(id, { script_id: '沒有' }), /找不到/); await assert.rejects(x.a.invite(id, { script_id: 'a1' }), /直接加入/);
  const d = await x.a.invite(id, { script_id: 'b1' }); assert.deepEqual(d.scripts, []); assert.equal(d.invites[0].status, 'pending'); await assert.rejects(x.a.invite(id, { script_id: 'b1' }), /正在等/);
  const [i] = (await x.b.inbox()).invites; assert.equal(i.from.name, '作者a'); assert.equal(i.series.title, '合輯'); assert.equal(i.script.title, '劇本b1'); assert.equal((await x.b.get(id)).title, '合輯');   // 受邀的人可以先看私人的劇集
  for (const u of [x.a, x.c]) await assert.rejects(u.respond(i.id, { accept: true }), /失效/); assert.deepEqual((await x.a.get(id)).scripts, []); await assert.rejects(x.b.cancel(i.id), /處理過/);
  await x.b.respond(i.id, { accept: true }); const v = await x.a.get(id); assert.deepEqual(v.scripts, ['b1']); assert.deepEqual(v.invites, []); assert.equal(v.items[0].mine, false); await assert.rejects(x.b.respond(i.id, { accept: false }), /失效/);
  const [n] = (await x.a.inbox()).answers; assert.equal(n.status, 'accepted'); assert.equal(n.who, '作者b'); x.wait(15); assert.deepEqual((await x.a.inbox()).answers, []);
  await assert.rejects(x.b.drop(id, 'b1'), /只有劇集創建者/);   // 同意之後作者不能自己移出
  assert.deepEqual(ids(await x.b.of('b1')), [id]); assert.deepEqual(await x.c.of('b1'), []);   // 作者知道自己的劇本在哪裡，別人看不到私人的劇集
});
test('婉拒就不會加入，30 天內不能再邀；收回的邀請不能再同意', async () => {
  const x = setup(), { id } = await x.a.create({ title: '合輯' }); let d = await x.a.invite(id, { script_id: 'b1' }); await x.b.respond(d.invites[0].id, { accept: false }); d = await x.a.get(id); assert.deepEqual(d.scripts, []); assert.equal(d.invites[0].status, 'declined'); assert.equal((await x.a.inbox()).answers[0].status, 'declined'); await assert.rejects(x.b.get(id), /找不到/); await assert.rejects(x.a.invite(id, { script_id: 'b1' }), /30 天後/);
  x.wait(31); assert.deepEqual((await x.a.get(id)).invites, []); d = await x.a.invite(id, { script_id: 'b1' }); const iid = d.invites[0].id; await x.a.cancel(iid); await assert.rejects(x.b.respond(iid, { accept: true }), /失效/); assert.deepEqual((await x.b.inbox()).invites, []); await x.a.invite(id, { script_id: 'b1' });   // 收回後可以再邀
});
test('受邀期間移出、重複與上限：移出後要重新邀請，等待中的邀請有上限', async () => {
  const x = setup(), { id } = await x.a.create({ title: '合輯' }); await join(x, id, 'b1', 'b'); await assert.rejects(x.a.invite(id, { script_id: 'b1' }), /已經在劇集/); await x.a.drop(id, 'b1'); await assert.rejects(x.a.add(id, { script_id: 'b1' }), /先邀請/); await assert.rejects(x.a.drop(id, 'b1'), /不在劇集/); assert.equal((await x.a.invite(id, { script_id: 'b1' })).invites.length, 1);
  for (let i = 0; i < Q.LIMIT.pending; i++) x.put('z' + i, 'c'); for (let i = 0; i < Q.LIMIT.pending - 1; i++) await x.a.invite(id, { script_id: 'z' + i }); await assert.rejects(x.a.invite(id, { script_id: 'z19' }), /最多等/);
});
test('沒公開的別人劇本不能邀請，封鎖的人之間也不行', async () => {
  const x = setup(), { id } = await x.a.create({ title: '合輯' }); x.put('b9', 'b', 'draft'); await assert.rejects(x.a.invite(id, { script_id: 'b9' }), e => /沒有公開/.test(e.message) && !/劇本b9/.test(e.message)); x.blocks.add('ba'); await assert.rejects(x.a.invite(id, { script_id: 'b1' }), /不能邀請/);
});
test('作者下架或改私人後，別人在劇集裡看不到；創建者只看到名稱；刪除就整個移出', async () => {
  const x = setup(), { id } = await x.a.create({ title: '合輯', script_id: 'a1' }); await x.a.publish(id); await join(x, id, 'b1', 'b'); assert.equal((await x.c.get(id)).count, 2);
  for (const st of ['delisted', 'draft', 'violation']) { x.W.b1.status = st; const v = await x.c.get(id); assert.equal(v.count, 1); assert.ok(!JSON.stringify(v).includes('b1')); assert.deepEqual(await x.c.of('b1'), []); const own = (await x.a.get(id)).items[1]; assert.deepEqual([own.hidden, own.title, own.why, own.secret], [true, '劇本b1', '作者目前沒有公開', undefined]); }
  x.W.b1.status = 'public'; assert.equal((await x.c.get(id)).count, 2); delete x.W.b1; await x.lib.system.scriptGone('b1'); assert.deepEqual((await x.a.get(id)).scripts, ['a1']); assert.equal((await x.store.find('series_invites', {})).length, 0);
});
test('公開、下架、重新公開：下架後劇本庫看不到，連結仍打得開，公開時間不變', async () => {
  const x = setup(), { id } = await x.a.create({ title: '系列', script_id: 'a1' }), p = await x.a.publish(id); assert.equal(p.publication_status, 'public'); assert.deepEqual(ids(await x.b.list()), [id]); x.wait(1); const d = await x.a.delist(id); assert.equal(d.publication_status, 'delisted'); assert.deepEqual(await x.b.list(), []); assert.deepEqual(await x.b.of('a1'), []); assert.equal((await x.b.get(id)).count, 1); assert.equal((await x.a.publish(id)).published_at, p.published_at);
});
test('分享連結：關掉分享或撤銷就失效，只放作者允許分享的劇本', async () => {
  const x = setup(), { id } = await x.a.create({ title: '系列', script_id: 'a1' }); await x.a.add(id, { script_id: 'a2' }); await x.a.add(id, { script_id: 'a3' }); await x.a.publish(id); x.W.a2.share = false;
  const l = await x.b.shareLink(id, { type: 'read' }); assert.equal((await x.b.shareLink(id, { type: 'read' })).token, l.token); await assert.rejects(x.b.shareLink(id, { type: 'edit' }), /沒有這種/); const o = await x.c.openLink(l.token); assert.equal(o.type, 'read'); assert.deepEqual(o.series.scripts, ['a1']); assert.equal(o.series.invites, undefined); assert.ok(!/a2|a3/.test(JSON.stringify(o)));
  const own = await x.a.openLink(l.token); assert.deepEqual(own.series.scripts, ['a1']); assert.equal(own.series.invites, undefined);   // 創建者自己打開，看到的和別人一樣
  await x.a.update(id, { share_permission: false }); await assert.rejects(x.c.openLink(l.token), /失效/); await assert.rejects(x.b.shareLink(id, { type: 'play' }), /不開放/); await x.a.update(id, { share_permission: true }); assert.ok(await x.c.openLink(l.token)); await assert.rejects(x.c.revokeLink(l.token), /找不到/); await x.a.revokeLink(l.token); await assert.rejects(x.c.openLink(l.token), /失效/);
});
test('順序由創建者決定；沒列到的接在後面，不認得的不理會；同時加入不會互相蓋掉', async () => {
  const x = setup(), { id } = await x.a.create({ title: '系列' }); await Promise.all(['a1', 'a2', 'a3', 'a1'].map(s => x.a.add(id, { script_id: s }))); assert.deepEqual((await x.a.get(id)).scripts, ['a1', 'a2', 'a3']); assert.deepEqual((await x.a.order(id, { ids: ['a3', '沒有', 'a1'] })).scripts, ['a3', 'a1', 'a2']); assert.deepEqual((await x.a.order(id, null)).scripts, ['a3', 'a1', 'a2']);
});
test('同一部劇本可以在好幾個劇集；刪除劇集只拆開，註銷就清乾淨', async () => {
  const x = setup(), p = await x.a.create({ title: '一', script_id: 'a1' }), q = await x.a.create({ title: '二', script_id: 'a1' }), r = await x.b.create({ title: '三' }); await x.b.publish(r.id); await x.b.invite(r.id, { script_id: 'a1' }); assert.equal((await x.a.of('a1')).length, 2); await x.a.publish(p.id); await x.a.shareLink(p.id, { type: 'read' });
  await x.a.remove(p.id); await assert.rejects(x.a.get(p.id), /找不到/); assert.ok(x.W.a1); assert.deepEqual(ids(await x.a.of('a1')), [q.id]); assert.equal((await x.store.find('series_links', {})).length, 0);
  await x.lib.system.wipeUser('a'); assert.deepEqual(await x.a.mine(), []); assert.equal((await x.store.find('series_invites', {})).length, 0); assert.equal((await x.store.find('series_scripts', {})).length, 0); assert.ok(await x.b.get(r.id));
});
test('加入劇本的排列：衍生劇本、我的劇本、其他作者', () => {
  const w = (id, mine, parent, origin) => ({ id, mine, parent: parent ? { id: parent } : null, origin: origin ? { id: origin } : null }), all = [w('o1', false), w('o2', false, 'o1'), w('m1', true), w('m2', true, 'o9'), w('d1', false, 'm1'), w('d2', true, 'm1'), w('d3', false, 'd1', 'm1'), w('in', false), w('d4', false, 'in')], g = Q.sortPicks(all, ['in']);
  assert.deepEqual(ids(g.derived), ['d1', 'd2', 'd3', 'd4']); assert.deepEqual(ids(g.mine), ['m1', 'm2']); assert.deepEqual(ids(g.others), ['o1', 'o2']); const loop = [w('p', false, 'q'), w('q', false, 'p')]; assert.equal(Q.sortPicks(loop, []).others.length, 2);
});
test('劇集在用的封面不會被清掉，沒人用的一天後清掉', async () => {
  let t = Date.parse('2027-01-03T00:00:00Z'); const store = openStore(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'meeror-')), 't.db')), kept = new Set(['p1', 'p2']), put = id => store.batch([{ put: 'cover_files', row: { id, owner_id: 'a', created_at: new Date(t).toISOString() } }]);
  const cv = Covers.create({ store, files: { remove: async k => kept.delete(k), put: async () => {} }, clock: () => t, used: async () => [] }); for (const p of ['covers/p1.jpg', 'covers/p2.jpg']) await put(p);
  const keys = (await store.find('cover_files', {})).map(r => r.id); assert.equal(keys.length, 2); await store.batch([{ put: 'series', row: { id: 's', owner_id: 'a', title: 'x', summary: '', cover: 'file:' + keys[0], publication_status: 'draft', share_permission: 1, published_at: null, created_at: '', updated_at: '' } }]); t += 2 * DAY; assert.equal(await cv.system.sweep(), 1); assert.deepEqual((await store.find('cover_files', {})).map(r => r.id), [keys[0]]);
});
test('聊天室可以傳劇集，只收編號和名稱', () => { const c = R.cleanContent('series', { series: 'se1', title: '雨的故事', html: '<b>' }); assert.deepEqual(c, { series: 'se1', title: '雨的故事' }); });

/* ---------- 伺服器 ---------- */
test('伺服器：兩個帳號走完邀請；刪掉劇本就從劇集移出；伺服器端也擋下別人', async t => {
  const srv = createServer({ env: {}, model: require('./fake-model')(), file: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'meeror-')), 't.db') }); await new Promise(r => srv.listen(0, r)); t.after(() => new Promise(r => { srv.close(r); srv.closeAllConnections(); })); const base = `http://localhost:${srv.address().port}`;
  const who = async () => { const { token } = await (await fetch(base + '/v1/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json(); return async (m, p, b) => { const r = await fetch(base + '/v1' + p, { method: m, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }); return { s: r.status, d: await r.json() }; }; };
  const a = await who(), b = await who(), mk = async (u, title) => { const { d } = await u('POST', '/scripts', {}); await u('PATCH', `/scripts/${d.id}/modules/basic`, { title }); return d.id; };
  const mine = await mk(a, '一號'), { d: s } = await a('POST', '/series', { title: '伺服器的劇集', script_id: mine }); assert.deepEqual(s.scripts, [mine]); assert.equal(s.items[0].why, '還在製作'); assert.equal((await fetch(base + '/v1/series')).status, 401);
  assert.equal((await b('GET', '/series/' + s.id)).s, 404); await a('POST', `/series/${s.id}/publish`); assert.deepEqual((await b('GET', '/series')).d, []); assert.equal((await b('GET', '/series/' + s.id)).d.count, 0); assert.equal((await b('POST', `/series/${s.id}/scripts`, { script_id: mine })).s, 403); assert.equal((await b('DELETE', `/series/${s.id}/scripts/${mine}`)).s, 403);
  const theirs = await mk(b, '二號'); assert.equal((await a('POST', `/series/${s.id}/scripts`, { script_id: theirs })).s, 404); assert.equal((await a('POST', `/series/${s.id}/invites`, { script_id: theirs })).s, 404);   // 別人還沒公開的劇本，連存不存在都不說
  assert.equal((await a('GET', `/scripts/${mine}/series`)).d[0].title, '伺服器的劇集'); await a('DELETE', '/scripts/' + mine); assert.deepEqual((await a('GET', '/series/' + s.id)).d.scripts, []); assert.equal((await a('DELETE', '/series/' + s.id)).s, 200); assert.equal((await a('GET', '/series/' + s.id)).s, 404);
});

/* ---------- 操作版：瀏覽器的模擬後端 ---------- */
function boot(ls = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; const later = [];
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: (f, ms, ...a) => ms >= 4000 ? later.push(f) : setTimeout(f, ms, ...a), clearTimeout, setInterval, clearInterval, crypto: globalThis.crypto, location: { href: '', hash: '' }, navigator: {}, document: { addEventListener() {}, createElement: () => ({}) }, structuredClone, AbortController, AbortSignal, TextEncoder, TextDecoder });
  const ctx = vm.createContext(win); [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  return Object.assign(win.Api, { ls, pass: async ms => { vm.runInContext(`(() => { const n = Date.now; Date.now = () => n() + ${ms}; })()`, ctx); for (const f of later.splice(0)) await f(); } });
}
test('操作版：示範的邀請同意後加入，再打開也還在', async () => {
  const api = boot(), { series } = api, l = plain(await series.list()); assert.deepEqual(l.map(x => [x.title, x.count, x.mine]), [['下雨的日子，往星星的方向走', 2, false]]); const n = (await api.home.notifications()).filter(x => x.series); assert.equal(n.length, 1); const i = n[0].series.invite; assert.equal(i.from.name, '思妤'); assert.equal(i.script.title, '雨夜書店');
  await series.respond(i.id, { accept: true }); assert.equal((await series.get(l[0].id)).count, 3); await assert.rejects(series.drop(l[0].id, 'w1'), /只有劇集創建者/); assert.deepEqual(ids(await series.of('w1')), [l[0].id]); assert.equal((await api.home.notifications()).filter(x => x.series).length, 0);
  const again = boot(api.ls); assert.equal((await again.series.get(l[0].id)).count, 3); assert.equal((await again.series.inbox()).invites.length, 0);
});
test('操作版：從創建中的劇本開新劇集、邀請別人、收到同意與婉拒', async () => {
  const api = boot(), { series } = api, seen = []; api.realtime.subscribe('series', e => seen.push(plain(e))); const d = await api.studio.create({}), s = await series.create({ title: '我的系列', script_id: d.id }); assert.equal(s.items[0].why, '還在製作'); assert.equal(s.count, 1);
  const all = await api.scripts.list(), by = u => all.find(w => w.creator_user_id === u && !w.mine), yes = by('u2'), no = by('u7'); assert.ok(yes && no); await series.invite(s.id, { script_id: yes.id }); await series.invite(s.id, { script_id: no.id }); assert.equal((await series.mine())[0].waiting, 2); assert.deepEqual(plain((await series.get(s.id)).scripts), [d.id]);
  await api.pass(6000); const v = plain(await series.get(s.id)); assert.deepEqual(v.scripts, [d.id, yes.id]); assert.deepEqual(v.invites.map(i => i.status), ['declined']); assert.deepEqual(seen.map(e => e.status).sort(), ['accepted', 'declined']);
  await api.studio.remove(d.id); assert.deepEqual(plain((await series.get(s.id)).scripts), [yes.id]); await series.publish(s.id); const k = await series.shareLink(s.id, { type: 'play' }); assert.equal((await series.openLink(k.token)).series.count, yes.rights.share ? 1 : 0);
});
