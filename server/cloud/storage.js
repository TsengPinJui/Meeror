/* 素材庫的檔案（圖片、影片、音樂）放在 Cloud Storage for Firebase 的儲存桶，都在 library/ 底下。
 * 換成別家物件儲存時，提供同樣的 put、get、remove、list 即可。 */
const { createHash } = require('node:crypto'), google = require('./google.js');
module.exports = function storage(env, o = {}) {
  const bucket = env.FIREBASE_STORAGE_BUCKET || (env.FIREBASE_PROJECT_ID ? env.FIREBASE_PROJECT_ID + '.firebasestorage.app' : ''), emulator = env.FIREBASE_STORAGE_EMULATOR_HOST; if (!bucket) throw new Error('請設定 FIREBASE_STORAGE_BUCKET（Cloud Storage 的儲存桶名稱）');
  const g = google(env, { ...o, emulator: !!emulator }), host = emulator ? 'http://' + emulator : 'https://storage.googleapis.com', at = `/storage/v1/b/${encodeURIComponent(bucket)}/o`, one = k => host + at + '/' + encodeURIComponent('library/' + k);
  return {
    name: 'Cloud Storage（' + bucket + (emulator ? '，本機模擬器' : '') + '）',
    async put(k, bytes, mime) { await (await g.call('POST', `${host}/upload${at}?uploadType=media&name=${encodeURIComponent('library/' + k)}`, { body: bytes, type: mime })).arrayBuffer(); },
    async get(k) { const r = await g.call('GET', one(k) + '?alt=media', { ok: [404] }), b = Buffer.from(await r.arrayBuffer()); return r.status === 404 ? null : b; },
    async remove(k) { await (await g.call('DELETE', one(k), { ok: [404] })).arrayBuffer(); },
    /* 全部檔案：檔名 → { bytes, md5 }。核對時不用把檔案下載回來 */
    async list() { const out = new Map(); for (let page = ''; ;) { const r = await (await g.call('GET', `${host}${at}?prefix=${encodeURIComponent('library/')}&maxResults=1000&fields=${encodeURIComponent('items(name,size,md5Hash),nextPageToken')}${page && '&pageToken=' + encodeURIComponent(page)}`)).json(); (r.items || []).forEach(f => out.set(f.name.slice(8), { bytes: +f.size, md5: f.md5Hash })); page = r.nextPageToken || ''; if (!page) return out; } }
  };
};
module.exports.md5 = b => createHash('md5').update(b).digest('base64');
