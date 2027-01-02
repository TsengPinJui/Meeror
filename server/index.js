/* =====================================================================
 * 鏡伴 Meeror｜伺服器：劇本創作與 AI 遊玩，以及個人簡介、Persona、聊天與紀錄（social.js）
 * 啟動：cd server && npm install && ANTHROPIC_API_KEY=… npm start
 * 環境變數：PORT（8787）、DB_FILE（meeror.db）、ALLOW_ORIGIN（允許的網站，逗號分隔）、
 *          SCENE_ADMIN_CODE（素材後台的管理代碼。設定後才有 /admin/ 這個頁面）、SCENE_DIR（場景圖、音樂與劇本封面的檔案資料夾）、SCENE_CDN_URL（選填）、
 *          LIBRARY_DB、LIBRARY_FILES（素材庫的資料與檔案放哪裡，預設 local 是這台伺服器，firebase 是雲端。搬家步驟見 server/firebase/README.md）、
 *          SCENE_TRIAL（設 1 時，授權還沒確認的試用素材也能用在故事裡，只給測試環境）、
 *          ACCESS_CODE（設定後，建立身分需要這組代碼）、AI_PER_MINUTE（每人每分鐘 AI 次數，預設 12）
 * 換日的時區不在這裡設定，和畫面共用 js/engine/day.js。
 * 身分目前是匿名代碼，正式上線要改接會員系統，只需要換掉 identify()。
 * ===================================================================== */
const http = require('node:http'), { createHash, randomBytes, timingSafeEqual } = require('node:crypto'), { readFile } = require('node:fs/promises'), { join } = require('node:path');
const Service = require('../js/engine/service.js'), openStore = require('./store.js'), provider = require('./providers.js'), Social = require('./social.js'), Stories = require('../js/engine/stories.js'), DAY = require('../js/engine/day.js'), Scenes = require('../js/engine/scenes.js'), ScenesAdmin = require('../admin/engine.js'), Music = require('../js/engine/music.js'), MusicAdmin = require('../admin/music.js'), Covers = require('../js/engine/covers.js'), openFiles = require('./files.js'), Library = require('./library.js'), Notes = require('../js/engine/notes.js'), Series = require('../js/engine/series.js'), Taste = require('../js/engine/taste.js');
/* 後台頁面用到的檔案，其他檔案一律不從這裡提供 */
const PAGE = /^(admin\/(index\.html|ui\.css|ui\.js|music-ui\.js|client\.js|engine\.js|music\.js)|css\/app\.css|js\/config\.js|js\/engine\/(themes|looks|schema|backdrops|scenes|music|store-browser)\.js|assets\/scenes\/[a-z_]+\.webp|assets\/music\/[a-z]+\.mp3)$/, MIME = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', webp: 'image/webp', mp3: 'audio/mpeg' };

function createServer({ env = process.env, model, file, random, clock } = {}) {
  model = model || provider(env);
  /* 玩家筆記只有 notes 拿得到完整的儲存。會用到 AI 的模組一律拿 store：讀寫筆記的資料表會直接失敗 */
  const vault = Library.open(openStore(file || env.DB_FILE || 'meeror.db'), env), store = Notes.fence(vault), files = openFiles(env, store), digest = s => createHash('sha256').update(s).digest('hex'), adminHash = env.SCENE_ADMIN_CODE ? digest(env.SCENE_ADMIN_CODE) : '';
  /* 素材庫：場景圖與音樂。管理者用代碼登入，換掉 SCENE_ADMIN_CODE 後，用舊代碼登入的人立刻失效 */
  const scenes = Scenes.create({ store, files, trial: env.SCENE_TRIAL === '1' }), admin = {
    async is(u) { const a = adminHash && await store.get('scene_admins', u); return !!a && a.code_hash === adminHash; },
    async login(u, code) { if (!adminHash) throw new Service.UserError('伺服器還沒設定管理代碼', 403); if (!timingSafeEqual(Buffer.from(digest(code)), Buffer.from(adminHash))) throw new Service.UserError('管理代碼不正確', 403); await store.batch([{ put: 'scene_admins', row: { id: u, code_hash: adminHash, created_at: new Date().toISOString() } }]); }
  }, desk = ScenesAdmin.create({ lib: scenes, admin }), music = Music.create({ scenes }), deck = MusicAdmin.create({ lib: music, admin }), covers = Covers.create({ store, files, clock });   // covers：作者上傳的劇本封面
  const svc = Service.create({ store, model, random, options: { online: true, mode: 'server', scenes: scenes.system, music: music.system, covers: covers.system, room: (u, id) => social.system.canPlay(u, id), wiped: async ids => { for (const x of ids) await notes.system.wipeStory(x, (await store.find('story_records', { source_id: x })).map(r => r.owner_id)); } } });
  const notes = Notes.create({ store: vault, clock, hooks: { party: async (u, id) => { const l = await store.find('story_players', { story_id: id }); if (!l.length) throw new Service.UserError('找不到這個故事', 404); return { players: l.map(p => ({ user_id: p.user_id, name: p.name })) }; } } });
  const social = Social.create({ store, model, clock, together: (a, b) => svc.system.together(a, b), onLeave: room => svc.system.stopRoom(room), onClose: async room => { await svc.system.wipeRoom(room); await stories.system.roomClosed(room); } });
  /* 我的故事與分享。故事內容由伺服器從引擎讀，不接受畫面送來的內容 */
  const stories = Stories.create({ store, clock, hooks: {
    snapshot: async (u, d) => { const v = await svc.api.story(u, d.id), b = await store.get('scripts', v.script_id); return Stories.fromAI(v, { summary: b && b.summary, cover: b && b.cover }); },
    shelf: async u => { const l = []; for (const x of await svc.api.myStories(u)) { const r = x.room_id && await store.get('chat_rooms', x.room_id); l.push({ ...x, kind: 'ai', closing_at: (r && r.closing_at) || null }); } return l; },
    waiting: async (u, room) => (await store.find('stories', { room_id: room, status: 'playing' })).filter(x => x.phase === 'waiting').map(x => ({ id: x.id, kind: 'ai', script_id: x.script_id, title: x.title, mode: x.mode, status: 'waiting', round: 0, end: '', mate: '', room_id: room, join_code: x.owner_id === u ? '' : x.join_code, updated_at: x.updated_at })),
    member: (u, room) => social.system.member(u, room),
    removed: async (u, id) => { if (!await store.get('stories', id)) await notes.system.wipeMine(id, u); },
    canShare: async (u, id) => { const [s, l] = await Promise.all([store.get('scripts', id), store.get('script_licenses', id)]); return !!s && s.status === 'generated' && !!l && l.publication === 'public' && l.share !== 'no'; }
  } });
  /* 劇集。能不能看到一部劇本，由劇本自己的狀態與授權決定，不因為放進劇集而改變 */
  const series = Series.create({ store, clock, hooks: {
    script: async (u, id) => {
      const s = await store.get('scripts', String(id)); if (!s) return null; const [l, i] = await Promise.all([store.get('script_licenses', s.id), store.get('script_interaction_configs', s.id)]), made = s.status === 'generated', open = made && !!l && l.publication === 'public';
      return { id: s.id, owner_id: s.owner_id, title: s.title || '還沒命名的劇本', status: !made ? 'editing' : open ? 'public' : 'draft', listed: open, share: open && l.share !== 'no', play: open, card: { id: s.id, title: s.title, desc: s.summary || '', cover: s.cover || '', theme: s.theme || '', tags: s.tags || [], mode: i && i.mode === 'solo' ? '單人' : '雙人', creator_user_id: s.owner_id } };
    },
    name: async id => ((await store.get('user_profiles', id)) || {}).nickname || '作者', blocked: async () => false /* 這台伺服器還沒有封鎖名單，做好後接在這裡 */, ownsCover: (u, c) => covers.system.owns(u, c)
  } });
  const taste = Taste.create({ store, clock });   // 故事喜好：調查的答案與滑過的劇本，只有本人讀得到
  const studio = { ...svc.api, remove: async (u, id) => { const r = await svc.api.remove(u, id); await series.system.scriptGone(id); return r; } };   // 刪掉的劇本從所有劇集移出
  const allow = String(env.ALLOW_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean), sha = s => createHash('sha256').update(s).digest('hex'), perMin = +env.AI_PER_MINUTE || 12;
  const AI = new Set(['assist', 'startInterview', 'answer', 'editAnswer', 'finishInterview', 'generate', 'advance', 'social.compose']), hits = new Map();
  const over = (key, max) => { const t = Date.now(), l = (hits.get(key) || []).filter(x => t - x < 60000); if (l.length >= max) return true; l.push(t); hits.set(key, l); return false; };
  const sweep = setInterval(() => { const t = Date.now(); hits.forEach((l, k) => { if (l.every(x => t - x > 60000)) hits.delete(k); }); }, 60000); sweep.unref();
  /* 聊天訊息只留 90 天：啟動時清一次，之後每小時檢查。讀取時也會濾掉到期的訊息 */
  const purge = () => social.system.purge().then(n => { if (n) console.log('[保存期限] 已刪除 ' + n + ' 則超過 90 天的聊天訊息'); }).catch(e => console.error('[保存期限]', e.message)); purge(); const keep = setInterval(purge, 3600000);
  /* 有人退出滿 72 小時的聊天室：啟動時與每 10 分鐘檢查。還沒清掉之前，讀取也會被擋下 */
  const closeDue = () => social.system.closeDue().then(n => { if (n) console.log('[聊天室] 已關閉 ' + n + ' 間'); }).catch(e => console.error('[聊天室]', e.message)); closeDue(); const closer = setInterval(closeDue, 600000); closer.unref();
  /* Persona 每日整理：00:00 換日時整理前一天有聊天的人，之後每 30 分鐘檢查一次，補做還沒成功的。同時間只跑一輪 */
  let busy = false; const organize = () => { if (busy) return; busy = true; social.system.organizeAll().then(n => { if (n) console.log('[每日整理] 已整理 ' + n + ' 人的 Persona'); }).catch(e => console.error('[每日整理]', e.message)).then(() => { busy = false; }); }; const tidy = () => Promise.all([scenes.system.sweep(), music.system.sweep(), covers.system.sweep()]).catch(e => console.error('[素材庫]', e.message)), tidier = setInterval(tidy, 3600000); tidier.unref(); const turn = DAY.watch(organize), daily = setInterval(organize, 1800000); daily.unref(); keep.unref();
  const apis = { ...studio, ...Object.fromEntries(Series.ROUTES.map(r => ['series.' + r[2], series.api[r[2]]])), ...Object.fromEntries(Taste.ROUTES.map(r => ['taste.' + r[2], taste.api[r[2]]])), ...Object.fromEntries(Social.ROUTES.map(r => ['social.' + r[2], social.api[r[2]]])), ...Object.fromEntries(Stories.ROUTES.map(r => ['library.' + r[2], stories.api[r[2]]])), ...Object.fromEntries(Notes.ROUTES.map(r => ['notes.' + r[2], notes.api[r[2]]])), ...Object.fromEntries(Scenes.ROUTES.map(r => ['scenes.' + r[2], scenes.api[r[2]]])), ...Object.fromEntries(ScenesAdmin.ROUTES.map(r => ['scenes.' + r[2], desk.api[r[2]]])), ...Object.fromEntries(Music.ROUTES.map(r => ['music.' + r[2], music.api[r[2]]])), ...Object.fromEntries(MusicAdmin.ROUTES.map(r => ['music.' + r[2], deck.api[r[2]]])) };
  const routes = Service.ROUTES.concat(Series.ROUTES.map(([m, p, name]) => [m, p, 'series.' + name]), Taste.ROUTES.map(([m, p, name]) => [m, p, 'taste.' + name]), Social.ROUTES.map(([m, p, name]) => [m, p, 'social.' + name]), Stories.ROUTES.map(([m, p, name]) => [m, p, 'library.' + name]), Notes.ROUTES.map(([m, p, name]) => [m, p, 'notes.' + name]), Scenes.ROUTES.concat(ScenesAdmin.ROUTES).map(([m, p, name]) => [m, p, 'scenes.' + name]), Music.ROUTES.concat(MusicAdmin.ROUTES).map(([m, p, name]) => [m, p, 'music.' + name])).map(([m, p, name]) => ({ m, name, keys: (p.match(/:\w+/g) || []), re: new RegExp('^/v1' + p.replace(/:\w+/g, '([^/]+)') + '$') }));
  const identify = req => { const t = /^Bearer (.+)$/.exec(req.headers.authorization || ''); const u = t && store.users.byHash(sha(t[1])); return u && u.id; };
  const codeOk = c => { if (!env.ACCESS_CODE) return true; const a = Buffer.from(sha(String(c || ''))), b = Buffer.from(sha(env.ACCESS_CODE)); return timingSafeEqual(a, b); };
  const body = (req, max = 262144) => new Promise((ok, no) => { let s = '', n = 0; req.on('data', c => { n += c.length; if (n > max) { no(new Service.UserError('內容太長', 413)); req.destroy(); } else s += c; }); req.on('end', () => { if (!s) return ok({}); try { const v = JSON.parse(s); ok(v && typeof v === 'object' ? v : {}); } catch (e) { no(new Service.UserError('格式不正確')); } }); req.on('error', no); });

  /* 圖檔與音檔的內容直接送，不包成 JSON */
  const raw = (req, max) => new Promise((ok, no) => { const l = []; let n = 0; req.on('data', c => { n += c.length; if (n > max) { no(new Service.UserError('檔案太大', 413)); req.destroy(); } else l.push(c); }); req.on('end', () => ok(new Uint8Array(Buffer.concat(l)))); req.on('error', no); });

  /* 送出一個檔案。影片播放器會一次只要一段（iPhone 一定要能這樣才會播），所以支援 Range */
  function serve(req, res, f) {
    const head = { 'Content-Type': f.mime, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'cross-origin', 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'bytes' }, size = f.bytes.length, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (!m || (!m[1] && !m[2])) { res.writeHead(200, { ...head, 'Content-Length': size }); return res.end(f.bytes); } const from = m[1] ? +m[1] : Math.max(0, size - m[2]), to = Math.min(size - 1, m[1] && m[2] ? +m[2] : size - 1);
    if (from > to) { res.writeHead(416, { ...head, 'Content-Range': 'bytes */' + size }); return res.end(); } res.writeHead(206, { ...head, 'Content-Length': to - from + 1, 'Content-Range': `bytes ${from}-${to}/${size}` }); return res.end(f.bytes.subarray(from, to + 1));
  }

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin, send = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...(origin && allow.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) }); res.end(JSON.stringify(v)); };
    try {
      if (req.method === 'OPTIONS') { res.writeHead(204, origin && allow.includes(origin) ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE', 'Access-Control-Allow-Headers': 'Authorization,Content-Type', Vary: 'Origin' } : {}); return res.end(); }
      const url = new URL(req.url, 'http://x'), path = url.pathname, asset = /^\/v1\/scene-files\/([\w.-]+)$/.exec(path);
      if (asset && req.method === 'GET') { const k = asset[1], f = await (k.startsWith('bi_') ? Library.canServe(store, k) : ({ mf: music, cv: covers }[k.slice(0, 2)] || scenes).system.canServe(k)) && await files.get(k); if (!f) return send(404, { error: '沒有這個檔案' }); return serve(req, res, f); }
      /* 素材後台的頁面。設定了 SCENE_ADMIN_CODE 才提供，而且只送清單上的檔案 */
      if (req.method === 'GET' && adminHash) {
        if (path === '/admin') { res.writeHead(302, { Location: '/admin/' }); return res.end(); } const f = path === '/admin/' ? 'admin/index.html' : path.slice(1);
        if (PAGE.test(f)) { const b = await readFile(join(__dirname, '..', f)).catch(() => null); if (!b) return send(404, { error: '沒有這個檔案' }); res.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()], 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' }); return res.end(f === 'admin/index.html' ? String(b).replace('<html ', '<html data-api="/v1" ') : b); }
      }
      if (req.method === 'POST' && path === '/v1/session') {
        if (over('ip:' + req.socket.remoteAddress, 20)) return send(429, { error: '太頻繁了，請稍後再試' }); const d = await body(req); if (!codeOk(d.code) && (!adminHash || over('admin:' + req.socket.remoteAddress, 5) || !timingSafeEqual(Buffer.from(digest(String(d.code || ''))), Buffer.from(adminHash)))) return send(403, { error: '通行代碼不正確' });
        const token = randomBytes(32).toString('base64url'), id = 'u_' + randomBytes(9).toString('hex'); store.users.add(id, sha(token)); return send(200, { token, user_id: id });
      }
      const drop = req.method === 'POST' && { '/v1/admin/scenes/files': ['圖片', ScenesAdmin.FILE.maxBytes, (u, b) => desk.upload(u, b, url.searchParams.get('kind') || 'image')], '/v1/admin/music/files': ['音檔', MusicAdmin.FILE.maxBytes, (u, b) => deck.upload(u, b)] }[path];
      if (drop) { const u = identify(req), [what, max, save] = drop; if (!u) return send(401, { error: '請重新登入' }); if (!(await desk.api.me(u)).admin) return send(403, { error: '只有素材管理者可以使用' }); if (+req.headers['content-length'] > max) return send(413, { error: `${what}不能超過 ${max / 1048576} MB` }); return send(200, await save(u, await raw(req, max + 1))); }
      /* 劇本封面：登入的人都能上傳，只能用在自己的劇本 */
      if (req.method === 'POST' && path === '/v1/covers') {
        const u = identify(req), max = Covers.FILE.maxBytes; if (!u) return send(401, { error: '請重新登入' }); if (over('cover:' + u, 10)) return send(429, { error: '上傳太頻繁，請稍候一分鐘' });
        if (+req.headers['content-length'] > max) return send(413, { error: `封面不能超過 ${max / 1048576} MB` }); return send(200, await covers.upload(u, await raw(req, max + 1)));
      }
      let r, m; for (r of routes) { if (r.m === req.method && (m = r.re.exec(path))) break; } if (!m) return send(404, { error: '沒有這個介面' });
      const user = identify(req); if (!user) return send(401, { error: '請重新登入' }); if (AI.has(r.name) && over('ai:' + user, perMin)) return send(429, { error: 'AI 使用太頻繁，請稍候一分鐘' });
      if (r.name === 'series.invite' && over('invite:' + user, 20)) return send(429, { error: '邀請太頻繁，請稍候一分鐘' });
      if (r.name === 'scenes.login' && over('admin:' + req.socket.remoteAddress, 5)) return send(429, { error: '試太多次了，請一分鐘後再試' });
      const args = m.slice(1).map(decodeURIComponent); if (req.method !== 'GET' && req.method !== 'DELETE') args.push(await body(req, r.name === 'social.saveDraft' ? 900000 : undefined)); else if (r.name === 'scenes.assets') args.push(Object.fromEntries(url.searchParams)); send(200, await apis[r.name](user, ...args));
    } catch (e) {
      if (e.user) return send(e.status || 400, { error: e.message, ...(e.current ? { current: e.current } : {}), ...(e.lock ? { lock: e.lock } : {}) }); if (e.ai) return send(503, { error: e.message, code: e.code }); if (e instanceof URIError) return send(400, { error: '網址不正確' });
      console.error(e); send(500, { error: '伺服器發生錯誤' });
    }
  });
  server.social = social; server.notes = notes; server.scenes = scenes; server.covers = covers; server.series = series; server.taste = taste; server.requestTimeout = 30000; server.on('close', () => { clearInterval(sweep); clearInterval(keep); clearInterval(closer); clearInterval(daily); clearInterval(tidier); turn.stop(); store.close(); }); return server;
}
module.exports = { createServer };
if (require.main === module) { const port = +process.env.PORT || 8787; createServer().listen(port, () => console.log('鏡伴劇本伺服器：http://localhost:' + port)); }
