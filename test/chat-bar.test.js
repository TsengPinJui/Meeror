/* 聊天室標題下面的那一行（js/chat-bar.js、js/stories.js 的 chip）。用假的畫面元件直接跑這兩個檔案，不需要瀏覽器 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEYS = ['watch', 'assist', 'takeover', 'paused'], text = h => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|'), acts = h => [...h.matchAll(/data-a="(\w+)"(?: data-v="([^"]*)")?/g)].map(m => m[1] + (m[2] ? ':' + m[2] : ''));
function stage({ stopped = false } = {}) {
  const win = { MeerorEngine: { stories: require('../js/engine/stories.js') } }, V = { chat: null, sheet: null }, SHEETS = {}, A = {}, log = [];
  const ctx = vm.createContext({ window: win, setInterval() {}, document: { querySelectorAll: () => [] }, console }); ['js/stories.js', 'js/chat-bar.js'].forEach(f => vm.runInContext(read(f), ctx, { filename: f }));
  A.twinMode = k => log.push('twinMode:' + k);
  const C = { API: { stories: {} }, V, S: {}, VIEWS: {}, SHEETS, A, TIPS: {}, $: () => null, esc, ic: n => `<svg data-i="${n}"></svg>`, img: u => `<img src="${u}">`, av: (n, h, s, k) => `<div class="av ${k || ''}" data-s="${s}"></div>`, duoMe: s => `<div class="av me" data-s="${s}"></div>`, coverUrl: s => s.id, scriptById: id => ({ id }), renderSheet: () => log.push(V.sheet.k + (V.sheet.help ? '+help' : '')), M: {}, toast() {},
    twinStopped: () => stopped, duoMode: c => c.flower ? 'takeover' : stopped && ['watch', 'assist'].includes(c.mode) ? 'paused' : c.mode };
  return { BAR: win.MEEROR_CHATBAR(C), ST: win.MEEROR_STORIES(C), V, SHEETS, A, log };
}
const story = (o = {}) => ({ id: 's1', kind: 'tree', script_id: 'sea', title: '星海彼端', status: 'playing', round: 1, record_id: null, ...o });

test('一行從左到右：雙人頭與模式、故事、接手；四種模式都看得出是誰在發言', () => {
  const { BAR, ST } = stage(), chip = ST.chip({ meta: {}, stories: [story()] });
  for (const [md, t, to, b] of [['watch', '旁觀', 'takeover', '我來回'], ['assist', '協作', 'takeover', '我來回'], ['takeover', '接管', 'watch', '交給 Twin'], ['paused', '暫停', 'takeover', '我來回']]) {
    const h = BAR.row({ mode: md }, chip); assert.deepEqual(acts(h), ['sheet:pairMode', 'skItem:s1', 'twinMode:' + to], md); assert.equal(text(h), `|${t}|星海彼端|第 2 輪|${b}|`, md);
    assert.match(h, new RegExp(`class="heads ${md}"[^>]*><div class="av ai"[^>]*></div><div class="av me"[^>]*></div><i class="wr">`), md);   // Twin 在左、本人在右，圈圈跟著模式
    assert.ok(h.includes(`aria-label="目前是${BAR.nameOf(md)}，換成其他模式"`), md); [...h.matchAll(/<button[^>]*>/g)].forEach(x => assert.match(x[0], /aria-label="[^"]+"/, md));
  }
  assert.deepEqual(acts(BAR.row({ mode: 'watch' }, '')), ['sheet:pairMode', 'twinMode:takeover']); assert.match(BAR.row({ mode: 'watch' }, ''), /<\/button><div class="cb-story"><\/div><button class="cb-act/); const css = read('css/chat-bar.css'); assert.match(css, /\.cb-story\{display:flex;flex:1 1 0/); assert.match(css, /\.cb-story button\{flex:1[;}]/);   // 沒有故事就空著
});
test('Twin 在設定裡停止運作：沒有「交給 Twin」，面板不能選旁觀和協作，並帶去設定', () => {
  const { BAR, SHEETS, V } = stage({ stopped: true }); assert.deepEqual(acts(BAR.row({ mode: 'takeover' }, '')), ['sheet:pairMode']); assert.match(BAR.row({ mode: 'watch' }, ''), /heads paused.*我來回/);
  V.chat = { meta: { mode: 'watch' } }; const h = SHEETS.pairMode(), off = k => new RegExp(`data-v="${k}" disabled`).test(h); assert.deepEqual(KEYS.map(off), [true, true, false, false]); assert.match(h, /data-a="twinSet"/); assert.match(h, /aria-checked="true" class="on" data-a="modePick" data-v="paused"/);
  const on = SHEETS.pairMode({ help: true }); assert.deepEqual(KEYS.map(k => new RegExp(`data-v="${k}" disabled`).test(on)), [true, true, false, false]); assert.match(on, /data-a="twinSet"/);
});
test('有人退出或送花還沒回應：不能換模式，只留下故事；都沒有就不佔位置', () => {
  const { BAR, ST } = stage(), chip = ST.chip({ meta: {}, stories: [story()] });
  for (const c of [{ mode: 'watch', closing_at: 'x' }, { mode: 'watch', flower: { by: 'me', sent: 1 } }]) { assert.deepEqual(acts(BAR.row(c, chip)), ['skItem:s1']); assert.equal(BAR.row(c, ''), ''); assert.equal(BAR.locked(c), false); }
  assert.deepEqual(KEYS.map(mode => BAR.locked({ mode })), [true, false, false, true]); assert.deepEqual(acts(BAR.lockBtn()), ['sheet:pairMode']);
});
test('中間的故事：先放進行中的，+幾個只算其他進行中的，有別的故事就先列出來', () => {
  const { ST, SHEETS, V, A, log } = stage(), one = l => ST.chip({ meta: {}, stories: l }), num = h => (h.match(/<em>([^<]+)<\/em>/) || [])[1] || '', arrow = h => h.includes('data-i="down"'); assert.equal(one([]), ''); assert.equal(ST.chip({ meta: {} }), '');
  const play = (id, title = id) => story({ id, title }), end = (id, o) => story({ id, title: id, status: 'completed', end: '回家', ...o }), wait = story({ id: 'w', title: '等人', status: 'waiting' });
  for (const [l, show, n, act] of [[[play('a')], 'a', '', 'skItem:a'], [[end('e')], 'e', '', 'skItem:e'], [[wait], '等人', '', 'skItem:w'],   // 只有一個：直接打開
    [[play('a'), end('e'), end('f')], 'a', '', 'skList'], [[play('a'), play('b')], 'a', '+1', 'skList'], [[end('e'), play('a'), play('b'), end('f'), play('c')], 'a', '+2', 'skList'],   // 結束的不算，點了一樣列出全部
    [[wait, play('a')], 'a', '', 'skList'], [[wait, play('a'), play('b'), end('e')], 'a', '+1', 'skList'], [[wait, end('e')], '等人', '', 'skList'],   // 等人加入的還沒開始，不算
    [[end('new'), end('old')], 'new', '', 'skList']]) {   // 都結束了：放最近結束的，沒有數字
    const h = one(l), name = l.map(x => x.id).join(); assert.match(text(h), new RegExp(`\\|${show}\\|`), name); assert.equal(num(h), n, name); assert.deepEqual(acts(h), [act], name); assert.equal(arrow(h), l.length > 1, name);
    const say = h.match(/aria-label="([^"]*)"/)[1]; assert.equal((say.match(/另外還有 (\d+) 個進行中/) || [])[1] || '', n.slice(1), name); assert.equal(say.includes(`看這個聊天室的全部 ${l.length} 個故事`), l.length > 1, name);
  }
  const l = [wait, end('e', { title: '晚風', record_id: 'r', stale: false }), play('s1', '<b>"很長"</b>')], h = one(l); assert.match(h, /aria-label="&lt;b&gt;&quot;很長&quot;&lt;\/b&gt;，第 2 輪。看這個聊天室的全部 3 個故事"/); assert.ok(!h.includes('<b>"'));
  assert.match(text(one([l[1]])), /晚風\|結局：回家/); assert.match(one([l[1]]), /已保存/); V.chat = { stories: l }; A.skList(); assert.deepEqual(log, ['skList']); assert.deepEqual(acts(SHEETS.skList()), ['skItem:w', 'skItem:e', 'skItem:s1']);
});
test('只有一個面板：「？」在標題旁，按了在同一個面板展開說明，再按收起，不會誤觸換模式', () => {
  const { BAR, SHEETS, V, A, log } = stage(), all = ['modeHelp', ...KEYS.map(k => 'modePick:' + k)]; V.chat = { meta: { mode: 'assist' } }; V.sheet = { k: 'pairMode' }; assert.equal(SHEETS.pairHelp, undefined);
  const extra = [/圈圈框住正在參與回覆的人，虛線代表沒有人回覆/, /隨時可以接手/, /只有 Twin 看得到/, /對方看到的是你本人/, /要換成其他模式才會繼續/, /都會標示 AI。它不代表本人做任何承諾/];
  const h = SHEETS.pairMode(V.sheet); assert.deepEqual(acts(h), all); assert.match(h, /data-a="modeHelp" aria-label="四種模式的說明" aria-expanded="false"/); extra.forEach(x => assert.doesNotMatch(h, x));
  A.modeHelp(); const o = SHEETS.pairMode(V.sheet); assert.deepEqual(acts(o), all); assert.match(o, /aria-expanded="true"/); extra.forEach(x => assert.match(o, x));
  for (const z of [h, o]) { for (const k of KEYS) assert.ok(z.includes(`heads ${k}`) && z.includes(`<b>${BAR.nameOf(k)}</b>`), k); assert.equal((z.match(/<small>/g) || []).length, 4); assert.equal((z.match(/Twin 代你聊，你在旁邊看/g) || []).length, 1); assert.match(z, /aria-checked="true" class="on" data-a="modePick" data-v="assist"/); }   // 每一項只有一句，展開是換成完整的，不是再加一句
  A.modePick('takeover'); assert.deepEqual(log, ['pairMode+help']);   // 剛按過「？」，同一個位置連點兩下不換模式
  V.sheet.at -= 500; A.modePick('takeover'); A.modeHelp(); assert.deepEqual(log, ['pairMode+help', 'twinMode:takeover', 'pairMode']); V.sheet = { k: 'pairMode' }; A.modePick('watch'); assert.equal(log.at(-1), 'twinMode:watch');
  V.sheet = { k: 'skList' }; A.modeHelp(); assert.equal(V.sheet.help, undefined); V.sheet = null; A.modeHelp();
});
test('檔案有載入、舊的三排拿乾淨，新的樣式名稱沒有和別的檔案撞名', () => {
  const html = read('index.html'), at = f => html.indexOf('"' + f + '"'); assert.ok(at('css/chat-bar.css') > at('css/app.css')); assert.ok(at('js/chat-bar.js') > 0 && at('js/chat-bar.js') < at('js/app.js'));
  const files = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]); files.forEach(f => assert.doesNotMatch(read(f), /modebar|skbar|pairHelp|mhelp|\.vox\b|class="vox/, f));
  const shared = ['skclose', 'composer', 'qm', 'th', 'av', 'skok', 'on', 'grow', 'watch', 'assist', 'takeover', 'paused', 'to-watch'], mine = new Set([...read('css/chat-bar.css').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.([a-z][\w-]*)(?=[^{}]*\{)/g)].map(m => m[1]).filter(k => !shared.includes(k))); assert.ok(mine.has('heads') && mine.has('cb-story')); files.filter(f => f.endsWith('.css') && !f.endsWith('chat-bar.css')).forEach(f => mine.forEach(k => assert.doesNotMatch(read(f), new RegExp(`\\.${k}(?![\\w-])`), f + ' ' + k)));
  const app = read('js/app.js'); assert.match(app, /BAR\.row\(c, STORIES\.chip\(C\)\)/); assert.match(app, /M\.handoff\(\$\('\.chbar \.wr'\)/); assert.match(read('js/motion.js'), /function handoff/); assert.match(read('js/haptics.js'), /\.cb-act/);
});
