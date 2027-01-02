/* =====================================================================
 * 鏡伴 Meeror｜背景素材後台的資料與規則：權限、上傳檢查、新增、編輯、授權、分類與標籤
 * 架在 js/engine/scenes.js 上面。只有後台頁面（admin/index.html）與伺服器載入，App 不載入。
 * ===================================================================== */
(function (root, make) {
  if (typeof module !== 'undefined' && module.exports) module.exports = make(require('../js/engine/scenes.js'), require('../js/engine/labels.js'), require('../js/engine/themes.js'));
  else { const E = root.MeerorEngine; E.scenesAdmin = make(E.scenes, E.labels, E.themes); }
})(typeof self !== 'undefined' ? self : this, function (SC, LB, TH) {
  'use strict';
  const { KINDS, PEOPLE, RATIOS, inspect, ratioOf, findKey, txt, list, uniq, clean, score, no } = SC;
  const ROUTES = [
    ['GET', '/admin/scenes/me', 'me'], ['POST', '/admin/scenes/login', 'login'], ['GET', '/admin/scenes/summary', 'summary'], ['POST', '/admin/scenes/try', 'tryNeed'],
    ['GET', '/admin/scenes/assets', 'assets'], ['POST', '/admin/scenes/assets', 'addAssets'], ['PATCH', '/admin/scenes/assets', 'patchAssets'],
    ['GET', '/admin/scenes/assets/:id', 'asset'], ['PATCH', '/admin/scenes/assets/:id', 'patchAsset'], ['DELETE', '/admin/scenes/assets/:id', 'removeAsset'],
    ['POST', '/admin/scenes/categories', 'addCategory'], ['PATCH', '/admin/scenes/categories/:id', 'patchCategory'], ['DELETE', '/admin/scenes/categories/:id', 'removeCategory'],
    ['POST', '/admin/scenes/tags', 'addTag'], ['PATCH', '/admin/scenes/tags/:id', 'patchTag'], ['DELETE', '/admin/scenes/tags/:id', 'removeTag']
  ];   // 上傳圖檔是另一條 POST /admin/scenes/files?kind=image｜thumb，直接送檔案內容

  /* ---------- 圖檔檢查 ---------- */
  const FILE = { maxBytes: 8 * 1024 * 1024, minSide: 720, maxSide: 4096, thumbMax: 400 * 1024 };
  /* 回傳不能用的原因，可以用就是空字串 */
  function fileWhy(m, bytes, kind) {
    if (!m || !m.width || !m.height) return '只能上傳 JPEG、PNG 或 WebP 圖片'; if (kind === 'thumb') return bytes > FILE.thumbMax ? '縮圖太大' : '';
    if (bytes > FILE.maxBytes) return `圖片不能超過 ${FILE.maxBytes / 1048576} MB`; if (Math.min(m.width, m.height) < FILE.minSide) return `圖片太小（${m.width}×${m.height}），短邊至少要 ${FILE.minSide}`; if (Math.max(m.width, m.height) > FILE.maxSide) return `圖片太大（${m.width}×${m.height}），長邊最多 ${FILE.maxSide}`;
    return ratioOf(m.width, m.height) ? '' : `比例不符（${m.width}×${m.height}），要是 9:16、1:1 或 16:9`;
  }

  const STATUS = { draft: '草稿', trial: '試用', active: '啟用', disabled: '停用' }, RIGHTS = { unconfirmed: '未確認', confirmed: '已確認', rejected: '不可使用' };

  /* 來源與授權的共同規則，圖片和音樂都用。改了授權內容就要重新確認。r 直接改，old 是修改前的資料，d 是送來的欄位 */
  function mergeRights(r, old, d, u, at) {
    if (d.usage_rights !== undefined) { const o = r.usage_rights || {}, n = Object.fromEntries(Object.entries({ source: 200, source_url: 500, license: 100, scope: 200, holder: 100, note: 300 }).map(([k, m]) => [k, (d.usage_rights || {})[k] === undefined ? o[k] || '' : txt(d.usage_rights[k], m)])); if (n.source_url && !/^https?:\/\//.test(n.source_url)) no('來源網址要以 http:// 或 https:// 開頭'); if (['source', 'source_url', 'license', 'scope', 'holder'].some(k => n[k] !== (o[k] || '')) && r.rights_status === 'confirmed' && !d.rights_status) r.rights_status = 'unconfirmed'; r.usage_rights = n; }
    if (d.rights_status !== undefined) { if (!Object.hasOwn(RIGHTS, d.rights_status)) no('授權狀態不正確'); if (d.rights_status === 'confirmed') { const g = r.usage_rights || {}; if (!g.source || !g.license || !g.scope) no('確認授權前，要先填來源、授權類型和可使用範圍'); if (old.rights_status !== 'confirmed') { r.rights_confirmed_by = u; r.rights_confirmed_at = at; } } r.rights_status = d.rights_status; }
    if (r.rights_status !== 'confirmed') { r.rights_confirmed_by = ''; r.rights_confirmed_at = ''; }
  }

  /* lib：scenes.create() 的結果。admin：{ is(u), login(u, code), local } */
  function create({ lib, admin }) {
    const { store, files, trial, now, put, del, rid, serial, init, tagOps, vocab, all, one, usable, out } = lib.core, resolve = lib.api.resolve;
    const must = async u => { if (!(await admin.is(u))) no('只有素材管理者可以使用', 403); await init(); };
    const key = v => txt(v, 40).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const num = (v, d) => { const n = Number(v); return v === '' || v == null || !Number.isFinite(n) ? d : Math.max(0, Math.min(100, Math.round(n))); };
    /* d 裡有送來的欄位才會更新。回傳新的一列與標籤 */
    function merge(a, d, V, u) {
      const r = { ...a }, T = V.tags, subs = V.categories.flatMap(c => c.subs.map(s => ({ ...s, parent: c.key }))), has = k => d[k] !== undefined, one = (k, kind, any) => { if (!has(k)) return; const v = any && (d[k] === 'any' || d[k] === '') ? 'any' : findKey(T[kind], d[k]); if (!v) no(`沒有這個${KINDS[kind]}：${txt(d[k], 20)}`); r[k] = v; };
      if (has('name')) r.name = txt(d.name, 40); if (!r.name) no('請填寫素材名稱');
      if (has('category')) { r.category = findKey(V.categories, d.category); if (!has('subcategory')) r.subcategory = subs.some(s => s.key === r.subcategory && s.parent === r.category) ? r.subcategory : ''; } if (!r.category) no('請選擇場景分類');
      if (has('subcategory')) { r.subcategory = findKey(subs, d.subcategory); if (d.subcategory && (!r.subcategory || subs.find(s => s.key === r.subcategory).parent !== r.category)) no('子分類和場景分類不一致'); }
      one('time_of_day', 'time_of_day', true); one('weather', 'weather', true); one('visual_style', 'style');
      if (has('people')) { r.people = findKey(PEOPLE, d.people); if (!r.people) no('畫面裡的人數不正確'); } if (has('also')) r.also = list(d.also).map(x => findKey(subs, x)).filter(Boolean); r.also = uniq(r.also || []).filter(k => k !== r.subcategory);
      [['mood', 'mood'], ['genre_tags', 'genre'], ['roles', 'role'], ['animals', 'animal']].forEach(([k, kind]) => { if (has(k)) r[k] = uniq(list(d[k]).map(x => findKey(T[kind], x) || no(`沒有這個${KINDS[kind]}：${txt(x, 20)}`))); const w = (w, f) => { const l = d[w] && d[w][k]; if (l) r[k] = f(list(l).map(x => findKey(T[kind], x)).filter(Boolean)); }; w('add', l => uniq(r[k].concat(l))); w('drop', l => r[k].filter(x => !l.includes(x))); });
      if (!r.people || r.people === 'none') { if (r.roles.length && (has('roles') || has('people'))) no('畫面裡沒有人時不能選角色'); }
      /* 固定用字：分類標籤在 themes.js，色調和鏡頭在 labels.js */
      for (const [k, name, ok] of [['tags', '分類標籤', x => TH.TAGS.includes(x) && x], ['tone', '色調', x => findKey(LB.LISTS.tone, x)]]) { const keys = l => list(l).map(x => ok(x) || no(`沒有這個${name}：${txt(x, 20)}`)); if (has(k)) r[k] = uniq(keys(d[k])); if (d.add && d.add[k]) r[k] = uniq((r[k] || []).concat(keys(d.add[k]))); if (d.drop && d.drop[k]) r[k] = (r[k] || []).filter(x => !list(d.drop[k]).includes(x)); r[k] = r[k] || []; }
      if (has('shot')) { r.shot = findKey(LB.LISTS.shot, d.shot); if (d.shot && !r.shot) no(`沒有這個鏡頭：${txt(d.shot, 20)}`); } r.shot = r.shot || '';
      if (has('focus_x')) r.focus_x = num(d.focus_x, 50); if (has('focus_y')) r.focus_y = num(d.focus_y, 50); if (has('safety_checked')) r.safety_checked = !!d.safety_checked;
      mergeRights(r, a, d, u, now());
      if (has('status')) { if (!(d.status in STATUS)) no('素材狀態不正確'); r.status = d.status; if (d.status === 'active' && r.rights_status !== 'confirmed') no('授權還沒確認，不能標為啟用'); if ((d.status === 'active' || d.status === 'trial') && !r.safety_checked) no('請先確認圖片內容沒有問題'); if (d.status === 'trial' && r.rights_status === 'rejected') no('這張圖不可使用'); const miss = d.status === 'active' || d.status === 'trial' ? lacks(r, T) : []; if (miss.length) no(`還沒填：${miss.join('、')}。標籤齊了才能放進故事`); }
      if (r.rights_status === 'rejected' || (r.status === 'active' && (r.rights_status !== 'confirmed' || !r.safety_checked)) || (r.status === 'trial' && !r.safety_checked)) r.status = 'disabled';
      r.updated_at = now(); return r;
    }
    /* 還沒填的必填標籤。後台自己加的主題、氛圍、時間、天氣、風格也算數 */
    const lacks = (a, T) => LB.lacks(a, { genre_tags: T.genre.map(t => t.key), mood: T.mood.map(t => t.key), time_of_day: T.time_of_day.map(t => t.key), weather: T.weather.map(t => t.key), visual_style: T.style.map(t => t.key) });
    async function save(a) { const { scene_asset_id: id, mood, genre_tags, roles, animals, ...row } = a, old = await store.find('scene_asset_tags', { asset_id: id }), ops = tagOps(id, { mood, genre: genre_tags, role: roles, animal: animals }), keep = new Set(ops.map(o => o.row.id)); return [put('scene_assets', { ...row, id, safety_checked: a.safety_checked ? 1 : 0 }), ...old.filter(t => !keep.has(t.id)).map(t => del('scene_asset_tags', t.id)), ...ops]; }
    const have = async id => { const a = await one(id); if (!a || a.status === 'deleted') no('找不到這張素材', 404); return a; };
    async function fileOf(k, kind) { const f = k && await store.get('scene_files', String(k)); if (!f || f.kind !== kind) no(kind === 'thumb' ? '找不到縮圖，請重新上傳' : '找不到圖檔，請重新上傳'); return f; }
    const full = async a => { const miss = lacks(a, (await vocab()).tags), logs = await store.find('scene_usage_logs', { asset_id: a.scene_asset_id }); return { ...(await out(a)), lacks: miss, used: logs.length, stories: new Set(logs.map(l => l.story_id).filter(Boolean)).size, scripts: new Set(logs.map(l => l.script_id)).size, last_used_at: logs.reduce((m, l) => l.created_at > m ? l.created_at : m, '') }; };
    const count = (l, f) => l.reduce((o, a) => { const k = f(a); o[k] = (o[k] || 0) + 1; return o; }, {});

    const api = {
      async me(u) { return { admin: !!(await admin.is(u)), local: !!admin.local, trial }; },
      async login(u, d) { if (!admin.login) no('這裡不需要登入'); await admin.login(u, txt(d && d.code, 200)); return { admin: true }; },
      async summary(u) {
        await must(u); const l = await all(), gaps = {}, V = await vocab(), name = Object.fromEntries(V.categories.flatMap(c => [[c.key, c.name]].concat(c.subs.map(s => [s.key, s.name]))));
        for (const level of ['near', 'category', 'neutral']) (await store.find('scene_usage_logs', { level })).forEach(g => { const k = g.subcategory || g.category; if (k) gaps[k] = (gaps[k] || 0) + 1; });
        return { total: l.length, status: { draft: 0, trial: 0, active: 0, disabled: 0, ...count(l, a => a.status) }, rights: { unconfirmed: 0, confirmed: 0, rejected: 0, ...count(l, a => a.rights_status) }, ratio: count(l, a => a.aspect_ratio), lacking: l.filter(a => lacks(a, V.tags).length).length, category: V.categories.map(c => ({ key: c.key, name: c.name, count: l.filter(a => a.category === c.key).length, empty: c.subs.filter(s => !l.some(a => (a.subcategory === s.key || a.also.includes(s.key)) && usable(a))).length, subs: c.subs.length })),
          recent: await Promise.all(l.sort((a, b) => a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : a.scene_asset_id < b.scene_asset_id ? 1 : -1).slice(0, 6).map(out)), gaps: Object.entries(gaps).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => ({ key: k, name: name[k] || k, count: n })) };
      },
      /* q：{ q, category, subcategory, time_of_day, weather, mood, genre_tags, tags, tone, shot, people, roles, animals, visual_style, aspect_ratio, status, rights_status, lacking, sort, page, size }。mood、genre_tags、tags、tone、roles、animals 可以多個（逗號分隔），要全部符合。子分類也會找到標了「也適合」的圖；lacking 是標籤還沒填齊的；q 可以打編號、名稱或任何標籤，用空白分開 */
      async assets(u, q = {}) {
        await must(u); const V = await vocab(), nm = {}; V.categories.forEach(c => { nm[c.key] = c.name; c.subs.forEach(s => { nm[s.key] = s.name; }); }); Object.values(V.tags).flat().concat(PEOPLE).forEach(t => { nm[t.key] = nm[t.key] || t.name; }); const many = v => list(typeof v === 'string' ? v.split(',') : v).filter(Boolean), words = txt(q.q, 60).toLowerCase().split(/\s+/).filter(Boolean);
        let l = (await all()).filter(a => ['category', 'time_of_day', 'weather', 'visual_style', 'aspect_ratio', 'people', 'shot', 'status', 'rights_status'].every(k => !q[k] || a[k] === q[k]) && (!q.subcategory || a.subcategory === q.subcategory || a.also.includes(q.subcategory)) && (!q.lacking || lacks(a, V.tags).length) && ['mood', 'genre_tags', 'tags', 'tone', 'roles', 'animals'].every(k => many(q[k]).every(x => a[k].includes(x))) && words.every(w => [a.scene_asset_id, ...a.tags, LB.describe(a), ...(a.people ? [] : ['人數未填']), ...(a.roles.length ? [] : ['無角色']), ...(a.animals.length ? [] : ['無動物']), a.name, a.usage_rights && a.usage_rights.source, a.category, a.subcategory, a.time_of_day, a.weather, ...a.mood, ...a.genre_tags, ...a.roles, ...a.animals].concat([a.category, a.subcategory, a.time_of_day, a.weather, ...a.mood, ...a.genre_tags, ...a.also, ...(a.people ? [a.people] : []), ...a.roles, ...a.animals].map(k => nm[k])).join(' ').toLowerCase().includes(w)));
        const by = { old: ['created_at', 1], new: ['created_at', -1], name: ['name', 1], updated: ['updated_at', -1] }[q.sort] || ['created_at', -1]; l.sort((a, b) => ((by[0] === 'name' ? a.name.localeCompare(b.name, 'zh-Hant') : a[by[0]] < b[by[0]] ? -1 : a[by[0]] > b[by[0]] ? 1 : 0) || (a.scene_asset_id < b.scene_asset_id ? -1 : 1)) * by[1]);
        const size = Math.max(1, Math.min(60, Math.round(+q.size) || 24)), pages = Math.max(1, Math.ceil(l.length / size)), page = Math.max(1, Math.min(pages, Math.round(+q.page) || 1)); return { total: l.length, page, pages, size, items: await Promise.all(l.slice((page - 1) * size, page * size).map(out)) };
      },
      async asset(u, id) { await must(u); return full(await have(id)); },
      /* 檔案內容先由 upload 存好，這裡只送檔名。d.items 可以一次多張，d.common 是共同的標籤 */
      async addAssets(u, d) {
        await must(u); const items = list(d && d.items); if (!items.length) no('沒有要新增的素材'); if (items.length > 50) no('一次最多 50 張');
        return serial(async () => {
          const V = await vocab(), rows = await store.find('scene_assets', {}), used = new Set(rows.map(r => r.asset_uri)); let n = rows.reduce((m, r) => Math.max(m, +(/^SC(\d+)$/.exec(r.id) || [0, 0])[1]), 0); const ops = [], ids = [];
          for (const it of items) { const f = await fileOf(it.file, 'image'), t = it.thumb ? await fileOf(it.thumb, 'thumb') : null; if (used.has('file:' + f.id)) no('這個圖檔已經存成素材了', 409); used.add('file:' + f.id); const id = 'SC' + String(++n).padStart(3, '0'), at = now(), m = { time_of_day: 'any', weather: 'any', visual_style: 'realistic_illustration', status: 'draft', ...(d.common || {}), ...it };
            const a = merge({ scene_asset_id: id, mood: [], genre_tags: [], tags: [], tone: [], shot: '', people: '', roles: [], animals: [], also: [], usage_rights: {}, rights_status: 'unconfirmed', safety_checked: false, status: 'draft', subcategory: '', focus_x: 50, focus_y: 50, source: 'library', created_by: u, created_at: at, aspect_ratio: ratioOf(f.width, f.height), resolution: f.width + 'x' + f.height, bytes: f.bytes, mime: f.mime, asset_uri: 'file:' + f.id, thumbnail_uri: t ? 'file:' + t.id : '' }, m, V, u); ops.push(...await save(a)); ids.push(id); }
          await store.batch(ops); return { items: await Promise.all(ids.map(async id => out(await one(id)))) };
        });
      },
      async patchAsset(u, id, d) { await must(u); return serial(async () => { const a = await have(id); await store.batch(await save(merge(a, d || {}, await vocab(), u))); return full(await one(id)); }); },
      /* 批次修改：d = { ids, set: {…}, add: { mood, genre_tags, tags, tone, roles, animals }, drop: {…} }。有一張不合格就全部不改 */
      async patchAssets(u, d) { await must(u); const ids = uniq(list(d && d.ids)).slice(0, 200); if (!ids.length) no('請先選擇素材'); return serial(async () => { const V = await vocab(), ops = []; for (const id of ids) { const a = await have(id); try { ops.push(...await save(merge(a, { ...(d.set || {}), name: undefined, add: d.add, drop: d.drop }, V, u))); } catch (e) { if (e.user) no(`${a.scene_asset_id} ${a.name}：${e.message}`); throw e; } } await store.batch(ops); return { updated: ids.length }; }); },
      /* 刪除：不再出現在後台與檢索。用過的圖留著檔案，已完成的故事才看得到；沒用過的連檔案一起刪 */
      async removeAsset(u, id) {
        await must(u); return serial(async () => { const a = await have(id), used = (await store.find('scene_usage_logs', { asset_id: a.scene_asset_id })).length > 0, row = await store.get('scene_assets', a.scene_asset_id), cs = (await store.find('scene_categories', { default_asset_id: a.scene_asset_id })).map(c => put('scene_categories', { ...c, default_asset_id: '', updated_at: now() })), ks = used ? [] : [a.asset_uri, a.thumbnail_uri].filter(x => String(x).startsWith('file:')).map(x => x.slice(5));
          await store.batch([put('scene_assets', { ...row, status: 'deleted', updated_at: now() }), ...cs, ...ks.map(k => del('scene_files', k))]); for (const k of ks) await files.remove(k); return { ok: true, kept: used }; });
      },
      async addCategory(u, d) { await must(u); return serial(async () => { const id = key(d && d.key), name = txt(d && d.name, 20), parent = txt(d && d.parent_id, 40); if (!id || !name) no('請填寫名稱和英文代號'); if (await store.get('scene_categories', id)) no('這個代號已經有人用了', 409); if (parent) { const p = await store.get('scene_categories', parent); if (!p || p.parent_id) no('找不到上層分類', 404); } const at = now(), pos = (await store.find('scene_categories', { parent_id: parent })).reduce((m, c) => Math.max(m, c.pos + 1), 0); await store.batch([put('scene_categories', { id, parent_id: parent, name, pos, default_asset_id: '', created_at: at, updated_at: at })]); return vocab(); }); },
      /* 代號是 AI 與舊故事用的，建立後不能改 */
      async patchCategory(u, id, d) { await must(u); return serial(async () => { const c = await store.get('scene_categories', id); if (!c) no('找不到這個分類', 404); const n = { ...c, updated_at: now() }; if (d.name !== undefined) { n.name = txt(d.name, 20); if (!n.name) no('請填寫名稱'); } if (d.pos !== undefined) n.pos = Number(d.pos) || 0; if (d.default_asset_id !== undefined) { if (c.parent_id) no('預設背景設在大分類'); if (d.default_asset_id) { const a = await have(d.default_asset_id); if (a.rights_status === 'rejected') no('這張圖不可使用'); } n.default_asset_id = txt(d.default_asset_id, 20); } await store.batch([put('scene_categories', n)]); return vocab(); }); },
      async removeCategory(u, id) { await must(u); return serial(async () => { const c = await store.get('scene_categories', id); if (!c) no('找不到這個分類', 404); const n = (await all()).filter(a => a.category === id || a.subcategory === id).length; if (n) no(`還有 ${n} 張素材在這個分類，請先改到其他分類`, 409); const subs = c.parent_id ? [] : await store.find('scene_categories', { parent_id: id }); if (!c.parent_id && (await store.find('scene_categories', { parent_id: '' })).length < 2) no('至少要留一個分類'); await store.batch([c, ...subs].map(x => del('scene_categories', x.id))); return vocab(); }); },
      async addTag(u, d) { await must(u); return serial(async () => { const kind = txt(d && d.kind, 20), k = key(d && d.key), name = txt(d && d.name, 20); if (!Object.hasOwn(KINDS, kind)) no('沒有這種標籤'); if (!k || !name || k === 'any') no('請填寫名稱和英文代號'); const id = kind + ':' + k; if (await store.get('scene_tags', id)) no('這個代號已經有人用了', 409); const pos = (await store.find('scene_tags', { kind })).reduce((m, t) => Math.max(m, t.pos + 1), 0); await store.batch([put('scene_tags', { id, kind, key: k, name, pos, created_at: now() })]); return vocab(); }); },
      async patchTag(u, id, d) { await must(u); return serial(async () => { const t = await store.get('scene_tags', id), name = txt(d && d.name, 20); if (!t) no('找不到這個標籤', 404); if (!name) no('請填寫名稱'); await store.batch([put('scene_tags', { ...t, name })]); return vocab(); }); },
      async removeTag(u, id) { await must(u); return serial(async () => { const t = await store.get('scene_tags', id); if (!t) no('找不到這個標籤', 404); const col = { time_of_day: 'time_of_day', weather: 'weather', style: 'visual_style' }[t.kind], n = col ? (await all()).filter(a => a[col] === t.key).length : 0; if (n) no(`還有 ${n} 張素材使用這個標籤，請先改掉`, 409); await store.batch([del('scene_tags', id), ...(await store.find('scene_asset_tags', { tag_id: id })).map(x => del('scene_asset_tags', x.id))]); return vocab(); }); },
      /* 測試檢索：給一份場景需求，看會選到哪張和前五名。不寫紀錄 */
      async tryNeed(u, d) { await must(u); const r = await resolve(u, { ...d, prev: null }), need = r.background && r.session.need; return { need, result: { scene_asset_id: r.scene_asset_id, asset_uri: r.asset_uri, aspect_ratio: r.aspect_ratio, match_score: r.match_score }, level: r.background.level, asset: r.asset, top: await Promise.all((await all()).filter(usable).map(a => ({ a, s: score(a, need) })).sort((x, y) => y.s - x.s).slice(0, 5).map(async x => ({ scene_asset_id: x.a.scene_asset_id, name: x.a.name, match_score: x.s, thumbnail_uri: (await out(x.a)).thumbnail_uri }))) }; }
    };
    /* 存一個圖檔。bytes 是 Uint8Array */
    async function upload(u, bytes, kind = 'image') {
      await must(u); if (!['image', 'thumb'].includes(kind)) no('格式不正確'); const m = inspect(bytes), why = fileWhy(m, bytes.length, kind); if (why) no(why);
      const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join(''); if (kind === 'image') for (const f of await store.find('scene_files', { hash })) { const a = (await store.find('scene_assets', { asset_uri: 'file:' + f.id })).find(a => a.status !== 'deleted'); if (a) no(`這張圖已經在圖庫裡了：${a.id} ${a.name}`, 409); }
      const id = rid('sf') + '.' + m.ext; await files.put(id, bytes, m.mime); await store.batch([put('scene_files', { id, kind, mime: m.mime, width: m.width, height: m.height, bytes: bytes.length, hash, created_by: u, created_at: now() })]); return { file: id, mime: m.mime, width: m.width, height: m.height, bytes: bytes.length, aspect_ratio: ratioOf(m.width, m.height) };
    }
    return { api, upload, forUser: u => ({ ...Object.fromEntries(Object.keys(api).map(k => [k, (...a) => api[k](u, ...a)])), upload: (b, kind) => upload(u, b, kind) }) };
  }
  return { ROUTES, KINDS, PEOPLE, STATUS, RIGHTS, RATIOS, FILE, inspect, fileWhy, mergeRights, create };
});
