/* 向 Google 取得存取權杖，並送出請求。Firestore 與 Cloud Storage 共用，直接呼叫官方的 REST 介面，不需要安裝套件。
 * 身分從環境變數來，三選一，程式與素材包裡都不會有金鑰：
 *   GOOGLE_APPLICATION_CREDENTIALS  服務帳戶金鑰檔（JSON）的位置
 *   FIREBASE_SERVICE_ACCOUNT        金鑰檔的內容，給不能放檔案的主機用
 *   都沒有設定                       伺服器跑在 Google 自己的主機上（例如 Cloud Run），用那台主機的身分，不需要金鑰
 * 設定 emulator 時是本機模擬器，不向 Google 取權杖。 */
const { createSign } = require('node:crypto'), { readFileSync } = require('node:fs');
const SCOPE = 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/devstorage.read_write', TOKEN = 'https://oauth2.googleapis.com/token', HOST = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';
const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url'), rest = ms => new Promise(r => setTimeout(r, ms));

function account(env) {
  const file = env.GOOGLE_APPLICATION_CREDENTIALS, text = env.FIREBASE_SERVICE_ACCOUNT; if (!file && !text) return null; let k;
  try { k = JSON.parse(text || readFileSync(file, 'utf8')); } catch (e) { throw new Error(text ? 'FIREBASE_SERVICE_ACCOUNT 不是完整的 JSON' : '讀不到 GOOGLE_APPLICATION_CREDENTIALS 指定的金鑰檔'); }   // 不把內容印出來
  if (!k.client_email || !k.private_key) throw new Error('這不是服務帳戶的金鑰檔，請到 Firebase 的「專案設定 > 服務帳戶」下載'); return k;
}

module.exports = function google(env, { emulator = false, send = (...a) => fetch(...a), clock = () => Date.now(), pause = rest } = {}) {
  const key = emulator ? null : account(env); let pass = null, asking = null;
  async function ask() {
    let r; if (key) {
      const at = Math.floor(clock() / 1000), body = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: key.client_email, scope: SCOPE, aud: TOKEN, iat: at, exp: at + 3600 }), sign = createSign('RSA-SHA256').update(body).sign(key.private_key, 'base64url');
      r = await send(TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: body + '.' + sign }), signal: AbortSignal.timeout(20000) }).catch(e => { throw new Error('連不上 Google，拿不到權杖：' + e.message); });
    } else r = await send(HOST, { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(5000) }).catch(() => { throw new Error('還沒設定 Firebase 的金鑰：請設定 GOOGLE_APPLICATION_CREDENTIALS 或 FIREBASE_SERVICE_ACCOUNT'); });
    if (!r.ok) throw Object.assign(new Error('Google 不接受這把金鑰（' + r.status + '），請確認金鑰沒有被撤銷，主機的時間也正確'), { status: r.status }); const d = await r.json(); pass = { value: d.access_token, until: clock() + (d.expires_in - 120) * 1000 }; return pass.value;
  }
  const token = () => emulator ? 'owner' : pass && pass.until > clock() ? pass.value : asking || (asking = ask().finally(() => { asking = null; }));

  /* 送出一個請求。太忙或連線中斷時重試四次，每次等久一點。ok 是不算錯誤的狀態碼 */
  async function call(method, url, { body, type, headers, ok = [] } = {}) {
    for (let i = 0; ; i++) {
      let r = null, lost = null; const t = await token();
      try { r = await send(url, { method, headers: { Authorization: 'Bearer ' + t, ...(body ? { 'Content-Type': type || 'application/json' } : {}), ...headers }, body, signal: AbortSignal.timeout(60000) }); } catch (e) { lost = e; }
      if (r && (r.ok || ok.includes(r.status))) return r; if (r && r.status === 401 && i === 0) pass = null;   // 權杖剛好過期：重新取一次
      else if (r && ![408, 429, 500, 502, 503, 504].includes(r.status) || i >= 4) {
        const d = r ? await r.json().catch(() => null) : null, e = d && (Array.isArray(d) ? d[0] : d).error || {}, why = { 401: '，請確認金鑰', 403: '，請確認服務帳戶的權限，或 Cloud Storage 需要的 Blaze 方案', 404: '，請確認專案編號、資料庫與儲存桶已經建立' }[r && r.status] || '';
        throw Object.assign(new Error(r ? `Firebase 回覆 ${r.status} ${e.status || ''}${why}${e.message ? '：' + String(e.message).slice(0, 300) : ''}` : '連不上 Firebase：' + lost.message), { status: r ? r.status : 0, code: e.status || '' });
      } else if (r) await r.arrayBuffer().catch(() => {});
      if (i || !r || r.status !== 401) await pause(200 * 2 ** i * (1 + Math.random()));
    }
  }
  return { call };
};
