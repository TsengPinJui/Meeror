/* 故事的保存、72 小時關閉與分享 */
const test = require('node:test'), assert = require('node:assert/strict'), T = require('../js/engine/stories.js');

const tree = o => T.fromTree({ id: 'p1', script_id: 's1', title: '星海彼端', summary: '簡介', cover: 'SC001', status: 'completed', end: '回家', mate: { name: '思妤' }, at: '2026-12-31T00:00:00Z',
  picks: [{ me: 0, others: [{ name: '思妤', idx: 0 }], decided: 0, texts: ['敲門', '等待'] }, { me: 1, others: [{ name: '思妤', idx: 0 }], decided: 0, texts: ['離開', '留下'] }],
  log: [{ cls: 'sys', t: '私人房間：你和思妤都確認了，故事開始。' }, { cls: 'host', t: '夜裡，思妤看著星空。' }, { cls: '', who: '思妤・觀測員', t: '你聽見了嗎？' },
    { cls: 'me', who: '你・領航員', t: '敲門' }, { cls: '', who: '思妤・觀測員', t: '敲門' }, { cls: 'sys', t: '你們意見一致：敲門' }, { cls: '', who: '船長・劇中角色', t: '進來。' },
    { cls: 'me', who: '你・領航員', t: '留下' }, { cls: '', k: 'mate', who: '思妤・觀測員', t: '離開' }, { cls: 'sys', k: 'rule', t: '意見不同，這一輪由思妤決定（兩人輪流）：離開' }, { cls: 'host', t: '船離開了。' }, { cls: 'sys', t: '結局：回家' }], ...o });

test('保存的完整故事：劇情、雙方選擇與結局都在，也能轉成文字檔', () => {
  const r = tree(); assert.deepEqual(r.content.map(c => c.k), ['note', 'narr', 'mate_say', 'mine', 'mate', 'rule', 'npc', 'mine', 'mate', 'rule', 'narr']); assert.equal(r.rounds, 2); assert.equal(r.content.at(-1).r, 3);
  const t = T.toText(r); for (const x of ['思妤的選擇】離開', '你的選擇】留下', '船長：「進來。」', '結局：回家', '由鏡伴 Meeror 保存']) assert.ok(t.includes(x), x);
});
test('分享版本：不含同伴名字與選擇，附上自己的選擇時也推不出來', () => {
  const r = tree(), a = T.shareView(r, {}), b = T.shareView(r, { picks: true });
  for (const v of [a, b]) { const s = JSON.stringify(v); assert.ok(!s.includes('思妤')); assert.ok(!s.includes('輪流')); assert.ok(!v.content.some(c => ['mate', 'rule', 'note', 'mate_say'].includes(c.k))); assert.ok(!v.content.some(c => c.t === '離開')); assert.equal(v.ending, '回家'); }
  assert.equal(a.picks, null); assert.ok(!a.content.some(c => c.k === 'mine')); assert.deepEqual(b.picks, ['敲門']);   // 「留下」和結果不同，附上就會知道同伴選了「離開」
  assert.equal(b.content.find(c => c.who === '觀測員').t, '你聽見了嗎？');
});
test('AI 雙人故事分享時只放開場，單人故事可以看全文', () => {
  const v = mode => ({ id: 'st1', script_id: 'x', title: '鐘塔', mode, status: 'completed', round: 2, ended_by: 'ending', mine: ['A'], updated_at: '', players: [{ seat: 'A', name: '小安' }].concat(mode === 'duo' ? [{ seat: 'B', name: '阿哲' }] : []), ending: { name: '黎明', reason: '阿哲留了下來' },
    rounds: [{ round: 1, beats: [{ who: 'narrator', text: '開場' }], decisions: [{ seat: 'A', text: '和阿哲進去' }].concat(mode === 'duo' ? [{ seat: 'B', text: '守在門口' }] : []) }, { round: 2, beats: [{ who: '管家', text: '兩人各讓一步' }], decisions: [] }] });
  const duo = T.shareView(T.fromAI(v('duo')), { picks: true }), s = JSON.stringify(duo); assert.ok(duo.cut); assert.deepEqual(duo.content.map(c => c.t), ['開場']); for (const x of ['阿哲', '守在門口', '各讓一步']) assert.ok(!s.includes(x), x); assert.deepEqual(duo.picks, ['和同伴進去']);
  const solo = T.shareView(T.fromAI(v('solo')), { picks: false }); assert.equal(solo.cut, false); assert.equal(solo.content.length, 2);
});
test('關閉期限是 72 小時', () => { const t = '2026-12-31T00:00:00.000Z', c = T.closingAt(t); assert.equal(c, '2027-01-03T00:00:00.000Z'); assert.equal(T.isDue(c, +new Date(c) - 1), false); assert.equal(T.isDue(c, +new Date(c)), true); assert.equal(T.leftText(c, t), '72 小時'); assert.equal(T.leftText(c, +new Date(c) - 90 * 6e4), '1 小時 30 分'); });

/* ---------- 伺服器：權限由後端驗證 ---------- */
test('伺服器：聊天室裡一起玩、退出倒數、保存、關閉後刪除、分享權限', async t => {
  const { createServer } = require('../server/index.js'), fake = require('./fake-model.js'); let now = Date.now(); const model = fake();
  const s = createServer({ env: { AI_PER_MINUTE: '99' }, model, file: ':memory:', clock: () => now }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => s.close()); const base = 'http://127.0.0.1:' + s.address().port + '/v1';
  const user = async () => { const x = await (await fetch(base + '/session', { method: 'POST', body: '{}' })).json(); return Object.assign(async (m, p, b) => { const r = await fetch(base + p, { method: m, headers: { Authorization: 'Bearer ' + x.token }, body: b && JSON.stringify(b) }); return { code: r.status, v: await r.json() }; }, { id: x.user_id }); };
  const [a, b, c] = [await user(), await user(), await user()], room = await s.social.system.openRoom(a.id, b.id), other = await s.social.system.openRoom(a.id, c.id), ok = async p => { const r = await p; assert.equal(r.code, 200, JSON.stringify(r.v)); return r.v; };
  const id = (await ok(a('POST', '/scripts', {}))).id, P = (m, d) => ok(a('PATCH', `/scripts/${id}/modules/${m}`, d)); await P('basic', { title: '霧城', theme: '懸疑', look: 'case', tags: ['推理'], summary: '簡介' }); await P('world', { background: '永夜的城市' }); await P('story', { opening: '在地鐵站醒來', player_a: '記者', player_b: '警察', goal: '離開' }); await P('interaction', { mode: 'duo', decision: 'both' }); await ok(a('POST', `/scripts/${id}/generate`, {})); await P('license', { publication: 'public' });
  assert.equal((await c('POST', `/scripts/${id}/stories`, { link: 'online', room_id: room })).code, 404);   // 不在這間聊天室
  const st = await ok(a('POST', `/scripts/${id}/stories`, { link: 'online', name: '小安', room_id: room })), st2 = await ok(a('POST', `/scripts/${id}/stories`, { link: 'online', name: '小安', room_id: room })); assert.notEqual(st.id, st2.id);
  assert.equal((await c('POST', '/stories/join', { code: st.join_code })).code, 404); const wait = await ok(b('GET', `/chats/${room}/stories`)); assert.equal(wait.length, 2); assert.equal((await c('GET', `/chats/${room}/stories`)).code, 404);
  await ok(b('POST', '/stories/join', { code: wait.find(x => x.id === st.id).join_code, name: '阿哲' })); await ok(a('POST', `/stories/${st.id}/advance`, {})); await ok(a('POST', `/stories/${st.id}/choices`, { text: '推開門' })); assert.equal((await ok(a('GET', '/stories/' + st.id))).phase, 'choosing');   // 等另一位
  await ok(b('POST', `/stories/${st.id}/choices`, { text: '把門鎖上' })); await ok(b('POST', `/stories/${st.id}/advance`, {})); assert.match(JSON.stringify(model.calls.at(-1)), /不能只採用其中一方/);
  assert.equal((await ok(a('GET', `/chats/${room}/stories`))).filter(x => x.status === 'playing' && x.round === 2).length, 1); assert.equal((await ok(a('GET', `/chats/${other}/stories`))).length, 0);

  await ok(b('PUT', `/chats/${room}/twin-mode`, { mode: 'takeover' })); await ok(b('POST', `/chats/${room}/messages`, { content: { text: '嗨' } })); assert.equal((await c('POST', `/chats/${room}/leave`, {})).code, 404);
  const at = (await ok(b('POST', `/chats/${room}/leave`, {}))).closing_at; assert.equal(+new Date(at) - now, 72 * 36e5); now += 36e5; assert.equal((await ok(a('POST', `/chats/${room}/leave`, {}))).closing_at, at);   // 不重新計時
  assert.equal((await ok(a('GET', '/chats'))).find(x => x.id === room).left_by, 'mate'); assert.equal((await b('POST', `/chats/${room}/messages`, { content: { text: '嗨' } })).code, 409); assert.equal((await a('POST', `/scripts/${id}/stories`, { link: 'online', room_id: room })).code, 409); assert.equal((await a('POST', `/stories/${st.id}/choices`, { text: 'x' })).code, 409);

  const rec = await ok(a('POST', '/me/saved-stories', { id: st.id, content: [{ k: 'narr', t: '假的' }] })); assert.equal(rec.rounds, 2); assert.ok(rec.text.includes('阿哲的選擇】把門鎖上')); assert.ok(!rec.text.includes('假的')); assert.equal((await c('POST', '/me/saved-stories', { id: st.id })).code, 403);
  assert.equal((await b('GET', '/me/saved-stories/' + rec.id)).code, 404); assert.equal(rec.link, null); const link = (await ok(a('PUT', `/me/saved-stories/${rec.id}/link`, { on: true, picks: true }))).link, seen = await ok(c('GET', '/story-links/' + link.id)); assert.ok(!/阿哲|把門鎖上|小安/.test(JSON.stringify(seen))); assert.deepEqual(seen.picks, ['推開門']);
  const chat = await ok(a('POST', `/me/saved-stories/${rec.id}/chat-links`, { room_id: other })); await ok(c('GET', '/story-links/' + chat.id)); assert.equal((await b('GET', '/story-links/' + chat.id)).code, 404); assert.equal((await b('DELETE', '/story-links/' + chat.id)).code, 404);
  await P('license', { share: 'no' }); assert.equal((await c('GET', '/story-links/' + link.id)).code, 404); assert.equal((await a('PUT', `/me/saved-stories/${rec.id}/link`, { on: true })).code, 403); await P('license', { share: 'yes' });
  await ok(a('PUT', `/me/saved-stories/${rec.id}/link`, { on: false })); assert.equal((await c('GET', '/story-links/' + link.id)).code, 404);

  now = +new Date(at); assert.equal((await a('GET', `/chats/${room}/messages`)).code, 404);   // 到期當下就讀不到，不等排程
  assert.equal(await s.social.system.closeDue(), 1); assert.equal((await a('GET', '/stories/' + st.id)).code, 404); assert.equal((await b('POST', '/me/saved-stories', { id: st.id })).code, 404); assert.equal((await ok(a('GET', '/me/saved-stories/' + rec.id))).rounds, 2); assert.ok(!(await ok(a('GET', '/chats'))).some(x => x.id === room)); await ok(c('GET', '/story-links/' + chat.id));
  assert.notEqual(await s.social.system.openRoom(a.id, b.id), room);
});

/* ---------- 操作版的模擬後端 ---------- */
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..');
function boot(ls = {}, model = require('./fake-model.js')()) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: (f, ms) => { const t = setTimeout(f, Math.min(ms || 0, 5)); return t; }, clearTimeout, setInterval: () => 0, clearInterval, location: { href: '', hash: '' }, URL, structuredClone, crypto, TextEncoder, AbortController, claude: model && { use: async () => async text => ({ text: await model.complete({ system: text, prompt: text }) }) } });
  const ctx = vm.createContext(win); [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] }));
  return Object.assign(win.Api, { later: h => vm.runInContext(`(() => { const n = Date.now; Date.now = () => n() + ${h} * 36e5; })()`, ctx) });
}
const plain = x => JSON.parse(JSON.stringify(x));
test('操作版：同一聊天室有多個故事，各自保留進度；退出 72 小時後刪除沒保存的', async () => {
  const api = boot(), { rooms, stories, chat } = api, start = async script => { const x = await rooms.inviteByChat(script, 'c1', 'private'); for (let i = 0; i < 80 && (await rooms.get(x.room.id)).seats.some(s => s.empty); i++) await new Promise(r => setTimeout(r, 10)); await rooms.confirm(x.room.id, true); for (let i = 0; i < 80 && (await rooms.get(x.room.id)).status !== 'playing'; i++) await new Promise(r => setTimeout(r, 10)); return rooms.enter(x.room.id, 'player'); };
  await chat.twinMode('c1', 'takeover'); const before = plain(await stories.inRoom('c1')); assert.equal(before.length, 1);   // 示範資料裡和思妤的《星海彼端》
  const one = await start('s1'); assert.equal(one.progress, undefined);   // 重玩同一部是全新的故事
  await rooms.advance(one.id); await rooms.saveProgress(one.id, { picks: [{ me: 1, others: [], decided: 1, texts: ['a', 'b'] }], log: [{ cls: 'host', t: '新的開始' }] }); await rooms.leave(one.id);
  const l = plain(await stories.inRoom('c1')); assert.equal(l.length, 2); assert.equal(new Set(l.map(x => x.id)).size, 2); assert.ok(l.every(x => x.script_id === 's1' && x.status === 'playing')); const old = l.find(x => x.id === before[0].id); assert.deepEqual(old, before[0]);
  const back = await rooms.solo('s1', old.id); assert.notEqual(back.progress.log[0].t, '新的開始'); await rooms.leave(back.id);

  const rec = await stories.save({ kind: 'tree', id: old.id }); assert.ok(rec.text.includes('思妤')); assert.equal((await stories.list()).length, 1); await stories.save({ kind: 'tree', id: old.id }); assert.equal((await stories.list()).length, 1);
  const link = (await stories.setLink(rec.id, { on: true, picks: false })).link; assert.ok(!JSON.stringify(await stories.open(link.id)).includes('思妤'));
  await chat.leave('c1'); await assert.rejects(chat.send('c1', { t: '嗨' }), /不能再傳送/); await assert.rejects(rooms.solo('s1', old.id), /正在倒數關閉/); await assert.rejects(rooms.inviteByChat('s1', 'c1', 'private'), /不能再傳送/); assert.match((await api.home.notifications())[0].t, /2 個暫存的故事/);
  api.later(71); assert.equal((await stories.inRoom('c1')).length, 2); assert.ok((await chat.messages('c1')).length);
  api.later(1.1); assert.ok(!(await chat.list()).some(c => c.id === 'c1')); assert.equal((await chat.messages('c1')).length, 0); assert.ok(!(await stories.unsaved()).some(x => x.mate === '思妤')); await assert.rejects(stories.peek({ kind: 'tree', id: old.id }), /不在了/);
  assert.equal((await stories.get(rec.id)).title, '星海彼端'); assert.ok(await stories.open(link.id));
});
test('操作版：舊資料的進度會轉成單次故事，不會遺失', async () => {
  const ls = {}, a = boot(ls); await a.auth.login({ email: 'x@y' }); const key = Object.keys(ls).find(k => /"progress"/.test(ls[k])), db = JSON.parse(ls[key]), [id] = Object.keys(db.progress), p = db.progress[id]; delete p.script; db.progress = { s1: { ...p, session: 'psOLD' } }; delete db.ended; ls[key] = JSON.stringify(db);
  const l = await boot(ls).home.continueStories(); assert.equal(l.length, 1); assert.equal(l[0].id, 'psOLD'); assert.equal(l[0].script, 's1');
});
