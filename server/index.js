/* =====================================================================
 * 鏡伴 Meeror｜伺服器：劇本創作與 AI 遊玩，以及個人簡介、Persona、聊天與紀錄（social.js）
 * 啟動：cd server && npm install && ANTHROPIC_API_KEY=… npm start
 * 環境變數：PORT（8787）、DB_FILE（meeror.db）、ALLOW_ORIGIN（允許的網站，逗號分隔）、
 *          ACCESS_CODE（設定後，建立身分需要這組代碼）、AI_PER_MINUTE（每人每分鐘 AI 次數，預設 12）
 *          TIME_ZONE（每日整理用的時區，預設 Asia/Taipei）
 * 身分目前是匿名代碼，正式上線要改接會員系統，只需要換掉 identify()。
 * ===================================================================== */
const http = require('node:http'), { createHash, randomBytes, timingSafeEqual } = require('node:crypto');
const Service = require('../js/engine/service.js'), openStore = require('./store.js'), provider = require('./providers.js'), Social = require('./social.js');

function createServer({ env = process.env, model, file, random } = {}) {
  model = model || provider(env);
  const store = openStore(file || env.DB_FILE || 'meeror.db'), svc = Service.create({ store, model, random, options: { online: true, mode: 'server' } }), social = Social.create({ store, model, zone: env.TIME_ZONE || undefined });
  const allow = String(env.ALLOW_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean), sha = s => createHash('sha256').update(s).digest('hex'), perMin = +env.AI_PER_MINUTE || 12;
  const AI = new Set(['assist', 'startInterview', 'answer', 'editAnswer', 'finishInterview', 'generate', 'advance', 'social.compose']), hits = new Map();
  const over = (key, max) => { const t = Date.now(), l = (hits.get(key) || []).filter(x => t - x < 60000); if (l.length >= max) return true; l.push(t); hits.set(key, l); return false; };
  const sweep = setInterval(() => { const t = Date.now(); hits.forEach((l, k) => { if (l.every(x => t - x > 60000)) hits.delete(k); }); }, 60000); sweep.unref();
  /* 聊天訊息只留 90 天：啟動時清一次，之後每小時檢查。讀取時也會濾掉到期的訊息 */
  const purge = () => social.system.purge().then(n => { if (n) console.log('[保存期限] 已刪除 ' + n + ' 則超過 90 天的聊天訊息'); }).catch(e => console.error('[保存期限]', e.message)); purge(); const keep = setInterval(purge, 3600000);
  /* Persona 每日整理：每 30 分鐘檢查一次，當地過了 0 點就整理前一天有聊天的人。同時間只跑一輪 */
  let busy = false; const organize = () => { if (busy) return; busy = true; social.system.organizeAll().then(n => { if (n) console.log('[每日整理] 已整理 ' + n + ' 人的 Persona'); }).catch(e => console.error('[每日整理]', e.message)).then(() => { busy = false; }); }; const daily = setInterval(organize, 1800000); daily.unref(); keep.unref();
  const apis = { ...svc.api, ...Object.fromEntries(Social.ROUTES.map(r => ['social.' + r[2], social.api[r[2]]])) };
  const routes = Service.ROUTES.concat(Social.ROUTES.map(([m, p, name]) => [m, p, 'social.' + name])).map(([m, p, name]) => ({ m, name, keys: (p.match(/:\w+/g) || []), re: new RegExp('^/v1' + p.replace(/:\w+/g, '([^/]+)') + '$') }));
  const identify = req => { const t = /^Bearer (.+)$/.exec(req.headers.authorization || ''); const u = t && store.users.byHash(sha(t[1])); return u && u.id; };
  const codeOk = c => { if (!env.ACCESS_CODE) return true; const a = Buffer.from(sha(String(c || ''))), b = Buffer.from(sha(env.ACCESS_CODE)); return timingSafeEqual(a, b); };
  const body = (req, max = 262144) => new Promise((ok, no) => { let s = '', n = 0; req.on('data', c => { n += c.length; if (n > max) { no(new Service.UserError('內容太長', 413)); req.destroy(); } else s += c; }); req.on('end', () => { if (!s) return ok({}); try { const v = JSON.parse(s); ok(v && typeof v === 'object' ? v : {}); } catch (e) { no(new Service.UserError('格式不正確')); } }); req.on('error', no); });

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin, send = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...(origin && allow.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) }); res.end(JSON.stringify(v)); };
    try {
      if (req.method === 'OPTIONS') { res.writeHead(204, origin && allow.includes(origin) ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE', 'Access-Control-Allow-Headers': 'Authorization,Content-Type', Vary: 'Origin' } : {}); return res.end(); }
      const path = new URL(req.url, 'http://x').pathname;
      if (req.method === 'POST' && path === '/v1/session') {
        if (over('ip:' + req.socket.remoteAddress, 20)) return send(429, { error: '太頻繁了，請稍後再試' }); const d = await body(req); if (!codeOk(d.code)) return send(403, { error: '通行代碼不正確' });
        const token = randomBytes(32).toString('base64url'), id = 'u_' + randomBytes(9).toString('hex'); store.users.add(id, sha(token)); return send(200, { token, user_id: id });
      }
      let r, m; for (r of routes) { if (r.m === req.method && (m = r.re.exec(path))) break; } if (!m) return send(404, { error: '沒有這個介面' });
      const user = identify(req); if (!user) return send(401, { error: '請重新登入' }); if (AI.has(r.name) && over('ai:' + user, perMin)) return send(429, { error: 'AI 使用太頻繁，請稍候一分鐘' });
      const args = m.slice(1).map(decodeURIComponent); if (req.method !== 'GET' && req.method !== 'DELETE') args.push(await body(req, r.name === 'social.saveDraft' ? 900000 : undefined)); send(200, await apis[r.name](user, ...args));
    } catch (e) {
      if (e.user) return send(e.status || 400, { error: e.message }); if (e.ai) return send(503, { error: e.message, code: e.code }); if (e instanceof URIError) return send(400, { error: '網址不正確' });
      console.error(e); send(500, { error: '伺服器發生錯誤' });
    }
  });
  server.social = social; server.requestTimeout = 30000; server.on('close', () => { clearInterval(sweep); clearInterval(keep); clearInterval(daily); store.close(); }); return server;
}
module.exports = { createServer };
if (require.main === module) { const port = +process.env.PORT || 8787; createServer().listen(port, () => console.log('鏡伴劇本伺服器：http://localhost:' + port)); }
