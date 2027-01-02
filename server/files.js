/* 檔案的儲存：素材庫的場景圖（sf 開頭）、音樂（mf 開頭）與作者上傳的劇本封面（cv 開頭）。現在放在伺服器的資料夾（SCENE_DIR）；之後換成物件儲存時，只要提供同樣的 put、get、remove、url。
 * 設定 SCENE_CDN_URL 後，網址改成 CDN，由 CDN 回頭抓 /v1/scene-files/。 */
const fs = require('node:fs/promises'), path = require('node:path');
module.exports = function files(env) {
  const dir = path.resolve(env.SCENE_DIR || 'scene-files'), cdn = String(env.SCENE_CDN_URL || '').replace(/\/+$/, ''), ok = k => /^((sf|cv)[a-z0-9]+\.(webp|jpg|png)|mf[a-z0-9]+\.mp3)$/.test(k), at = k => { if (!ok(k)) throw new Error('檔名不正確'); return path.join(dir, k); };
  return {
    async put(k, bytes) { const p = at(k); await fs.mkdir(dir, { recursive: true }); await fs.writeFile(p + '.tmp', bytes); await fs.rename(p + '.tmp', p); },   // 寫完整個檔案才換成正式檔名
    async get(k) { if (!ok(k)) return null; try { return { bytes: await fs.readFile(at(k)), mime: { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp3: 'audio/mpeg' }[k.split('.')[1]] }; } catch (e) { if (e.code === 'ENOENT') return null; throw e; } },
    async remove(k) { await fs.rm(at(k), { force: true }); },
    url: k => (cdn || '/scene-files') + '/' + k
  };
};
