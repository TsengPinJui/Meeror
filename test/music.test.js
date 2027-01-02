/* 素材庫的音樂：主題與通用音樂、遊戲取用、後台規則、換曲與新主題的更新、播放與 HTTP */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), vm = require('node:vm');
globalThis.self = globalThis; const E = globalThis.MeerorEngine = { schema: require('../js/engine/schema.js'), scenes: require('../js/engine/scenes.js'), music: require('../js/engine/music.js') }; require('../js/engine/store-browser.js');
const SC = E.scenes, MU = E.music, MA = require('../admin/music.js'), openStore = require('../server/store.js'), fake = require('./fake-model.js'), { createServer } = require('../server/index.js'); console.warn = () => {};
const root = path.join(__dirname, '..'), read = f => new Uint8Array(fs.readFileSync(path.join(root, f))), ls = () => { const m = {}; return { getItem: k => m[k] || null, setItem: (k, v) => { m[k] = v; }, removeItem: k => delete m[k] }; };
const mem = () => { const m = new Map(); return { m, async put(k, b) { m.set(k, b); }, async remove(k) { m.delete(k); }, url: k => '/scene-files/' + k }; };
const mk = (o = {}) => { const store = o.store || (o.kind === 'sqlite' ? openStore(':memory:') : E.storeBrowser(ls())), files = mem(), scenes = SC.create({ store, files, trial: !!o.trial }), lib = MU.create({ scenes, clock: o.clock }), desk = MA.create({ lib, admin: { is: async u => u === 'boss' } }); return { store, files, scenes, lib, a: desk.forUser('boss'), x: desk.forUser('u1'), list: lib.forUser('u1').list }; };
/* 沒有聲音的 MP3：MPEG1 Layer III、128 kbps、44.1 kHz，每格 417 位元組、約 0.026 秒 */
const mp3 = (sec, seed = 1) => { const n = Math.ceil(sec * 44100 / 1152), b = new Uint8Array(n * 417); for (let i = 0; i < n; i++) b.set([0xff, 0xfb, 0x90, 0x00, seed], i * 417); return b; };
const GOOD = { usage_rights: { source: '委託製作', license: '買斷', scope: 'App 內商用' }, rights_status: 'confirmed', heard: true, status: 'active' };
const add = async (a, d, sec = 60, seed = Math.floor(Math.random() * 250) + 1) => a.add({ file: (await a.upload(mp3(sec, seed))).file, name: '曲', themes: ['scifi'], ...GOOD, ...d });
const at = (l, key) => l.themes.find(t => t.key === key).music;

test('每種劇本類型都是一個主題，都有一首授權確認過的通用音樂，音檔與授權紀錄都在', async () => {
  const k = mk(), l = await k.list(), credits = fs.readFileSync(path.join(root, 'assets/music/CREDITS.md'), 'utf8'), files = fs.readdirSync(path.join(root, 'assets/music')).filter(f => f.endsWith('.mp3'));
  assert.deepEqual(l.themes.map(t => t.name).sort(), E.schema.GENRES.slice().sort());
  for (const g of E.schema.GENRES) { const t = l.themes.find(t => t.name === g); assert.ok(t.music, g + '沒有通用音樂'); assert.equal(MU.pick(l, [g]), t.music); }
  assert.deepEqual(MU.SEED.map(s => s.asset_uri.split('/').pop()).sort(), files.sort());   // 沒有多出來、也沒有漏掉的音檔
  for (const s of MU.SEED) { const m = MA.inspect(read(s.asset_uri)); assert.equal(MA.fileWhy(m, read(s.asset_uri).length), '', s.name); assert.ok(s.loop_start >= 0 && s.loop_end <= m.duration && Math.abs(s.duration - m.duration) < .2, s.name); assert.ok(s.usage_rights.source && s.usage_rights.license && s.usage_rights.scope && /^https:/.test(s.usage_rights.source_url), s.name); const row = credits.split('\n').find(r => r.startsWith(`| ${s.asset_uri.split('/').pop()} |`)); assert.ok(row && row.includes(s.name) && row.includes(s.artist), s.name + '沒有寫進 CREDITS.md'); }
  assert.ok(l.themes.every(t => !('rights_confirmed_by' in t.music) && !('usage_rights' in t.music)));
});
test('取用：第一個有音樂的類型，都沒有就用療癒，整個素材庫沒有音樂時安靜', async () => {
  const l = await mk().list(), id = g => (MU.pick(l, g) || {}).music_asset_id; assert.equal(id(['奇幻', '冒險']), 'MU005'); assert.equal(id(['沒有這種', '推理']), 'MU003'); assert.equal(id(['scifi']), 'MU001'); assert.deepEqual([id([]), id(null), id(['x'])], ['MU004', 'MU004', 'MU004']);
  assert.equal(MU.pick({ ...l, themes: l.themes.map(t => t.key === 'scifi' ? { ...t, music: null } : t) }, ['科幻', '懸疑']).music_asset_id, 'MU002'); assert.equal(MU.pick({ fallback: 'healing', themes: [] }, ['科幻']), null);
  const b = MU.builtIn(SC.seedVocab().tags.genre); assert.deepEqual(b, l);   // 後端沒有這個介面時用的內建清單，和素材庫一開始的內容相同
});
test('音檔檢查：只收 MP3，看內容不看副檔名，長度與大小有上限', () => {
  const why = b => MA.fileWhy(MA.inspect(b), b.length); assert.equal(why(mp3(60)), ''); assert.ok(Math.abs(MA.inspect(mp3(60)).duration - 60) < .1); assert.match(why(mp3(5)), /太短/); assert.match(why(mp3(200)), /太長/); assert.match(why(new Uint8Array(7 * 1048576)), /6 MB/);
  for (const b of [new Uint8Array(4096), read('assets/scenes/sea.webp'), new Uint8Array(Buffer.from('ID3<script>'.padEnd(2000))), new Uint8Array(10)]) assert.match(why(b), /只能上傳 MP3/); const broken = mp3(60); broken.fill(0, 50000); assert.match(why(broken), /只能上傳 MP3/);
  const tagged = new Uint8Array(1034 + mp3(30).length); tagged.set(Buffer.from('ID3')); tagged[8] = 8; tagged.set(mp3(30), 1034); assert.ok(Math.abs(MA.inspect(tagged).duration - 30) < .1);   // 前面有曲名資訊
});
for (const kind of ['browser', 'sqlite']) test(`後台：權限、新增、授權、換通用音樂、停用、刪除（${kind}）`, async () => {
  const { a, x, list, files, store, lib } = mk({ kind }); for (const f of ['all', 'add', 'patch', 'remove', 'setTheme']) await assert.rejects(x[f]('x', {}), /管理者/); await assert.rejects(x.upload(mp3(60)), /管理者/);
  let all = await a.all(); assert.equal(all.items.length, 8); assert.ok(all.items.every(i => i.status === 'active' && i.usable && !i.heard)); assert.ok(all.themes.every(t => t.default_asset_id && t.default_asset_id === t.playing_id));
  const f = await a.upload(mp3(60, 9)); await assert.rejects(a.add({ file: 'mfx.mp3', name: 'x' }), /找不到音檔/); await assert.rejects(a.add({ file: f.file, name: '' }), /曲名/); await assert.rejects(a.add({ file: f.file, name: 'x', themes: ['沒有'] }), /沒有這個主題/);
  const n = await a.add({ file: f.file, name: '星圖', artist: '阿海', themes: ['科幻'] }); assert.deepEqual([n.id, n.status, n.rights_status, n.themes.join(), n.loop_end, n.usable], ['MU009', 'draft', 'unconfirmed', 'scifi', f.duration, false]); await assert.rejects(a.add({ file: f.file, name: 'x' }), /已經存成/); await assert.rejects(a.upload(mp3(60, 9)), /MU009 星圖/);
  await assert.rejects(a.patch('MU009', { status: 'active' }), /授權還沒確認/); await assert.rejects(a.patch('MU009', { rights_status: 'confirmed' }), /先填/); await assert.rejects(a.patch('MU009', { ...GOOD, heard: false }), /先聽過/); await assert.rejects(a.patch('MU009', { ...GOOD, themes: [] }), /至少選一個主題/); await assert.rejects(a.setTheme('scifi', { default_asset_id: 'MU009' }), /還沒啟用/); await assert.rejects(a.patch('MU009', { usage_rights: { source_url: 'javascript:1' } }), /http/);
  for (const d of [{ loop_start: -1 }, { loop_end: 99 }, { loop_start: 55 }]) await assert.rejects(a.patch('MU009', d), /循環範圍/); assert.deepEqual((({ loop_start, loop_end }) => [loop_start, loop_end])(await a.patch('MU009', { loop_start: '0.5', loop_end: '50.25' })), [.5, 50.25]);
  assert.equal((await a.patch('MU009', GOOD)).rights_confirmed_by, 'boss'); assert.equal(at(await list(), 'scifi').music_asset_id, 'MU001', '新增音樂不會自己取代通用音樂');
  await a.setTheme('scifi', { default_asset_id: 'MU009' }); const s = at(await list(), 'scifi'); assert.deepEqual(s, { music_asset_id: 'MU009', name: '星圖', artist: '阿海', asset_uri: '/scene-files/' + f.file, loop_start: .5, loop_end: 50.25 });
  all = await a.setTheme('suspense', { default_asset_id: 'MU009' }); assert.deepEqual(all.items.find(i => i.id === 'MU009').themes, ['scifi', 'suspense']);   // 一首可以給兩個主題用，沒標過的自動加上
  await assert.rejects(a.patch('MU009', { status: 'disabled' }), /「科幻」「懸疑」的通用音樂/); await assert.rejects(a.patch('MU009', { themes: ['scifi'] }), /「懸疑」的通用音樂/); await assert.rejects(a.remove('MU009'), /請先換一首/);
  const r = await a.patch('MU009', { rights_status: 'rejected' }); assert.equal(r.status, 'disabled'); assert.deepEqual([at(await list(), 'scifi').music_asset_id, at(await list(), 'suspense').music_asset_id], ['MU001', 'MU002'], '授權收回時立刻改播同主題的其他音樂'); assert.equal(await lib.system.canServe(f.file), false);
  await a.setTheme('scifi', { default_asset_id: 'MU001' }); await a.setTheme('suspense', { default_asset_id: 'MU002' }); assert.equal(files.m.size, 1); await a.remove('MU009'); assert.equal(files.m.size, 0); assert.equal((await a.all()).items.length, 8); assert.equal((await store.find('music_files', {})).length, 0); assert.equal((await add(a, {})).id, 'MU010');   // 編號不重複使用
});
test('改了授權內容要重新確認；內建的沒試聽也能用，改資料不會被停用', async () => {
  const { a } = mk(); let m = await a.patch('MU001', { name: '改名' }); assert.deepEqual([m.status, m.heard, m.usable], ['active', false, true]); m = await a.patch('MU001', { heard: true }); assert.equal(m.heard, true); m = await a.patch('MU001', { usage_rights: { license: '別的' } }); assert.deepEqual([m.rights_status, m.status], ['unconfirmed', 'disabled']);
  const n = await add(a, { heard: true }); assert.equal((await a.patch(n.id, { heard: false })).status, 'disabled');
});
test('主題可以增加：後台加一個題材就會出現，指定音樂後遊戲取得到', async () => {
  const k = mk(); await k.a.all(); await k.store.batch([{ put: 'scene_tags', row: { id: 'genre:romance', kind: 'genre', key: 'romance', name: '戀愛', pos: 99, created_at: 'x' } }]); let l = await k.list(); assert.equal(at(l, 'romance'), null); assert.equal(MU.pick(l, ['戀愛']).music_asset_id, 'MU004'); assert.equal(MU.pick(l, ['戀愛', '青春']).music_asset_id, 'MU007');
  const n = await add(k.a, { themes: ['戀愛'] }); assert.equal(MU.pick(await k.list(), ['戀愛']).music_asset_id, n.id, '只有一首時不用特別指定'); await assert.rejects(k.a.setTheme('nope', { default_asset_id: n.id }), /找不到這個主題/); await k.a.setTheme('romance', { default_asset_id: 'MU007' }); assert.equal(MU.pick(await k.list(), ['戀愛']).music_asset_id, 'MU007');
});
test('已經在用的資料庫：補上音樂與新主題，內建換曲時跟著換，管理者改過的不動', async () => {
  const store = E.storeBrowser(ls()), old = SC.create({ store, files: mem() }); await old.api.vocab(); await store.batch([{ del: 'scene_tags', id: 'genre:daily' }]); let k = mk({ store }); assert.equal(at(await k.list(), 'daily').music_asset_id, 'MU008', '舊資料庫補上第一次出現的主題');
  await store.batch([{ del: 'scene_tags', id: 'genre:daily' }]); k = mk({ store }); assert.ok(!(await k.list()).themes.some(t => t.key === 'daily'), '後台刪掉的主題不會再補回來');
  const was = async (id, d) => store.batch([{ put: 'music_assets', row: { ...await store.get('music_assets', id), ...d } }]); await was('MU001', { name: '舊曲', asset_uri: 'assets/music/old.mp3' }); await was('MU002', { name: '管理者取的', updated_by: 'boss' }); await was('MU003', { name: '改過又換檔', asset_uri: 'assets/music/old.mp3', updated_by: 'boss' }); await store.batch([{ put: 'music_themes', row: { id: 'youth', default_asset_id: 'MU004', updated_by: 'boss', updated_at: 'x' } }, { put: 'music_themes', row: { id: 'scifi', default_asset_id: 'MU004', updated_by: 'seed', updated_at: 'x' } }]);
  const all = await mk({ store }).a.all(), name = id => all.items.find(i => i.id === id).name, theme = key => all.themes.find(t => t.key === key).default_asset_id; assert.deepEqual([name('MU001'), name('MU002'), name('MU003')], ['Infinite Wonder', '管理者取的', 'Satin Danger']); assert.deepEqual([theme('youth'), theme('scifi')], ['MU004', 'MU001']);
});
test('清空個人資料時保留音樂；沒存成素材的音檔一天後清掉', async () => {
  const store = E.storeBrowser(ls()), k = mk({ store }); await k.a.patch('MU001', { name: '改名' }); store.clear(); assert.equal((await k.a.all()).items.find(i => i.id === 'MU001').name, '改名');
  const late = mk({ store: k.store, clock: () => Date.now() + 2 * 864e5 }), f = await k.a.upload(mp3(30, 3)); await add(k.a, {}, 30, 4); assert.equal(await k.lib.system.sweep(), 0); late.files.remove = k.files.remove; assert.equal(await late.lib.system.sweep(), 1); assert.equal(await store.get('music_files', f.file), null); assert.equal((await store.find('music_files', {})).length, 1);
});

/* ---------- 播放：js/music.js 放進假的瀏覽器 ---------- */
async function player(o = {}) {
  const log = [], api = { lists: 0 }, lib = o.lib || await mk().list(), hear = {}, store = { ...o.storage }; class Ctx { constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; } resume() { return Promise.resolve(); } suspend() { log.push('暫停'); return Promise.resolve(); } decodeAudioData(b, ok) { ok({ duration: 1000, of: b }); }
    createGain() { const g = { gain: { value: 0, cancelAndHoldAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime(v) { g.to = v; if (!v) log.push('淡出 ' + g.of); } }, connect: () => ({}) }; return g; } createBufferSource() { const s = { connect: g => { g.of = s.buffer.of; return g; }, start: (w, from) => log.push(`播 ${s.buffer.of} ${from} ${s.loopStart}-${s.loopEnd} ${s.loop}`), stop() {} }; return s; } }
  const win = { AudioContext: Ctx, MeerorEngine: E, Api: { music: { list: async () => { api.lists++; if (o.fail) throw Object.assign(new Error('x'), { status: o.fail }); return lib; }, builtIn: () => MU.builtIn(SC.seedVocab().tags.genre), url: t => t.asset_uri } } };
  const box = { window: win, navigator: {}, console: { warn() {} }, Date, Math, String, Promise, Error, localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } }, document: { hidden: false, addEventListener: (k, f) => { hear[k] = f; } }, addEventListener: (k, f) => { hear[k] = f; }, fetch: async u => ({ ok: !o.broken, status: 404, arrayBuffer: async () => u.split('/').pop() }) };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/music.js'), 'utf8'), box); const calm = () => new Promise(r => setTimeout(r, 15));
  return { M: win.MEEROR_MUSIC, log, api, box, store, hear, calm, tap: () => { hear.click({ target: {} }); return calm(); }, scene: g => { win.MEEROR_MUSIC.scene(g); return calm(); } };
}
test('播放：依這一局的主題換音樂，同一首不中斷，離開淡出，循環範圍照素材庫', async () => {
  const p = await player(); await p.scene(['科幻', '療癒']); assert.deepEqual(p.log, [], '還沒點按前不發聲'); await p.tap(); assert.deepEqual(p.log, ['播 scifi.mp3 0.5 0.5-121.712 true']); await p.scene(['科幻']); await p.scene(['科幻']); assert.equal(p.log.length, 1, '同一首就繼續播');
  await p.scene(['懸疑', '推理']); assert.deepEqual(p.log.slice(1), ['淡出 scifi.mp3', '播 suspense.mp3 0.5 0.5-123.9286 true']); await p.scene(null); assert.equal(p.log[3], '淡出 suspense.mp3'); await p.scene([]); assert.match(p.log[4], /^播 healing/); assert.equal(p.api.lists, 1, '清單不會每次重讀');
  p.M.scene(['奇幻']); p.M.scene(['冒險']); await p.calm(); assert.ok(!p.log.some(x => x.includes('fantasy')), '連續換只播最後一部'); assert.match(p.log[p.log.length - 1], /^播 montagne/); p.box.document.hidden = true; p.hear.visibilitychange(); assert.equal(p.log[p.log.length - 1], '暫停');
});
test('播放：開關記在裝置；音檔或清單讀不到時安靜，不影響遊玩；後端沒有介面時用內建的', async () => {
  const p = await player(); await p.scene(['日常']); await p.tap(); assert.equal(await p.M.toggle(), true); assert.equal(p.store['meeror.music'], '0'); assert.match(p.log[1], /淡出 daily/); await p.scene(['科幻']); assert.equal(p.log.length, 2); assert.equal(await p.M.toggle(), true); assert.match(p.log[2], /^播 scifi/); assert.equal((await player({ storage: { 'meeror.music': '0' } })).M.on(), false);
  const b = await player({ broken: true }); await b.scene(['科幻']); await b.tap(); assert.deepEqual(b.log, []); await b.M.toggle(); assert.equal(await b.M.toggle(), false); const off = await player({ fail: 500 }); await off.scene(['科幻']); await off.tap(); assert.deepEqual(off.log, []); const none = await player({ fail: 404 }); await none.scene(['推理']); await none.tap(); assert.match(none.log[0], /^播 detective/);
  const q = await player({ lib: { fallback: 'healing', themes: [] } }); await q.scene(['科幻']); await q.tap(); assert.deepEqual(q.log, []);
});
test('HTTP：上傳、換通用音樂、遊戲讀清單與音檔，授權收回就不再提供，重新啟動後還在', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'music-')), env = { SCENE_ADMIN_CODE: 'k1', SCENE_DIR: path.join(dir, 'f') }, file = path.join(dir, 'x.db'), up = async () => { const s = createServer({ env, model: fake(), file }); await new Promise(r => s.listen(0, '127.0.0.1', r)); return [s, 'http://127.0.0.1:' + s.address().port]; }; let [s, host] = await up(); t.after(() => { s.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const who = async () => (await (await fetch(host + '/v1/session', { method: 'POST' })).json()).token, boss = await who(), guest = await who(), call = async (tok, m, p, b) => { const r = await fetch(host + '/v1' + p, { method: m, headers: { Authorization: 'Bearer ' + tok }, body: b instanceof Uint8Array ? b : b && JSON.stringify(b) }); return { code: r.status, v: await r.json() }; };
  assert.equal((await call(boss, 'POST', '/admin/scenes/login', { code: 'k1' })).code, 200); assert.equal((await call(guest, 'GET', '/admin/music')).code, 403); assert.equal((await call(guest, 'POST', '/admin/music/files', mp3(60))).code, 403); assert.equal((await fetch(host + '/v1/music')).status, 401); assert.equal((await call(guest, 'GET', '/music')).v.themes.length, 8);
  assert.match((await call(boss, 'POST', '/admin/music/files', new Uint8Array(3000))).v.error, /MP3/); assert.equal((await call(boss, 'POST', '/admin/music/files', new Uint8Array(6 * 1048576 + 9))).code, 413); const f = (await call(boss, 'POST', '/admin/music/files', mp3(40))).v, m = (await call(boss, 'POST', '/admin/music', { file: f.file, name: '新曲', themes: ['daily'], ...GOOD })).v; assert.equal(m.id, 'MU009'); assert.equal((await call(boss, 'PATCH', '/admin/music/themes/daily', { default_asset_id: m.id })).code, 200);
  await new Promise(r => { s.close(r); s.closeAllConnections(); }); [s, host] = await up(); const d = at((await call(guest, 'GET', '/music')).v, 'daily'); assert.equal(d.name, '新曲'); const audio = await fetch(host + '/v1' + d.asset_uri); assert.deepEqual([audio.status, audio.headers.get('content-type'), (await audio.arrayBuffer()).byteLength], [200, 'audio/mpeg', f.bytes]);
  assert.equal((await fetch(host + '/assets/music/scifi.mp3')).headers.get('content-type'), 'audio/mpeg'); await call(boss, 'PATCH', '/admin/music/MU009', { rights_status: 'rejected' }); assert.equal((await fetch(host + '/v1' + d.asset_uri)).status, 404); assert.equal(at((await call(guest, 'GET', '/music')).v, 'daily').music_asset_id, 'MU008');
});
