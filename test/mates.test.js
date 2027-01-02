/* 一起玩完 2 場才能看同伴的個人卡片（js/engine/mates.js）：怎麼算一場、每一條看得到卡片的路、再來一場的邀請、伺服器與畫面 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const MT = require('../js/engine/mates.js'), Social = require('../server/social.js'), { createServer } = require('../server/index.js'), { mk, script } = require('./kit.js'), fake = require('./fake-model.js'), root = path.join(__dirname, '..'), plain = x => JSON.parse(JSON.stringify(x));
/* 瀏覽器用的模擬後端。games：[編號, 同伴, 其他欄位]，預設是完成的；hide 是作者關閉玩家簡介的劇本 */
async function boot(games, { friends, hide = [] } = {}) {
  const ls = {}, win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; const timer = (f, ms) => { const t = setTimeout(f, ms > 1000 ? ms / 20 : ms); if (t.unref && ms > 1000) t.unref(); return t; };
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: timer, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder });
  const ctx = vm.createContext(win), files = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].map(m => m[1]), load = () => { files.forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f })); win.MOCK_DATA.scripts.forEach(s => { if (hide.includes(s.id)) s.match_limits = { hide_profiles: true }; }); };
  load(); await win.Api.auth.signup({ name: '小光', email: 'a@example.com' }); const k = Object.keys(ls).find(k => { try { return JSON.parse(ls[k]).sessions; } catch (e) { return false; } }), db = JSON.parse(ls[k]);
  db.sessions = games.map(([id, who, more], i) => ({ id, script_id: 's2', status: 'completed', ended_by: 'ending', completed_at: `2027-01-01T0${i}:00:00Z`, mate: { id: who, name: '' }, ...more })); if (friends) db.friends = friends; ls[k] = JSON.stringify(db); load(); return win.Api;
}
const ONE = { left: 1, need: 2 }, TWO = { left: 2, need: 2 }, locked = k => e => { assert.deepEqual(plain(e.lock), k); assert.match(e.message, new RegExp(`一起玩完 ${k.left} 場`)); return true; }, shut = re => e => { assert.equal(e.lock || null, null); assert.match(e.message, re); return true; };

test('怎麼算一場：走到結局、同意結束、角色死亡後離開都算；離開、結束並保存、一個人走完、試玩都不算', () => {
  const g = o => MT.counts({ status: 'completed', ended_by: 'ending', ...o }); ['ending', 'agreed', 'player', 'fallen', undefined].forEach(x => assert.equal(g({ ended_by: x }), true, x)); ['partner_left', 'away', 'left'].forEach(x => assert.equal(g({ ended_by: x }), false, x));
  for (const o of [{ status: 'playing' }, { tryout: true }, { alone: true }]) assert.equal(g(o), false); assert.deepEqual([0, 1, 2, 3].map(MT.lock), [TWO, ONE, null, null]); assert.equal(MT.say('小米', TWO), '一起玩完 2 場，就能看小米的個人卡片'); assert.equal(MT.say('小米', ONE), '再一起玩完 1 場，就能看小米的個人卡片'); assert.equal(MT.pairKey('b', 'a'), MT.pairKey('a', 'b'));
});
test('還沒一起玩過：推薦玩家只看得到紀錄和風格，聊天室的路也看不到', async () => {
  const api = await boot([]), p = plain(await api.playmatch.profile('p2', 's2')); assert.equal(p.card, null); assert.deepEqual(p.lock, TWO); assert.ok(p.record.completion && p.style.length); assert.ok(!JSON.stringify(p).includes('喜歡氛圍好的故事')); await assert.rejects(api.profile.of('p2'), locked(TWO)); await assert.rejects(api.friends.card('p2'));
});
test('玩完 1 場：每一條路都看不到，並說還差 1 場；加朋友照舊，成為朋友也還看不到', async () => {
  const api = await boot([['a', 'p2']]), m = plain(await api.friends.mate('a')); assert.deepEqual([m.card, m.lock, m.unlocked, m.again, m.status], [false, ONE, 0, true, 'none']);
  await assert.rejects(api.friends.card('p2', 'a'), locked(ONE)); await assert.rejects(api.profile.of('p2'), locked(ONE)); assert.equal((await api.playmatch.profile('p2', 's2')).card, null);
  const b = await boot([['a', 'p4']], { friends: { list: [], sent: [], received: [{ userId: 'p4', at: '2027-01-01T00:00:00Z' }] } }), n = plain((await b.home.notifications()).find(x => x.friend)).friend; assert.deepEqual([n.card, n.lock], [false, ONE]); await assert.rejects(b.friends.card('p4'), locked(ONE));
  assert.equal((await b.friends.respond('p4', true)).status, 'friend'); const c = (await b.chat.list()).find(x => x.userId === 'p4'); assert.deepEqual(plain(c.lock), ONE); await assert.rejects(b.profile.of('p4'), locked(ONE));
});
test('玩完 2 場就開放，不同劇本也算；只有讓它開放的那一場會說一聲', async () => {
  const api = await boot([['a', 'p2'], ['b', 'p2', { script_id: 's1' }], ['c', 'p2', { script_id: 's4' }]], { friends: { list: [{ userId: 'p2', at: '' }], sent: [], received: [] } }), at = async id => { const m = plain(await api.friends.mate(id)); return [m.card, m.lock, m.unlocked]; };
  assert.deepEqual([await at('a'), await at('b'), await at('c')], [[true, null, 0], [true, null, 2], [true, null, 0]]); assert.equal((await api.friends.card('p2', 'a')).nickname, '小米'); assert.equal((await api.profile.of('p2')).nickname, '小米'); const p = await api.playmatch.profile('p2', 's2'); assert.equal(p.lock, null); assert.ok(p.card.bio);
  await assert.rejects(api.profile.of('p1'), locked(TWO));   // 和別人玩的不算
});
test('不算數的場次不會湊成 2 場；角色死亡後離開的算', async () => {
  const no = [['t', { tryout: true }], ['l', { ended_by: 'partner_left' }], ['w', { ended_by: 'away' }], ['s', { alone: true }], ['p', { status: 'playing' }]].map(([id, o]) => [id, 'p2', o]); assert.deepEqual(plain((await (await boot([['a', 'p2'], ...no])).friends.mate('a')).lock), ONE); assert.equal((await (await boot([['a', 'p2'], ...no, ['f', 'p2', { ended_by: 'fallen' }]])).friends.mate('f')).unlocked, 2);
});
test('本人或劇本作者關閉時，玩幾場都看不到，也不說再玩就看得到', async () => {
  const own = await boot([['a', 'p5'], ['b', 'p5']]); for (const id of ['a', 'b']) { const m = plain(await own.friends.mate(id)); assert.deepEqual([m.card, m.lock, m.unlocked], [false, null, 0]); } await assert.rejects(own.friends.card('p5', 'b'), shut(/沒有開放/)); await assert.rejects(own.profile.of('p5'), shut(/沒有開放/)); await assert.rejects((await boot([['a', 'p5']])).profile.of('p5'), shut(/沒有開放/));
  const one = await boot([['a', 'p2']], { hide: ['s2'] }), m = plain(await one.friends.mate('a')); assert.deepEqual([m.card, m.lock], [false, null]); await assert.rejects(one.friends.card('p2', 'a'), shut(/作者不開放/));
  const both = await boot([['a', 'p2'], ['b', 'p2']], { hide: ['s2'] }); await assert.rejects(both.profile.of('p2'), shut(/作者不開放/)); assert.equal((await both.friends.mate('b')).unlocked, 0);
  const mix = await boot([['a', 'p2'], ['b', 'p2', { script_id: 's1' }]], { hide: ['s2'] }); assert.deepEqual([(await mix.friends.mate('a')).card, (await mix.friends.mate('b')).card], [false, true]); assert.ok((await mix.profile.of('p2')).nickname);
});
test('封鎖的人玩滿 2 場也看不到；配對頁的人不受影響', async () => {
  const api = await boot([['a', 'p2'], ['b', 'p2'], ['c', 'u1']]); await api.safety.block('p2'); const m = plain(await api.friends.mate('b')); assert.deepEqual([m.status, m.card, m.lock, m.unlocked, m.again], ['unavailable', false, null, 0, false]); await assert.rejects(api.friends.card('p2', 'b'), shut(/找不到/)); await assert.rejects(api.profile.of('p2'), shut(/找不到/)); await assert.rejects(api.playmatch.scriptsWith('p2'));
  const u = plain(await api.friends.mate('c')); assert.deepEqual([u.card, u.lock, u.unlocked], [true, null, 0]); assert.equal((await api.profile.of('u1')).nickname, '思妤'); assert.equal((await api.chat.list()).find(c => c.userId === 'u1').lock, null);
});
test('再來一場：列出兩個人都能玩的雙人劇本，還沒一起玩過的在前；沒有授權的不列', async () => {
  const api = await boot([['a', 'p2']]), l = plain(await api.playmatch.scriptsWith('p2')), all = (await api.playmatch.scripts()).map(s => s.id); assert.ok(l.length > 2); assert.deepEqual(l.at(-1), { id: 's2', title: '霧之記憶', done: true }); assert.ok(l.slice(0, -1).every(x => !x.done && all.includes(x.id))); assert.ok(!(await api.playmatch.scriptsWith('p3')).some(x => x.id === 's1'));
  const r = await api.playmatch.propose('p2', l[0].id); assert.equal(r.seats[1].invited, '小米'); assert.equal(r.visibility, 'private');
});
test('對方婉拒：收回邀請並推播，房間留著，可以改邀其他人', async () => {
  const api = await boot([['a', 'p7']]), r = await api.playmatch.propose('p7', 's1'), say = []; api.realtime.subscribe('lobby:' + r.id, e => say.push(plain(e))); await new Promise(f => setTimeout(f, 300)); assert.deepEqual(say.map(e => [e.type, e.name, e.room.seats[1].invited]), [['declined', '柏宇', '']]); assert.equal((await api.rooms.get(r.id)).status, 'waiting');
  await api.rooms.invite(r.id, 'p2'); await new Promise(f => setTimeout(f, 300)); assert.ok(say.some(e => e.type === 'joined'));
});

/* ---------- 伺服器 ---------- */
test('伺服器：兩人一起玩完才記一筆；單機輪流、結束並保存、聊天室退出都不記，故事刪除後場數還在', async () => {
  const { u, v, sv, store } = mk(), id = await script(u, { interaction: { mode: 'duo', decision: 'both' } }), n = () => sv.system.together('u2', 'u1'), game = async o => { const st = await u.startStory(id, { link: 'online', name: '甲' }); await v.join({ code: st.join_code, name: '乙' }); await u.advance(st.id); if (o) await store.batch([{ put: 'stories', row: { ...await store.get('stories', st.id), ...o } }]); return st.id; };
  let g = await game(); await u.end(g, {}); assert.equal(await n(), 0); await v.end(g, {}); assert.equal(await n(), 1); await u.end(g, {}); assert.equal(await n(), 1); assert.equal(await sv.system.together('u1', 'u1'), 0); assert.equal(await sv.system.together('u1', 'u3'), 0);
  const solo = await game(); const row = await store.get('stories', solo); await store.batch([{ put: 'stories', row: { ...row, turn: { ...row.turn, solo: 'A' } } }]); await u.end(solo, {}); assert.equal((await u.story(solo)).status, 'completed'); assert.equal(await n(), 1);
  const local = await u.startStory(id, { link: 'local', name: '甲', name_b: '乙' }); await u.advance(local.id); await u.end(local.id, {}); assert.equal((await store.find('play_pairs', {})).length, 1);
  await game({ room_id: 'c1' }); await sv.system.stopRoom('c1'); assert.equal(await n(), 1); g = await game({ room_id: 'c2' }); await u.end(g, {}); await v.end(g, {}); await sv.system.wipeRoom('c2'); assert.equal(await store.get('stories', g), null); assert.equal(await n(), 2);
});
test('伺服器：走到結局也算一場', async () => {
  const { u, v, sv, model } = mk(), id = await script(u, { interaction: { mode: 'duo', decision: 'both' } }), st = await u.startStory(id, { link: 'online', name: '甲' }); await v.join({ code: st.join_code, name: '乙' });
  await u.advance(st.id); await u.choose(st.id, { index: 0 }); await v.choose(st.id, { index: 0 }); model.set({ round: x => { x.ending = { reached: true, id: 'e1', reason: '找到出口' }; } }); const s = await u.advance(st.id); assert.equal(s.ended_by, 'ending'); assert.equal(await sv.system.together('u1', 'u2'), 1);
});
test('伺服器 HTTP：場數不夠回 403 並帶還差幾場；滿 2 場、配對認識、看自己都可以', async t => {
  const s = createServer({ env: {}, model: fake(), file: ':memory:' }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => s.close()); const base = 'http://127.0.0.1:' + s.address().port + '/v1';
  const user = async () => { const r = await (await fetch(base + '/session', { method: 'POST', body: '{}' })).json(), f = async (m, p, b) => { const x = await fetch(base + p, { method: m, headers: { Authorization: 'Bearer ' + r.token }, body: b && JSON.stringify(b) }); return { code: x.status, v: await x.json() }; }; f.id = r.user_id; return f; }, [a, b, c] = [await user(), await user(), await user()], see = (x, y) => x('GET', `/users/${y.id}/profile`);
  await b('PUT', '/profile/draft', { nickname: '阿哲', bio: '推理迷', photos: [1, 2, 3].map(hue => ({ kind: 'art', hue })) }); await b('POST', '/profile/publish', {});
  const id = (await a('POST', '/scripts', {})).v.id, P = (m, d) => a('PATCH', `/scripts/${id}/modules/${m}`, d); await P('basic', { title: '霧城', theme: '懸疑', look: 'case', tags: ['推理'], summary: '簡介' }); await P('world', { background: '永夜的城市' }); await P('story', { opening: '在地鐵站醒來', player_a: '記者', player_b: '警察', goal: '離開' }); await P('interaction', { mode: 'duo', decision: 'both' }); await a('POST', `/scripts/${id}/generate`, {});
  const play = async () => { const st = (await a('POST', `/scripts/${id}/stories`, { link: 'online', name: '甲' })).v; await b('POST', '/stories/join', { code: st.join_code, name: '乙' }); await a('POST', `/stories/${st.id}/advance`, {}); await a('POST', `/stories/${st.id}/end`, {}); assert.equal((await b('POST', `/stories/${st.id}/end`, {})).v.status, 'completed'); };
  let r = await see(a, b); assert.deepEqual([r.code, r.v.lock], [403, TWO]); await play(); r = await see(a, b); assert.deepEqual([r.code, r.v.lock], [403, ONE]); assert.match(r.v.error, /再一起玩完 1 場/); assert.ok(!JSON.stringify(r.v).includes('推理迷')); assert.equal((await see(b, a)).code, 403);
  const room = await s.social.system.openRoom(a.id, b.id, 'story'), row = async () => (await a('GET', '/chats')).v.find(x => x.id === room); assert.deepEqual((await row()).lock, ONE); assert.equal((await see(a, b)).code, 403, '成為朋友也要滿 2 場');
  await play(); r = await see(a, b); assert.equal(r.code, 200); assert.ok(r.v.nickname); assert.equal((await see(b, a)).code, 200); assert.equal((await row()).lock, null);
  assert.equal((await see(c, a)).code, 403); assert.equal((await see(c, c)).code, 200); await s.social.system.openRoom(c.id, a.id, 'story'); assert.equal((await see(c, a)).code, 403); await s.social.system.openRoom(a.id, c.id); assert.equal((await see(c, a)).code, 200, '後來配對成功'); await s.social.system.openRoom(a.id, c.id, 'story'); assert.equal((await see(c, a)).code, 200); assert.equal((await a('GET', '/users/nobody/profile')).code, 404);
});
test('伺服器沒有接上劇本服務時，卡片不會開放', async () => { const { store } = mk(); store.users.add('a', '1'); store.users.add('b', '2'); await assert.rejects(Social.create({ store }).api.cardOf('a', 'b'), x => x.status === 403 && x.lock.left === 2); });

/* ---------- 畫面 ---------- */
function screen(o = {}) {
  const win = {}, A = {}, SHEETS = {}, log = [], el = {}, V = { route: 'summary', sum: null, chat: null, sheet: null }, $ = q => el[q] = el[q] || { focus() {} }; for (const f of ['engine/mates.js', 'friends.js']) vm.runInContext(fs.readFileSync(path.join(root, 'js', f), 'utf8'), vm.createContext(win.ctx = win.ctx || { window: win, console }));
  if (!win.MeerorEngine) win.MeerorEngine = { mates: MT }; A.pmSend = v => log.push('邀請 ' + v);
  const F = win.MEEROR_FRIENDS({ TH: require('../js/engine/themes.js'), API: { realtime: { subscribe() {} }, friends: { mate: async () => o.mate }, chat: { list: async () => { log.push('列表'); return []; } }, home: { notifications: async () => [] }, profile: { of: async () => { throw Object.assign(new Error('x'), { lock: o.lock }); } }, playmatch: { scriptsWith: async () => o.scripts || [] } }, S: { chats: [], notes: [], profile: {} }, V, VIEWS: {}, SHEETS, A, $, esc: x => String(x).replace(/</g, '&lt;'), ic: n => `[${n}]`, av: n => `(${n})`, img: () => '', coverUrl: () => '', scriptById: () => ({ genres: ['懸疑'] }), toast: t => log.push(t), failToast: e => log.push('失敗 ' + e.message), render() {}, renderSheet() {}, go: r => { V.route = r; }, openChat() {} });
  return { F, V, A, SHEETS, log, el };
}
const M = o => ({ user_id: 'p2', name: '小米', hue: 1, online: true, status: 'none', card: false, lock: ONE, unlocked: 0, again: true, ...o }), R = (friend, stars) => ({ session: 'a', mate: { id: 'p2', name: '小米', stars }, friend, hue: 1 });
test('結算頁：玩完 1 場才提示；關閉、不能再邀、給低分、還沒算到場數時都不提示', () => {
  const { F } = screen(), h = F.more(R(M())); assert.match(h, /和小米再來一場？/); assert.match(h, /再一起玩完 1 場，就能看小米的個人卡片/); assert.match(h, /data-a="frAgain" data-v="p2"/); assert.ok(F.more(R(M(), 4))); assert.match(F.row(R(M())), /data-a="frLock".*\[lock\]/); assert.match(F.row(R(M())), /加朋友/);
  for (const [why, r] of [['關閉', R(M({ lock: null }))], ['不能再邀', R(M({ again: false }))], ['低分', R(M(), 2)], ['場數還是 0', R(M({ lock: TWO }))], ['已經開放', R(M({ card: true, lock: null }))], ['讀不到', R(null)]]) assert.equal(F.more(r), '', why); assert.doesNotMatch(F.row(R(M({ lock: null }))), /<button class="frface/);
  const on = F.more(R(M({ card: true, lock: null, unlocked: 2 }))); assert.match(on, /小米的個人卡片開放了/); assert.match(on, /data-a="frCard" data-v="p2\|a"/); assert.match(F.row(R(M({ card: true, lock: null, unlocked: 2 }))), /frface new/);
});
test('再來一場：有好幾部時先選，只有一部就直接邀請，沒有就說明', async () => {
  const s = screen({ scripts: [{ id: 's1', title: '星海' }, { id: 's2', title: '霧', done: true }] }); s.V.sum = R(M({ online: false })); await s.A.frAgain('p2'); assert.equal(s.V.sheet.k, 'frAgain'); const h = s.SHEETS.frAgain(s.V.sheet); assert.match(h, /現在不在線/); assert.match(h, /data-a="pmSend" data-v="p2\|s1"/); assert.match(h, /你們一起玩過/);
  const one = screen({ scripts: [{ id: 's1', title: '星海' }] }); one.V.sum = R(M()); await one.A.frAgain('p2'); assert.deepEqual(one.log, ['邀請 p2|s1']); const none = screen(); none.V.sum = R(M()); await none.A.frAgain('p2'); assert.match(none.log[0], /沒有你和小米都能玩/);
});
test('聊天室點頭像：場數不夠時說還差幾場並可以邀請，其他原因照舊顯示原因；玩完會更新聊天列表', async () => {
  const s = screen({ lock: ONE }); s.V.route = 'chatroom'; s.V.chat = { meta: { id: 'c1', userId: 'p2', name: '小米', lock: ONE } }; await s.A.chatCard('p2'); assert.equal(s.V.route, 'chatroom'); assert.equal(s.V.sheet.k, 'frLock'); const h = s.SHEETS.frLock(s.V.sheet); assert.match(h, /再一起玩完 1 場，就能看小米的個人卡片/); assert.match(h, /邀小米再來一場/); assert.deepEqual(s.log, []);
  s.V.chat.meta.closing_at = '2027-01-05'; s.V.sheet = null; await s.A.chatCard('p2'); assert.doesNotMatch(s.SHEETS.frLock(s.V.sheet), /再來一場/); const x = screen({ lock: null }); x.V.chat = { meta: { id: 'c1' } }; await x.A.chatCard('p2'); assert.deepEqual(x.log, ['失敗 x']);
  const y = screen({ mate: M() }), r = R(null); await y.F.load(r); assert.equal(r.friend.name, '小米'); assert.deepEqual(y.log, ['列表']);
});
