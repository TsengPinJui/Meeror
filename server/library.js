/* =====================================================================
 * 鏡伴 Meeror｜素材庫放在哪裡：這台伺服器（預設），或雲端
 * ---------------------------------------------------------------------
 * 素材庫是場景圖與音樂的資料表（scenes.js、music.js 的 LIBRARY）加上 builtin_files。只有這幾張表會搬到雲端，劇本、故事、聊天與作者上傳的封面留在伺服器。
 *   LIBRARY_DB=firebase     素材資料放 Firestore（cloud/firestore.js）
 *   LIBRARY_FILES=firebase  圖片、影片、音樂放 Cloud Storage（cloud/storage.js，在 files.js 裡接上）
 * 兩個可以分開設定，沒有設定就照原本的方式。要支援別家雲端，在 CLOUDS 加一家。
 *
 * 讀雲端資料庫按筆數收費，所以整份素材庫在記憶體裡放一份：啟動後第一次用到時讀全部，之後每分鐘最多讀 1 筆版本資料，
 * 版本變了才重讀改過的那幾筆。玩家每一輪找背景、選音樂都用記憶體裡的，不讀雲端。
 * ===================================================================== */
const SCENES = require('../js/engine/scenes.js'), MUSIC = require('../js/engine/music.js');
const CLOUDS = { firebase: { db: './cloud/firestore.js', files: './cloud/storage.js' } };
const TABLES = { builtin_files: { cols: ['uri', 'mime', 'bytes', 'hash', 'created_at'], json: [] }, ...Object.fromEntries(SCENES.LIBRARY.map(t => [t, SCENES.TABLES[t]])), ...Object.fromEntries(MUSIC.LIBRARY.map(t => [t, MUSIC.TABLES[t]])) };
const NAMES = Object.keys(TABLES), EVERY = 60000;
const fail = (m, status) => Object.assign(new Error(m), { user: true, status });

/* 依設定打開雲端。kind 是 db 或 files，沒有設定就是 null */
function cloud(kind, env, o) {
  const k = { db: 'LIBRARY_DB', files: 'LIBRARY_FILES' }[kind], v = String(env[k] || 'local').toLowerCase(); if (v === 'local') return null;
  if (!Object.hasOwn(CLOUDS, v)) throw new Error(`${k} 只能是 local 或 ${Object.keys(CLOUDS).join('、')}`); return require(CLOUDS[v][kind])(env, o);
}

/* ---------- 跟著 App 的素材（assets/scenes、assets/music） ----------
 * 資料裡記的是 App 的相對路徑。搬家時檔案也複製一份，檔名是 bi_ 開頭，登記在 builtin_files；登記過的改從素材庫讀，沒登記的照舊由 App 提供。 */
const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg' };
const BUILTIN = new RegExp(`^assets/(scenes|music)/([\\w-]+)\\.(${Object.keys(TYPES).join('|')})$`);
const builtinKey = uri => { const m = BUILTIN.exec(String(uri || '')); return m ? `bi_${m[1]}_${m[2]}.${m[3]}` : ''; };
/* 一筆素材用到的檔案：欄位名稱以 _uri 結尾的都算，之後多了影片欄位也會一起搬 */
const urisOf = row => Object.entries(row).filter(([k, v]) => k.endsWith('_uri') && typeof v === 'string' && v).map(([, v]) => v);
/* 授權被判定不可使用的內建素材不再提供 */
async function canServe(store, key) { const b = await store.get('builtin_files', key); if (!b) return false; const rows = (await Promise.all(NAMES.filter(t => TABLES[t].cols.includes('rights_status')).map(t => store.find(t, {})))).flat().filter(r => urisOf(r).includes(b.uri)); return rows.every(r => r.rights_status !== 'rejected'); }

/* 一列資料整理成資料庫存的樣子，和 store.js 相同：沒填的是 null，是與否存成 1 與 0，沒有的欄位直接報錯 */
function tidy(t, row) {
  const d = TABLES[t]; Object.keys(row).forEach(k => { if (k !== 'id' && !d.cols.includes(k)) throw new Error(`沒有欄位 ${t}.${k}`); }); const o = { id: String(row.id) };
  d.cols.forEach(k => { const v = row[k]; o[k] = v === undefined || v === null ? null : d.json.includes(k) ? JSON.parse(JSON.stringify(v)) : typeof v === 'boolean' ? +v : v; }); return o;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v, equal = (t, a, b) => same(sorted(tidy(t, a)), sorted(tidy(t, b)));

/* ---------- 素材庫在雲端時的儲存：介面和 store.js 相同，素材庫以外的資料表照舊交給 local ---------- */
function mirror(local, db, { every = EVERY, clock = () => Date.now() } = {}) {
  let data = null, head = null, at = 0, job = null, tail = Promise.resolve(); const has = t => Object.hasOwn(TABLES, t), serial = fn => { const r = tail.then(fn); tail = r.catch(() => {}); return r; }, count = { full: 0, part: 0 };
  /* _n 是加入的先後。標籤的順序有意義（第一個氛圍決定場景的感覺），所以照加入的順序排 */
  const order = m => new Map([...m].sort((a, b) => (a[1]._n || 0) - (b[1]._n || 0) || (a[0] < b[0] ? -1 : 1))), out = (t, r) => { if (!r) return null; const { _n, ...x } = r; return tidy(t, Object.fromEntries(Object.entries(x).filter(([k]) => k === 'id' || TABLES[t].cols.includes(k)))); };
  async function full() {
    for (let i = 0; i < 4; i++) { const a = await db.head(); if (a && a.moving) throw fail('素材庫正在搬家，請稍後再試', 503); if (!a && (await local.find('scene_assets', {})).length) { const why = '雲端還沒有素材庫。請先照 server/firebase/README.md 匯入，或拿掉 LIBRARY_DB 的設定'; console.error('[素材庫] ' + why); throw Object.assign(fail('素材庫還沒準備好，請稍後再試', 503), { why }); }   // 忘了搬就切換時，不要默默換成一份全新的素材庫
      const rows = await Promise.all(NAMES.map(t => db.load(t))), b = await db.head(); if ((a && a.rev) !== (b && b.rev)) continue; data = Object.fromEntries(NAMES.map((t, j) => [t, order(new Map(rows[j].map(r => [r.id, r])))])); head = b; count.full++; return; }   // 讀到一半有人改過就重讀
    throw fail('素材庫正在大量修改，請稍後再試', 503);
  }
  async function sync() {
    if (!data) return full(); const h = await db.head(); if (h && head && h.rev === head.rev) return; if (h && h.moving) return;   // 搬家途中先用手上這一份
    const news = h && head ? h.log.filter(l => l.rev > head.rev) : []; if (!h || !head || h.rev < head.rev || news.length !== h.rev - head.rev || news.some(l => !l.docs)) return full();
    const list = [...new Set(news.flatMap(l => l.docs))].map(k => [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)]).filter(([t]) => has(t)), got = await db.read(list); got.forEach(([t, id, r]) => r ? data[t].set(id, r) : data[t].delete(id)); [...new Set(list.map(([t]) => t))].forEach(t => { data[t] = order(data[t]); }); head = h; count.part++;
  }
  /* 手上這一份最多用一分鐘。連不上雲端時沿用，十秒後再試；一開始就連不上才算失敗 */
  function fresh(now) {
    if (job) return job; if (data && !now && clock() - at < every) return Promise.resolve();
    job = sync().then(() => { at = clock(); }, e => { if (!data) throw e; at = clock() - every + 10000; console.warn('[素材庫] 連不上雲端，先用手上的資料：' + e.message); }).finally(() => { job = null; }); return job;
  }
  const check = (t, k) => { if (k !== 'id' && !TABLES[t].cols.includes(k)) throw new Error(`沒有欄位 ${t}.${k}`); };
  async function write(ops, more) {
    const last = new Map(); let n = Math.max(0, ...NAMES.flatMap(t => [...data[t].values()].map(r => r._n || 0))); ops.forEach(o => { const t = o.put || o.del, id = String(o.put ? o.row.id : o.id), k = t + '/' + id; last.delete(k); last.set(k, { t, id, row: o.put ? tidy(t, o.row) : null }); });
    /* 內容沒變的不寫，寫入也按筆數收費 */
    const real = [...last.values()].filter(({ t, id, row }) => { const r = data[t].get(id); return row ? !r || !equal(t, row, out(t, r)) : !!r; }).map(x => ({ ...x, row: x.row && { ...x.row, _n: (data[x.t].get(x.id) || {})._n || ++n } })); if (!real.length && !more) return;
    const h = await db.commit(real.map(x => x.row ? { put: x.t, row: x.row } : { del: x.t, id: x.id }), head, more); if (!h) { await fresh(true); throw fail('素材庫剛才被別的地方改過，已經重新讀取，請再試一次', 409); }
    real.forEach(x => x.row ? data[x.t].set(x.id, x.row) : data[x.t].delete(x.id)); head = h; at = clock();
  }
  return {
    ...local,
    async get(t, id) { if (!has(t)) return local.get(t, id); await fresh(); return out(t, data[t].get(String(id))); },
    async find(t, where) { if (!has(t)) return local.find(t, where); const k = Object.keys(where); k.forEach(x => check(t, x)); await fresh(); return [...data[t].values()].filter(r => k.every(x => where[x] != null && r[x] === where[x])).map(r => out(t, r)); },
    async batch(ops) {
      const mine = ops.filter(o => has(o.put || o.del)); if (!mine.length) return local.batch(ops); if (mine.length !== ops.length) throw new Error('素材庫在雲端時，素材和其他資料不能放在同一次寫入');
      return serial(async () => { await fresh(); await write(ops); });
    },
    /* 給搬家工具與測試用 */
    library: {
      name: db.name, count, refresh: () => fresh(true), head: () => db.head(),
      /* 有人直接在 Firebase 的網頁上改過資料時用：請每台伺服器整份重讀 */
      reload: () => serial(async () => { head = await db.head(); data = data || Object.fromEntries(NAMES.map(t => [t, new Map()])); await write([], { reload: true }); data = null; await fresh(true); }),
      /* 換成另一份內容。分批寫入，寫的時候標示搬家中，伺服器不會讀到一半；中斷後再執行一次會接著寫 */
      replace: rows => serial(async () => {
        const h = await db.head(), now = await Promise.all(NAMES.map(t => db.load(t))); data = Object.fromEntries(NAMES.map((t, i) => [t, new Map(now[i].map(r => [r.id, r]))])); head = h; await write([], { moving: new Date(clock()).toISOString() });
        const ops = NAMES.flatMap(t => { const keep = new Set((rows[t] || []).map(r => String(r.id))); return [...data[t].keys()].filter(id => !keep.has(id)).map(id => ({ del: t, id })).concat((rows[t] || []).map(row => ({ put: t, row }))); });
        for (let i = 0; i < ops.length; i += 200) await write(ops.slice(i, i + 200)); await write([], { moving: '' }); data = null; await fresh(true);
      })
    }
  };
}
const open = (local, env, o = {}) => { const db = cloud('db', env, o); return db ? mirror(local, db, o) : local; };
module.exports = { TABLES, NAMES, TYPES, CLOUDS, open, cloud, mirror, tidy, equal, urisOf, builtinKey, canServe };
