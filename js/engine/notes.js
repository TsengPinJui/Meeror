/* =====================================================================
 * 鏡伴 Meeror｜玩家筆記本
 * ---------------------------------------------------------------------
 * 玩家自己寫、自己管理。AI 不能讀取：
 *   1. 這個檔案不接收模型，也不被 story.js、tracks.js、service.js 引用。
 *   2. 有用到 AI 的模組拿到的是 fence(store)，讀寫筆記的資料表會直接失敗，不只是畫面上不顯示。
 * 權限以單篇為單位，每次讀寫都在這裡檢查：
 *   private_notes  私人筆記。只有本人；本人可以把某一篇給同伴看，或開放一起編輯
 *   shared_notes   共同筆記。一起玩的人都能看和編輯，只有建立的人能刪除
 * hooks.party(u, storyId) → { players: [{ user_id, name }] }；u 不在這個故事裡就丟出錯誤。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).notes = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const COLS = ['story_session_id', 'owner_user_id', 'title', 'content', 'visibility', 'collaboration_permission', 'version', 'edited_by', 'created_at', 'updated_at'];
  const TABLES = {
    private_notes: { cols: COLS, json: [] },   // visibility：private｜partner　collaboration_permission：none｜edit
    shared_notes: { cols: COLS, json: [] },
    note_permissions: { cols: ['note_id', 'story_session_id', 'user_id', 'can_view', 'can_edit', 'created_at'], json: [] },   // 本人以外，誰能看、誰能編輯
    note_revisions: { cols: ['note_id', 'story_session_id', 'version', 'title', 'content', 'edited_by', 'created_at'], json: [] }
  };
  const INDEX = { private_notes: ['story_session_id', 'owner_user_id'], shared_notes: ['story_session_id', 'owner_user_id'], note_permissions: ['note_id', 'story_session_id', 'user_id'], note_revisions: ['note_id', 'story_session_id'] };
  const ROUTES = [['GET', '/stories/:id/notes', 'list'], ['POST', '/stories/:id/notes', 'create'], ['GET', '/notes/:id', 'get'], ['PATCH', '/notes/:id', 'save'], ['PUT', '/notes/:id/sharing', 'share'], ['DELETE', '/notes/:id', 'remove'], ['GET', '/notes/:id/revisions', 'revisions'], ['POST', '/notes/:id/restore', 'restore']];
  const LIMIT = { title: 40, content: 5000, notes: 50, revisions: 20, gap: 5 * 60000 };
  const bad = (m, status, more) => Object.assign(new Error(m), { user: true, status: status || 400 }, more);

  /* 給 AI 相關模組使用的儲存：碰到筆記的資料表就失敗 */
  function fence(store) {
    const stop = t => { if (Object.prototype.hasOwnProperty.call(TABLES, t)) throw new Error('這個模組不能存取玩家筆記'); };
    return Object.assign(Object.create(null), store, { get: async (t, id) => { stop(t); return store.get(t, id); }, find: async (t, w) => { stop(t); return store.find(t, w); }, batch: async ops => { ops.forEach(o => stop(o.put || o.del)); return store.batch(ops); },
      ...(store.removeBefore ? { removeBefore: async (t, ...a) => { stop(t); return store.removeBefore(t, ...a); } } : {}), ...(store.due ? { due: async (t, ...a) => { stop(t); return store.due(t, ...a); } } : {}) });
  }

  function create({ store, hooks, clock }) {
    const now = () => new Date(clock ? clock() : Date.now()).toISOString(), put = (t, row) => ({ put: t, row }), del = (t, id) => ({ del: t, id }), id = p => p + [...crypto.getRandomValues(new Uint8Array(14))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    const tableOf = i => /^np/.test(i) ? 'private_notes' : /^ns/.test(i) ? 'shared_notes' : null, text = (v, n) => String(v == null ? '' : v).replace(/\r/g, '').slice(0, n), gone = () => bad('找不到這篇筆記', 404);
    /* 故事已經刪除、但自己保存過時，本人仍然讀得到自己的私人筆記 */
    const party = async (u, sid) => { const p = await hooks.party(u, sid); if (!p.players.some(x => x.user_id === u)) throw bad('你沒有參與這個故事', 403); return p; };
    const perms = async (nid, u) => store.get('note_permissions', nid + ':' + u);
    /* 找筆記並檢查權限。沒有權限和不存在回同樣的錯誤，不透露有這篇筆記 */
    async function open(u, nid, edit) {
      const t = tableOf(String(nid)), n = t && await store.get(t, nid); if (!n) throw gone(); const mine = n.owner_user_id === u; let can = { view: mine, edit: mine };
      if (!mine || t === 'shared_notes') { try { await party(u, n.story_session_id); } catch (e) { throw gone(); } }
      if (t === 'shared_notes') can = { view: true, edit: true }; else if (!mine && n.visibility === 'partner') { const p = await perms(nid, u); can = { view: !!(p && p.can_view), edit: !!(p && p.can_view && p.can_edit) }; }
      if (!can.view) throw gone(); if (edit && !can.edit) throw bad('這篇筆記只開放閱讀', 403); return { t, n, mine, can };
    }
    const show = (u, t, n, can, names) => ({ note_id: n.id, story_session_id: n.story_session_id, kind: t === 'shared_notes' ? 'shared' : 'private', mine: n.owner_user_id === u, owner: names[n.owner_user_id] || '同伴', title: n.title, content: n.content, visibility: n.visibility, collaboration_permission: n.collaboration_permission, can_edit: can.edit, can_delete: n.owner_user_id === u, version: n.version, edited_by: n.edited_by === u ? 'me' : names[n.edited_by] || '同伴', created_at: n.created_at, updated_at: n.updated_at });
    const namesIn = async (u, sid) => { try { return Object.fromEntries((await party(u, sid)).players.map(p => [p.user_id, p.name])); } catch (e) { return {}; } };
    /* 換人編輯、或距離上一個版本超過 5 分鐘，才多存一份舊的，只留最近 20 份 */
    async function keepOld(n, u, force) {
      const l = (await store.find('note_revisions', { note_id: n.id })).sort((a, b) => b.version - a.version), last = l[0]; if (!n.title && !n.content) return []; if (!force && last && n.edited_by === u && Date.parse(now()) - Date.parse(last.created_at) < LIMIT.gap) return [];
      return [put('note_revisions', { id: n.id + ':' + n.version, note_id: n.id, story_session_id: n.story_session_id, version: n.version, title: n.title, content: n.content, edited_by: n.edited_by, created_at: now() }), ...l.slice(LIMIT.revisions - 1).map(r => del('note_revisions', r.id))];
    }
    async function write(u, x, d, force) {
      const n = { ...x.n, ...(d.title == null ? {} : { title: text(d.title, LIMIT.title) }), ...(d.content == null ? {} : { content: text(d.content, LIMIT.content) }) }; if (n.title === x.n.title && n.content === x.n.content) return x.n;
      const ops = await keepOld(x.n, u, force); Object.assign(n, { version: x.n.version + 1, edited_by: u, updated_at: now() }); await store.batch([put(x.t, n), ...ops]); return n;
    }
    const wipeOne = async n => [del(tableOf(n.id), n.id), ...(await store.find('note_permissions', { note_id: n.id })).map(p => del('note_permissions', p.id)), ...(await store.find('note_revisions', { note_id: n.id })).map(r => del('note_revisions', r.id))];

    /* 同一篇同時只處理一個寫入，先後版本才會正確 */
    const line = {}; const one = (k, fn) => { const p = (line[k] || Promise.resolve()).then(fn, fn), end = p.catch(() => {}); line[k] = end; end.then(() => { if (line[k] === end) delete line[k]; }); return p; };
    const api = {
      /* together：這個故事裡有沒有另一位玩家。同一台裝置輪流玩時兩人是同一個帳號，所以是 false */
      async list(u, sid) {
        let p = null; try { p = await party(u, sid); } catch (e) { if (!(await store.find('private_notes', { story_session_id: sid, owner_user_id: u })).length) throw e; }
        const names = Object.fromEntries((p ? p.players : []).map(x => [x.user_id, x.name])), out = { mine: [], shared: [], partner: [], together: !!p && new Set(p.players.map(x => x.user_id)).size > 1 };
        for (const n of await store.find('private_notes', { story_session_id: sid })) { if (n.owner_user_id === u) out.mine.push(show(u, 'private_notes', n, { edit: true }, names)); else if (p && n.visibility === 'partner') { const x = await perms(n.id, u); if (x && x.can_view) out.partner.push(show(u, 'private_notes', n, { edit: !!x.can_edit }, names)); } }
        if (p) for (const n of await store.find('shared_notes', { story_session_id: sid })) out.shared.push(show(u, 'shared_notes', n, { edit: true }, names));
        ['mine', 'shared', 'partner'].forEach(k => out[k].sort((a, b) => a.updated_at < b.updated_at ? 1 : -1)); return out;
      },
      async get(u, nid) { const x = await open(u, nid); return show(u, x.t, x.n, x.can, await namesIn(u, x.n.story_session_id)); },
      /* d：{ kind: private｜shared, title, content }。私人筆記一律從不公開開始 */
      async create(u, sid, d) {
        const p = await party(u, sid), shared = !!d && d.kind === 'shared', t = shared ? 'shared_notes' : 'private_notes', others = [...new Set(p.players.map(x => x.user_id))].filter(x => x !== u); if (shared && !others.length) throw bad('這個故事沒有另一位玩家');
        if ((await store.find(t, { story_session_id: sid, owner_user_id: u })).length >= LIMIT.notes) throw bad(`每個故事最多 ${LIMIT.notes} 篇筆記`);
        const at = now(), n = { id: id(shared ? 'ns' : 'np'), story_session_id: sid, owner_user_id: u, title: text(d && d.title, LIMIT.title), content: text(d && d.content, LIMIT.content), visibility: shared ? 'shared' : 'private', collaboration_permission: shared ? 'edit' : 'none', version: 1, edited_by: u, created_at: at, updated_at: at };
        await store.batch([put(t, n), ...(shared ? others.map(o => put('note_permissions', { id: n.id + ':' + o, note_id: n.id, story_session_id: sid, user_id: o, can_view: 1, can_edit: 1, created_at: at })) : [])]); return show(u, t, n, { edit: true }, Object.fromEntries(p.players.map(x => [x.user_id, x.name])));
      },
      /* 自動保存。d：{ title?, content?, version }。別人先改過時不覆蓋，回傳 409 和目前的內容，由玩家決定 */
      async save(u, nid, d) { return one(nid, async () => { const x = await open(u, nid, true), names = await namesIn(u, x.n.story_session_id); if (+d.version !== x.n.version) throw bad('這篇筆記剛被改過', 409, { current: show(u, x.t, x.n, x.can, names) }); return show(u, x.t, await write(u, x, d), x.can, names); }); },
      /* 一次只改這一篇。d：{ visibility: private｜partner, edit } */
      async share(u, nid, d) {
        return one(nid, async () => {
          const x = await open(u, nid); if (x.t !== 'private_notes' || !x.mine) throw bad('只有本人可以改變這篇筆記的權限', 403); const on = !!d && d.visibility === 'partner', edit = on && !!d.edit, p = await party(u, x.n.story_session_id), others = [...new Set(p.players.map(x => x.user_id))].filter(o => o !== u); if (on && !others.length) throw bad('這個故事沒有另一位玩家');
          const n = { ...x.n, visibility: on ? 'partner' : 'private', collaboration_permission: edit ? 'edit' : 'none' }, old = await store.find('note_permissions', { note_id: nid });
          await store.batch([put(x.t, n), ...old.map(r => del('note_permissions', r.id)), ...(on ? others.map(o => put('note_permissions', { id: nid + ':' + o, note_id: nid, story_session_id: n.story_session_id, user_id: o, can_view: 1, can_edit: +edit, created_at: now() })) : [])]); return show(u, x.t, n, x.can, Object.fromEntries(p.players.map(x => [x.user_id, x.name])));
        });
      },
      async remove(u, nid) { return one(nid, async () => { const x = await open(u, nid); if (!x.mine) throw bad('只有建立的人可以刪除這篇筆記', 403); await store.batch(await wipeOne(x.n)); return { ok: true }; }); },
      /* 私人筆記的舊版本只有本人看得到：公開之前寫的內容不會因為公開而一起露出 */
      async revisions(u, nid) { const x = await open(u, nid, true); if (x.t === 'private_notes' && !x.mine) throw bad('只有本人可以看之前的版本', 403); const names = await namesIn(u, x.n.story_session_id); return (await store.find('note_revisions', { note_id: nid })).sort((a, b) => b.version - a.version).map(r => ({ version: r.version, title: r.title, content: r.content, edited_by: r.edited_by === u ? 'me' : names[r.edited_by] || '同伴', at: r.created_at })); },
      async restore(u, nid, d) { return one(nid, async () => { const x = await open(u, nid, true); if (x.t === 'private_notes' && !x.mine) throw bad('只有本人可以還原', 403); const r = await store.get('note_revisions', nid + ':' + (+(d && d.version))); if (!r) throw bad('找不到這個版本', 404); return show(u, x.t, await write(u, x, r, true), x.can, await namesIn(u, x.n.story_session_id)); }); }
    };
    const system = {
      /* 故事刪除時一起刪除。keep 是保存過這個故事的人，他們自己的私人筆記留著，並改回不公開 */
      async wipeStory(sid, keep) {
        const ops = []; for (const t of ['private_notes', 'shared_notes']) for (const n of await store.find(t, { story_session_id: sid })) { if (t === 'private_notes' && (keep || []).includes(n.owner_user_id)) { ops.push(put(t, { ...n, visibility: 'private', collaboration_permission: 'none' })); (await store.find('note_permissions', { note_id: n.id })).forEach(p => ops.push(del('note_permissions', p.id))); } else ops.push(...await wipeOne(n)); }
        if (ops.length) await store.batch(ops); return ops.length;
      },
      /* 保存的副本也刪掉、故事又已經不在時，本人留著的筆記跟著刪除 */
      async wipeMine(sid, u) { const ops = []; for (const n of await store.find('private_notes', { story_session_id: sid, owner_user_id: u })) ops.push(...await wipeOne(n)); if (ops.length) await store.batch(ops); return ops.length; },
      /* 刪除帳號或所有資料 */
      async wipeUser(u) { const ops = []; for (const t of ['private_notes', 'shared_notes']) for (const n of await store.find(t, { owner_user_id: u })) ops.push(...await wipeOne(n)); (await store.find('note_permissions', { user_id: u })).forEach(p => ops.push(del('note_permissions', p.id))); if (ops.length) await store.batch(ops); return ops.length; },
      async exportUser(u) { const pick = n => ({ story_session_id: n.story_session_id, title: n.title, content: n.content, created_at: n.created_at, updated_at: n.updated_at }); return { private: (await store.find('private_notes', { owner_user_id: u })).map(pick), shared: (await store.find('shared_notes', { owner_user_id: u })).map(pick) }; }
    };
    return { api, system, forUser: u => Object.fromEntries(Object.keys(api).map(k => [k, (...a) => api[k](u, ...a)])) };
  }
  return { TABLES, INDEX, ROUTES, LIMIT, fence, create };
});
