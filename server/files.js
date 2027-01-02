/* 檔案的儲存：素材庫的場景圖與影片（sf 開頭）、音樂（mf 開頭）、跟著 App 的素材搬家後的複本（bi_ 開頭），以及作者上傳的劇本封面（cv 開頭）。
 * 預設都放在伺服器的資料夾（SCENE_DIR）。設定 LIBRARY_FILES=firebase 後，素材庫的檔案放雲端，資料夾變成暫存：同一個檔案只從雲端下載一次。封面不是素材庫，照舊放資料夾。
 * 設定 SCENE_CDN_URL 後，網址改成 CDN，由 CDN 回頭抓 /v1/scene-files/。 */
const fs = require('node:fs/promises'), path = require('node:path'), LIB = require('./library.js');
const OK = /^(sf[a-z0-9]+\.(webp|jpg|png|mp4|webm)|cv[a-z0-9]+\.(webp|jpg|png)|mf[a-z0-9]+\.mp3|bi_[a-z]+_[\w-]+\.(webp|jpg|png|mp4|webm|mp3))$/, mimeOf = k => LIB.TYPES[k.split('.').pop()];
/* store：素材庫的資料，用來查哪些內建素材已經搬過來 */
module.exports = function files(env, store, o = {}) {
  const dir = path.resolve(env.SCENE_DIR || 'scene-files'), cdn = String(env.SCENE_CDN_URL || '').replace(/\/+$/, ''), at = k => { if (!OK.test(k)) throw new Error('檔名不正確'); return path.join(dir, k); }, bucket = LIB.cloud('files', env, o), far = k => bucket && !k.startsWith('cv');
  const keep = async (k, bytes) => { const p = at(k), tmp = `${p}.${Math.random().toString(36).slice(2)}.tmp`; await fs.mkdir(dir, { recursive: true }); await fs.writeFile(tmp, bytes); await fs.rename(tmp, p); };   // 寫完整個檔案才換成正式檔名
  const near = async k => { try { return await fs.readFile(at(k)); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } }, url = k => (cdn || '/scene-files') + '/' + k, coming = new Map();
  /* 同時很多人要同一個檔案時也只下載一次。暫存寫不進去不影響提供 */
  const pull = k => { if (!coming.has(k)) coming.set(k, bucket.get(k).then(async b => { if (b) await keep(k, b).catch(e => console.warn('[素材庫] 暫存失敗', e.message)); return b; }).finally(() => coming.delete(k))); return coming.get(k); };
  return {
    bucket, near,
    async put(k, bytes) { at(k); if (!far(k)) return keep(k, bytes); await bucket.put(k, bytes, mimeOf(k)); await keep(k, bytes).catch(() => {}); },
    async get(k) { if (!OK.test(k)) return null; const b = await near(k) || (far(k) ? await pull(k) : null); return b && { bytes: b, mime: mimeOf(k) }; },
    async remove(k) { at(k); if (far(k)) await bucket.remove(k); await fs.rm(at(k), { force: true }); },
    url,
    /* 跟著 App 的素材：搬過來的給素材庫的網址，還沒搬的照原本的路徑，由 App 提供 */
    async builtin(uri) { const k = store && LIB.builtinKey(uri); return k && await store.get('builtin_files', k) ? url(k) : uri; }
  };
};
