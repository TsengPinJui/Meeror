/* 劇本的介面風格：清單、必選、舊劇本的預設、沿用與更換、兩位玩家一致、畫面只在故事裡套用 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
globalThis.self = globalThis; const TH = require('../js/engine/themes.js'), LK = require('../js/engine/looks.js'), E = globalThis.MeerorEngine = { themes: TH, looks: LK, schema: require('../js/engine/schema.js') }; require('../js/engine/store-browser.js');
const Service = require('../js/engine/service.js'), openStore = require('../server/store.js'), { mk, script } = require('./kit.js'), fake = require('./fake-model.js'), { createServer } = require('../server/index.js');
const ls = (m = {}) => ({ getItem: k => m[k] || null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => delete m[k] }), stores = { browser: () => E.storeBrowser(ls()), sqlite: () => openStore(':memory:') }, plain = x => JSON.parse(JSON.stringify(x)), CSS = read('css/looks.css');

/* ---------- 清單與樣式 ---------- */
test('每個主題都有一種基本的風格；推薦的排在最前面；沒有主題或不認得時用素頁', () => {
  assert.equal(new Set(LK.LOOKS.map(l => l.key)).size, LK.LOOKS.length); assert.equal(new Set(LK.LOOKS.map(l => l.name)).size, LK.LOOKS.length); assert.ok(LK.LOOKS.every(l => l.name && l.line && l.theme));
  for (const t of TH.NAMES) { const k = LK.forTheme(t), l = LK.suit(t); assert.equal(LK.get(k).theme, t); assert.equal(l[0].key, k); assert.ok(l[0].fit); assert.equal(l.length, LK.LOOKS.length); assert.ok(l.slice(1).every(x => x.fit === (x.theme === t))); }
  assert.equal(LK.forTheme('其它'), LK.PLAIN); assert.equal(LK.forTheme(''), LK.PLAIN); assert.ok(LK.suit('').every(x => !x.fit)); assert.equal(LK.of({ look: 'hud', theme: '古風' }), 'hud'); assert.equal(LK.of({ look: '拿掉的', theme: '古風' }), 'scroll'); assert.equal(LK.of({ theme: '古風' }), 'scroll'); assert.equal(LK.of(null), LK.PLAIN);
});
test('每一種都有自己的樣子：顏色、選項、手冊和進場；圖樣都畫在檔案裡，沒有用到外面的圖', () => {
  for (const { key } of LK.LOOKS.filter(l => l.key !== LK.PLAIN)) {
    const own = CSS.split('\n').filter(l => l.includes(`[data-look=${key}]`)).join('\n'); for (const k of ['--deep:', '--paper:', '--fg:', '--sheet:', '--ac0:', '--head:', '--ground:', '--orn:', '.choices>.choice', '.asopts button', '.key', '.clock .cl', '.lkbook.tale', '#app[data-in]', '#app[data-tap]', '.lkp .pt', ':is(.lay,.aslay)', '.asbeats p.say', '.room .facing']) assert.ok(own.includes(k), key + ' 少了 ' + k);
    [...own.matchAll(/var\((--g-[\w-]+)\)/g)].forEach(m => assert.ok(own.includes(m[1] + ':url("data:image/svg+xml'), `${key} 用到 ${m[1]} 但沒有畫`));
  }
  assert.ok(!CSS.includes(`[data-look=${LK.PLAIN}]`), '素頁就是原本的樣子'); assert.deepEqual([...CSS.matchAll(/\[data-look=(\w+)\]/g)].map(m => m[1]).filter(k => !LK.get(k)), [], '沒有用不到的風格'); assert.deepEqual(CSS.match(/url\((?!"data:image\/svg\+xml,|%23)[^)]*/g), null); assert.ok(!/@import|https?:\/\/(?!www\.w3\.org)/.test(decodeURIComponent(CSS.replace(/%(?![0-9A-F]{2})/g, '%25'))));
  assert.match(CSS, /prefers-reduced-motion:reduce\)\{#app\[data-in\]/); assert.ok(!/animation[^;}]*infinite/.test(CSS), '不會一直動');
});
test('字的顏色和紙張的對比：內文、次要、說明、重點色與按鍵都讀得清楚', () => {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), L = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, cr = (a, b) => { const [x, y] = [L(rgb(a)), L(rgb(b))].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  const base = Object.fromEntries([.../\[data-look\],\[data-look\] \.tale\{([^}]*)\}/.exec(CSS)[1].matchAll(/(--[\w-]+):([^;]+)/g)].map(m => [m[1], m[2]]));
  for (const { key } of LK.LOOKS.filter(l => l.key !== LK.PLAIN)) {
    const v = { ...base, ...Object.fromEntries([...new RegExp(`\\[data-look=${key}\\],\\[data-look=${key}\\] \\.tale\\{([^}]*)\\}`).exec(CSS)[1].matchAll(/(--[\w-]+):([^;]+)/g)].map(m => [m[1], m[2]])) };
    for (const bg of ['--deep', '--dsurf']) for (const [fg, need] of [['--fg', 7], ['--fg2', 7], ['--fg3', 4.5], ['--dmute', 4.5], ['--ac', 4.5], ['--warn', 4.5]]) assert.ok(cr(v[fg], v[bg]) >= need, `${key} ${fg} 在 ${bg} 上是 ${cr(v[fg], v[bg]).toFixed(2)}`); assert.ok(cr(v['--pink'], v['--paper']) >= 4.5, key + ' 按鍵');
  }
});
test('版面真的不一樣：圖的大小位置、標題的字型和選項的形狀沒有兩種相同', () => {
  const own = k => [...CSS.matchAll(new RegExp(`(?:^|\\n|\\})\\[data-look=${k}\\]\\{([^}]*)\\}`, 'g'))].map(m => m[1]).join(';'), val = (k, n) => (new RegExp(`${n}:([^;]+)`).exec(own(k)) || [])[1] || '', keys = LK.LOOKS.map(l => l.key).filter(k => k !== LK.PLAIN);
  const head = k => new RegExp(`\\[data-look=${k}\\],\\[data-look=${k}\\] \\.tale\\{--head:"([^"]+)"`).exec(CSS)[1], frame = k => ['--H', '--pt', '--pl', '--pw', '--ph'].map(n => val(k, n)).join('|'); for (const f of [head, frame, k => val(k, '--orn'), k => val(k, '--ground')]) assert.equal(new Set(keys.map(f)).size, keys.length);
  for (const k of ['.lkp', '#plate']) assert.ok(CSS.includes(k)); assert.match(CSS, /\[data-look\] :is\(#plate,\.lkp\)\{display:block\}/); assert.match(CSS, /#plate\{[^}]*display:none/); assert.ok(read('index.html').includes('<div id="plate" aria-hidden="true">'));
});
test('字型：用到的檔案都在，中文分份不重複，來源與授權有寫；標題的字型缺哪些字有記下來', () => {
  const src = read('js/looks.js'), dir = path.join(root, 'assets/fonts'), get = (n, r) => eval(`(${new RegExp(n + ' = (' + r + ')').exec(src)[1]})`), body = get('BODY', '\\[[^\\]]+\\]'), latin = get('LATIN', '\\[[^\\]]+\\]'), use = get('USE', '\\{[^}]+\\}'), head = get('HEAD', '\\{[^}]+\\}'), font = get('FONT', '\\{[^}]+\\}'), parts = read('assets/fonts/looks.txt').trim().split('\n'), all = parts.join(''), cr = read('assets/fonts/CREDITS.md');
  assert.equal(new Set(all).size, [...all].length); assert.ok(all.includes('鏡') && all.includes('選')); for (const t of '你我的是有在不了這個選故事時間') assert.ok(parts[0].includes(t), t + ' 要在第一份');
  const titles = Object.fromEntries(read('assets/fonts/titles.txt').trim().split('\n').map(l => { const [k, n, miss] = l.split(' '); return [k, { n: +n, miss: miss || '' }]; })), files = k => latin.includes(k) ? [k] : parts.slice(0, body.includes(k) ? parts.length : titles[k].n).map((_, i) => `${k}-${i}`);
  for (const [look, l] of Object.entries(use)) { assert.ok(LK.get(look), look); assert.ok(l.includes(head[look]), look + ' 的標題字型'); for (const k of l) { assert.ok(font[k], k); assert.ok(CSS.includes(`"Meeror ${font[k]}"`), k); assert.match(cr, new RegExp(`\\| ${k}[- ]`)); files(k).forEach(f => assert.ok(fs.existsSync(path.join(dir, f + '.woff2')), f)); } }
  assert.deepEqual(Object.keys(use).sort(), LK.LOOKS.map(l => l.key).filter(k => k !== LK.PLAIN).sort()); const known = new Set(Object.values(use).flat().flatMap(files)); assert.deepEqual(fs.readdirSync(dir).filter(f => /^[a-z]+(-\d)?\.woff2$/.test(f) && !known.has(f.slice(0, -6))), [], '沒有用不到的檔案');
  for (const [k, v] of Object.entries(titles)) assert.ok([...v.miss].every(c => parts.slice(0, v.n).some(p => p.includes(c))), k); assert.ok(fs.existsSync(path.join(dir, 'OFL.txt')) && fs.existsSync(path.join(dir, 'APACHE-2.0.txt')));
});

/* ---------- 必選與預設 ---------- */
test('創建劇本一定要選：沒選不能生成，亂填不算，選了才可以；AI 不替作者選', async () => {
  const { u, model } = mk(), s = await u.create({}); assert.equal(s.basic.look, ''); assert.ok(s.missing.some(x => x.field === 'look' && x.label === '介面風格'));
  await u.patch(s.id, 'basic', { title: '霧城', theme: '懸疑', tags: ['推理'] }); await u.patch(s.id, 'world', { background: '永夜' }); await u.patch(s.id, 'story', { opening: '醒來', player_a: '記者', goal: '離開' }); await u.patch(s.id, 'interaction', { mode: 'solo' });
  await assert.rejects(u.generate(s.id), /還缺少：介面風格/); let r = await u.assist(s.id, { module: 'basic' }); assert.ok(r.suggestions.length && !r.suggestions.some(x => x.field === 'look')); assert.ok(!model.calls.at(-1).includes('介面風格'));
  r = await u.patch(s.id, 'basic', { look: 'neon' }); assert.equal(r.basic.look, ''); r = await u.patch(s.id, 'basic', { look: 'hud' }); assert.equal(r.basic.look, 'hud'); assert.deepEqual(plain(r.missing), []); assert.equal((await u.generate(s.id)).status, 'generated');
  const t = await u.create({}); await u.startInterview(t.id, { idea: '霧裡的鐘樓' }); assert.ok(!model.calls.at(-1).includes('basic.look') && !model.calls.at(-1).includes('介面風格')); await assert.rejects(u.setFact(t.id, { path: 'basic.look', value: 'hud' }));
});
for (const kind of ['browser', 'sqlite']) test(`以前的劇本與草稿：補上主題對應的風格，照樣能生成和遊玩；還沒選主題的留著空的（${kind}）`, async () => {
  const store = stores[kind](), model = fake(), run = () => Service.create({ store, model, options: { online: true } }).forUser('u1'); let u = run(); const id = await script(u), draft = (await u.create({})).id, blank = (await u.create({})).id; await u.patch(draft, 'basic', { theme: '古風' });
  for (const x of [id, draft, blank]) await store.batch([{ put: 'scripts', row: { ...await store.get('scripts', x), look: null } }]);
  u = run(); assert.deepEqual([(await u.get(id)).basic.look, (await u.get(draft)).basic.look, (await u.get(blank)).basic.look], ['case', 'scroll', '']); const st = await u.startStory(id, {}); assert.equal(st.look, 'case'); assert.equal((await u.advance(st.id)).round, 1);
  await u.patch(id, 'basic', { look: 'rift' }); u = run(); assert.equal((await u.get(id)).basic.look, 'rift', '作者選過的不會被蓋掉');
});
test('生成後隨時可以換，其他內容一樣鎖住；正在玩的故事跟著變，兩位玩家看到的一樣', async () => {
  const { u, v } = mk(), id = await script(u, { interaction: { mode: 'duo' } }); await u.patch(id, 'license', { publication: 'public' }); const st = await u.startStory(id, { link: 'online' }); const code = st.join_code; await v.join({ code }); assert.deepEqual([(await u.story(st.id)).look, (await v.story(st.id)).look], ['case', 'case']);
  await u.patch(id, 'basic', { look: 'letter' }); assert.deepEqual([(await u.story(st.id)).look, (await v.story(st.id)).look], ['letter', 'letter']); await assert.rejects(u.patch(id, 'basic', { look: 'hud', title: '改名' }), /調整並重新生成/); await assert.rejects(v.patch(id, 'basic', { look: 'hud' }), /作者/);
});
test('衍生與重新生成：沿用原作的風格，可以再改', async () => {
  const { u, v } = mk(), id = await script(u); await u.patch(id, 'license', { publication: 'public' }); const par = { id, title: '霧城', theme: '懸疑', tags: ['推理'], mode: 'solo' };
  const a = await v.create({ parent: { ...par, look: 'rift' } }), b = await v.create({ parent: par }); assert.deepEqual([a.basic.look, b.basic.look], ['rift', 'case']); await u.patch(id, 'basic', { look: 'alert' }); assert.equal((await u.revise(id)).basic.look, 'alert');
});
test('素材後台的頁面也讀得到這份清單', async () => {
  const s = createServer({ env: { SCENE_ADMIN_CODE: 'k' }, model: fake(), file: ':memory:' }); await new Promise(r => s.listen(0, '127.0.0.1', r)); try { const at = `http://127.0.0.1:${s.address().port}`; for (const f of [...read('admin/index.html').matchAll(/src="\.\.\/(js\/[^"]+)"/g)].map(m => m[1])) assert.equal((await fetch(`${at}/${f}`)).status, 200, f); } finally { s.close(); }
});

function boot(store = {}) {
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) }; win.window = win; Object.assign(win, { localStorage: ls(store), console: { ...console, warn() {} }, setTimeout, clearTimeout, setInterval, clearInterval, location: { href: '', hash: '' }, navigator: {}, document: { addEventListener() {}, createElement: () => ({}) }, structuredClone, AbortController, AbortSignal, TextEncoder, TextDecoder, Blob, URL, crypto, Uint8Array });
  const ctx = vm.createContext(win); [...read('index.html').matchAll(/<script src="(js\/(?:config|api|engine\/\w[\w-]*|mock\/\w+)\.js)"/g)].forEach(m => vm.runInContext(read(m[1]), ctx, { filename: m[1] })); return win.Api;
}
test('操作版：作品放進我的創作時帶著風格，之後可以換；亂填或空的不收，以前的作品照樣有樣子', async () => {
  const A = boot(), d = { id: 'mine1', title: '我的新劇本', theme: '科幻', tags: ['宇宙'], mode: '單人', desc: '測試', license_policy: 'derive_public', share: true }; let w = await A.scripts.adopt({ ...d, look: 'ticket' }); assert.equal(w.look, 'ticket');
  w = await A.scripts.update('mine1', { look: 'rift', title: '改名' }); assert.deepEqual([w.look, w.title], ['rift', '我的新劇本']); for (const x of ['', '<b>', 'neon']) assert.equal((await A.scripts.update('mine1', { look: x })).look, 'rift'); assert.equal(LK.of(await A.scripts.adopt({ ...d, id: 'mine2' })), 'hud');
  for (const s of (await A.scripts.list()).concat(await A.scripts.mine())) assert.ok(LK.get(LK.of(s)), s.title);
});

/* ---------- 畫面 ---------- */
function screen(o = {}) {
  const attrs = {}, plate = { dataset: {}, innerHTML: '' }, run = [], app = { dataset: attrs, addEventListener: (k, f) => { app.on = f; }, getAnimations: () => run.map(animationName => ({ animationName, playState: 'running' })) }, A = {}, SHEETS = {}, V = {}, log = [], timers = [], fonts = [], win = { MeerorEngine: { themes: TH, looks: LK } }; win.window = win;
  const ctx = vm.createContext(Object.assign(win, { console, fetch: async f => { log.push(f); return { ok: true, text: async () => /titles/.test(f) ? 'brush 1 二\nmega 2 \n' : '一二\n三四' }; }, FontFace: function (n, s, d) { Object.assign(this, { n, s, d }); }, document: { addEventListener: (k, f) => { app.tap = f; }, querySelectorAll: () => o.titles || [], querySelector: q => q === '.gate' && o.gate ? {} : null, fonts: { add: f => fonts.push(f), load: async () => [] } }, navigator: {}, setTimeout: (f, ms) => timers.push([f, ms]), clearTimeout() {} })); vm.runInContext(read('js/looks.js'), ctx);
  const host = { v: { theme: '古風', look: '', title: '<b>霧</b>', ...o.script }, get: () => host.v, set: async (k, v) => { host.v[k] = v; log.push(k + '=' + v); } }, esc = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = win.MEEROR_LOOKS({ V, A, SHEETS, H: {}, $: q => q === '#app' ? app : q === '#plate' ? plate : null, esc, ic: k => `<svg ${k}/>`, img: s => `<img src="${esc(s)}">`, calm: () => !!o.calm, renderSheet: () => { log.push('sheet'); }, DRESS: { src: () => 'assets/scenes/sea.webp', host: () => host } }); return { L, A, V, SHEETS, app, attrs, plate, run, log, fonts, timers, host };
}
test('只有在故事裡才套用；離開就拿掉；素頁不掛任何東西；進場只播一次，減少動態時不播', async () => {
  const x = screen(); x.L.sync(null); assert.deepEqual({ ...x.attrs }, {}); x.L.sync({ look: 'scroll' }); assert.deepEqual({ ...x.attrs }, { look: 'scroll', in: '' }); x.run.push('lpStamp'); x.app.on({ animationName: 'lkUnroll' }); assert.ok('in' in x.attrs, '標題牌還在動'); x.run.length = 0; x.app.on({ animationName: 'other' }); assert.ok('in' in x.attrs); x.app.on({ animationName: 'lpStamp' }); assert.ok(!('in' in x.attrs)); x.L.sync({ look: 'scroll' }); assert.ok(!('in' in x.attrs), '同一個故事裡重畫不再播');
  x.L.sync({ theme: '科幻' }); assert.equal(x.attrs.look, 'hud', '沒選過的用主題的'); x.L.sync(null); assert.deepEqual({ ...x.attrs }, {}); x.L.sync({ look: 'plain' }); assert.deepEqual({ ...x.attrs }, {});
  const c = screen({ calm: true }); c.L.sync({ look: 'alert' }); assert.deepEqual({ ...c.attrs }, { look: 'alert' }); await new Promise(r => setImmediate(r)); assert.ok(c.fonts.length && c.fonts.every(f => ['Meeror Heavy', 'Meeror Mega'].includes(f.n) && /^U\+/.test(f.d.unicodeRange))); const n = c.fonts.length; c.L.sync({ look: 'alert' }); await new Promise(r => setImmediate(r)); assert.equal(c.fonts.length, n, '同一種字型只登記一次');
});
test('選擇：全部列出、推薦在最前面、沒選時說清楚；作者寫的字不會變成標籤；選了就存', async () => {
  const x = screen(), h = x.L.field(x.host.get()), keys = [...h.matchAll(/data-a="lkPick" data-v="(\w+)"/g)].map(m => m[1]); assert.deepEqual(keys.slice().sort(), LK.LOOKS.map(l => l.key).sort()); assert.equal(keys[0], 'scroll'); assert.equal((h.match(/role="radio"/g) || []).length, LK.LOOKS.length); assert.ok(!h.includes('aria-checked="true"')); assert.match(h, /還沒有選。這個主題推薦「墨卷」/); assert.ok(!h.includes('<b>霧</b>') && h.includes('&lt;b&gt;霧'));
  await x.A.lkPick('hud'); assert.ok(x.log.includes('look=hud')); const g = x.L.field(x.host.get()); assert.equal((g.match(/aria-checked="true"/g) || []).length, 1); assert.match(g, /光屏<\/b>取景框/); assert.match(screen({ script: { theme: '' } }).L.field({ theme: '', look: '' }), /還沒有選。點一張就選好了/);
});
test('看實際大小：可以左右比較、切到手冊，按了「用」才換', async () => {
  const x = screen(); x.A.lkSee(); assert.equal(x.V.sheet.at, 'scroll'); let h = x.SHEETS.lkSee(x.V.sheet); assert.match(h, /data-look="scroll"/); assert.match(h, /用「墨卷」/); assert.equal((h.match(/data-a="lkTry"/g) || []).length, 3); x.A.lkTurn('-1'); const last = LK.suit('古風').at(-1).key; assert.equal(x.V.sheet.at, last); x.A.lkTurn('1'); x.A.lkTurn('1'); assert.equal(x.V.sheet.at, LK.suit('古風')[1].key); assert.equal(x.host.v.look, '');
  x.A.lkTab('book'); h = x.SHEETS.lkSee(x.V.sheet); assert.match(h, /lkbook/); assert.ok(!h.includes('lkTry')); const at = x.V.sheet.at; await x.A.lkUse(); assert.equal(x.host.v.look, at); assert.equal(x.V.sheet, null);
});
test('標題牌：書名、輪數、地點和時間都在，一個字一個標籤，作者寫的字不會變成標籤，朗讀不會念兩次', () => {
  const x = screen(), p = (title, o = {}) => x.L.plate({ title, note: ['第 1 輪'], ...o }); let h = p('<b>霧', { place: '<i>港口', time: '清晨' }); assert.match(h, /^<div class="lkp" aria-hidden="true">/); assert.ok(h.includes('<s>&lt;</s>') && h.includes('<s>霧</s>') && !h.includes('<b>霧')); assert.match(h, /class="pn">第 1 輪</); assert.match(h, /class="pl">&lt;i&gt;港口</); assert.match(h, /class="pd">清晨</);
  assert.ok(!p('霧').includes('class="pl"') && !p('霧').includes('class="pd"')); assert.match(p('A Letter to 你'), /<s>A<\/s> <s>Letter<\/s> <s>to<\/s> <s>你<\/s>/); for (const [n, z] of [[1, 1], [5, 1], [6, 2], [8, 2], [14, 3], [15, 4], [40, 4]]) assert.match(p('字'.repeat(n)), new RegExp(`data-z="${z}"`), n + ' 個字');
});
test('房間的標題牌跟著這一輪更新，結局、觀戰都看得懂；離開或素頁就清掉', () => {
  const x = screen({ calm: true }), s = { title: '長安燈影', look: 'scroll' }; x.V.route = 'room'; x.V.room = { round: 2, role: '掌燈人', as: 'player', phase: 'choose', state: { place: '西市', time: '戌時' } }; x.L.sync(s); for (const t of ['第 2 輪', '掌燈人', '西市', '戌時']) assert.ok(x.plate.innerHTML.includes(t), t); x.plate.innerHTML = '同一份'; x.L.sync(s); assert.equal(x.plate.innerHTML, '同一份', '沒有變就不重畫');
  x.V.room = { ...x.V.room, phase: 'end', as: 'spectator', state: null }; x.L.sync(s); assert.ok(x.plate.innerHTML.includes('結局') && x.plate.innerHTML.includes('觀戰中') && !x.plate.innerHTML.includes('第 2 輪')); x.L.sync({ ...s, look: 'plain' }); assert.equal(x.plate.innerHTML, ''); x.L.sync(s); x.V.route = 'home'; x.L.sync(null); assert.equal(x.plate.innerHTML, '');
});
test('書名有標題字型沒有的字時，整個書名改用內文的字型，不會混兩種字', async () => {
  const el = t => { const c = {}; return { dataset: { t }, c, closest: () => ({ dataset: { look: 'scroll' } }), classList: { toggle: (k, v) => { c[k] = v; } } }; }, titles = ['一', '一二', '三', 'A 一'].map(el), x = screen({ calm: true, titles }); x.L.sync({ look: 'scroll' }); await new Promise(r => setImmediate(r)); assert.deepEqual(titles.map(e => e.c.off), [false, true, true, false]);
});
test('點選項的小動作：只在風格裡、只在剛點的那一刻；減少動態時不播', () => {
  const hit = { target: { closest: q => q === '[data-a=goPick]' ? {} : null } }, x = screen(); x.app.tap(hit); assert.ok(!('tap' in x.attrs)); x.L.sync({ look: 'ticket' }); x.app.tap({ target: { closest: () => null } }); assert.ok(!('tap' in x.attrs)); x.app.tap(hit); assert.equal(x.attrs.tap, ''); x.timers.at(-1)[0](); assert.ok(!('tap' in x.attrs)); const c = screen({ calm: true }); c.L.sync({ look: 'ticket' }); c.app.tap(hit); assert.ok(!('tap' in c.attrs));
});
