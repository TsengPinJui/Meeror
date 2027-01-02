/* 主題與分類標籤：清單與 AI 寫法、舊資料轉換、上傳封面、選背景音樂，以及模擬後端與伺服器的流程 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
globalThis.self = globalThis; const TH = require('../js/engine/themes.js'), E = globalThis.MeerorEngine = { themes: TH, schema: require('../js/engine/schema.js'), scenes: require('../js/engine/scenes.js'), music: require('../js/engine/music.js'), covers: require('../js/engine/covers.js') }; require('../js/engine/store-browser.js');
const CV = E.covers, UP = require('../js/engine/upgrade.js'), openStore = require('../server/store.js'), { mk, script } = require('./kit.js'), fake = require('./fake-model.js'), { createServer } = require('../server/index.js'), root = path.join(__dirname, '..');
const ls = (m = {}) => ({ m, getItem: k => m[k] || null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => delete m[k] }), stores = { browser: () => E.storeBrowser(ls()), sqlite: () => openStore(':memory:') }, plain = x => JSON.parse(JSON.stringify(x));
const png = (w, h, size = 4000, seed = 1) => { const b = Buffer.alloc(size, seed); Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13]).copy(b); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return new Uint8Array(b); };

/* ---------- 清單與 AI 寫法 ---------- */
test('10 個主題、46 個分類標籤，名稱不重複，每個標籤都有給 AI 的說明', () => {
  assert.deepEqual(TH.NAMES, ['浪漫', '懸疑', '古風', '溫馨', '科幻', '驚悚', '冒險', '年代', '災難', '其它']); assert.equal(TH.TAGS.length, 46); assert.equal(new Set(TH.TAGS).size, 46); assert.ok(TH.TAGS.every(t => TH.hintOf(t)));
  const asked = '推理、療癒、青春、戀愛、穿越、生存、玄幻、修仙、武俠、時代、日常、賽博、科技、宇宙、重生、鄉村、異國、宮鬥、遊戲、災難、戰爭、政治、自然、清新、家族、成長、逆襲、職業、溫馨、魔幻、怪物、靈異、財富、白手起家、富二代、宗教、可愛、動物、養成、主角、兩人、群像、生化、架空、虛幻、帝王'.split('、'); assert.deepEqual(TH.TAGS.slice().sort(), asked.sort());
  for (const k of ['push', 'choose', 'prose', 'avoid', 'start', 'line']) assert.equal(new Set(TH.THEMES.map(t => t[k])).size, 10, k + ' 每個主題都不同'); for (const t of TH.THEMES) for (const p of [...t.first, ...t.more]) assert.ok(p === 'characters' || E.schema.field(...p.split('.')), t.name + ' ' + p);
});
test('AI 依主題寫：每一輪的提示詞帶著這個主題的推進、選項、文字與避免事項，換主題就換寫法；訪談與建議也照主題', async () => {
  const seen = {}; for (const theme of ['浪漫', '災難', '溫馨', '年代']) { const { u, model } = mk(), id = await script(u, { basic: { theme, tags: ['成長', '家族'] } }), st = await u.startStory(id, {}); await u.advance(st.id); seen[theme] = model.calls.at(-1); const t = TH.themeOf(theme); for (const k of ['push', 'choose', 'prose', 'avoid']) assert.ok(seen[theme].includes(t[k]), theme + k); assert.ok(seen[theme].includes('家族（' + TH.hintOf('家族') + '）')); }
  assert.ok(!seen['浪漫'].includes(TH.themeOf('災難').push)); assert.match(seen['溫馨'], /不要自動寫成愛情/); assert.match(seen['年代'], /不要寫成古代或宮廷/); assert.ok(!seen['災難'].includes(TH.themeOf('浪漫').push));
});
test('主題只能一個、標籤一到五個，少了就不能生成', async () => {
  const { u } = mk(), s = await u.create({}); let r = await u.patch(s.id, 'basic', { theme: '古風', tags: ['宮鬥', '帝王', '政治', '家族', '重生', '武俠'] }); assert.equal(r.basic.theme, '古風'); assert.deepEqual(plain(r.basic.tags), ['宮鬥', '帝王', '政治', '家族', '重生']);
  assert.ok(!r.missing.some(x => /主題|標籤/.test(x.label || x))); r = await u.patch(s.id, 'basic', { theme: '', tags: [] }); await assert.rejects(u.generate(s.id), /主題.*分類標籤/);
});

/* ---------- 舊資料 ---------- */
test('舊類型怎麼對應：能直接對應的成為主題，其餘留在標籤', () => {
  const to = (...g) => { const r = TH.fromGenres(g); return [r.theme, ...r.tags].join(' '); };
  assert.deepEqual([to('科幻', '療癒'), to('奇幻'), to('奇幻', '懸疑'), to('推理'), to('青春', '日常'), to('療癒'), to('冒險', '奇幻'), to()], ['科幻 療癒', '冒險 魔幻', '懸疑 魔幻', '懸疑 推理', '其它 青春 日常', '其它 療癒', '冒險 魔幻', '']);
  assert.deepEqual(TH.cleanLikes(['推理', '奇幻', '科幻', 'x']), ['科幻', '魔幻', '推理']); assert.deepEqual(TH.upPicks(['懸疑推理', '愛情', '浪漫', '自己寫的', '遊戲']), ['懸疑', '推理', '浪漫', '戀愛', '甜蜜', '自己寫的', '電玩']);
});
for (const kind of ['browser', 'sqlite']) test(`已經有的劇本、草稿與訪談：開啟時自動轉換一次，原本的類型留著（${kind}）`, async () => {
  const store = stores[kind](), Service = require('../js/engine/service.js'), model = fake(), run = () => Service.create({ store, model, options: { online: true } }).forUser('u1'); let u = run(); const id = await script(u), draft = (await u.create({})).id;
  const old = async (sid, genres, themes) => { const r = await store.get('scripts', sid); await store.batch([{ put: 'scripts', row: { ...r, theme: null, tags: null, keywords: null, music: null, genres, themes } }]); }; await old(id, ['奇幻', '療癒'], ['遺憾']); await old(draft, [], []);
  await store.batch([{ put: 'interview_sessions', row: { id: draft, facts: { 'basic.genres': { value: ['推理'], quote: '推理故事' }, 'basic.themes': { value: ['真相'], quote: '真相' }, 'world.era': { value: '現代', quote: '現代' } }, guesses: {}, skipped: ['basic.themes'], asked: ['basic.genres'], question: { path: 'basic.genres', text: '想寫哪一種類型？', options: [] }, status: 'active' } }, { put: 'script_confirmations', row: { id: draft + ':basic:genres', script_id: draft, module: 'basic', field: 'genres', source: 'user', at: 'x' } }]);
  u = run(); const s = await u.get(id); assert.deepEqual([s.basic.theme, plain(s.basic.tags), plain(s.basic.keywords), s.status], ['冒險', ['魔幻', '療癒'], ['遺憾'], 'generated']); assert.deepEqual(plain((await store.get('scripts', id)).genres), ['奇幻', '療癒']);
  const iv = await store.get('interview_sessions', draft); assert.deepEqual(Object.fromEntries(Object.entries(iv.facts).map(([k, f]) => [k, f.value])), { 'basic.theme': '懸疑', 'basic.tags': ['推理'], 'basic.keywords': ['真相'], 'world.era': '現代' }); assert.equal(iv.question.path, 'basic.theme'); assert.deepEqual([iv.skipped, iv.asked], [['basic.keywords'], ['basic.theme']]);
  assert.equal(await UP.scripts(store), 0, '第二次不再轉'); const st = await u.startStory(id, {}); assert.equal((await u.advance(st.id)).round, 1, '轉換後照樣能玩');
});

/* ---------- 封面 ---------- */
const mem = () => { const m = new Map(); return { m, async put(k, b) { m.set(k, b); }, async remove(k) { m.delete(k); } }; };
test('上傳封面：只收圖片、有大小限制；只能用自己上傳的；沒有劇本在用的一天後清掉', async () => {
  const store = stores.sqlite(), files = mem(); let now = Date.now(); const lib = CV.create({ store, files, clock: () => now }), svc = require('../js/engine/service.js').create({ store, model: fake(), options: { covers: lib.system } }), u = svc.forUser('u1'), v = svc.forUser('u2');
  await assert.rejects(lib.upload('u1', new Uint8Array(Buffer.from('<svg onload=alert(1)>'.padEnd(200)))), /JPEG、PNG 或 WebP/); await assert.rejects(lib.upload('u1', png(300, 450)), /太小/); await assert.rejects(lib.upload('u1', png(960, 1440, 3 * 1048576 + 1)), /3 MB/); assert.equal(files.m.size, 0);
  const a = await lib.upload('u1', png(960, 1440)), b = await lib.upload('u1', png(960, 1440)), s = await u.create({}), x = await v.create({}); assert.match(a.cover, /^file:cv[a-z0-9]{18}\.png$/); await u.patch(s.id, 'basic', { cover: a.cover, title: '霧城', theme: '懸疑', tags: ['推理'] }); await assert.rejects(v.patch(x.id, 'basic', { cover: a.cover }), /重新上傳/); await assert.rejects(u.patch(s.id, 'basic', { music: 'x' }), /找不到這首音樂/);
  const d = await u.create({ parent: { id: 'zz', title: '霧城', theme: '懸疑', tags: ['推理'], cover: a.cover, mode: 'solo' } }); assert.deepEqual([d.basic.cover, d.basic.theme, plain(d.basic.tags)], ['', '懸疑', ['推理']], '衍生作品由作者自己上傳封面');
  assert.equal(await lib.system.sweep(), 0); now += 2 * 864e5; assert.equal(await lib.system.sweep(), 1); assert.deepEqual([...files.m.keys()], [a.cover.slice(5)]); assert.equal(await lib.system.canServe(b.cover.slice(5)), false);
});
test('生成之後還能換封面和音樂，其他內容一樣鎖住', async () => {
  const store = stores.sqlite(), lib = CV.create({ store, files: mem() }), u = require('../js/engine/service.js').create({ store, model: fake(), options: { covers: lib.system } }).forUser('u1'), id = await script(u), c = (await lib.upload('u1', png(960, 1440))).cover;
  const s = await u.patch(id, 'basic', { cover: c, music: 'MU013' }); assert.deepEqual([s.basic.cover, s.basic.music, s.status], [c, 'MU013', 'generated']); await assert.rejects(u.patch(id, 'basic', { cover: '', title: '改名' }), /調整並重新生成/); await assert.rejects(u.patch(id, 'basic', { theme: '浪漫' }), /調整並重新生成/);
});
test('顯示的封面：上傳的圖；以前選的場景圖照舊；沒有封面時每個主題有自己的預設圖', () => {
  const l = E.scenes.SEED_ASSETS, k = 'file:cvabcdefghijklmnopqr.jpg', up = CV.asset({ cover: k, theme: '科幻' }, l); assert.deepEqual([up.asset_uri, up.scene_asset_id, up.base_id, up.upload], [k, '', 'SC001', true]); assert.equal(up.plain_uri, l[0].asset_uri);
  assert.equal(CV.asset({ cover: 'SC006', theme: '科幻' }, l).scene_asset_id, 'SC006'); assert.equal(CV.asset({ theme: '浪漫' }, l).scene_asset_id, 'SC004'); assert.ok(TH.THEMES.every(t => l.some(a => a.scene_asset_id === CV.PLAIN[t.key]))); assert.equal(CV.keyOf('file:../x.jpg'), ''); assert.equal(CV.keyOf('file:cvabc.svg'), '');
});
test('伺服器：登入的人可以上傳封面，圖可以讀，格式不對與太大都擋下', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-')), s = createServer({ env: { SCENE_DIR: dir }, model: fake(), file: ':memory:' }); await new Promise(r => s.listen(0, '127.0.0.1', r)); t.after(() => { s.close(); fs.rmSync(dir, { recursive: true, force: true }); }); const base = 'http://127.0.0.1:' + s.address().port + '/v1', tok = (await (await fetch(base + '/session', { method: 'POST' })).json()).token;
  const up = async (b, a = tok) => { const r = await fetch(base + '/covers', { method: 'POST', headers: a ? { Authorization: 'Bearer ' + a } : {}, body: b }); return { code: r.status, v: await r.json() }; }; assert.equal((await up(png(960, 1440), '')).code, 401); assert.equal((await up(new Uint8Array(900))).code, 400); assert.equal((await up(png(960, 1440, 3 * 1048576 + 1))).code, 413);
  const r = await up(png(960, 1440)), img = await fetch(base + '/scene-files/' + r.v.cover.slice(5)); assert.deepEqual([r.code, r.v.width, r.v.height], [200, 960, 1440]); assert.deepEqual([img.status, img.headers.get('content-type'), (await img.arrayBuffer()).byteLength], [200, 'image/png', 4000]); assert.equal((await fetch(base + '/scene-files/cvabcdefghijklmnopqr.png')).status, 404);
  const call = async (m, p, b) => (await fetch(base + p, { method: m, headers: { Authorization: 'Bearer ' + tok }, body: JSON.stringify(b) })).json(), id = (await call('POST', '/scripts', {})).id; assert.equal((await call('PATCH', `/scripts/${id}/modules/basic`, { cover: r.v.cover })).basic.cover, r.v.cover);
});

/* ---------- 操作版（瀏覽器用的模擬後端） ---------- */
function boot(store = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; let n = 0; class U extends URL { static createObjectURL() { return 'blob:' + ++n; } static revokeObjectURL() {} }
  Object.assign(win, { localStorage: ls(store), console: { ...console, warn() {} }, setTimeout, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, navigator: {}, document: { addEventListener() {}, createElement: () => ({}) }, structuredClone, AbortController, AbortSignal, TextEncoder, TextDecoder, Blob, URL: U, crypto, Uint8Array });
  const ctx = vm.createContext(win), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); [...html.matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] })); return Object.assign(win.Api, { store });
}
test('內建劇本：都有主題和 1 到 5 個標籤，名稱都在清單裡，指定的音樂存在', async () => {
  const A = boot(), l = (await A.scripts.list()).concat(await A.scripts.mine()); assert.ok(l.length >= 10); for (const s of l) { assert.ok(TH.themeOf(s.theme), s.title); assert.ok(s.tags.length >= 1 && s.tags.length <= 5 && TH.cleanTags(s.tags).length === s.tags.length, s.title); assert.ok(!s.music || E.music.SEED.some(m => m.id === s.music), s.title); assert.ok(A.scenes.url(s.coverAsset), s.title); }
});
test('操作版：作品換封面與音樂，封面存在這台裝置；亂填的值不收', async () => {
  const A = boot(); await A.covers.ready(); const w = (await A.scripts.mine()).find(x => x.engine !== 'ai'), c = await A.covers.upload(new Blob([png(960, 1440)], { type: 'image/png' })); let r = await A.scripts.update(w.id, { cover: c, music: 'MU008' });
  assert.match(A.scenes.url(r.coverAsset), /^blob:/); assert.equal(r.music, 'MU008'); r = await A.scripts.update(w.id, { cover: 'https://x/y.jpg', music: '<b>' }); assert.deepEqual([r.cover, r.music], ['', '']); assert.match(A.scenes.url(r.coverAsset), /^assets\/scenes\//);
  await assert.rejects(A.covers.upload(new Blob([png(200, 300)])), /太小/); const other = boot({ ...A.store }); assert.equal(other.scenes.url({ asset_uri: c, plain_uri: 'assets/scenes/sea.webp' }), 'assets/scenes/sea.webp', '別台裝置讀不到上傳的圖時，用主題的預設圖');
});
test('操作版：已經在用的資料——作品、喜好、個人卡片都轉成新分類，原本的類型留著，只轉一次', async () => {
  const A = boot(); await A.scripts.mine(); await A.interests.save({ picks: ['科幻'] }); const k = Object.keys(A.store).find(x => A.store[x].includes('"works"')), db = JSON.parse(A.store[k]); db.works.forEach(w => { delete w.theme; delete w.tags; delete w.keywords; delete w.legacy; w.genres = ['奇幻', '療癒']; w.themes = ['遺憾']; }); db.works.push({ ...db.works[0], id: 'mine9', title: '自己寫的' }); db.interests = { picks: ['懸疑推理', '遊戲'] }; if (db.profile) db.profile.genres = ['奇幻', '推理'];
  const B = boot({ ...A.store, [k]: JSON.stringify(db) }), l = await B.scripts.mine(), own = l.find(w => w.id === 'mine9'), demo = l.find(w => w.id === 'w1'); assert.deepEqual([own.theme, plain(own.tags), plain(own.keywords)], ['冒險', ['魔幻', '療癒'], ['遺憾']]); assert.deepEqual([demo.theme, plain(demo.tags)], ['懸疑', ['療癒', '魔幻']], '示範作品照新的分類');
  assert.deepEqual(plain((await B.interests.get()).picks), ['懸疑', '推理', '電玩']); await B.interests.save({ picks: ['懸疑', '遊戲'] }); const again = boot({ ...B.store }); assert.deepEqual(plain((await again.interests.get()).picks), ['懸疑', '遊戲'], '新的「遊戲」標籤不會再被當成舊選項'); assert.deepEqual(plain(JSON.parse(B.store[k]).works.find(w => w.id === 'mine9').legacy.genres), ['奇幻', '療癒']);
});
for (const kind of ['browser', 'sqlite']) test(`後來加的主題：已經在用的素材庫補上溫馨和年代，排在該在的位置；改過的圖不動，刪掉後不再加回來（${kind}）`, async () => {
  const SC = E.scenes, MU = E.music, store = stores[kind](), files = { url: k => k }, open = () => { const scenes = SC.create({ store, files }); return { scenes, music: MU.create({ scenes }) }; }, later = ['heartwarming', 'period'], names = async k => (await k.scenes.api.vocab()).tags.genre.map(t => t.name);
  /* 做出加這兩個主題之前的素材庫：沒有主題、沒有標記、圖上也沒有，通用音樂也還沒指定 */
  await open().music.api.list(); const gone = []; for (const k of later) { gone.push({ del: 'scene_tags', id: 'genre:' + k }, { del: 'scene_tags', id: 'seen:' + k }, { del: 'music_themes', id: k }); for (const l of await store.find('scene_asset_tags', { tag_id: 'genre:' + k })) gone.push({ del: 'scene_asset_tags', id: l.id }); }
  const old = TH.THEMES.filter(t => !t.later), tag = (key, name, pos) => ({ put: 'scene_tags', row: { id: 'genre:' + key, kind: 'genre', key, name, pos, created_at: 'x' } }), row = await store.get('scene_assets', 'BG016'); await store.batch([...gone, ...old.map((t, i) => tag(t.key, t.key === 'scifi' ? '未來' : t.name, i)), tag('sports', '運動', 8), { put: 'scene_assets', row: { ...row, name: '我的月台', updated_at: '2027-01-05T00:00:00.000Z' } }]);
  let k = open(); assert.deepEqual(await names(k), ['浪漫', '懸疑', '古風', '溫馨', '未來', '驚悚', '冒險', '年代', '災難', '其它', '運動'], '改過的名稱與自己加的主題都留著');
  const on = async key => (await store.find('scene_asset_tags', { tag_id: 'genre:' + key })).map(l => l.asset_id); assert.ok((await on('heartwarming')).includes('SC006')); assert.ok((await on('period')).includes('BG075')); assert.ok(!(await on('period')).includes('BG016'), '管理者改過的圖不動');
  const l = await k.music.api.list(); assert.deepEqual([MU.pick(l, { theme: '溫馨' }).music_asset_id, MU.pick(l, { theme: '年代' }).music_asset_id], ['MU120', 'MU119']);
  await store.batch([{ del: 'scene_tags', id: 'genre:period' }]); k = open(); await k.music.api.list(); assert.ok(!(await names(k)).includes('年代'), '管理者刪掉後不會再加回來'); assert.ok((await names(open())).includes('溫馨'));
});
