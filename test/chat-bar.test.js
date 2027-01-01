/* 聊天室標題下面的那一行（js/chat-bar.js、js/stories.js 的 chip）。用假的畫面元件直接跑這兩個檔案，不需要瀏覽器 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEYS = ['watch', 'assist', 'takeover', 'paused'], text = h => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|'), acts = h => [...h.matchAll(/data-a="(\w+)"(?: data-v="([^"]*)")?/g)].map(m => m[1] + (m[2] ? ':' + m[2] : ''));
function stage({ stopped = false } = {}) {
  const win = { MeerorEngine: { stories: require('../js/engine/stories.js') } }, V = { chat: null, sheet: null }, SHEETS = {}, A = {}, log = [];
  const ctx = vm.createContext({ window: win, setInterval() {}, document: { querySelectorAll: () => [] }, console }); ['js/stories.js', 'js/chat-bar.js'].forEach(f => vm.runInContext(read(f), ctx, { filename: f }));
  const C = { API: { stories: {} }, V, S: {}, VIEWS: {}, SHEETS, A, TIPS: {}, $: () => null, esc, ic: n => `<svg data-i="${n}"></svg>`, img: u => `<img src="${u}">`, av: (n, h, s, k) => `<div class="av ${k || ''}" data-s="${s}"></div>`, duoMe: s => `<div class="av me" data-s="${s}"></div>`, coverUrl: s => s.id, scriptById: id => ({ id }), renderSheet: () => log.push(V.sheet.k), M: {}, toast() {},
    twinStopped: () => stopped, duoMode: c => c.flower ? 'takeover' : stopped && ['watch', 'assist'].includes(c.mode) ? 'paused' : c.mode };
  return { BAR: win.MEEROR_CHATBAR(C), ST: win.MEEROR_STORIES(C), V, SHEETS, A, log };
}
const story = (o = {}) => ({ id: 's1', kind: 'tree', script_id: 'sea', title: '星海彼端', status: 'playing', round: 1, record_id: null, ...o });

test('一行從左到右：雙人頭與模式、故事、接手、說明；四種模式都看得出是誰在發言', () => {
  const { BAR, ST } = stage(), chip = ST.chip({ meta: {}, stories: [story()] });
  for (const [md, t, to, b] of [['watch', '旁觀', 'takeover', '我來回'], ['assist', '協作', 'takeover', '我來回'], ['takeover', '接管', 'watch', '交給 Twin'], ['paused', '暫停', 'takeover', '我來回']]) {
    const h = BAR.row({ mode: md }, chip); assert.deepEqual(acts(h), ['sheet:pairMode', 'skItem:s1', 'twinMode:' + to, 'sheet:pairHelp'], md); assert.equal(text(h), `|${t}|星海彼端|第 2 輪|${b}|?|`, md);
    assert.match(h, new RegExp(`class="heads ${md}"[^>]*><div class="av ai"[^>]*></div><div class="av me"[^>]*></div><i class="wr">`), md);   // Twin 在左、本人在右，圈圈跟著模式
    assert.ok(h.includes(`aria-label="目前是${BAR.nameOf(md)}，換成其他模式"`), md); [...h.matchAll(/<button[^>]*>/g)].forEach(x => assert.match(x[0], /aria-label="[^"]+"/, md));
  }
  assert.deepEqual(acts(BAR.row({ mode: 'watch' }, '')), ['sheet:pairMode', 'twinMode:takeover', 'sheet:pairHelp']);   // 沒有故事就空著
});
test('Twin 在設定裡停止運作：沒有「交給 Twin」，面板不能選旁觀和協作，並帶去設定', () => {
  const { BAR, SHEETS, V } = stage({ stopped: true }); assert.deepEqual(acts(BAR.row({ mode: 'takeover' }, '')), ['sheet:pairMode', 'sheet:pairHelp']); assert.match(BAR.row({ mode: 'watch' }, ''), /heads paused.*我來回/);
  V.chat = { meta: { mode: 'watch' } }; const h = SHEETS.pairMode(), off = k => new RegExp(`data-v="${k}" disabled`).test(h); assert.deepEqual(KEYS.map(off), [true, true, false, false]); assert.match(h, /data-a="twinSet"/); assert.match(h, /aria-checked="true" class="on" data-a="twinMode" data-v="paused"/);
});
test('有人退出或送花還沒回應：不能換模式，只留下故事；都沒有就不佔位置', () => {
  const { BAR, ST } = stage(), chip = ST.chip({ meta: {}, stories: [story()] });
  for (const c of [{ mode: 'watch', closing_at: 'x' }, { mode: 'watch', flower: { by: 'me', sent: 1 } }]) { assert.deepEqual(acts(BAR.row(c, chip)), ['skItem:s1']); assert.equal(BAR.row(c, ''), ''); assert.equal(BAR.locked(c), false); }
  assert.deepEqual(KEYS.map(mode => BAR.locked({ mode })), [true, false, false, true]); assert.deepEqual(acts(BAR.lockBtn()), ['sheet:pairMode']);
});
test('中間的故事：先放進行中的，有好幾個時先列出來，名稱照原文跳脫', () => {
  const { ST, SHEETS, V, A, log } = stage(), one = l => ST.chip({ meta: {}, stories: l }); assert.equal(one([]), ''); assert.equal(ST.chip({ meta: {} }), '');
  const l = [story({ id: 'w', title: '等人', status: 'waiting' }), story({ id: 'e', title: '晚風', status: 'completed', end: '回家', record_id: 'r', stale: false }), story({ title: '<b>"很長"</b>' })], h = one(l);
  assert.deepEqual(acts(h), ['skList']); assert.match(h, /\+2/); assert.match(h, /aria-label="&lt;b&gt;&quot;很長&quot;&lt;\/b&gt;，第 2 輪。看這個聊天室的 3 個故事"/); assert.ok(!h.includes('<b>"'));
  assert.match(text(one([l[1]])), /晚風\|結局：回家/); assert.match(one([l[1]]), /已保存/); V.chat = { stories: l }; A.skList(); assert.deepEqual(log, ['skList']); assert.deepEqual(acts(SHEETS.skList()), ['skItem:w', 'skItem:e', 'skItem:s1']);
});
test('「？」說明四種模式，每一種都附雙人頭，也保留 AI 標示的提醒', () => {
  const { BAR, SHEETS, V } = stage(), h = SHEETS.pairHelp(); V.chat = { meta: { mode: 'assist' } };
  for (const k of KEYS) { assert.ok(h.includes(`heads ${k}`) && h.includes(`<b>${BAR.nameOf(k)}</b>`), k); assert.ok(SHEETS.pairMode().includes(`data-v="${k}"`), k); } assert.match(h, /只有 Twin 看得到/); assert.match(h, /對方看到的是你本人/); assert.match(h, /都會標示 AI/);
});
test('檔案有載入、舊的三排拿乾淨，新的樣式名稱沒有和別的檔案撞名', () => {
  const html = read('index.html'), at = f => html.indexOf('"' + f + '"'); assert.ok(at('css/chat-bar.css') > at('css/app.css')); assert.ok(at('js/chat-bar.js') > 0 && at('js/chat-bar.js') < at('js/app.js'));
  const files = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]); files.forEach(f => assert.doesNotMatch(read(f), /modebar|skbar|\.vox\b|class="vox/, f));
  const shared = ['skclose', 'composer', 'qm', 'th', 'av', 'skok', 'on', 'grow', 'watch', 'assist', 'takeover', 'paused', 'to-watch'], mine = new Set([...read('css/chat-bar.css').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.([a-z][\w-]*)(?=[^{}]*\{)/g)].map(m => m[1]).filter(k => !shared.includes(k))); assert.ok(mine.has('heads') && mine.has('cb-story')); files.filter(f => f.endsWith('.css') && !f.endsWith('chat-bar.css')).forEach(f => mine.forEach(k => assert.doesNotMatch(read(f), new RegExp(`\\.${k}(?![\\w-])`), f + ' ' + k)));
  const app = read('js/app.js'); assert.match(app, /BAR\.row\(c, STORIES\.chip\(C\)\)/); assert.match(app, /M\.handoff\(\$\('\.chbar \.wr'\)/); assert.match(read('js/motion.js'), /function handoff/); assert.match(read('js/haptics.js'), /\.cb-act/);
});
