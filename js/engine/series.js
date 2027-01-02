/* =====================================================================
 * 鏡伴 Meeror｜劇集：把相關的劇本收在一起
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用，規則與權限只寫在這裡，不靠畫面藏按鈕。
 * 使用者 2027-01-03 確認：
 *   作者把自己的劇本收成劇集；別人的劇本要先邀請，那位作者同意後才會加入。
 *   只有劇集創建者可以新增、刪減。受邀的作者同意之後不能自己移出，但照樣可以下架、改私人或刪除自己的劇本。
 *   創建者可以放封面、取名、公開或私人、分享，做法和劇本一樣：
 *     draft 私人 → public 公開到劇本庫 → delisted 下架（不再列出，有連結的人仍然打得開）；分享連結分閱讀與體驗兩種。
 * 劇集不會改變任何一部劇本的權限：還沒公開或已經下架的劇本，就算放在公開的劇集裡，別人也看不到，連名稱和數量都不透露。
 *
 * hooks（由伺服器或 js/api.js 提供）：
 *   script(u, id) → null 或 { id, owner_id, title, status, listed, share, play, card }
 *       status：editing 製作中｜draft 還沒公開｜public｜delisted｜violation　listed：現在出現在公開劇本庫　card：可以給 u 看的公開資料
 *   name(id) → 顯示名稱　blocked(u, other) → 是否封鎖　ownsCover(u, cover) → 是不是自己上傳的封面
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).series = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const TABLES = {
    series: { cols: ['owner_id', 'title', 'summary', 'cover', 'publication_status', 'share_permission', 'published_at', 'created_at', 'updated_at'], json: [] },
    series_scripts: { cols: ['series_id', 'script_id', 'pos', 'added_at'], json: [] },                                     // id 是「劇集:劇本」，同一部在同一個劇集只會有一筆
    series_invites: { cols: ['series_id', 'script_id', 'from_id', 'to_id', 'status', 'created_at', 'decided_at'], json: [] },   // status：pending｜accepted｜declined
    series_links: { cols: ['series_id', 'type', 'owner_id', 'created_at'], json: [] }                                       // id 是代碼。type：read｜play
  };
  const INDEX = { series: ['owner_id', 'publication_status', 'cover'], series_scripts: ['series_id', 'script_id'], series_invites: ['series_id', 'script_id', 'from_id', 'to_id'], series_links: ['series_id'] };
  const ROUTES = [
    ['GET', '/series', 'list'], ['POST', '/series', 'create'], ['GET', '/me/series', 'mine'],
    ['GET', '/me/series-invites', 'inbox'], ['POST', '/series-invites/:id', 'respond'], ['DELETE', '/series-invites/:id', 'cancel'],
    ['GET', '/series-links/:id', 'openLink'], ['DELETE', '/series-links/:id', 'revokeLink'],
    ['GET', '/series/:id', 'get'], ['PATCH', '/series/:id', 'update'], ['DELETE', '/series/:id', 'remove'], ['POST', '/series/:id/publish', 'publish'], ['POST', '/series/:id/delist', 'delist'],
    ['POST', '/series/:id/scripts', 'add'], ['DELETE', '/series/:id/scripts/:script', 'drop'], ['PUT', '/series/:id/order', 'order'], ['POST', '/series/:id/invites', 'invite'], ['POST', '/series/:id/links', 'shareLink'],
    ['GET', '/scripts/:id/series', 'of']
  ];
  /* 暫定：每人 50 個劇集、每個 50 部、同時最多 20 則等待中的邀請；被拒絕的同一部劇本 30 天內不能再邀；邀請結果顯示 14 天 */
  const LIMIT = { title: 40, summary: 200, own: 50, scripts: 50, pending: 20 }, DAY = 864e5, AGAIN = 30, NEWS = 14, TYPES = ['read', 'play'];
  const bad = (m, status) => Object.assign(new Error(m), { user: true, status: status || 400 });
  const text = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max), long = (v, max) => String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max);

  function create({ store, hooks, clock }) {
    const ms = () => (clock ? clock() : Date.now()), now = () => new Date(ms()).toISOString(), put = (t, row) => ({ put: t, row }), del = (t, id) => ({ del: t, id });
    const rid = (p, n) => p + [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    const gone = () => bad('找不到這個劇集', 404), since = (at, days) => ms() - Date.parse(at) < days * DAY;
    /* 同一個劇集的寫入依序處理，兩個畫面同時改才不會互相蓋掉 */
    const line = new Map(), one = (k, fn) => { const p = (line.get(k) || Promise.resolve()).then(fn, fn), end = p.catch(() => {}); line.set(k, end); end.then(() => { if (line.get(k) === end) line.delete(k); }); return p; };
    const rows = async id => (await store.find('series_scripts', { series_id: id })).sort((a, b) => a.pos - b.pos || (a.added_at < b.added_at ? -1 : 1));
    const mineOf = async (u, id) => { const s = await store.get('series', String(id)); if (!s) throw gone(); if (s.owner_id !== u) throw bad('只有劇集創建者可以修改', s.publication_status === 'draft' ? 404 : 403); return s; };
    const isOpen = s => s.publication_status === 'public' || s.publication_status === 'delisted', rights = (u, s) => ({ read: isOpen(s) || s.owner_id === u, share: isOpen(s) && !!s.share_permission });
    const touch = s => put('series', { ...s, updated_at: now() });

    /* 每一筆配上劇本目前的狀態。劇本已經不在的不列 */
    async function items(u, id) { const out = []; for (const r of await rows(id)) { const w = await hooks.script(u, r.script_id); if (w) out.push({ r, w }); } return out; }
    const shown = l => l.filter(x => x.w.listed);
    /* 清單與通知用的摘要。scripts 只有看得到的那幾部；pic 是沒有封面時先用的劇本封面 */
    async function head(u, s, list) {
      const l = list || await items(u, s.id), own = s.owner_id === u, see = own ? l : shown(l), first = (see.find(x => x.w.listed && x.w.card.cover) || see.find(x => x.w.listed) || (own && see.find(x => x.w.owner_id === u)) || { w: { card: {} } }).w.card;
      return { id: s.id, title: s.title, summary: s.summary || '', cover: s.cover || '', pic: { cover: first.cover || '', theme: first.theme || '' }, creator_user_id: s.owner_id, creator: await hooks.name(s.owner_id), mine: own, publication_status: s.publication_status, share_permission: !!s.share_permission, published_at: s.published_at || null, updated_at: s.updated_at, rights: rights(u, s), count: see.length, scripts: see.map(x => x.w.id) };
    }
    const WHY = { editing: '還在製作', draft: '還沒公開', delisted: '已下架', violation: '違規下架' };
    /* 創建者看到全部，並標出哪幾部別人還看不到；別人的劇本收起來時，創建者也只剩名稱與作者。其他人只拿到現在公開的 */
    async function view(u, s, only) {
      const l = await items(u, s.id), own = s.owner_id === u && !only, list = own ? l : shown(l).filter(x => !only || (x.w.share && (only === 'read' || x.w.play))), out = { ...await head(u, s, own ? l : list) };
      out.items = []; for (const { w } of list) { const mine = w.owner_id === u, hide = !w.listed; out.items.push({ ...(hide && !mine ? { id: w.id, title: w.title } : w.card), id: w.id, title: w.title, creator: await hooks.name(w.owner_id), mine, hidden: hide, why: hide ? (mine ? WHY[w.status] || '別人看不到' : '作者目前沒有公開') : '', by_link: !!w.share }); }
      if (!own) { out.count = out.items.length; out.scripts = out.items.map(x => x.id); return out; }
      out.invites = []; const open = new Set(l.map(x => x.w.id));
      for (const i of (await store.find('series_invites', { series_id: s.id })).sort((a, b) => a.created_at < b.created_at ? 1 : -1)) { if (i.status === 'accepted' || open.has(i.script_id) || (i.status === 'declined' && !since(i.decided_at, AGAIN))) continue; const w = await hooks.script(u, i.script_id); if (w) out.invites.push({ id: i.id, script_id: w.id, title: w.title, to: await hooks.name(i.to_id), status: i.status, created_at: i.created_at }); }
      return out;
    }
    const wipe = async id => { const ops = [del('series', id)]; for (const t of ['series_scripts', 'series_invites', 'series_links']) (await store.find(t, { series_id: id })).forEach(r => ops.push(del(t, r.id))); return ops; };
    async function clean(u, d, was) {
      const o = {}; if (d.title != null) { o.title = text(d.title, LIMIT.title); if (!o.title) throw bad('請替劇集取名'); } if (d.summary != null) o.summary = long(d.summary, LIMIT.summary);
      if (d.cover != null) { o.cover = text(d.cover, 60); if (o.cover && o.cover !== (was || {}).cover && !await hooks.ownsCover(u, o.cover)) throw bad('找不到這張封面，請重新上傳'); }
      if (d.share_permission != null) o.share_permission = d.share_permission ? 1 : 0; return o;
    }
    const room = async id => { const l = await rows(id); if (l.length >= LIMIT.scripts) throw bad(`一個劇集最多 ${LIMIT.scripts} 部劇本`); return l; };
    const next = l => l.reduce((n, r) => Math.max(n, +r.pos || 0), 0) + 1, itemRow = (id, sid, pos) => put('series_scripts', { id: id + ':' + sid, series_id: id, script_id: sid, pos, added_at: now() });

    const api = {
      /* 公開劇本庫的劇集。裡面沒有任何一部公開的劇本時不列出 */
      async list(u) { const out = []; for (const s of await store.find('series', { publication_status: 'public' })) { if (s.owner_id !== u && await hooks.blocked(u, s.owner_id)) continue; const l = shown(await items(u, s.id)); if (l.length) out.push({ ...await head(u, s, l), count: l.length, scripts: l.map(x => x.w.id) }); } return out.sort((a, b) => a.published_at < b.published_at ? 1 : -1); },
      async mine(u) { const out = []; for (const s of await store.find('series', { owner_id: u })) out.push({ ...await head(u, s), waiting: (await store.find('series_invites', { series_id: s.id, status: 'pending' })).length }); return out.sort((a, b) => a.updated_at < b.updated_at ? 1 : -1); },
      /* d：{ title, summary?, cover?, share_permission?, script_id? }。一律從私人開始；script_id 是一起放進去的第一部 */
      async create(u, d) {
        return one('own:' + u, async () => {
          const o = await clean(u, { title: '', ...d }), at = now(), id = rid('se', 14); if ((await store.find('series', { owner_id: u })).length >= LIMIT.own) throw bad(`最多 ${LIMIT.own} 個劇集`);
          const s = { id, owner_id: u, title: o.title, summary: o.summary || '', cover: o.cover || '', publication_status: 'draft', share_permission: o.share_permission == null ? 1 : o.share_permission, published_at: null, created_at: at, updated_at: at }, ops = [put('series', s)];
          if (d.script_id) { await ownScript(u, d.script_id); ops.push(itemRow(id, String(d.script_id), 1)); } await store.batch(ops); return view(u, s);
        });
      },
      /* 私人的劇集只有創建者、正在受邀的作者，以及劇本已經在裡面的作者打得開 */
      async get(u, id) {
        const s = await store.get('series', String(id)); if (!s) throw gone(); if (s.owner_id === u) return view(u, s); if (await hooks.blocked(u, s.owner_id)) throw gone();
        if (!isOpen(s) && !(await store.find('series_invites', { series_id: s.id, to_id: u, status: 'pending' })).length && !(await items(u, s.id)).some(x => x.w.owner_id === u)) throw gone(); return view(u, s);
      },
      async update(u, id, d) { return one(id, async () => { const s = await mineOf(u, id), n = { ...s, ...await clean(u, d || {}, s) }; await store.batch([touch(n)]); return view(u, n); }); },
      async publish(u, id) { return one(id, async () => { const s = await mineOf(u, id), n = { ...s, publication_status: 'public', published_at: s.published_at || now() }; await store.batch([touch(n)]); return view(u, n); }); },   // 下架後重新公開，公開時間維持第一次的
      async delist(u, id) { return one(id, async () => { const s = await mineOf(u, id), n = { ...s, publication_status: s.publication_status === 'public' ? 'delisted' : s.publication_status }; await store.batch([touch(n)]); return view(u, n); }); },
      /* 只拆開劇集，裡面的劇本都還在 */
      async remove(u, id) { return one(id, async () => { await mineOf(u, id); await store.batch(await wipe(id)); return { ok: true }; }); },

      /* 只能直接放進自己的劇本，草稿也可以先放。別人的要走 invite */
      async add(u, id, d) {
        return one(id, async () => {
          const s = await mineOf(u, id), sid = String((d && d.script_id) || ''); await ownScript(u, sid); const l = await room(id); if (l.some(r => r.script_id === sid)) return view(u, s);
          await store.batch([itemRow(id, sid, next(l)), touch(s)]); return view(u, s);
        });
      },
      /* 移出。只有創建者可以，劇本的作者也不行 */
      async drop(u, id, sid) { return one(id, async () => { const s = await mineOf(u, id), key = id + ':' + sid; if (!await store.get('series_scripts', key)) throw bad('這部劇本不在劇集裡', 404); await store.batch([del('series_scripts', key), ...(await store.find('series_invites', { series_id: id, script_id: String(sid) })).map(i => del('series_invites', i.id)), touch(s)]); return view(u, s); }); },
      /* d.ids：新的順序。沒列到的接在後面，不認得的不理會 */
      async order(u, id, d) { return one(id, async () => { const s = await mineOf(u, id), l = await rows(id), want = Array.isArray(d && d.ids) ? d.ids.map(String) : [], at = r => { const i = want.indexOf(r.script_id); return i < 0 ? want.length + l.indexOf(r) : i; }; await store.batch([...l.slice().sort((a, b) => at(a) - at(b)).map((r, i) => put('series_scripts', { ...r, pos: i + 1 })), touch(s)]); return view(u, s); }); },

      /* 邀請別人的劇本。只能邀公開的，還沒同意以前不會出現在劇集裡 */
      async invite(u, id, d) {
        return one(id, async () => {
          const s = await mineOf(u, id), sid = String((d && d.script_id) || ''), w = await hooks.script(u, sid); if (!w || (!w.listed && w.owner_id !== u)) throw bad('這部劇本目前沒有公開，不能邀請', 404); if (w.owner_id === u) throw bad('這是你的劇本，可以直接加入');
          if (await hooks.blocked(u, w.owner_id) || await hooks.blocked(w.owner_id, u)) throw bad('目前不能邀請這位作者', 403); const l = await room(id); if (l.some(r => r.script_id === sid)) throw bad('這部劇本已經在劇集裡');
          const old = await store.find('series_invites', { series_id: id, script_id: sid }); if (old.some(i => i.status === 'pending')) throw bad('已經邀請了，正在等作者回覆', 409); if (old.some(i => i.status === 'declined' && since(i.decided_at, AGAIN))) throw bad(`作者婉拒過，${AGAIN} 天後才能再邀請`, 409);
          if ((await store.find('series_invites', { series_id: id, status: 'pending' })).length >= LIMIT.pending) throw bad(`同時最多等 ${LIMIT.pending} 則邀請`);
          await store.batch([...old.map(i => del('series_invites', i.id)), put('series_invites', { id: rid('si', 16), series_id: id, script_id: sid, from_id: u, to_id: w.owner_id, status: 'pending', created_at: now(), decided_at: null }), touch(s)]); return view(u, s);
        });
      },
      async cancel(u, iid) { const i = await store.get('series_invites', String(iid)); if (!i || i.from_id !== u || i.status !== 'pending') throw bad('這則邀請已經處理過了', 404); return one(i.series_id, async () => { const s = await mineOf(u, i.series_id), x = await store.get('series_invites', i.id); if (!x || x.status !== 'pending') throw bad('這則邀請已經處理過了', 404); await store.batch([del('series_invites', i.id)]); return view(u, s); }); },
      /* 給我的邀請，以及我送出的邀請最近的結果 */
      async inbox(u) {
        const invites = [], answers = [], by = (a, b) => a.at < b.at ? 1 : -1;
        for (const i of await store.find('series_invites', { to_id: u, status: 'pending' })) { const s = await store.get('series', i.series_id), w = await hooks.script(u, i.script_id); if (!s || !w || w.owner_id !== u || await hooks.blocked(u, i.from_id)) continue; const h = await head(u, s); invites.push({ id: i.id, at: i.created_at, from: { id: i.from_id, name: await hooks.name(i.from_id) }, series: h, script: { id: w.id, title: w.title, cover: w.card.cover || '', theme: w.card.theme || '' } }); }
        for (const i of await store.find('series_invites', { from_id: u })) { if (i.status === 'pending' || !i.decided_at || !since(i.decided_at, NEWS)) continue; const s = await store.get('series', i.series_id), w = await hooks.script(u, i.script_id); if (s && w) answers.push({ id: i.id, at: i.decided_at, status: i.status, who: await hooks.name(i.to_id), series_id: s.id, series: s.title, script: w.title }); }
        return { invites: invites.sort(by), answers: answers.sort(by) };
      },
      /* 只有那部劇本的作者本人可以回覆。d：{ accept } */
      async respond(u, iid, d) {
        const i = await store.get('series_invites', String(iid)), no = () => bad('這則邀請已經失效', 404); if (!i || i.to_id !== u) throw no();
        return one(i.series_id, async () => {
          const x = await store.get('series_invites', i.id), s = await store.get('series', i.series_id); if (!x || !s || x.status !== 'pending') throw no(); const w = await hooks.script(u, x.script_id); if (!w || w.owner_id !== u) throw no(); const ok = !!(d && d.accept), ops = [put('series_invites', { ...x, status: ok ? 'accepted' : 'declined', decided_at: now() })];
          if (ok) { const l = await room(s.id); if (!l.some(r => r.script_id === x.script_id)) ops.push(itemRow(s.id, x.script_id, next(l))); ops.push(touch(s)); } await store.batch(ops); return { status: ok ? 'accepted' : 'declined', series_id: s.id, title: s.title };
        });
      },

      /* 分享連結：read 只能看介紹，play 可以進入體驗。同一個人重複建立同一種會沿用原連結 */
      async shareLink(u, id, d) {
        const s = await store.get('series', String(id)), type = d && d.type; if (!s || !rights(u, s).read) throw gone(); if (!TYPES.includes(type)) throw bad('沒有這種連結'); if (!rights(u, s).share) throw bad(isOpen(s) ? '這個劇集不開放分享連結' : '公開之後才能分享', 403);
        let l = (await store.find('series_links', { series_id: s.id, owner_id: u })).find(x => x.type === type); if (!l) { l = { id: rid('', 18), series_id: s.id, type, owner_id: u, created_at: now() }; await store.batch([put('series_links', l)]); } return { token: l.id, type };
      },
      async revokeLink(u, token) { const l = await store.get('series_links', String(token)), s = l && await store.get('series', l.series_id); if (!l || (l.owner_id !== u && !(s && s.owner_id === u))) throw bad('找不到這個分享', 404); await store.batch([del('series_links', l.id)]); return { ok: true }; },
      /* 用連結打開：只放公開、而且那位作者也允許分享的劇本 */
      async openLink(u, token) { const l = await store.get('series_links', String(token)), s = l && await store.get('series', l.series_id); if (!s || !rights(u, s).share || await hooks.blocked(u, s.owner_id)) throw bad('這個分享連結已失效', 404); return { type: l.type, series: await view(u, s, l.type) }; },

      /* 這部劇本在哪些劇集裡：公開的劇集人人看得到，自己的劇集自己看得到；劇本的作者看得到收了自己劇本的每一個 */
      async of(u, sid) {
        const w = await hooks.script(u, String(sid)), out = []; if (!w) return out;
        for (const r of await store.find('series_scripts', { script_id: w.id })) { const s = await store.get('series', r.series_id); if (!s) continue; const own = s.owner_id === u; if (!own && w.owner_id !== u && !(s.publication_status === 'public' && w.listed)) continue; if (!own && await hooks.blocked(u, s.owner_id)) continue; out.push(await head(u, s)); }
        return out.sort((a, b) => b.mine - a.mine || (a.updated_at < b.updated_at ? 1 : -1));
      }
    };
    const ownScript = async (u, sid) => { const w = await hooks.script(u, String(sid || '')); if (!w || (w.owner_id !== u && !w.listed)) throw bad('找不到這部劇本', 404); if (w.owner_id !== u) throw bad('這部劇本的作者不是你，要先邀請對方同意', 403); return w; };
    /* 給伺服器自己的其他模組呼叫，沒有網址 */
    const system = {
      /* 劇本刪除：從所有劇集移出，還在等的邀請一起取消 */
      async scriptGone(sid) { const ops = []; for (const t of ['series_scripts', 'series_invites']) (await store.find(t, { script_id: String(sid) })).forEach(r => ops.push(del(t, r.id))); if (ops.length) await store.batch(ops); return ops.length; },
      /* 註銷帳號或刪除所有資料：自己的劇集整個刪除，和別人之間的邀請與自己建立的連結也刪除。收在別人劇集裡的劇本，由刪除劇本時的 scriptGone 處理 */
      async wipeUser(u) { const ops = []; for (const s of await store.find('series', { owner_id: u })) ops.push(...await wipe(s.id)); for (const [t, k] of [['series_invites', 'from_id'], ['series_invites', 'to_id'], ['series_links', 'owner_id']]) for (const r of await store.find(t, { [k]: u })) if (!ops.some(o => o.del === t && o.id === r.id)) ops.push(del(t, r.id)); if (ops.length) await store.batch(ops); return ops.length; }
    };
    return { api, system, forUser: u => Object.fromEntries(Object.keys(api).map(k => [k, (...a) => api[k](u, ...a)])) };
  }

  /* 加入劇本時的排列（使用者 2027-01-03 確認：優先顯示衍生劇本、我的劇本）。在畫面執行，資料是劇本庫與我的創作。
   *   derived  從「已經在劇集裡的劇本」或「我的劇本」衍生出來的，不分作者　mine 其餘我的劇本　others 其他作者公開的劇本
   * all：劇本的陣列，每部帶 { id, mine, parent: { id } 或 null }；inside：已經在劇集裡的編號 */
  function sortPicks(all, inside) {
    const by = new Map(all.map(w => [w.id, w])), has = new Set(inside), from = w => { const seen = new Set(); let p = w.parent; while (p && !seen.has(p.id)) { seen.add(p.id); if (has.has(p.id) || (by.get(p.id) || {}).mine) return true; p = (by.get(p.id) || {}).parent; } return !!(w.origin && w.parent && (has.has(w.origin.id) || (by.get(w.origin.id) || {}).mine)); };
    const out = { derived: [], mine: [], others: [] }; [...by.values()].filter(w => !has.has(w.id)).forEach(w => out[w.parent && from(w) ? 'derived' : w.mine ? 'mine' : 'others'].push(w)); return out;
  }
  return { TABLES, INDEX, ROUTES, LIMIT, AGAIN, TYPES, create, sortPicks };
});
