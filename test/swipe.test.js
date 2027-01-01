/* 聊天室的左右滑（js/swipe.js）與看完卡片回到原本的位置（js/friends.js）。用假的畫面元件直接跑這兩個檔案，不需要瀏覽器 */
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), sleep = ms => new Promise(r => setTimeout(r, ms));
/* 一個手機大小的假畫面。hit 是手指按到的東西：closest 回答它在不在某個選擇器裡 */
function stage({ calm = false, route = 'chatroom', meta = { id: 'c1', type: 'human', userId: 'u1' }, mcard = null, fromSc = '', open = async V => { V.route = 'mcard'; } } = {}) {
  const on = {}, listen = (t, f) => (on[t] = on[t] || []).push(f), log = [], node = () => ({ dataset: {}, style: {}, firstChild: { style: {} }, setAttribute() {}, remove() { st.sheet = null; } });
  const view = { style: {}, clientWidth: 390, offsetTop: 0, offsetHeight: 800, classList: { toggle() {} }, addEventListener: listen, querySelectorAll: () => [], parentNode: { append: x => { st.sheet = x; } },
    querySelector: q => q === '.chead [data-a=go]' ? { click() { log.push('返回鍵'); st.V.route = fromSc ? 'home' : 'chat'; } } : null };
  const V = { route, chat: route === 'chatroom' ? { meta } : null, mcard, fromSc }, st = { V, log, view, sheet: null, sel: true, toasts: [] };
  const A = { userOpen: id => { log.push('卡片 ' + id); return open(V); }, frBack: async () => { log.push('回聊天室'); V.route = 'chatroom'; } }, win = {};
  const C = { V, A, M: { an() {} }, H: { play() {} }, $: q => q === '#view' ? view : {}, calm: () => calm, go: r => { log.push('go ' + r); V.route = r; }, ic: () => '', toast: t => st.toasts.push(t), sleep };
  vm.runInContext(src('swipe.js'), vm.createContext({ window: win, document: { createElement: node }, addEventListener: listen, getComputedStyle: () => ({ overflowX: 'visible', backgroundColor: '' }), getSelection: () => ({ isCollapsed: st.sel }), performance, requestAnimationFrame: f => setTimeout(() => f(performance.now()), 4), cancelAnimationFrame: clearTimeout, innerWidth: 390, console: { error() {} }, Promise, Math, Object }));
  win.MEEROR_SWIPE(C);
  /* 手指從 x 滑到 x + dx。hold 是先按住多久（毫秒），inside 是按在哪一區，end 是放開或被系統拿走 */
  st.swipe = async (dx, { x = 195, dy = 0, hold = 0, inside = '', end = 'pointerup', type = 'touch' } = {}) => {
    const hit = { scrollWidth: 0, clientWidth: 0, parentElement: view, closest: q => inside && q.split(',').includes(inside) ? {} : null }, ev = (t, px, py, at) => (on[t] || []).forEach(f => f({ target: hit, pointerId: 1, isPrimary: true, pointerType: type, clientX: px, clientY: py, timeStamp: at, button: 0 }));
    ev('pointerdown', x, 400, 1000); for (let i = 1; i <= 6; i++) ev('pointermove', x + dx * i / 6, 400 + dy * i / 6, 1000 + hold + i * 16); ev(end, x + dx, 400 + dy, 1000 + hold + 100); await sleep(calm ? 5 : 220);
  };
  return st;
}
test('聊天室：往右滑等於按返回，往左滑等於點頭像，一次只做一件事', async () => {
  for (const calm of [false, true]) {
    let s = stage({ calm }); await s.swipe(120); assert.deepEqual(s.log, ['返回鍵']); assert.equal(s.V.route, 'chat'); assert.equal(s.view.style.translate || '', ''); assert.equal(s.sheet, null);
    s = stage({ calm }); await s.swipe(-120); assert.deepEqual(s.log, ['卡片 u1']); assert.equal(s.V.route, 'mcard'); assert.equal(s.view.style.translate || '', ''); assert.equal(s.sheet, null);
  }
  const s = stage({ fromSc: 'chatroom' }); await s.swipe(120); assert.deepEqual(s.log, ['返回鍵']); assert.equal(s.V.route, 'home');   // 從自訂入口進來的，返回鍵會回到自訂入口
});
test('聊天室：捲動、選字、打字、手機邊緣的返回手勢都不會換頁', async () => {
  for (const [why, dx, o] of [['上下捲動', 40, { dy: -200 }], ['只滑一點點', 20, {}], ['左邊緣', 200, { x: 20 }], ['右邊緣', -200, { x: 370 }], ['系統拿走手勢', 200, { end: 'pointercancel' }], ['長按選字', 200, { hold: 450 }], ['輸入列', -200, { inside: '.composer' }], ['貼圖', -200, { inside: '.stk-tray' }], ['滑鼠', 200, { type: 'mouse' }]]) {
    const s = stage(); await s.swipe(dx, o); await sleep(60); assert.deepEqual(s.log, [], why); assert.equal(s.V.route, 'chatroom', why); assert.equal(s.view.style.translate || '', '', why);
  }
  const s = stage(); s.sel = false; await s.swipe(120); assert.deepEqual(s.log, [], '已經選取文字');
});
test('沒有對方的聊天室往左滑不換頁；卡片只有從聊天室打開的才能滑回去', async () => {
  for (const meta of [{ id: 't', type: 'twin-self' }, { id: 'g', type: 'group' }, { id: 'x', type: 'human', userId: null, gone: true }]) { const s = stage({ meta }); await s.swipe(-200); await sleep(60); assert.deepEqual(s.log, [], meta.id); await s.swipe(200); assert.deepEqual(s.log, ['返回鍵'], meta.id); }
  const a = stage({ route: 'mcard', mcard: { chat: 'c1' } }); await a.swipe(120); assert.deepEqual(a.log, ['回聊天室']); assert.equal(a.V.route, 'chatroom'); const b = stage({ route: 'mcard', mcard: { from: 'summary' } }); await b.swipe(120); assert.deepEqual(b.log, []);
});
test('卡片讀不到時滑回聊天室，之後還能再滑', async () => {
  const s = stage({ open: async () => { throw new Error('連不上'); } }); await s.swipe(-120); await sleep(300); assert.equal(s.V.route, 'chatroom'); assert.equal(s.view.style.translate || '', ''); assert.equal(s.sheet, null); assert.equal(s.toasts.length, 1); await s.swipe(120); assert.equal(s.V.route, 'chat');
});
test('看完卡片回到同一間聊天室原本的位置；停在最新一則就留在最新一則', async () => {
  for (const [top, want] of [[130, 130], [500, null]]) {
    const win = {}, msgs = { scrollHeight: 1000, clientHeight: 500, scrollTop: top }, V = { route: 'chatroom', chat: { meta: { id: 'c1' } } }, A = {}, opened = []; let fail = false;
    vm.runInContext(src('friends.js'), vm.createContext({ window: win })); win.MEEROR_FRIENDS({ API: { realtime: { subscribe() {} }, profile: { of: async id => { if (fail) throw new Error('連不上'); return { id }; } } }, S: { chats: [{ id: 'c1' }] }, V, VIEWS: {}, SHEETS: {}, A, esc: x => x, ic: () => '', av: () => '', toast() {}, failToast() {}, render() {}, renderSheet() {},
      $: q => q === '.msgs' ? msgs : { focus() {} }, go: r => { V.route = r; V.chat = null; }, openChat: async id => { await 0; opened.push(id); V.chat = { meta: { id } }; V.route = 'chatroom'; msgs.scrollTop = 777; } });
    fail = true; await A.chatCard('u1'); assert.equal(V.route, 'chatroom'); fail = false; await A.chatCard('u1'); assert.equal(V.route, 'mcard'); assert.equal(V.mcard.p.id, 'u1');
    await Promise.all([A.frBack(), A.frBack()]); assert.deepEqual(opened, ['c1']); assert.equal(V.route, 'chatroom'); assert.equal(V.mcard, null); assert.equal(msgs.scrollTop, want || 777);
  }
});
