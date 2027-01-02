/* 等待時先看的劇本背景與前情提要：可以給誰看什麼（js/engine/prologue.js），以及寫好時不打斷還在看的人（js/prologue-view.js、js/play.js） */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), P = require('../js/engine/prologue.js'), { mk, script } = require('./kit.js'), root = path.join(__dirname, '..');
const words = l => JSON.stringify(l), sec = (l, k) => l.find(s => s.k === k), read = f => fs.readFileSync(path.join(root, f), 'utf8');
/* 瀏覽器用的模擬後端，和其他測試相同 */
async function boot() {
  const ls = {}, win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; const timer = (f, ms) => setTimeout(f, Math.min(ms, 30));
  Object.assign(win, { localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => delete ls[k] }, console, setTimeout: timer, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, URL, URLSearchParams, TextEncoder, crypto: globalThis.crypto, structuredClone });
  const ctx = vm.createContext(win); [...read('index.html').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(read(m[1]), ctx, { filename: m[1] })); await win.Api.auth.signup({ name: '小光', email: 'a@example.com' }); return win;
}

/* ---------- 可以放什麼 ---------- */
test('內建的每一部劇本：背景不會露出秘密、隱藏內容、接下來的劇情、結局，也不會寫出另一位玩家的身分', async () => {
  const win = await boot(), list = await win.Api.scripts.list(); assert.ok(list.length >= 10);
  for (const w of list) {
    const v = await win.Api.scripts.story(w.id), t = win.MOCK_TALES.make(w, null, { category: 'city', time_of_day: 'night', mood: [] }).script, st = t.story;
    const closed = [...t.characters.flatMap(c => [c.secret, c.personality, c.goal]), ...t.infos.filter(i => i.unlock_when).map(i => i.body), st.opening, st.incident, st.relation, st.obstacle, ...(st.stages || []), ...(st.events || []), ...(st.endings || []).flatMap(e => [e.name, e.condition])].filter(x => x && String(x).length > 5 && !v.intro.includes(x));   // 作者自己寫在簡介裡的不算
    const open = [v.intro, t.basic.summary, ...['era', 'geography', 'background', 'conflict', 'rules', 'limits'].flatMap(k => t.world[k]), ...t.characters.flatMap(c => [c.name, c.identity]), st.goal].join('\n');
    for (const seat of ['A', 'B', '']) {
      const l = P.background(v, { seat }), s = words(l), shown = l.filter(x => x.k !== 'me').flatMap(x => [x.era, ...(x.p || []), ...(x.li || []), ...(x.who || []).flat()]); shown.forEach(x => assert.ok(!x || open.includes(x), `《${w.title}》多放了「${x}」`)); assert.ok(l.length >= 3, w.title); closed.forEach(x => assert.ok(!s.includes(x), `《${w.title}》露出「${x}」`));
      v.players.forEach((who, i) => assert.equal(s.includes(who), 'AB'[i] === seat, `《${w.title}》${seat || '觀戰'}看到的身分`));
    }
  }
});
test('AI 創作的劇本也一樣，只取列出的欄位；作者的自由補充和角色個性不放', async () => {
  const { u } = mk(), id = await script(u, { interaction: { mode: 'duo', decision: 'both' } }), v = await u.publicView(id); v.world.push({ label: '自由補充', text: '作者自己的備註' }, { label: '以後才加的欄位', text: '還沒決定能不能看' });
  const s = words(P.background(v, { seat: 'B' })); ['自己的備註', '還沒決定', '多疑', '找女兒', '黎明', '找到燈', '在地鐵站醒來', '記者'].forEach(x => assert.ok(!s.includes(x), x)); ['永夜的城市', '不能發出聲音', '沒有魔法', '老周', '警察', '離開城市'].forEach(x => assert.ok(s.includes(x), x));
  assert.ok(!('appearance' in (P.background(v)[0] || {})));
});
test('畫面上已經有的簡介不重複；空的部分不列；沒有內容就是空的', () => {
  const v = { intro: '霧裡的小鎮。', world: [{ label: '世界背景', text: '霧裡的小鎮。\n鐘樓在午夜響了。' }, { label: '時代背景', text: '現代' }, { label: '世界規則', text: '不能回頭；沒有魔法' }], characters: [{ name: '' }], players: ['偵探'], goal: '' };
  const l = P.background(v, { seat: 'A', skip: '霧裡的小鎮。' }); assert.deepEqual(l.map(s => s.k), ['world', 'rules', 'me']); assert.deepEqual(sec(l, 'world').p, ['鐘樓在午夜響了。']); assert.deepEqual(sec(l, 'rules').li, ['不能回頭', '沒有魔法']);
  const all = P.background(v, {}); assert.deepEqual(sec(all, 'intro').p, ['霧裡的小鎮。']); assert.deepEqual(sec(all, 'world').p, ['鐘樓在午夜響了。']); assert.equal(sec(all, 'me'), undefined);
  assert.equal(sec(P.background(v, { seat: 'A', role: false }), 'me'), undefined, '已經寫了你扮演誰'); assert.deepEqual(P.background(null), []); assert.deepEqual(P.background({ world: [], characters: [], players: [], goal: '' }), []);
  const h = (o, n) => sec(P.background({ players: ['a', 'b'].slice(0, n), goal: '離開' }, o), 'goal').h; assert.deepEqual([h({ seat: 'A' }, 1), h({ seat: 'B' }, 2), h({ both: true }, 2), h({}, 2)], ['你要做的事', '你們要做的事', '你們要做的事', '玩家要做的事']);
});
test('前情提要：最近三輪的選擇，標出 AI 代選；還停在開場時不重複', () => {
  const picks = [1, 2, 3, 4].map(n => ({ me: 0, mine: '選' + n, texts: [], others: [{ name: '思妤', t: '她選' + n, ...(n === 4 ? { auto: true } : {}), facing: '只有她看得到的處境' }] })), r = P.recap({ rows: P.fromRoom(picks), state: { situation: '門開了', place: '鐘樓', time: '午夜' }, opening: '醒來' });
  assert.deepEqual(r.rows.map(x => x.round), [2, 3, 4]); assert.deepEqual(r.rows[2].list, [{ n: '你', t: '選4' }, { n: '思妤', t: '她選4', auto: true }]); assert.equal(r.now, '門開了'); assert.equal(r.at, '鐘樓・午夜'); assert.ok(!words(r).includes('處境'));
  assert.equal(P.recap({ rows: P.fromRoom(picks), state: { situation: '醒來。' }, opening: '醒來' }).now, ''); assert.equal(P.recap({ rows: [], state: { situation: '門開了' } }), null); assert.equal(P.recap(), null); assert.deepEqual(P.fromRoom([{ before: true, mine: '甲：走', others: [] }])[0].list, []);
});
test('AI 故事的前情提要：這一輪還沒選完時，不會提早露出對方的選擇', async () => {
  const { u, v } = mk(), id = await script(u, { interaction: { mode: 'duo', decision: 'both' } }), a = await u.startStory(id, { link: 'online', name: '甲' }); await v.join({ code: a.join_code, name: '乙' }); let st = await u.advance(a.id); const name = x => 'AB'.indexOf(x) ? '乙' : '甲';
  await v.choose(a.id, { round: 1, index: 1 }); st = await u.story(a.id); assert.deepEqual(P.fromStory(st, name), []); st = await u.choose(a.id, { round: 1, index: 0 }); assert.deepEqual(P.fromStory(st, name).map(r => r.list.map(x => x.n)), [['你', '乙']]); st = await u.advance(a.id); assert.equal(st.round, 2); assert.equal(P.fromStory(st, name).length, 1); assert.equal(P.recap({ rows: P.fromStory(st, name) }).rows[0].round, 1);
});

/* ---------- 畫面 ---------- */
const TALE = { id: 's1', title: '霧城', desc: '霧裡的小鎮。', theme: '懸疑', tags: [], mode: '雙人', rights: { read: true, play: true } }, VIEW = { intro: '霧裡的小鎮。', opening: '醒來', world: [{ label: '世界背景', text: '鐘樓在午夜響了。' }], characters: [{ name: '管家', identity: '在林家工作三十年' }], players: ['偵探', '助手'], goal: '找出真相' };
const tick = () => new Promise(r => setImmediate(r)), rest = async (n = 12) => { for (let i = 0; i < n; i++) await tick(); };
/* o：{ script, story 讀公開介紹, room 進入的房間, next 每次請 AI 寫回傳什麼 } */
function screen(o = {}) {
  const timers = [], el = { '#view': { scrollTop: 0, scrollHeight: 900, querySelectorAll: () => [], querySelector: () => null, addEventListener() {} } }, w = { ...TALE, ...o.script }, log = [], slots = {}, V = { route: 'home' }, A = {}, VIEWS = {}, off = () => '', win = { addEventListener() {} }; win.window = win; let now = 1e12;
  const ctx = vm.createContext(Object.assign(win, { console: { ...console, warn() {} }, document: { querySelectorAll: () => [] }, setInterval: f => timers.push(f), clearInterval() {}, setTimeout, clearTimeout, __now: () => now })); vm.runInContext('{ const R = Date; globalThis.Date = class extends R { static now() { return __now(); } }; }', ctx);
  ['js/engine/themes.js', 'js/engine/looks.js', 'js/engine/schema.js', 'js/engine/mates.js', 'js/engine/prologue.js', 'js/prologue-view.js', 'js/play.js'].forEach(f => vm.runInContext(read(f), ctx, { filename: f })); win.MEEROR_SCAPE = () => ({ lights: d => JSON.stringify(d), forget() {}, pop() {}, sync() {}, pause: async () => {}, meet: async () => {} });
  const scene = { asset: null, fallback: 'neutral', source: 'library', background: { effects: {} }, session: { need: {} } }, h = {}, API = { isMock: false, scripts: { story: async id => { log.push('讀 ' + id); return o.story ? o.story(id) : VIEW; }, get: async () => w }, studio: { publicView: async () => { throw Object.assign(new Error('這部劇本沒有公開'), { status: 403 }); } }, scenes: { resolve: async () => scene, url: () => '' }, home: { continueStories: async () => [] },
    realtime: { subscribe: (k, f) => { h.say = f; return () => {}; } }, rooms: { ai: async () => ({ ready: true }), solo: async () => structuredClone(o.room), enter: async () => structuredClone(o.room), leave() {}, saveProgress: async () => true, sync: (id, n) => { log.push('開始 ' + n); }, advance: async () => { const n = o.next.shift(); await n.wait; if (n.err) throw new Error(n.err); return n.node; } } };
  const T = new Proxy({ slot: (id, t) => { slots[id] = t; } }, { get: (t, k) => t[k] || off }), C = { M: { beat() {}, pick: () => null, gate: async () => {}, wait: async () => {} }, H: { play: k => log.push('音 ' + k) }, FEEL: { turn() {}, reset() {}, reveal() {}, ending() {} }, API, S: { user: { id: 'u1' }, scripts: [w], works: [], other: {}, cont: [], chats: [] }, V, VIEWS, SHEETS: {}, A, F: {}, I: {}, $: q => el[q] || null, esc: x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), ic: off, av: off, img: off, TIPS: {}, qm: off, coverUrl: off, scriptById: id => id === w.id ? w : {}, ensureScript: async () => w, toast: t => log.push(t), failToast: e => log.push('失敗 ' + e.message), renderSheet() {}, go: r => { V.route = r; }, closeChat() {}, freshRoute() {}, calm: () => true, musicBtn: off, tint: off, render: () => { h.html = VIEWS[V.route] ? VIEWS[V.route]() : ''; h.n = (h.n || 0) + 1; }, LED: { use() {}, turn() {}, button: off }, TURN: T, READ: { rows: off }, CAST: {} };
  C.PRO = win.MEEROR_PROLOGUE(C); win.MEEROR_PLAY(C); return Object.assign(h, { C, PRO: C.PRO, V, A, VIEWS, log, slots, view: el['#view'], w, pass: ms => { now += ms; timers.forEach(f => f()); }, has: t => h.html.includes(t) });
}
const ROOM = { id: 'r1', story_id: 'x1', script_id: 's1', type: 'private', as: 'player', seat: 'A', role: '偵探', is_owner: true, solo: false, partner: { name: '思妤', hue: 1, role: '助手' }, seats: [{ seat: 'A', name: '小光', role: '偵探', owner: true }, { seat: 'B', name: '思妤', role: '助手' }], need: ['A', 'B'], turn: {}, fallen: [], missed: [], state: null, book: {}, clock: null, spectators: 0 }, NEW = { story: { roles: {}, now: null, intro: { id: 'r0', round: 0, scene: {}, lines: [{ who: 'host', t: '霧裡的小鎮。' }], me: '受邀前來的偵探' } } };
const N1 = { id: 'r1', round: 1, scene: {}, asking: true, facing: '', lines: [{ who: 'host', t: '第一輪的劇情' }], choices: [{ t: '往左' }, { t: '往右' }], need: ['A', 'B'], turn: {}, fallen: [], missed: [] }, door = () => { let go; const wait = new Promise(r => { go = r; }); return { wait, go }; };

test('第一輪還在寫：背景馬上在畫面上，狀態一直看得到；人在最上面時，寫好就直接開始', async () => {
  const d = door(), s = screen({ room: { ...ROOM, ...NEW }, next: [{ wait: d.wait, node: N1 }] }); s.A.enterRoom('r1|player'); await rest(); assert.ok(s.has('鐘樓在午夜響了。') && s.has('在林家工作三十年')); assert.ok(s.has('故事正在開始')); assert.equal(s.html.split('霧裡的小鎮。').length, 2, '簡介只出現一次'); assert.ok(!s.has('助手、') && !s.has('<h2>你扮演'), '你扮演誰已經寫在開場');
  d.go(); await rest(); assert.ok(s.has('第一輪的劇情')); assert.ok(!s.has('prbar')); assert.ok(s.has('劇本背景') && s.has('prfold'), '開始之後收成一行'); assert.deepEqual(s.log.filter(x => x.startsWith('開始')), ['開始 r1']); assert.equal(s.log.filter(x => x.startsWith('讀')).length, 1, '只讀一次');
});
test('已經往下看：寫好時不換掉文字、不開始倒數，按「開始」才進去', async () => {
  const d = door(), s = screen({ room: { ...ROOM, ...NEW }, next: [{ wait: d.wait, node: N1 }] }); s.A.enterRoom('r1|player'); await rest(); s.view.scrollTop = 300; d.go(); await rest(); assert.ok(s.has('第一輪寫好了') && s.has('data-a="roomGo"')); assert.ok(s.has('鐘樓在午夜響了。') && !s.has('第一輪的劇情')); assert.equal(s.view.scrollTop, 300); assert.ok(!s.log.includes('開始 r1'), '還沒進去，這間房間不開始倒數');
  s.A.roomGo(); await rest(); assert.ok(s.has('第一輪的劇情')); assert.equal(s.view.scrollTop, 0); assert.ok(s.log.includes('開始 r1')); assert.equal(s.A.roomGo(), null);
});
test('還在看的時候倒數已經在走：看得到剩幾秒；時間到、有人離開時先進到這一輪再處理', async () => {
  /* 進房間時會回到最上面，所以在等 AI 的途中才往下看 */
  const start = async () => { const d = door(), s = screen({ room: { ...ROOM, ...NEW }, next: [{ wait: d.wait, node: N1 }, { node: { ...N1, id: 'r2', round: 2, lines: [{ who: 'host', t: '第二輪的劇情' }] } }] }); s.A.enterRoom('r1|player'); await rest(); s.view.scrollTop = 300; d.go(); await rest(); return s; };
  let s = await start(); s.say({ type: 'clock', clock: { node: 'r1', ends_at: 1e12 + 42000, total: 60, used: {} } }); assert.match(s.slots['r-lead'], /思考時間剩 0:42/); assert.ok(!s.has('第一輪的劇情')); s.say({ type: 'comment', channel: 'public', by: '路人', text: '嗨' }); assert.ok(s.V.room.next, '留言不會把人帶走');
  s.say({ type: 'timeout', nodeId: 'r1', me: 0, mine: { t: '往左', auto: true }, others: [], decided: null, rule: '時間到了，AI 替你選' }); await rest(40); assert.ok(s.log.includes('時間到了，AI 替你選')); assert.equal(s.V.room.picks.length, 1); assert.ok(s.has('第二輪的劇情'));
  s = await start(); s.say({ type: 'player-left', seat: 'B', name: '思妤', role: '助手' }); await rest(); assert.equal(s.V.room.node, 'r1'); assert.ok(s.V.room.left && s.has('已離開'));
});
test('沒有寫成功：說明原因、可以再試，正在看的背景留著', async () => { const d = door(), s = screen({ room: { ...ROOM, ...NEW }, next: [{ wait: d.wait, err: 'AI 暫時沒有回應' }, { node: N1 }] }); s.A.enterRoom('r1|player'); await rest(); d.go(); await rest(); assert.ok(s.has('AI 暫時沒有回應') && s.has('data-a="roomRetry"') && s.has('鐘樓在午夜響了。')); s.A.roomRetry(); await rest(); assert.ok(s.has('第一輪的劇情')); });
test('觀戰的人看得到公開的背景，看不到任何一位玩家的身分', async () => { const d = door(), s = screen({ room: { ...ROOM, ...NEW, as: 'spectator', seat: '', role: '', partner: null, type: 'public', story: { ...NEW.story, intro: { ...NEW.story.intro, me: '' } } }, next: [{ wait: d.wait, node: N1 }] }); s.A.enterRoom('r1|spectator'); await rest(); assert.ok(s.has('鐘樓在午夜響了。') && s.has('玩家要做的事')); assert.ok(!s.has('你扮演') && !s.has('受邀前來的偵探'), s.html); d.go(); await rest(); assert.ok(s.has('prfold') && !s.has('你扮演')); });
const LOG = [{ cls: 'host', who: '主持人', t: '第一輪的劇情' }, { cls: 'me', who: '你・偵探', t: '往左' }, { cls: 'sys', k: 'rule', t: '各自行動' }], BACK = now => ({ ...ROOM, state: { situation: '門開了', place: '鐘樓', time: '午夜' }, story: { ...NEW.story, now }, progress: { log: LOG.slice(), picks: [{ me: 0, mine: '往左', texts: ['往左'], others: [{ name: '思妤', t: '往右' }] }] } }), N2 = { ...N1, id: 'r2', round: 2, lines: [{ who: 'host', t: '第二輪的劇情' }] };
test('接續故事：AI 還在寫時先看前情提要，從最上面開始看；已經寫好就直接進去，收成一行', async () => {
  const d = door(), s = screen({ room: BACK(null), next: [{ wait: d.wait, node: N2 }] }); s.A.enterRoom('r1|player'); await rest(); assert.ok(s.has('前情提要') && s.has('往右') && s.has('門開了') && s.has('鐘樓・午夜')); assert.equal(s.view.scrollTop, 0); assert.ok(s.has('故事正在回應兩個人的選擇') && !s.has('故事正在開始')); s.view.scrollTop = 200; d.go(); await rest(); assert.ok(s.has('下一輪寫好了') && s.has('接著看')); s.A.roomGo(); await rest(); assert.ok(s.has('第二輪的劇情') && s.has('prfold') && !s.has('門開了'), '進到這一輪後，目前的情況交給劇情');
  const r = screen({ room: BACK(N2), next: [] }); await r.A.enterRoom('r1|player'); await rest(); assert.ok(r.has('<details class="prfold"') && !r.has('prbar')); assert.ok(r.log.includes('開始 r2'), '沒有載入就不多等');
});
test('等同伴的畫面：先讀背景，知道自己的位置才寫你扮演誰', async () => { const s = screen(), room = { id: 'r1', status: 'waiting', visibility: 'private', is_owner: true, think_seconds: 60, script: TALE, seats: [{ seat: 'A', me: true, name: '小光' }, { seat: 'B', empty: true }] }; s.C.API.rooms.watch = async () => {}; s.C.API.playmatch = { candidates: async () => ({ list: [] }) }; s.C.waitIn(room); s.C.render(); const d = JSON.parse(s.html); assert.equal(d.seat, 'A'); assert.equal(d.s.id, 's1'); assert.match(d.act, /邀請/); await rest(); assert.ok(s.PRO.has('s1', { seat: 'A' })); assert.match(s.PRO.html('s1', { seat: 'A' }), /偵探/); assert.doesNotMatch(s.PRO.html('s1', {}), /偵探|助手/); });
test('讀不到背景時照原本的畫面走：沒有閱讀授權不去讀，失敗可以下次再讀，自己的作品每次重讀', async () => {
  const no = screen({ script: { rights: { read: false, play: true } } }); await no.PRO.load('s1'); assert.deepEqual(no.log, []); assert.ok(!no.PRO.has('s1')); assert.match(no.PRO.html('s1', { me: '偵探' }), /你扮演.*偵探.*作者沒有公開這部劇本的背景/s); assert.equal(no.PRO.html('s1', { skip: '簡介' }), '', '畫面上有簡介時不用再說明');
  let n = 0; const bad = screen({ story: async () => { if (!n++) throw new Error('連不上'); return VIEW; } }); await bad.PRO.load('s1'); assert.ok(!bad.PRO.has('s1')); await bad.PRO.load('s1'); assert.ok(bad.PRO.has('s1')); await bad.PRO.load('s1'); assert.equal(n, 2); bad.pass(6 * 60000); await bad.PRO.load('s1'); assert.equal(n, 3, '放太久就重讀');
  const own = screen({ script: { mine: true } }); await own.PRO.load('s1'); await own.PRO.load('s1'); assert.equal(own.log.length, 2); await own.PRO.load('x9', true); assert.ok(!own.PRO.has('x9'), '用邀請碼加入、作者沒有公開'); assert.doesNotMatch(own.PRO.html('s1', { seat: 'A', skip: '<b>' }), /<b>霧/);
});
test('手機版面：文字自己捲動，兩道光、狀態和按鍵不會被擠掉；關閉動畫時一樣看得到', () => { const css = read('css/prologue.css'); assert.match(css, /\.prol\.reads\{flex:1;min-height:0;overflow-y:auto/); assert.match(css, /\.prol\.reads\+\.lights\{flex:0 0 166px/); assert.doesNotMatch(css.replace(/@media \(prefers-reduced-motion:no-preference\)\{[\s\S]*?\n\}/g, ''), /animation/); assert.match(css, /prbar \.btn\{flex:none;min-height:44px/); const html = read('index.html'); assert.ok(html.indexOf('js/engine/prologue.js') < html.indexOf('js/prologue-view.js') && html.indexOf('js/prologue-view.js') < html.indexOf('js/play.js')); assert.ok(html.includes('css/prologue.css')); });
