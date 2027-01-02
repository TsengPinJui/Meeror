/* 模擬後端：劇集。規則與權限都在 js/engine/series.js，這裡只有示範的劇集，以及假裝其他作者回覆邀請。
 * 示範：思妤有一個公開的劇集，收了宥安同意加入的劇本，並邀請你的《雨夜書店》。
 * 你送出的邀請過幾秒會收到回覆：子謙會婉拒，其他作者會同意。 */
window.MOCK_SERIES = function ({ lib, store, host, emit }) {
  const ANSWER = 5000, NO = ['u7'], ago = min => new Date(Date.now() - min * 6e4).toISOString(), put = (t, row) => ({ put: t, row });
  /* 每個帳號只放一次，刪掉或回覆過就不再出現。作品已經不在的不放 */
  async function seed() {
    if (host.seeded()) return; host.seeded(true); const id = 'se-demo-rain', has = async (sid, who) => { const w = await host.script(who, sid); return !!w && w.owner_id === who; };
    const ops = [put('series', { id, owner_id: 'u1', title: '下雨的日子，往星星的方向走', summary: '從一場雨開始，到很遠的地方結束。每一部都是兩個人一起找回某樣東西的故事，照順序玩更有感覺。', cover: '', publication_status: 'public', share_permission: 1, published_at: ago(4320), created_at: ago(7200), updated_at: ago(3) })];
    for (const [i, [sid, who]] of [['w4', 'u1'], ['w2', 'u2']].entries()) if (await has(sid, who)) ops.push(put('series_scripts', { id: id + ':' + sid, series_id: id, script_id: sid, pos: i + 1, added_at: ago(4300) }));
    if (await has('w1', 'me')) ops.push(put('series_invites', { id: 'si-demo-rain', series_id: id, script_id: 'w1', from_id: 'u1', to_id: 'me', status: 'pending', created_at: ago(3), decided_at: null }));
    if (ops.length > 1) await store.batch(ops);
  }
  /* 其他作者的回覆。重新整理後，已經到時間的在下次讀取時補上 */
  async function settle() {
    for (const i of await store.find('series_invites', { from_id: 'me', status: 'pending' })) {
      if (i.to_id === 'me' || Date.now() - Date.parse(i.created_at) < ANSWER - 50) continue; const accept = !NO.includes(i.to_id), w = await host.script('me', i.script_id);
      try { const r = await lib.api.respond(i.to_id, i.id, { accept }); emit('series', { type: 'answer', series_id: r.series_id, series: r.title, script: w ? w.title : '', who: host.name(i.to_id), status: r.status }); } catch (e) { console.warn(e.message); }
    }
  }
  let queue = Promise.resolve(); const ready = () => queue = queue.then(async () => { await seed(); await settle(); }).catch(e => console.warn(e.message));
  return { wrap: api => Object.fromEntries(Object.entries(api).map(([k, f]) => [k, async (...a) => { await ready(); const r = await f(...a); if (k === 'invite') setTimeout(ready, ANSWER); return r; }])) };
};
