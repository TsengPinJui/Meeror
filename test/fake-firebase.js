/* 測試用的 Firebase 替身：在本機開一個小伺服器，只做素材庫用到的 Firestore 與 Cloud Storage REST 介面。
 * 照官方文件的限制檢查（一筆文件 1 MiB、一次請求 18 MiB、陣列裡不能直接放陣列、版本不符就不寫），並記下讀寫了幾筆。App 與伺服器都不會載入。
 * 想用官方的本機模擬器跑同一份測試：見 server/firebase/README.md。 */
const http = require('node:http'), { createHash } = require('node:crypto');
module.exports = async function fakeFirebase() {
  const docs = new Map(), blobs = new Map(), n = { reads: 0, writes: 0, deletes: 0, up: 0, down: 0, lists: 0 }, state = { fail: [], down: false, cut: 0 }; let time = 0;
  const stamp = () => new Date(1.8e12 + ++time).toISOString(), err = (code, status, message) => Object.assign(new Error(message), { code, status });
  const sound = (v, inside) => { if (v.arrayValue) { if (inside) throw err(400, 'INVALID_ARGUMENT', 'Cannot convert an array value in an array value.'); (v.arrayValue.values || []).forEach(x => sound(x, true)); } if (v.mapValue) Object.values(v.mapValue.fields || {}).forEach(x => sound(x)); };
  const firestore = (m, path, q, d) => {
    const at = path.replace(/^\/v1\//, ''); if (at.endsWith(':batchGet')) return d.documents.map(k => { n.reads++; return docs.has(k) ? { found: docs.get(k), readTime: stamp() } : { missing: k, readTime: stamp() }; });
    if (at.endsWith(':commit')) {
      d.writes.forEach(w => { const k = w.update ? w.update.name : w.delete, c = w.currentDocument, now = docs.get(k); if (c && c.exists === false && now) throw err(409, 'ALREADY_EXISTS', 'Document already exists: ' + k); if (c && c.updateTime && (!now || now.updateTime !== c.updateTime)) throw err(400, 'FAILED_PRECONDITION', 'the stored version does not match the required base version'); if (w.update) { Object.values(w.update.fields).forEach(x => sound(x)); if (JSON.stringify(w.update.fields).length > 1048576) throw err(400, 'INVALID_ARGUMENT', 'Document exceeds the maximum allowed size'); } });
      const t = stamp(); d.writes.forEach(w => { if (w.update) { n.writes++; docs.set(w.update.name, { name: w.update.name, fields: w.update.fields, createTime: (docs.get(w.update.name) || {}).createTime || t, updateTime: t }); } else { n.deletes++; docs.delete(w.delete); } }); return { writeResults: d.writes.map(w => w.update ? { updateTime: t } : {}), commitTime: t };
    }
    if (at.split('/documents/')[1].split('/').length % 2 === 0) { n.reads++; if (!docs.has(decodeURIComponent(at))) throw err(404, 'NOT_FOUND', 'Document not found'); return docs.get(decodeURIComponent(at)); }
    const all = [...docs.values()].filter(x => x.name.startsWith(at + '/')).sort((a, b) => a.name < b.name ? -1 : 1), from = +(q.get('pageToken') || 0), size = +q.get('pageSize'), l = all.slice(from, from + size); n.reads += Math.max(1, l.length); return { ...(l.length ? { documents: l } : {}), ...(all.length > from + size ? { nextPageToken: String(from + size) } : {}) };
  };
  const storage = (m, path, q, body, type) => {
    if (path.startsWith('/upload/')) { n.up++; const k = q.get('name'); blobs.set(k, { body, type }); return { name: k }; } const k = decodeURIComponent(path.split('/o/')[1] || '');
    if (!k) { n.lists++; return { items: [...blobs].filter(([x]) => x.startsWith(q.get('prefix'))).map(([name, b]) => ({ name, size: String(b.body.length), md5Hash: createHash('md5').update(b.body).digest('base64') })) }; }
    if (!blobs.has(k)) throw err(404, '', 'No such object'); if (m === 'DELETE') { blobs.delete(k); return null; } n.down++; return blobs.get(k);
  };
  const server = http.createServer((req, res) => {
    const l = []; req.on('data', c => l.push(c)); req.on('end', () => {
      const u = new URL(req.url, 'http://x'), b = Buffer.concat(l), end = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(v)); };
      try {
        if (state.down) return req.socket.destroy(); if (state.fail.length) { const c = state.fail.shift(); return end(c, { error: { code: c, status: 'UNAVAILABLE', message: 'try again' } }); } if (req.headers.authorization !== 'Bearer owner') throw err(403, 'PERMISSION_DENIED', 'Missing or insufficient permissions.'); if (b.length > 18 * 1048576) throw err(400, 'INVALID_ARGUMENT', 'Request payload size exceeds the limit');
        if (u.pathname.startsWith('/v1/')) { const r = firestore(req.method, u.pathname, u.searchParams, b.length ? JSON.parse(b) : null); if (state.cut && /:commit$/.test(u.pathname)) { state.cut--; return req.socket.destroy(); } return end(200, r); }   // cut：其實寫進去了，但回覆送到一半就斷線
        const r = storage(req.method, u.pathname, u.searchParams, b, req.headers['content-type']); if (r && r.body) { res.writeHead(200, { 'Content-Type': r.type }); return res.end(r.body); } if (!r) { res.writeHead(204); return res.end(); } end(200, r);
      } catch (e) { end(e.code || 500, { error: { code: e.code || 500, status: e.status || 'INTERNAL', message: e.message } }); }
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const host = '127.0.0.1:' + server.address().port;
  return { env: { FIREBASE_PROJECT_ID: 'demo-meeror', FIRESTORE_EMULATOR_HOST: host, FIREBASE_STORAGE_EMULATOR_HOST: host }, docs, blobs, n, state, close: () => { server.close(); server.closeAllConnections(); } };
};
