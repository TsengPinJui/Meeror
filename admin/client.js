/* =====================================================================
 * 鏡伴 Meeror｜素材後台的資料來源：場景圖與音樂
 * 由伺服器提供這個頁面時（網址 /admin/），呼叫同一台伺服器的 /v1/admin/scenes/… 與 /v1/admin/music/…，要用管理代碼登入。
 * 沒有伺服器時只供開發使用：資料存在這台裝置，圖檔與音檔存在 IndexedDB。
 * ===================================================================== */
(function () {
  const C = window.MEEROR_CONFIG || {}, E = window.MeerorEngine, A = E.scenesAdmin, T = E.musicAdmin, remote = document.documentElement.dataset.api || C.STUDIO_API_URL || C.API_BASE_URL || '', KEY = 'meeror.admin.token';
  const url = x => { const u = (x && typeof x === 'object' ? x.asset_uri : x) || ''; return !u || /^(https?|blob|data):/.test(u) ? u : u.startsWith('/scene-files/') ? remote + u : (document.documentElement.dataset.assets || '../') + u; };
  if (!remote) {
    const db = (mode, fn) => new Promise((ok, no) => { const r = indexedDB.open('meeror.scenes', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { r.result.close(); no(t.error); }; }; });
    const blobs = {}, files = { put: (k, b, type) => db('readwrite', s => s.put(new Blob([b], { type }), k)), remove: async k => { await db('readwrite', s => s.delete(k)); if (blobs[k]) URL.revokeObjectURL(blobs[k]); delete blobs[k]; }, async url(k) { if (!blobs[k]) { const b = await db('readonly', s => s.get(k)).catch(e => { console.warn(e.message); return null; }); if (b) blobs[k] = blobs[k] || URL.createObjectURL(b); } return blobs[k] || ''; } };
    const lib = E.scenes.create({ store: E.storeBrowser(localStorage), files, trial: true }); const admin = { is: async () => true, local: true }; window.MeerorSceneAdmin = { ...A.create({ lib, admin }).forUser('me'), vocab: lib.api.vocab, url, music: T.create({ lib: E.music.create({ scenes: lib }), admin }).forUser('me') }; return;
  }
  /* 登入狀態只留到關閉分頁為止 */
  let own = null; try { own = sessionStorage.getItem(KEY); } catch (e) {}
  const fail = (m, more) => Object.assign(new Error(m), { user: true, ...more });
  /* 伺服器要求通行代碼時，用管理代碼建立身分 */
  const session = async code => { const r = await fetch(remote + '/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code || C.STUDIO_ACCESS_CODE || '' }) }), d = await r.json(); if (!r.ok) throw fail(r.status === 403 && code ? '管理代碼不正確' : d.error, { status: r.status }); own = d.token; try { sessionStorage.setItem(KEY, own); } catch (e) {} };
  const call = async (method, path, body, again) => {
    if (!own) await session(); let r; const raw = body instanceof Blob;
    try { r = await fetch(remote + path, { method, headers: { 'Content-Type': raw ? 'application/octet-stream' : 'application/json', Authorization: 'Bearer ' + own }, body: body === undefined || raw ? body : JSON.stringify(body) }); } catch (e) { throw fail('連不上伺服器，請稍後再試'); }
    if (r.status === 401 && !again) { own = null; return call(method, path, body, true); }
    const d = await r.json().catch(() => ({})); if (!r.ok) throw fail(d.error || '沒有完成，請再試一次', { status: r.status }); return d;
  };
  const send = (m, p, a) => { const path = p.replace(/:\w+/g, () => encodeURIComponent(a.shift())), d = a[0]; return m === 'GET' && d ? call(m, path + '?' + new URLSearchParams(Object.entries(d).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)]))) : call(m, path, m === 'GET' || m === 'DELETE' ? undefined : d || {}); };
  const calls = routes => Object.fromEntries(routes.map(([m, p, name]) => [name, (...a) => send(m, p, a)])), api = calls(A.ROUTES);
  window.MeerorSceneAdmin = { ...api, me: async () => { try { return await api.me(); } catch (e) { if (e.status === 403) return { admin: false }; throw e; } }, login: async d => { if (!own) await session(d.code); return api.login(d); }, vocab: () => call('GET', '/scenes/vocab'), upload: (bytes, kind) => call('POST', '/admin/scenes/files?kind=' + (kind || 'image'), new Blob([bytes])), url, music: { ...calls(T.ROUTES), upload: bytes => call('POST', '/admin/music/files', new Blob([bytes])) } };
})();
