/* =====================================================================
 * 鏡伴 Meeror｜故事的保存、下載與分享
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用。
 *   聊天室是暫存空間：故事在裡面玩，不會自動永久保存。任一方退出後 72 小時關閉，沒有保存的故事一起刪除。
 *   我的故事（story_records）是使用者自己保存的一份副本，不受聊天室關閉、作品刪除影響，也不會被同伴的動作改變。
 *   分享（story_links）一律從 shareView 取內容：不含同伴的名字、選擇與任何會帶出同伴選擇的文字。
 * store 的介面和 js/engine/service.js 相同。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./day.js')); else { root.MeerorEngine = root.MeerorEngine || {}; root.MeerorEngine.stories = make(root.MeerorEngine.day); }
})(typeof self !== 'undefined' ? self : this, function (DAY) {
  const CLOSE_HOURS = 72, HOUR = 36e5, MATE = '同伴';
  const TABLES = {
    story_records: { cols: ['owner_id', 'source', 'source_id', 'script_id', 'title', 'summary', 'cover', 'mode', 'status', 'ended_by', 'ending', 'ending_note', 'rounds', 'mates', 'content', 'played_at', 'saved_at', 'updated_at'], json: ['mates', 'content'] },   // 我的故事。source：tree 固定分支｜ai 即時推進
    story_links: { cols: ['record_id', 'owner_id', 'kind', 'room_id', 'picks', 'created_at'], json: ['picks'] }   // 閱讀權限，id 是代碼。kind：link 連結｜chat 傳到某間聊天室
  };
  const INDEX = { story_records: ['owner_id', 'source_id'], story_links: ['record_id', 'room_id'] };
  const ROUTES = [
    ['GET', '/me/unsaved-stories', 'unsaved'], ['POST', '/me/unsaved-stories/read', 'peek'], ['GET', '/chats/:id/stories', 'inRoom'],
    ['GET', '/me/saved-stories', 'list'], ['POST', '/me/saved-stories', 'save'], ['GET', '/me/saved-stories/:id', 'get'], ['DELETE', '/me/saved-stories/:id', 'remove'], ['POST', '/me/saved-stories/:id/preview', 'preview'],
    ['PUT', '/me/saved-stories/:id/link', 'setLink'], ['POST', '/me/saved-stories/:id/chat-links', 'chatLink'], ['DELETE', '/story-links/:id', 'stopLink'], ['GET', '/story-links/:id', 'open']
  ];
  const bad = (m, status) => Object.assign(new Error(m), { user: true, status: status || 400 });

  /* ---------- 72 小時關閉 ---------- */
  const closingAt = now => new Date(+new Date(now) + CLOSE_HOURS * HOUR).toISOString(), isDue = (at, now) => !!at && at <= new Date(now).toISOString();
  function leftText(at, now) { const m = Math.max(0, Math.ceil((+new Date(at) - +new Date(now == null ? Date.now() : now)) / 6e4)); return m >= 60 ? `${Math.floor(m / 60)} 小時${m % 60 && m < 1440 ? ` ${m % 60} 分` : ''}` : `${m} 分鐘`; }

  /* ---------- 把一次遊玩整理成同一種格式 ----------
   * content 的 k：narr 旁白｜npc 劇中角色｜mate_say 同伴角色的劇本台詞｜mine 我的選擇｜mate 同伴的選擇｜away 同伴那邊的劇情｜rule 這一輪怎麼決定｜note 系統提示
   * same：採用的結果就是我的選擇。auto：沒有回應，由 AI 代選。r：第幾輪 */
  function fromTree(x) {   // x：{ id, script, summary, cover, mode, log, picks, end, status, ended_by, mate, at }
    const mate = x.mate && x.mate.name || '', log = x.log || [], picks = (x.picks || []).filter(p => !p.before && p.me != null), out = []; let r = 1, n = 0;
    log.forEach((l, i) => {
      const next = log[i + 1], push = (k, who) => out.push(Object.assign({ k, t: l.t, r }, who ? { who } : {}, l.auto ? { auto: true } : {}));
      if (l.cls === 'host') return push('narr'); if (l.cls === 'away') return push('away', mate || MATE);
      if (l.cls === 'me') { const p = picks[n++]; out.push({ k: 'mine', t: l.t, r, same: p ? p.me === p.decided : !x.mate, ...(l.auto ? { auto: true } : {}) }); return; }
      if (l.cls === 'sys') { if (l.t.startsWith('結局：')) return; if (l.k === 'rule' || (!l.k && out.length && ['mine', 'mate'].includes(out[out.length - 1].k))) { if (l.t) push('rule'); r++; } else push('note'); return; }
      if (/・劇中角色$/.test(l.who || '')) return push('npc', l.who.replace(/・劇中角色$/, ''));
      push(l.k === 'mate' || (!l.k && next && next.cls === 'sys' && !next.t.startsWith('結局：')) ? 'mate' : 'mate_say', l.who || '');
    });
    return { source: 'tree', source_id: x.id, script_id: x.script_id, title: x.title, summary: x.summary || '', cover: x.cover || '', mode: x.mate ? 'duo' : 'solo', status: x.status, ended_by: x.ended_by || '', ending: x.end || '', ending_note: '', rounds: (x.picks || []).length, mates: mate ? [mate] : [], content: out, played_at: x.at };
  }
  const awayLine = b => b.who === 'narrator' ? b.text : `${b.who}：「${b.text}」`;
  /* v 是引擎的 story()，已經拿掉隱藏內容與還沒結算的對方選擇。同一台裝置輪流玩時，第一個座位是本人，另一位是同伴 */
  function fromAI(v, meta) {
    const seat = v.mine[0], nm = s => (v.players.find(p => p.seat === s) || {}).name || MATE, out = [], mine = r => b => out.push(b.who === 'narrator' ? { k: 'narr', t: b.text, r: r.round } : { k: 'npc', who: b.who, t: b.text, r: r.round });
    v.rounds.forEach(r => { r.beats.forEach(mine(r)); Object.entries(r.sides || {}).sort(([a], [b]) => (b === seat) - (a === seat)).forEach(([s, x]) => s === seat ? x.beats.forEach(mine(r)) : x.beats.forEach(b => out.push({ k: 'away', who: nm(s), t: awayLine(b), r: r.round }))); r.decisions.forEach(d => out.push(d.seat === seat ? { k: 'mine', t: d.text, r: r.round, same: v.mode !== 'duo', ...(d.kind === 'auto' ? { auto: true } : {}) } : { k: 'mate', who: nm(d.seat), t: d.text, r: r.round, ...(d.kind === 'auto' ? { auto: true } : {}) })); });
    return { source: 'ai', source_id: v.id, script_id: v.script_id, title: v.title, summary: (meta || {}).summary || '', cover: (meta || {}).cover || '', mode: v.mode, status: v.status, ended_by: v.ended_by || '', ending: v.ending ? v.ending.name : '', ending_note: v.ending ? v.ending.reason : '', rounds: v.round, mates: v.players.filter(p => p.seat !== seat).map(p => p.name), content: out, played_at: v.updated_at };
  }

  const endText = r => r.status === 'playing' ? '還沒結束' : r.ending ? '結局：' + r.ending : r.ended_by === 'left' ? '有人離開，故事停在這裡' : r.ended_by === 'away' ? '有人沒有回來，故事提早結束' : r.ended_by === 'fallen' ? '角色死亡後，故事停在這裡' : '在途中結束了故事';
  const scrub = (t, names) => names.slice().sort((a, b) => b.length - a.length).reduce((s, n) => n && n !== MATE ? s.split(n).join(MATE) : s, String(t || ''));
  /* 要從文字裡拿掉的名字：一起玩的人，加上中途離開、由別人接替的人 */
  const namesOf = r => [...new Set(r.mates.concat(r.content.filter(c => (c.k === 'mate' || c.k === 'mate_say') && /・/.test(c.who || '')).map(c => c.who.split('・')[0])))];
  /* 可以附上的「我的選擇」。固定分支的雙人故事，看得到採用的結果，所以和結果不同的選擇不放，免得反推出同伴選了什麼 */
  const myPicks = r => r.content.filter(c => c.k === 'mine' && !c.auto && (r.mode !== 'duo' || r.source === 'ai' || c.same)).map(c => scrub(c.t, namesOf(r)));
  /* 給別人看的版本。用白名單組成：
     AI 推進的雙人故事，每一輪的劇情都在回應兩個人的選擇，文字本身就會帶出同伴做了什麼，所以只放開場；結局說明也不放 */
  function shareView(r, o) {
    const duo = r.mode === 'duo', cut = duo && r.source === 'ai', picks = !!(o && o.picks), names = namesOf(r), s = t => scrub(t, names), content = [];
    r.content.forEach(c => {
      if (cut && c.r > 1) return;
      if (c.k === 'narr' || c.k === 'npc') content.push(Object.assign({ k: c.k, t: s(c.t), r: c.r }, c.who ? { who: s(c.who) } : {}));
      else if (c.k === 'mate_say') { const role = String(c.who || '').split('・').slice(1).join('・'); content.push({ k: 'npc', who: s(role) || MATE, t: s(c.t), r: c.r }); }
      else if (c.k === 'mine' && !c.auto && picks && !cut && (!duo || c.same)) content.push({ k: 'mine', t: s(c.t), r: c.r });
    });
    return { script_id: r.script_id, title: r.title, summary: r.summary, cover: r.cover, mode: r.mode, rounds: r.rounds, status: r.status, ending: r.ending, ending_text: endText(r), ending_note: duo ? '' : r.ending_note, cut, content, picks: picks ? myPicks(r) : null };
  }

  const dateText = iso => { if (!iso || isNaN(new Date(iso))) return ''; const p = DAY.parts(iso); return `${p.y}/${p.m}/${p.d}`; };
  /* 下載的文字檔：本人看到的完整故事 */
  function toText(r) {
    const L = ['《' + r.title + '》', [r.mode === 'duo' && r.mates.length ? '和' + r.mates.join('、') + '一起玩' : '單人故事', `${r.rounds} 輪`, dateText(r.played_at)].filter(Boolean).join('　')]; let n = 0;
    if (r.summary) L.push('', r.summary);
    r.content.forEach(c => { if (c.r !== n) { n = c.r; L.push('', `── 第 ${n} 輪 ──`); } L.push(c.k === 'npc' || c.k === 'mate_say' ? `${c.who}：「${c.t}」` : c.k === 'mine' ? `【${c.auto ? 'AI 替你選擇' : '你的選擇'}】${c.t}` : c.k === 'mate' ? `【${c.auto ? 'AI 替' + String(c.who).split('・')[0] + '選擇' : String(c.who).split('・')[0] + '的選擇'}】${c.t}` : c.k === 'away' ? `〔${String(c.who).split('・')[0]}那邊〕${c.t}` : c.k === 'rule' || c.k === 'note' ? `（${c.t}）` : c.t); });
    L.push('', '── ' + endText(r) + ' ──'); if (r.ending_note) L.push(r.ending_note); L.push('', '由鏡伴 Meeror 保存'); return L.join('\r\n');
  }
  const fileName = r => r.title.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40) + '.txt';

  /* hooks：
   *   snapshot(u, { kind, id }) 取得本人看得到的完整故事（上面的格式）。內容一律由後端自己讀，不接受畫面送來的故事
   *   shelf(u) 沒有自動保存的故事：[{ id, kind, script_id, title, mode, status, round, end, mate, room_id, closing_at, updated_at }]
   *   waiting(u, room_id) 這間聊天室裡等人加入的故事，帶 join_code（只有伺服器版需要）
   *   canShare(u, script_id) 劇本授權是否允許分享；member(u, room_id) 是否在這間聊天室 */
  function create({ store, hooks, clock }) {
    const now = () => new Date((clock || Date.now)()).toISOString(), put = (t, row) => ({ put: t, row });
    const code = () => { const a = new Uint8Array(18); (typeof crypto !== 'undefined' ? crypto : require('node:crypto').webcrypto).getRandomValues(a); return [...a].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join(''); };
    const mine = async (u, id) => { const r = await store.get('story_records', id); if (!r || r.owner_id !== u) throw bad('找不到這個故事', 404); return r; };
    const links = id => store.find('story_links', { record_id: id }), head = ({ content, owner_id, ...r }) => r;
    const mustShare = async (u, r) => { if (!await hooks.canShare(u, r.script_id)) throw bad('這部劇本的授權目前不允許分享，你仍然可以自己閱讀和下載', 403); };
    const full = async (u, r) => { const l = await links(r.id), { owner_id, ...x } = r; return { ...x, link: l.find(k => k.kind === 'link') || null, chat_links: l.filter(k => k.kind === 'chat'), can_share: !!await hooks.canShare(u, r.script_id), text: toText(r), file: fileName(r) }; };
    const saved = async u => new Map((await store.find('story_records', { owner_id: u })).map(r => [r.source_id, r]));
    const tag = async (u, l) => { const m = await saved(u); return l.map(x => { const r = m.get(x.id); return { ...x, record_id: r ? r.id : null, stale: !!r && (r.rounds !== x.round || r.status !== x.status) }; }); };
    const newLink = (u, r, d, extra) => ({ id: code(), record_id: r.id, owner_id: u, kind: 'link', room_id: null, picks: !!(d && d.picks), created_at: now(), ...extra });
    const api = {
      /* 還沒保存的：進行中的，以及結束後沒有保存的 */
      async unsaved(u) { return (await tag(u, await hooks.shelf(u))).filter(x => x.status === 'playing' || !x.record_id || x.stale); },
      async inRoom(u, room) { if (!await hooks.member(u, room)) throw bad('找不到這間聊天室', 404); return (hooks.waiting ? await hooks.waiting(u, room) : []).concat(await tag(u, (await hooks.shelf(u)).filter(x => x.room_id === room))); },
      async list(u) { return (await store.find('story_records', { owner_id: u })).sort((a, b) => a.saved_at < b.saved_at ? 1 : -1).map(head); },
      /* 只看不存：72 小時內也可以直接閱讀或下載 */
      async peek(u, d) { const r = await hooks.snapshot(u, d); return { ...r, text: toText(r), file: fileName(r) }; },
      /* 同一個故事再保存一次是更新同一份，不會變成兩份 */
      async save(u, d) {
        const s = await hooks.snapshot(u, { kind: d && d.kind, id: String((d && d.id) || '') }); if (!s.rounds && !s.content.length) throw bad('故事還沒開始，沒有內容可以保存');
        const old = (await saved(u)).get(s.source_id), t = now(), r = { id: old ? old.id : 'sr' + code(), owner_id: u, ...s, saved_at: old ? old.saved_at : t, updated_at: t }; await store.batch([put('story_records', r)]); return full(u, r);
      },
      async get(u, id) { return full(u, await mine(u, id)); },
      async remove(u, id) { const r = await mine(u, id); await store.batch([{ del: 'story_records', id: r.id }, ...(await links(id)).map(l => ({ del: 'story_links', id: l.id }))]); if (hooks.removed && r.source_id) await hooks.removed(u, r.source_id); return { ok: true }; },
      /* 分享前的預覽，和別人看到的一樣 */
      async preview(u, id, d) { const r = await mine(u, id); return shareView(r, d); },
      /* 閱讀連結預設沒有。d：{ on, picks }。關閉後代碼就失效，再打開會是新的代碼 */
      async setLink(u, id, d) {
        const r = await mine(u, id), old = (await links(id)).find(l => l.kind === 'link'); if (!d || !d.on) { if (old) await store.batch([{ del: 'story_links', id: old.id }]); return full(u, r); }
        await mustShare(u, r); await store.batch([put('story_links', old ? { ...old, picks: !!d.picks } : newLink(u, r, d))]); return full(u, r);
      },
      /* 傳到聊天室的故事卡片附上全文時，只有那間聊天室的人打得開 */
      async chatLink(u, id, d) {
        const r = await mine(u, id), room = String((d && d.room_id) || ''); await mustShare(u, r); if (!await hooks.member(u, room)) throw bad('找不到這間聊天室', 404);
        const l = newLink(u, r, d, { kind: 'chat', room_id: room }); await store.batch([put('story_links', l)]); return l;
      },
      async stopLink(u, id) { const l = await store.get('story_links', id); if (!l || l.owner_id !== u) throw bad('找不到這個分享', 404); await store.batch([{ del: 'story_links', id }]); return { ok: true }; },
      /* 讀別人分享的故事。只有閱讀，不會取得劇本的體驗或衍生權限，也看不到分享者保存的原始紀錄 */
      async open(u, id) {
        const l = await store.get('story_links', String(id)), r = l && await store.get('story_records', l.record_id); if (!r || (l.kind === 'chat' && !await hooks.member(u, l.room_id)) || !await hooks.canShare(l.owner_id, r.script_id)) throw bad('這個故事已經停止分享', 404);
        return { ...shareView(r, { picks: l.picks }), mine: l.owner_id === u };
      }
    };
    /* 聊天室關閉時呼叫：那間聊天室的閱讀權限一起失效。已保存的故事不動 */
    const system = { async roomClosed(room) { const l = await store.find('story_links', { room_id: room }); if (l.length) await store.batch(l.map(x => ({ del: 'story_links', id: x.id }))); return l.length; },
      /* 一起玩過的人註銷：自己保存的故事留著，對方的名字換掉 */
      async renameMate(u, was, now) {
        const swap = w => w === was ? now : String(w || '').startsWith(was + '・') ? now + w.slice(was.length) : w, l = (await store.find('story_records', { owner_id: u })).filter(r => (r.mates || []).includes(was));
        if (l.length) await store.batch(l.map(r => put('story_records', { ...r, mates: r.mates.map(swap), content: r.content.map(c => c.who ? { ...c, who: swap(c.who) } : c) }))); return l.length;
      } };
    return { api, system, forUser: u => Object.fromEntries(Object.keys(api).map(k => [k, (...a) => api[k](u, ...a)])) };
  }
  return { dateText, TABLES, INDEX, ROUTES, CLOSE_HOURS, closingAt, isDue, leftText, fromTree, fromAI, shareView, myPicks, endText, toText, fileName, scrub, create };
});
